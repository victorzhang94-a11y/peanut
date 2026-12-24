import { box, rectBox, blob, flat, post } from './batch.js?v=e8f617c';
import { sceneryLayout } from '../scenery.js?v=e8f617c';
import { drawPark, tree, sniffMarks } from './park.js?v=e8f617c';
import { sniffSpots } from '../parkwalk.js?v=e8f617c';
import { drawNeighbours, MOWN, STRIPE, GRASS_REPEAT, lawnFront } from './neighbours.js?v=e8f617c';
import { neighbourLayout, POLE_RADIUS } from '../neighbours.js?v=e8f617c';
import { carsFor } from '../parkedges.js?v=e8f617c';
import { drawParkEdges } from './parkedges.js?v=e8f617c';
import { minus } from './ground.js?v=e8f617c';
import { areaAt } from '../areas.js?v=e8f617c';

const KERB = '#d8d5cc', LINE = '#f1f1ec', DRY = '#bcb57c';
export const STREET_TINT = { road: '#727a85', footpath: '#f4f2ee', path: '#f6f8fa' };
const STREET_SCALE = { road: 1.6, foot: 1.0 };
const SLAB = '#ddd8cb', JOINT = '#b9b4a8', GRAVEL = '#b0aca3', PEBBLE = '#cfccc4';
const MULCH = '#7a4a33';
export const Y = { base: -0.05, lot: -0.04, lawn: -0.035, surface: -0.03, marking: -0.025, bed: -0.02, lush: -0.015, edge: -0.012, path: -0.008, sand: -0.004,
  court: -0.008, courtLine: -0.004,
  sniff: -0.001,
  strip: 0.006, slab: 0.006, joint: 0.01, drive: 0.014, sniffStreet: 0.018 };
export const STREET_TOP = Math.max(Y.strip, Y.slab);

export function drawStreet(b, data, fader, opts = {}) {
  const st = data.street, lay = sceneryLayout(data), open = st.open;
  b.ground.add(flat([-90, -100, 90, 70], Y.base), DRY).tag('filler');

  const [rx0, rz0, rx1, rz1] = st.road, mid = (rz0 + rz1) / 2;
  for (let x = rx0 + 1; x + 3 < rx1; x += 9) b.ground.add(flat([x, mid - 0.06, x + 3, mid + 0.06], Y.marking), LINE);
  for (const p of open ? open.paved : [st.path]) for (let x = p[0] + 1.5; x < p[2] - 0.5; x += 1.5) b.ground.add(flat([x - 0.015, st.path[1], x + 0.015, st.path[3]], Y.marking), '#bdb9af');

  const nl = neighbourLayout(data);
  drawNeighbours(b, data, nl, fader, Y, opts);
  kerbs(b, data);
  drains(b, nl, Y);
  vergePosts(b, nl);
  if (open) {
    drawPark(b, { ...data, street: { ...st, park: open.lawn } }, { ...lay, bollards: [] }, fader, Y);
    drawParkEdges(b, data, { ...lay, cars: opts.date ? carsFor(data, opts.date) : [] }, Y);
  } else drawPark(b, data, lay, fader, Y);
  ourSide(b, data, lay);
  sniffMarks(b, sniffSpots(lay).filter(s => s.where === 'street'), Y.sniffStreet);

  for (const t of lay.trees.filter(t => t.kind === 'young')) tree(b, t, fader);
  edges(b, data, fader);
}

function drains(b, nl, Y) {
  for (const [x, z] of nl.drains) {
    b.ground.add(flat([x - 0.45, z - 0.25, x + 0.45, z + 0.25], Y.marking), '#3a3c3f');
    for (let k = -2; k <= 2; k++) b.ground.add(flat([x + k * 0.16 - 0.025, z - 0.2, x + k * 0.16 + 0.025, z + 0.2], Y.court), '#1b1c1e');
  }
}

const POST_H = 0.9, TIMBER = '#7a6a56';
function vergePosts(b, nl) {
  for (const [x, z] of nl.poles) b.stuff.add(post(x, z, POLE_RADIUS, 0, POST_H, 8, POLE_RADIUS * 0.9), TIMBER);
}

