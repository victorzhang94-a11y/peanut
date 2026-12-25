import { inRect } from './geom.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';
import { neighbourLayout } from './neighbours.js?v=49f6089';

export const PATH_W = 1.6;
const EDGE_CLEAR = 1.5;
const CLEAR = [7, 12, 2];

const PIT = {
  wall: 0.35, pillar: 0.5, wallH: 0.45, pillarH: 0.8,
  ways: [['n', 9, 1.8], ['e', 6.5, 1.8], ['s', 4, 1.8]],
  pillars: { n: [3.6], s: [8.4, 11.6], w: [3.3, 6.7], e: [3.2] },
  frame: [1.7, 3.6, 7.1, 6.4], towers: [[1.7, 3.5, 1.2, 2.7], [3.5, 5.3, 1.5, 3.0], [5.3, 7.1, 0.9, 0]],
  slides: [[2.6, 6.4, 2.6, 8.3, 1.2, 'orange'], [4.4, 3.6, 4.4, 1.6, 1.5, 'yellow']],
  climb: [0.9, 4.2, 1.7, 5.8, 1.2], steps: [7.1, 4.4, 8.3, 5.6, 0.9],
  swing: { u: [8.6, 11.0, 13.1], v: 2.1, top: 2.3, seats: [[9.8, true], [11.6, false], [12.6, false]] },
  seesaw: [9.3, 5.0, 12.3, 5.4], rider: [7.9, 7.7], kid: [11.4, 7.9], parent: [15.4, 8.2],
  poles: [[-0.5, 10.5], [7, 10.6], [14.5, 10.5], [14.5, -0.5], [7, -0.6], [-0.5, -0.5]], poleH: 5,
  sails: [[[0, 4.4], [1, 3.0], [4, 3.5], 'red'], [[5, 4.0], [0, 3.1], [1, 4.2], 'navy'],
    [[1, 3.4], [2, 4.3], [3, 3.2], 'navy'], [[4, 4.2], [3, 3.6], [1, 4.6], 'red']],
  water: [14.9, 3.0],
};
const R = { post: 0.05, pole: 0.06, rider: 0.15, water: 0.14, hoop: 0.08, netball: 0.05 };
const PAD = [10, 9];
export const COURT = { hoop: 1.0, board: 1.2, boardW: 1.8, ring: 1.575, netball: [5, 0.6], key: [4.9, 5.8], ft: 1.8,
  three: 6.75, arc: 0.9, line: 0.06 };
const BENCH = [1.8, 0.55], BENCH_OFF = 1.6, PG_BENCH = 1;
const BINS = { gate: 2.6, side: 1.75, play: [1.7, 4.8] };
export const LOOP_W = 1.4;
export const PARK_SPOT = [10.325, 6];
const LOOPS = { play: { road: 4.6, west: 1.6 }, court: { road: 1.2, east: 1.4, far: 1.5 } };
const SHELTER = { at: [8.5, 3.9], posts: [2.1, 1.3], eave: 0.4, table: [1.8, 0.8], seat: [0.3, 0.25] };
const SEATS = [[0, 0.33, [0, 1]], [0, 0.66, [-1, 0]], [1, 0.12, [0, 1]], [1, 0.8, [0, -1]]];
const LIGHT = { every: 11, off: 1.3, first: 3, apart: 8.2 };
const TAP = { from: 8, off: 0.7, spawn: 3, stand: 0.6 };
const SPRINKLERS = { play: [5.5, 3], lawn: [3.5, 7.5] };

function seedOf(world) {
  const { neighbours, park, path, road, playground, court } = world.street;
  const s = JSON.stringify([{ neighbours, park, path, road, playground, court }, world.homeBounds || world.bounds]);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function mulberry32(a) {
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
const r2 = v => Math.round(v * 100) / 100;
const r3 = v => Math.round(v * 1000) / 1000;
const sq = (x, z, r) => [r3(x - r), r3(z - r), r3(x + r), r3(z + r)];
const off = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));

function smooth(pts, rounds) {
  for (let k = 0; k < rounds; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      out.push([0.75 * ax + 0.25 * bx, 0.75 * az + 0.25 * bz], [0.25 * ax + 0.75 * bx, 0.25 * az + 0.75 * bz]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  return pts;
}

export function distToPath(path, x, z) {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], dx = bx - ax, dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - u * dx, z - az - u * dz));
  }
  return best;
}

