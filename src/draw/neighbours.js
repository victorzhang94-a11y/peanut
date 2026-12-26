import * as THREE from 'three';
import { box, rectBox, flat, blob, hipRoof } from './batch.js?v=f075809';
import { tree } from './park.js?v=f075809';
import { neighbourLayout } from '../neighbours.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';
import { palingBoards } from './timber.js?v=f075809';
import { xmasHouse } from './xmashouse.js?v=f075809';
import { xmasFull } from '../xmas.js?v=f075809';
import { PAINT, turquoise, pink, weedy } from './lovedhouses.js?v=f075809';
import { windowOn, doorOn, gutters, downpipe, tapOn, wallLight, bins, letterbox, potPlant, doormat, acUnit, hoseReel, porchHood } from './details.js?v=f075809';

const DEFAULT_Y = { lot: -0.04, lawn: -0.035, surface: -0.03, marking: -0.025, bed: -0.02, lush: -0.015 };
const TIMBER = '#8a6b4a', SHRUBS = ['#4c7a3a', '#5b8b40', '#41703a'];
const WALL_H = 2.7, SLAT = '#1f2124', WALL = '#e8e1d3';
const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
const HAIR = 0.003;
export const MOWN = ['#c9cf9f', '#b7c091'], STRIPE = 0.9, GRASS_REPEAT = 2.2;
const BARK = '#b5714a', CONCRETE = '#e6e4de', DRIER = '#c4bd8c';
const HOIST = { at: [7, 16], r: 1.3, h: 1.9 };
const STONES = { x: 3.1, z: [12.35, 12.95, 13.55], s: 0.5 };
const BACK_LOOKS = {
  backWest: { walls: '#c69d76', roof: '#4a4d52', door: '#2b2d30', back: [[1.6, 1.4], [6.6, 2.4], [9.8, 1.2]], doorAt: 4, side: [[2.4, 1.2], [5.6, 1.4]], chimneyAt: [2.2, 4.5] },
  backEast: { walls: '#e9e2d4', roof: '#b4573b', door: '#3f5d4b', back: [[3, 1.6], [9, 2.4]], doorAt: 6, side: [[3, 1.4], [6, 1.2]], chimneyAt: null },
};
const BACK_STEP = 0.1;
const BACK_YARD = { bed: [0.25, 0.7], path: 1.3, side: 0.9 };
const PALING = { h: 1.75, t: 0.05, post: 0.1, every: 2.4, rise: 0.08 }, PALING_COL = '#9c7b56';
const FRONT_DOORS = { east: { at: 3.5, colour: PAINT.east.door }, small: { at: 2.6, colour: PAINT.small.door }, white: { at: 3.0, colour: PAINT.white.door } };
const PORCH = { w: 1.7, d: 1.0, y: 2.45, light: 0.73, lightY: 1.4, floor: [0.8, 1.3], tile: '#c98863', grout: '#e3d6c4', tileSize: 0.32, path: 1.0 };
const PORCH_Y = -0.01, GROUT_W = 0.012;
const LETTERBOX = { small: [0.6, 0.35], slat: 0.7 };

function house(b, fader, rect, look, eaves = [0.5, 0.5, 0.5, 0.5], chimney = null) {
  const [x0, z0, x1, z1] = rect, f = fader([grow(rect, 0.6)], { indoors: false });
  const er = [x0 - eaves[0], z0 - eaves[1], x1 + eaves[2], z1 + eaves[3]], rise = 1.5;
  b.fading.add(rectBox(rect, 0, WALL_H), look.walls, f).add(hipRoof(er[0], er[1], er[2], er[3], WALL_H, rise), look.roof, f);
  const w = er[2] - er[0], d = er[3] - er[1], half = Math.min(w, d) / 2, y = WALL_H + rise;
  const cap = w >= d ? [er[0] + half - 0.05, er[1] + d / 2 - 0.09, er[2] - half + 0.05, er[1] + d / 2 + 0.09]
    : [er[0] + w / 2 - 0.09, er[1] + half - 0.05, er[0] + w / 2 + 0.09, er[3] - half + 0.05];
  b.fading.add(box(cap[0], y - 0.03, cap[1], cap[2], y + 0.1, cap[3]), look.roof, f);
  gutters(b.fading, er, WALL_H, f, { sides: eaves.map(e => e > 0), pipes: [...(eaves[0] > 0 ? ['nw'] : []), ...(eaves[2] > 0 ? ['ne'] : [])] });
  if (chimney) b.fading.add(box(chimney[0], WALL_H, chimney[1], chimney[0] + 0.55, y + 0.55, chimney[1] + 0.55), look.chimney || '#a8553d', f);
  return f;
}
const front = rect => ({ x0: rect[0], z0: rect[1], x1: rect[2], z1: rect[1], out: [0, -1] });
const westFace = rect => ({ x0: rect[0], z0: rect[1], x1: rect[0], z1: rect[3], out: [-1, 0] });

