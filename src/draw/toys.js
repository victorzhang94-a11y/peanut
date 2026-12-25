import * as THREE from 'three';
import { box, blob, post } from './batch.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

const C = { ball: '#2f7fd8', band: '#f2cf3a', kraft: '#b98d5a', tape: '#d9c79a', inside: '#8a6640', pillow: '#efe6d2', piping: '#c9a66b',
  sole: '#f0ede6', slipper: '#e58aa6', pom: '#fbe3ea', bottle: '#9fd3ee', cap: '#2a6fb0', label: '#d8453a' };
const torus = (r, tube) => new THREE.TorusGeometry(r, tube, 6, 18);
const SHAPES = {
  ball: () => [[new THREE.SphereGeometry(0.1, 14, 10), C.ball], [torus(0.1, 0.012), C.band]],
  box: () => [[box(-0.18, -0.13, -0.15, 0.18, 0.13, 0.15), C.kraft], [box(-0.185, 0.115, -0.03, 0.185, 0.135, 0.03), C.tape]],
  flap: () => [[box(-0.12, -0.006, -0.1, 0.12, 0.006, 0.1), C.inside]],
  pillow: () => [[blob(0, 0, 0, 0.26, 0.075, 0.2, 2), C.pillow], [torus(0.2, 0.012).rotateX(Math.PI / 2).scale(1.28, 1, 1), C.piping]],
  slipper: () => [[box(-0.05, -0.04, -0.14, 0.05, -0.015, 0.14), C.sole], [blob(0, -0.005, 0.03, 0.048, 0.035, 0.1), C.slipper],
    [blob(0, 0.028, 0.09, 0.025, 0.02, 0.025), C.pom]],
  bottle: () => [[post(0, 0, 0.065, -0.11, 0.1, 12).rotateZ(Math.PI / 2), C.bottle], [post(0, 0, 0.03, 0.1, 0.15, 10).rotateZ(-Math.PI / 2), C.bottle],
    [post(0, 0, 0.025, 0.15, 0.17, 10).rotateZ(-Math.PI / 2), C.cap]],
  label: () => [[post(0, 0, 0.068, -0.05, 0.05, 12).rotateZ(Math.PI / 2), C.label]],
};
export const PIECES = Object.keys(SHAPES);
const FOLD = [0, -1, 0];
const EPS = 1e-4;
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(),
  _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3();

export function addToys(batch) {
  const parts = {};
  for (const name of PIECES) {
    const start = batch.count;
    for (const [g, c] of SHAPES[name]()) batch.add(g, c);
    parts[name] = { start, n: batch.count - start };
  }
  return parts;
}

export function toysOf(mesh, parts) {
  const pos = mesh.geometry.attributes.position, nrm = mesh.geometry.attributes.normal, pieces = {};
  for (const name of PIECES) {
    const { start, n } = parts[name], rest = pos.array.slice(start * 3, (start + n) * 3), N = nrm.array.slice(start * 3, (start + n) * 3);
    const half = [0, 0, 0];
    for (let i = 0; i < rest.length; i += 3) for (let k = 0; k < 3; k++) half[k] = Math.max(half[k], Math.abs(rest[i + k]));
    pieces[name] = { name, start, n, rest, nrm: N, half, on: true, key: [NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN, NaN], want: false };
  }
  const tv = { mesh, pos, nrmAttr: nrm, pieces, lo: Infinity, hi: -Infinity };
  for (const name of PIECES) fold(tv, pieces[name]);
  flush(tv);
  return tv;
}

