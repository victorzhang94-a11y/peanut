import * as THREE from 'three';
import { box, rectBox, flat, disc, blob, post, strip, hipRoof, triangles } from './batch.js?v=dc17f8a';
import { tree, sniffMarks, LAWN, MULCH, LIMESTONE, EDGE } from './park.js?v=dc17f8a';
import { drawCar } from './parkedges.js?v=dc17f8a';
import { windowOn, doorOn, gutters, bins, letterbox, potPlant, doormat, porchHood, wallLight, GLASS, FRAME } from './details.js?v=dc17f8a';
import { GRAIN } from './grain.js?v=dc17f8a';
import { PATH_W } from '../scenery.js?v=dc17f8a';
import { makeCar, syncOne } from './cars.js?v=dc17f8a';
import { makeBackdrop } from './farbackdrop.js?v=dc17f8a';
import { vary, front, pick, gable, sheet, grow, pane } from './housebits.js?v=dc17f8a';
import { three } from './numberthree.js?v=dc17f8a';
import { FAR, FARSTREET } from '../farstreet.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const KERB = '#d8d5cc', GUTTER = '#b4afa4', TIMBER = '#8a6b4a', STUMP = '#7d6248', CUT = '#c9a877', WHITE = '#f3f1ea', RED = '#c8402f', DARK = '#2b2d30', STEEL = '#8e9698';
const PALE = ['#a3815b', '#957452', '#ab8a63', '#8c6c4b'], WEED = ['#7f9a4e', '#93a352', '#6d8c4a'], WARM = '#ffc56b';
const WAY = 5.33, HAIR = 0.003;
export function drawFarStreet(b, { data, fader, Y }) {
  const L = FAR, lit = [];
  street(b, L, Y);
  for (const f of L.fences) fence(b, f);
  one(b, L, fader, lit); two(b, L, fader, lit); three(b, L, fader, lit, Y); const tiles = four(b, L, fader, lit);
  for (const c of L.cars) drawCar(b, c);
  L.bins.forEach(([x, z], i) => bins(b.stuff, x, z, 0));
  for (const t of L.trees) tree(b, t, fader);
  around(b, L, fader);
  sniffMarks(b, L.spots, Y.sniff + 0.012);
  const lamps = [[17.6, -56.7], [-7.1, -56.7]];
  for (const [x, z] of lamps) b.stuff.add(post(x, z, 0.08, 0, 4.4, 8, 0.06), '#6f716e').add(box(x - 0.035, 4.27, z, x + 0.035, 4.34, z + 1.5), '#6f716e').add(box(x - 0.11, 4.17, z + 1.05, x + 0.11, 4.27, z + 1.55), '#b9bab4');
  return (view, group, meshes) => {
    const glow = glowMesh(lit, lamps);
    const back = makeBackdrop(), boom = boomMesh(L), car = makeCar();
    car.root.name = 'farcar';
    group.add(glow, back, boom, car.root);
    view.far = { glow, back, boom, car, at: null, tiles: { mesh: meshes.stuff, ...tiles, was: meshes.stuff.geometry.attributes.position.array.slice(tiles.up[0] * 3, tiles.down[1] * 3), over: null } };
    fold(view.far.tiles, false);
  };
}


