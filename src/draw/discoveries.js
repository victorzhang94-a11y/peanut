import * as THREE from 'three';
import { box, blob, post } from './batch.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';

const C = {
  gold: '#d9ad35', goldTop: '#f2cf5c', dino: '#4caf50', dinoDark: '#3a8a3e', belly: '#f2c94c', eye: '#1b1b1b', pink: '#e2558f',
  shell: '#b5702f', swirl: '#e0a050', snail: '#a39b8e', soil: '#5a3e28', worm: '#e48c8c', wormTip: '#c96f73', feather: '#f1efe9',
  quill: '#b7b2a6', nest: '#8b6b45', nestIn: '#5d4630', twig: '#9c7a4e', cone: '#7a5232', scale: '#5e3d22', stem: '#f1ead8',
  cap: '#d23c32', spot: '#fbf7ee', beetle: '#1f3a5a', head: '#151a22', leg: '#151515',
};
const torus = (r, tube, y) => new THREE.TorusGeometry(r, tube, 6, 16).rotateX(Math.PI / 2).translate(0, y, 0);
const SHAPES = {
  coin: () => [[post(0, 0, 0.055, 0, 0.012, 16), C.gold], [post(0, 0, 0.042, 0.012, 0.014, 16), C.goldTop]],
  dino: () => [[box(-0.045, 0.04, -0.06, 0.045, 0.11, 0.06), C.dino], [box(-0.035, 0.09, 0.05, 0.035, 0.15, 0.13), C.dino],
    [box(-0.028, 0.095, 0.08, 0.028, 0.105, 0.135), C.belly], [box(-0.022, 0.05, -0.16, 0.022, 0.085, -0.06), C.dinoDark],
    [box(-0.045, 0, -0.025, -0.015, 0.045, 0.02), C.dinoDark], [box(0.015, 0, -0.025, 0.045, 0.045, 0.02), C.dinoDark],
    [box(-0.037, 0.125, 0.1, -0.033, 0.135, 0.11), C.eye], [box(0.033, 0.125, 0.1, 0.037, 0.135, 0.11), C.eye]],
  hairtie: () => [[torus(0.045, 0.011, 0.011), C.pink]],
  snail: () => [[blob(0, 0.062, -0.015, 0.032, 0.058, 0.058), C.shell], [blob(0.028, 0.062, -0.015, 0.008, 0.032, 0.032), C.swirl],
    [blob(-0.028, 0.062, -0.015, 0.008, 0.032, 0.032), C.swirl], [box(-0.02, 0, -0.08, 0.02, 0.024, 0.09), C.snail],
    [box(-0.017, 0.015, 0.07, 0.017, 0.045, 0.1), C.snail], [post(-0.01, 0.095, 0.004, 0.04, 0.085), C.snail],
    [post(0.01, 0.095, 0.004, 0.04, 0.085), C.snail]],
  worm: () => [[blob(0, 0, 0, 0.12, 0.045, 0.1), C.soil],
    ...[[-0.07, 0.02], [-0.035, -0.015], [0, 0.015], [0.035, -0.01]].map(([x, z]) => [box(x - 0.02, 0.03, z - 0.012, x + 0.02, 0.052, z + 0.012), C.worm]),
    [box(0.05, 0.03, -0.022, 0.08, 0.05, 0.002), C.wormTip]],
  feather: () => [[blob(0, 0.008, 0, 0.035, 0.006, 0.12), C.feather], [box(-0.004, 0.011, -0.15, 0.004, 0.017, 0.11), C.quill]],
  nest: () => [[torus(0.085, 0.038, 0.035), C.nest], [blob(0, 0.018, 0, 0.07, 0.014, 0.07), C.nestIn],
    [box(-0.01, 0.05, 0.1, 0.01, 0.06, 0.17).rotateY(0.5), C.twig], [box(-0.01, 0.04, -0.17, 0.01, 0.05, -0.1).rotateY(-0.4), C.twig]],
  pinecone: () => [[blob(0, 0.04, 0, 0.045, 0.04, 0.075), C.cone],
    ...[-0.045, 0, 0.045].map(z => [box(-0.048, 0.03, z - 0.007, 0.048, 0.07, z + 0.007), C.scale])],
  mushroom: () => [[post(0, 0, 0.02, 0, 0.07), C.stem], [new THREE.SphereGeometry(0.065, 12, 6, 0, 2 * Math.PI, 0, Math.PI / 2).translate(0, 0.065, 0), C.cap],
    ...[[0.032, 0.1, 0], [-0.02, 0.105, 0.03], [-0.01, 0.112, -0.03]].map(([x, y, z]) => [blob(x, y, z, 0.013, 0.008, 0.013), C.spot])],
  beetle: () => [[blob(0, 0.024, -0.005, 0.036, 0.022, 0.05), C.beetle], [blob(0, 0.02, 0.055, 0.02, 0.015, 0.018), C.head],
    ...[-0.025, 0, 0.025].flatMap(z => [[box(-0.062, 0, z - 0.004, -0.03, 0.008, z + 0.004), C.leg], [box(0.03, 0, z - 0.004, 0.062, 0.008, z + 0.004), C.leg]])],
};
export const DRAWN = Object.keys(SHAPES);
const FOLD = [0, -1, 0];
const EPS = 1e-4;
const _v = new THREE.Vector3();

