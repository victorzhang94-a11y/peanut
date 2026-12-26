import * as THREE from 'three';
import { box, rectBox, flat, blob, post, strip } from './batch.js?v=f075809';
import { windowOn, doorOn, GLASS } from './details.js?v=f075809';
import { vary, front, pick, gable, pane } from './housebits.js?v=f075809';
import { paintedOn } from './painted.js?v=f075809';
import { laneStill } from './dodgylane.js?v=f075809';
import { VERANDAH } from '../farstreet.js?v=f075809';
import { DODGY } from '../dodgywords.js?v=f075809';

const STEEL = '#8e9698', DARK = '#2b2d30', FOIL = ['#c9d0d4', '#dfe5e8', '#aeb7bc', '#eef2f3'], RUBBER = '#26282b', WEED = ['#7f9a4e', '#93a352', '#6d8c4a', '#b0a45c'], BOARD = '#d9c69a', PAINT = '#b3261e', BRASS = '#d6a93a', LEAD = '#ff7a1a';
export const TINT = { x: -2.65, y: 1.42, w: 1.9, h: 1.15 };
const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
const bar = (a, c, r, n = 6) => { const v = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), len = v.length(); return cyl(r, r, len, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2); };

export function three(b, L, fader, lit, Y) {
  const l = L.lots[2], h = l.house, f = fader([[h[0] - 0.6, h[1] - 0.6, h[2] + 0.6, h[3] + VERANDAH.deep]], { indoors: false }), q = L.lane;
  f.over = [q.x[0] - 0.7, q.z[1], q.x[1] + 0.15, q.z[0] + 1.6];
  roof(b, h, l.front, f); face(b, l, f, lit); lead(b, l, f);
  couch(b, L.couch); van(b, L.wreck); goods(b, L.goods); row(b, L.row); junk(b, L.junk); lawn(b, L, Y); litter(b, L); signs(b, L); laneStill(b, L.lane);
}


function roof(b, h, z, f) {
  const B = b.fading, y0 = 2.5, z0 = z + 0.12, run = (z0 - h[1] + 0.4) / 2, up = Math.atan2(1.15, run), slope = Math.hypot(1.15, run), sin = Math.sin(up), cos = Math.cos(up);
  const on = (g, x, s, lift = 0) => g.rotateX(up).translate(x, y0 + s * sin + lift * cos, z0 - s * cos + lift * sin);
  B.add(gable(h[0] - 0.4, h[1] - 0.4, h[2] + 0.4, z0, y0, 1.15, 'x'), '#57453d', f);
  for (let x = h[0] - 0.4, k = 0; x < h[2] + 0.3; x += 0.8, k++) if (vary(k, 7) < 0.72) { const s = slope * (0.3 + 0.62 * vary(k, 8)), a = vary(k, 9) < 0.5 ? s / 2 + 0.02 : slope - s / 2 - 0.02; B.add(on(new THREE.BoxGeometry(0.76, 0.02, s), x + 0.4, a, 0.02), pick(['#483832', '#6c5548', '#7a4f40', '#4f4a47', '#8b9290', '#5d4138'], k * 5 + 1), f); }
  const TARP = '#2c5f97', tx = -2.4, ts = 2.35;
  B.add(on(new THREE.BoxGeometry(3.3, 0.03, 3.1).rotateY(0.07), tx, ts, 0.06), TARP, f);
  for (const [x, s, w, d, a] of [[-0.8, 0.5, 0.08, 2.7, 0.2], [0.6, -0.2, 0.07, 2.8, -0.12], [-0.1, 0.9, 2.9, 0.07, 0.1]]) B.add(on(new THREE.BoxGeometry(w, 0.05, d).rotateY(a), tx + x, ts + s, 0.08), '#3f78b4', f);
  B.add(on(new THREE.BoxGeometry(0.8, 0.02, 0.55).rotateY(0.5), tx + 1.55, ts - 1.55, 0.075), '#3f78b4', f);
  for (const [x, s] of [[-1.45, -1.3], [1.4, -1.25], [-1.4, 1.35], [1.45, 1.3], [0.05, 0.1]]) tyre(B, g => on(g, tx + x, ts + s, 0.09), f);
  const lay = (w, d, x, s2, a, c, up2 = 0.05, t = 0.03) => B.add(on(new THREE.BoxGeometry(w, t, d).rotateY(a), x, s2, up2), c, f);
  lay(1.7, 2.1, 3.55, 2.5, -0.06, '#3f7f7a', 0.045); for (let i = 0; i < 6; i++) lay(0.05, 2.08, 2.85 + i * 0.28, 2.5, -0.06, '#5a9992', 0.062, 0.02);
  lay(0.86, 2, 1.5, 2.9, 0.34, '#e6dfcc', 0.055); lay(0.6, 0.7, 1.36, 3.3, 0.34, '#cfc6b0', 0.072, 0.012); lay(0.6, 0.7, 1.66, 2.45, 0.34, '#cfc6b0', 0.072, 0.012); B.add(on(blob(0, 0, 0, 0.05, 0.04, 0.05, 1), 1.92, 2.8, 0.09), '#d6a93a', f);
  lay(1.25, 1, 0.2, 1.05, -0.2, '#b9b14a', 0.067, 0.05); lay(0.9, 0.05, 0.2, 1.05, -0.2, '#8f8838', 0.09, 0.012);
  lay(1.5, 0.75, 2.9, 0.75, 0.1, '#aab2b4', 0.05); for (let i = 0; i < 5; i++) lay(0.14, 1.2, 0.05 + i * 0.17, 3.6, 0.12, ['#a3815b', '#8c6c4b'][i % 2], 0.047);
  for (const [x, s2] of [[2.8, 3.4], [4.2, 1.6], [1, 3.75], [2.15, 2.1], [0.7, 1.4], [-0.3, 0.75], [3.5, 0.6]]) for (const k of [0, 1]) lay(0.23, 0.11, x + 0.03 * k, s2, 0.4 * vary(x, k), k ? '#a8553d' : '#96492f', 0.1 + 0.08 * k, 0.08);
  B.add(on(new THREE.BoxGeometry(0.8, 0.02, 0.8).rotateY(Math.PI / 4), 5.55, 1.2, 0.05), '#f0b81e', f).add(on(new THREE.BoxGeometry(0.1, 0.012, 0.5), 5.55, 1.1, 0.068), '#1c1c1e', f).add(on(new THREE.BoxGeometry(0.3, 0.012, 0.1).rotateY(0.6), 5.45, 1.4, 0.068), '#1c1c1e', f).add(on(new THREE.BoxGeometry(0.3, 0.012, 0.1).rotateY(-0.6), 5.65, 1.4, 0.0685), '#1c1c1e', f);
  const ridge = y0 + 1.15, rz = z0 - run;
  [[-3.8, 1.9], [-3, 1.3], [-2.1, 2.4], [-0.6, 1.5], [0.7, 2.1], [2.3, 1.4], [3.6, 2.6], [5.3, 1.7]].forEach(([x, t], k) => {
    B.add(box(x - 0.025, ridge - 0.2, rz + 0.1, x + 0.025, ridge + t, rz + 0.15), STEEL, f);
    for (let j = 0; j < 3 + k % 3; j++) { const w = 0.62 - 0.09 * j, y = ridge + t - 0.06 - 0.2 * j, a = 0.35 * (vary(k, 3) - 0.5); B.add(box(-w, -0.02, -0.02, w, 0.02, 0.02).rotateZ(a).rotateY(k * 0.7).translate(x, y, rz + 0.125), k % 3 ? '#a9b1b4' : '#c9cdd0', f); }
  });
  B.add(post(5.1, z - 3.6, 0.11, 3, 4.2, 8), '#5b5f63', f).add(post(5.1, z - 3.6, 0.17, 4.2, 4.3, 8), '#4a4e52', f);
  for (const [x, s, r, a, c] of [[-1.15, 0.5, 0.36, 0.5, '#dcdcd6'], [-0.75, 2.75, 0.78, -0.35, '#e4e4de'], [4.45, 0.6, 0.42, -0.5, '#cfcfc8'], [5.7, 3.1, 0.52, 0.3, '#b98a63'], [-3.7, 0.4, 0.3, -0.7, '#dcdcd6'], [3.6, 4.2, 0.36, 0.7, '#dcdcd6']]) {
    const y = y0 + s * sin, dz = z0 - s * cos;
    B.add(cyl(r, r * 0.35, r * 0.34, 14).rotateX(1.0).rotateY(a).translate(x, y + 0.2 + r * 0.75, dz), c, f).add(bar([x, y - 0.05, dz - 0.05], [x, y + 0.2 + r * 0.6, dz - 0.05], 0.03), STEEL, f);
    B.add(bar([x, y + 0.2 + r * 0.75, dz], [x + Math.sin(a) * r * 0.9, y + 0.2 + r * 1.35, dz + Math.cos(a) * r * 0.9], 0.016), DARK, f);
  }
}
function tyre(b, at, f = null, r = 0.32) { b.add(at(cyl(r, r, 0.19, 16).translate(0, 0.095, 0)), RUBBER, f).add(at(cyl(r * 0.52, r * 0.52, 0.196, 12).translate(0, 0.096, 0)), '#55524a', f); }