function frontBeds(lay) {
  const beds = [...lay.beds.east, ...lay.beds.west], gaps = [...lay.bedGaps.east, ...lay.bedGaps.west];
  return beds.map(([x0, z0, x1, z1], i) => [x0, x1, z0, z1, gaps[i]]);
}
function bedRuns(x0, x1, gaps) {
  let from = x0;
  const runs = [];
  for (const [g0, g1] of [...gaps, [x1, x1]]) { if (g0 - from > 0.3) runs.push([from, g0]); from = Math.max(from, g1); }
  return runs;
}
const backBed = (data, lay) => [lay.behind.house[0] - 2, 17.55, lay.behind.house[2] + 2, 18.15];
const cornerBed = (data, lay) => {
  const w = data.street.neighbours[0][2], ry = data.rooms.rear_yard, pp = data.rooms.pool_pad, sp = data.rooms.side_path;
  return [[w, ry[3], pp[2], backBed(data, lay)[1]], [w, sp[3], ry[0], ry[3]]];
};
const CORNER = { s: [0.2, 0.05], every: 0.95, in: 0.5 };
function cornerShrubs(b, data, lay) {
  const [back, side] = cornerBed(data, lay), mid = r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], C = CORNER;
  const at = [];
  for (let x = back[0] + C.in + C.every / 2; x < back[2] - C.in; x += C.every) at.push([x, mid(back)[1]]);
  for (let z = side[1] + C.in; z < side[3] - C.in / 2; z += C.every) at.push([mid(side)[0], z]);
  at.forEach(([x, z], k) => { const s = C.s[0] + C.s[1] * ((k * 5) % 3); b.stuff.add(blob(x, s * 0.7, z, s, s * 0.8, s, 1), SHRUBS[k % 3]); });
}
function frontBed(b, x0, x1, z0, z1, gaps = []) {
  bedRuns(x0, x1, gaps).forEach(([a, c], i) => {
    for (let x = a + 0.45, k = i; x < c - 0.3; x += 0.95, k++) {
      const s = 0.26 + 0.1 * ((k * 5) % 3);
      b.stuff.add(blob(x, s * 0.7, (z0 + z1) / 2, s, s * 0.8, s, 1), SHRUBS[k % 3]);
    }
  });
}

export function drawNeighbours(b, data, lay, fader, Y = DEFAULT_Y, opts = {}) {
  b.timber = [];
  const kerb = data.street.road[3], pots = opts.daily ? null : lay.pots;
  east(b, lay.east, fader, Y, kerb, pots, xmasFull(opts.date));
  west(b, lay.west, fader, Y, kerb, pots);
  behind(b, lay.behind, fader);
  lay.back.trees.forEach(t => tree(b, { ...t, trunk: 0.1, kind: 'shade' }, fader));
  for (const [x0, x1, z0, z1, gaps] of frontBeds(lay)) if (z0 < 0 || x0 > 0) frontBed(b, x0, x1, z0, z1, gaps);
  const bb = backBed(data, lay);
  frontBed(b, bb[0], bb[2], bb[1], bb[3]);
  cornerShrubs(b, data, lay); weedy(b, lay);
  for (const l of lay.backLots) backLot(b, l, fader);
  b.timberParts = palingBoards(b.stuff, b.timber);
  for (const d of frontDoors(lay)) porchTiles(b, d);
}