const LAZY = { turn: Math.PI / 16, feet: 1, edge: 1, clear: 0.3 };
const LAZIES = new WeakMap();
export function lazySpot(lay) {
  if (LAZIES.has(lay)) return LAZIES.get(lay);
  const park = lay.park, mx = (park[0] + park[2]) / 2, mz = (park[1] + park[3]) / 2, Z = TUNE.ownerDay.lazy;
  const mid = t => Math.hypot(t.x - mx, t.z - mz);
  let tree = null;
  for (const t of lay.trees) {
    if (t.kind !== 'gum' || !inRect(t.x, t.z, park)) continue;
    if (!tree || t.canopy > tree.canopy + 1e-9 || (Math.abs(t.canopy - tree.canopy) <= 1e-9 && mid(t) < mid(tree))) tree = t;
  }
  let spot = null;
  if (tree) {
    const a0 = Math.atan2(mx - tree.x, mz - tree.z);
    for (let k = 0; k <= 32 && !spot; k++) {
      const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * LAZY.turn, fx = Math.sin(a), fz = Math.cos(a);
      const x = tree.x + fx * Z.out, z = tree.z + fz * Z.out;
      let body = true;
      for (let s = 0; s <= LAZY.feet + 1e-9 && body; s += LAZY.feet / 4) body = lazyOpen(lay, x + fx * s, z + fz * s);
      const side = [1, -1].some(k2 => lazyOpen(lay, x - k2 * Math.cos(a) * Z.side, z + k2 * Math.sin(a) * Z.side));
      if (body && side) spot = { x, z, tree, heading: a };
    }
  }
  LAZIES.set(lay, spot);
  return spot;
}
function lazyOpen(lay, x, z) {
  const m = LAZY.clear;
  if (!inRect(x, z, grow(lay.park, -LAZY.edge))) return false;
  if (distToPath(lay.path, x, z) <= PATH_W / 2 + m || (lay.loops || []).some(l => distToPath(l, x, z) <= LOOP_W / 2 + m)) return false;
  const rects = [...lay.solids, ...lay.benches.map(b => b.rect), ...(lay.seats || []).map(s => s.rect), lay.court.rect, lay.pit.sand];
  if (lay.shelter) rects.push(lay.shelter.roof);
  if (rects.some(r => off(r, x, z) <= m)) return false;
  if (lay.trees.some(t => Math.hypot(t.x - x, t.z - z) <= t.trunk + m)) return false;
  return !(lay.shrubs || []).some(s => Math.hypot(s.x - x, s.z - z) <= s.r + m);
}

function densify(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
}
function pointAlong(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az);
    if (d <= len || i === pts.length - 1) { const u = Math.min(1, d / (len || 1)); return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, dx: (bx - ax) / (len || 1), dz: (bz - az) / (len || 1) }; }
    d -= len;
  }
  return null;
}
const lengthOf = pts => pts.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);

function loopThrough(way, path) {
  const pts = smooth(densify(way, 1.5), 2), edge = PATH_W / 2 + 0.14;
  const cut = list => {
    let i = 0;
    while (i < list.length - 1 && distToPath(path, ...list[i]) < edge) i++;
    if (i === 0) return list;
    let [ax, az] = list[i - 1], [bx, bz] = list[i];
    for (let k = 0; k < 20; k++) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (distToPath(path, mx, mz) < edge) { ax = mx; az = mz; } else { bx = mx; bz = mz; }
    }
    return [[bx, bz], ...list.slice(i)];
  };
  return cut(cut(pts).reverse()).reverse().map(([x, z]) => [r2(x), r2(z)]);
}

function shelterAt(sx, sz) {
  const S = SHELTER, [hx, hz] = S.posts;
  const half = S.table.map(v => v / 2);
  return {
    rect: [r2(sx - hx), r2(sz - hz), r2(sx + hx), r2(sz + hz)],
    posts: [[sx - hx, sz - hz], [sx + hx, sz - hz], [sx + hx, sz + hz], [sx - hx, sz + hz]].map(([x, z]) => [r2(x), r2(z)]),
    table: [r2(sx - half[0]), r2(sz - half[1]), r2(sx + half[0]), r2(sz + half[1])],
    seats: [-1, 1].map(k => { const z0 = sz + k * (half[1] + S.seat[1]) - (k < 0 ? S.seat[0] : 0);
      return [r2(sx - half[0]), r2(z0), r2(sx + half[0]), r2(z0 + S.seat[0])]; }),
    roof: [r2(sx - hx - S.eave), r2(sz - hz - S.eave), r2(sx + hx + S.eave), r2(sz + hz + S.eave)],
  };
}
function lightsAlong(park, paths, blocked, clearOfTrunks, offPaths, apart = LIGHT.apart) {
  const lights = [];
  for (const p0 of paths) {
    const len = lengthOf(p0);
    for (let d = LIGHT.first, side = 1; d < len; d += LIGHT.every / 2, side = -side) {
      const p = pointAlong(p0, d), x = p.x - p.dz * side * LIGHT.off, z = p.z + p.dx * side * LIGHT.off;
      if (!inRect(x, z, grow(park, -1)) || !clearOfTrunks(x, z, 1.4) || blocked.some(r => inRect(x, z, grow(r, 0.4)))) continue;
      if (!offPaths(x, z, 0.45) || lights.some(([lx, lz]) => Math.hypot(lx - x, lz - z) < apart)) continue;
      if (z > park[3] - 2) continue;
      lights.push([r2(x), r2(z)]);
    }
  }
  return lights;
}
function tapBeside(park, path, { blocked, clearOfTrunks, offPaths, lights, shrubs, sprinklers, spot, from = TAP.from }) {
  let tap = null;
  for (let d = from, len = lengthOf(path); d < len && !tap; d += 0.5) {
    const p = pointAlong(path, d), out = PATH_W / 2 + TAP.off;
    for (const side of [1, -1]) {
      const x = p.x - p.dz * side * out, z = p.z + p.dx * side * out;
      if (!inRect(x, z, grow(park, -1)) || !clearOfTrunks(x, z, 1) || blocked.some(r => inRect(x, z, grow(r, 0.6)))) continue;
      if (!offPaths(x, z, 0.3) || lights.some(([lx, lz]) => Math.hypot(lx - x, lz - z) < 1.2)) continue;
      if (shrubs.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 0.5) || sprinklers.some(([qx, qz]) => Math.hypot(qx - x, qz - z) < 1.5)) continue;
      if (Math.hypot(x - spot[0], z - spot[1]) < TAP.spawn) continue;
      const k = TAP.stand / out;
      tap = { x: r2(x), z: r2(z), stand: [r2(x + (p.x - x) * k), r2(z + (p.z - z) * k)] };
      break;
    }
  }
  return tap;
}