function face(b, l, f, lit) {
  const h = l.house, B = b.fading, S = b.stuff, w = front(h), z = l.front, d = VERANDAH.deep;
  B.add(rectBox(h, 0, 2.5), '#877a66', f);
  for (const [a, c, y0, y1, colour] of [[-3.85, -3.65, 0.05, 1.1, '#75684f'], [0.95, 1.8, 0.05, 1.5, '#6f6351'], [4.05, 4.3, 0.05, 2.2, '#978a73'], [-1.9, -1, 0.05, 0.7, '#75684f'], [-1.85, -1.05, 1.5, 2.3, '#a39a4e']]) B.add(box(a, y0, z - 0.013, c, y1, z + 0.012), colour, f);
  b.ground.add(flat([h[0], z, h[2], z + d], 0.004), '#7d6b54');
  for (let x = h[0] + 0.3; x < h[2]; x += 0.3) b.ground.add(flat([x, z, x + 0.02, z + d], 0.008), '#5f503d');
  const end = -1.72, vw = h[2] + 0.3 - end, vx = (h[2] + 0.3 + end) / 2; B.add(new THREE.BoxGeometry(vw, 0.07, d + 0.35).rotateX(0.2).rotateZ(-0.018).translate(vx, 2.3 - 0.018 * (vx - 1.15), z + d / 2 + 0.05), '#4a3a33', f);
  for (const x of [-3.75, -3.05, -2.35]) B.add(new THREE.BoxGeometry(0.06, 0.08, d + 0.3).rotateX(0.2).translate(x, 2.34, z + d / 2 + 0.05), '#7b6048', f); B.add(box(-3.8, 2.12, z + d - 0.14, end, 2.2, z + d - 0.07), '#8a6d50', f);
  for (const [x, s, c] of [[-0.5, 0.9, '#7a4f40'], [2.1, 1.3, '#8b9290'], [5.2, 0.8, '#5d4138']]) B.add(new THREE.BoxGeometry(s, 0.075, d + 0.3).rotateX(0.2).rotateZ(-0.018).translate(x, 2.305 - 0.018 * (x - 0.4), z + d / 2 + 0.05), c, f);
  const pz = z + d - 0.1;
  VERANDAH.posts.forEach((x, i) => {
    if (i !== 1) { S.add(box(-0.055, 0, -0.055, 0.055, 2.12, 0.055).translate(x, 0, pz), i === 2 ? '#c9a66b' : '#8d816d'); return; }
    S.add(box(-0.06, 0, -0.06, 0.06, 1.72, 0.06).rotateZ(0.13).translate(x + 0.06, 0.45, pz), '#a39581');
    const JACK = '#d8321f'; S.add(box(x - 0.2, 0, pz - 0.12, x + 0.2, 0.05, pz + 0.12), JACK).add(box(x - 0.11, 0.4, pz - 0.09, x + 0.13, 0.46, pz + 0.09), JACK);
    for (const s of [-1, 1]) for (const [y0, y1, x0, x1] of [[0.05, 0.23, 0.05, 0.27], [0.23, 0.41, 0.27, 0.05]]) S.add(bar([x + s * x0, y0, pz], [x + s * x1, y1, pz], 0.032), JACK);
    S.add(bar([x - 0.42, 0.23, pz], [x + 0.3, 0.23, pz], 0.02), STEEL).add(bar([x - 0.42, 0.23, pz], [x - 0.42, 0.34, pz], 0.02), STEEL);
  });
  const gz = z + d + 0.21, G = '#a7a294';
  B.add(box(0.7, 2.08, gz - 0.06, 6.5, 2.17, gz + 0.06), G, f).add(box(-2.4, -0.045, -0.06, 0, 0.045, 0.06).rotateZ(0.3).translate(0.75, 2.1, gz), G, f).add(bar([-0.6, 1.7, gz], [-0.6, 2.14, gz - 0.12], 0.008), DARK, f);
  const dx = l.door.x, D = '#4c5a60'; let in_ = 0.06;
  const at = (x0, y0, x1, y1, c, out = 0.1) => B.add(box(dx + x0, y0, z + (in_ += 0.0013), dx + x1, y1, z + out), c, f);
  doorOn(B, w, dx - h[0], D, f);
  at(-0.47, 0.04, 0.47, 2.07, D, 0.088); for (const y of [0.35, 1.05, 1.75]) at(-0.452, y, 0.452, y + 0.06, '#38444a', 0.094);
  for (const [x, y, r, c] of [[-0.35, 1.95, 0.05, BRASS], [-0.34, 1.62, 0.065, '#c9cdd1'], [-0.35, 1.36, 0.06, BRASS], [-0.34, 0.93, 0.08, BRASS], [-0.35, 0.68, 0.055, '#c9cdd1'], [-0.34, 0.24, 0.06, BRASS], [0.33, 1.5, 0.06, '#c9cdd1'], [0.33, 0.8, 0.07, BRASS]]) B.add(cyl(r, r, 0.02, 12).rotateX(Math.PI / 2).translate(dx + x, y, z + 0.1), c, f).add(box(dx + x - 0.012, y - r * 0.55, z + 0.1, dx + x + 0.012, y + r * 0.2, z + 0.113), '#1c1c1e', f);
  at(-0.5, 1.18, 0.5, 1.24, '#c9cdd1', 0.11); at(-0.5, 0.5, 0.5, 0.55, '#c9cdd1', 0.11); at(0.02, 0.98, 0.2, 1.17, BRASS, 0.112); at(0.05, 1.86, 0.33, 1.94, '#1c1c1e', 0.1);
  B.add(box(dx + 0.52, 0.05, z + 0.05, dx + 0.58, 2.05, z + 0.75), '#b9b5a8', f);
  windowOn(B, w, TINT.x - h[0], TINT.w, 0.85, 2, f); foil(B, TINT.x - 0.82, TINT.x + 0.76, 0.95, 1.9, z + 0.135, f, 1);
  windowOn(B, w, 0.2 - h[0], 1.2, 0.95, 2, f); foil(B, 0.14, 0.78, 0.98, 1.97, z + 0.1, f, 2);
  windowOn(B, w, 5 - h[0], 1.3, 0.95, 2, f); foil(B, 4.36, 5.64, 0.96, 1.99, z + 0.1, f, 3);
  pane(lit, -0.4, 0.1, 0.95, 2, z, 0.55);
  B.add(box(TINT.x - 1.08, 0.3, z + 0.02, TINT.x - 1.02, 0.84, z + 0.05), DARK, f);
  b.props.add(box(-1.45, 0, -66.9, -1.0, 0.34, -66.55), '#a68658').add(box(1.75, 0, -66.92, 2.1, 0.5, -66.57), '#96784c').add(box(1.82, 0.5, -66.88, 2.12, 0.76, -66.6), '#a98a5c');
}
function foil(B, x0, x1, y0, y1, z, f, k) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.32)), m = 3, s = (x1 - x0) / n, t = (y1 - y0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) B.add(new THREE.BoxGeometry(s * 1.05, t * 1.05, 0.012).rotateX(0.16 * (vary(i + k, j) - 0.5)).rotateY(0.24 * (vary(j + k, i + 5) - 0.5)).translate(x0 + s * (i + 0.5), y0 + t * (j + 0.5), z + 0.004 * ((i + j) % 3)), pick(FOIL, Math.floor(vary(i * 3 + j, k) * 40)), f);
  B.add(new THREE.BoxGeometry(0.2, 0.2, 0.01).rotateX(-0.8).rotateZ(0.5).translate(x0 + 0.1, y1 - 0.02, z + 0.06), FOIL[1], f);
}

