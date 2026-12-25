import * as THREE from 'three';
import { box, blob, post } from './batch.js?v=49f6089';

export const PAINT = {
  small: { walls: '#7cc3b8', roof: '#cf9468', door: '#e8573f' },
  white: { walls: '#e99a93', roof: '#5d7690', door: '#f3ead6' },
  east: { walls: '#eab94c', roof: '#b4573b', door: '#2f7d4f', chimney: '#a86f4c' },
};
const vary = (x, k = 0) => { const v = Math.sin(x * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, small = b => b.props || b.stuff, HAIR = 0.004;
const flatOn = (pts, z, d) => { const p = []; let area = 0; pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; area += x * v - u * y; }); const q = area > 0 ? [...pts].reverse() : pts; for (let i = 1; i < q.length - 1; i++) for (const j of [0, i, i + 1]) p.push(q[j][0], q[j][1], z - d); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
const oval = (x, y, rx, ry, a = 0, n = 10) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, u = Math.cos(t) * rx, v = Math.sin(t) * ry; return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; });
const line = (p, w) => p.slice(1).map((q, i) => { const [x, y] = p[i], dx = q[0] - x, dy = q[1] - y, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2, ex = dx / l * w * 0.3, ey = dy / l * w * 0.3; return [[x + nx - ex, y + ny - ey], [q[0] + nx + ex, q[1] + ny + ey], [q[0] - nx + ex, q[1] - ny + ey], [x - nx - ex, y - ny - ey]]; });
const sheet = (rect, half, u, v, w, h) => { const a = Math.atan2(1.5, half); return box(-w / 2, 0.006, -h / 2, w / 2, 0.03, h / 2).rotateX(-a).translate(rect[0] + u, 2.7 + v * Math.sin(a), rect[1] - 0.5 + v * Math.cos(a)); };