const HEDGE = '#3f6b34', HEDGE_TOP = '#4f8040', HEDGE_H = 1.25;
const HAIR = 0.003;
const PARKED = ['#b5b9bd', '#2e4673', '#ecebe6', '#b4372d'];
function edges(b, data, fader) {
  const st = data.street, { x: bx, z: bz } = data.homeBounds || data.bounds;
  for (const { kind, rect: r } of st.edges || []) {
    if (kind !== 'fence' && kind !== 'hedge') continue;
    if (kind === 'fence') {
      b.stuff.add(rectBox(r, 0, 0.55), '#efebe3');
      for (let x = r[0]; x < r[2] - 0.05; x += 0.14) b.stuff.add(box(x, 0.55, r[1] + 0.02, x + 0.09, 1.2, r[3] - 0.02), '#f3f2ee');
      continue;
    }
    hedge(b, r);
  }
  const gums = [], [px0, , px1] = st.park;
  const wx = st.open ? st.open.road[0] - 1.3 : px0 - bx[0] >= 2 ? (bx[0] + px0) / 2 : bx[0] - 3, ex = bx[1] - px1 >= 2 ? (px1 + bx[1]) / 2 : bx[1] + 3.2;
  for (let x = bx[0] + 3; x < bx[1]; x += 7.5) gums.push([x, bz[0] - 3.2]);
  for (let z = bz[0] + 4; z < st.road[1] - 2; z += 7) gums.push([wx, z], [ex, z]);
  gums.push([bx[0] - 3.5, -1], [bx[1] + 3.5, -1.2]);
  gums.forEach(([x, z], i) => areaAt(data, x, z) || tree(b, { x, z, trunk: 0.18, h: 5 + (i % 3), canopy: 2.2 + 0.4 * (i % 2), kind: i % 4 === 1 ? 'shade' : 'gum' }, fader));
  (st.parked || []).forEach(([x, z, rot], i) => parkedCar(b, x, z, rot, PARKED[i % PARKED.length]));
  beyond(b, data, fader);
}

export function hedge(b, r) {
  b.stuff.add(rectBox([r[0] + HAIR, r[1] + HAIR, r[2] - HAIR, r[3] - HAIR], 0, HEDGE_H), HEDGE);
  const along = r[2] - r[0] > r[3] - r[1], len = along ? r[2] - r[0] : r[3] - r[1], n = Math.max(1, Math.round(len / 0.9));
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5) / n, x = along ? r[0] + len * a : (r[0] + r[2]) / 2, z = along ? (r[1] + r[3]) / 2 : r[1] + len * a;
    const w = along ? (r[3] - r[1]) / 2 : (r[2] - r[0]) / 2, h = 0.18 + 0.1 * ((k * 7) % 3) / 2;
    b.stuff.add(blob(x, HEDGE_H, z, along ? len / n * 0.62 : w * 1.05, h, along ? w * 1.05 : len / n * 0.62, 0), HEDGE_TOP);
  }
}

const BEYOND = {
  reach: 6,
  hedge: [0.6, 0.06, 4],
  lotTrees: { out: 3, z: [5, 11.5, 18] },
  gums: { out: 2.6, from: 0.5, every: 7 },
};
function beyondRects(data) {
  const st = data.street, home = data.homeBounds || data.bounds, [bx0, bx1] = home.x, [bz0, bz1] = home.z, [west, east] = st.neighbours, [px0, , px1] = st.park, R = BEYOND.reach;
  return {
    lots: [[bx0 - R, west[1], west[0], bz1 + R], [east[2], east[1], bx1 + R, bz1 + R]],
    sides: [[st.open ? st.open.road[0] - 2 * R : bx0 - R, bz0 - R, px0, st.path[1]], [px1, bz0 - R, bx1 + R, st.path[1]], [px0, bz0 - R, px1, bz0]],
  };
}
export function streetGround(data, Y0 = Y) {
  if (!data.street) return [];
  const out = [], { lots, sides } = beyondRects(data);
  for (const lot of lots) {
    for (let x = lot[0], i = 0; x < lot[2] - 1e-6; x += STRIPE, i++)
      out.push({ kind: 'turf', rect: [x, lawnFront(data, lot), Math.min(x + STRIPE, lot[2]), lot[3]], y: Y0.lot, tint: MOWN[i % 2], scale: GRASS_REPEAT });
  }
  for (const r of (data.areas || []).reduce((rs, a) => rs.flatMap(r => minus(r, a.rect)), sides)) out.push({ kind: 'dry', rect: r, y: Y0.lot });
  out.push({ kind: 'aggregate', rect: [...data.street.road], y: Y0.surface, tint: STREET_TINT.road, scale: STREET_SCALE.road });
  const O = data.street.open;
  for (const r of O ? O.paved : [data.street.path]) out.push({ kind: 'aggregate', rect: [...r], y: Y0.surface, tint: STREET_TINT.path, scale: STREET_SCALE.foot });
  if (O) out.push({ kind: 'aggregate', rect: [...O.road], y: Y0.surface, tint: STREET_TINT.road, scale: STREET_SCALE.road });
  if (data.street.footpath) out.push({ kind: 'aggregate', rect: [...data.street.footpath], y: Y0.slab, tint: STREET_TINT.footpath, scale: STREET_SCALE.foot });
  natureStrip(data).forEach((s, i) => out.push({ kind: s.kind, rect: s.rect, y: Y0.lot, ...(s.kind === 'turf' ? { tint: MOWN[i % 2], scale: GRASS_REPEAT } : {}) }));
  return out;
}