function parkLook(world, { trees, beds, path, pit, court, solids, sprinklers, play }, rand) {
  const between = (lo, hi) => lo + (hi - lo) * rand();
  const park = world.street.park, sand = pit.sand, c = court.rect, hoopZ = court.hoop[1];
  const nearestOnPath = (x, z) => { let best = path[0]; for (const p of path) if (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(best[0] - x, best[1] - z)) best = p; return best; };
  const onPathAt = z => { let best = path[0]; for (const p of path) if (Math.abs(p[1] - z) < Math.abs(best[1] - z)) best = p; return [best[0], z]; };
  const L = LOOPS;
  const loops = [
    loopThrough([onPathAt(sand[3] + L.play.road), [sand[0] + 0.4, sand[3] + L.play.road], [play[0] - L.play.west, play[3] + 0.6],
      [play[0] - L.play.west, sand[1] - 1], nearestOnPath(sand[0] - 1, sand[1] - 5)], path),
    loopThrough([onPathAt(c[3] + L.court.road), [c[2] + L.court.east, c[3] + L.court.road], [c[2] + L.court.east, hoopZ - L.court.far],
      [c[0] - 1, hoopZ - L.court.far], nearestOnPath(c[0] - 5.6, c[1] + 3.5)], path),
  ];
  const paths = [path, ...loops];
  const offPaths = (x, z, m) => distToPath(path, x, z) > PATH_W / 2 + 0.12 + m && loops.every(l => distToPath(l, x, z) > LOOP_W / 2 + m);
  const clearOfTrunks = (x, z, m) => trees.every(t => Math.hypot(t.x - x, t.z - z) > t.trunk + m);

  const shelter = shelterAt(r2(c[0] + SHELTER.at[0]), r2(c[3] + SHELTER.at[1]));

  const seats = [];
  for (const [li, frac, dir] of SEATS) {
    const loop = loops[li], p = pointAlong(loop, lengthOf(loop) * frac), along = Math.abs(dir[1]) > 0;
    const cx = p.x + dir[0] * 1.25, cz = p.z + dir[1] * 1.25, [w, d] = along ? [BENCH[0], BENCH[1]] : [BENCH[1], BENCH[0]];
    seats.push({ rect: [r2(cx - w / 2), r2(cz - d / 2), r2(cx + w / 2), r2(cz + d / 2)], face: [-dir[0], -dir[1]] });
  }

  const gate = world.doors.find(d => d.id === 'gate'), spot = [(gate.a + gate.b) / 2 - PARK_SPOT[0], park[3] - PARK_SPOT[1]];
  const blocked = [...solids, ...seats.map(s => s.rect), shelter.roof, grow(play, 0.5), grow(c, 0.5), sq(...spot, 1.6)];
  const lights = lightsAlong(park, paths, blocked, clearOfTrunks, offPaths);

  const shrubs = [];
  for (const b of beds) {
    if (b.kind !== 'mulch' || !inRect(b.x, b.z, park)) continue;
    const n = 3 + (rand() < 0.5 ? 1 : 0), a0 = rand() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const a = a0 + k * Math.PI * 2 / n + between(-0.3, 0.3), r = r2(between(0.3, 0.48)), h = r2(between(0.35, 0.6));
      const x = r2(b.x + Math.cos(a) * (b.r - 0.15)), z = r2(b.z + Math.sin(a) * (b.r - 0.15));
      if (!inRect(x, z, grow(park, -0.3)) || !offPaths(x, z, r + 0.05) || blocked.some(q => inRect(x, z, grow(q, r)))) continue;
      if (sprinklers.some(([px, pz]) => Math.hypot(px - x, pz - z) < 1)) continue;
      shrubs.push({ x, z, r, h });
    }
  }

  const darks = [];
  for (let i = 0; i < 7; i++) darks.push({ x: r2(between(park[0] + 3, park[2] - 3)), z: r2(between(park[1] + 3, park[3] - 3)), r: r2(between(1.2, 2.4)) });

  const tap = tapBeside(park, path, { blocked, clearOfTrunks, offPaths, lights, shrubs, sprinklers, spot });

  return { loops, shelter, seats, lights, shrubs, darks, tap };
}