function street(b, L, Y) {
  const [x0, z0, x1, z1] = L.road, G = b.ground, F = TUNE.farStreet, [X0, , X1, PZ] = F.rect, a = WAY - PATH_W / 2 - 0.12, c = WAY + PATH_W / 2 + 0.12;
  for (const [p, q] of [[X0 + 0.33, a], [c, X1 - 0.1]]) {
    G.add(flat([p, F.mulch, q, PZ], Y.bed), MULCH).grain(GRAIN.BARK);
    b.stuff.add(box(p, -0.03, F.mulch - 0.05, q, 0.05, F.mulch + 0.05), TIMBER);
    for (let i = 0; i < (q - p) / 0.5; i++) { const x = p + 0.2 + i * 0.5, z = F.mulch + 0.1 + 0.5 * vary(i, 3), t = vary(i, 4) * 3; G.add(strip(x - 0.05 * Math.cos(t), z - 0.05 * Math.sin(t), x + 0.05 * Math.cos(t), z + 0.05 * Math.sin(t), 0.045, Y.lush), pick(['#8f5b40', '#5f3826', '#a06a4b'], i)); }
  }
  for (let z = z1, k = 0; z < F.mulch - 1e-6; z += 1.35, k++) G.add(flat([X0, z, X1, Math.min(F.mulch, z + 1.35)], Y.lawn), LAWN[k % 2]).grain(GRAIN.LAWN);
  const lawn = (r, c, y = Y.lawn) => G.add(flat(r, y), c).grain(GRAIN.LAWN), [o, w, t] = L.lots, fz = L.foot[1];
  for (let x = x0, k = 0; x < L.bay[0] - 0.2 - 1e-6; x += 3.1, k++) lawn([x, L.foot[3], Math.min(L.bay[0] - 0.2, x + 3.1), z0], pick(['#93b05f', '#9ab464', '#8fac5b'], k));
  lawn([o.x[0], o.back - 0.2, o.x[1], fz], '#97b765');
  for (let x = w.x[0], k = 0; x < w.x[1] - 1e-6; x += 1.06, k++) lawn([x, w.back - 0.2, Math.min(w.x[1], x + 1.06), fz], k % 2 ? '#84b053' : '#9cc467');
  lawn([t.x[0], t.back - 0.2, t.x[1], fz], '#9a9659');
  G.add(flat([a, z1, c, PZ + 1.1], Y.edge), EDGE).add(flat([WAY - PATH_W / 2, z1, WAY + PATH_W / 2, PZ + 1.1], Y.path + 0.001), LIMESTONE);
  for (const [x, z] of L.stumps) {
    b.stuff.add(post(x, z, L.stumpR, -0.03, TUNE.parkEdges.stump.h, 9, L.stumpR * 0.94), STUMP);
    b.props.add(disc(x, z, L.stumpR * 0.86, TUNE.parkEdges.stump.h + 0.004, 9), CUT);
  }
  for (const [p, q] of [[x0, a - 0.1], [c + 0.1, x1]]) b.stuff.add(box(p, -0.02, z1 - 0.2, q, 0.05, z1), KERB);
  b.stuff.add(box(a - 0.1, -0.02, z1 - 0.2, c + 0.1, 0.012, z1), KERB).add(box(x0, -0.02, z0, L.bay[0], 0.05, z0 + 0.2), KERB).add(box(L.bay[0] - 0.2, -0.02, L.bay[1], L.bay[0], 0.052, z0), KERB).add(box(L.bay[0], -0.02, L.bay[1], x1, 0.05, L.bay[1] + 0.2), KERB);
  G.add(flat([x0 + 0.4, z1 - 0.5, x1, z1 - 0.2], Y.marking), GUTTER).add(flat([x0 + 0.4, z0 + 0.2, L.bay[0], z0 + 0.5], Y.marking), GUTTER);
  for (const [x, z, w, d] of [[-3, -52.2, 2.6, 1.1], [9.4, -53.6, 1.3, 1.5], [18.6, -51.8, 3.4, 0.7], [-12.6, -53, 1.8, 0.9]]) G.add(flat([x, z, x + w, z + d], Y.marking), '#565a60');
  for (let k = 0; k < 14; k++) { const x = x0 + 2 + k * 3.1, z = -52.9 + 1.7 * (vary(k, 1) - 0.5), t = vary(k, 2) - 0.5; G.add(strip(x, z, x + 1.1, z + t, 0.03, Y.marking + 0.002), '#4d5157'); }
  for (let x = x0 + 1.2; x < x1; x += 1.2) G.add(flat([x - 0.012, L.foot[1], x + 0.012, L.foot[3]], Y.marking), '#b9b4a8');
  const k = L.kerb, h = TUNE.parkEdges.kerb.h;
  b.stuff.add(rectBox(k, -0.03, h - 0.03), '#c3bfb4').add(rectBox([k[0] - 0.012, k[1], k[2] + 0.012, k[3]], h - 0.03, h), '#dedbd2');
  b.stuff.add(box(L.boom[0] - 0.055, 0, L.boom[1] - 0.16, L.boom[2] + 0.055, 1.02, L.boom[1] + 0.213), '#e0b12f').add(box(L.boom[0] - 0.009, 0, L.boom[3] - 0.093, L.boom[2] + 0.024, 0.84, L.boom[3] - 0.013), WHITE);
  const B = L.board, bx = (B[0] + B[2]) / 2, n = Math.max(1, Math.round((B[3] - B[1]) / 2));
  for (let i = 0; i < n; i++) {
    const p = B[1] + (B[3] - B[1]) * i / n + 0.05, q = B[1] + (B[3] - B[1]) * (i + 1) / n - 0.05, m = 7;
    for (const y of [0.42, 0.74]) for (let j = 0; j < m; j++) b.stuff.add(box(bx - 0.018, y, p + (q - p) * j / m, bx + 0.018, y + 0.18, p + (q - p) * (j + 1) / m), (j + (y > 0.5 ? 1 : 0)) % 2 ? RED : WHITE);
    for (const z of [p + 0.14, q - 0.14]) b.stuff.add(box(bx + 0.02, 0, z - 0.025, bx + 0.06, 0.98, z + 0.025), DARK).add(box(bx - 0.1, 0, z - 0.04, bx + 0.1, 0.057, z + 0.04), DARK);
  }
  const R = L.rail, rx = (R[0] + R[2]) / 2;
  for (let z = R[1] + 0.1; z < R[3]; z += 1.85) b.stuff.add(box(rx - 0.06, 0, z - 0.06, rx + 0.06, 0.95, z + 0.06), WHITE).add(box(rx - 0.065, 0.78, z - 0.065, rx + 0.065, 0.88, z + 0.065), z > z0 && z < z1 ? RED : WHITE);
  for (const y of [0.36, 0.66]) b.stuff.add(box(rx - 0.03, y, R[1], rx + 0.03, y + 0.13, R[3]), WHITE);
  for (const [x, z] of FARSTREET.letterboxes) letterbox(b.stuff, x, z);
}


