import * as THREE from 'three';
import { box, blob, post } from './batch.js?v=dc17f8a';

const COLS = ['#ff4d4d', '#ffd23f', '#3fd97a', '#4fa8ff', '#ff8a2a'], RED = '#d8322a', WHITE = '#f7f4ec', DARK = '#2a2c2f';
const cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);
const rod = (a, c, r, n = 5) => { const v = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), len = v.length(); return cyl(r, r, len, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2); };
const EAVE = 2.7, OUT = 0.5, RISE = 1.5;

export function xmasHouse(b, E, f, full, fader = () => f) {
  const F = b.fading, S = b.stuff, P = b.props || b.stuff, h = E.house, [x0, z0, x1] = h, bulbs = [];
  const half = Math.min(x1 - x0, h[3] - z0) / 2 + OUT, slope = z => EAVE + RISE * (z - z0 + OUT) / half, door = x0 + 3.5;
  let string = 0, tree = null;
  const run = (pts, every, on, kind = 'chase', size = 0.05) => {
    let k = 0, left = every / 2; const s = string++;
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); (on ? F : P).add(rod(p, q, 0.011, 4), DARK, on || undefined);
      for (; left < len; left += every, k++) { const u = left / len, x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u, z = p[2] + (q[2] - p[2]) * u, c = COLS[(k + s) % COLS.length]; (on ? F : P).add(new THREE.OctahedronGeometry(size).scale(1, 1.3, 1).translate(x, y - 0.03, z), c, on || undefined); bulbs.push({ x, y: y - 0.03, z, c, g: kind === 'twinkle' ? (k * 5 + s) % 6 : k % 4, kind }); }
      left -= len;
    }
  };
  const gz = z0 - OUT - 0.08, gy = EAVE - 0.06;
  if (!full) {
    run([[x0 + 0.4, gy, gz], [x0 + 2.6, gy - 0.1, gz], [x0 + 5, gy, gz], [x0 + 7.4, gy - 0.14, gz], [x0 + 9.4, gy, gz], [x0 + 9.9, gy - 0.9, gz - 0.02], [x0 + 10.1, gy - 1.35, gz - 0.03]], 0.44, f, 'tired');
    sagging(F, f, x0 + 7.7, slope, z0); return { bulbs, full, f };
  }
  run([[x0 - 0.45, gy, gz], [x1 + 0.45, gy, gz]], 0.3, f);
  run([[x0 - OUT, EAVE + 0.06, z0 - OUT], [x0 - OUT + half, EAVE + RISE + 0.12, z0 - OUT + half]], 0.42, f); run([[x1 + OUT, EAVE + 0.06, z0 - OUT], [x1 + OUT - half, EAVE + RISE + 0.12, z0 - OUT + half]], 0.42, f);
  const w = (at, wide, sill, head) => run([[x0 + at - wide / 2 - 0.13, sill - 0.05, z0 - 0.17], [x0 + at - wide / 2 - 0.13, head + 0.12, z0 - 0.17], [x0 + at + wide / 2 + 0.13, head + 0.12, z0 - 0.17], [x0 + at + wide / 2 + 0.13, sill - 0.05, z0 - 0.17]], 0.29, f);
  w(1.5, 1.6, 0.9, 2.1); w(6.4, 2.4, 0.7, 2.1); w(9.6, 1.4, 0.9, 2.1); w(3.5, 1.0, 0.15, 2.05);
  { const t = E.trees[0]; tree = fader([[t.x - t.canopy, t.z - t.canopy, t.x + t.canopy, t.z + t.canopy]], { indoors: false }); const y = t.h + t.canopy * 0.45, r = t.canopy; const p = []; for (let i = 0; i <= 26; i++) { const u = i / 26, a = u * 5 * Math.PI * 2 / 2, q = r * 1.13 * Math.sqrt(1 - 0.92 * u * u); p.push([t.x + Math.cos(a) * q, y - r * 0.2 + u * r * 0.85, t.z + Math.sin(a) * q]); } run(p, 0.36, tree, 'twinkle', 0.055);
    const T = [t.x, y + r * 0.95, t.z]; F.add(rod([t.x, y + r * 0.3, t.z], T, 0.02), DARK, tree); for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * Math.PI + 0.31; F.add(new THREE.ConeGeometry(0.075, 0.27, 4).rotateZ(a - Math.PI / 2).translate(T[0] + Math.cos(a) * 0.13, T[1] + 0.12 + Math.sin(a) * 0.13, T[2]), '#ffd23f', tree); } bulbs.push({ x: T[0], y: T[1] + 0.12, z: T[2] - 0.05, c: '#ffd23f', g: 0, kind: 'twinkle' }); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = door + s * 0.78, z = E.lot[1] + 0.35 + i * 1.05; for (let k = 0; k < 5; k++) S.add(post(x, z, 0.035, k * 0.13 - 0.02, k * 0.13 + 0.109, 7), k % 2 ? WHITE : RED); for (let k = 0; k < 4; k++) S.add(new THREE.TorusGeometry(0.1, 0.035, 5, 3, Math.PI / 4).rotateZ(k * Math.PI / 4).rotateY(s > 0 ? 0 : Math.PI).translate(x - s * 0.1, 0.63, z), k % 2 ? RED : WHITE); }
  [[x0 + 6.0, -0.55, 1.12], [x0 + 7.55, -1.0, 1], [x0 + 9.0, -0.35, 1]].forEach(([x, z, k], i) => deer(S, x, z, k, i === 0, 0.12 - 0.1 * i)); { const [x, z] = [x0 + 6.0, -0.55]; bulbs.push({ x: x - 0.86, y: 1.27, z: z - 0.1, c: '#ff3a2a', g: 1, kind: 'nose' }); }
  santa(F, f, x0 + 8.4, slope(z0 + 1.7) - 0.05, z0 + 1.7); wreath(F, f, door, z0); return { bulbs, full, f, tree };
}
function deer(S, x, z, k, first, a) {
  const g = (q, c) => S.add(q.scale(k, k, k).rotateY(a).translate(x, 0, z), c), TAN = '#c98f55', L = '#8a5a34';
  g(blob(0, 0.72, 0, 0.42, 0.2, 0.17, 1), TAN); g(rod([-0.3, 0.78, 0], [-0.52, 1.08, 0], 0.085, 7), TAN); g(blob(-0.62, 1.15, 0, 0.17, 0.1, 0.09, 1), TAN); g(blob(-0.78, 1.13, 0, first ? 0.062 : 0.04, first ? 0.062 : 0.04, first ? 0.062 : 0.04, 1), first ? '#ff3a2a' : DARK);
  for (const [u, v] of [[-0.26, 0.09], [-0.26, -0.09], [0.28, 0.09], [0.28, -0.09]]) g(rod([u, 0.62, v], [u + (u < 0 ? -0.05 : 0.05), 0, v], 0.034), L);
  for (const s of [-1, 1]) { g(rod([-0.55, 1.22, s * 0.05], [-0.42, 1.52, s * 0.22], 0.021), L); g(rod([-0.48, 1.37, s * 0.135], [-0.64, 1.52, s * 0.2], 0.017), L); g(rod([-0.44, 1.47, s * 0.2], [-0.27, 1.56, s * 0.24], 0.016), L); }
  g(blob(0.42, 0.82, 0, 0.07, 0.07, 0.05, 1), WHITE); g(rod([-0.36, 0.72, 0], [-0.42, 0.98, 0], 0.115, 9), RED); for (const s of [-1, 1]) g(blob(-0.68, 1.2, s * 0.08, 0.015, 0.02, 0.012, 0), DARK);
}
function santa(F, f, x, y, z) {
  const g = (q, c, sway = 1.4) => F.add(q.scale(1.15, 1.15, 1.15).translate(x, y, z), c, f, 1, sway);
  g(blob(0, 0.62, 0, 0.62, 0.66, 0.5, 2), RED); g(cyl(0.6, 0.62, 0.15, 18).scale(1, 1, 0.82).translate(0, 0.55, 0), DARK); g(box(-0.12, 0.47, -0.55, 0.12, 0.65, -0.49), '#ffd23f');
  for (const s of [-1, 1]) { g(blob(s * 0.3, 0.05, -0.18, 0.2, 0.13, 0.3, 1), DARK); g(blob(s * 0.13, 1.5, -0.27, 0.03, 0.036, 0.02, 1), DARK); }
  g(blob(0, 1.42, 0, 0.32, 0.3, 0.3, 2), '#f0c0a0'); g(blob(0, 1.27, -0.16, 0.3, 0.26, 0.2, 1), WHITE); g(blob(0, 1.4, -0.33, 0.055, 0.05, 0.05, 1), '#e88f78'); g(cyl(0.32, 0.33, 0.12, 16).translate(0, 1.62, 0), WHITE); g(cyl(0.05, 0.3, 0.46, 12).rotateZ(-0.28).translate(0.07, 1.86, 0), RED); g(blob(0.2, 2.08, 0, 0.1, 0.1, 0.1, 1), WHITE);
  g(rod([-0.5, 0.95, -0.05], [-0.95, 1.5, -0.12], 0.15, 9), RED); g(blob(-0.99, 1.58, -0.13, 0.15, 0.15, 0.12, 1), WHITE); g(rod([0.52, 0.95, -0.05], [0.72, 0.5, -0.24], 0.15, 9), RED); g(blob(0.73, 0.42, -0.26, 0.13, 0.13, 0.12, 1), WHITE);
}
function sagging(F, f, x, slope, z0) {
  const a = -Math.atan2(slope(1) - slope(0), 1), g = (q, c, u, v, up) => F.add(q.rotateX(a).translate(x + u, slope(z0 + v) + up, z0 + v), c, f);
  g(blob(0, 0, 0, 0.62, 0.17, 0.62, 2), RED, 0, 1.35, 0.1); g(blob(0, 0, 0, 0.34, 0.24, 0.3, 1), RED, 0.12, 1.5, 0.17); g(box(-0.6, -0.02, -0.07, 0.6, 0.03, 0.07), DARK, 0, 1.28, 0.27); g(box(-0.1, 0, -0.08, 0.1, 0.045, 0.08), '#ffd23f', 0.02, 1.28, 0.275);
  for (const s of [-1, 1]) g(blob(0, 0, 0, 0.17, 0.09, 0.24, 1).rotateY(s * 0.5), DARK, s * 0.36, 2.05, 0.08);
  g(blob(0, 0, 0, 0.3, 0.16, 0.27, 1), '#f0c0a0', -0.06, 0.52, 0.12); g(blob(0, 0, 0, 0.29, 0.14, 0.2, 1), WHITE, -0.05, 0.3, 0.13); for (const s of [-1, 1]) g(box(-0.045, 0, -0.012, 0.045, 0.012, 0.012).rotateY(s * 0.7), DARK, -0.06 + s * 0.11, 0.55, 0.275);
  g(blob(0, 0, 0, 0.15, 0.09, 0.42, 1).rotateY(0.9), RED, -0.68, 1.05, 0.08); g(blob(0, 0, 0, 0.12, 0.08, 0.12, 1), WHITE, -0.98, 0.78, 0.08); g(blob(0, 0, 0, 0.15, 0.09, 0.42, 1).rotateY(-0.5), RED, 0.66, 1.0, 0.08); g(blob(0, 0, 0, 0.12, 0.08, 0.12, 1), WHITE, 0.84, 0.66, 0.08);
  F.add(blob(x - 0.1, slope(z0) + 0.1, z0 - 0.06, 0.3, 0.09, 0.1, 1), WHITE, f); F.add(blob(x - 0.12, 2.72, z0 - 0.56, 0.2, 0.2, 0.13, 1), RED, f); F.add(cyl(0.12, 0.03, 0.5, 9).rotateZ(-0.12).translate(x - 0.13, 2.42, z0 - 0.66), RED, f, 1, 0.8); F.add(blob(x - 0.1, 2.14, z0 - 0.66, 0.09, 0.09, 0.09, 1), WHITE, f, 1, 0.8);
}
function wreath(F, f, x, z0) { F.add(new THREE.TorusGeometry(0.2, 0.065, 6, 14).translate(x, 1.72, z0 - 0.1), '#3f8f45', f); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI; F.add(blob(x + Math.cos(a) * 0.2, 1.72 + Math.sin(a) * 0.2, z0 - 0.17, 0.032, 0.032, 0.025, 0), RED, f); } F.add(box(x - 0.13, 1.47, z0 - 0.185, x + 0.13, 1.56, z0 - 0.15), RED, f); }