export const lawnFront = (data, lot) => (data.street.footpath ? Math.min(lot[1], data.street.footpath[3]) : lot[1]);

export function neighbourGround(data, lay = data.street && neighbourLayout(data), Y = DEFAULT_Y) {
  if (!data.street) return [];
  const out = [], kerb = data.street.road[3], [west, east] = data.street.neighbours;
  const lay1 = (kind, rect, y, tint, scale, tag) => out.push({ kind, rect, y, tint, ...(scale ? { scale } : {}), ...(tag ? { tag } : {}) });
  for (const lot of [west, east]) {
    for (let x = lot[0], i = 0; x < lot[2] - 1e-6; x += STRIPE, i++)
      lay1('turf', [x, lawnFront(data, lot), Math.min(x + STRIPE, lot[2]), lot[3]], Y.lot, MOWN[i % 2], GRASS_REPEAT);
  }
  const B = lay.behind.house;
  lay1('turf', [west[0], east[3], east[2], B[3] + 1.5], Y.lot, DRIER, GRASS_REPEAT, 'filler');
  const hx = lay.east.house[0] + HOIST.at[0], sh = lay.west.shed.rect;
  for (const r of [[hx - 0.9, HOIST.at[1] - 0.9, hx + 0.9, HOIST.at[1] + 0.9], [sh[0] - 0.2, sh[1] - 0.9, sh[2] + 0.2, sh[1]],
    [lay.east.house[0] + 5.5, lay.east.house[3] + 0.2, lay.east.house[0] + 6.7, lay.east.house[3] + 1.6]]) lay1('dry', r, Y.lawn, null);
  lay1('gravel', lay.east.bed, Y.bed, BARK);
  for (const [x0, x1, z0, z1, gaps] of frontBeds(lay)) for (const [a, c] of bedRuns(x0, x1, gaps)) lay1('gravel', [a, z0, c, z1], Y.bed, BARK);
  lay1('gravel', backBed(data, lay), Y.bed, BARK);
  for (const r of cornerBed(data, lay)) lay1('gravel', r, Y.bed, BARK);
  const E = lay.east, W = lay.west, c = W.carport.rect, h = E.house;
  for (const d of [[E.drive[0], kerb, E.drive[2], E.drive[3]], [c[0], kerb, c[2], c[3]], [W.white.drive[0], kerb, W.white.drive[2], W.white.drive[3]]])
    lay1('aggregate', d, Y.surface, CONCRETE);
  lay1('aggregate', [h[0] + 1, h[3], h[0] + 5.5, h[3] + 1.8], Y.surface, CONCRETE);
  lay1('aggregate', [B[0], B[1] - 0.9, B[2], B[1]], Y.surface, CONCRETE);
  lay1('aggregate', [B[0] + 4, B[1] - 2.6, B[0] + 6.6, B[1] - 0.9], Y.surface, CONCRETE);
  for (const z of STONES.z) lay1('aggregate', [W.lot[2] - STONES.x - STONES.s / 2, z, W.lot[2] - STONES.x + STONES.s / 2, z + STONES.s], Y.surface, CONCRETE);
  for (const d of frontDoors(lay)) {
    const P = PORCH;
    if (d.house !== 'white' && data.street.footpath) lay1('aggregate', [d.x - P.path / 2, data.street.footpath[3], d.x + P.path / 2, d.z - P.floor[1]], Y.surface, CONCRETE);
  }
  for (const l of lay.backLots) {
    for (let x = l.rect[0], i = 0; x < l.rect[2] - 1e-6; x += STRIPE, i++)
      lay1('turf', [x, l.rect[1], Math.min(x + STRIPE, l.rect[2]), l.rect[3]], Y.lawn, MOWN[i % 2], GRASS_REPEAT);
    const y = backYard(l);
    lay1('gravel', y.bed, Y.bed, BARK);
    for (const p of y.paths) lay1('aggregate', p, Y.surface, CONCRETE);
  }
  return out;
}