function fence(b, { kind, rect: r, h }) {
  if (kind === 'gate') return;
  const along = r[2] - r[0] >= r[3] - r[1], s0 = along ? r[0] : r[1], s1 = along ? r[2] : r[3], c = along ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2, S = b.stuff;
  const at = (p, y0, d0, q, y1, d1) => (along ? box(p, y0, c + d0, q, y1, c + d1) : box(c + d0, y0, p, c + d1, y1, q));
  const posts = every => { const n = Math.max(1, Math.round((s1 - s0) / every)); for (let i = 0; i <= n; i++) { const s = s0 + 0.05 + (s1 - s0 - 0.1) * i / n; S.add(at(s - 0.05, 0, -0.05, s + 0.05, h + 0.06, 0.05), kind === 'picket' ? WHITE : '#7b5f41'); } };
  if (kind === 'picket') {
    posts(2.2);
    for (const y of [0.25, 0.7]) S.add(at(s0, y, -0.02, s1, y + 0.07, 0.02), WHITE);
    for (let s = s0 + 0.1; s < s1 - 0.1; s += 0.17) b.props.add(at(s, 0.06, 0.02, s + 0.09, h - 0.03 * (Math.round(s * 10) % 2), 0.035), WHITE);
  } else if (kind === 'paling') {
    posts(2.4);
    for (let s = s0 + 0.007, k = 0; s < s1 - 0.03; s += 0.15, k++) S.add(at(s, 0, -0.02, Math.min(s1 - 0.006, s + 0.142), h - 0.03 * (k % 2), 0.02), PALE[Math.floor(vary(s, 5) * 4)]);
  } else if (kind === 'mesh') {
    for (let s = s0 + 0.12; s < s1 - 0.3; s += 2.3) {
      const e = Math.min(s1 - 0.1, s + 2.26);
      for (const q of [s, e - 0.04]) S.add(at(q, 0, -0.02, q + 0.04, h, 0.02), STEEL).add(at(q - 0.083, -0.006, -0.22, q + 0.123, 0.1, 0.22), '#d8733a');
      for (const y of [0.12, h - 0.04]) S.add(at(s + 0.012, y, -0.015, e - 0.012, y + 0.035, 0.015), STEEL);
      for (let q = s + 0.16; q < e - 0.05; q += 0.16) b.props.add(at(q, 0.14, -0.004, q + 0.012, h - 0.04, 0.004), '#a4acae');
      for (let y = 0.4; y < h - 0.1; y += 0.28) b.props.add(at(s + 0.02, y, -0.0025, e - 0.02, y + 0.012, 0.0025), '#a4acae');
    }
  } else if (kind === 'gappy') {
    for (const y of [0.3, 0.85]) S.add(at(s0 + 0.012, y, -0.045, s1 - 0.012, y + 0.08, -0.015), '#86694a');
    for (let s = s0 + 0.03, k = 0; s < s1 - 0.1; s += 0.165, k++) {
      const v = vary(s, 9);
      if (v < 0.26) continue;
      const g = box(-0.07, 0, -0.012, 0.07, h - 0.24 * vary(s, 2), 0.012).rotateZ(v > 0.86 ? 0.16 : (v - 0.55) * 0.07).translate(s + 0.07, 0, c + 0.005 + 0.004 * (k % 3));
      S.add(g, pick(['#b9b0a0', '#a69b88', '#c4bba9', '#8f8573'], Math.floor(v * 40)));
    }
    posts(2.6);
  }
}