const NATURE_BAND = 1.8;
export function natureStrip(data) {
  const st = data.street;
  if (!st.footpath) return [];
  const z0 = st.road[3], z1 = st.footpath[1], v = data.rooms.verge, d = data.rooms.driveway;
  const holes = [[v[0], d[2]], ...neighbourLayout(data).mouths].sort((a, b) => a[0] - b[0]);
  const runs = [];
  let x = st.road[0];
  for (const [a, c] of holes) { if (a > x) runs.push([x, a]); x = Math.max(x, c); }
  if (x < st.road[2]) runs.push([x, st.road[2]]);
  const cuts = [...new Set(st.neighbours.flatMap(n => [n[0], n[2]]))];
  const out = [];
  for (const [a, c] of runs) {
    const xs = [a, ...cuts.filter(k => k > a && k < c), c];
    for (let i = 0; i + 1 < xs.length; i++) {
      const p = xs[i], q = xs[i + 1], m = (p + q) / 2, lot = st.neighbours.some(n => m > n[0] && m < n[2]);
      if (!lot) { out.push({ kind: 'dry', rect: [p, z0, q, z1] }); continue; }
      for (let k = p; k < q - 1e-6; k += NATURE_BAND) out.push({ kind: 'turf', rect: [k, z0, Math.min(k + NATURE_BAND, q), z1] });
    }
  }
  return out;
}

const KERB_W = 0.22, KERB_TOP = 0.05, LAYBACK = 0.012, GUTTER = 0.3, GUTTER_COL = '#bdb8ad', DRAIN_CLEAR = 0.5, KERB_JOINT = 2.4;
export function kerbLayout(data) {
  const st = data.street, [rx0, rz0, rx1, rz1] = st.road, lay = neighbourLayout(data);
  const near = [];
  let x = rx0;
  for (const [a, c] of [...lay.mouths].sort((p, q) => p[0] - q[0])) {
    if (a > x) near.push({ x0: x, x1: a, low: false });
    near.push({ x0: a, x1: c, low: true });
    x = c;
  }
  if (x < rx1) near.push({ x0: x, x1: rx1, low: false });
  const gutters = [];
  const run = (z0, z1, drains) => {
    let g = rx0;
    for (const dx of drains.sort((p, q) => p - q)) { if (dx - DRAIN_CLEAR > g) gutters.push([g, z0, dx - DRAIN_CLEAR, z1]); g = dx + DRAIN_CLEAR; }
    if (g < rx1) gutters.push([g, z0, rx1, z1]);
  };
  const nearZ = rz1 - KERB_W, farZ = rz0 + KERB_W;
  run(nearZ - GUTTER, nearZ, lay.drains.filter(([, z]) => z > (rz0 + rz1) / 2).map(([dx]) => dx));
  run(farZ, farZ + GUTTER, lay.drains.filter(([, z]) => z < (rz0 + rz1) / 2).map(([dx]) => dx));
  if (!st.open) return { near, far: [{ x0: rx0, x1: rx1, low: false }], gutters };
  const [cx0, , cx1] = st.open.crossing, [mx0, , mx1] = st.open.road;
  return { near, far: [{ x0: rx0, x1: mx0, low: false }, { x0: mx0, x1: mx1, low: true }, { x0: mx1, x1: cx0, low: false }, { x0: cx0, x1: cx1, low: true }, { x0: cx1, x1: rx1, low: false }], gutters };
}
function kerbs(b, data) {
  const [, rz0, , rz1] = data.street.road, K = kerbLayout(data);
  for (const [list, z0, z1] of [[K.near, rz1 - KERB_W, rz1], [K.far, rz0, rz0 + KERB_W]]) {
    for (const s of list) {
      const top = s.low ? LAYBACK : KERB_TOP;
      b.stuff.add(box(s.x0, -0.02, z0, s.x1, top, z1), KERB);
      if (s.low) continue;
      for (let x = s.x0 + KERB_JOINT; x < s.x1 - 0.3; x += KERB_JOINT) b.ground.add(flat([x - 0.008, z0, x + 0.008, z1], top + 0.004), JOINT);
    }
  }
  for (const g of K.gutters) b.ground.add(flat(g, Y.marking), GUTTER_COL);
}
function beyond(b, data, fader) {
  const home = data.homeBounds || data.bounds, [bx0, bx1] = home.x, [bz0, bz1] = home.z, st = data.street, [west] = st.neighbours, H = BEYOND.hedge;
  hedge(b, [bx0, west[1] + H[1], bx0 + H[0], bz1 + H[2]]);
  hedge(b, [bx1 - H[0], west[1] + H[1], bx1, bz1 + H[2]]);
  const trees = [];
  BEYOND.lotTrees.z.forEach((z, k) => trees.push([bx0 - BEYOND.lotTrees.out, z + 0.4 * (k % 2)], [bx1 + BEYOND.lotTrees.out, z - 0.4 * (k % 2)]));
  trees.forEach(([x, z], i) => tree(b, { x, z, trunk: 0.18, h: 4.6 + (i % 3) * 0.7, canopy: 2 + 0.3 * ((i >> 1) % 2), kind: i % 5 === 2 ? 'shade' : 'gum' }, fader));
  let i = 0;
  for (let z = bz0 + BEYOND.gums.from; z < st.path[1] - 2; z += BEYOND.gums.every, i++)
    for (const x of [st.open ? st.open.road[0] - 1.75 * BEYOND.gums.out : bx0 - BEYOND.gums.out, bx1 + BEYOND.gums.out]) tree(b, { x, z, trunk: 0.14, h: 4.4 + (i % 3) * 0.5, canopy: 1.9 + 0.3 * (i % 2), kind: 'shade' }, fader);
}