function backYard(l) {
  const h = l.house, z0 = l.rect[1], toBehind = l.name === 'backWest';
  return { bed: [h[0], z0 + BACK_YARD.bed[0], h[2], z0 + BACK_YARD.bed[1]],
    paths: [[h[0], h[1] - BACK_YARD.path, h[2], h[1]], toBehind ? [h[2], h[1] - BACK_YARD.path, h[2] + BACK_YARD.side, h[3]] : [h[0] - BACK_YARD.side, h[1] - BACK_YARD.path, h[0], h[3]]] };
}

export function backLot(b, lot, fader) {
  const look = BACK_LOOKS[lot.name], h = lot.house, bf = b.fading;
  const chimney = look.chimneyAt && [h[0] + look.chimneyAt[0], h[1] + look.chimneyAt[1]];
  const f = house(b, fader, h, look, [0.5, 0.5, 0.5, 0.5], chimney), back = front(h);
  const side = lot.name === 'backWest' ? { x0: h[2], z0: h[1], x1: h[2], z1: h[3], out: [1, 0] } : westFace(h);
  for (const [at, w] of look.back) windowOn(bf, back, at, w, 0.9, 2.1, f);
  for (const [at, w] of look.side) windowOn(bf, side, at, w, 0.9, 2.1, f);
  doorOn(bf, back, look.doorAt, look.door, f, BACK_STEP);
  doormat(b.stuff, h[0] + look.doorAt, h[1] - 0.8);
  const bed = backYard(lot).bed;
  frontBed(b, bed[0], bed[2], bed[1], bed[3]);
  for (const r of lot.fence) palingFence(b, r);
  lot.trees.forEach(t => tree(b, { ...t, trunk: 0.12 }, fader));
}

function palingFence(b, r) {
  const along = r[2] - r[0] >= r[3] - r[1], len = along ? r[2] - r[0] : r[3] - r[1], s0 = along ? r[0] : r[1];
  const c = along ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2, half = (along ? r[3] - r[1] : r[2] - r[0]) / 2, P = PALING;
  const piece = (a0, a1, w, y1) => (along ? box(s0 + a0, 0, c - w, s0 + a1, y1, c + w) : box(c - w, 0, s0 + a0, c + w, y1, s0 + a1));
  b.stuff.add(piece(P.post / 2, len - P.post / 2, P.t / 2, P.h), PALING_COL);
  if (b.timber) b.timber.push({ along, s0: s0 + P.post / 2, s1: s0 + len - P.post / 2, c, half: P.t / 2 + HAIR, y0: 0, y1: P.h });
  const n = Math.max(1, Math.round(len / P.every));
  for (let k = 0; k <= n; k++) {
    const a = P.post / 2 + (len - P.post) * k / n;
    b.stuff.add(piece(a - P.post / 2, a + P.post / 2, half, P.h + P.rise), TIMBER);
  }
}

const GATE = { h: 1.5, rail: 0.08, rails: [0.3, 1.2], post: 0.12, latch: '#3a3a3a' };
function sideFence(b, S) {
  const t = PALING.t, x0 = S.x, x1 = S.x + PALING.post, [g0, g1] = S.gate, G = GATE;
  palingFence(b, [x0, S.z0, x1, g0]);
  palingFence(b, [x0, g1, x1, S.z1]);
  palingFence(b, [x0, S.z0, S.back, S.z0 + PALING.post]);
  const c = (x0 + x1) / 2;
  b.stuff.add(box(c - t / 2, 0.05, g0 + 0.04, c + t / 2, G.h, g1 - 0.04), PALING_COL);
  if (b.timber) b.timber.push({ along: false, s0: g0 + 0.04, s1: g1 - 0.04, c, half: t / 2 + HAIR, y0: 0.05, y1: G.h });
  for (const y of G.rails) b.stuff.add(box(c - t, y, g0 + 0.04, c - t / 2, y + G.rail, g1 - 0.04), TIMBER);
  for (const z of [g0, g1]) b.stuff.add(box(c - G.post / 2, 0, z - G.post / 2, c + G.post / 2, PALING.h + PALING.rise + 0.05, z + G.post / 2), TIMBER);
  b.stuff.add(box(c - t - 0.03, 0.85, g1 - 0.2, c - t, 0.95, g1 - 0.1), G.latch);
}

