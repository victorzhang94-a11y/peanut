import { box, blob, post } from './batch.js?v=0da81a3';
import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';
import { kitFor, OAK } from './furniture.js?v=0da81a3';
import { PAL } from './palette.js?v=0da81a3';

const HAIR = 0.003;
export const RUGS = {
  dining: { r: [8.75, 6.75, 9.66, 8.3], top: 0.014 },
  ensuite: { r: [3.85, 5.6, 4.6, 6.02], top: 0.012 },
  bath: { r: [4.4, 12.25, 5.0, 12.85], top: 0.012 },
};
const rug = ({ r, top }) => box(r[0], 0, r[1], r[2], top, r[3]);
export const DINING_CHAIRS = TUNE.dining.chairs;

export function drawDecor(b, data, wallAt) {
  const wall = (x0, y0, z0, x1, y1, z1, colour, wx, wz) => b.fading.add(box(x0, y0, z0, x1, y1, z1), colour, wallAt(wx, wz));
  const small = (g, colour) => b.props.add(g, colour);

  const KZ = 4.24, KW = [7.5, 4.2];
  wall(6.2, 0.9, KZ, 9.18, 1.52, KZ + 0.007, PAL.marbleDark, ...KW);
  wall(9.733, 0.9, 4.24, 9.74, 1.52, 5.22, PAL.marbleDark, 9.78, 5);
  marbleVeins(b, wallAt, 6.25, 9.15, 0.92, 1.5, KZ + 0.007, 'h', KW);
  wall(6.22, 1.5, KZ + HAIR, 7.2, 2.25, KZ + 0.34, PAL.gloss, ...KW);
  wall(6.708, 1.51, KZ + 0.34, 6.712, 2.24, KZ + 0.345, '#cfcdc8', ...KW);
  for (const x of [6.66, 6.76]) wall(x - 0.008, 1.53, KZ + 0.34, x + 0.008, 1.75, KZ + 0.36, PAL.handle, ...KW);
  wall(7.25, 1.55, KZ, 8.03, 1.62, KZ + 0.48, PAL.steel, ...KW);
  wall(7.5, 1.62, KZ, 7.78, 2.4, KZ + 0.25, PAL.steel, ...KW);
  wall(8.08, 1.55, KZ, 9.18, 2.25, KZ + 0.34, PAL.oakLight, ...KW);
  wall(8.08, 1.895, KZ + 0.34, 9.18, 1.905, KZ + 0.345, '#5e4a3c', ...KW);
  wall(8.62, 1.56, KZ + 0.34, 8.64, 2.24, KZ + 0.345, '#5e4a3c', ...KW);
  for (const [x0, x1, y] of [[8.2, 8.5, 1.62], [8.76, 9.06, 1.62], [8.2, 8.5, 2.18], [8.76, 9.06, 2.18]]) wall(x0, y - 0.008, KZ + 0.34, x1, y + 0.008, KZ + 0.36, PAL.handle, ...KW);
  small(post(6.98, 4.46, 0.075, 0.9, 1.1, 12, 0.06), '#c0392b');
  small(post(6.98, 4.46, 0.03, 1.1, 1.13, 8), '#2b2b2b');
  small(box(7.04, 0.95, 4.44, 7.08, 1.07, 4.48), '#2b2b2b');
  small(box(8.75, 0.9, 4.3, 9.08, 0.915, 4.6), '#b98d5e');
  small(post(9.12, 4.35, 0.025, 0.9, 1.18, 8, 0.012), '#6d7a35');

  const LZ = 6.69, LW = [2.6, 6.65];
  wall(1.55, 0.45, LZ, 3.65, 2.3, LZ + 0.004, '#d6d0c4', ...LW);
  for (let x = 1.62; x < 3.6; x += 0.19) for (let y = 0.52; y < 2.25; y += 0.19) wall(x, y, LZ + 0.004, x + 0.1, y + 0.1, LZ + 0.007, '#ebe7de', ...LW);
  const PZ = 10.31, PW = [2.3, 10.35];
  wall(1.85, 1.3, PZ - 0.02, 2.75, 1.95, PZ, '#ece8e0', ...PW);
  wall(1.88, 1.33, PZ - 0.025, 2.72, 1.92, PZ - 0.02, '#2f8f93', ...PW);
  wall(1.88, 1.33, PZ - 0.027, 2.25, 1.62, PZ - 0.025, '#e3d3ad', ...PW);
  wall(2.1, 1.6, PZ - 0.028, 2.55, 1.625, PZ - 0.025 + HAIR, '#f4f6f3', ...PW);
  wall(2.3, 1.48, PZ - 0.028, 2.7, 1.5, PZ - 0.025, '#bfe3df', ...PW);
  small(blob(3.8, 0.24, 6.86, 0.17, 0.2, 0.06, 1), '#b3743c');
  small(blob(3.8, 0.47, 6.84, 0.13, 0.13, 0.055, 1), '#b3743c');
  small(box(3.78, 0.55, 6.8, 3.82, 1.0, 6.84), '#3b2a20');
  small(blob(4.3, 0.07, 9.0, 0.09, 0.07, 0.12, 1), '#e98fae');
  for (const s of [-1, 1]) small(blob(4.3 + s * 0.05, 0.1, 9.1, 0.03, 0.03, 0.02, 0), '#e98fae');
  small(box(4.95, 0.015, 7.58, 5.13, 0.045, 7.62), '#efe5cf');
  for (const x of [4.95, 5.13]) for (const z of [7.56, 7.64]) small(blob(x, 0.03, z, 0.025, 0.025, 0.025, 0), '#efe5cf');

  small(rug(RUGS.dining), PAL.rugGrey);
  for (const [x, z, rot] of DINING_CHAIRS) chair(b, x, z, rot);
  const QZ = 9.26, QW = [7.5, 9.3], QX = 7.35, QY = 1.62;
  wall(QX - 0.3, QY - 0.42, QZ - 0.022, QX + 0.3, QY + 0.42, QZ, '#151515', ...QW);
  const art = (pts, colour, k) => b.fading.add(flatOnWall(pts, QX, QY, QZ - 0.022 - k * 0.0015), colour, wallAt(...QW));
  art([[-0.27, -0.39], [0.27, -0.39], [0.27, 0.39], [-0.27, 0.39]], '#f2e7cf', 1);
  art([[-0.27, 0.02], [0.27, 0.02], [0.27, 0.39], [-0.27, 0.39]], '#f6d9a2', 2);
  art(circle(0.02, 0.2, 0.075), '#ee7f37', 3);
  art([[-0.27, 0.0], [-0.12, 0.17], [0.0, 0.05], [0.12, 0.2], [0.27, 0.04], [0.27, -0.12], [-0.27, -0.12]], '#3f9bb0', 4);
  art([[-0.27, -0.12], [-0.1, 0.06], [0.06, -0.08], [0.27, 0.06], [0.27, -0.39], [-0.27, -0.39]], '#22355a', 5);
  art([[-0.03, -0.39], [0.05, -0.39], [0.02, -0.05], [0.0, -0.05]], '#e8c55a', 6);
  for (const [x, y, r] of [[-0.2, 0.25, 0.08], [-0.13, 0.31, 0.06], [0.2, 0.27, 0.07], [0.14, 0.33, 0.05], [-0.19, -0.2, 0.08],
    [-0.08, -0.3, 0.07], [0.18, -0.22, 0.09], [0.1, -0.32, 0.06]]) art(circle(x, y, r), '#ea93b4', 7);
  for (const [x, y, r] of [[-0.16, 0.22, 0.035], [0.17, 0.24, 0.03], [-0.12, -0.24, 0.035], [0.14, -0.27, 0.04]]) art(circle(x, y, r), '#c9567f', 8);

  wall(0.24, 1.45, 3.05, 0.26, 1.8, 3.55, PAL.paleTimber, 0.2, 3.3);
  wall(0.26, 1.48, 3.08, 0.265, 1.77, 3.52, '#efe9de', 0.2, 3.3);
  wall(0.265, 1.55, 3.18, 0.268, 1.7, 3.36, '#a9b79a', 0.2, 3.3);

  wall(2.19, 0, 6.504, 4.73, 2.1, 6.51, PAL.marbleLight, 3.4, 6.55);
  wall(2.19, 0, 5.34, 2.196, 2.1, 6.51, PAL.marbleLight, 2.15, 5.9);
  wall(3.28, 1.5, 6.47, 3.62, 1.52, 6.504, PAL.chrome, 3.4, 6.55);
  wall(3.3, 1.0, 6.475, 3.6, 1.5, 6.5, '#f3f1ec', 3.4, 6.55);
  small(rug(RUGS.ensuite), PAL.bathMat);
  small(post(3.71, 6.4, 0.06, 0, 0.27, 12, 0.065), '#d4d7d8');
  small(post(3.71, 6.4, 0.068, 0.27, 0.29, 12), PAL.chrome);

  const BZ = 13.41, BW = [5, 13.45];
  wall(4.04, 0, BZ - 0.006, 6.06, 0.85 - HAIR, BZ, PAL.marbleDark, ...BW);
  for (const [x0, x1] of [[4.04, 4.07], [4.37, 5.1], [5.4, 6.06]]) wall(x0, 0.85 - HAIR, BZ - 0.006, x1, 2.1, BZ, PAL.marbleDark, ...BW);
  wall(6.054, 0, 11.64, 6.06, 2.1, 13.41, PAL.marbleDark, 6.1, 12.5);
  wall(4.04, 0, 11.64, 4.046, 2.1, 13.41, PAL.marbleDark, 4.0, 12.5);
  wall(4.77, 0, 11.64, 6.06, 2.1, 11.646, PAL.marbleDark, 5.4, 11.6);
  marbleVeins(b, wallAt, 4.4, 6.0, 0.1, 2.0, BZ - 0.006, 'h', BW, -1, 0.85 - HAIR);
  wall(4.046, 1.4, 12.55, 4.08, 1.42, 13.0, PAL.chrome, 4.0, 12.8);
  wall(4.05, 0.85, 12.6, 4.072, 1.4, 12.94, '#d9d4c8', 4.0, 12.8);
  small(rug(RUGS.bath), '#8d9093');

  wall(8.7, 0.9, 10.754, 9.66, 1.6, 10.76, PAL.marbleDark, 9.2, 10.8);
  small(box(9.48, 0.9, 10.55, 9.6, 1.17, 10.66), '#c0392b');
  small(box(9.5, 1.17, 10.58, 9.54, 1.2, 10.62), '#f1f1ee');
  const basketFrom = b.props.count;
  small(post(8.45, 10.45, 0.19, 0.85, 1.07, 14, 0.21), '#b8a27d');
  small(blob(8.45, 1.06, 10.45, 0.17, 0.05, 0.17, 1), '#c7d3db');
  b.washerBasket = { from: basketFrom, to: b.props.count };

  const SW = [9.6, 2.2];
  wall(9.535, 1.3, 1.95, 9.56, 1.75, 2.45, '#f1efe9', ...SW);
  for (const [z0, z1, y0, y1, c] of [[1.98, 2.2, 1.33, 1.72, '#e0703a'], [2.2, 2.42, 1.33, 1.55, '#3d6fb6'], [2.2, 2.42, 1.55, 1.72, '#f1c232']]) {
    wall(9.53, y0, z0, 9.535, y1, z1, c, ...SW);
  }
  for (const z of [1.22, 3.2]) small(box(9.28, 0, z - 0.08, 9.45, 0.24, z + 0.08), '#efeeea');

  personal(b, wallAt);
}

