import * as THREE from 'three';
import { box, blob, post } from './batch.js?v=f075809';

export const GLASS = '#2b3540', FRAME = '#f2efe8', GUTTER = '#d6d3cb';
const BLIND = '#e9e4d6', CURTAIN = '#d9cfc0';

function fbox(face, a0, a1, y0, y1, d0, d1) {
  const { x0, z0, x1, z1, out } = face;
  if (z0 === z1) {
    const s = x1 >= x0 ? 1 : -1, p = x0 + s * a0, q = x0 + s * a1, zA = z0 + out[1] * d0, zB = z0 + out[1] * d1;
    return box(Math.min(p, q), y0, Math.min(zA, zB), Math.max(p, q), y1, Math.max(zA, zB));
  }
  const s = z1 >= z0 ? 1 : -1, p = z0 + s * a0, q = z0 + s * a1, xA = x0 + out[0] * d0, xB = x0 + out[0] * d1;
  return box(Math.min(xA, xB), y0, Math.min(p, q), Math.max(xA, xB), y1, Math.max(p, q));
}
const hash = v => { const k = Math.sin(v * 12.9898) * 43758.5453; return k - Math.floor(k); };
const HAIR = 0.003;

export function windowOn(b, face, at, width, sill, head, f = null) {
  const h = width / 2, k = hash(at * 3.1 + sill * 7.7);
  b.add(fbox(face, at - h - 0.06, at + h + 0.06, sill - 0.06, head + 0.06, 0, 0.06), FRAME, f);
  b.add(fbox(face, at - h, at + h, sill, head, 0.03, 0.08), GLASS, f);
  b.add(fbox(face, at - h - 0.1, at + h + 0.1, sill - 0.1, sill - 0.04, 0, 0.14), FRAME, f);
  if (width > 1.1) b.add(fbox(face, at - 0.025, at + 0.025, sill, head - HAIR, 0.07, 0.1 - HAIR), FRAME, f);
  const top = head - 0.02, drop = (head - sill) * (0.4 + 0.4 * hash(at));
  if (k < 0.3) {
    b.add(fbox(face, at - h + 0.03, at - h + 0.28, sill + 0.05, top, 0.085, 0.12), CURTAIN, f);
    b.add(fbox(face, at + h - 0.28, at + h - 0.03, sill + 0.05, top, 0.085, 0.12), CURTAIN, f);
  } else if (k < 0.6) b.add(fbox(face, at - h + 0.03, at + h - 0.03, top - drop, top, 0.085, 0.1), BLIND, f);
  return b;
}

export function doorOn(b, face, at, colour, f = null, step = 0.03) {
  b.add(fbox(face, at - 0.56, at + 0.56, 0, 2.16, 0, 0.04), FRAME, f);
  b.add(fbox(face, at - 0.46, at + 0.46, 0.03, 2.06, 0.02, 0.07), colour, f);
  b.add(fbox(face, at - 0.3, at - 0.1, 1.25, 1.85, 0.07, 0.08), GLASS, f);
  b.add(fbox(face, at + 0.3, at + 0.36, 0.95, 1.05, 0.07, 0.12), '#bdb9b0', f);
  b.add(fbox(face, at - 0.75, at + 0.75, 0, step, -HAIR, 0.55), '#cfcabe', f);
  return b;
}

export function gutters(b, rect, y, f = null, { sides = [true, true, true, true], pipes = ['nw', 'ne'] } = {}) {
  const [x0, z0, x1, z1] = rect, t = 0.1, lo = y - 0.1, hi = y + 0.02, [w, n, e, s] = sides;
  if (n) b.add(box(x0 - 0.02, lo, z0 - t, x1 + 0.02, hi, z0), GUTTER, f);
  if (s) b.add(box(x0 - 0.02, lo, z1, x1 + 0.02, hi, z1 + t), GUTTER, f);
  if (w) b.add(box(x0 - t, lo, z0, x0, hi, z1), GUTTER, f);
  if (e) b.add(box(x1, lo, z0, x1 + t, hi, z1), GUTTER, f);
  const at = { nw: [x0 - t, z0 - t], ne: [x1 + t - 0.07, z0 - t], sw: [x0 - t, z1 + t - 0.07], se: [x1 + t - 0.07, z1 + t - 0.07] };
  for (const k of pipes) b.add(box(at[k][0], 0, at[k][1], at[k][0] + 0.07, lo, at[k][1] + 0.07), GUTTER, f);
  return b;
}

export function downpipe(b, face, at, top, f = null) {
  b.add(fbox(face, at - 0.035, at + 0.035, 0, top - 0.2, 0.01, 0.08), GUTTER, f);
  b.add(fbox(face, at - 0.09, at + 0.09, top - 0.2, top - HAIR, -HAIR, 0.12), '#c4c1b8', f);
  b.add(fbox(face, at - 0.05, at + 0.05, 0.5, 0.56, -HAIR, 0.1), '#9a978f', f);
  return b;
}