function hoist(b, x, z) {
  const { r, h } = HOIST, M = '#9aa0a6';
  b.stuff.add(box(x - 0.04, 0, z - 0.04, x + 0.04, h + 0.1, z + 0.04), M);
  b.stuff.add(box(x - r, h, z - 0.025, x + r, h + 0.05, z + 0.025), M).add(box(x - 0.025, h, z - r, x + 0.025, h + 0.05, z + r), M);
  for (const q of [0.45, 0.85, 1.25].map(f => f * r / 1.25)) {
    const t = 0.008, y = h + 0.03;
    b.stuff.add(box(x - q, y, z - q - t, x + q, y + t, z - q + t), '#e8e8e2').add(box(x - q, y, z + q - t, x + q, y + t, z + q + t), '#e8e8e2')
      .add(box(x - q - t, y, z - q, x - q + t, y + t, z + q), '#e8e8e2').add(box(x + q - t, y, z - q, x + q + t, y + t, z + q), '#e8e8e2');
  }
}

function porchTiles(b, d) {
  const P = PORCH, r = [d.x - P.floor[0], d.z - P.floor[1], d.x + P.floor[0], d.z], g = GROUT_W / 2, y = PORCH_Y + 0.004;
  b.ground.add(flat(r, PORCH_Y), P.tile);
  for (let x = r[0] + P.tileSize; x < r[2] - 0.05; x += P.tileSize) b.ground.add(flat([x - g, r[1], x + g, r[3]], y), P.grout);
  for (let z = r[3] - P.tileSize; z > r[1] + 0.05; z -= P.tileSize) b.ground.add(flat([r[0], z - g, r[2], z + g], y), P.grout);
}
function porch(bf, face, at, roof, f) {
  porchHood(bf, face, at, PORCH.w, PORCH.d, PORCH.y, roof, f);
  wallLight(bf, face, at + PORCH.light, PORCH.lightY, f);
}
export function frontDoors(lay) {
  const h = { east: lay.east.house, small: lay.west.small.house, white: lay.west.white.house };
  return ['east', 'small', 'white'].map(k => ({ house: k, x: h[k][0] + FRONT_DOORS[k].at, z: h[k][1], at: FRONT_DOORS[k].at, colour: FRONT_DOORS[k].colour }));
}
export function letterboxes(lay) {
  const W = lay.west;
  return [[...lay.east.letterbox], [W.small.house[0] + LETTERBOX.small[0], W.lot[1] + LETTERBOX.small[1]], [W.slats.gate[1] + LETTERBOX.slat, W.slats.z - 0.06 - HAIR - 0.1]];
}

function east(b, E, fader, Y, kerb, pots, xmas) {
  const wr = E.wall.rect, wf = fader([grow(wr, 0.1)], { indoors: false });
  b.fading.add(rectBox(wr, 0, E.wall.h), WALL, wf).add(box(wr[0] - 0.02, E.wall.h - 0.14, wr[1] - 0.02, wr[2] + 0.02, E.wall.h + HAIR, wr[3] + 0.02), '#d3cab8', wf);
  for (let z = E.drive[1] + 3; z < E.drive[3]; z += 3) b.ground.add(flat([E.drive[0], z - 0.015, E.drive[2], z + 0.015], Y.marking), '#aaa598');
  b.stuff.add(box(E.bed[2] - 0.05, 0, E.bed[1], E.bed[2], 0.1, E.bed[3]), TIMBER);
  b.stuff.add(box(E.bed[0], 0, E.bed[1], E.bed[2] - 0.05, 0.1, E.bed[1] + 0.05), TIMBER);
  const h = E.house, look = PAINT.east;
  const f = house(b, fader, h, look, [0.5, 0.5, 0.5, 0.5], [h[2] - 3, h[1] + 4.5]), fr = front(h), wf2 = westFace(h), bf = b.fading;
  windowOn(bf, fr, 1.5, 1.6, 0.9, 2.1, f); doorOn(bf, fr, FRONT_DOORS.east.at, FRONT_DOORS.east.colour, f); porch(bf, fr, FRONT_DOORS.east.at, look.roof, f); windowOn(bf, fr, 6.4, 2.4, 0.7, 2.1, f); windowOn(bf, fr, 9.6, 1.4, 0.9, 2.1, f);
  for (const at of [3, 6.5, 10]) windowOn(bf, wf2, at, at === 6.5 ? 1.6 : 1.2, 0.9, 2.1, f);
  acUnit(bf, wf2, 12.6, 0.1, f); hoseReel(bf, wf2, E.reel, f);
  b.xmas = xmasHouse(b, E, f, xmas, fader);
  sideFence(b, E.side);
  doormat(b.stuff, h[0] + 3.5, h[1] - 0.4); potPlant(b.stuff, h[0] + 4.4, h[1] - 0.35, 0.9);
  if (pots) potPlant(b.stuff, pots[0].x, pots[0].z, TUNE.daily.yardLook.pot[pots[0].id]);
  hoist(b, h[0] + HOIST.at[0], HOIST.at[1]);
  letterbox(b.stuff, ...E.letterbox);
  const binsFrom = b.stuff.count;
  bins(b.stuff, E.bins[0][0], E.bins[0][1], 90);
  b.eastBins = { start: binsFrom, n: b.stuff.count - binsFrom };
  E.trees.forEach((t, i) => tree(b, { ...t, trunk: 0.13, kind: i === 2 ? 'gum' : 'shade' }, fader));
}