function one(b, L, fader, lit) {
  const l = L.lots[0], h = l.house, f = fader([grow(h, 0.6)], { indoors: false }), B = b.fading, w = front(h), z = l.front, WALL = '#a9c3c4', ROOF = '#4d6a59';
  B.add(rectBox(h, 0, 2.75), WALL, f).add(hipRoof(h[0] - 0.5, h[1] - 0.5, h[2] + 0.5, h[3] + 0.5, 2.75, 1.75), ROOF, f);
  for (let y = 0.35; y < 2.7; y += 0.24) B.add(box(h[0] + HAIR, y, z - 0.013, h[2] - HAIR, y + 0.018, z + 0.012), '#8fadae', f);
  B.add(box(h[0] - 0.02, 0, z - 0.017, h[2] + 0.02, 0.3, z + 0.03), '#8f8578', f);
  gutters(B, [h[0] - 0.5, h[1] - 0.5, h[2] + 0.5, h[3] + 0.5], 2.75, f, { pipes: ['sw', 'se'] });
  B.add(box(21.6, 2.9, z - 5.4, 22.3, 5.1, z - 4.7), '#a8553d', f).add(box(21.5, 5.1, z - 5.5, 22.4, 5.22, z - 4.6), '#8d4732', f);
  const x0 = 19.1, x1 = 23.5, d = 0.42;
  B.add(box(x0, 0.565, z - 0.021, x1, 2.3, z + d), FRAME, f).add(box(x0 - 0.08, 0.45, z - 0.025, x1 + 0.08, 0.56, z + d + 0.08), WHITE, f).add(sheet(x0 - 0.12, x1 + 0.12, z + d + 0.14, 2.3, z, 2.62), ROOF, f);
  for (let i = 0; i < 3; i++) { const a = x0 + 0.1 + i * (x1 - x0 - 0.1) / 3, e = a + (x1 - x0 - 0.1) / 3 - 0.1; B.add(box(a, 0.68, z + d - 0.02, e, 2.2, z + d + 0.02), GLASS, f); pane(lit, a, e, 0.68, 2.2, z + d - 0.05); }
  for (const a of [x0 + 0.14, x1 - 0.5]) B.add(box(a, 0.72, z + d + 0.02, a + 0.34, 2.18, z + d + 0.035), '#efe6cf', f);
  doorOn(B, w, l.door.x - h[0], '#b5533a', f); porchHood(B, w, l.door.x - h[0], 1.9, 1.05, 2.5, ROOF, f); wallLight(B, w, l.door.x - h[0] + 0.85, 1.55, f); doormat(b.stuff, l.door.x, z + 0.85);
  windowOn(B, w, 5.55, 0.7, 1.1, 2.1, f);
  const POT = ['#b0643f', '#3f7c8f', '#e6dfd0', '#c98b45', '#56704f'], LEAF = ['#4b7d3b', '#5f9446', '#3f6d3a', '#7da05a'], BLOOM = ['#e2574c', '#f2c230', '#f4f0e6', '#ef8f35', '#e88aa0'];
  L.pots.forEach(([x, pz, s], i) => {
    b.stuff.add(post(x, pz, 0.16 * s, 0, 0.36 * s, 8, 0.22 * s), pick(POT, i * 3)).add(blob(x, 0.36 * s + 0.24 * s, pz, 0.28 * s, (i % 3 ? 0.24 : 0.42) * s, 0.28 * s, 1), pick(LEAF, i));
    for (let k = 0; k < 4; k++) if (i % 4 !== 3) { const a = k * 1.7 + i; b.props.add(blob(x + Math.cos(a) * 0.19 * s, 0.68 * s + 0.1 * s * vary(i, k), pz + Math.sin(a) * 0.19 * s, 0.055, 0.05, 0.055, 0), pick(BLOOM, i + (k > 2 ? 1 : 0))); }
  });
  const C = L.chair, S = b.stuff;
  for (const [dx, dz] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) S.add(post(C.x + dx, C.z + dz, 0.018, 0, dz < 0 ? 0.86 : 0.42, 6), WHITE);
  S.add(box(C.x - 0.27, 0.4, C.z - 0.27, C.x + 0.27, 0.44, C.z + 0.27), WHITE).add(box(C.x - 0.23, 0.44, C.z - 0.2, C.x + 0.23, 0.5, C.z + 0.22), '#d96b4f');
  for (const y of [0.55, 0.68, 0.81]) S.add(box(C.x - 0.24, y, C.z - 0.26, C.x + 0.24, y + 0.05, C.z - 0.23), WHITE);
}

