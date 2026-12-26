import * as THREE from 'three';
import { box, rectBox, flat, post, blob, disc } from './batch.js?v=0da81a3';
import { CAR_LOOK as CAR } from './cars.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

const STUMP = '#7d6248', CUT = '#c9a877', STEEL = '#8e9698', WIRE = '#a4acae', KERB = '#dedbd2', KERB_SIDE = '#c3bfb4', JOINT = '#a7a297';
const PALING = '#9b8263', PALING_DARK = '#836c50', SCRUB = ['#5b7f43', '#4c7038', '#6d8c4a'], TALL = '#7f9a4e';
const RED = '#c8402f', WHITE = '#f4f2ec', LINE = '#f1f1ec', WORN = '#a79f68', BARE = '#93855a', SILL = '#2b2d30', TAIL = '#a02a22';
const POST_EVERY = 2.4, WIRE_EVERY = 0.16, WIRE_W = 0.014, FENCE_ON = 8;
const PALE = { from: 2.3, h: 1.6, every: 0.32, on: 16 };

const pick = (list, k) => list[k % list.length];

export function drawParkEdges(b, data, lay, Y) {
  const E = TUNE.parkEdges, S = E.stump;
  for (const [x, z] of lay.bollards) {
    b.stuff.add(post(x, z, S.r, -0.03, S.h, 9, S.r * 0.94), STUMP);
    b.props.add(disc(x, z, S.r * 0.86, S.h + 0.004, 9), CUT);
  }
  for (const { kind, rect } of data.street.edges) {
    if (kind === 'mesh') meshFence(b, rect[2] >= data.bounds.x[1] ? [rect[0], rect[1], rect[2] + FENCE_ON, rect[3]] : rect, E.fence.h);
    if (kind === 'barrier') barrier(b, rect);
    if (kind === 'kerb') kerb(b, rect, E.kerb.h);
  }
  scrub(b, data);
  sideRoad(b, data, data.street.open.road, Y);
  for (const c of lay.cars) { worn(b, c, Y); drawCar(b, c); }
}

function meshFence(b, r, h) {
  const along = r[2] - r[0] > r[3] - r[1], from = along ? r[0] : r[1], to = along ? r[2] : r[3], mid = along ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2;
  const at = (s0, y0, d0, s1, y1, d1) => (along ? box(s0, y0, mid + d0, s1, y1, mid + d1) : box(mid + d0, y0, s0, mid + d1, y1, s1));
  const n = Math.max(1, Math.round((to - from) / POST_EVERY));
  for (let i = 0; i <= n; i++) { const s = from + (to - from) * i / n; b.stuff.add(along ? post(s, mid, 0.036, 0, h + 0.065, 7) : post(mid, s, 0.036, 0, h + 0.065, 7), STEEL); }
  for (const y of [0.1, h - 0.03]) b.stuff.add(at(from, y, -0.018, to, y + 0.036, 0.018), STEEL);
  for (let s = from + WIRE_EVERY; s < to - 0.02; s += WIRE_EVERY) b.props.add(at(s - WIRE_W / 2, 0.13, -0.004, s + WIRE_W / 2, h - 0.03, 0.004), WIRE);
  for (const y of [0.4, 0.68, 0.94]) b.props.add(at(from, y, -0.003, to, y + 0.012, 0.003), WIRE);
}

function scrub(b, data) {
  const [, z0, x1, z1] = data.street.park;
  for (let k = 0, z = z0 + 0.4; z < z1 - 0.5; z += 0.62, k++) {
    const a = Math.sin(k * 12.9898) * 43758.5453, u = a - Math.floor(a), v = (u * 7.31) % 1;
    b.stuff.add(new THREE.ConeGeometry(0.1, 0.3 + 0.16 * v, 4).translate(x1 + 0.22 + 0.5 * u, 0.15, z), TALL);
    if (k % 3 === 0) { const r = 0.5 + 0.35 * v; b.stuff.add(blob(x1 + 1.6 + 4.2 * u, r * 0.5, z + v, r * 1.25, r * 0.8, r * 1.1), pick(SCRUB, k)); }
  }
}

function kerb(b, r, h) {
  b.stuff.add(rectBox([r[0], r[1], r[2], r[3]], -0.03, h - 0.03), KERB_SIDE).add(rectBox([r[0] - 0.012, r[1] - 0.012, r[2] + 0.012, r[3] + 0.012], h - 0.03, h), KERB);
  for (let z = r[1] + 2.4; z < r[3] - 0.3; z += 2.4) b.props.add(flat([r[0] - 0.012, z - 0.01, r[2] + 0.012, z + 0.01], h + 0.004), JOINT);
}