const FRIDGE_SIDE = { o: 'z', c: 6.075, out: 1 }, FRIDGE_DOOR = { o: 'x', c: 9.06, out: -1 };
export const PHOTOS = [[FRIDGE_SIDE, 9.24, 1.5, 0], [FRIDGE_SIDE, 9.47, 1.38, 1], [FRIDGE_SIDE, 9.6, 1.6, 2],
  [FRIDGE_DOOR, 5.42, 1.45, 3], [FRIDGE_DOOR, 5.86, 1.3, 1]];
const PHOTO_SCENES = [
  { sky: '#9fd0ec', ground: '#7fb35a', x: 0, y: -0.012, s: 1, turned: false },
  { sky: '#f3d9b8', ground: '#cfa77b', x: 0.006, y: -0.008, s: 1.25, turned: true },
  { sky: '#bfe3f2', ground: '#e8d7a6', x: -0.006, y: -0.014, s: 0.9, turned: false },
  { sky: '#e9e6f2', ground: '#b9c4cf', x: 0, y: -0.01, s: 1.1, turned: true },
];
const PEANUT_TAN = '#c8935a', PEANUT_DARK = '#7a4b2a';
const BOOKS = ['#2f5f8a', '#b5523b', '#e2c35a', '#3f6b4f', '#efe8da', '#6b4a7a'];