function west(b, W, fader, Y, kerb, pots) {
  const c = W.carport.rect, cf = fader([grow(c, 0.3)], { indoors: false });
  b.fading.add(box(c[0], W.carport.h, c[1] - 0.2, c[2] + 0.2, W.carport.h + 0.12, c[3] + 0.1), '#585d63', cf)
    .add(box(c[0], W.carport.h - 0.1, c[1] - 0.2, c[2] + 0.2, W.carport.h, c[1] - 0.14), '#3a3e43', cf);
  for (const [x, z] of [[c[2] - 0.08, c[1] + 0.1], [c[2] - 0.08, c[3] - 0.1], [c[2] - 0.08, (c[1] + c[3]) / 2 + 0.01], [c[0] + 0.08, c[1] + 0.1], [c[0] + 0.08, c[3] - 0.1]])
    b.stuff.add(box(x - 0.05, 0, z - 0.05, x + 0.05, W.carport.h, z + 0.05), '#3d4146');
  const s = W.small.house, sf = house(b, fader, s, PAINT.small, [0, 0.5, 0.15, 0.5]), bf = b.fading, sfr = front(s);
  windowOn(bf, sfr, 1.1, 1.3, 0.9, 2.1, sf); doorOn(bf, sfr, FRONT_DOORS.small.at, FRONT_DOORS.small.colour, sf); porch(bf, sfr, FRONT_DOORS.small.at, PAINT.small.roof, sf); windowOn(bf, sfr, 4.2, 1.0, 0.9, 2.1, sf);
  doormat(b.stuff, s[0] + 2.6, s[1] - 0.4); potPlant(b.stuff, s[0] + 3.4, s[1] - 0.35, 1);
  if (pots) potPlant(b.stuff, pots[1].x, pots[1].z, TUNE.daily.yardLook.pot[pots[1].id]);
  const w = W.white.house, wf = house(b, fader, w, PAINT.white, [0.5, 0.5, 0, 0.5]), wfr = front(w), wwf = westFace(w);
  windowOn(bf, wfr, 1.2, 1.2, 0.9, 2.1, wf); doorOn(bf, wfr, FRONT_DOORS.white.at, FRONT_DOORS.white.colour, wf); porch(bf, wfr, FRONT_DOORS.white.at, PAINT.white.roof, wf);
  turquoise(b, s, c, sf, cf); pink(b, w, wf);
  for (const at of [4, 7.5]) windowOn(bf, wwf, at, 1.3, 0.9, 2.1, wf);
  acUnit(bf, wwf, 10.4, 0.1, wf);
  doormat(b.stuff, w[0] + 3.0, w[1] - 0.4); potPlant(b.stuff, w[0] + 3.9, w[1] - 0.35, 1.1);
  const sl = W.slats, [g0, g1] = sl.gate, from = b.stuff.count;
  let n = 0;
  for (let x = sl.x0; x < sl.x1 - 0.1; x += 0.14, n++) b.stuff.add(box(x, 0, sl.z - 0.06, x + 0.09, sl.h, sl.z + 0.02), SLAT);
  b.slatRun = { from, to: b.stuff.count, n };
  b.stuff.add(box(sl.x0, sl.h - 0.1, sl.z - 0.08, sl.x1, sl.h, sl.z + 0.04), SLAT);
  for (const y of [0.25, 0.8]) b.stuff.add(box(g0, y, sl.z - 0.08, g1, y + 0.07, sl.z + 0.04), SLAT);
  b.stuff.add(box(g0, 0, sl.z - 0.1, g0 + 0.12, sl.h + 0.05, sl.z + 0.06), SLAT).add(box(g1 - 0.06, 0, sl.z - 0.1, g1 + 0.06, sl.h + 0.05, sl.z + 0.06), SLAT);
  b.stuff.add(box(sl.x1 - 0.12, 0, sl.z - 0.1, sl.x1, sl.h + 0.05, sl.z + 0.06), SLAT);
  for (const [end, z0, z1] of sl.sides) {
    const x = end + (end === sl.x0 ? 0.06 : -0.06);
    for (let z = z0 + 0.1; z < z1 - 0.05; z += 0.14) b.stuff.add(box(x - 0.04, 0, z, x + 0.04, sl.h, z + 0.09), SLAT);
    b.stuff.add(box(x - 0.05, sl.h - 0.1, z0 + 0.06, x + 0.05, sl.h, z1), SLAT);
  }
  letterbox(b.stuff, s[0] + LETTERBOX.small[0], W.lot[1] + LETTERBOX.small[1]);
  const lx = g1 + LETTERBOX.slat, lz = sl.z - 0.06 - HAIR;
  b.stuff.add(box(lx - 0.17, 0.72, lz - 0.2, lx + 0.17, 1.0, lz), '#2a2c2f').add(box(lx - 0.1, 0.92, lz - 0.205, lx + 0.1, 0.94, lz - 0.2), '#c9c6bf');
  const sh = W.shed, shf = fader([grow(sh.rect, 0.3)], { indoors: false });
  b.fading.add(rectBox(sh.rect, 0, sh.h), '#8a9a8a', shf).add(box(sh.rect[0] - 0.15, sh.h, sh.rect[1] - 0.15, sh.rect[2] + 0.15, sh.h + 0.12, sh.rect[3] + 0.15), '#5a5e63', shf);
  W.trees.forEach((t, i) => tree(b, { ...t, trunk: 0.12, kind: i % 2 ? 'gum' : 'shade' }, fader));
}