function fold(tv, p) {
  if (!p.on) return;
  const P = tv.pos.array, o = p.start * 3;
  for (let i = 0; i < p.rest.length; i += 3) { P[o + i] = FOLD[0]; P[o + i + 1] = FOLD[1]; P[o + i + 2] = FOLD[2]; }
  p.on = false; p.key[0] = NaN;
  tv.lo = Math.min(tv.lo, p.start); tv.hi = Math.max(tv.hi, p.start + p.n);
}
function place(tv, p, x, y, z, a, rx, rz, sx = 1, sy = 1, sz = 1) {
  p.want = true;
  const k = p.key;
  if (p.on && Math.abs(k[0] - x) < EPS && Math.abs(k[1] - y) < EPS && Math.abs(k[2] - z) < EPS && Math.abs(k[3] - a) < EPS &&
    Math.abs(k[4] - rx) < EPS && Math.abs(k[5] - rz) < EPS && Math.abs(k[6] - sx) < EPS && Math.abs(k[7] - sy) < EPS && Math.abs(k[8] - sz) < EPS) return;
  k[0] = x; k[1] = y; k[2] = z; k[3] = a; k[4] = rx; k[5] = rz; k[6] = sx; k[7] = sy; k[8] = sz;
  _e.set(rx, a, rz, 'YXZ');
  _q.setFromEuler(_e);
  _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  _n.setFromMatrix4(_r.makeRotationFromQuaternion(_q));
  const P = tv.pos.array, N = tv.nrmAttr.array, R = p.rest, M = p.nrm, o = p.start * 3, e = _m.elements, f = _n.elements;
  for (let i = 0; i < R.length; i += 3) {
    const vx = R[i], vy = R[i + 1], vz = R[i + 2];
    P[o + i] = e[0] * vx + e[4] * vy + e[8] * vz + e[12];
    P[o + i + 1] = e[1] * vx + e[5] * vy + e[9] * vz + e[13];
    P[o + i + 2] = e[2] * vx + e[6] * vy + e[10] * vz + e[14];
    const nx = M[i], ny = M[i + 1], nz = M[i + 2];
    N[o + i] = f[0] * nx + f[3] * ny + f[6] * nz; N[o + i + 1] = f[1] * nx + f[4] * ny + f[7] * nz; N[o + i + 2] = f[2] * nx + f[5] * ny + f[8] * nz;
  }
  p.on = true;
  tv.lo = Math.min(tv.lo, p.start); tv.hi = Math.max(tv.hi, p.start + p.n);
}
function flush(tv) {
  if (!(tv.hi > tv.lo)) return;
  for (const attr of [tv.pos, tv.nrmAttr]) { attr.addUpdateRange(tv.lo * 3, (tv.hi - tv.lo) * 3); attr.needsUpdate = true; }
  tv.lo = Infinity; tv.hi = -Infinity;
}

export function syncToys(tv, game, pea = null) {
  if (!tv) return;
  const S = game.toys, lift = TUNE.toys.lift, ps = tv.pieces;
  for (const name of PIECES) ps[name].want = false;
  for (const q of S ? S.list : []) {
    if (q.state === 'gone' || !q.on) continue;
    let x = q.x, y = q.y, z = q.z, a = q.a, inMouth = false;
    if (q.state === 'carried' && pea && pea.mouth) {
      pea.mouth.getWorldPosition(_v);
      tv.mesh.worldToLocal(_v);
      x = _v.x; z = _v.z; a = pea.root.rotation.y + Math.PI / 2; inMouth = true;
    }
    const p = ps[q.kind], h = p.half, base = inMouth ? _v.y - TUNE.toys.mouth : y + lift;
    switch (q.kind) {
      case 'ball': place(tv, p, x, base + (inMouth ? 0 : h[1]), z, inMouth ? a : q.ra, q.roll, 0); break;
      case 'box': {
        const torn = q.torn, sy = torn ? 0.45 : 1, t = inMouth ? 0 : q.tip, up = h[1] * sy * Math.cos(t) + h[2] * Math.sin(t);
        place(tv, p, x, base + (inMouth ? -h[1] * sy : up), z, a, t, 0, 1, sy, 1);
        if (torn && !inMouth) place(tv, ps.flap, x + Math.cos(a) * 0.26, lift + 0.006, z - Math.sin(a) * 0.26, a + 0.5, 0, 0);
        break;
      }
      case 'pillow': {
        const k = q.squash, sy = 1 - 0.45 * k, sw = 1 + 0.2 * k;
        place(tv, p, x, base + (inMouth ? -h[1] : h[1] * sy), z, a, 0, 0, sw, sy, sw);
        break;
      }
      case 'slipper': place(tv, p, x, base + (inMouth ? 0 : h[1]), z, a, 0, q.flip); break;
      case 'bottle': {
        place(tv, p, x, base + (inMouth ? 0 : 0.065), z, a, q.roll, 0);
        const L = q.label;
        if (!L.off) place(tv, ps.label, x, base + (inMouth ? 0 : 0.065), z, a, q.roll, 0);
        else if (L.on) place(tv, ps.label, L.x, lift + 0.01, L.z, a + 1.1, 0, 0, 1.15, 0.14, 1.6);
        break;
      }
      default: break;
    }
  }
  for (const name of PIECES) if (!ps[name].want) fold(tv, ps[name]);
  flush(tv);
}