function personal(b, wallAt) {
  const small = (g, colour) => b.props.add(g, colour);
  for (const [face, along, y, scene] of PHOTOS) {
    if (face === FRIDGE_DOOR && !b.fridgePhotos) b.fridgePhotos = [b.props.count, 0];
    photo(small, face, along, y, PHOTO_SCENES[scene]);
    if (face === FRIDGE_DOOR) b.fridgePhotos[1] = b.props.count;
  }
  books(small, 3.65, 2.45, 0.55, [[0.17, 0.12, 0.03], [0.15, 0.11, 0.025], [0.16, 0.12, 0.035]]);
  books(small, 0.85, 9.25, 0.6, [[0.15, 0.11, 0.028], [0.13, 0.1, 0.022]]);
  pot(small, 8.665, 4.42, 0.9, 0.05, 0.09, '#d8cfc0', [['#5f8f3e', 0.07], ['#78a84f', 0.05]]);
  pot(small, 0.5, 3.58, 0.85, 0.045, 0.07, '#c9603f', [['#7fae8b', 0.05], ['#93bf9c', 0.035]]);
  pot(small, 7.2, 8.4, 0.76, 0.04, 0.08, '#eeeae1', [['#4f7f3a', 0.06]]);
  const f = wallAt(6.1, 2.6), W = 6.06, y = 0.78;
  b.fading.add(box(W - 0.13, y - 0.025, 2.42, W + HAIR, y, 2.8), PAL.oakLight, f);
  b.fading.add(box(W - 0.02, y - 0.12, 2.6 - 0.02, W + HAIR, y - 0.025, 2.6 + 0.02), PAL.oak, f);
  b.fading.add(post(W - 0.065, 2.54, 0.035, y, y + 0.035, 12, 0.055), '#d9cbb5', f);
  b.fading.add(new THREE.TorusGeometry(0.018, 0.003, 5, 12).rotateX(Math.PI / 2 - 0.3).translate(W - 0.07, y + 0.04, 2.53), '#b9bcc0', f);
  b.fading.add(box(W - 0.1, y + 0.036, 2.52, W - 0.07, y + 0.044, 2.53), '#c9a54a', f);
  b.fading.add(box(W - 0.075, y + 0.038, 2.545, W - 0.045, y + 0.046, 2.555), '#b9bcc0', f);
  b.fading.add(box(W - 0.06, y + 0.035, 2.515, W - 0.04, y + 0.05, 2.53), '#c0392b', f);
  b.fading.add(post(W - 0.065, 2.72, 0.03, y, y + 0.05, 8, 0.03), '#c9603f', f);
  b.fading.add(blob(W - 0.065, y + 0.075, 2.72, 0.04, 0.035, 0.04, 0), '#5f8f3e', f);
}