function behind(b, B, fader) {
  const r = B.house, f = fader([r], { indoors: false }), top = 5.6, bf = b.fading;
  bf.add(rectBox(r, 0, top), '#ece8df', f).add(hipRoof(r[0] - 0.4, r[1] - 0.4, r[2] + 0.4, r[3] + 0.4, top, 2.2), '#c3c7c5', f);
  const half = (r[3] - r[1]) / 2 + 0.4, slope = Math.atan2(2.2, half), zc = r[1] + 1.9;
  for (const px of [3.5, 7.5]) {
    const g = new THREE.BoxGeometry(3.2, 0.05, 2.0).rotateX(-slope).translate(px, top + (zc - r[1] + 0.4) * 2.2 / half + 0.04, zc);
    bf.add(g, '#2c3440', f);
  }
  const fc = { x0: r[0], z0: r[1], x1: r[2], z1: r[1], out: [0, -1] };
  for (const [at, w] of [[2.2, 1.6], [8.4, 2.4], [12, 1.2]]) windowOn(bf, fc, at, w, 0.9, 2.1, f);
  doorOn(bf, fc, 5.2, '#4b5b52', f);
  for (const [at, w] of [[2.2, 1.4], [5.2, 1.0], [8.4, 1.8], [12, 1.2]]) windowOn(bf, fc, at, w, 3.5, 4.8, f);
  acUnit(bf, fc, 10.2, 0.1, f);
  gutters(bf, [r[0] - 0.4, r[1] - 0.4, r[2] + 0.4, r[3] + 0.4], top, f);
}

