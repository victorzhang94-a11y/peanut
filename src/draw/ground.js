import * as THREE from 'three';
import { box, flat } from './batch.js?v=dc17f8a';
import { PAL } from './palette.js?v=dc17f8a';
import { WATER_Y } from './outdoor.js?v=dc17f8a';
import { rng } from './surfaces.js?v=dc17f8a';
import { GRAIN, noise } from './grain.js?v=dc17f8a';
import { patchShader } from './patch.js?v=dc17f8a';
import { WIND, gustGLSL } from './wind.js?v=dc17f8a';
import { WAY } from '../gusts.js?v=dc17f8a';
import { GRASS } from './grassmarks.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const PX = 256;
export const GROUND_REPEAT = { lawn: 3.2, dry: 2.0, aggregate: 0.8, gravel: 0.9, travertine: 1.2, turf: 0.6, water: 2.4 };
const BY_PLACE = {
  front_yard: 'lawn', verge: 'dry', alfresco: 'aggregate', pool_pad: 'aggregate', pool_path: 'aggregate',
  side_path: 'gravel', rear_yard: 'gravel', garden_bed: 'gravel', east_strip: 'gravel', turf: 'turf', pool_area: 'travertine',
};
const LAID = { front_path: ['aggregate', 0.004], door_turf: ['turf', 0.008] };
const COPING = 0.3, COPING_H = 0.025, LIP = 0.03;
const FENCE = -3;

function wrapped(x, y, r, fn) {
  for (const dx of [-PX, 0, PX]) for (const dy of [-PX, 0, PX]) {
    const X = x + dx, Y = y + dy;
    if (X + r < 0 || X - r > PX || Y + r < 0 || Y - r > PX) continue;
    fn(X, Y);
  }
}
const hex = (c, dl, rand, dh = 0) => '#' + new THREE.Color(c).offsetHSL((rand() - 0.5) * dh, 0, (rand() - 0.5) * dl).getHexString();
function dots(g, rand, n, r0, r1, colours, alpha = 1) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const x = rand() * PX, y = rand() * PX, r = r0 + rand() * (r1 - r0), c = colours[Math.floor(rand() * colours.length)];
    g.fillStyle = c;
    wrapped(x, y, r, (X, Y) => { g.beginPath(); g.ellipse(X, Y, r, r * (0.7 + rand() * 0.3), rand() * 3, 0, Math.PI * 2); g.fill(); });
  }
  g.globalAlpha = 1;
}
function strokes(g, rand, n, l0, l1, colours, width, up = false) {
  g.lineWidth = width;
  for (let i = 0; i < n; i++) {
    const x = rand() * PX, y = rand() * PX, l = l0 + rand() * (l1 - l0), a = up ? -Math.PI / 2 + (rand() - 0.5) * 1.2 : rand() * Math.PI * 2;
    g.strokeStyle = colours[Math.floor(rand() * colours.length)];
    wrapped(x, y, l, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); });
  }
}
function tufts(g, rand, n, r, colours) {
  for (let i = 0; i < n; i++) {
    const x = rand() * PX, y = rand() * PX, c = colours[Math.floor(rand() * colours.length)], k = 6 + Math.floor(rand() * 10);
    g.fillStyle = c; g.globalAlpha = 0.12;
    wrapped(x, y, r, (X, Y) => { g.beginPath(); g.arc(X, Y, r * 0.8, 0, Math.PI * 2); g.fill(); });
    g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 1.2;
    for (let j = 0; j < k; j++) {
      const a = rand() * Math.PI * 2, d = rand() * r * 0.7, l = 2 + rand() * r * 0.5, bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d, b = rand() * 6;
      wrapped(bx, by, l, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); g.stroke(); });
    }
  }
}