function photo(add, face, along, y, P) {
  const L = 0.0015;
  const flatBox = (a0, a1, y0, y1, layer) => {
    const d0 = face.c + face.out * (HAIR + layer * L), d1 = d0 + face.out * L, lo = Math.min(d0, d1), hi = Math.max(d0, d1);
    return face.o === 'z' ? box(along + a0, y + y0, lo, along + a1, y + y1, hi) : box(lo, y + y0, along + a0, hi, y + y1, along + a1);
  };
  const piece = (a0, a1, y0, y1, layer, c) => add(flatBox(a0, a1, y0, y1, layer), c);
  piece(-0.05, 0.05, -0.06, 0.06, 0, '#fbfaf6');
  piece(-0.042, 0.042, -0.035, 0.052, 1, P.sky);
  piece(-0.042, 0.042, -0.035, -0.005, 2, P.ground);
  const s = P.s * 0.01, dir = P.turned ? -1 : 1, x = P.x, by = P.y;
  const dog = (a0, a1, y0, y1, layer, c) => {
    const u0 = x + dir * a0 * s, u1 = x + dir * a1 * s;
    piece(Math.min(u0, u1), Math.max(u0, u1), by + y0 * s, by + y1 * s, layer, c);
  };
  dog(-2.2, 1.6, 0, 1.6, 3, PEANUT_TAN);
  for (const a of [-1.8, 1]) dog(a, a + 0.6, -1.2, 0.2, 3, PEANUT_TAN);
  dog(1.2, 2.9, 1, 2.6, 4, PEANUT_TAN);
  dog(2.6, 3.6, 1.1, 1.8, 4, PEANUT_TAN);
  dog(3.4, 3.8, 1.5, 1.85, 5, '#2a2120');
  dog(1.3, 2, 1.2, 2.5, 5, PEANUT_DARK);
  dog(-3, -2.1, 1.2, 1.6, 3, PEANUT_TAN);
}