export function ourOutside(b, data, fader) {
  const made = new Map();
  const onWall = (x, z) => {
    let best = null, bd = Infinity;
    for (const r of data.walls) {
      if (x < r[0] - 0.12 || x > r[2] + 0.12 || z < r[1] - 0.12 || z > r[3] + 0.12) continue;
      const d = Math.max(r[0] - x, 0, x - r[2]) + Math.max(r[1] - z, 0, z - r[3]);
      if (d < bd) { bd = d; best = r; }
    }
    if (!best) return null;
    const k = best.join();
    if (!made.has(k)) made.set(k, fader([best]));
    return made.get(k);
  };
  const west = (x, z0, z1) => ({ x0: x, z0, x1: x, z1, out: [-1, 0] }), north = (z, x0, x1) => ({ x0, z0: z, x1, z1: z, out: [0, -1] });
  const south = (z, x0, x1) => ({ x0, z0: z, x1, z1: z, out: [0, 1] });
  const pipes = [[west(0.16, 2.1, 13.45), 0.9, 2.4], [west(0.16, 2.1, 13.45), 10.8, 2.4], [south(13.49, 0, 6.2), 3.45, 2.4],
    [south(14.34, 6.2, 9.9), 3.25, 2.4], [north(-0.04, 9.9, 15.8), 5.65, 2.4]];
  for (const [face, at, top] of pipes) {
    const x = face.x0 + (face.z0 === face.z1 ? at : 0), z = face.z0 + (face.x0 === face.x1 ? at : 0);
    downpipe(b.fading, face, at, top, onWall(x, z));
  }
  const side = west(0.16, 2.1, 13.45);
  tapOn(b.fading, side, 6.0, 0.75, onWall(0.16, 8.1));
  const door = data.doors.find(d => d.id === 'entry-front');
  if (door) {
    const face = north(door.c - 0.04, 0, 6.2);
    wallLight(b.fading, face, door.a - 0.08, 1.95, onWall(door.a - 0.08, door.c - 0.04));
  }
}


export function slatsOf(mesh, run) {
  return run ? { mesh, from: run.from, to: run.to, n: run.n, base: null, on: false } : null;
}
const QUIET = 1e-4;
export function rattleSlats(view, game, t) {
  const S = view.slats, f = game.fenceDog;
  if (!S || !f || !f.rattle) return;
  const R = TUNE.wrestle.rattle, r = f.rattle, env = r.t < Infinity ? Math.exp(-R.decay * r.t) : 0, live = env * R.amp > QUIET;
  if (!live && !S.on) return;
  const pos = S.mesh.geometry.attributes.position, a = pos.array, per = (S.to - S.from) / S.n;
  if (!S.base) {
    S.base = a.slice(S.from * 3, S.to * 3);
    S.cx = new Float32Array(S.n); S.h = 0;
    for (let k = 1; k < S.base.length; k += 3) S.h = Math.max(S.h, S.base[k]);
    for (let i = 0; i < S.n; i++) {
      let lo = Infinity, hi = -Infinity;
      for (let v = 0; v < per; v++) { const x = S.base[(i * per + v) * 3]; lo = Math.min(lo, x); hi = Math.max(hi, x); }
      S.cx[i] = (lo + hi) / 2;
    }
  }
  const b = S.base;
  for (let i = 0; i < S.n; i++) {
    const j0 = i * per * 3, cx = S.cx[i];
    const near = live ? Math.max(0, 1 - Math.abs(cx - r.x) / R.reach) : 0;
    const sh = near > 0 ? env * near * Math.sin(2 * Math.PI * R.hz * t + i * R.phase) : 0;
    const dz = R.amp * sh, tx = R.tilt * Math.cos(2 * Math.PI * R.hz * t + i * R.phase) * (near > 0 ? env * near : 0);
    for (let v = 0; v < per; v++) {
      const j = j0 + v * 3, k = (S.from + i * per + v) * 3, up = S.h > 0 ? b[j + 1] / S.h : 0;
      a[k] = b[j] + tx * up; a[k + 1] = b[j + 1]; a[k + 2] = b[j + 2] + dz;
    }
  }
  pos.addUpdateRange(S.from * 3, (S.to - S.from) * 3);
  pos.needsUpdate = true;
  S.on = live;
}