function lead(b, l, f) {
  const z = l.front, P = [[8.3, 0.62, -66.1], [8.28, 0.35, -65.95], [8.05, 0.06, -65.6], [7.7, 0.06, -64.9], [7.35, 0.75, -64.5], [7.1, 1.64, -64.35], [6.75, 1.86, -64.3], [6.35, 2.04, -64.35], [5.3, 2.05, -64.7], [4.7, 2.0, -65.2], [4.2, 2.3, -65.6], [2.9, 2.27, -65.72], [1.4, 2.32, -65.6], [-0.2, 2.24, -65.72], [-1.55, 2.25, -65.5], [-1.85, 1.75, -65.42], [-1.85, 1.05, -66.2], [-1.9, 1.0, -66.9]];
  b.stuff.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.35), 64, 0.042, 5), LEAD);
  b.stuff.add(box(8.17, 0.5, -66.2, 8.43, 0.76, -66.13), '#f2efe8').add(box(8.23, 0.55, -66.13, 8.37, 0.7, -66.05), LEAD);
  for (const [y, r] of [[0.05, 0.3], [0.11, 0.26], [0.16, 0.3]]) b.stuff.add(new THREE.TorusGeometry(r, 0.04, 4, 12).rotateX(Math.PI / 2).translate(7.75, y, -65.75), LEAD);
}


function couch(b, [x0, z0, x1, z1]) {
  const S = b.stuff, RUG = '#a8583f', SEAT = '#bd6a4d', m = (x0 + x1) / 2;
  S.add(box(x0, 0.08, z0, x1, 0.42, z1), RUG).add(box(x0, 0.4, z0, x1, 0.86, z0 + 0.24), RUG).add(box(x0, 0.4, z0, x0 + 0.22, 0.62, z1), RUG).add(box(x1 - 0.22, 0.4, z0, x1, 0.62, z1), RUG);
  S.add(box(x0 + 0.23, 0.42, z0 + 0.24, m - 0.01, 0.55, z1 - 0.02), SEAT).add(box(-0.42, -0.06, -0.3, 0.42, 0.07, 0.3).rotateZ(0.12).rotateY(0.2).translate(m + 0.5, 0.54, (z0 + z1) / 2 + 0.16), SEAT);
  b.props.add(box(m + 0.3, 0.63, z0 + 0.5, m + 0.56, 0.64, z0 + 0.72), '#efe7d2').add(blob(m + 0.75, 0.68, z0 + 0.45, 0.12, 0.05, 0.1, 0), '#efe7d2');
  for (const [x, z] of [[x0, z1], [x1, z0], [x1, z1]]) weeds(b, x, z, 4, 0.2);
}