function two(b, L, fader, lit) {
  const l = L.lots[1], h = l.house, f = fader([grow(h, 0.6)], { indoors: false }), B = b.fading, w = front(h), z = l.front, m = (h[0] + h[2]) / 2;
  B.add(rectBox(h, 0, 2.7), '#d9cba6', f).add(gable(h[0] - 0.45, h[1] - 0.4, h[2] + 0.45, h[3] + 0.5, 2.7, 2.2, 'z'), '#66574c', f);
  B.add(triangles([[[h[0], 2.68, z + 0.51], [h[2], 2.68, z + 0.51], [m, 4.68, z + 0.51]]], new THREE.Vector3(m, 3, z - 2)), '#e8dcbd', f).add(box(m - 0.3, 3.3, z + 0.51, m + 0.3, 3.85, z + 0.54), '#66574c', f);
  B.add(box(h[0] - 0.45, 2.6, z + 0.5, h[2] + 0.45, 2.72, z + 0.56), WHITE, f);
  windowOn(B, w, 5.2, 1.9, 0.85, 2.15, f); windowOn(B, w, 7.8, 1.3, 0.85, 2.15, f); pane(lit, h[0] + 4.25, h[0] + 6.15, 0.85, 2.15, z); 
  doorOn(B, w, l.door.x - h[0], '#37505e', f); wallLight(B, w, l.door.x - h[0] + 0.85, 1.55, f); doormat(b.stuff, l.door.x, z + 0.8);
  for (const x of [8.55, 11.3]) b.stuff.add(post(x, z + 0.75, 0.24, 0, 0.4, 8), '#5d6468').add(blob(x, 0.78, z + 0.75, 0.38, 0.42, 0.38, 1), '#4f7f42');
  for (let x = 12.4, k = 0; x < 16.2; x += 0.62, k++) b.stuff.add(blob(x, 0.2, z + 0.42, 0.33, 0.27, 0.27, 1), k % 2 ? '#5b8b40' : '#4c7a3a');
}

