import { TUNE } from './tune.js?v=f075809';
import { doorways, doorwayDepth } from './doorways.js?v=f075809';

const over = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);

const cache = new WeakMap();
export function wallRooms(world) {
  if (cache.has(world)) return cache.get(world);
  const touch = TUNE.walls.touch, rooms = (world.indoor || []).filter(id => world.rooms[id]);
  const out = world.walls.map(r => {
    const lx = r[2] - r[0], lz = r[3] - r[1], post = Math.max(lx, lz) <= 2 * touch;
    return rooms.filter(id => {
      const q = world.rooms[id], ox = over(r[0], r[2], q[0], q[2]), oz = over(r[1], r[3], q[1], q[3]);
      if (post) return ox > -touch && oz > -touch;
      const [along, across] = lx >= lz ? [ox, oz] : [oz, ox];
      return along > touch && across > -touch;
    });
  });
  cache.set(world, out);
  return out;
}

export function roomSet(world, rooms) {
  const out = new Set();
  for (const id of rooms) {
    if (!id) continue;
    out.add(id);
    for (const group of world.openPlan || []) if (group.includes(id)) for (const g of group) out.add(g);
  }
  return out;
}

const gaps = new WeakMap();
export function heldRoom(world, held, room, x, z) {
  if (room) return room;
  if (!held) return null;
  let rects = gaps.get(world);
  if (!rects) {
    const over = TUNE.doorways.over;
    rects = doorways(world).map(d => {
      const [t0, t1] = doorwayDepth(world, d);
      return d.o === 'h' ? [d.a, t0 - over, d.b, t1 + over] : [t0 - over, d.a, t1 + over, d.b];
    });
    gaps.set(world, rects);
  }
  return rects.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) ? held : null;
}

export function holdRoom(st, world, room, x, z, dt) {
  const now = heldRoom(world, st.room, room, x, z);
  if (now || !st.room) { st.room = now; st.out = 0; return now; }
  st.out += dt;
  if (st.out >= TUNE.walls.hold) { st.room = null; st.out = 0; }
  return st.room;
}
