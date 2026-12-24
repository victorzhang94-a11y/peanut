import * as THREE from 'three';
import { TUNE } from '../tune.js?v=e8f617c';
import { patchShader } from './patch.js?v=e8f617c';

export const POP = { uPop: { value: 0 } };
const POP_MARK = 0.5;
let on = null, waiting = [];

const f = n => Number(n).toFixed(4), v3 = a => `vec3(${a.map(f).join(', ')})`;
const LUMA = 'vec3(0.2126, 0.7152, 0.0722)';

function sheenGLSL() {
  const S = TUNE.lookTest.pop.sheen;
  return `
#if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
  if (uPop > 0.0) {                                                    // along her back: broad and soft, over the coat's own grain
    vec3 toSun = directionalLights[0].direction;
    float back = smoothstep(${f(S.up[0])}, ${f(S.up[1])}, dot(nonPerturbedNormal, viewMatrix[1].xyz));
    float shine = pow(max(dot(normal, normalize(toSun + geometryViewDir)), 0.0), ${f(S.tight)});
    outgoingLight += (directionalLights[0].color * shine + hemisphereLights[0].skyColor * ${f(S.sky)}) * back
      * mix(vec3(1.0), diffuseColor.rgb, ${f(S.own)}) * ${f(S.k)} * RECIPROCAL_PI;
  }
#endif`;
}

function patch(material, coat) {
  material.userData.pop = true;
  return patchShader(material, coat ? 'popCoat' : 'pop', shader => {
    shader.uniforms.uPop = POP.uPop;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPop;')
      .replace('#include <opaque_fragment>', `${coat ? sheenGLSL() : ''}
#include <opaque_fragment>
#ifdef OPAQUE
  if (uPop > 0.0) gl_FragColor.a = ${f(POP_MARK)};
#endif`);
  });
}

export function popped(material, coat = false) {
  if (on) patch(material, coat); else if (on === null) waiting.push([material, coat]);
  return material;
}
export function setPop(yes) {
  on = !!yes;
  if (on) for (const [m, coat] of waiting) patch(m, coat);
  waiting = [];
}
export function popCopy(copy, from) {
  if (on && from.userData.pop) { copy.onBeforeCompile = from.onBeforeCompile; copy.customProgramCacheKey = from.customProgramCacheKey; }
  return copy;
}

export function popGLSL() {
  const P = TUNE.lookTest.pop;
  const taps = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return `POP_TAP(vec2(${f(Math.cos(a))}, ${f(Math.sin(a))}))`; }).join('\n    ');
  return `
  uniform vec3 popSun, popSky; uniform vec4 popTo; uniform vec2 popR;     // the sun's light, the sky's; the way to the sun on screen (xy), and how much; a tap's reach
  float marked(float a) { return clamp((1.0 - a) * ${f(1 / (1 - POP_MARK))}, 0.0, 1.0); }
  #define POP_TAP(D) s = texture2D(tColor, uv + D * popR); o = 1.0 - marked(s.a); way += D * o; behind += s.rgb * o; n += o;
  vec3 popped(vec3 c, float a, vec2 uv) {
    float me = marked(a);
    if (me < 0.02) return c;
    vec4 s; float o, n = 0.0; vec2 way = vec2(0.0); vec3 behind = vec3(0.0);
    ${taps}
    if (n < 0.01) return c;                                            // (inside them: nothing behind within reach)
    float edge = smoothstep(${f(P.edge[0])}, ${f(P.edge[1])}, length(way) / 8.0); edge *= edge * me;   // (squared: brightest right at the edge, gone softly inwards, never a stroke)
    way = normalize(way + 1e-5); behind /= n;
    float sunny = smoothstep(${f(P.sunny[0])}, ${f(P.sunny[1])}, dot(way, popTo.xy)) * popTo.z, over = smoothstep(${f(P.over[0])}, ${f(P.over[1])}, way.y);
    float own = dot(c, ${LUMA}), there = dot(behind, ${LUMA});
    float alike = 1.0 - smoothstep(${f(P.alike[0])}, ${f(P.alike[1])}, abs(own - there) / max(own + there, 0.02));
    vec3 light = popSun * sunny * ${v3(P.warm)} + popSky * mix(${f(P.under)}, 1.0, over) * ${v3(P.cool)};
    light *= mix(vec3(1.0), c / max(max(c.r, max(c.g, c.b)), 0.02), ${f(P.own)});
    return c + light * edge * mix(${f(P.k[0])}, ${f(P.k[1])}, alike) * max(1.0 - own * ${f(P.white)}, 0.0);
  }`;
}
export const popUniforms = () => ({ popSun: { value: new THREE.Color(0) }, popSky: { value: new THREE.Color(0) }, popTo: { value: new THREE.Vector4() }, popR: { value: new THREE.Vector2() } });

const _to = new THREE.Vector3(), _lamp = new THREE.Color(TUNE.light.lamp.colour);
export function popLight(u, sun, hemi, camera, lamp, w, h) {
  camera.updateMatrixWorld();
  _to.copy(sun.position).sub(sun.target.position).normalize().transformDirection(camera.matrixWorldInverse);
  const across = Math.hypot(_to.x, _to.y);
  u.popTo.value.set(_to.x / Math.max(across, 1e-3), _to.y / Math.max(across, 1e-3), Math.min(1, across * 2), 0);
  u.popSun.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
  const k = lamp * TUNE.lookTest.pop.lamp * TUNE.light.lamp.power / Math.PI, s = hemi.intensity / Math.PI, S = u.popSky.value, c = hemi.color;
  S.setRGB(c.r * s + _lamp.r * k, c.g * s + _lamp.g * k, c.b * s + _lamp.b * k);
  const r = TUNE.lookTest.pop.wide * h;
  u.popR.value.set(r / w, r / h);
}

export function compilePop(renderer, scene, camera, target, material) {
  if (!on) return;
  const g = new THREE.BufferGeometry(), n = [['position', 3], ['normal', 3], ['color', 3], ['aHem', 1], ['skinWeight', 4]];
  for (const [k, size] of n) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * size), size));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(12), 4));
  const root = new THREE.Group(), bone = new THREE.Bone(), m = new THREE.SkinnedMesh(g, material), was = renderer.getRenderTarget();
  m.add(bone); m.bind(new THREE.Skeleton([bone]));
  root.add(m);
  renderer.setRenderTarget(target);
  try { renderer.compile(root, camera, scene); } finally { renderer.setRenderTarget(was); g.dispose(); }
}