function books(add, x, z, y, sizes) {
  let top = y + HAIR;
  sizes.forEach(([w, d, h], i) => {
    const g = box(-w / 2, 0, -d / 2, w / 2, h, d / 2).rotateY((i % 2 ? 1 : -1) * 0.12 * i).translate(x + (i % 2 ? 0.01 : -0.008), top, z);
    add(g, BOOKS[(i * 2 + Math.round(x * 10)) % BOOKS.length]);
    add(box(-w / 2 + 0.006, 0.004, -d / 2 - 0.002, w / 2 - 0.008, h - 0.004, d / 2 + 0.002).rotateY((i % 2 ? 1 : -1) * 0.12 * i).translate(x + (i % 2 ? 0.01 : -0.008) + 0.004, top, z), '#f3eee2');
    top += h + HAIR;
  });
}

function pot(add, x, z, y, r, h, colour, leaves) {
  add(post(x, z, r * 0.8, y + HAIR, y + h, 10, r), colour);
  add(post(x, z, r * 0.9, y + h, y + h + 0.004, 10), PAL.soil);
  leaves.forEach(([c, s], i) => add(blob(x + (i ? 0.02 : -0.01), y + h + s * 0.7, z + (i ? -0.015 : 0.01), s, s * 0.9, s, 1), c));
}

function marbleVeins(b, wallAt, s0, s1, y0, y1, c, o, at, dir = 1, cut = Infinity) {
  const f = wallAt(...at);
  let seed = 7;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 14; i++) {
    const s = s0 + r() * (s1 - s0 - 0.3), y = y0 + r() * (y1 - y0 - 0.05), len = 0.12 + r() * 0.25;
    for (let k = 0; k < 3; k++) {
      const a = s + k * len / 3, yy = y + k * 0.015 * (r() > 0.5 ? 1 : -1), d0 = c, d1 = c + 0.002 * dir;
      b.fading.add(box(a, yy, Math.min(d0, d1), a + len / 3, yy + 0.006, Math.max(d0, d1)), PAL.marbleVein, yy + 0.006 > cut && f && f.high ? f.high : f);
    }
  }
}

const BACK_R = 0.2, BACK_ARC = [Math.PI + 0.3, 2 * Math.PI - 0.3], RAIL_ARC = [Math.PI + 0.05, 2 * Math.PI - 0.05];
function chair(b, x, z, rot) {
  const k = kitFor({ id: 'chair', x, z, w: 0.5, d: 0.5, h: 0.78, rot }, (g, c, layer) => (layer === 'solid' ? b.stuff : b.props).add(g, c));
  const c = 0.27;
  for (const [u, v, su, sv] of [[-0.18, 0.43, -0.03, 0.03], [0.18, 0.43, 0.03, 0.03], [-0.16, 0.1, -0.03, -0.03], [0.16, 0.1, 0.03, -0.03]]) {
    k.limb(u + su, 0, v + sv, u, 0.44, v, 0.017, OAK.chair, 'small', 6, 0.023);
  }
  k.box(-0.2, 0.42, 0.08, 0.2, 0.45, 0.46, OAK.chair, 'small');
  k.blob(0, 0.48, 0.28, 0.23, 0.045, 0.22, OAK.fabric);
  const arc = (r, tube, y, [a0, a1], sy) => new THREE.TorusGeometry(r, tube, 8, 20, a1 - a0).rotateX(Math.PI / 2).rotateY(-a0).scale(1, sy, 1).translate(0, y, c);
  k.geo(arc(BACK_R, 0.06, 0.7, BACK_ARC, 1.5), OAK.fabric);
  k.geo(arc(BACK_R + 0.02, 0.022, 0.6, RAIL_ARC, 1), OAK.chair, 'small');
  for (const s of [-1, 1]) k.limb(s * 0.16, 0.44, 0.1, s * 0.16, 0.6, 0.12, 0.02, OAK.chair, 'small', 6);
}

function flatOnWall(pts, cx, cy, z) {
  return new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(-x, y)))).rotateY(Math.PI).translate(cx, cy, z);
}
const circle = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]);