function playground(sand) {
  const [x0, z0, x1, z1] = sand, W = PIT.wall, P = PIT.pillar;
  const at = (u, v) => [r3(x0 + u), r3(z0 + v)], rect = (u0, v0, u1, v1) => [r3(x0 + u0), r3(z0 + v0), r3(x0 + u1), r3(z0 + v1)];
  const len = { n: x1 - x0, s: x1 - x0, w: z1 - z0, e: z1 - z0 };
  const along = (side, a, b, t) => ({ n: rect(a, z1 - z0 - t, b, z1 - z0), s: rect(a, 0, b, t), w: rect(0, a, t, b),
    e: rect(x1 - x0 - t, a, x1 - x0, b) }[side]);
  const walls = [], pillars = [], ways = [];
  for (const side of ['n', 's', 'w', 'e']) {
    const gaps = PIT.ways.filter(w => w[0] === side).map(([, m, wd]) => [m - wd / 2, m + wd / 2]).sort((a, b) => a[0] - b[0]);
    let start = 0;
    for (const [a, b] of gaps) {
      walls.push(along(side, start, a - P, W));
      pillars.push(along(side, a - P, a, P), along(side, b, b + P, P));
      ways.push({ side, from: r3((side === 'n' || side === 's' ? x0 : z0) + a), to: r3((side === 'n' || side === 's' ? x0 : z0) + b) });
      start = b + P;
    }
    walls.push(along(side, start, len[side], W));
    for (const m of PIT.pillars[side]) pillars.push(along(side, m - P / 2, m + P / 2, P));
    if (side === 'n' || side === 's') pillars.push(along(side, 0, P, P), along(side, len[side] - P, len[side], P));
  }
  const [fu0, fv0, fu1, fv1] = PIT.frame, posts = [];
  const towers = PIT.towers.map(([u0, u1, deck, roof]) => {
    for (const u of [u0, u1]) for (const v of [fv0, fv1]) if (!posts.some(p => p[0] === r3(x0 + u) && p[1] === r3(z0 + v))) posts.push(at(u, v));
    return { rect: rect(u0, fv0, u1, fv1), deck, roof };
  });
  const S = PIT.swing, legs = S.u.map(u => at(u, S.v));
  const swing = { rect: rect(S.u[0] - 0.3, S.v - 0.6, S.u[S.u.length - 1] + 0.3, S.v + 0.6), bar: [r3(x0 + S.u[0]), r3(z0 + S.v), r3(x0 + S.u[S.u.length - 1])],
    legs, seats: S.seats.map(([u, nest]) => ({ x: r3(x0 + u), z: r3(z0 + S.v), nest })), top: S.top };
  const pit = {
    sand, wall: W, wallH: PIT.wallH, pillarH: PIT.pillarH, walls, pillars, ways,
    frame: rect(fu0, fv0, fu1, fv1), posts, towers,
    slides: PIT.slides.map(([u0, v0, u1, v1, top, colour]) => ({ from: at(u0, v0), to: at(u1, v1), top, colour })),
    climb: { rect: rect(...PIT.climb.slice(0, 4)), top: PIT.climb[4] }, steps: { rect: rect(...PIT.steps.slice(0, 4)), top: PIT.steps[4] },
    swing, seesaw: rect(...PIT.seesaw), rider: at(...PIT.rider), kid: at(...PIT.kid), parent: at(...PIT.parent),
  };
  const poles = PIT.poles.map(([u, v]) => at(u, v));
  const sails = PIT.sails.map(([a, b, c, colour]) => {
    const corners = [a, b, c].map(([i, y]) => [poles[i][0], y, poles[i][1]]);
    const xs = corners.map(p => p[0]), zs = corners.map(p => p[2]);
    return { corners, rect: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], colour };
  });
  return { pit, poles, sails, water: at(...PIT.water) };
}

function halfCourt(rect) {
  const [x0, z0, x1] = rect, mid = (x0 + x1) / 2, C = COURT;
  return { rect, hoop: [r2(mid), r2(z0 - C.hoop)], board: [r2(mid - C.boardW / 2), r2(z0 + C.board), r2(mid + C.boardW / 2)],
    ring: [r2(mid), r2(z0 + C.ring)], netball: [r2(mid + C.netball[0]), r2(z0 - C.netball[1])], lines: C };
}