export const TAP = '#b8a46a', HOSE = '#2f7d4f';
export function tapOn(b, face, at, y, f = null) {
  b.add(fbox(face, at - 0.03, at + 0.03, y, y + 0.05, 0, 0.1), TAP, f);
  b.add(fbox(face, at - 0.04, at + 0.04, y - 0.1, y, 0.06, 0.09), TAP, f);
  b.add(fbox(face, at - 0.07, at + 0.07, y + 0.05, y + 0.08, 0.03, 0.06), '#4a4f52', f);
  b.add(fbox(face, at + 0.18, at + 0.62, y - 0.25, y + 0.3, 0.04, 0.1), HOSE, f);
  b.add(fbox(face, at + 0.26, at + 0.54, y - 0.17, y + 0.22, 0.1, 0.12), '#276a42', f);
  b.add(fbox(face, at + 0.04, at + 0.18, y - 0.1, y - 0.06, 0.04, 0.09), HOSE, f);
  return b;
}

export const LAMP = '#f1dfa6';
export function wallLight(b, face, at, y, f = null) {
  b.add(fbox(face, at - 0.06, at + 0.06, y, y + 0.3, 0, 0.03), '#3d4146', f);
  b.add(fbox(face, at - 0.07, at + 0.07, y + 0.04, y + 0.26, 0.03, 0.14), LAMP, f);
  b.add(fbox(face, at - 0.08, at + 0.08, y + 0.26, y + 0.3, 0.02, 0.15), '#3d4146', f);
  return b;
}

export const BIN_LIDS = { red: '#b3261e', yellow: '#e1b422', green: '#5d9a3a' };
export function bins(b, x, z, rot = 0, second = BIN_LIDS.yellow) {
  const side = rot % 180 === 90, from = b.parts.length;
  [[BIN_LIDS.red, 0], [second, 0.6]].forEach(([lid, off]) => {
    const cx = side ? x : x + off, cz = side ? z + off : z, w = side ? 0.58 : 0.5, d = side ? 0.5 : 0.58;
    b.add(box(cx - w / 2, 0.05, cz - d / 2, cx + w / 2, 0.92, cz + d / 2), '#38403c');
    b.add(box(cx - w / 2 - 0.02, 0.92, cz - d / 2 - 0.02, cx + w / 2 + 0.02, 1.0, cz + d / 2 + 0.02), lid);
    b.add(box(cx - w / 2 - 0.02, 0, cz - d / 2, cx + w / 2 + 0.02, 0.05, cz + d / 2), '#222522');
  });
  return b.tag('thin', from);
}

export function letterbox(b, x, z) {
  b.add(box(x - 0.04, 0, z - 0.04, x + 0.04, 1.05, z + 0.04), '#4a4640');
  b.add(box(x - 0.16, 1.05, z - 0.12, x + 0.16, 1.27, z + 0.12), '#2f3a33');
  b.add(box(x - 0.14, 1.27, z - 0.1, x + 0.14, 1.3, z + 0.1), '#2f3a33');
  return b;
}

export function potPlant(b, x, z, size = 1) {
  b.add(post(x, z, 0.17 * size, 0, 0.4 * size, 6, 0.24 * size), '#b0643f');
  b.add(blob(x, 0.62 * size, z, 0.3 * size, 0.26 * size, 0.3 * size, 1), '#4b7d3b');
  return b;
}

export function doormat(b, x, z) {
  return b.add(box(x - 0.4, 0.03, z - 0.25, x + 0.4, 0.05, z + 0.25), '#6b5a43');
}

export function acUnit(b, face, at, y, f = null) {
  b.add(fbox(face, at - 0.45, at + 0.45, y, y + 0.65, 0, 0.35), '#d9dbd8', f);
  b.add(fbox(face, at - 0.33, at + 0.33, y + 0.1, y + 0.55, 0.35, 0.37), '#40464b', f);
  return b;
}

export function hoseReel(b, face, at, f = null) {
  b.add(fbox(face, at - 0.25, at + 0.25, 0.4, 0.95, 0, 0.04), '#4a4f52', f);
  b.add(fbox(face, at - 0.2, at + 0.2, 0.45, 0.9, 0.04, 0.22), '#2f7d4f', f);
  b.add(fbox(face, at - 0.07, at + 0.07, 0.6, 0.75, 0.22, 0.26), '#d6a82b', f);
  return b;
}

const HOOD = { t: 0.06, fall: 0.14, fascia: 0.12, bracket: 0.05, drop: 0.42 };
export function porchHood(b, face, at, width, depth, y, colour, f = null) {
  if (face.z0 !== face.z1) throw new Error('porchHood: a wall along x only');
  const s = face.x1 >= face.x0 ? 1 : -1, cx = face.x0 + s * at, oz = face.out[1], H = HOOD;
  const tilt = Math.atan2(H.fall, depth) * oz;
  const g = new THREE.BoxGeometry(width, H.t, Math.hypot(depth, H.fall)).rotateX(tilt).translate(cx, y - H.fall / 2, face.z0 + oz * (depth / 2 + HAIR));
  b.add(g, colour, f);
  b.add(fbox(face, at - width / 2 - 0.01, at + width / 2 + 0.01, y - H.fall - H.fascia, y - H.fall + H.t / 2, depth - 0.03, depth + 0.01), FRAME, f);
  for (const e of [-1, 1]) {
    const a = at + e * (width / 2 - 0.12);
    b.add(fbox(face, a - H.bracket / 2, a + H.bracket / 2, y - H.fall - H.drop, y - 0.1, -HAIR, 0.05), '#8a6b4a', f);
    b.add(fbox(face, a - H.bracket / 2, a + H.bracket / 2, y - H.fall - 0.12, y - H.fall - 0.04, 0.05, depth - 0.04), '#8a6b4a', f);
  }
  return b;
}