function van(b, c) {
  const S = b.stuff, from = S.parts.length, [x0, z0, x1, z1] = c.rect, y0 = 0.38, y1 = 1.95, V = c.colour, IN = '#3a3632', m = 0.05, X0 = x0 + m, X1 = x1 - m;
  S.add(box(X0 + 0.02, y0 + 0.012, z0 + 1.01, X1 - 0.02, y0 + 0.14, z1 - 0.012), '#4a463f').add(box(X0, y0, z0 + 0.9, X0 + 0.07, y1 - 0.06, z1), V).add(box(X1 - 0.07, y0, z0 + 0.9, X1, y1 - 0.06, z1), V).add(box(X0, y1 - 0.09, z0 + 0.95, X1, y1, z1 + 0.02), V);
  S.add(box(X0 + 0.07, y0 + 0.13, z1 - 1.5, X1 - 0.07, y1 - 0.09, z1 - 1.45), IN);
  S.add(box(X0 + 0.02, y0 + 0.006, z0 + 0.12, X1 - 0.02, 1.12, z0 + 1), V).add(box(X0 + 0.1, 1.1, z0 + 0.5, X1 - 0.1, 1.84, z0 + 0.98), GLASS).add(box(X0 + 0.12, y0 + 0.1, z0 + 0.06, X1 - 0.12, y0 + 0.42, z0 + 0.13), DARK);
  for (const x of [X0 - 0.008, X1 - 0.012]) { S.add(box(x, 0.62, z0 + 1.15, x + 0.02, 1.0, z0 + 2.6), '#9c7a5c').add(box(x, 0.42, z0 + 2.9, x + 0.02, 0.8, z1 - 0.2), '#8a5a40'); }
  for (const [x, z] of [[X0 + 0.22, z0 + 0.7], [X1 - 0.22, z0 + 0.7], [X0 + 0.22, z1 - 0.7], [X1 - 0.22, z1 - 0.7]]) for (let k = 0; k < 3; k++) S.add(box(x - 0.2 + 0.03 * (k % 2), 0.12 * k, z - 0.11, x + 0.2 + 0.03 * (k % 2), 0.12 * k + 0.115, z + 0.11), k % 2 ? '#a8553d' : '#96492f');
  for (const z of [z0 + 1.3, z1 - 0.25]) S.add(box(X0 + 0.05, y1 + 0.03, z - 0.03, X1 - 0.05, y1 + 0.07, z + 0.03), STEEL);
  S.add(cyl(0.13, 0.13, 2.9, 10).rotateX(Math.PI / 2).translate(X1 - 0.22, y1 + 0.2, (z0 + z1) / 2 + 0.55), '#7d2f3a').add(cyl(0.07, 0.07, 2.92, 8).rotateX(Math.PI / 2).translate(X1 - 0.22, y1 + 0.2, (z0 + z1) / 2 + 0.55), '#e2c07a');
  for (const x of [X0 + 0.32, X0 + 0.72]) S.add(box(x - 0.025, y1 + 0.08, z0 + 0.7, x + 0.025, y1 + 0.13, z1 + 0.35), '#b9bfc2'); for (let i = 0; i < 9; i++) S.add(box(X0 + 0.32, y1 + 0.085, z0 + 0.85 + i * 0.42, X0 + 0.72, y1 + 0.12, z0 + 0.89 + i * 0.42), '#a4acae');
  tyre(S, g => g.translate(X0 + 1.02, y1 + 0.02, z0 + 1.7));
  const door = (x, a, colour, s) => { S.add(box(0, y0 + 0.02, -0.03, 0.77, y1 - 0.08, 0.03).rotateY(a).translate(x, 0, z1), colour).add(box(0.16, 1.2, -0.036, 0.6, 1.66, 0.036).rotateY(a).translate(x, 0, z1), GLASS).add(box(0.62, 0.95, s > 0 ? 0.02 : -0.07, 0.72, 1.02, s > 0 ? 0.07 : -0.02).rotateY(a).translate(x, 0, z1), DARK); };
  door(X1, -0.62, '#2f8f86', 1); door(X0, -2.35, V, -1);
  telly(b, X0 + 0.42, y0 + 0.14, z1 - 0.42, 0.1, 1); telly(b, X0 + 1.08, y0 + 0.14, z1 - 0.5, -0.12, 0.92); telly(b, X0 + 0.55, y0 + 0.62, z1 - 0.5, -0.06, 0.9);
  S.add(box(X0 + 0.95, y0 + 0.58, z1 - 0.72, X0 + 1.38, y0 + 0.92, z1 - 0.3), '#b39364');
  S.tag('thin', from);
}
function telly(b, x, y, z, a, k = 1) {
  const g = (q, c) => b.stuff.add(q.scale(k, k, k).rotateY(a).translate(x, y, z), c);
  g(box(-0.3, 0, -0.18, 0.3, 0.46, 0.14), pick(['#5a4a3c', '#43474c', '#6b5a44'], Math.round(k * 25))); g(box(-0.26, 0.05, 0.139, 0.12, 0.41, 0.152), '#9fb4bd'); g(box(0.15, 0.05, 0.139, 0.27, 0.41, 0.15), '#c9bd9a');
  for (const s of [-1, 1]) g(cyl(0.008, 0.008, 0.4, 4).translate(0, 0.2, 0).rotateZ(s * -0.55).translate(s * 0.02, 0.45, -0.04), '#b9bfc2');
}

