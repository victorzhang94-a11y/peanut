import { TUNE } from './tune.js?v=e8f617c';

const T = () => TUNE.doorways;
const inRect = (x, z, r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];

export function placeAt(world, x, z) {
  for (const id in world.rooms) if (inRect(x, z, world.rooms[id])) return id;
  for (const f of world.floors || []) if (f.place && inRect(x, z, [f.x, f.z, f.x + f.w, f.z + f.d])) return f.place;
  return null;
}

const across = (world, d, t) => {
  const s = (d.a + d.b) / 2;
  return d.o === 'h' ? placeAt(world, s, d.c + t) : placeAt(world, d.c + t, s);
};

const cache = new WeakMap();
export function doorways(world) {
  if (cache.has(world)) return cache.get(world);
  const exits = world.exits || {}, out = [];
  for (const d of world.doors) {
    if (d.kind === 'crate') continue;
    const plus = across(world, d, T().probe), minus = across(world, d, -T().probe);
    const rooms = d.room ? [d.room, plus === d.room ? minus : plus] : [plus, minus];
    out.push({ id: d.id, a: d.a, b: d.b, c: d.c, o: d.o, kind: 'door', exit: exits[d.id] || null, rooms });
  }
  for (const o of world.openings || []) out.push({ id: o.id, a: o.a, b: o.b, c: o.c, o: o.o, kind: 'opening', exit: exits[o.id] || null, rooms: [...o.rooms] });
  cache.set(world, out);
  return out;
}

export function doorwayDepth(world, d) {
  let t0 = d.c - T().half, t1 = d.c + T().half;
  for (const r of [...world.walls, ...(world.fences || [])]) {
    const [s0, s1, u0, u1] = d.o === 'h' ? [r[0], r[2], r[1], r[3]] : [r[1], r[3], r[0], r[2]];
    if (u1 - u0 > T().thin || u0 > d.c + T().line || u1 < d.c - T().line) continue;
    if (Math.abs(s1 - d.a) > T().near && Math.abs(s0 - d.b) > T().near) continue;
    t0 = Math.min(t0, u0); t1 = Math.max(t1, u1);
  }
  return [t0, t1];
}

export const inward = (world, d) => (across(world, d, T().probe) === d.rooms[0] ? 1 : -1);

const footprint = t => {
  const a = (t.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const hw = (t.w * c + t.d * s) / 2, hd = (t.w * s + t.d * c) / 2;
  return [t.x - hw, t.z - hd, t.x + hw, t.z + hd];
};
const spots = new WeakMap();
export function exitSpot(world, d) {
  let mine = spots.get(world);
  if (!mine) spots.set(world, (mine = new Map()));
  if (mine.has(d.id)) return mine.get(d.id);
  const { icon, inset, clear, step, deeper } = T(), R = icon / 2 + clear, inn = inward(world, d), mid = (d.a + d.b) / 2;
  const solid = world.things.filter(t => t.kind !== 'mat').map(footprint), K = Math.max(0, Math.floor(((d.b - d.a) / 2 - icon / 2) / step + 1e-9));
  const at = (s, e) => { const t = d.c + inn * (inset + e); return d.o === 'h' ? [mid + s, t] : [t, mid + s]; };
  const free = ([x, z]) => !solid.some(r => r[0] < x + R && r[2] > x - R && r[1] < z + R && r[3] > z - R);
  const tries = [];
  for (let j = 0; j * step <= deeper + 1e-9; j++) for (let k = -K; k <= K; k++) tries.push([k * step, j * step]);
  tries.sort((p, q) => Math.hypot(...p) - Math.hypot(...q) || p[1] - q[1] || q[0] - p[0]);
  const hit = tries.find(([s, e]) => free(at(s, e))), spot = at(...(hit || [0, 0]));
  mine.set(d.id, spot);
  return spot;
}