function four(b, L, fader, lit) {
  const l = L.lots[3], h = l.house, f = fader([grow(h, 0.6)], { indoors: false }), B = b.fading, w = front(h), z = l.front, S = b.stuff, STUD = '#d0ab6c', m = -11.9;
  B.add(rectBox(h, 0, 2.7), '#bdbbb5', f);
  for (let y = 0.27; y < 2.6; y += 0.27) B.add(box(h[0] + HAIR, y, z - 0.013, h[2] - HAIR, y + 0.014, z + 0.01), '#a29f98', f);
  B.add(box(m, 0.4, z - 0.017, h[2] - 0.01, 2.68, z + 0.02), '#d7b98b', f);
  const y0 = 2.7, y1 = 5, stud = (x, a, c) => B.add(box(x - 0.045, a, z - 0.1, x + 0.045, c, z), STUD, f);
  for (let x = h[0] + 0.05; x < h[2]; x += 0.62) stud(x, y0, y1);
  for (const y of [y0, 3.85, y1 - 0.09]) B.add(box(h[0], y, z - 0.1, h[2], y + 0.09, z), STUD, f);
  for (const [x, dz] of [[h[0] + 0.05, -4.2], [h[2] - 0.05, -4.2], [h[0] + 0.05, -8.4], [h[2] - 0.05, -8.4]]) B.add(box(x - 0.05, y0, z + dz, x + 0.05, y1, z + dz + 0.1), STUD, f);
  for (const x of [h[0], h[2] - 0.09]) B.add(box(x, y1 - 0.09, h[1], x + 0.09, y1, z), STUD, f);
  B.add(box(h[0] + 0.06, 2.65, h[1] + 0.12, h[2] - 0.06, 2.735, z - 0.13), '#c7b48f', f);
  for (let x = h[0] + 0.3; x < h[2]; x += 1.15) for (const s of [0, 1]) { const g = new THREE.BoxGeometry(0.05, 0.12, 4.75).rotateX((s ? 1 : -1) * 0.42).translate(x, y1 + 0.95, z - 4.3 + (s ? 2.15 : -2.15)); B.add(g, STUD, f); }
  B.add(box(h[0], y1 + 1.82, z - 4.36, h[2], y1 + 1.94, z - 4.24), STUD, f);
  for (const s of [0, 1]) B.add(new THREE.BoxGeometry(m - h[0] + 0.5, 0.05, 4.9, 1, 1, 1).rotateX((s ? 1 : -1) * 0.42).translate((h[0] + m) / 2, y1 + 1.05, z - 4.3 + (s ? 2.2 : -2.2)), '#2f77b8', f);
  for (const x of [h[0] + 0.7, h[0] + 2.7]) B.add(new THREE.BoxGeometry(0.16, 0.05, 4.3).rotateX(0.42).translate(x, y1 + 1.12, z - 2.1), '#b48f5a', f);
  doorOn(B, w, l.door.x - h[0], '#c79a5a', f);
  B.add(box(h[0] + 1.1, 0.8, z - 0.021, h[0] + 3, 2.1, z + 0.03), '#e6e3d6', f).add(box(h[0] + 1.1, 1.4, z + 0.03, h[0] + 3, 1.46, z + 0.045), '#5a8fb0', f).add(box(h[2] - 0.0 - 4, 0.8, z + 0.02, h[2] - 2.9, 2, z + 0.05), DARK, f);
  pane(lit, h[0] + 6.6, h[0] + 6.8, 4.35, 4.55, z + 0.05, 1);
  B.add(box(h[0] + 6.69, 4.5, z + 0.012, h[0] + 6.71, 4.92, z + 0.03), DARK, f);
  const C = L.scaffold;
  for (const [x, pz] of C.posts) S.add(post(x, pz, 0.028, 0, C.h, 7), '#b9bfc2');
  for (const y of [2, 3.9]) { S.add(box(C.rect[0], y, C.rect[1], C.rect[2], y + 0.05, C.rect[3]), '#c9a56c'); for (const pz of [C.rect[1] + 0.1, C.rect[3] - 0.1]) S.add(box(C.rect[0], y + 0.5, pz - 0.02, C.rect[2], y + 0.54, pz + 0.02), '#b9bfc2'); }
  for (let i = 0; i < 2; i++) { const a = C.posts[i * 2], c = C.posts[i * 2 + 2]; S.add(new THREE.CylinderGeometry(0.02, 0.02, Math.hypot(c[0] - a[0], 1.9), 6).rotateZ((i ? 1 : -1) * Math.atan2(c[0] - a[0], 1.9)).translate((a[0] + c[0]) / 2, 1, C.rect[3] - 0.1), '#b9bfc2'); }
  const R = L.sand.rect, [mx, mz, mr] = L.sand.mound, SAND = ['#cdb57f', '#c2a972', '#d6c08c'];
  b.ground.add(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).scale((R[2] - R[0]) / 2, 1, (R[3] - R[1]) / 2).translate((R[0] + R[2]) / 2, 0.005, (R[1] + R[3]) / 2), SAND[0]);
  for (let i = 0; i < 9; i++) b.ground.add(new THREE.CircleGeometry(0.2 + 0.22 * vary(i, 1), 9).rotateX(-Math.PI / 2).translate(R[0] + 0.5 + (R[2] - R[0] - 1) * vary(i, 2), 0.006 + 0.0007 * i, R[1] + 0.5 + (R[3] - R[1] - 1) * vary(i, 3)), SAND[i % 3]);
  S.add(new THREE.ConeGeometry(mr * 1.75, 0.85, 13).scale(1.15, 1, 0.9).translate(mx, 0.41, mz), SAND[0]).add(new THREE.ConeGeometry(mr * 1.1, 0.5, 11).translate(mx + 0.75, 0.24, mz + 0.25), SAND[1]);
  S.add(new THREE.CylinderGeometry(0.02, 0.02, 1.15, 6).rotateZ(0.32).translate(mx - 0.2, 1.1, mz), '#a98a5c').add(box(mx - 0.09, 1.6, mz - 0.03, mx - 0.4, 1.66, mz + 0.03), DARK);
  const T = L.tiles, TILE = ['#b5573b', '#a44d34', '#c06546'], tx = (T[0] + T[2]) / 2, tz = (T[1] + T[3]) / 2, up = [b.stuff.count, 0], down = [0, 0];
  for (let k = 0; k < 9; k++) for (const x of [T[0] + 0.22, T[2] - 0.22]) S.add(box(x - 0.2 + 0.012 * (k % 3), 0.06 + k * 0.075, T[1] + 0.03, x + 0.2 + 0.012 * (k % 3), 0.12 + k * 0.075, T[3] - 0.03), pick(TILE, k + Math.round(x)));
  up[1] = down[0] = b.stuff.count;
  for (let k = 0; k < 18; k++) { const a = k * 2.4, d = 0.12 + 0.052 * k; S.add(box(-0.2, -0.03, -0.3, 0.2, 0.03, 0.3).rotateX((vary(k, 1) - 0.5) * 0.7).rotateY(a * 1.3).translate(tx + Math.cos(a) * d, 0.1 + 0.2 * Math.max(0, 1 - d), tz + Math.sin(a) * d * 0.8), pick(TILE, k)); }
  down[1] = b.stuff.count;
  S.add(rectBox(grow(T, 0.05), 0, 0.05), '#b39364');
  const Q = L.bath, ENAMEL = '#f2f0ea';
  S.add(box(Q[0], 0.1, Q[1], Q[2], 0.545, Q[1] + 0.09), ENAMEL).add(box(Q[0], 0.1, Q[3] - 0.09, Q[2], 0.545, Q[3]), ENAMEL).add(box(Q[0], 0.1, Q[1], Q[0] + 0.1, 0.545, Q[3]), ENAMEL).add(box(Q[2] - 0.1, 0.1, Q[1], Q[2], 0.545, Q[3]), ENAMEL);
  S.add(box(Q[0] - 0.03, 0.536, Q[1] - 0.03, Q[2] + 0.03, 0.58, Q[1] + 0.105), WHITE).add(box(Q[0] - 0.03, 0.536, Q[3] - 0.105, Q[2] + 0.03, 0.58, Q[3] + 0.03), WHITE).add(box(Q[0] - 0.027, 0.536, Q[1] + 0.02, Q[0] + 0.107, 0.578, Q[3] - 0.02), WHITE).add(box(Q[2] - 0.107, 0.536, Q[1] + 0.02, Q[2] + 0.027, 0.578, Q[3] - 0.02), WHITE);
  b.props.add(flat([Q[0] + 0.1, Q[1] + 0.09, Q[2] - 0.1, Q[3] - 0.09], 0.47), '#6fa3b0').add(blob(Q[0] + 0.5, 0.475, Q[1] + 0.35, 0.06, 0.008, 0.035, 0), '#b98a3e').add(blob(Q[0] + 1.1, 0.475, Q[1] + 0.5, 0.05, 0.008, 0.03, 0), '#8c9a4a');
  S.add(box(Q[2] - 0.05, 0.58, (Q[1] + Q[3]) / 2 - 0.02, Q[2] - 0.01, 0.74, (Q[1] + Q[3]) / 2 + 0.02), '#b8bcbf');
  for (const x of [Q[0] + 0.2, Q[2] - 0.2]) S.add(box(x - 0.05, 0, Q[1] + 0.1, x + 0.05, 0.1, Q[3] - 0.1), '#7c7a74');
  const W = L.timber;
  for (let k = 0; k < 4; k++) for (let j = 0; j < 4 - (k > 2 ? 1 : 0); j++) S.add(box(W[0] + 0.05 * k, 0.04 + 0.13 * k, W[1] + 0.04 + j * 0.165, W[2] - 0.04 * j, 0.15 + 0.13 * k, W[1] + 0.18 + j * 0.165), pick([STUD, '#c69e60', '#dab97e'], j + k));
  for (let k = 0; k < 10; k++) b.props.add(box(-0.06, 0, -0.05, 0.06, 0.08 + 0.004 * k, 0.05).rotateY(k).translate(-12.9 + 0.7 * vary(k, 1), 0, -63.6 + 0.7 * vary(k, 2)), pick(['#bdbbb5', '#a29f98', '#b5573b'], k));
  return { up, down };
}