function barrier(b, r) {
  const along = r[2] - r[0] > r[3] - r[1], from = along ? r[0] : r[1], to = along ? r[2] : r[3], mid = along ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2;
  const at = (s0, y0, d0, s1, y1, d1) => (along ? box(s0, y0, mid + d0, s1, y1, mid + d1) : box(mid + d0, y0, s0, mid + d1, y1, s1));
  const n = Math.max(1, Math.round((to - from) / 2.1)), len = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const s0 = from + i * len + 0.05, s1 = from + (i + 1) * len - 0.05, m = Math.max(3, Math.round((s1 - s0) / 0.26)), w = (s1 - s0) / m;
    for (const y of [0.42, 0.74]) for (let k = 0; k < m; k++) b.stuff.add(at(s0 + k * w, y, -0.018, s0 + (k + 1) * w, y + 0.18, 0.018), (k + (y > 0.5 ? 1 : 0)) % 2 ? RED : WHITE);
    for (const s of [s0 + 0.14, s1 - 0.14]) b.stuff.add(at(s - 0.025, 0, 0.02, s + 0.025, 0.98, 0.06), SILL).add(at(s - 0.04, 0, -0.1, s + 0.04, 0.05, 0.1), SILL);
  }
}

function sideRoad(b, data, r, Y) {
  const [x0, z0, x1, z1] = r;
  b.stuff.add(box(x0 - 0.2, -0.02, z0, x0, 0.06, z1), KERB);
  b.ground.add(flat([x0, z0, x0 + 0.3, z1 - 0.8], Y.marking), '#bdb8ad').add(flat([x1 - 0.3, z0, x1, z1 - 0.8], Y.marking), '#bdb8ad');
  for (let x = x0 + 0.5; x + 0.6 < x1; x += 1.0) b.ground.add(flat([x, z1 - 0.62, x + 0.6, z1 - 0.47], Y.marking), LINE);
  const px = x0 - PALE.from, pz = z1 - 1.3, pale = (g, k) => b.stuff.add(g, k % 4 === 1 ? PALING_DARK : PALING);
  for (let z = z0, k = 0; z < pz - 1e-6; z += PALE.every, k++) pale(box(px - 0.03, 0, z + 0.01, px, PALE.h + 0.03 * (k % 3), Math.min(pz, z + PALE.every - 0.015)), k);
  for (let x = px, k = 0; x > px - PALE.on; x -= PALE.every, k++) pale(box(x - PALE.every + 0.015, 0, pz, x - 0.01, PALE.h + 0.03 * (k % 3), pz + 0.03), k);
  b.stuff.add(box(px, PALE.h - 0.35, z0, px + 0.04, PALE.h - 0.27, pz), PALING_DARK).add(box(px, 0.3, z0, px + 0.04, 0.38, pz), PALING_DARK);
}