function parkedCar(b, x, z, rot, colour) {
  const L = 4.2, W = 1.8, h = L / 2, w = W / 2, back = rot === 90 ? -1 : 1, from = b.stuff.parts.length;
  b.stuff.add(box(x - h, 0.25, z - w, x + h, 0.85, z + w), colour);
  b.stuff.add(box(x - h * 0.5 + back * 0.25, 0.85, z - w + 0.12, x + h * 0.5 + back * 0.25, 1.4, z + w - 0.12), '#3c4650');
  for (const sx of [-0.66, 0.66]) for (const sz of [-1, 1]) {
    const cx = x + sx * h, cz = z + sz * (w - 0.1);
    b.stuff.add(box(cx - 0.3, 0, cz - 0.12, cx + 0.3, 0.6, cz + 0.12), '#1b1b1b');
  }
  b.stuff.tag('thin', from);
}

function ourSide(b, data, lay) {
  const st = data.street, gate = data.doors.find(d => d.id === 'gate'), drive = data.rooms.driveway;
  const concrete = data.floors.find(f => f.place === 'driveway');
  if (!st.footpath) return;
  const [fx0, fz0, fx1, fz1] = st.footpath, SQ = fz1 - fz0;
  for (let x = fx0 + SQ; x < fx1; x += SQ) b.ground.add(flat([x - 0.012, fz0, x + 0.012, fz1], Y.joint), JOINT);
  b.ground.add(flat([fx0, fz0, fx1, fz0 + 0.025], Y.joint), JOINT).add(flat([fx0, fz1 - 0.025, fx1, fz1], Y.joint), JOINT);
  if (st.strip) {
    const [sx0, sz0, sx1, sz1] = st.strip;
    b.ground.add(flat(st.strip, Y.strip), GRAVEL);
    for (let x = sx0 + 0.07, k = 0; x < sx1 - 0.05; x += 0.23, k++) {
      const z = sz0 + (sz1 - sz0) * (0.25 + 0.5 * ((k * 7) % 5) / 4);
      if (!gate || x + 0.03 < gate.a || x - 0.03 > gate.b) b.ground.add(flat([x - 0.03, z - 0.025, x + 0.03, z + 0.025], Y.joint), PEBBLE);
    }
    if (gate) b.ground.add(flat([gate.a, sz0, gate.b, gate.c], Y.joint), SLAB);
  }
  for (const r of lay.vergeBeds) b.ground.add(flat(r, Y.strip), MULCH);
  if (drive && concrete) b.ground.add(flat([Math.max(drive[0], fx0), fz0, Math.min(drive[2], fx1), fz1], Y.drive), concrete.colour);
}
