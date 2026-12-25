import * as THREE from 'three';
import { TUNE } from '../tune.js?v=49f6089';
import { UP } from './furniture.js?v=49f6089';
import { patchShader } from './patch.js?v=49f6089';

const SKIP = new Set(['pillar', 'shower', 'mat', 'dog_crate', 'robot_vacuum', 'toy_ball', 'tug_toy', 'wall_unit']);
export const LEGGED = new Set(['oak_table', 'round_table', 'side_table', 'x_bench', 'bar_stool', 'stool', 'office_chair', 'desk', 'standing_desk',
  'floor_lamp', 'bedside', 'chair']);

const inRoom = (data, x, z) => data.indoor.some(id => { const r = data.rooms[id]; return r && x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]; });

export function contactMap(data, chairs = []) {
  if (typeof document === 'undefined') return null;
  const C = TUNE.detail.contact, rooms = data.indoor.map(id => data.rooms[id]).filter(Boolean);
  const box = [Math.min(...rooms.map(r => r[0])) - C.edge, Math.min(...rooms.map(r => r[1])) - C.edge,
    Math.max(...rooms.map(r => r[2])) + C.edge, Math.max(...rooms.map(r => r[3])) + C.edge];
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((box[2] - box[0]) / C.res); canvas.height = Math.ceil((box[3] - box[1]) / C.res);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
  const OFF = canvas.width + 64;
  const shape = (x0, z0, x1, z1, round, dark, blur) => {
    const px = (x0 - box[0]) / C.res - OFF, py = (z0 - box[1]) / C.res, w = (x1 - x0) / C.res, h = (z1 - z0) / C.res;
    const r = Math.min(round / C.res, w / 2, h / 2);
    g.save();
    g.shadowColor = `rgba(255,255,255,${dark})`; g.shadowBlur = blur / C.res; g.shadowOffsetX = OFF;
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(px + r, py); g.arcTo(px + w, py, px + w, py + h, r); g.arcTo(px + w, py + h, px, py + h, r);
    g.arcTo(px, py + h, px, py, r); g.arcTo(px, py, px + w, py, r); g.closePath();
    g.fill();
    g.restore();
  };
  const things = [...data.things, ...chairs.map(([x, z]) => ({ kind: 'chair', x, z, w: 0.5, d: 0.5, h: 0.78 }))];
  for (const t of things) {
    if (SKIP.has(t.kind) || UP[t.kind] > 0 || !inRoom(data, t.x, t.z)) continue;
    if (LEGGED.has(t.kind)) {
      const k = C.legs / 2;
      shape(t.x - t.w * k, t.z - t.d * k, t.x + t.w * k, t.z + t.d * k, Math.min(t.w, t.d) * k, C.legDark, C.legBlur);
    } else {
      shape(t.x - t.w / 2 - C.grow, t.z - t.d / 2 - C.grow, t.x + t.w / 2 + C.grow, t.z + t.d / 2 + C.grow, 0.06, C.dark, C.blur);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return { canvas, texture, box, res: C.res };
}

export function contactAt(map, x, z) {
  const px = Math.floor((x - map.box[0]) / map.res), py = Math.floor((z - map.box[1]) / map.res);
  if (px < 0 || py < 0 || px >= map.canvas.width || py >= map.canvas.height) return 0;
  return map.canvas.getContext('2d', { willReadFrequently: true }).getImageData(px, py, 1, 1).data[0] / 255;
}

const N = TUNE.detail.blobs.n;
export const BLOBS = { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 1, 0)) };
const MAP = { uContact: { value: null }, uContactBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uContactK: { value: 0 } };

export function contactShade(material, k, map) {
  if (map && MAP.uContact.value !== map.texture) {
    MAP.uContact.value = map.texture;
    MAP.uContactBox.value.set(map.box[0], map.box[1], 1 / (map.box[2] - map.box[0]), 1 / (map.box[3] - map.box[1]));
    MAP.uContactK.value = TUNE.detail.contact.k;
  }
  const uBlobK = { value: k };
  material.userData.contact = uBlobK;
  return patchShader(material, 'contact' + (MAP.uContact.value ? 'Map' : ''), shader => {
    const withMap = !!MAP.uContact.value;
    Object.assign(shader.uniforms, MAP, { uBlobs: BLOBS, uBlobK });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vHouse;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvHouse = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vHouse;
uniform sampler2D uContact; uniform vec4 uContactBox; uniform float uContactK, uBlobK; uniform vec4 uBlobs[${N}];`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float occ = ${withMap ? 'uContactK * texture2D(uContact, (vHouse - uContactBox.xy) * uContactBox.zw).r' : '0.0'};
  for (int i = 0; i < ${N}; i++) {
    vec4 b = uBlobs[i];
    vec2 q = (vHouse - b.xy) / b.z;
    float f = max(1.0 - dot(q, q), 0.0);
    occ = max(occ, uBlobK * b.w * f * f);
  }
  diffuseColor.rgb *= 1.0 - occ;
}`);
  });
}

const CAND = Array.from({ length: 64 }, () => ({ x: 0, z: 0, r: 0, w: 0, d: 0 }));
let nCand = 0;
const NONE = Object.freeze([]);
function candidate(x, z, r, w, cx, cz) {
  if (nCand >= CAND.length || w <= 0.001) return;
  const c = CAND[nCand++];
  c.x = x; c.z = z; c.r = r; c.w = w; c.d = Math.hypot(x - cx, z - cz);
}
const lifted = y => Math.max(0, 1 - Math.max(0, y) / TUNE.detail.blobs.lift);
export function syncBlobs(game, cx, cz, ys = () => 0) {
  const B = TUNE.detail.blobs;
  nCand = 0;
  const o = game.owner, d = game.dog;
  if (o) candidate(o.x, o.z, B.r, lifted(ys(o)), cx, cz);
  if (d) {
    const h = Number.isFinite(d.heading) ? d.heading : 0, s = Math.sin(h) * B.dogLong, c = Math.cos(h) * B.dogLong, w = lifted(ys(d));
    candidate(d.x + s, d.z + c, B.dog, w, cx, cz);
    candidate(d.x - s, d.z - c, B.dog, w, cx, cz);
  }
  const cast = game.cast || NONE;
  for (let i = 0; i < cast.length; i++) { const p = cast[i]; if (Number.isFinite(p.x)) candidate(p.x, p.z, B.r * (p.kid ? 0.7 : 1), lifted(ys(p)), cx, cz); }
  const out = BLOBS.value;
  for (let k = 0; k < N; k++) {
    let best = -1;
    for (let i = 0; i < nCand; i++) if (CAND[i].w > 0 && CAND[i].d <= B.far && (best < 0 || CAND[i].d < CAND[best].d)) best = i;
    if (best < 0) { out[k].set(0, 0, 1, 0); continue; }
    const c = CAND[best];
    out[k].set(c.x, c.z, c.r, c.w);
    c.w = 0;
  }
}
