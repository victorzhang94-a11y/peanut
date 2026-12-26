import * as THREE from 'three';
import { TUNE } from '../tune.js?v=dc17f8a';
import { windAt } from '../daily.js?v=dc17f8a';
import { WAY, leanAt } from '../gusts.js?v=dc17f8a';
import { patchShader } from './patch.js?v=dc17f8a';

export const WIND = { uWind: { value: 0 }, uTime: { value: 0 }, uGust: { value: new THREE.Vector2() }, uClothes: { value: 0 }, uSun: { value: new THREE.Vector2() }, gust: null };
export const leanNow = (x, z) => leanAt(WIND.gust, x, z);

const f = n => n.toFixed(5);
export function gustGLSL() {
  const T = TUNE.gusts, bend = T.bend.map(([m, k, o]) => `${f(m)} * sin(c * ${f(k)} + ${f(o)})`).join(' + ');
  return `uniform vec2 uGust;
float gustPast(vec2 p) { float c = p.y * ${f(WAY[0])} - p.x * ${f(WAY[1])}; return uGust.x - dot(p, vec2(${f(WAY[0])}, ${f(WAY[1])})) - (${bend}); }
float gustBand(float d) { return smoothstep(0.0, ${f(T.rise)}, d) * (1.0 - smoothstep(${f(T.rise)}, ${f(T.rise + T.fall)}, d)); }
float gustLean(float d) {
  float s = clamp((d - ${f(T.over[0] + T.over[1] * 0.7)}) / ${f(T.settle)}, 0.0, 1.0);
  return smoothstep(0.0, ${f(T.over[0])}, d) * (1.0 - smoothstep(${f(T.over[0])}, ${f(T.over[0] + T.over[1])}, d)) - ${f(T.back)} * sin(s * 9.42478) * (1.0 - s) * (1.0 - s);
}`;
}

export function syncWind(game, hour, t, k = 1, sun = null) {
  if (sun) WIND.uSun.value.set(sun[0], sun[2]).divideScalar(Math.max(0.2, sun[1]));
  WIND.uWind.value = (windAt(game.daily, hour) + (game.shower ? game.shower.rain * TUNE.shower.wind : 0)) * k;
  WIND.uTime.value = t;
  const G = WIND.gust = game.gusts || null;
  WIND.uGust.value.set(G ? G.front : 0, G && G.on ? G.k : 0);
  WIND.uClothes.value = game.indoors ? 0 : TUNE.gusts.clothes;
}

export function swaying(material, amp = TUNE.daily.sway.crown) {
  const S = TUNE.daily.sway;
  const uAmp = { value: amp };
  material.userData.sway = true;
  material.userData.swayAmp = uAmp;
  material.onBeforeCompile = shader => {
    shader.uniforms.uGust = WIND.uGust; shader.uniforms.uWind = WIND.uWind; shader.uniforms.uTime = WIND.uTime; shader.uniforms.uAmp = uAmp;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aSway;
uniform float uWind, uTime, uAmp;
${gustGLSL()}`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
{
  float ph = position.x * 0.9 + position.z * 1.3;
  float past = gustPast(position.xz), up = uAmp * max(position.y, 0.0);
  float sw = up * (max(aSway, 0.0) * (uWind + 0.6 * uGust.y * gustBand(past)) * sin(6.2831853 * ${f(S.hz)} * uTime + ph)
    + abs(aSway) * uGust.y * ${f(TUNE.gusts.lean)} * gustLean(past));
  transformed.x += sw * ${f(S.dir[0])};
  transformed.z += sw * ${f(S.dir[1])};
}`);
  };
  material.customProgramCacheKey = () => 'sway';
  return material;
}

export function swayingShadow(mesh, amp) {
  const m = swaying(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), amp), [size, open, stir] = TUNE.gusts.gaps, w = 6.2831853 / size;
  mesh.customDepthMaterial = patchShader(m, 'gaps', shader => {
    shader.uniforms.uSun = WIND.uSun;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uSun; varying vec3 vGap;')
      .replace('#include <project_vertex>', `#include <project_vertex>
float stir = 6.2831853 * ${f(TUNE.daily.sway.hz * 0.6)} * uTime, much = ${f(stir)} * (0.3 + uWind + 2.0 * uGust.y * gustBand(gustPast(position.xz)));
vec2 swung = (transformed.xz - position.xz) / max(position.y, 1.0) * 5.0;   // (the crown's as a whole, so the gaps stay in line through its clumps)
vGap = vec3(transformed.xz - uSun * position.y - swung + much * vec2(sin(stir + position.z), sin(stir * 0.8 + position.x)), aSway);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGap;')
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
if (vGap.z > 0.5) {
  vec2 g = vGap.xy * ${f(w)};
  if (sin(g.x + 1.3 * sin(g.y * 0.71 + 2.0)) * sin(g.y + 1.3 * sin(g.x * 0.83)) > ${f(open)}) discard;
}`);
  });
  return mesh;
}

export function clothed(material) {
  return patchShader(material, 'hem', shader => {
    shader.uniforms.uGust = WIND.uGust; shader.uniforms.uTime = WIND.uTime; shader.uniforms.uClothes = WIND.uClothes;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aHem;\nuniform float uTime, uClothes;\n${gustGLSL()}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
if (aHem > 0.0 && uGust.y * uClothes > 0.0) {
  vec4 at = modelMatrix * vec4(position, 1.0);                       // (the world's z is the house's the other way)
  vec3 way = (viewMatrix * vec4(${f(WAY[0])}, 0.0, ${f(-WAY[1])}, 0.0)).xyz;
  float lee = smoothstep(-0.2, 0.8, dot(normalize(transformedNormal), way)), blow = uGust.y * gustBand(gustPast(vec2(at.x, -at.z)));
  mvPosition.xyz += way * aHem * lee * uClothes * blow * (0.8 + 0.2 * sin(uTime * 17.0 + at.y * 9.0));
  gl_Position = projectionMatrix * mvPosition;
}`);
  });
}
