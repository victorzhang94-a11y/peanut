import * as THREE from 'three';
import { TUNE } from '../tune.js?v=e8f617c';
import { PAL } from './palette.js?v=e8f617c';
import { OAK } from './furniture.js?v=e8f617c';
import { patchShader } from './patch.js?v=e8f617c';

export const GRAIN = { none: 0, FABRIC: 1, WOOD: 2, PAINTED: 5, LAWN: 8, BARK: 9 };
const hex = c => '#' + new THREE.Color(c).getHexString();
export const FABRICS = new Set([PAL.couch, PAL.couchCushion, PAL.couchStudy, PAL.couchStudyCushion, PAL.sofaBeige, PAL.sofaCushion,
  PAL.throwCream, PAL.throwPink, PAL.linen, PAL.pillow, PAL.doona, PAL.doonaFold, PAL.cushionGrey, PAL.beanbag, PAL.beanbagGrey,
  PAL.dogBedDark, PAL.sage, OAK.fabric].map(hex));
export const WOODS = new Set([OAK.top, OAK.base, OAK.bench, OAK.benchEdge, OAK.chair, PAL.bedTimber, PAL.paleTimber, PAL.oak, PAL.oakLight,
  PAL.wenge, PAL.sofaTimber, PAL.aFrame, PAL.ceilingTimber, '#dcc29d', '#b48a5e', '#c3a37d', '#d9c3a2', '#c7ad87', '#43342b', '#5e4a3c'].map(hex));
export const PAINTED_WOODS = new Set([PAL.shelfWhite, '#f7f6f2'].map(hex));

const _box = new THREE.Box3();
export function grainOf(colour, g) {
  const c = hex(colour);
  if (FABRICS.has(c)) return GRAIN.FABRIC;
  const base = WOODS.has(c) ? GRAIN.WOOD : PAINTED_WOODS.has(c) ? GRAIN.PAINTED : 0;
  if (!base) return 0;
  _box.setFromBufferAttribute(g.attributes.position);
  const x = _box.max.x - _box.min.x, y = _box.max.y - _box.min.y, z = _box.max.z - _box.min.z;
  return base + (y >= x && y >= z ? 2 : z > x ? 1 : 0);
}

const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const FABRIC_PX = 128, WOOD_PX = [256, 64];
let TEX;
export function grainTextures() {
  if (TEX !== undefined) return TEX;
  if (typeof document === 'undefined') return (TEX = null);
  TEX = { fabric: texture(FABRIC_PX, FABRIC_PX, fabricAt(rng(4441))), wood: texture(WOOD_PX[0], WOOD_PX[1], woodAt(rng(7717))) };
  return TEX;
}
function texture(w, h, at) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h), vals = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) vals[j * w + i] = at(i, j);
  const shift = 0.5 - vals.reduce((a, b) => a + b, 0) / vals.length;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = Math.max(0, Math.min(255, Math.round(255 * (vals[j * w + i] + shift)))), o = (j * w + i) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = v; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}
export function noise(rand, cells) {
  const grid = Array.from({ length: cells * cells }, rand), at = (i, j) => grid[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
  const s = t => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), fx = s(x - i), fy = s(y - j);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * fx, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx;
    return a + (b - a) * fy;
  };
}
function fabricAt(rand) {
  const big = noise(rand, 6), small = noise(rand, 24);
  return (i, j) => {
    const u = i / FABRIC_PX, v = j / FABRIC_PX, over = ((i >> 1) + (j >> 1)) % 2 ? 1 : -1, thread = (i % 2 === 0 ? 0.5 : 1) * over;
    return 0.5 + 0.05 * thread + 0.28 * (big(u, v) - 0.5) + 0.16 * (small(u, v) - 0.5);
  };
}
function woodAt(rand) {
  const bands = noise(rand, 8), wave = noise(rand, 4), lines = Array.from({ length: 9 }, () => rand());
  const [W, H] = WOOD_PX;
  return (i, j) => {
    const u = i / W, v = j / H, w = v + 0.04 * (wave(u, v * 0.25) - 0.5) + 0.015 * Math.sin(2 * Math.PI * (u * 2 + v));
    let val = 0.5 + 0.5 * (bands(u * 0.25, ((w % 1) + 1) % 1) - 0.5);
    for (const l of lines) { const d = Math.abs((((w - l) % 1) + 1.5) % 1 - 0.5) * H; if (d < 0.8) val -= 0.2 * (1 - d / 0.8); }
    return val;
  };
}

export function grained(material, k = {}) {
  const G = TUNE.detail.grain, T = grainTextures();
  if (!T) return material;
  const uniforms = {
    uFabric: { value: T.fabric }, uWood: { value: T.wood }, uFabricSize: { value: G.fabric },
    uWoodSize: { value: new THREE.Vector2(G.wood[0], G.wood[1]) }, uFabricK: { value: G.fabricK }, uWoodK: { value: k.wood ?? G.woodK },
    uPaintK: { value: G.doorK },
  };
  material.userData.grain = uniforms;
  return patchShader(material, 'grain', shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGrain;\nvarying float vGrain;\nvarying vec3 vGPos, vGNrm;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvGrain = aGrain; vGPos = position; vGNrm = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vGrain;
varying vec3 vGPos, vGNrm;
uniform sampler2D uFabric, uWood; uniform float uFabricSize, uFabricK, uWoodK, uPaintK; uniform vec2 uWoodSize;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (vGrain > 0.5) {
  vec3 n = abs(vGNrm);
  int na = n.x > n.y ? (n.x > n.z ? 0 : 2) : (n.y > n.z ? 1 : 2);
  float g;
  if (vGrain < 1.5) {
    vec2 uv = na == 1 ? vGPos.xz : (na == 0 ? vGPos.zy : vGPos.xy);
    g = uFabricK * (texture2D(uFabric, uv / uFabricSize).r * 2.0 - 1.0);
  } else {
    bool painted = vGrain > 4.5;
    int code = int(vGrain + 0.5) - (painted ? 5 : 2);
    int ga = code == 0 ? 0 : (code == 1 ? 2 : 1);
    int oa = na == ga ? (ga == 1 ? 0 : 1) : 3 - na - ga;
    vec2 uv = vec2(vGPos[ga], vGPos[oa]);
    g = (painted ? uPaintK : uWoodK) * (texture2D(uWood, uv / uWoodSize).r * 2.0 - 1.0);
  }
  diffuseColor.rgb *= 1.0 + g;
}`);
  });
}
