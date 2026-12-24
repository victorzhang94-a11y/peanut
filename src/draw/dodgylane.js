import * as THREE from 'three';
import { Batch, box, rectBox, flat, blob, post } from './batch.js?v=e8f617c';
import { TINT } from './numberthree.js?v=e8f617c';
import { PLACES } from '../dodgyhouse.js?v=e8f617c';
import { FAR } from '../farstreet.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';
import * as BOSSES from '../boss.js?v=e8f617c';

const L0 = FAR.lane, DARK = '#26282b', cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n), BULBS = ['#ff4d5e', '#ffd23f', '#3fd98a', '#4fa8ff', '#ff8a2a', '#ff6fb5', '#f4f1e2'];
const vary = (x, k = 0) => { const v = Math.sin(x * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const mid = (r, k) => (r[k] + r[k + 2]) / 2;

const STRINGS = [[-67.9, 0.2], [-69.5, 0.32], [-71.2, 0.24], [-72.9, 0.34], [-74.4, 0.2]], EACH = 6, SPAN = [-6.25, -3.96], UP = 2.45;
const bulbAt = (s, i) => { const u = (i + 0.5) / EACH, [z, sag] = STRINGS[s]; return [SPAN[0] + (SPAN[1] - SPAN[0]) * u, UP - sag * 4 * u * (1 - u) - 0.08, z + (u - 0.5) * 0.5 * (s % 2 ? 1 : -1)]; };
const DOORS = [['#b5533a', 0.02], ['#5f8f86', -0.05], ['#d8b24a', 0.03], ['#8d9aa0', -0.02]];

export function laneStill(b, L) {
  const S = b.stuff, P = b.props, G = b.ground, [x0, x1] = L.x, [z0, z1] = L.z;
  for (let i = 0; i < 9; i++) G.add(flat([x0 - 0.5 + 0.02 * (i % 2), z1 + 0.05 + i * 0.94, x1, z1 + 0.05 + i * 0.94 + 0.02], 0.004), '#5a564e');
  for (const [x, z, r, c] of [[-4.5, -68.9, 0.42, '#5d6468'], [-5.1, -71.3, 0.34, '#565c60'], [-4.4, -73.2, 0.5, '#5d6468']]) G.add(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(r, 1, r * 0.6).translate(x, 0.0055, z), c);
  STRINGS.forEach(([z], s) => { for (let i = 0; i < EACH; i++) { const [x, y, bz] = bulbAt(s, i), n = i < EACH - 1 ? bulbAt(s, i + 1) : [SPAN[1], UP, z]; P.add(blob(x, y, bz, 0.056, 0.072, 0.056, 0), BULBS[(s * 2 + i * 3) % BULBS.length]); const p = i ? [x, y + 0.07, bz] : [SPAN[0], UP, bz]; S.add(wire(p, [n[0], n[1] + (i < EACH - 1 ? 0.07 : 0), n[2]]), DARK); if (!i) S.add(wire([x, y + 0.07, bz], [n[0], n[1] + 0.07, n[2]]), DARK); } });
  const Q = L.pallets; for (let k = 0; k < 5; k++) { S.add(rectBox([Q[0] + 0.04 * (k % 2), Q[1] + 0.1, Q[2] - 0.03, Q[3] - 0.25 + 0.05 * (k % 2)], 0.16 * k, 0.16 * k + 0.04), k % 2 ? '#a08a63' : '#b09a70'); for (const u of [0.1, 0.5, 0.9]) S.add(box(Q[0] + 0.03, 0.16 * k + 0.04, Q[1] + 0.12 + u * 0.95, Q[2] - 0.05, 0.16 * k + 0.16, Q[1] + 0.2 + u * 0.95), '#8b7650'); }
  L.fridges.forEach((r, i) => { if (i !== 1) fridge(S, r, ['#e9e6da', '', '#9fc4bd'][i]); });
  const D = L.doors, step = (D[3] - D[1]) / 4; for (let i = 0; i < 4; i++) if (i !== 2) lean(S, D, step, i, g => g);
  const F = L.phone, pz = mid(F, 1), GREEN = '#2f7a63';
  S.add(rectBox(F, 0, 0.09), '#8f8b82').add(rectBox([F[0], F[1], F[0] + 0.05, F[3]], 0.09, 2.15), GREEN).add(rectBox([F[0], F[1], F[2], F[1] + 0.05], 0.09, 2.15), GREEN).add(rectBox([F[0] - 0.02, F[1] - 0.03, F[2] + 0.02, F[3] + 0.03], 2.15, 2.3), GREEN).add(rectBox([F[0] + 0.01, F[1], F[2] - 0.01, F[3] + 0.034], 2.17, 2.27), '#f1ead6');
  for (const [x, z] of [[F[2] - 0.05, F[1]], [F[2] - 0.05, F[3] - 0.05], [F[0], F[3] - 0.05]]) S.add(box(x, 0.09, z, x + 0.05, 2.15, z + 0.05), GREEN);
  S.add(box(F[0] + 0.05, 0.95, pz - 0.2, F[0] + 0.24, 1.5, pz + 0.18), DARK).add(box(F[0] + 0.24, 1.0, pz - 0.14, F[0] + 0.255, 1.22, pz + 0.12), '#c9cdd1');
  for (const [z, w] of [[-69.4, 1.1], [-72.3, 0.9]]) S.add(box(x1 - 0.028, 1.05, z - w / 2, x1 + 0.02, 1.9, z + w / 2), '#5d5748').add(box(x1 - 0.045, 1.0, z - w / 2 - 0.05, x1 + 0.014, 1.06, z + w / 2 + 0.05), '#8d816d');
  for (const x of [L.gate[0] - 0.04, L.gate[1] + 0.05]) S.add(box(x - 0.064, 0, z0 - 0.07, x + 0.064, 2.3, z0 + 0.07), '#5f4a35'); S.add(box(L.gate[0] - 0.13, 2.24, z0 - 0.055, L.gate[1] + 0.14, 2.36, z0 + 0.055), '#6b533b');
  P.add(new THREE.TorusGeometry(0.1, 0.02, 5, 12, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate((L.gate[0] + L.gate[1]) / 2, 2.16, z0 + 0.07), '#aab0b2');
}
const wire = (a, c) => { const v = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), len = v.length() || 1e-3; return cyl(0.012, 0.012, len, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2); };
function fridge(S, r, c) {
  const f = r[2];
  S.add(rectBox([r[0], r[1] + 0.02, f - 0.05, r[3] - 0.02], 0.06, 1.68), c).add(rectBox([f - 0.045, r[1] + 0.03, f - 0.005, r[3] - 0.03], 0.1, 1.08), c).add(rectBox([f - 0.045, r[1] + 0.03, f - 0.005, r[3] - 0.03], 1.13, 1.65), c).add(rectBox([r[0] + 0.02, r[1] + 0.06, f - 0.07, r[3] - 0.06], 0, 0.07), DARK);
  for (const [y0, y1] of [[0.75, 1.0], [1.2, 1.42]]) S.add(box(f - 0.005, y0, r[3] - 0.13, f + 0.02, y1, r[3] - 0.09), '#b9bfc2');
  S.add(box(f - 0.004, 1.45, r[1] + 0.12, f + 0.004, 1.58, r[1] + 0.26), '#d8402f').add(box(f - 0.004, 1.3, r[1] + 0.2, f + 0.004, 1.4, r[1] + 0.3), '#3f6fae');
}
function lean(S, D, step, i, at) {
  const [c, a] = DOORS[i], z = D[1] + step * (i + 0.5), w = step * 0.47, g = (q, k) => S.add(at(q.rotateZ(0.13).rotateY(a).translate(D[2] - 0.02 - 0.04 * (i % 2), 0, z)), k);
  g(box(-0.045, 0, -w, 0, 1.96, w), c); for (const [y0, y1] of [[0.2, 0.85], [1.05, 1.75]]) g(box(0, y0, -w + 0.09, 0.012, y1, w - 0.09), i % 2 ? '#4b7a72' : '#e6dfcc'); g(blob(0.035, 0.98, w - 0.07, 0.03, 0.03, 0.03, 0), '#d6a93a');
  if (i === 1) g(box(0.012, 1.3, -0.1, 0.02, 1.5, 0.1), '#e2b33c');
}


function movers() {
  const b = new Batch(), parts = {}, L = L0, cut = (name, pivot, draw) => { const from = b.count; draw(); parts[name] = { from, to: b.count, pivot, was: 0 }; }, S = { add: (g, c) => { b.add(g, c); return S; } };
  const [g0, g1] = L.gate, w = g1 - g0 - 0.05, z0 = L.z[0];
  cut('gate', [g0 + 0.03, 0, z0], () => { for (let s = 0, k = 0; s < w - 0.02; s += 0.165, k++) S.add(box(g0 + 0.03 + s, 0.06, z0 - 0.018, g0 + 0.03 + Math.min(w, s + 0.155), 1.9 - 0.05 * (k % 3), z0 + 0.018), ['#6f7f5c', '#7d8f6a', '#647352'][k % 3]); for (const y of [0.35, 1.45]) S.add(box(g0 + 0.03, y, z0 + 0.018, g0 + 0.03 + w, y + 0.1, z0 + 0.05), '#54432f'); S.add(box(g0 + w - 0.12, 1.0, z0 + 0.018, g0 + w - 0.04, 1.12, z0 + 0.06), '#c9cdd1'); });
  cut('fridge', [mid(L.fridges[1], 0), 0, mid(L.fridges[1], 1)], () => fridge(S, L.fridges[1], '#d9a441'));
  const D = L.doors, step = (D[3] - D[1]) / 4; cut('knock', [D[2], 0, D[1] + step * 2.5], () => lean(S, D, step, 2, g => g));
  const F = L.phone, pz = mid(F, 1); cut('phone', [F[0] + 0.28, 1.5, pz - 0.02], () => S.add(box(F[0] + 0.24, 1.44, pz - 0.19, F[0] + 0.32, 1.5, pz + 0.15), '#f1ead6').add(box(F[0] + 0.24, 1.38, pz - 0.19, F[0] + 0.33, 1.46, pz - 0.1), '#f1ead6').add(box(F[0] + 0.24, 1.38, pz + 0.06, F[0] + 0.33, 1.46, pz + 0.15), '#f1ead6'));
  const dx = L.door.x, z = L.z[1], W = [L.end[0] + 0.05, L.x[1]];
  cut('wall', [0, 0, z], () => { S.add(box(W[0], 0, z - 0.1, dx - 0.54, 2.6, z), '#4a4640').add(box(dx + 0.54, 0, z - 0.1, W[1], 2.6, z), '#4a4640').add(box(dx - 0.54, 2.16, z - 0.1, dx + 0.54, 2.6, z), '#4a4640'); for (const x of [dx - 0.55, dx + 0.47]) S.add(box(x, 0, z - 0.02, x + 0.08, 2.2, z + 0.04), '#2f2b27'); S.add(box(dx - 0.55, 2.1, z - 0.02, dx + 0.55, 2.2, z + 0.04), '#2f2b27'); });
  cut('door', [dx - 0.46, 0, z], () => { S.add(box(dx - 0.44, 0.04, z - 0.05, dx + 0.44, 2.07, z), '#7e2230'); for (const [y0, y1] of [[0.2, 0.9], [1.1, 1.9]]) for (const s of [-1, 1]) S.add(box(dx + s * 0.21 - 0.15, y0, z, dx + s * 0.21 + 0.15, y1, z + 0.014), '#932c3b'); S.add(blob(dx + 0.36, 1.02, z + 0.05, 0.04, 0.04, 0.04, 1), '#d6a93a').add(box(dx - 0.09, 1.52, z + 0.014, dx + 0.09, 1.58, z + 0.02), '#d6a93a'); });
  const g = b.geometry(); g.userData = { parts, pos: g.attributes.position.array.slice(), nrm: g.attributes.normal.array.slice() };
  return g;
}
function turn(geo, name, a, axis = 'y') {
  const U = geo.userData, p = U.parts[name];
  if (Math.abs(a - p.was) < 1e-4) return;
  p.was = a;
  const P = geo.attributes.position, N = geo.attributes.normal, s = Math.sin(a), c = Math.cos(a), [ox, oy, oz] = p.pivot;
  for (let i = p.from * 3; i < p.to * 3; i += 3) {
    const x = U.pos[i] - ox, y = U.pos[i + 1] - oy, z = U.pos[i + 2] - oz, nx = U.nrm[i], ny = U.nrm[i + 1], nz = U.nrm[i + 2];
    if (axis === 'y') { P.array[i] = ox + x * c + z * s; P.array[i + 2] = oz - x * s + z * c; N.array[i] = nx * c + nz * s; N.array[i + 2] = -nx * s + nz * c; }
    else if (axis === 'z') { P.array[i] = ox + x * c - y * s; P.array[i + 1] = oy + x * s + y * c; N.array[i] = nx * c - ny * s; N.array[i + 1] = nx * s + ny * c; }
    else P.array[i + 1] = U.pos[i + 1] * (1 - a);
  }
  P.addUpdateRange(p.from * 3, (p.to - p.from) * 3); P.needsUpdate = true; if (axis !== 'squash') { N.addUpdateRange(p.from * 3, (p.to - p.from) * 3); N.needsUpdate = true; }
}


function lights() {
  const pos = [], col = [], runs = [], c = new THREE.Color(), quad = (p, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(c.r * k[i], c.g * k[i], c.b * k[i]); } }, L = L0;
  const run = (kind, colour, draw, i = 0) => { c.set(colour); const from = col.length; draw(); runs.push({ kind, i, from, to: col.length, k: -1 }); };
  const pool = (x, y, z, r, k, n = 14) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, e = (i + 1) / n * 2 * Math.PI; for (const [px, pz, q] of [[x, z, k], [x + Math.cos(e) * r, z + Math.sin(e) * r, 0], [x + Math.cos(a) * r, z + Math.sin(a) * r, 0]]) { pos.push(px, y, pz); col.push(c.r * q, c.g * q, c.b * q); } } };
  const halo = (x, y, z, r, k, n = 10) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, e = (i + 1) / n * 2 * Math.PI; for (const [u, v, q] of [[0, 0, k], [Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(e) * r, Math.sin(e) * r, 0]]) { pos.push(x + u, y + v * 0.68, z + 0.05 - v * 0.73); col.push(c.r * q, c.g * q, c.b * q); } } };
  { const { x, y, w, h } = TINT, z = PLACES.window[1]; run('tint', '#ffffff', () => { quad([[x - w / 2, y - h / 2, z + 0.1], [x + w / 2, y - h / 2, z + 0.1], [x + w / 2, y + h / 2, z + 0.1], [x - w / 2, y + h / 2, z + 0.1]], [1, 1, 1, 1]); quad([[x - w / 2, 0.02, z + 0.1], [x + w / 2, 0.02, z + 0.1], [x + w * 0.7, 0.02, z + 1.3], [x - w * 0.7, 0.02, z + 1.3]], [0.4, 0.4, 0, 0]); }); }
  STRINGS.forEach((_, s) => { for (let i = 0; i < EACH; i++) { const [x, y, z] = bulbAt(s, i); run('bulb', BULBS[(s * 2 + i * 3) % BULBS.length], () => { halo(x, y, z, 0.22, 0.62); pool(x, 0.03 + 0.001 * i, z, 0.8, 0.22); }, s * EACH + i); } });
  L.fridges.forEach((r, i) => run('fridge', '#bfe6ff', () => { const x = r[2] + 0.01; quad([[x, 0.02, r[1] + 0.05], [x, 0.02, r[3] - 0.05], [x + 0.55, 0.02, r[3] + 0.1], [x + 0.55, 0.02, r[1] - 0.1]], [0.5, 0.5, 0, 0]); }, i));
  run('phone', '#ffe9b0', () => { halo(mid(L.phone, 0), 1.7, L.phone[3], 0.7, 0.5, 14); pool(L.phone[2] + 0.1, 0.034, mid(L.phone, 1), 1, 0.45); });
  { const x = L.door.x, z = L.z[1] + 0.05, w = 0.5; run('door', '#ffdf94', () => {
    quad([[x - w, 0, z], [x - w + 0.07, 0, z], [x - w + 0.07, 2.12, z], [x - w, 2.12, z]], [1, 1, 1, 1]); quad([[x + w - 0.07, 0, z], [x + w, 0, z], [x + w, 2.12, z], [x + w - 0.07, 2.12, z]], [1, 1, 1, 1]); quad([[x - w, 2.06, z], [x + w, 2.06, z], [x + w, 2.14, z], [x - w, 2.14, z]], [1, 1, 1, 1]);
    quad([[x - w - 0.45, 0, z - 0.012], [x - w, 0, z - 0.012], [x - w, 2.3, z - 0.012], [x - w - 0.45, 2.3, z - 0.012]], [0, 0.5, 0.5, 0]); quad([[x + w, 0, z - 0.012], [x + w + 0.4, 0, z - 0.012], [x + w + 0.4, 2.3, z - 0.012], [x + w, 2.3, z - 0.012]], [0.5, 0, 0, 0.5]); quad([[x - w, 0.03, z], [x + w, 0.03, z], [x + w + 0.35, 0.03, z + 1.25], [x - w - 0.35, 0.03, z + 1.25]], [0.75, 0.75, 0, 0]); }); }
  { const x = (L.gate[0] + L.gate[1]) / 2, z = L.z[0]; run('gate', '#ffcf7a', () => { quad([[x - 0.72, 0.035, z], [x + 0.72, 0.035, z], [x + 1.15, 0.035, z + 1.9], [x - 1.15, 0.035, z + 1.9]], [0.65, 0.65, 0, 0]); halo(x, 1.1, z - 0.5, 1.1, 0.4, 16); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.userData = { runs, was: Float32Array.from(col) };
  return g;
}
function light(geo, q, k, r = 1, g = 1, b = 1) {
  if (q.kind !== 'tint' && Math.abs(k - q.k) < 0.02) return false;
  q.k = k; const a = geo.attributes.color.array, w = geo.userData.was;
  for (let i = q.from; i < q.to; i += 3) { a[i] = w[i] * k * r; a[i + 1] = w[i + 1] * k * g; a[i + 2] = w[i + 2] * k * b; }
  return true;
}


function room(which) {
  const b = new Batch(), [x0, z0, x1, z1] = L0.room, spin = [], C = { gnomes: ['#6f8f5a', '#d9cda6'], gowns: ['#e9e4d8', '#b9d0d8'], thongs: ['#c9b48a', '#e8dcc0'], party: ['#7a4a5a', '#e6c98a'] }[which], cx = (x0 + x1) / 2;
  b.add(rectBox([x0, z0, x1, z1 + 0.15], -0.02, 0.012), C[0]).add(box(x0, 0, z0 - 0.08, x1, 2.7, z0), C[1]).add(box(x0 - 0.08, 0, z0 - 0.08, x0, 2.7, z1), C[1]).add(box(x1, 0, z0 - 0.08, x1 + 0.08, 2.7, z1), C[1]);
  if (which === 'gnomes') for (let i = 0; i < 40; i++) {
    const r = Math.floor(i / 8), x = x0 + 0.35 + (i % 8 + (r % 2 ? 0.5 : 0)) * 0.4, z = z0 + 0.3 + r * 0.45, y = r < 2 ? 0.5 - 0.25 * r : 0, a = Math.atan2(L0.door.x - x, L0.z[1] + 1 - z), from = b.count, k = 1.35, g = (q, c) => b.add(q.scale(k, k, k).rotateY(a).translate(x, y, z), c);
    g(cyl(0.09, 0.12, 0.2, 8).translate(0, 0.1, 0), ['#3f6fae', '#4f7a5a', '#a8402f', '#c98b2e'][(i * 3) % 4]); g(blob(0, 0.27, 0, 0.075, 0.075, 0.075, 1), '#e6b48f'); g(blob(0, 0.21, 0.05, 0.07, 0.09, 0.05, 1), '#f3f1ea'); g(new THREE.ConeGeometry(0.09, 0.26, 8).translate(0, 0.42, 0.01), i === 17 ? '#3f9fd8' : '#d23a2a'); for (const s of [-1, 1]) g(blob(s * 0.028, 0.285, 0.068, 0.012, 0.014, 0.01, 0), '#1c1c1e');
    spin.push({ from, to: b.count, x, z, was: 0 });
    if (r < 2 && i % 8 === 0) b.add(box(x0 + 0.1, 0, z - 0.25, x1 - 0.1, y, z + 0.27), '#8b6b47');
  }
  if (which === 'gowns') {
    b.add(box(cx - 0.8, 0.72, z0 + 1.5, cx + 0.8, 0.78, z0 + 2.2), '#f6f3ec'); for (const [x, z] of [[-0.72, 1.56], [0.72, 1.56], [-0.72, 2.14], [0.72, 2.14]]) b.add(post(cx + x, z0 + z, 0.03, 0, 0.72, 6), '#b9bfc2');
    b.add(box(cx - 0.25, 0.78, z0 + 1.72, cx + 0.22, 0.84, z0 + 1.95), '#22262b').add(box(cx + 0.1, 0.84, z0 + 1.75, cx + 0.22, 1.12, z0 + 1.92), '#22262b').add(box(cx - 0.22, 1.04, z0 + 1.77, cx + 0.2, 1.14, z0 + 1.9), '#22262b').add(cyl(0.07, 0.07, 0.03, 12).rotateZ(Math.PI / 2).translate(cx + 0.24, 1.05, z0 + 1.83), '#d6a93a').add(box(cx - 0.75, 0.782, z0 + 1.6, cx - 0.25, 0.8, z0 + 2.1), '#2c5f97');
    b.add(cyl(0.02, 0.02, x1 - x0 - 0.2, 6).rotateZ(Math.PI / 2).translate(cx, 1.95, z0 + 0.3), '#b9bfc2');
    ['#2c5f97', '#a8402f', '#4f7a5a', '#d8b24a', '#8a5a6e'].forEach((c, i) => gown(b, x0 + 0.45 + i * 0.58, 1.9, z0 + 0.3 + 0.03 * (i % 2), c, 1)); gown(b, cx + 1.3, 1.02, z0 + 2.2, '#a8402f', 0.66); b.add(post(cx + 1.3, z0 + 2.2, 0.02, 0, 1.04, 6), '#b9bfc2').add(cyl(0.16, 0.16, 0.03, 12).translate(cx + 1.3, 0.015, z0 + 2.2), '#4a4e52').add(blob(cx + 1.3, 1.16, z0 + 2.2, 0.1, 0.09, 0.13, 1), '#d9b48a').add(box(cx + 1.38, 1.18, z0 + 2.16, cx + 1.42, 1.3, z0 + 2.2), '#b98a5a').add(box(cx + 1.18, 1.18, z0 + 2.16, cx + 1.22, 1.3, z0 + 2.2), '#b98a5a');
    for (let i = 0; i < 9; i++) b.add(cyl(0.05, 0.05, 0.1, 8).translate(x0 + 0.25 + 0.14 * i, 1.35, z0 + 0.08), BULBS[i % BULBS.length]); b.add(box(x0 + 0.1, 1.26, z0, x0 + 1.6, 1.3, z0 + 0.16), '#f6f3ec');
  }
  if (which === 'thongs') for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) {
    const from = b.parts.length, x = x0 + 0.33 + i * 0.42, y = 0.5 + r * 0.46, c = ['#2fae7a', '#3f6fae', '#d8402f', '#f0b81e', '#2b2d30', '#ff8a2a', '#e8e4d8'][(i * 2 + r * 3) % 7], z = z0 + 0.03;
    b.add(cyl(0.075, 0.075, 0.03, 10).rotateX(Math.PI / 2).scale(1, 1.15, 1).translate(x + 0.012, y + 0.08, z), c).add(cyl(0.06, 0.06, 0.03, 10).rotateX(Math.PI / 2).translate(x, y - 0.07, z), c).add(box(x - 0.055, y - 0.07, z - 0.015, x + 0.065, y + 0.08, z + 0.015), c);
    b.add(box(-0.012, 0, 0, 0.012, 0.11, 0.02).rotateZ(0.5).translate(x + 0.03, y + 0.02, z + 0.015), '#f4f1e8').add(box(-0.012, 0, 0, 0.012, 0.09, 0.02).rotateZ(-0.7).translate(x + 0.0, y + 0.03, z + 0.015), '#f4f1e8');
    for (let k = from; k < b.parts.length; k++) b.parts[k].g.translate(-x, -y, -z).scale(1.45, 1.45, 1).translate(x, y, z);
  }
  if (which === 'thongs') b.add(box(cx - 0.35, 0, z0 + 1.7, cx + 0.35, 0.9, z0 + 2.2), '#8b6b47').add(box(cx - 0.32, 0.9, z0 + 1.73, cx + 0.32, 0.94, z0 + 2.17), '#7e2230').add(cyl(0.06, 0.06, 0.028, 10).translate(cx, 0.965, z0 + 1.95), '#ffd23f').add(box(cx - 0.055, 0.95, z0 + 1.88, cx + 0.055, 0.98, z0 + 2.06), '#ffd23f');
  if (which === 'party') {
    const TOP = ['#d8402f', '#3f6fae', '#f0b81e', '#4f7a5a', '#8a5a6e', '#e8e4d8', '#ff8a2a'], HAT = ['#ffd23f', '#4fa8ff', '#ff6fb5', '#3fd98a'];
    [[-1.3, 0.6], [-0.55, 0.5], [0.3, 0.55], [1.15, 0.7], [-1.05, 1.5], [0.95, 1.6], [-0.1, 1.15]].forEach(([dx, dz], i) => {
      const x = cx + dx, z = z0 + dz, a = Math.atan2(L0.door.x - x, L0.z[1] + 1 - z), g = (q, c) => b.add(q.rotateY(a).translate(x, 0, z), c), skin = ['#e6b48f', '#c98f68', '#8a5a3c', '#f0c9a8'][i % 4];
      for (const s of [-1, 1]) { g(box(s * 0.09 - 0.07, 0, -0.08, s * 0.09 + 0.07, 0.8, 0.08), ['#2c2f38', '#3b4a66', '#4a3d32'][i % 3]); g(box(s * 0.26 - 0.05, 0.82, -0.06, s * 0.26 + 0.05, 1.35, 0.06), TOP[i]); }
      g(box(-0.2, 0.78, -0.12, 0.2, 1.38, 0.12), TOP[i]); g(blob(0, 1.56, 0, 0.13, 0.15, 0.135, 1), skin); g(new THREE.ConeGeometry(0.1, 0.26, 8).translate(0, 1.8, 0), HAT[i % 4]);
      if (i === 6) { g(box(-0.24, 0.98, 0.14, 0.24, 1.02, 0.5), '#e8e4d8'); g(cyl(0.17, 0.17, 0.14, 14).translate(0, 1.09, 0.32), '#f6d5df'); for (let k = 0; k < 5; k++) g(cyl(0.008, 0.008, 0.08, 4).translate(-0.1 + 0.05 * k, 1.2, 0.32), HAT[k % 4]); }
    });
    for (let i = 0; i < 11; i++) { const x = x0 + 0.3 + i * 0.3; b.add(blob(x, 2.3 - 0.35 * Math.sin(Math.PI * i / 10) + 0.05 * (i % 2), z0 + 0.12, 0.12, 0.15, 0.12, 1), BULBS[i % BULBS.length]); }
    for (let i = 0; i < 26; i++) b.add(flat([-0.03, -0.03, 0.03, 0.03], 0).rotateY(i).translate(x0 + 0.2 + (x1 - x0 - 0.4) * vary(i, 1), 0.016 + 0.0006 * i, z0 + 0.3 + 2.4 * vary(i, 2)), BULBS[i % BULBS.length]);
  }
  const g = b.geometry(); g.userData = { spin, pos: g.attributes.position.array.slice(), nrm: g.attributes.normal.array.slice() };
  return g;
}
function gown(b, x, y, z, c, k) {
  const g = (q, col = c) => b.add(q.scale(k, k, k).translate(x, y, z), col);
  g(box(-0.2, -1.15, -0.05, 0.2, -0.02, 0.05)); for (const s of [-1, 1]) g(box(-0.055, -0.55, -0.045, 0.055, 0, 0.045).rotateZ(s * 0.35).translate(s * 0.2, -0.04, 0)); g(box(-0.03, -1.14, 0.05, 0.03, -0.05, 0.056), '#f4f1e8'); g(box(-0.21, -0.62, -0.055, 0.21, -0.55, 0.058), '#f3e9c4'); g(cyl(0.008, 0.008, 0.1, 4).translate(0, 0.03, 0), '#b9bfc2');
}
function shuffle(geo, n, you) {
  const U = geo.userData, P = geo.attributes.position, N = geo.attributes.normal;
  U.spin.forEach((q, i) => {
    const base = Math.atan2(L0.door.x - q.x, L0.z[1] + 1 - q.z), to = Math.atan2(you.x - q.x, you.z - q.z) - base, a = q.was = i % 5 === n % 5 ? to + 0.35 * (vary(i, n) - 0.5) : to * 0.9, s = Math.sin(a), c = Math.cos(a);
    for (let j = q.from * 3; j < q.to * 3; j += 3) { const x = U.pos[j] - q.x, z = U.pos[j + 2] - q.z, nx = U.nrm[j], nz = U.nrm[j + 2]; P.array[j] = q.x + x * c + z * s; P.array[j + 2] = q.z - x * s + z * c; N.array[j] = nx * c + nz * s; N.array[j + 2] = -nx * s + nz * c; }
  });
  P.needsUpdate = N.needsUpdate = true;
}


export function makeLane(make, D) {
  const V = { which: D.room, room: null, k: 0, open: 0, turned: 0, make };
  V.moves = make(movers(), 'lane', undefined, true);
  V.lights = make(lights(), 'lanelights', new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  V.moves.frustumCulled = V.lights.frustumCulled = true;
  return V;
}
const TINTS = [0.92, 0.33, 0.58, 0.12, 0.47], C0 = new THREE.Color(), C1 = new THREE.Color();
const FLICKER = new Set([2, 9, 13, 20, 27]);
const show = (m, on) => { if (m && m.visible !== on) m.visible = on; return on; };
export function syncLane(V, game, t, seen) {
  const A = game.dodgy.lane, geo = V.moves.geometry, lit = V.lights.geometry;
  if (!show(V.moves, seen)) { show(V.lights, false); show(V.room, false); return; }
  const goons = BOSSES['laneOpen'], want = A.open || (goons ? goons(game) : false) ? 1 : 0;
  V.k += Math.max(-0.045, Math.min(want ? 0.022 + 0.03 * V.k : 0.045, want - V.k)); V.open += Math.max(-0.06, Math.min(0.03, (A.door ? 1 : 0) - V.open));
  turn(geo, 'gate', 1.62 * V.k + (V.k > 0 && V.k < 1 ? 0.02 * Math.sin(t * 21) : 0));
  turn(geo, 'fridge', A.rattle > 0 ? 0.045 * Math.sin(t * 47) * Math.min(1, A.rattle * 2) : 0);
  turn(geo, 'knock', A.knock > 0 ? -0.07 * Math.max(0, Math.sin((1.2 - A.knock) * 15.7)) : 0, 'z');
  turn(geo, 'phone', A.ring > 1.1 && A.n >= 0 ? 0.09 * Math.sin(t * 60) : 0);
  turn(geo, 'door', 1.75 * V.open); turn(geo, 'wall', 0.62 * V.open, 'squash');
  show(V.lights, true);
  const R = lit.userData.runs, u = t / TUNE.dodgy.tint, n = Math.floor(u); let wrote = false;
  C0.setHSL(TINTS[(n + TINTS.length - 1) % TINTS.length], 1, 0.5).lerp(C1.setHSL(TINTS[n % TINTS.length], 1, 0.5), Math.min(1, (u - n) * 4));
  for (let i = 0; i < R.length; i++) {
    const q = R[i]; let k = A.glow;
    if (q.kind === 'tint') { wrote = light(lit, q, 1, C0.r, C0.g, C0.b) || wrote; continue; }
    if (q.kind === 'bulb') k *= FLICKER.has(q.i) ? (Math.sin(t * 23 + q.i) * Math.sin(t * 7.3 + q.i * 2) > -0.25 ? 1 : 0.08) : 0.82 + 0.18 * Math.sin(t * 1.7 + q.i * 1.3);
    else if (q.kind === 'fridge') k *= q.i === 1 && A.rattle > 0 ? (Math.sin(t * 40) > 0 ? 1.4 : 0.1) : 0.8;
    else if (q.kind === 'phone') k *= A.n > 0 || A.ring > 1.1 ? (Math.sin(t * 16) > 0 ? 1.5 : 0.5) : 0.7;
    else if (q.kind === 'door') k *= A.door ? 0.35 : A.hush ? 0.75 + 0.25 * Math.abs(Math.sin(t * 5.8)) : 1;
    else k *= V.k * (0.8 + 0.2 * Math.sin(t * 2.1));
    wrote = light(lit, q, k) || wrote;
  }
  if (wrote) lit.attributes.color.needsUpdate = true;
  if (V.open > 0 && (!V.room || V.which !== game.dodgy.room)) { V.which = game.dodgy.room; if (V.room) { V.room.removeFromParent(); V.room.geometry.dispose(); } V.room = V.make(room(V.which), 'room'); }
  if (show(V.room, V.open > 0.02) && V.turned !== A.turned) { V.turned = A.turned; if (V.which === 'gnomes') shuffle(V.room.geometry, A.turned, game.asPeanut ? game.dog : game.owner); }
}