function solidsOf({ pit, poles, water, court, benches, bins }) {
  return [...pit.walls, ...pit.pillars, ...pit.posts.map(([x, z]) => sq(x, z, R.post)), ...pit.swing.legs.map(([x, z]) => sq(x, z, R.post)),
    pit.seesaw, sq(...pit.rider, R.rider), ...poles.map(([x, z]) => sq(x, z, R.pole)), sq(...water, R.water),
    sq(...court.hoop, R.hoop), sq(...court.netball, R.netball), ...benches.map(b => b.rect), ...bins.map(b => b.rect)];
}
function vergeOf(world) {
  const verge = world.rooms.verge, drive = world.rooms.driveway, kerb = world.street.road[3];
  const foot = world.street.footpath ? world.street.footpath[1] : verge[3], grass = (kerb + foot) / 2;
  const young = [];
  young.push({ x: r2(verge[0] + 3), z: r2(grass), trunk: 0.07, h: 1.6, canopy: 0.9, kind: 'young' });
  const BED = 4, GAP = 1.2, MOUTH_CLEAR = 0.5, mouths = neighbourLayout(world).mouths.map(m => [m[0] - MOUTH_CLEAR, m[1] + MOUTH_CLEAR]);
  const vergeBeds = [], blocked = (x0, x1) => mouths.find(m => x0 < m[1] && m[0] < x1);
  for (let c = verge[0] - GAP, n = 0, m; n < 2; n++) {
    while ((m = blocked(c - BED, c))) c = m[0];
    vergeBeds.push([r2(c - BED), r2(kerb + 0.15), r2(c), r2(foot - 0.15)]);
    c -= BED + GAP;
  }
  for (let c = drive[2] + GAP, m; vergeBeds.length < 3;) {
    while ((m = blocked(c, c + BED))) c = m[1];
    vergeBeds.push([r2(c), r2(kerb + 0.15), r2(c + BED), r2(foot - 0.15)]);
  }
  for (const r of vergeBeds) young.push({ x: r2((r[0] + r[2]) / 2), z: r2(grass), trunk: 0.06, h: 1.4, canopy: 0.8, kind: 'young' });
  return { vergeBeds, young };
}
const streetPosts = world => ({ streetPoles: neighbourLayout(world).poles.filter(([x]) => x < world.bounds.x[1] - EDGE_CLEAR).map(p => [...p]),
    streetFences: (world.street.edges || []).filter(e => e.kind === 'fence').map(e => {
      const [x0, z0, x1] = e.rect;
      return [x0 <= world.bounds.x[0] + 1e-6 ? x1 : x0, z0];
    }) });