function goods(b, [x0, z0, x1, z1]) {
  const S = b.stuff, x = (x0 + x1) / 2, SKIN = '#eadfce';
  S.add(box(x0 + 0.08, 0, z0 + 0.1, x1 - 0.1, 0.46, z0 + 0.72), '#a68658').add(box(x0 + 0.2, 0.46, z0 + 0.14, x1 - 0.25, 0.86, z0 + 0.66), '#96784c');
  telly(b, x - 0.2, 0, z0 + 1.05, 0.15, 1.15); telly(b, x + 0.24, 0.02, z0 + 1.62, -0.2, 0.95);
  S.add(box(-0.42, 0, -0.03, 0.42, 0.5, 0.03).rotateX(-0.22).rotateY(0.12).translate(x + 0.05, 0.02, z1 - 0.38), '#1b1d20').add(box(-0.39, 0.03, 0.03, 0.39, 0.47, 0.036).rotateX(-0.22).rotateY(0.12).translate(x + 0.05, 0.02, z1 - 0.38), '#34434f');
  const SHEET = '#8f9f86', q = [[x0 + 0.02, 0.98, z0 + 0.02], [x1 + 0.02, 0.86, z0 + 0.06], [x1 - 0.02, 0.62, z0 + 0.95], [x0 + 0.05, 0.75, z0 + 1.02]], low = [[x0 - 0.04, 0.35, z0 - 0.02], [x1 + 0.08, 0.2, z0 + 0.02], [x1 + 0.06, 0.24, z0 + 1.05], [x0 - 0.02, 0.4, z0 + 1.12]];
  const tris = [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tris.push([q[i], q[j], low[j]], [q[i], low[j], low[i]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap(t => [...t.flat(), ...t[0], ...t[2], ...t[1]]), 3)); g.computeVertexNormals(); S.add(g, SHEET);
  const mx = x1 - 0.16, mz = z1 - 0.95;
  S.add(post(mx, mz, 0.04, 0, 1.05, 8), '#6f7679').add(post(mx, mz, 0.17, 0, 0.1, 8, 0.13), '#a5a198').add(box(mx - 0.12, 1.02, mz - 0.09, mx + 0.12, 1.3, mz + 0.09), '#4d5a66').add(cyl(0.12, 0.12, 0.18, 12).rotateX(Math.PI / 2).translate(mx, 1.3, mz), '#4d5a66').add(box(mx - 0.075, 1.24, mz + 0.085, mx + 0.075, 1.36, mz + 0.1), '#e9e4d6').add(box(mx - 0.02, 1.27, mz + 0.1, mx + 0.06, 1.33, mz + 0.108), '#c8402f');
  const sx = x0 + 0.2, sz = z0 + 1.25, lean = g2 => g2.rotateZ(-0.16).rotateX(-0.1).translate(sx, 0, sz);
  S.add(lean(cyl(0.035, 0.035, 2.05, 7).translate(0, 1.02, 0)), '#aab0b2').add(lean(cyl(0.3, 0.3, 0.03, 20).rotateX(Math.PI / 2 - 0.35).translate(0, 1.92, 0.05)), '#c8241c').add(lean(box(-0.2, -0.045, 0, 0.2, 0.045, 0.012).rotateX(-0.35).translate(0, 1.925, 0.068)), '#f6f3ec').add(blob(sx, 0.08, sz, 0.24, 0.16, 0.22, 0), '#b3aea2');
  const nx = x0 + 0.42, nz = z1 - 0.72, M = (g2, c) => S.add(g2.rotateY(0.5).translate(nx, 0, nz), c);
  M(cyl(0.2, 0.2, 0.03, 14).translate(0, 0.015, 0), '#4a4e52'); M(cyl(0.02, 0.02, 0.7, 6).translate(0, 0.36, 0), STEEL); M(cyl(0.13, 0.17, 0.28, 10).translate(0, 0.82, 0), SKIN); M(cyl(0.19, 0.12, 0.36, 10).translate(0, 1.12, 0), SKIN); M(cyl(0.05, 0.06, 0.12, 8).translate(0, 1.35, 0), SKIN); M(blob(0, 1.5, 0, 0.095, 0.125, 0.105, 1), SKIN);
  M(bar([0.17, 1.24, 0], [0.4, 1.45, 0.04], 0.042), SKIN); M(bar([0.4, 1.45, 0.04], [0.36, 1.78, 0.1], 0.036), SKIN); M(bar([-0.17, 1.24, 0], [-0.26, 0.92, 0.06], 0.042), SKIN);
  M(cyl(0.2, 0.2, 0.02, 14).translate(0, 1.58, 0), '#e2b33c'); M(cyl(0.1, 0.11, 0.11, 12).translate(0, 1.64, 0), '#e2b33c');
  for (const [gx, gz, a, k] of [[x1 - 0.2, z1 - 0.18, 0.3, 1.1], [x1 - 0.55, z1 - 0.12, -0.1, 0.95], [x0 + 0.2, z1 - 0.14, 0.5, 1.05]]) gnome(S, gx, gz, a, k);
  gnome(S, x1 + 0.12, z1 - 0.62, 0.9, 1.15, true);
}
function gnome(S, x, z, a, k, off = false) {
  const g = (q, c) => S.add(q.scale(k, k, k).rotateY(a).translate(x, 0, z), c), head = q => (off ? q.translate(0, -0.27, 0).rotateZ(1.5).translate(0.05, 0.08, 0.24) : q);
  g(cyl(0.09, 0.12, 0.2, 9).translate(0, 0.12, 0), pick(['#3f6fae', '#4f7a5a', '#a8402f'], Math.round(k * 20))); g(head(blob(0, 0.27, 0, 0.08, 0.08, 0.08, 0)), '#e6b48f'); g(head(blob(0, 0.22, 0.05, 0.075, 0.095, 0.055, 0)), '#f3f1ea'); g(head(new THREE.ConeGeometry(0.09, 0.26, 9).translate(0, 0.43, 0)), '#d23a2a');
}

function row(b, { z, bins }) {
  const S = b.stuff, LID = ['#b3261e', '#e1b422', '#5d9a3a', '#b3261e', '#3f6fae', '#e1b422'], BODY = ['#3b4644', '#2f3a38', '#46504e'];
  bins.forEach(([x, n], i) => {
    const a = 0.16 * (vary(i, 31) - 0.5), at = g => g.rotateY(a).translate(x, 0, z), dy = 0.93;
    S.add(at(box(-0.23, 0.06, -0.24, 0.23, dy, 0.24)), pick(BODY, i)).add(at(box(-0.26, dy, -0.3, 0.26, dy + 0.06, 0.28).rotateX(i === 3 ? -0.05 : 0)), LID[i]).add(at(box(-0.22, dy - 0.02, -0.36, 0.22, dy + 0.02, -0.3)), '#26282b');
    for (const s of [-1, 1]) S.add(at(cyl(0.1, 0.1, 0.05, 7).rotateZ(Math.PI / 2).translate(s * 0.2, 0.1, -0.24)), '#1f2022');
    paintedOn(S, n, { w: 0.44, h: 0.36, colour: '#f6f3ec', rows: 15, place: g => at(g.translate(0, 0.58, 0.246)) }); paintedOn(S, n, { w: 0.44, h: 0.4, colour: '#f6f3ec', rows: 16, place: g => at(g.rotateX(-Math.PI / 2).translate(0, dy + (i === 3 ? 0.085 : 0.066), 0)) });
  });
}

const blade = (r, h) => { const p = []; for (let i = 0; i < 3; i++) { const a = i * 2.094, e = a + 2.094; p.push(Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(e) * r, 0, Math.cos(e) * r, 0, h, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
function weeds(b, x, z, n, r, tall = 1) {
  for (let k = 0; k < n; k++) { const a = k * 2.4 + x * 7, d = r * (0.3 + 0.7 * vary(x + k, 6)), h = (0.16 + 0.2 * vary(z + k, 5)) * tall; b.props.add(blade(0.03 + 0.013 * tall, h).rotateX(0.32 * Math.cos(a)).rotateZ(-0.32 * Math.sin(a)).translate(x + Math.cos(a) * d, -0.01, z + Math.sin(a) * d), pick(WEED, k + Math.round(x * 3))); }
}
function lawn(b, L, Y) {
  const G = b.ground, P = b.props, round = (x, z, rx, rz, y, c, n = 11, a = 0) => {
    const p = []; for (let i = 0; i < n; i++) { const f = k => { const u = (k % n) / n * 2 * Math.PI, q = 0.74 + 0.42 * vary(k % n + 0.37, a + x * 3 + z); return [Math.cos(u) * q * rx, 0, -Math.sin(u) * q * rz]; }; p.push(0, 0, 0, ...f(i), ...f(i + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); G.add(g.rotateY(a).translate(x, y, z), c);
  };
  for (let i = 0; i < 26; i++) round(-6 + 12.9 * vary(i, 31), -65.6 + 7 * vary(i, 32), 0.5 + 0.9 * vary(i, 33), 0.35 + 0.6 * vary(i, 34), -0.0344 + 0.0006 * (i % 4), pick(['#7f8747', '#b3a45c', '#6f7d3f', '#a29a50'], i), 9, i);
  [[-2.6, -62.2, 1.25, 0.8], [0.4, -61, 1.5, 0.85], [2.2, -63.4, 0.95, 1.2], [-0.8, -64.4, 1.1, 0.6], [-4.1, -59.9, 0.8, 0.6], [2.9, -59.7, 0.8, 0.95], [-4.2, -64.3, 0.7, 0.8], [1.3, -59.5, 0.6, 0.4]].forEach(([x, z, rx, rz], i) => { round(x, z, rx * 1.2, rz * 1.25, -0.0318, '#8c7e4f', 15, i); round(x, z, rx * 1.05, rz * 1.05, -0.0312 + 0.0006 * (i % 3), pick(['#7d6a4a', '#857250', '#786544'], i), 14, i * 2); });
  for (const s of [-0.42, 0.42]) { let p = null; for (let i = 0; i <= 12; i++) { const u = i / 12, x = 3.2 + s + 0.95 * u * u * 1.1 - 0.5 * Math.sin(Math.PI * u), z = -58.72 - 5.2 * u, q = [Math.min(x, 4.55), z]; if (p) { G.add(strip(p[0], p[1], q[0], q[1], 0.23, -0.0288), '#5f5138'); if (i % 2) G.add(strip(p[0], p[1], q[0], q[1], 0.07, -0.028), '#75654a'); } p = q; } }
  round(-3.05, -60.75, 0.85, 0.7, -0.0286, '#453d32', 17); round(-2.9, -60.62, 0.52, 0.4, -0.0276, '#6b655b', 13, 1); round(-3.25, -60.85, 0.3, 0.2, -0.0266, '#38332c', 9, 2); for (const [x, z, a, l] of [[-3.3, -60.5, 0.4, 0.17], [-2.85, -60.95, 1.9, 0.12], [-2.75, -60.45, 0.9, 0.09]]) P.add(box(-l, 0, -0.028, l, 0.03, 0.028).rotateY(a).translate(x, -0.028, z), '#2b2723');
  const oil = (x, z, r, y, k) => round(x, z, r, r * 0.72, y, pick(['#3c3833', '#4a453d', '#332f2b'], k), 12);
  [[4.6, -61.15, 0.42], [6.75, -62.4, 0.3], [4.55, -62.7, 0.34], [6.1, -59.2, 0.4], [4.75, -59.15, 0.3]].forEach(([x, z, r], k) => oil(x, z, r, -0.022 + 0.0008 * k, k));
  [[2.7, -61.7, 0.4], [3.05, -61.35, 0.2], [-1.55, -59.55, 0.32], [0.9, -62.9, 0.26]].forEach(([x, z, r], k) => oil(x, z, r, -0.0268 + 0.0004 * k, k + 1));
  [[1.4, -54.5, 0.75], [2.5, -54.1, 0.4], [0.7, -53.4, 0.5], [3.3, -54.9, 0.3]].forEach(([x, z, r], k) => oil(x, z, r, Y.marking + 0.003 + 0.0006 * k, k));
  flatLitter(P);
  for (let i = 0; i < 34; i++) { const x = -5 + 6.9 * vary(i, 21); if (Math.abs(x - 0.95) > 0.45) weeds(b, x, -58.76, 6, 0.12, 1.5 + 0.9 * vary(i, 24)); }
  for (let i = 0; i < 20; i++) weeds(b, i % 2 ? -6.1 + 7.4 * vary(i, 25) : 4.2 + 2.7 * vary(i, 26), -58.45, 5, 0.08, 1.3 + 0.8 * vary(i, 27));
  for (let i = 0; i < 26; i++) { const x = -3.4 + 7.9 * vary(i, 41); if (x < 2.1 || x > 3.7) weeds(b, x, -65.71 + 0.06 * vary(i, 42), 6, 0.12, 1.7 + 1.1 * vary(i, 43)); }
  for (let i = 0; i < 32; i++) weeds(b, i % 2 ? -6.2 + 0.24 * vary(i, 3) : 6.72 + 0.28 * vary(i, 3), -65.9 + 7 * vary(i, 4), 7, 0.18, 2.3);
  for (const r of [L.goods, ...L.junk.slice(0, 3).map(j => j.rect), L.mess.tyres]) for (let k = 0; k < 4; k++) weeds(b, r[2] - 0.02, r[1] + (r[3] - r[1]) * (k + 0.4) / 4, 4, 0.1, 1.5);
  for (const r of [L.mess.trolley, L.mess.tramp, L.row.rect]) for (let k = 0; k < 5; k++) weeds(b, r[0] + (r[2] - r[0]) * k / 4, k % 2 ? r[1] : r[3], 4, 0.12, 1.3);
}
function flatLitter(P) {
  const at = (x, z, a) => g => g.rotateY(a).translate(x, -0.028, z), put = (q, g, c) => P.add(q(g), c), CARD = ['#b08d5e', '#a58253', '#bb9a6b'];
  [[-1.7, -64.55, 0.35, 1.25, 0.8], [1.75, -60.25, -0.5, 1, 0.75], [-4.35, -62.35, 1.2, 0.95, 0.6], [0.5, -65.2, 0.1, 0.9, 0.5]].forEach(([x, z, a, w, d], i) => { const q = at(x, z, a); put(q, box(-w / 2, 0, -d / 2, w / 2, 0.014, d / 2), CARD[i % 3]); put(q, box(-w / 2 + 0.03, 0.014, -0.012, w / 2 - 0.03, 0.017, 0.012), '#8a6a40'); put(q, box(-0.012 - w * 0.2, 0.014, -d / 2 + 0.03, 0.012 - w * 0.2, 0.0175, d / 2 - 0.03), '#8a6a40'); put(q, box(w / 2 - 0.02, 0, -d * 0.3, w / 2 + 0.22, 0.012, d * 0.35), CARD[(i + 1) % 3]); });
  [[-3.75, -63.55, 0.5], [-0.35, -59.75, -0.3], [2.6, -64.75, 0.9]].forEach(([x, z, a], i) => { const q = at(x, z, a); put(q, box(-0.2, 0, -0.2, 0.2, 0.03, 0.2), '#d3c6a8'); put(q, box(-0.17, 0.03, -0.17, 0.17, 0.034, 0.17), '#b59d74'); put(q, box(-0.2, 0, -0.62, 0.2, 0.014, -0.21), '#c8ba9a'); put(q, box(-0.1, 0.014, -0.5, 0.1, 0.0175, -0.34), '#8d8468'); if (i !== 1) for (const k of [0, 1, 2]) put(q, box(-0.12 + 0.09 * k, 0.034, -0.08, -0.06 + 0.09 * k, 0.05, 0.1), '#8f6a3e'); });
  for (let i = 0; i < 16; i++) { const q = at(-4.5 + 8 * vary(i, 51), -65.2 + 6.1 * vary(i, 52), i * 1.7); put(q, cyl(0.045, 0.05, 0.022, 8).scale(1, 1, 0.72).translate(0, 0.011, 0), ['#9fa6a8', '#7f8f6a', '#8b9296', '#6f7f8f'][i % 4]); }
  [[-4.55, -65.1, 0.17], [3.6, -62.95, 0.16], [-1.2, -62.95, 0.15]].forEach(([x, z, r], i) => { const q = at(x, z, i); put(q, cyl(r * 0.85, r, 0.025, 14).translate(0, 0.012, 0), '#7d8486'); put(q, cyl(r * 0.3, r * 0.36, 0.012, 8).translate(0, 0.03, 0), '#5d6466'); for (let k = 0; k < 5; k++) put(q, box(-0.012, 0.025, r * 0.35, 0.012, 0.028, r * 0.75).rotateY(k * 1.257), '#565c5e'); });
  [[-4.6, -61.2, 0.7, '#5a5f52'], [3.7, -60.6, -0.9, '#4a4f58'], [-2.3, -65.35, 2, '#6b5f4c']].forEach(([x, z, a, c]) => { const q = at(x, z, a); put(q, box(-0.05, 0, -0.12, 0.05, 0.02, 0.13), c); put(q, box(-0.006, 0.02, 0.02, 0.006, 0.03, 0.08), '#3a3c38'); });
  const H = [[-4.7, -64.9], [-4, -65.2], [-3.3, -64.75], [-3.6, -64.2], [-4.3, -64], [-4.5, -63.3], [-3.7, -62.95], [-3.2, -63.3]].map(([x, z]) => new THREE.Vector3(x, -0.014, z));
  P.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(H), 34, 0.019, 4), '#7c8464');
}
function litter(b, L) {
  const S = b.stuff, M = L.mess, mx = r => (r[0] + r[2]) / 2, mz = r => (r[1] + r[3]) / 2;
  { const r = M.tyres, x = mx(r), z = mz(r); for (let k = 0; k < 4; k++) tyre(S, g => g.rotateZ(k === 3 ? 0.16 : 0).translate(x - 0.02 + 0.05 * (k % 2), 0.195 * k, z - 0.06 + 0.04 * (k % 3)), null, 0.3 - 0.02 * (k % 2)); S.add(new THREE.TorusGeometry(0.23, 0.085, 6, 14).rotateX(0.35).translate(x + 0.02, 0.3, r[3] + 0.02), RUBBER); }
  { const r = M.engine, x = mx(r), z = mz(r); for (let i = 0; i < 5; i++) S.add(box(r[0], 0.09, r[1] + 0.02 + i * 0.112, r[2], 0.12, r[1] + 0.1 + i * 0.112), '#a08a63'); for (const u of [0, 0.36, 0.72]) S.add(box(r[0] + u, 0, r[1] + 0.03, r[0] + u + 0.07, 0.09, r[3] - 0.03), '#8b7650');
    S.add(box(x - 0.26, 0.12, z - 0.17, x + 0.26, 0.42, z + 0.17), '#5d6468').add(box(x - 0.24, 0.42, z - 0.2, x + 0.24, 0.52, z - 0.03), '#8a9296').add(box(x - 0.24, 0.42, z + 0.03, x + 0.24, 0.52, z + 0.2), '#8a9296').add(cyl(0.1, 0.1, 0.07, 12).rotateX(Math.PI / 2).translate(x - 0.12, 0.3, z + 0.21), DARK).add(cyl(0.07, 0.07, 0.07, 12).rotateX(Math.PI / 2).translate(x + 0.13, 0.36, z + 0.21), DARK).add(cyl(0.12, 0.12, 0.08, 12).translate(x, 0.57, z), '#c9cdd1').add(bar([x + 0.26, 0.3, z - 0.1], [x + 0.4, 0.14, z + 0.1], 0.03), '#7a4a35'); }
  { const r = M.crates, x = mx(r), z = mz(r); [['#2f6fa8', 0], ['#3f8f5f', 0.07], ['#2f6fa8', -0.05], ['#c9b22f', 0.12]].forEach(([c, a], k) => { const y = 0.29 * k, g = q => q.rotateY(a).translate(x, y, z); S.add(g(box(-0.2, 0, -0.2, 0.2, 0.03, 0.2)), c); for (const [w, d, px, pz] of [[0.4, 0.025, 0, -0.19], [0.4, 0.025, 0, 0.19], [0.025, 0.4, -0.19, 0], [0.025, 0.4, 0.19, 0]]) for (const h of [0.05, 0.19]) S.add(g(box(px - w / 2, h, pz - d / 2, px + w / 2, h + 0.09, pz + d / 2)), c); for (const px of [-0.18, 0.18]) for (const pz of [-0.18, 0.18]) S.add(g(box(px - 0.02, 0.03, pz - 0.02, px + 0.02, 0.28, pz + 0.02)), c); }); }
  { const r = M.trolley, x = mx(r), z = mz(r), W = '#b4bcc0', g = q => q.rotateY(0.12).translate(x, 0, z);
    for (const y of [0.02, 0.3, 0.56]) for (const u of [-0.24, 0.24]) S.add(g(bar([-0.42, y, u], [0.36, y * 0.85 + 0.03, u * 0.8], 0.012, 5)), W);
    for (let i = 0; i < 9; i++) { const k = -0.42 + i * 0.0975, e = 1 - 0.18 * i / 8; for (const u of [-0.24, 0.24]) S.add(g(bar([k, 0.02, u * e], [k, 0.56 * e, u * e], 0.008, 4)), W); S.add(g(bar([k, 0.02, -0.24 * e], [k, 0.02, 0.24 * e], 0.008, 4)), W); }
    for (const y of [0.1, 0.22, 0.34, 0.46]) S.add(g(bar([-0.42, y, -0.24], [-0.42, y, 0.24], 0.008, 4)), W); S.add(g(bar([-0.52, 0.04, -0.26], [-0.52, 0.54, -0.26], 0.022, 6)), '#2f6fa8'); for (const y of [0.1, 0.5]) S.add(g(bar([0.3, y, 0.2], [0.36, y, 0.36], 0.014, 5)), DARK).add(g(cyl(0.055, 0.055, 0.03, 10).translate(0.37, y, 0.38)), RUBBER); }
  { const r = M.tramp, x = mx(r), z = mz(r), tilt = q => q.rotateX(0.2).rotateZ(-0.16).translate(x, 0.27, z), R = 0.6;
    S.add(tilt(new THREE.TorusGeometry(R, 0.03, 6, 24).rotateX(Math.PI / 2)), '#8e9698').add(tilt(new THREE.RingGeometry(R * 0.74, R * 0.99, 24, 1, 0.4, 5.6).rotateX(-Math.PI / 2).translate(0, 0.02, 0)), '#3f74a8'); { const a = new THREE.CircleGeometry(R * 0.63, 18, 0.55, 5.5).rotateX(-Math.PI / 2).translate(0, 0.012, 0); S.add(tilt(a), '#26282b'); }
    S.add(tilt(box(0.05, -0.2, 0.05, 0.4, -0.19, 0.3).rotateZ(-0.5)), '#26282b'); for (const a of [0.4, 2.5, 4.4]) S.add(bar([x + Math.cos(a) * R * 0.95, 0.24 - 0.1 * Math.cos(a), z + Math.sin(a) * R * 0.95], [x + Math.cos(a) * R * 0.8, 0, z + Math.sin(a) * R * 0.9], 0.022), '#8e9698'); }
}
function junk(b, list) {
  const S = b.stuff;
  for (const { kind, rect: r } of list) {
    const x = (r[0] + r[2]) / 2, z = (r[1] + r[3]) / 2;
    if (kind === 'washer') S.add(rectBox(r, 0, 0.62), '#e4e3dd').add(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 14).rotateZ(Math.PI / 2).translate(r[2] + 0.01, 0.33, z), '#5b6a73').add(box(r[0] + 0.04, 0.62, r[1] + 0.05, r[0] + 0.24, 0.66, r[3] - 0.05), '#b9bbb8');
    if (kind === 'bike') {
      S.add(new THREE.TorusGeometry(0.3, 0.025, 6, 16).rotateY(Math.PI / 2).translate(x, 0.62, r[1] + 0.35), '#26282b');
      for (const [p, q] of [[[0, 0.62, -0.35], [0, 0.32, 0.1]], [[0, 0.32, 0.1], [0, 0.5, 0.62]], [[0, 0.62, -0.35], [0, 0.12, -0.12]], [[0, 0.5, 0.62], [0, 0.06, 0.45]], [[0, 0.32, 0.1], [0, 0.1, 0.12]]]) {
        const v = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = v.length();
        S.add(new THREE.CylinderGeometry(0.022, 0.022, len, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate(x + (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z + (p[2] + q[2]) / 2), '#3f8f8a');
      }
      S.add(box(x - 0.25, 0.03, z + 0.42, x + 0.25, 0.07, z + 0.47), DARK);
    }
    if (kind === 'drum') {
      S.add(new THREE.CylinderGeometry(0.25, 0.25, r[2] - r[0], 12, 1, false, 0, Math.PI).rotateX(Math.PI).rotateZ(Math.PI / 2).translate(x, 0.72, z), '#7a4a35').add(box(r[0] + 0.02, 0.7, z - 0.23, r[2] - 0.02, 0.73, z + 0.23), '#3a3c3e');
      for (const px of [r[0] + 0.1, r[2] - 0.1]) for (const pz of [z - 0.16, z + 0.16]) S.add(post(px, pz, 0.018, 0, 0.62, 6), DARK);
      for (let i = 0; i < 19; i++) { const q = 0.085 + i * 0.028; b.fading.add(blob(x + 0.13 * Math.sin(i * 0.63) - i * 0.038, 0.95 + i * 0.315, z + 0.08 * Math.sin(i), q, 0.34 + q * 0.6, q, 1), '#e6e4de', null, 0.35 - i * 0.0152, 1); }
    }
    if (kind === 'mower') S.add(rectBox(r, 0.08, 0.24), '#c8402f').add(box(x - 0.1, 0.24, z - 0.1, x + 0.12, 0.38, z + 0.1), DARK);
  }
}


function signs(b, L) {
  const S = b.stuff, W = DODGY.signs, fz = L.foot[1] - 0.3, board = (x, y, z, w, h, a, r = 0) => { const at = g => g.rotateZ(r).rotateX(a).translate(x, y, z); S.add(at(box(-w / 2, -h / 2, -0.03, w / 2, h / 2, 0)), BOARD); for (const k of [-0.17, 0.17]) S.add(at(box(-w / 2, k * h - 0.006, 0, w / 2, k * h + 0.006, 0.004)), '#bfa878'); return at; };
  const x = 5.15, out = board(x, 0.84, fz + 0.26, 2.3, 0.92, -0.62, -0.02);
  for (const s of [-0.8, 0.8]) S.add(box(x + s - 0.04, 0, fz + 0.12, x + s + 0.04, 0.75, fz + 0.18), '#7b5f41');
  paintedOn(S, W.out, { w: 2.2, h: 0.56, colour: PAINT, rows: 22, tilt: 0.012, pad: 0.02, place: g => out(g.translate(0, 0.14, 0.008)) }); paintedOn(S, W.you, { w: 2.1, h: 0.3, colour: '#2b2622', rows: 18, place: g => out(g.translate(0, -0.27, 0.008)) });
}