export function addDiscoveries(batch) {
  const parts = {}, k = TUNE.discover.size;
  for (const kind of DRAWN) {
    const start = batch.count;
    for (const [g, c] of SHAPES[kind]()) batch.add(g.scale(k, k, k), c);
    parts[kind] = { start, n: batch.count - start };
  }
  return parts;
}

export function discoveriesOf(mesh, parts) {
  const pos = mesh.geometry.attributes.position, nrm = mesh.geometry.attributes.normal, pieces = [], byKind = {};
  for (const kind of DRAWN) {
    const { start, n } = parts[kind], rest = pos.array.slice(start * 3, (start + n) * 3), N = nrm.array.slice(start * 3, (start + n) * 3);
    let h = 0;
    for (let i = 1; i < rest.length; i += 3) h = Math.max(h, rest[i]);
    const p = { kind, start, n, rest, nrm: N, h, on: true, x: NaN, y: NaN, z: NaN, a: NaN };
    pieces.push(byKind[kind] = p);
  }
  const dv = { mesh, pos, nrmAttr: nrm, pieces, byKind, lo: Infinity, hi: -Infinity };
  for (const p of pieces) place(dv, p, false);
  flush(dv);
  return dv;
}

function place(dv, p, on, x = 0, y = 0, z = 0, a = 0) {
  if (on === p.on && (!on || (Math.abs(x - p.x) < EPS && Math.abs(y - p.y) < EPS && Math.abs(z - p.z) < EPS && Math.abs(a - p.a) < EPS))) return;
  const P = dv.pos.array, N = dv.nrmAttr.array, R = p.rest, M = p.nrm, o = p.start * 3, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < R.length; i += 3) {
    if (!on) { P[o + i] = FOLD[0]; P[o + i + 1] = FOLD[1]; P[o + i + 2] = FOLD[2]; continue; }
    P[o + i] = x + R[i] * c + R[i + 2] * s; P[o + i + 1] = y + R[i + 1]; P[o + i + 2] = z - R[i] * s + R[i + 2] * c;
    N[o + i] = M[i] * c + M[i + 2] * s; N[o + i + 1] = M[i + 1]; N[o + i + 2] = -M[i] * s + M[i + 2] * c;
  }
  Object.assign(p, { on, x, y, z, a });
  dv.lo = Math.min(dv.lo, p.start); dv.hi = Math.max(dv.hi, p.start + p.n);
}
function flush(dv) {
  if (!(dv.hi > dv.lo)) return;
  for (const attr of [dv.pos, dv.nrmAttr]) { attr.addUpdateRange(dv.lo * 3, (dv.hi - dv.lo) * 3); attr.needsUpdate = true; }
  dv.lo = Infinity; dv.hi = -Infinity;
}

export function syncDiscoveries(dv, game, pea = null) {
  if (!dv) return;
  const D = game.discover, lift = TUNE.discover.lift;
  for (const p of dv.pieces) p.want = false;
  for (const f of D ? D.list : []) {
    const p = dv.byKind[f.kind];
    if (!p) continue;
    p.want = true;
    if (f.state === 'carried' && pea && pea.mouth) {
      pea.mouth.getWorldPosition(_v);
      dv.mesh.worldToLocal(_v);
      place(dv, p, true, _v.x, _v.y - TUNE.discover.mouth - p.h / 2, _v.z, pea.root.rotation.y + Math.PI / 2);
    } else place(dv, p, true, f.x, lift, f.z, f.a);
  }
  for (const p of dv.pieces) if (!p.want && p.on) place(dv, p, false);
  flush(dv);
}