function around(b, L, fader) {
  const T = [[29.6, -49.2, 5, 2.2, 'gum'], [31.6, -52.4, 5.8, 2.6, 'shade'], [29.9, -55.8, 5.4, 2.4, 'gum'], [32.2, -59.4, 6, 2.6, 'shade'], [30.2, -63.4, 5.2, 2.2, 'gum'], [30.6, -69, 5.8, 2.6, 'shade'],
    [-20.4, -60.2, 5.2, 2.2, 'gum'], [-24.6, -60.6, 5.6, 2.5, 'shade'], [-20.2, -65.4, 5.8, 2.5, 'shade'], [-20.6, -71, 5.2, 2.3, 'gum'],
    [25.2, -78.4, 6.2, 2.7, 'gum'], [17.4, -77.8, 5.6, 2.5, 'shade'], [9.4, -78.6, 6.4, 2.8, 'gum'], [1.2, -78.4, 5.4, 2.5, 'shade'], [-10.2, -79.4, 6.2, 2.7, 'gum'], [-14.4, -78.4, 5.6, 2.5, 'shade']];
  for (const [x, z, h, canopy, kind] of T) tree(b, { x, z, trunk: 0.18, h, canopy, kind }, fader);
  for (let k = 0; k < 20; k++) { const r = 0.45 + 0.4 * vary(k, 1); b.stuff.add(blob(28.8 + 1.6 * vary(k, 2), r * 0.5, -47.8 - k * 0.62, r * 1.2, r * 0.8, r, 0), pick(['#5b7f43', '#4c7038', '#6d8c4a'], k)); }
  const pz = L.foot[1] - 0.6;
  for (let x = -31, k = 0; x < L.board[0] - 0.1; x += 0.32, k++) b.stuff.add(box(x, 0, pz - 0.03, Math.min(L.board[0], x + 0.3), 1.2 + 0.03 * (k % 3), pz), pick(PALE, k * 3));
  for (const z of [L.road[1], L.road[3] - 0.2]) b.stuff.add(box(-31, -0.02, z, L.board[0], z > L.road[1] ? 0.012 : 0.05, z + 0.2), KERB);
}


