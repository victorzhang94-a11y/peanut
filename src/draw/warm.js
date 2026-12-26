import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';
import { POP, popGLSL, popUniforms, popLight } from './pop.js?v=0da81a3';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = `
  uniform sampler2D tColor; uniform vec2 texel, contrast; uniform vec3 shadowTint, honey;
  uniform float glow, sat, vignette, srgb; varying vec2 vUv;
#if RICH
  uniform vec4 rich; uniform float lift;
#endif
#if EDGE
  ${popGLSL()}
#endif
  uniform float shimmer, shimT, shimA, shimW; uniform vec2 roadQ[4];
  float side(vec2 a, vec2 b, vec2 p) { vec2 e = b - a, d = p - a; return e.x * d.y - e.y * d.x; }
  void main() {
    vec2 uv = vUv;
    if (shimmer > 0.0) {                                               // (Quality L) a hot day's shimmer over the road's quad
      float s0 = side(roadQ[0], roadQ[1], vUv), s1 = side(roadQ[1], roadQ[2], vUv), s2 = side(roadQ[2], roadQ[3], vUv), s3 = side(roadQ[3], roadQ[0], vUv);
      if ((s0 >= 0.0 && s1 >= 0.0 && s2 >= 0.0 && s3 >= 0.0) || (s0 <= 0.0 && s1 <= 0.0 && s2 <= 0.0 && s3 <= 0.0))
        uv += vec2(sin(vUv.y * shimW + shimT + sin(vUv.x * 31.0 + shimT * 0.6) * 1.7), 0.5 * sin(vUv.y * shimW * 0.7 - shimT * 1.3)) * shimA * shimmer;
    }
  #if EDGE                                                             // (?look=pop) people and dogs: an edge of light (draw/pop.js)
    vec4 c4 = texture2D(tColor, uv);
    vec3 c = popped(c4.rgb, c4.a, uv);
  #else
    vec3 c = texture2D(tColor, uv).rgb;
  #endif
  #if GLOW
    vec3 g = vec3(0.0);
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++)
      g += max(texture2D(tColor, vUv + vec2(float(i), float(j)) * texel * 6.0).rgb - 0.55, 0.0);
    c += g / 25.0 * vec3(1.0, 0.85, 0.6) * glow;                       // a gentle glow off bright things
  #endif
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, sat);                                          // a little richer colour
    c = mix(c * shadowTint, c, smoothstep(0.0, 0.8, l));               // shadows go warm brown, not grey-blue
    c *= honey;                                                        // honey light over everything
    c = c * contrast.x + contrast.y;                                   // softer contrast
  #if RICH                                                             // (?look=colour) see the top
    c = clamp(c, 0.0, 1.0);
    float m = dot(c, vec3(0.299, 0.587, 0.114)), dark = 1.0 - smoothstep(0.0, rich.w, m);
    float most = max(c.r, max(c.g, c.b)), full = (most - min(c.r, min(c.g, c.b))) / max(most, 0.001);
    c = max(mix(vec3(m), c, 1.0 + (rich.x + rich.y * dark) * 4.0 * full * (1.0 - full)), 0.0);   // dulled colours get more of their own colour, shade's most;
                                                                       //   a white wall (no colour) and a bright red (all it can have) are left as they are
    vec3 p = sqrt(c); p = mix(p, p * p * (3.0 - 2.0 * p), rich.z); p += lift * p * (1.0 - p); c = p * p;   // deeper darks, then lighter middles, by eye's steps
  #endif
    float v = distance(vUv, vec2(0.5)); c *= 1.0 - vignette * v * v;  // a soft vignette
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    if (srgb > 0.5) gl_FragColor = sRGBTransferOETF(gl_FragColor);    // into a plain target, as the screen shows it
  }`;