const OPEN = {
  ring: [[0, -20.9], [9, -20.9], [10.8, -22.6], [10.3, -27.7], [9.8, -32.6], [7.2, -35.1], [0, -35.2]], top: 1.0, spur: [-39, 14.75, -39.3],
  benches: [[13.05, -38.2, 13.6, -36.4, 1, 0], [-3.5, -28.7, -2.95, -26.9, 1, 0]],
  seats: [[-7.3, -24.9, -6.75, -23.1, 1, 0], [6.7, -42.6, 7.25, -40.8, -1, 0], [-7.4, -36.5, -5.6, -35.95, 0, -1], [13.05, -42.4, 13.6, -40.6, 1, 0]],
  shelter: [-9.3, -27.3],
  gums: [[26.4, -45.1, 0.2, 5.2, 2.3], [19.5, -45.3, 0.22, 5.8, 2.5], [12.5, -45, 0.18, 5.4, 2.4], [-1.6, -45, 0.2, 5.9, 2.4], [-8.6, -45.1, 0.23, 5.5, 2.5], [-15.2, -45, 0.2, 5.7, 2.3],
    [26.6, -38, 0.2, 5.6, 2.5], [26.4, -33, 0.24, 6.2, 2.7], [26.7, -28, 0.18, 5.1, 2.4], [26.5, -23, 0.21, 5.8, 2.6],
    [21.5, -19.3, 0.2, 5.3, 2.4], [13.6, -19.2, 0.21, 5.9, 2.4], [-2.2, -19.2, 0.19, 5.5, 2.3], [-9.5, -19.3, 0.2, 5.7, 2.4]],
  shades: [],
  bins: { gate: [2.0, 0.8], play: [13.75, -28.1] }, sprinklers: [[-7.4, -32.5], [-10, -42.2]], kidBall: [13.7, -22.9],
  tapFrom: 36, shrubs: 28, lightApart: 6.5,
};
function openLayout(world) {
  const rand = mulberry32(seedOf(world)), between = (lo, hi) => lo + (hi - lo) * rand(), st = world.street, O = OPEN, W = st.open;
  const park = st.park, [px0, pz0, px1, pz1] = park, sand = st.playground, gate = world.doors.find(d => d.id === 'gate'), gx = r2((gate.a + gate.b) / 2);
  const { pit, poles, sails, water } = playground(sand), court = halfCourt(st.court), pad = [...st.court];
  const play = [Math.min(...poles.map(p => p[0])), Math.min(...poles.map(p => p[1])), Math.max(...poles.map(p => p[0])), Math.max(...poles.map(p => p[1]))];
  const seatOf = ([x0, z0, x1, z1, fx, fz]) => ({ rect: [x0, z0, x1, z1], face: [fx, fz] }), benches = O.benches.map(seatOf), seats = O.seats.map(seatOf);
  const round = pts => pts.map(([x, z]) => [r2(x), r2(z)]);

  const half = k => round(smooth(densify(O.ring.map(([x, z]) => [gx + k * x, z]), 2.5), 2)), left = half(1), right = half(-1), near = right[0], far = right[right.length - 1];
  const straight = (a, b) => densify([a, b], 1.5).slice(1);
  const path = round([[gx, pz1], ...straight([gx, pz1], near), ...right.slice(1), ...straight(far, [gx, pz0 + O.top])]);
  const loops = [[...left, ...right.slice(0, -1).reverse()], round([[gx, O.spur[0]], ...straight([gx, O.spur[0]], [O.spur[1], O.spur[2]])])];

  const h = TUNE.poo.binSize / 2, bins = [[gx + O.bins.gate[0], pz1 - O.bins.gate[1], 'gate'], [...O.bins.play, 'play']].map(([x, z, id]) => ({ id, x: r2(x), z: r2(z), rect: sq(r2(x), r2(z), h) }));
  const solids = solidsOf({ pit, poles, water, court, benches, bins });
  const shelter = shelterAt(...O.shelter);

  const mulch = W.mulch, trees = O.gums.map(([x, z, trunk, th, canopy], i) => ({ x, z, trunk, h: th, canopy, kind: i ? 'gum' : 'orange' }));
  const inside = (x, z) => Math.max(...mulch.filter(m => inRect(x, z, m)).map(m => Math.min(x - m[0], m[2] - x, z - m[1], m[3] - z)), 0);
  const beds = trees.map(t => ({ x: t.x, z: t.z, r: r2(Math.min(2.4, Math.max(1.2, inside(t.x, t.z)))), kind: 'mulch', band: true }));
  for (const m of mulch) {
    const w = m[2] - m[0], d = m[3] - m[1], r = r2(Math.min(w, d, 4.6) / 2), nx = Math.max(1, Math.round(w / (1.5 * r))), nz = Math.max(1, Math.round(d / (1.5 * r)));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) beds.push({ x: r2(m[0] + r + (w - 2 * r) * (nx > 1 ? i / (nx - 1) : 0.5)), z: r2(m[1] + r + (d - 2 * r) * (nz > 1 ? j / (nz - 1) : 0.5)), r, kind: 'mulch', band: true });
  }
  for (const [x, z, trunk, th, canopy] of O.shades) { trees.push({ x, z, trunk, h: th, canopy, kind: 'shade' }); beds.push({ x, z, r: r2(canopy * 0.6), kind: 'sand' }); }

  const paths = [path, ...loops], sprinklers = O.sprinklers, spot = W.spot;
  const offPaths = (x, z, m) => paths.every(l => distToPath(l, x, z) > PATH_W / 2 + 0.12 + m), clearOfTrunks = (x, z, m) => trees.every(t => Math.hypot(t.x - x, t.z - z) > t.trunk + m);
  const blocked = [...solids, ...seats.map(s => s.rect), shelter.roof, grow(play, 0.5), grow(pad, 0.3), sq(...spot, 1.6)];
  const lights = lightsAlong(park, paths, blocked, clearOfTrunks, (x, z, m) => offPaths(x, z, m - 0.12), O.lightApart);

  const shrubs = [], area = mulch.map(m => (m[2] - m[0]) * (m[3] - m[1])), all = area.reduce((a, b) => a + b, 0);
  for (let tries = 0; shrubs.length < O.shrubs && tries < 2000; tries++) {
    let k = rand() * all, i = 0;
    while (k > area[i] && i < area.length - 1) k -= area[i++];
    const m = mulch[i], r = r2(between(0.3, 0.48)), sh = r2(between(0.35, 0.6)), x = r2(between(m[0] + 0.55, m[2] - 0.55)), z = r2(between(m[1] + (m[1] === pz0 ? 1 : 0.55), m[3] - 0.55));
    if (!offPaths(x, z, r + 0.25) || !clearOfTrunks(x, z, r + 0.35) || blocked.some(q => inRect(x, z, grow(q, r + 0.15)))) continue;
    if (shrubs.some(q => Math.hypot(q.x - x, q.z - z) < 1.5) || z > pz1 - 1.8) continue;
    shrubs.push({ x, z, r, h: sh });
  }
  const tap = tapBeside(park, path, { blocked, clearOfTrunks, offPaths, lights, shrubs, sprinklers, spot, from: O.tapFrom });

  const lush = [], patches = [], darks = [];
  for (let tries = 0; lush.length < 8 && tries < 4000; tries++) {
    const x = between(px0 + 3.6, px1 - 3), z = between(pz0 + 3, pz1 - 3), r = between(0.9, 1.3);
    if (!offPaths(x, z, r + 0.1) || !clearOfTrunks(x, z, r + 1) || [...blocked, ...mulch].some(q => off(q, x, z) < r + 0.3)) continue;
    if (lush.some(l => Math.hypot(l.x - x, l.z - z) < 3.4) || sprinklers.some(([a, b]) => Math.hypot(a - x, b - z) < r + 0.5) || (tap && Math.hypot(tap.x - x, tap.z - z) < r + 1)) continue;
    lush.push({ x: r2(x), z: r2(z), r: r2(r) });
  }
  for (let i = 0; i < 16; i++) patches.push({ x: r2(between(px0 + 1, px1 - 3)), z: r2(between(pz0 + 3, pz1 - 1)), r: r2(between(1.5, 3.5)), kind: rand() < 0.6 ? 'dry' : 'green' });
  for (let i = 0; i < 7; i++) darks.push({ x: r2(between(px0 + 1, px1 - 3)), z: r2(between(pz0 + 3, pz1 - 1)), r: r2(between(1.2, 2.4)) });

  const bollards = stumpsAlong(world, { path, loops, trees, shrubs, solids: [...solids, ...seats.map(s => s.rect), shelter.roof, ...lights.map(([x, z]) => sq(x, z, 0.07))] });
  const { vergeBeds, young } = vergeOf(world), [hx0, hx1] = world.bounds.houseX;
  trees.push(...young);
  return { open: true, trees, beds, lush, patches, bollards, bollardR: TUNE.parkEdges.stump.r, path, water, clear: [hx0, pz1 - 6, hx1 - CLEAR[2], pz1], pit, poles, poleH: PIT.poleH, sails, court, pad,
    benches, solids, vergeBeds, bins, sprinklers, park: [px0, pz0, px1, pz1], mulch, edges: st.edges.map(e => e.rect), kidBall: O.kidBall, dew: W.lawn, crossing: W.crossing,
    loops, jog: loops[0], shelter, seats, lights, shrubs, darks, tap, ...streetPosts(world) };
}
function stumpsAlong(world, { path, loops, trees, shrubs, solids }) {
  const E = TUNE.parkEdges, S = E.stump, [x0, z0, x1, z1] = world.street.park, sz = r2(z1 - E.front), sx = r2(x0 + E.right), out = [];
  const entry = path.filter(([, z]) => z > sz - 1);
  const free = (x, z) => trees.every(t => Math.hypot(t.x - x, t.z - z) >= t.trunk + S.r + S.room) && shrubs.every(h => Math.hypot(h.x - x, h.z - z) >= h.r + S.r) &&
    distToPath(entry, x, z) >= PATH_W / 2 + S.r + S.path && loops.every(l => distToPath(l, x, z) >= PATH_W / 2 + S.r + 0.1) &&
    solids.every(r => off(r, x, z) >= S.r + S.room) && out.every(([a, b]) => Math.hypot(a - x, b - z) >= S.every * 0.6);
  const put = (x, z, ax, az) => {
    for (const k of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75]) if (free(r2(x + ax * k), r2(z + az * k))) return out.push([r2(x + ax * k), r2(z + az * k)]);
  };
  const way = path.reduce((b, p) => (Math.abs(p[1] - sz) < Math.abs(b[1] - sz) ? p : b))[0], side = PATH_W / 2 + S.r + S.path + 0.02;
  put(sx, sz, 1, 0); put(way - side, sz, 1, 0); put(way + side, sz, 1, 0);
  const n = Math.round((way - side - sx) / S.every);
  for (let i = 1; i < n; i++) put(way - side + (sx - way + side) * i / n, sz, 1, 0);
  for (let x = way + side + S.every; x < x1 - E.fence.deep - S.room; x += S.every) put(x, sz, 1, 0);
  for (let z = sz - S.every; z > z0 + 0.6 + S.room; z -= S.every) put(sx, z, 0, 1);
  return out;
}
export function sceneryLayout(world) {
  if (world.street.open) return openLayout(world);
  const rand = mulberry32(seedOf(world));
  const between = (lo, hi) => lo + (hi - lo) * rand();
  const [px0, pz0, px1, pz1] = world.street.park, sand = world.street.playground;
  const gate = world.doors.find(d => d.id === 'gate');
  const gx = r2((gate.a + gate.b) / 2);
  const [hx0, hx1] = world.bounds.houseX, clear = [hx0 - CLEAR[0], pz1 - CLEAR[1], hx1 - CLEAR[2], pz1];

  const { pit, poles, sails, water } = playground(sand);
  const court = halfCourt(world.street.court), c = court.rect;
  const mid = (c[0] + c[2]) / 2, pad = [r2(mid - PAD[0] / 2), c[1], r2(mid + PAD[0] / 2), r2(c[1] + PAD[1])];
  const play = [Math.min(...poles.map(p => p[0])), Math.min(...poles.map(p => p[1])), Math.max(...poles.map(p => p[0])), Math.max(...poles.map(p => p[1]))];
  const benches = [
    { rect: [r2(c[0] - BENCH_OFF - BENCH[1]), r2((c[1] + c[3] - BENCH[0]) / 2), r2(c[0] - BENCH_OFF), r2((c[1] + c[3] + BENCH[0]) / 2)], face: [1, 0] },
    { rect: [r2(sand[0] + PG_BENCH), r2(sand[3] + BENCH_OFF), r2(sand[0] + PG_BENCH + BENCH[0]), r2(sand[3] + BENCH_OFF + BENCH[1])], face: [0, -1] },
  ];
  const path = smooth([[gx, pz1], [gx - 1.5, pz1 - 6], [play[2] + 3.5, sand[3] - 2], [play[2] + 3.2, play[1] - 1.6],
    [play[2] - 3, play[1] - 2.8], [play[0] - 0.5, play[1] - 4], [px0 + 3, pz0 + 3]], 2).map(([x, z]) => [r2(x), r2(z)]);

  const along = z => { let best = path[0]; for (const p of path) if (Math.abs(p[1] - z) < Math.abs(best[1] - z)) best = p; return best; };
  const gateAt = along(pz1 - BINS.gate), half = TUNE.poo.binSize / 2;
  const bins = [[gateAt[0] + BINS.side, pz1 - BINS.gate, 'gate'], [play[2] + BINS.play[0], sand[1] + BINS.play[1], 'play']]
    .map(([x, z, id]) => ({ id, x: r2(x), z: r2(z), rect: sq(r2(x), r2(z), half) }));

  const solids = solidsOf({ pit, poles, water, court, benches, bins });

  const keep = [grow(play, 1.5), grow([c[0], court.hoop[1], c[2], c[3]], 0.5), ...benches.map(b => grow(b.rect, 1))];
  const trees = [], beds = [];
  const groups = [
    { n: 9, kind: 'gum', box: [px0 + 1, pz0 + 1, px0 + 5, pz1 - 2] },
    { n: 10, kind: 'gum', box: [px0 + 5, pz0 + 1, px1 - 1, pz0 + 5] },
    { n: 6, kind: 'gum', box: [px1 - 4.5, pz0 + 5, px1 - 1, pz1 - 2] },
    { n: 3, kind: 'gum', box: [px0 + 5, pz1 - 5, clear[0] - 1, pz1 - 1.5] },
    { n: 3, kind: 'gum', box: [clear[2] + 1, pz1 - 5, px1 - 5, pz1 - 1.5] },
    { n: 2, kind: 'shade', box: [px0 + 7, pz0 + 7, px1 - 6, pz1 - 6] },
  ];
  for (const g of groups) {
    for (let placed = 0, tries = 0; placed < g.n && tries < g.n * 40; tries++) {
      const x = between(g.box[0], g.box[2]), z = between(g.box[1], g.box[3]), gum = g.kind === 'gum';
      const t = { x: r2(x), z: r2(z), trunk: r2(gum ? between(0.16, 0.26) : between(0.22, 0.3)),
        h: r2(gum ? between(4.5, 6.5) : between(2.2, 2.8)), canopy: r2(gum ? between(2, 3) : between(2.4, 3.2)), kind: g.kind };
      const bed = r2(t.canopy * (gum ? 0.9 : 0.8));
      if (keep.some(r => off(r, x, z) < bed) || inRect(x, z, clear) || distToPath(path, x, z) < Math.max(1.8, bed - 0.3)) continue;
      if (Math.hypot(x - water[0], z - water[1]) < 2.5) continue;
      if (trees.some(k => Math.hypot(k.x - x, k.z - z) < 2.8)) continue;
      trees.push(t);
      beds.push({ x: t.x, z: t.z, r: bed, kind: gum ? 'mulch' : 'sand' });
      placed++;
    }
  }
  let corner = null;
  for (const t of trees) if (!corner || Math.hypot(t.x - px0, t.z - pz0) < Math.hypot(corner.x - px0, corner.z - pz0)) corner = t;
  if (corner) corner.kind = 'orange';

  const lush = [];
  for (let tries = 0; lush.length < 8 && tries < 3000; tries++) {
    const x = between(px0 + 3, px1 - 3), z = between(pz0 + 3, pz1 - 3), r = between(0.9, 1.4);
    if (inRect(x, z, grow(sand, 2.5)) || keep.some(k => off(k, x, z) < r + 0.5) || distToPath(path, x, z) < r + 1) continue;
    if (beds.some(b => Math.hypot(b.x - x, b.z - z) < b.r + r + 0.3)) continue;
    if (trees.some(t => Math.hypot(t.x - x, t.z - z) < r + 1.2)) continue;
    if (lush.some(l => Math.hypot(l.x - x, l.z - z) < 4.5) || Math.hypot(x - water[0], z - water[1]) < r + 1.5) continue;
    lush.push({ x: r2(x), z: r2(z), r: r2(r) });
  }

  const patches = [];
  for (let i = 0; i < 16; i++) {
    patches.push({ x: r2(between(px0 + 3, px1 - 3)), z: r2(between(pz0 + 3, pz1 - 3)), r: r2(between(1.5, 3.5)),
      kind: rand() < 0.6 ? 'dry' : 'green' });
  }

  const bollards = [];
  for (let x = px0 + 0.8; x < px1 - 0.4; x += 2) if (Math.abs(x - gx) > 1.4) bollards.push([r2(x), r2(pz1 - 0.35)]);

  const { vergeBeds, young } = vergeOf(world);
  trees.push(...young);

  const sprinklers = [[r2(sand[0] + SPRINKLERS.play[0]), r2(sand[3] + SPRINKLERS.play[1])],
    [r2(clear[2] - SPRINKLERS.lawn[0]), r2(pz1 - SPRINKLERS.lawn[1])]];

  const look = parkLook(world, { trees, beds, path, pit, court, solids, sprinklers, play }, mulberry32(seedOf(world) ^ 0x5bd1e995));
  return { trees, beds, lush, patches, bollards, path, water, clear, pit, poles, poleH: PIT.poleH, sails, court, pad, benches,
    solids, vergeBeds, bins, sprinklers, park: [px0, pz0, px1, pz1],
    loops: look.loops, shelter: look.shelter, seats: look.seats, lights: look.lights, shrubs: look.shrubs, darks: look.darks,
    tap: look.tap, jog: look.loops[1], ...streetPosts(world) };
}