function glowMesh(lit, lamps) {
  const c = new THREE.Color(WARM), s = new THREE.Color('#ffd9a0'), pos = [], col = [];
  const quad = (p, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(c.r, c.g, c.b, k); } };
  for (const [x0, y0, x1, y1, z, k] of lit) quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], 0.85 * k);
  for (const [x, z] of lamps) {
    const m = z + 1.3, R = 3.4;
    quad([[x - 0.1, 4.16, m - 0.24], [x + 0.1, 4.16, m - 0.24], [x + 0.1, 4.16, m + 0.24], [x - 0.1, 4.16, m + 0.24]], 1);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI, e = (i + 1) / 28 * 2 * Math.PI; for (const [px, pz, k] of [[x, m, 0.5], [x + Math.cos(a) * R, m + Math.sin(a) * R, 0], [x + Math.cos(e) * R, m + Math.sin(e) * R, 0]]) { pos.push(px, 0.06, pz); col.push(s.r, s.g, s.b, k); } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, opacity: 0 }));
  m.name = 'glow:farstreet'; m.renderOrder = 2; m.visible = false;
  return m;
}
export function syncFarGlow(view, k) {
  const g = view.far && view.far.glow;
  if (g) { g.visible = k > 0.002; g.material.opacity = k; }
}

function fold(T, over) {
  if (!T || T.over === over) return;
  const p = T.mesh.geometry.attributes.position, a = p.array, o = T.up[0] * 3, gone = over ? T.up : T.down;
  a.set(T.was, o);
  for (let i = gone[0] * 3; i < gone[1] * 3; i += 3) { a[i] = a[gone[0] * 3]; a[i + 1] = -0.2; a[i + 2] = a[gone[0] * 3 + 2]; }
  p.addUpdateRange(o, (T.down[1] - T.up[0]) * 3);
  p.needsUpdate = true;
  T.over = over;
}
function boomMesh(L) {
  const B = L.boom, len = B[3] - B[1] - 0.15, g = [], c = new THREE.Color(), pos = [], nrm = [], col = [];
  for (let i = 0; i < 10; i++) g.push([box(-0.035, -0.06, len * i / 10, 0.035, 0.07, len * (i + 1) / 10), i % 2 ? RED : WHITE]);
  g.push([box(-0.09, -0.16, -0.62, 0.09, 0.16, -0.1), DARK]);
  for (const [q, colour] of g) { const n = q.toNonIndexed(); c.set(colour); pos.push(...n.attributes.position.array); nrm.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count; i++) col.push(c.r, c.g, c.b); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.name = 'boom:farstreet'; m.castShadow = true; m.receiveShadow = true;
  m.position.set((B[0] + B[2]) / 2, 0.92, B[1] + 0.12);
  return m;
}
export function syncFar(view, game, dt = 0) {
  if (!view.far) return;
  view.far.at = game.view || null;
  const c = game.far && game.far.car;
  if (c) { syncOne(view.far.car, c, dt); const u = c.boom; view.far.boom.rotation.x = -1.42 * u * u * (3 - 2 * u); }
  const C = game.asPeanut && game.asPeanut.chaos, w = C && C.wrecks.find(q => q.id === 'farTiles');
  fold(view.far.tiles, !!w && w.done);
}