const PAINT = {
  lawn(g, rand) {
    g.fillStyle = PAL.sand; g.fillRect(0, 0, PX, PX);
    dots(g, rand, 900, 0.6, 2, ['#d9c7a1', '#c2ad84', '#dccdac', '#b9a57d'], 0.6);
    tufts(g, rand, 30, 12, [PAL.tuftGreen, '#6f8d3e', '#8fa654']);
    tufts(g, rand, 26, 10, [PAL.tuftDry, '#a8955d', '#c1ad74']);
    strokes(g, rand, 420, 2, 6, ['#8a9a50', '#a6965f', '#7c8f45', '#b9a873'], 1);
  },
  dry(g, rand) {
    g.fillStyle = PAL.dryGrass; g.fillRect(0, 0, PX, PX);
    tufts(g, rand, 24, 16, ['#b4ab70', '#cdc28a', '#a7a565']);
    strokes(g, rand, 500, 2, 6, ['#d2c891', '#aca26a', '#bdb37a', '#9c9a5e'], 1);
    strokes(g, rand, 40, 4, 9, ['#8d6d4a', '#a7997d', '#7a6a55'], 2.2);
  },
  aggregate(g, rand) {
    g.fillStyle = PAL.aggregate; g.fillRect(0, 0, PX, PX);
    dots(g, rand, 2600, 0.6, 1.9, ['#9a8f80', '#e6dfd2', '#b39f85', '#7a746c', '#d9cdb8', '#a6a29b', '#c8a985']);
  },
  gravel(g, rand) {
    g.fillStyle = '#9d978d'; g.fillRect(0, 0, PX, PX);
    const cs = ['#c9c4bb', '#a9a49b', '#e0dbd2', '#b7ad9c', '#8e8a84', '#d4c9b5', '#bfb8ae'];
    for (let i = 0; i < 1500; i++) {
      const x = rand() * PX, y = rand() * PX, r = 1.4 + rand() * 2.2, c = cs[Math.floor(rand() * cs.length)], a = rand() * 3;
      wrapped(x, y, r + 1, (X, Y) => {
        g.fillStyle = 'rgba(60,55,50,0.35)'; g.beginPath(); g.ellipse(X + 0.6, Y + 0.8, r, r * 0.75, a, 0, Math.PI * 2); g.fill();
        g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, r, r * 0.75, a, 0, Math.PI * 2); g.fill();
      });
    }
  },
  travertine(g, rand) {
    g.fillStyle = '#d2c6b0'; g.fillRect(0, 0, PX, PX);
    const pw = PX / 2, ph = PX / 3;
    for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) {
      const x = i * pw + (j % 2 ? pw / 2 : 0), y = j * ph;
      g.fillStyle = hex(PAL.travertine, 0.05, rand, 0.02);
      g.fillRect(x + 1, y + 1, pw - 2, ph - 2);
      g.strokeStyle = 'rgba(170,150,120,0.25)'; g.lineWidth = 1;
      for (let v = 0; v < 3; v++) { const yy = y + 4 + rand() * (ph - 8); g.beginPath(); g.moveTo(x + 2, yy); g.lineTo(x + pw - 2, yy + (rand() - 0.5) * 6); g.stroke(); }
    }
    dots(g, rand, 300, 0.5, 1.4, ['#c4b597', '#f1eadb'], 0.5);
  },
  turf(g, rand) {
    g.fillStyle = PAL.turf; g.fillRect(0, 0, PX, PX);
    strokes(g, rand, 2200, 2, 5, ['#6fb352', '#4f8d3a', '#7cbf5c', '#467f34', '#64a84a'], 1.1, true);
  },
  water(g) {
    const img = g.createImageData(PX, PX), base = new THREE.Color(PAL.water), deep = new THREE.Color(PAL.waterDeep);
    const W = [[2, 1, 1, 2, 0.3], [-1, 2, 2, -1, 1.7], [1, -2, -2, 1, 3.1]];
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const u = x / PX, v = y / PX;
      let c = 0;
      for (const [a, b, p, q, o] of W) {
        const ph = 2 * Math.PI * (a * u + b * v) + 1.4 * Math.sin(2 * Math.PI * (p * u + q * v) + o);
        c += Math.pow(1 - Math.abs(Math.sin(ph)), 10);
      }
      const d = 0.5 + 0.5 * Math.sin(2 * Math.PI * (u + v)), i = (y * PX + x) * 4, k = Math.min(0.35, c * 0.22);
      img.data[i] = 255 * Math.min(1, (base.r * (1 - 0.3 * d) + deep.r * 0.3 * d) * (1 - k) + k);
      img.data[i + 1] = 255 * Math.min(1, (base.g * (1 - 0.3 * d) + deep.g * 0.3 * d) * (1 - k) + k);
      img.data[i + 2] = 255 * Math.min(1, (base.b * (1 - 0.3 * d) + deep.b * 0.3 * d) * (1 - k) + k);
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  },
};