function taper(u0, u1, y0, y1, w, inF, inB, inS) {
  const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, w).translate((u0 + u1) / 2, (y0 + y1) / 2, 0).toNonIndexed(), p = g.attributes.position, ym = (y0 + y1) / 2, um = (u0 + u1) / 2;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > ym) { p.setX(i, p.getX(i) + (p.getX(i) > um ? -inF : inB)); p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * inS); }
  g.computeVertexNormals();
  return g;
}
const KIND = {
  hatch: { top: 0.84, cabin: [0.1, 1.05, 1.44], lean: [0.72, 0.34] }, sedan: { top: 0.8, cabin: [0.72, 1.2, 1.4], lean: [0.62, 0.5] },
  wagon: { top: 0.92, cabin: [0.1, 1.2, 1.6], lean: [0.62, 0.24], rails: true }, ute: { top: 0.94, cabin: [1.65, 1.15, 1.62], lean: [0.55, 0.16], tray: 1.55 },
};
export function drawCar(b, c) {
  const K = KIND[c.kind], h = c.len / 2, w = c.wide / 2, from = b.stuff.parts.length;
  const turn = (c.side === 'front' ? (c.nose > 0 ? -Math.PI / 2 : Math.PI / 2) : c.nose > 0 ? 0 : Math.PI) + 0.018 * (c.id === 'car-0' ? 1 : -1);
  const add = (g, colour) => { b.stuff.add(g.rotateY(turn).translate(c.x, c.up || 0, c.z), colour); };
  const m = 0.04;
  const bw = 2 * (w - m), hl = h - m;
  add(box(-hl, 0.24, -bw / 2 + 0.03, hl, 0.4, bw / 2 - 0.03), SILL);
  add(taper(-hl, hl, 0.36, K.top, bw, 0.1, 0.05, 0.05), c.colour);
  const [cb, cf, top] = K.cabin, u0 = -h + cb, u1 = h - cf, cw = bw - 0.16, [lf, lb] = K.lean;
  add(taper(u0, u1, K.top - 0.01, top - 0.04, cw, lf, lb, 0.12), CAR.GLASS);
  add(taper(u0 + lb - 0.03, u1 - lf + 0.03, top - 0.05, top, cw - 0.22, 0.05, 0.05, 0.04), c.colour);
  for (const u of c.kind === 'ute' ? [u0 + 0.42] : [u0 + lb + 0.28, (u0 + u1) / 2 + 0.05]) add(taper(u - 0.04, u + 0.04, K.top - 0.01, top - 0.045, cw + 0.012, 0, 0, 0.12), c.colour);
  if (K.rails) for (const v of [-1, 1]) add(box(u0 + lb + 0.1, top, v * (cw / 2 - 0.2) - 0.02, u1 - lf - 0.1, top + 0.045, v * (cw / 2 - 0.2) + 0.02), SILL);
  if (K.tray) add(box(-hl + 0.08, K.top - 0.005, -bw / 2 + 0.13, -hl + K.tray, K.top + 0.008, bw / 2 - 0.13), SILL);
  add(box(hl - 0.03, 0.42, -bw / 2 + 0.42, hl + 0.012, 0.6, bw / 2 - 0.42), CAR.GRILLE);
  for (const v of [-1, 1]) {
    add(box(hl - 0.1, 0.56, v * (bw / 2 - 0.23) - 0.15, hl + 0.004, 0.68, v * (bw / 2 - 0.23) + 0.15), CAR.LAMP);
    add(box(-hl - 0.012, 0.56, v * (bw / 2 - 0.2) - 0.12, -hl + 0.06, 0.74, v * (bw / 2 - 0.2) + 0.12), TAIL);
    add(box(u1 - 0.42, K.top - 0.03, v * (w - 0.07) - 0.05, u1 - 0.28, K.top + 0.09, v * (w - 0.07) + 0.05), c.colour);
    add(box(-0.01, 0.42, v * (bw / 2 - 0.012) - 0.02, 0.01, K.top - 0.08, v * (bw / 2 - 0.012) + 0.01), SILL);
    for (const u of [h - 0.8, -h + 0.78]) {
      if (c.up) {
        for (let k = 0; k < 4; k++) add(box(u - 0.2 + 0.03 * (k % 2), 0.12 * k - c.up, v * (w - 0.3) - 0.11, u + 0.2 + 0.03 * (k % 2), 0.12 * k + 0.11 - c.up, v * (w - 0.3) + 0.11), k % 2 ? '#a8553d' : '#96492f');
        add(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 14).rotateX(Math.PI / 2).translate(u, 0.34, v * (w - 0.1)), SILL);
        continue;
      }
      const wheel = (r, wd, colour) => add(new THREE.CylinderGeometry(r, r, wd, 14).rotateX(Math.PI / 2).translate(u, 0.32, v * (w - 0.13)), colour);
      wheel(0.38, 0.2, SILL); wheel(0.32, 0.225, CAR.TYRE); wheel(0.18, 0.24, CAR.RIM);
    }
  }
  b.stuff.tag('thin', from);
}

function worn(b, c, Y) {
  const side = c.side === 'front', oval = (k, y, colour) => b.ground.add(new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2)
    .scale((side ? c.wide : c.len) / 2 * k[side ? 1 : 0], 1, (side ? c.len : c.wide) / 2 * k[side ? 0 : 1]).translate(c.x, y, c.z), colour);
  oval([1.06, 1.3], Y.sand, WORN);
  oval([0.92, 0.95], Y.sand + 0.002, BARE);
  const hl = c.len / 2 + 0.13;
  for (const v of [-1, 1]) {
    const s = v * (c.wide / 2 - 0.13), x = side ? c.x + s : c.x, z = side ? c.z : c.z + s;
    b.ground.add(flat(side ? [x - 0.1, z - hl, x + 0.1, z + hl] : [x - hl, z - 0.1, x + hl, z + 0.1], Y.sand - 0.002), WORN);
  }
}
