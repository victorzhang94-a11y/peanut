import * as THREE from 'three';
import { ease } from '../ease.js?v=49f6089';
import { Batch } from './batch.js?v=49f6089';
import { clothed } from './wind.js?v=49f6089';
import { popped } from './pop.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

export const MATERIAL = popped(clothed(new THREE.MeshLambertMaterial({ vertexColors: true })));
const SHAPES = new Map();
const ROUND_SEGS = [4, 6], ROUND_BIG = 0.18;
let LITE = false;
export function withLiteRounds(fn) {
  const was = LITE;
  LITE = true;
  try { return fn(); } finally { LITE = was; }
}

export function roundBox(w, h, d, r) {
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  if (!(r > 0)) return new THREE.BoxGeometry(w, h, d);
  const n = LITE ? 3 : ROUND_SEGS[Math.max(w, h, d) > ROUND_BIG ? 1 : 0], g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
  const inner = (u, half, k) => (LITE && Math.abs(u) < half - 1e-6 ? Math.sign(u) * k : u);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.set(inner(v.x, w / 2, hx), inner(v.y, h / 2, hy), inner(v.z, d / 2, hz));
    c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(c);
    if (v.lengthSq() > 0) v.setLength(r);
    v.add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function shape(parent, colour, geometry) {
  (parent.userData.parts || (parent.userData.parts = [])).push({ geometry, colour });
}

export function part(parent, colour, w, h, d, x, y, z) {
  (parent.userData.parts || (parent.userData.parts = [])).push([colour, w, h, d, x, y, z]);
}

export function hem(parent, y0, y1) { parent.userData.parts[parent.userData.parts.length - 1].hem = [y0, y1]; }
const heights = g => { const p = g.attributes.position, i = g.index, out = new Float32Array(i ? i.count : p.count); for (let k = 0; k < out.length; k++) out[k] = p.getY(i ? i.getX(k) : k); return out; };
function hemmed(g, batch, hems) {
  const a = new Float32Array(batch.count);
  batch.parts.forEach((p, k) => {
    if (hems[k]) { const { at: [y0, y1], ys } = hems[k]; for (let i = 0; i < p.n; i++) { const t = Math.min(1, Math.max(0, (y1 - ys[i]) / (y1 - y0))); a[p.start + i] = t * t * (3 - 2 * t); } }
  });
  g.setAttribute('aHem', new THREE.BufferAttribute(a, 1));
  return g;
}

export function seal(root, kind) {
  const joints = [];
  root.traverse(o => { if (o.userData.parts) joints.push(o); });
  joints.forEach((o, i) => {
    const key = `${kind}#${i}`;
    let g = SHAPES.get(key);
    if (!g) {
      const b = new Batch(), hems = [];
      for (const q of o.userData.parts) {
        if (Array.isArray(q)) { const [c, w, h, d, x, y, z] = q; b.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c); continue; }
        if (q.hem) hems[b.parts.length] = { at: q.hem, ys: heights(q.geometry) };
        b.add(q.geometry, q.colour);
      }
      g = hemmed(b.geometry(), b, hems);
      SHAPES.set(key, g);
    }
    const m = new THREE.Mesh(g, MATERIAL);
    m.name = o.name;
    m.castShadow = true;
    o.add(m);
    delete o.userData.parts;
  });
}

export function sealOne(root, kind) {
  const joints = [];
  root.traverse(o => { if (o.userData.parts) joints.push(o); });
  root.updateMatrixWorld(true);
  const key = `${kind}#one`;
  let g = SHAPES.get(key);
  if (!g) {
    const b = new Batch(), inv = root.matrixWorld.clone().invert(), rel = new THREE.Matrix4(), ends = [], hems = [];
    joints.forEach((o, i) => {
      rel.multiplyMatrices(inv, o.matrixWorld);
      for (const q of o.userData.parts) {
        if (q.hem) hems[b.parts.length] = { at: q.hem, ys: heights(q.geometry) };
        const geo = Array.isArray(q) ? new THREE.BoxGeometry(q[1], q[2], q[3]).translate(q[4], q[5], q[6]) : q.geometry.clone();
        b.add(geo.applyMatrix4(rel), Array.isArray(q) ? q[0] : q.colour);
      }
      ends.push(b.count);
    });
    g = hemmed(b.geometry(), b, hems);
    const idx = new Uint16Array(b.count * 4), wt = new Float32Array(b.count * 4);
    for (let v = 0, j = 0; v < b.count; v++) {
      while (v >= ends[j]) j++;
      idx[v * 4] = j; wt[v * 4] = 1;
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wt, 4));
    SHAPES.set(key, g);
  }
  const m = new THREE.SkinnedMesh(g, MATERIAL);
  m.name = kind;
  m.castShadow = true;
  root.add(m);
  m.bind(new THREE.Skeleton(joints));
  for (const o of joints) delete o.userData.parts;
  return m;
}

export function joint(parent, x, y, z, name = '') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.name = name;
  parent.add(g);
  return g;
}

export const drawnBy = new WeakMap();

export const JUMP = 0.5;
export function place(model, x, y, z, rate, dt, jump = JUMP) {
  const f = model.follow;
  if (model.fresh) { f.ox = f.oy = f.oz = 0; }
  else if (Math.hypot(x - f.x, y - f.y, z - f.z) > jump) { f.ox += f.x - x; f.oy += f.y - y; f.oz += f.z - z; }
  f.x = x; f.y = y; f.z = z;
  f.ox = ease(f.ox, 0, rate, dt); f.oy = ease(f.oy, 0, rate, dt); f.oz = ease(f.oz, 0, rate, dt);
  model.root.position.set(x + f.ox, y + f.oy, z + f.oz);
}

export const newFollow = () => ({ x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0 });

export const strideSwing = (stride, leg) => Math.asin(Math.min(1, stride / (4 * leg)));

export const strideAt = (stride, speed, pace) => stride * Math.min(1, Math.max(TUNE.gait.floor, speed / pace));