function texture(kind) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = PX;
  PAINT[kind](c.getContext('2d'), rng(kind.length * 4241 + kind.charCodeAt(0)));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const LAWN_PX = 512, TUFTS = 32, DABS = 4;
export function paintLawn() {
  const n = LAWN_PX, c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }), rand = rng(90121), cell = n / TUFTS;
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  g.lineCap = 'round';
  for (let j = 0; j < TUFTS; j++) for (let i = 0; i < TUFTS; i++) {
    const x = (i + rand()) * cell, y = (j + rand()) * cell, light = (i + j + (rand() < 0.3 ? 1 : 0)) % 2 === 0, lean = -Math.PI / 2 + (rand() - 0.5) * 1.6;
    for (let k = 0; k < DABS; k++) {
      const a = lean + (rand() - 0.5) * 1.3, l = 7 + rand() * 9, px = x + (rand() - 0.5) * cell * 0.9, py = y + (rand() - 0.5) * cell * 0.5;
      g.strokeStyle = light ? '#ffffff' : '#000000'; g.globalAlpha = 0.16 + rand() * 0.3; g.lineWidth = 2 + rand() * 1.8;
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
        if (px + dx < -20 || px + dx > n + 20 || py + dy < -20 || py + dy > n + 20) continue;
        g.beginPath(); g.moveTo(px + dx, py + dy); g.lineTo(px + dx + Math.cos(a) * l, py + dy + Math.sin(a) * l); g.stroke();
      }
    }
  }
  const img = g.getImageData(0, 0, n, n), d = img.data, big = noise(rand, 9), small = noise(rand, 23), soft = new Float32Array(n * n);
  let r = 0, s = 0;
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) { soft[i] = 0.62 * big(k / n, j / n) + 0.38 * small(k / n, j / n); s += soft[i]; r += d[i * 4]; }
  r = 127.5 - r / (n * n); s = 0.5 - s / (n * n);
  for (let i = 0; i < n * n; i++) { d[i * 4] = Math.round(d[i * 4] + r); d[i * 4 + 1] = Math.round(255 * (soft[i] + s)); d[i * 4 + 2] = 128; }
  return img;
}
let LAWN;
export function lawnTexture() {
  if (LAWN !== undefined) return LAWN;
  if (typeof document === 'undefined') return (LAWN = null);
  const c = document.createElement('canvas');
  c.width = c.height = LAWN_PX;
  c.getContext('2d', { willReadFrequently: true }).putImageData(paintLawn(), 0, 0);
  LAWN = new THREE.CanvasTexture(c);
  LAWN.wrapS = LAWN.wrapT = THREE.RepeatWrapping;
  LAWN.colorSpace = THREE.NoColorSpace;
  LAWN.anisotropy = 4;
  return LAWN;
}
export function lawned(material) {
  const T = lawnTexture(), L = TUNE.detail.lawn;
  if (!T) return material;
  const uniforms = {
    uLawn: { value: T }, uLawnFine: { value: 1 / L.fine }, uLawnTurn: { value: new THREE.Vector2(Math.cos(L.turn) / L.soft, Math.sin(L.turn) / L.soft) },
    uLawnK: { value: new THREE.Vector3(L.fineK, L.softK, L.warm) },
  };
  material.userData.lawn = uniforms;
  return patchShader(material, 'lawn', shader => {
    Object.assign(shader.uniforms, uniforms, { uGust: WIND.uGust }, GRASS);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGrain;\nvarying vec3 vLawn;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvLawn = vec3(position.xz, aGrain);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vLawn;
uniform sampler2D uLawn; uniform float uLawnFine; uniform vec2 uLawnTurn; uniform vec3 uLawnK, uMarksK; uniform sampler2D uMarks; uniform vec4 uMarksBox;
${gustGLSL()}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (vLawn.z > ${(GRAIN.LAWN - 0.5).toFixed(1)}) {
  vec2 p = vLawn.xy;
  float dab = texture2D(uLawn, p * uLawnFine).r * 2.0 - 1.0;
  float soft = texture2D(uLawn, vec2(p.x * uLawnTurn.x - p.y * uLawnTurn.y, p.x * uLawnTurn.y + p.y * uLawnTurn.x)).g * 2.0 - 1.0;
  bool grass = vLawn.z < ${(GRAIN.LAWN + 0.5).toFixed(1)};
  vec2 m = grass && uMarksK.x > 0.0 ? texture2D(uMarks, (p - uMarksBox.xy) * uMarksBox.zw).rg : vec2(0.0);   // (pressed, and walked through the dew)
  float down = 1.0 - pow(1.0 - m.r, 4.0);
  dab *= 1.0 - 0.6 * down;                                                                                    // (flat grass: its dabs smoothed over)
  diffuseColor.rgb *= 1.0 + dab * uLawnK.x + soft * uLawnK.y * vec3(1.0 + uLawnK.z, 1.0, 1.0 - uLawnK.z);
  if (grass) {
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.86, 0.82), uMarksK.z * (1.0 - m.g));       // (the dew's silver, but where it's been walked through)
    diffuseColor.rgb *= 1.0 - max(uMarksK.x * down, uMarksK.y * m.g) * vec3(1.15, 0.85, 1.1);
  }
  if (grass && uGust.y > 0.0) {
    float past = gustPast(p), on = gustBand(past);
    if (on > 0.0) {
      vec2 way = vec2(${WAY[0].toFixed(5)}, ${WAY[1].toFixed(5)}), w = vec2(dot(p, way), p.y * way.x - p.x * way.y);   // (along the wind's way, and across it)
      float streak = texture2D(uLawn, w * vec2(${(1 / L.streak[0]).toFixed(4)}, ${(1 / L.streak[1]).toFixed(4)})).g;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.75, 0.34), min(0.6, uGust.y * on * (0.3 + 0.7 * smoothstep(0.05, 0.2, diffuseColor.r)) * ${TUNE.gusts.light.toFixed(3)} * mix(0.55, 1.35, smoothstep(0.38, 0.62, streak))));   // (the grass turned over, its pale side up; the lush grass hardly: it stays easy to see)
    }
  }
}`);
  });
}

export function minus(r, h) {
  const [x0, z0, x1, z1] = r, a = Math.max(x0, h[0]), b = Math.max(z0, h[1]), c = Math.min(x1, h[2]), d = Math.min(z1, h[3]);
  if (a >= c || b >= d) return [r];
  return [[x0, z0, x1, b], [x0, d, x1, z1], [x0, b, a, d], [c, b, x1, d]].filter(q => q[2] - q[0] > 1e-3 && q[3] - q[1] > 1e-3);
}

function mesh(name, rects, S, mat) {
  const pos = [], uv = [], col = [], c = new THREE.Color(), tags = [];
  for (const [x0, z0, x1, z1, y = 0, s = S, tint = null, tag = null] of rects) {
    if (tag) tags.push([tag, pos.length / 3, pos.length / 3 + 6]);
    c.set(tint || '#ffffff');
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, y, z); uv.push(x / s, z / s); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
  if (tags.length) g.userData.tags = tags;
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.receiveShadow = true;
  return m;
}

const poolRect = data => { const p = data.things.find(t => t.kind === 'pool'); return p && [p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2]; };

export function groundMeshes(data, extra = []) {
  const by = {}, done = new Set(), pool = poolRect(data), add = (kind, r) => (by[kind] = by[kind] || []).push(r);
  let bed = null;
  for (const f of data.floors) {
    const kind = f.kind === 'outdoor' && (BY_PLACE[f.place] || (f.place === 'driveway' && 'aggregate'));
    if (!kind) continue;
    let r = [f.x, f.z, f.x + f.w, f.z + f.d];
    if (f.place === 'driveway') r = [r[0], Math.max(r[1], FENCE), r[2], r[3]];
    if (f.place === 'garden_bed') bed = r;
    for (const q of kind === 'travertine' && pool ? minus(r, pool) : [r]) add(kind, q);
    done.add(f);
  }
  for (const t of data.things) {
    const L = LAID[t.id];
    if (L) add(L[0], [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2, L[1]]);
  }
  for (const e of extra) add(e.kind, [...e.rect, e.y || 0, e.scale || GROUND_REPEAT[e.kind], e.tint || null, e.tag || null]);
  const meshes = [];
  for (const kind of Object.keys(by)) {
    const map = texture(kind);
    meshes.push(mesh('ground:' + kind, by[kind], GROUND_REPEAT[kind], new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, vertexColors: true })));
    const i = bed ? by[kind].indexOf(bed) : -1;
    if (i >= 0) meshes[meshes.length - 1].geometry.userData.wetBed = [i * 6, i * 6 + 6];
  }
  let water = null;
  if (pool) {
    water = mesh('water', [[...pool, WATER_Y]], GROUND_REPEAT.water,
      new THREE.MeshPhongMaterial({ map: texture('water'), color: '#ffffff', shininess: TUNE.look.water.shininess, specular: TUNE.look.water.specular }));
    if (!water.material.map) water.material.color.set(PAL.water);
    water.onBeforeRender = () => animateWater(water, performance.now() / 1000);
    meshes.push(water);
  }
  return { meshes, done, water };
}

export function wetBedOf(root) {
  let m = null;
  root.traverse(o => { if (!m && o.isMesh && o.geometry && o.geometry.userData.wetBed) m = o; });
  return m ? { mesh: m, on: false } : null;
}
const _wet = new THREE.Color();
export function syncWetBed(w, wet) {
  if (!w || w.on === !!wet) return;
  w.on = !!wet;
  const g = w.mesh.geometry, col = g.attributes.color, [a, b] = g.userData.wetBed;
  _wet.set(wet ? TUNE.garden.look.wet : '#ffffff');
  for (let i = a; i < b; i++) col.setXYZ(i, _wet.r, _wet.g, _wet.b);
  col.needsUpdate = true;
}

export function animateWater(water, t) {
  const map = water && water.material.map;
  if (!map) return;
  map.offset.set((t * 0.021) % 1, (t * 0.013 + 0.03 * Math.sin(t * 0.55)) % 1);
}

export function groundDetail(b, data) {
  const pool = poolRect(data), area = data.rooms.pool_area;
  if (pool && area) {
    const [x0, z0, x1, z1] = pool, clip = r => [Math.max(r[0], area[0] - 0.01), r[1], Math.min(r[2], area[2]), r[3]];
    const sides = [[x0 - COPING, z0 - COPING, x1 + COPING, z0 + LIP], [x0 - COPING, z1 - LIP, x1 + COPING, z1 + COPING],
      [x0 - COPING, z0 + LIP, x0 + LIP, z1 - LIP], [x1 - LIP, z0 + LIP, x1 + COPING, z1 - LIP]];
    for (const s of sides) { const r = clip(s); b.ground.add(box(r[0], 0, r[1], r[2], COPING_H, r[3]), PAL.coping); }
  }
  const drive = data.floors.find(f => f.place === 'driveway');
  if (drive) {
    const x0 = drive.x, x1 = drive.x + drive.w, z0 = drive.z, z1 = drive.z + drive.d, mid = (x0 + x1) / 2;
    b.ground.add(flat([x0, z0, x1, FENCE], 0), drive.colour);
    b.ground.add(flat([mid - 0.012, FENCE, mid + 0.012, z1], 0.003), PAL.joint).add(flat([x0, (FENCE + z1) / 2 - 0.012, x1, (FENCE + z1) / 2 + 0.012], 0.003), PAL.joint);
  }
}