const WEED = ['#6f8f45', '#86a04f', '#9aa552'], blade = (r, h) => { const p = []; for (let i = 0; i < 3; i++) { const a = i * 2.094, e = a + 2.094; p.push(Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(e) * r, 0, Math.cos(e) * r, 0, h, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
function clump(b, x, z, k, h = 0.3) {
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + x * 7, r = 0.05 + 0.05 * vary(x + i, 6); small(b).add(blade(0.035, h * (0.6 + 0.7 * vary(z + i, 5))).rotateX(0.3 * Math.cos(a)).rotateZ(-0.3 * Math.sin(a)).translate(x + Math.cos(a) * r, -0.03, z + Math.sin(a) * r), WEED[(i + k) % 3]); }
  if (k % 3 === 0) small(b).add(blob(x + 0.04, h * 0.95, z, 0.035, 0.03, 0.035, 0), k % 2 ? '#f6f1dc' : '#ffd23f');
}
export function weedy(b, lay) {
  const W = lay.west, sl = W.slats; let k = 0;
  for (let x = sl.x0 + 3.2; x < sl.x1; x += 0.62) clump(b, x + 0.3 * vary(x, 1), sl.z - 0.14 - 0.08 * vary(x, 2), k++, 0.26 + 0.2 * vary(x, 3));
  for (let x = sl.x1 + 0.4; x < W.lot[2] - 3.4; x += 0.95) if (Math.abs(x - (W.small.house[0] + 2.6)) > 0.75) clump(b, x + 0.4 * vary(x, 4), W.lot[1] - 0.2 - 0.15 * vary(x, 5), k++, 0.22 + 0.14 * vary(x, 6));
  const E = lay.east; for (let x = E.lawn[0] + 1.2; x < E.lawn[2] - 0.5; x += 1.7) clump(b, x + 0.6 * vary(x, 7), E.lot[1] - 0.2 - 0.1 * vary(x, 8), k++, 0.2);
}

export function turquoise(b, h, port, f, pf) {
  const S = b.stuff, F = b.fading, P = small(b);
  for (const [u, v, w, d, c] of [[1.75, 1.0, 1.0, 1.2, '#e3b14b'], [3.3, 0.62, 0.8, 0.9, '#8fb9b0'], [2.75, 1.75, 0.7, 0.9, '#d39a78']]) F.add(sheet(h, 2.575, u, v, w, d), c, f);
  { const x0 = h[0] + 0.06, x1 = h[0] + 1.52, z0 = h[1] - 0.8, z1 = h[1] - 0.17, C = '#e08a34', L = '#eda04a';
    S.add(box(x0, 0.08, z0, x1, 0.4, z1), C).add(box(x0, 0.4, z1 - 0.2, x1, 0.86, z1), C).add(box(x0, 0.4, z0, x0 + 0.18, 0.6, z1 - 0.2), C).add(box(x1 - 0.18, 0.4, z0, x1, 0.6, z1 - 0.2), C);
    for (const s of [0, 1]) S.add(box(x0 + 0.19 + s * 0.545, 0.4, z0 - 0.02, x0 + 0.725 + s * 0.545, 0.5, z1 - 0.21), L);
    ['#f6f1dc', '#d8483a', '#3f8fb0', '#ffd23f', '#d8483a'].forEach((c, i) => P.add(box(x0 + 0.24 + i * 0.12, 0.5, z1 - 0.225, x0 + 0.36 + i * 0.12, 0.878, z1 - 0.19), c).add(box(x0 + 0.24 + i * 0.12, 0.864, z1 - 0.222, x0 + 0.36 + i * 0.12, 0.88, z1 - 0.02), c));
    P.add(box(-0.17, -0.05, -0.17, 0.17, 0.06, 0.17).rotateX(1.1).rotateY(0.15).translate(x1 - 0.42, 0.66, z1 - 0.3), '#f6f1dc'); P.add(box(-0.1, 0.06, -0.1, 0.1, 0.066, 0.1).rotateX(1.1 - Math.PI).rotateY(0.15).translate(x1 - 0.42, 0.66, z1 - 0.3), '#ec6f8f'); }
  [[3.86, 0.42, 1.65], [4.22, 0.3, 2.05], [4.55, 0.5, 1.5], [4.84, 0.28, 1.85]].forEach(([u, d, y], i) => { const x = h[0] + u, z = h[1] - d; F.add(post(x, z, 0.022, 0, y, 5), '#5f8f3f', f, 1, 0.6);
    for (const [q, s] of [[0.4, 1], [0.62, -1]]) F.add(blob(x + s * 0.12, y * q, z - 0.02, 0.13, 0.02, 0.075, 0), '#6d9f45', f, 1, 0.6);
    const at = g => g.rotateX(0.35).rotateY((i - 1.5) * 0.16).translate(x, y + 0.03, z - 0.05); for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI; F.add(at(flatOn(oval(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0.085, 0.042, a, 6), 0, 0.02 + 0.002 * (k % 2))), k % 2 ? '#ffc928' : '#ffb01f', f, 1, 0.6); } F.add(at(blob(0, 0, -0.02, 0.115, 0.115, 0.035, 1)), '#6b4423', f, 1, 0.6); });
  { const z = port[1] - 0.34, y = 2.3, x0 = port[0] + 0.1, x1 = port[2] - 0.12; F.add(box(x0, y, z - 0.006, x1, y + 0.012, z + 0.006), '#e8e8e2', pf);
    const tee = (x, c, c2) => { F.add(box(x - 0.17, y - 0.55, z - 0.012, x + 0.17, y - 0.01, z + 0.012), c, pf, 1, 1); for (const s of [-1, 1]) F.add(box(-0.075, -0.2, -0.011, 0.075, 0, 0.011).rotateZ(s * 0.55).translate(x + s * 0.2, y - 0.02, z), c, pf, 1, 1); if (c2) F.add(box(x - 0.172, y - 0.34, z - 0.014, x + 0.172, y - 0.24, z + 0.014), c2, pf, 1, 1); };
    tee(x0 + 0.42, '#f2efe6', '#e2574a'); F.add(box(x0 + 0.78, y - 0.7, z - 0.01, x0 + 1.42, y - 0.005, z + 0.01), '#ffd23f', pf, 1, 1); for (const u of [0.9, 1.1, 1.3]) F.add(box(x0 + u - 0.03, y - 0.702, z - 0.013, x0 + u + 0.03, y - 0.003, z + 0.013), '#f6f1dc', pf, 1, 1);
    tee(x0 + 1.78, '#ec6f8f', null); for (const [u, c] of [[2.12, '#3f8fb0'], [2.3, '#3f8fb0'], [2.5, '#e08a34']]) { F.add(box(x0 + u - 0.045, y - 0.34, z - 0.012, x0 + u + 0.045, y - 0.01, z + 0.012), c, pf, 1, 1); F.add(box(x0 + u - 0.045, y - 0.4, z - 0.11, x0 + u + 0.045, y - 0.32, z + 0.011), c, pf, 1, 1); }
    F.add(box(x0 + 2.62, y - 0.62, z - 0.011, x0 + 2.82, y - 0.01, z + 0.011), '#5b8f6a', pf, 1, 1); }
}

export function pink(b, h, f) {
  const F = b.fading, z = h[1], W = (pts, d, c) => F.add(flatOn(pts.map(([u, y]) => [h[0] + u, y]), z, d), c, f);
  W([[0.02, 0.9], [0.3, 1.05], [0.42, 1.5], [0.28, 1.95], [0.02, 2.1]], HAIR, '#f3c9b4'); W([[0.02, 1.15], [0.2, 1.25], [0.26, 1.55], [0.02, 1.8]], HAIR * 2, '#8fbfc4'); W([[2.0, 2.66], [2.1, 2.5], [2.45, 2.56], [2.6, 2.66]], HAIR, '#f3c9b4');
  const CR = [[5.02, 0.02], [4.9, 0.4], [5.08, 0.72], [4.88, 1.08], [5.02, 1.42], [4.86, 1.75], [5.0, 2.1], [4.92, 2.36], [5.04, 2.68]];
  W([[4.0, 0.3], [4.35, 0.18], [5.1, 0.24], [5.75, 0.2], [5.92, 0.8], [5.86, 1.7], [5.93, 2.3], [5.5, 2.52], [4.9, 2.46], [4.2, 2.54], [3.96, 1.9], [4.05, 1.1]], HAIR, '#1f5f86');
  W([[4.0, 0.3], [4.35, 0.18], [5.1, 0.24], [5.75, 0.2], [5.86, 0.52], [5.2, 0.62], [4.7, 0.5], [4.02, 0.66]], HAIR * 2, '#2f8f6a');
  for (const [u, y, r] of [[4.25, 2.2, 0.03], [5.7, 2.2, 0.035], [4.5, 1.3, 0.025], [5.62, 1.25, 0.03], [4.2, 1.65, 0.03]]) W(oval(u, y, r, r, 0, 6), HAIR * 2, '#fff3c9');
  for (const q of line(CR.slice(1, 6), 0.11)) W(q, HAIR * 3, '#6fc04f');
  for (const [u, y, a] of [[5.27, 0.86, 0.5], [4.63, 1.2, 2.55], [5.27, 1.5, 0.6]]) { W(oval(u, y, 0.27, 0.1, a, 9), HAIR * 3.5, '#6fc04f'); W(oval(u, y, 0.2, 0.018, a, 4), HAIR * 4, '#3f8f45'); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * Math.PI; W(oval(4.92 + Math.cos(a) * 0.36, 1.93 + Math.sin(a) * 0.36, 0.2, 0.088, a, 8), HAIR * (5 + (k % 2) * 0.5), k % 2 ? '#ffd23f' : '#ff9a2f'); }
  W(oval(4.92, 1.93, 0.22, 0.22, 0, 14), HAIR * 6, '#8a4a2a'); W(oval(4.92, 1.93, 0.13, 0.13, 0, 10), HAIR * 6.5, '#b5652f');
  { const X = 5.46, Y = 1.78; W(oval(X, Y, 0.1, 0.19, -0.25, 10), HAIR * 6, '#e8483a'); W(oval(X + 0.05, Y - 0.02, 0.07, 0.17, -0.3, 8), HAIR * 6.5, '#3fae5a'); W([[X + 0.06, Y - 0.12], [X + 0.12, Y - 0.1], [X + 0.2, Y - 0.42], [X + 0.12, Y - 0.4]], HAIR * 5.5, '#3fae5a'); W(oval(X - 0.05, Y + 0.2, 0.09, 0.085, 0, 9), HAIR * 7, '#3a5fd0'); W([[X - 0.12, Y + 0.22], [X - 0.19, Y + 0.17], [X - 0.11, Y + 0.15]], HAIR * 7.5, '#ff8a2a'); W(oval(X - 0.07, Y + 0.22, 0.016, 0.016, 0, 6), HAIR * 8, '#fff'); }
  for (const q of line(CR, 0.02)) W(q, HAIR * 9, '#4a3a38');
  for (let i = 0; i < 8; i++) { const u = 0.52 + i * 0.17, dip = 0.02 * i; const g = box(0, -0.008, -0.72, 0.17, 0.008, 0).rotateX(-0.5).translate(h[0] + u, 2.5 - dip * 0.3, z - 0.02); F.add(g, i % 2 ? '#f6f1dc' : '#ffc23a', f); F.add(box(h[0] + u, 2.02 - dip * 0.3, z - 0.665, h[0] + u + 0.17, 2.16 - dip * 0.3, z - 0.65), i % 2 ? '#f6f1dc' : '#ffc23a', f); }
  { const x = h[0] + 4.3, zr = z + 1.9, y = 2.7 + 1.5 * 2.4 / 3.05; F.add(post(x, zr, 0.02, y - 0.3, y + 1.25, 5), '#aab0b2', f); for (const [k, w] of [[0.7, 0.42], [0.88, 0.36], [1.06, 0.3], [1.22, 0.2]]) F.add(box(-w, -0.01, -0.01, w, 0.01, 0.01).rotateZ(k === 0.88 ? 0.24 : 0.03).translate(x, y + k, zr), '#aab0b2', f);
    const m = (q, c) => F.add(q.translate(x - 0.02, y + 1.36, zr), c, f); m(blob(0, 0, 0, 0.17, 0.09, 0.08, 1).rotateZ(0.35), '#1c1c1e'); m(blob(0.13, 0.12, 0, 0.07, 0.065, 0.06, 1), '#1c1c1e'); m(blob(0.05, 0.1, 0, 0.08, 0.05, 0.063, 1), '#f6f3ec'); m(new THREE.ConeGeometry(0.02, 0.1, 5).rotateZ(-1.6).translate(0.23, 0.12, 0), '#c9cdd1'); m(box(-0.33, -0.1, -0.03, -0.12, -0.06, 0.03), '#1c1c1e'); }
  { const x = h[0] + 1.25, at = g => g.rotateX(-0.22).translate(x, 0.6, z - 0.32), P = small(b); P.add(at(new THREE.CylinderGeometry(0.58, 0.58, 0.18, 20).rotateX(Math.PI / 2)), '#4fb8e0'); P.add(at(new THREE.CylinderGeometry(0.47, 0.47, 0.02, 20).rotateX(Math.PI / 2).translate(0, 0, -0.095)), '#d9f2fb'); for (const [u, v, c] of [[-0.2, 0.12, '#ff8a2a'], [0.18, 0.2, '#ff6fa0'], [0.05, -0.2, '#ffd23f']]) P.add(at(flatOn(oval(u, v, 0.1, 0.055, 0.3, 8), 0, 0.112)), c); }
}
