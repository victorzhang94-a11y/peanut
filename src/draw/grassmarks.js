import * as THREE from 'three';
import { MOST } from '../grassmarks.js?v=e8f617c';
import { moodK } from '../parkwalk.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';

export const GRASS = { uMarks: { value: null }, uMarksBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMarksK: { value: new THREE.Vector3() } };
const BATCH = 96, BANDS = 4;

const MARK_V = `attribute vec4 iAt, iSize; uniform vec4 box; varying vec2 q; varying vec3 how;
void main() {
  q = position.xy; how = vec3(iSize.zw, iAt.w);
  float s = sin(iAt.z), c = cos(iAt.z);
  vec2 l = vec2(position.x * iSize.y, position.y * iSize.x) * 0.5;    // (across it, along it)
  vec2 p = iAt.xy + vec2(c * l.x + s * l.y, c * l.y - s * l.x);
  gl_Position = vec4((p - box.xy) * box.zw * 2.0 - 1.0, 0.0, 1.0);
}`;
const MARK_F = `varying vec2 q; varying vec3 how;
float spot(vec2 at, vec2 r) { return 1.0 - smoothstep(0.7, 1.1, length((q - at) / r)); }
void main() {
  float k;
  if (how.z < 0.5) k = (1.0 - smoothstep(0.35, 1.0, abs(q.x))) * (1.0 - smoothstep(0.6, 1.0, abs(q.y)));
  else if (how.z < 1.5) k = max(spot(vec2(0.0, 0.3), vec2(0.8, 0.6)), spot(vec2(0.0, -0.62), vec2(0.62, 0.32)));
  else k = max(spot(vec2(0.0, -0.3), vec2(0.56, 0.48)), max(max(spot(vec2(-0.7, 0.12), vec2(0.24, 0.28)), spot(vec2(0.7, 0.12), vec2(0.24, 0.28))),
    max(spot(vec2(-0.27, 0.62), vec2(0.24, 0.3)), spot(vec2(0.27, 0.62), vec2(0.24, 0.3)))));
  gl_FragColor = vec4(how.xy * k, 0.0, 1.0);
}`;

export function makeGrass(lay) {
  const r = lay.dew || lay.park, box = new THREE.Vector4(r[0], r[1], 1 / (r[2] - r[0]), 1 / (r[3] - r[1]));
  const geo = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(BATCH * 4), 4), size = new THREE.InstancedBufferAttribute(new Float32Array(BATCH * 4), 4);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setAttribute('iAt', at.setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('iSize', size.setUsage(THREE.DynamicDrawUsage));
  geo.instanceCount = 0;
  const flat = { depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
  const marks = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...flat, blendEquation: THREE.MaxEquation, uniforms: { box: { value: box } }, vertexShader: MARK_V, fragmentShader: MARK_F, side: THREE.DoubleSide }));
  const less = { value: new THREE.Vector2() };
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...flat, blendEquation: THREE.ReverseSubtractEquation, uniforms: { less },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec2 less; void main() { gl_FragColor = vec4(less, 0.0, 0.0); }' }));
  marks.frustumCulled = fade.frustumCulled = false;
  const markScene = new THREE.Scene(), fadeScene = new THREE.Scene();
  markScene.add(marks); fadeScene.add(fade);
  GRASS.uMarksBox.value.copy(box); GRASS.uMarks.value = null; GRASS.uMarksK.value.set(0, 0, 0);
  return { rect: r, box, target: null, geo, at, size, less, markScene, fadeScene, cam: new THREE.Camera(), of: null, done: 0, wait: 0, band: 0, level: 2, draws: 0,
    till: new Float64Array(BANDS).fill(-1), last: new Float64Array(BANDS) };
}

export function grassLevel(gv, level) { gv.level = level; }

function draw(gv, renderer, scene, y = 0, h = gv.target.height) {
  const T = gv.target, was = renderer.getRenderTarget(), auto = renderer.autoClear, sky = renderer.shadowMap.autoUpdate;
  T.scissorTest = h < T.height; T.scissor.set(0, y, T.width, h);
  renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
  try { renderer.setRenderTarget(T); renderer.render(scene, gv.cam); gv.draws++; }
  finally { renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sky; renderer.setRenderTarget(was); }
}

export function syncGrass(gv, renderer, game, dt, hour) {
  const g = game.grass, M = TUNE.grassMarks, K = GRASS.uMarksK.value, dew = gv.level ? moodK(hour, 'morning') : 0;
  if (!g || !gv.level) { K.set(0, 0, 0); return; }
  g.thin = gv.level < 2;
  K.set(gv.target ? M.dark : 0, gv.target ? M.dewDark * dew : 0, M.dewPale * dew);
  if (gv.of !== g) {
    if (gv.of && gv.target) { gv.less.value.set(1, 1); draw(gv, renderer, gv.fadeScene); }
    gv.of = g; gv.done = Math.max(0, g.n - MOST); gv.till.fill(-1); gv.last.fill(g.t);
  }
  gv.wait -= dt;
  if (gv.wait > 0 && gv.target) return;
  gv.wait = gv.level < 2 ? M.everySlow : M.every;
  if (!gv.target) {
    const [x0, z0, x1, z1] = gv.rect, most = Math.min(4096, renderer.capabilities.maxTextureSize), w = Math.min(most, Math.round((x1 - x0) / M.res)), h = Math.min(most, Math.round((z1 - z0) / M.res));
    gv.target = new THREE.WebGLRenderTarget(w, h, { format: THREE.RGFormat, type: THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    gv.less.value.set(1, 1); draw(gv, renderer, gv.fadeScene); draw(gv, renderer, gv.markScene);
    GRASS.uMarks.value = gv.target.texture;
    K.x = M.dark; K.y = M.dewDark * dew;
  }
  const b = gv.band, owed = Math.floor((g.t - gv.last[b]) / M.life * 255), rows = Math.ceil(gv.target.height / BANDS);
  gv.band = (b + 1) % BANDS;
  if (gv.last[b] < gv.till[b]) {
    if (owed > 0) { gv.last[b] += owed * M.life / 255; gv.less.value.set(owed / 255, 0); draw(gv, renderer, gv.fadeScene, b * rows, Math.min(rows, gv.target.height - b * rows)); }
  } else gv.last[b] = g.t;
  gv.done = Math.max(gv.done, g.n - MOST);
  while (gv.done < g.n) {
    let n = 0;
    for (; n < BATCH && gv.done < g.n; gv.done++) {
      const i = gv.done % MOST, press = g.press[i] - (g.t - g.at[i]) / M.life;
      if (press <= 0 && !(g.dew[i] > 0)) continue;
      gv.at.setXYZW(n, g.x[i], g.z[i], g.a[i], g.kind[i]); gv.size.setXYZW(n, g.len[i], g.wide[i], Math.max(0, press), g.dew[i]);
      n++;
      for (let q = 0; q < BANDS; q++) { const z = (g.z[i] - gv.rect[1]) * gv.box.w * BANDS; if (z > q - 0.1 && z < q + 1.1) gv.till[q] = Math.max(gv.till[q], g.t + Math.max(0, press) * M.life + 1); }
    }
    if (!n) continue;
    gv.geo.instanceCount = n;
    gv.at.clearUpdateRanges(); gv.at.addUpdateRange(0, n * 4); gv.at.needsUpdate = true;
    gv.size.clearUpdateRanges(); gv.size.addUpdateRange(0, n * 4); gv.size.needsUpdate = true;
    draw(gv, renderer, gv.markScene);
  }
}