export function createWarm(renderer, size, { colour = false, pop = false } = {}) {
  const C = TUNE.lookTest.colour, W = TUNE.cozy.warm, w = Math.max(1, Math.round(size.x)), h = Math.max(1, Math.round(size.y));
  const target = new THREE.WebGLRenderTarget(w, h, { samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: target.texture }, texel: { value: new THREE.Vector2(1 / w, 1 / h) }, glow: { value: W.glow },
      sat: { value: W.sat }, shadowTint: { value: new THREE.Vector3(...W.shadowTint) }, honey: { value: new THREE.Vector3(...W.honey) },
      contrast: { value: new THREE.Vector2(...W.contrast) }, vignette: { value: W.vignette }, srgb: { value: 0 },
      shimmer: { value: 0 }, shimT: { value: 0 }, shimA: { value: 0 }, shimW: { value: 0 },
      roadQ: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
    },
    defines: { GLOW: 1, RICH: 0, EDGE: 0 }, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
  });
  if (colour) { mat.uniforms.rich = { value: new THREE.Vector4(C.vivid, C.shadeVivid, C.curve, C.dark) }; mat.uniforms.lift = { value: C.lift }; }
  if (pop) Object.assign(mat.uniforms, popUniforms());
  const post = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  post.add(quad);
  const warm = { target, mat, post, cam: new THREE.Camera(), size: new THREE.Vector2(w, h), glow: true, colour, rich: false, W, pop, edge: false, sun: null, hemi: null, lamp: 0 };
  setLook(warm, true);
  return warm;
}

function setLook(warm, yes) {
  warm.edge = warm.pop && yes;
  warm.mat.defines.EDGE = warm.edge ? 1 : 0;
  const on = warm.colour && yes;
  const u = warm.mat.uniforms, W = warm.W = on ? { ...TUNE.cozy.warm, ...TUNE.lookTest.colour.warm } : TUNE.cozy.warm;
  warm.rich = on;
  warm.mat.defines.RICH = on ? 1 : 0;
  u.sat.value = W.sat; u.shadowTint.value.set(...W.shadowTint);
}

export function renderWarm(warm, renderer, scene, camera, out = null) {
  const s = warm.size, u = warm.mat.uniforms, info = renderer.info, auto = info.autoReset, was = renderer.getRenderTarget();
  if (out) s.set(out.width, out.height); else renderer.getDrawingBufferSize(s);
  if (warm.target.width !== s.x || warm.target.height !== s.y) warm.target.setSize(s.x, s.y);
  u.texel.value.set(1 / s.x, 1 / s.y);
  u.srgb.value = out && out.texture.colorSpace !== THREE.SRGBColorSpace ? 1 : 0;
  try {
    renderer.setRenderTarget(warm.target);
    if (warm.edge && warm.sun) { POP.uPop.value = 1; popLight(u, warm.sun, warm.hemi, camera, warm.lamp, s.x, s.y); }
    renderer.render(scene, camera);
    info.autoReset = false;
    renderer.setRenderTarget(out);
    renderer.render(warm.post, warm.cam);
  } finally {
    POP.uPop.value = 0;
    renderer.setRenderTarget(was);
    info.autoReset = auto;
  }
}

export function warmAt(warm, hour, mood = null) {
  const W = warm.W, [a, b] = W.dusk, t = Math.min(1, Math.max(0, (hour - a) / (b - a))), k = t * t * (3 - 2 * t), u = warm.mat.uniforms;
  const G = TUNE.lightMood.grade, c = mood ? G.crisp * mood.crisp : 0, c0 = W.contrast[0] + (1 - W.contrast[0]) * k;
  u.contrast.value.set(c0 + (1 - c0) * c, W.contrast[1] * (1 - k) * (1 - c));
  const h = W.honey, cool = mood ? mood.cool : 0, gold = mood ? mood.golden : 0;
  const g = i => h[i] * (1 + (G.cool[i] - 1) * cool) * (1 + (G.gold[i] - 1) * gold);
  u.honey.value.set(g(0), g(1), g(2));
}

export function shimmerAt(warm, k, quad, t) {
  const u = warm.mat.uniforms, S = TUNE.lightMood.shimmer;
  u.shimmer.value = quad ? k : 0;
  if (!quad || !(k > 0)) return;
  for (let i = 0; i < 4; i++) u.roadQ.value[i].set(quad[i][0], quad[i][1]);
  u.shimT.value = (t * S.speed) % (Math.PI * 200); u.shimA.value = S.amp; u.shimW.value = S.waves;
}

export function warmOff(warm, part) {
  if (part !== 'glow') throw new Error(`warmOff: no part '${part}'`);
  if (!warm.glow) return;
  warm.glow = false;
  setLook(warm, false);
  warm.mat.defines.GLOW = 0;
  warm.mat.needsUpdate = true;
}
export function warmOn(warm, part) {
  if (part !== 'glow') throw new Error(`warmOn: no part '${part}'`);
  if (warm.glow) return;
  warm.glow = true;
  setLook(warm, true);
  warm.mat.defines.GLOW = 1;
  warm.mat.needsUpdate = true;
}

export { createFrameWatch, frameTooSlow } from '../slowsteps.js?v=0da81a3';
