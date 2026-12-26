import * as THREE from 'three';
import { TUNE } from '../tune.js?v=f075809';

const L = TUNE.light.lamp, GAP = 0.13;
const COLOUR = new THREE.Color(L.colour);

const LAMP = new Float32Array(4), BOX = new Float32Array([0, 0, 1, 1]);
const MAP = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
MAP.magFilter = MAP.minFilter = THREE.LinearFilter;
MAP.clone = () => MAP;
MAP.needsUpdate = true;

let level = 0, made = null;
export const HOUSE_LAMP = {
  get k() { return level; },
  set k(v) {
    level = v;
    const p = v * L.power;
    LAMP[0] = COLOUR.r * p; LAMP[1] = COLOUR.g * p; LAMP[2] = COLOUR.b * p; LAMP[3] = v;
  },
};

const SUN = new Float32Array([1, 0]);
export const HOUSE_SUN = { get k() { return SUN[0]; }, set k(v) { SUN[0] = v; } };
export function sunShare(s) {
  const I = TUNE.light.indoorSun, on = s.sunPower * Math.max(0, s.sun[1]), t = Math.min(1, (on - I.from) / (I.most - I.from));
  return t > 0 ? (I.from + (I.keep - I.from) * t) / on : 1;
}

export function lampRooms(data, unlit = []) {
  if (made === data) return;
  made = data;
  const rooms = (data.indoor || []).filter(id => data.rooms[id] && !unlit.includes(id)).map(id => data.rooms[id]);
  if (!rooms.length) return;
  const m = 4 * L.res, x0 = Math.min(...rooms.map(r => r[0])) - m, z0 = Math.min(...rooms.map(r => r[1])) - m;
  const w = Math.ceil((Math.max(...rooms.map(r => r[2])) + m - x0) / L.res), h = Math.ceil((Math.max(...rooms.map(r => r[3])) + m - z0) / L.res);
  const room = (x, z) => rooms.find(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
  const lit = (x, z) => {
    const r = room(x, z);
    if (!r) return 0;
    const d = Math.hypot((x - (r[0] + r[2]) / 2) / (r[2] - r[0]), (z - (r[1] + r[3]) / 2) / (r[3] - r[1])) / Math.SQRT1_2;
    return 1 - (1 - L.edge) * d;
  };
  const a = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + (i + 0.5) * L.res, z = z0 + (j + 0.5) * L.res;
    a[j * w + i] = Math.round(255 * (lit(x, z) || Math.min(lit(x - GAP, z), lit(x + GAP, z)) || Math.min(lit(x, z - GAP), lit(x, z + GAP))));
  }
  MAP.dispose();
  MAP.image = { data: a, width: w, height: h };
  MAP.needsUpdate = true;
  BOX.set([x0, z0, 1 / (w * L.res), 1 / (h * L.res)]);
}

export function lampAt(x, z) {
  const { data, width: w, height: h } = MAP.image, i = Math.floor((x - BOX[0]) * BOX[2] * w), j = Math.floor((z - BOX[1]) * BOX[3] * h);
  return i < 0 || j < 0 || i >= w || j >= h ? 0 : data[j * w + i] / 255;
}

const f = v => v.toFixed(4), C = THREE.ShaderChunk;
C.lights_pars_begin += `
uniform vec4 uLamp, uLampBox; uniform sampler2D uLampMap; uniform vec2 uSunIn;
float houseRoom(const in vec3 at, out float y) {                     // the map at a point as the camera sees it, none over the ceiling; the house's z runs the other way
  vec3 q = at - viewMatrix[3].xyz;
  y = dot(q, viewMatrix[1].xyz);
  vec2 p = vec2(dot(q, viewMatrix[0].xyz), -dot(q, viewMatrix[2].xyz));
  return texture2D(uLampMap, (p - uLampBox.xy) * uLampBox.zw).r * (1.0 - smoothstep(${f(L.top[0])}, ${f(L.top[1])}, y));
}
vec3 houseLamp(const in vec3 at, const in vec3 n) {
  vec3 up = viewMatrix[1].xyz;
  float y, k = houseRoom(at, y);
  k *= mix(${f(L.floor)}, 1.0, smoothstep(${f(L.off[0])}, ${f(L.off[1])}, y));
  return uLamp.rgb * k * mix(${f(L.side)}, 1.0, 0.5 + 0.5 * dot(n, up));
}`;
C.lights_fragment_begin += `
#if defined( RE_IndirectDiffuse )
  if (uLamp.a > 0.0) irradiance += houseLamp(geometryPosition, geometryNormal);
#endif
if (uSunIn.x < 1.0) { float y; reflectedLight.directDiffuse *= mix(1.0, uSunIn.x, min(houseRoom(geometryPosition, y) * 2.0, 1.0)); }`;
for (const id of ['lambert', 'phong', 'standard', 'physical', 'toon']) {
  Object.assign(THREE.ShaderLib[id].uniforms, { uLamp: { value: LAMP }, uLampBox: { value: BOX }, uLampMap: { value: MAP }, uSunIn: { value: SUN } });
}
