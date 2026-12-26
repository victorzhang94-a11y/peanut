import { TUNE } from './tune.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { allAreas, withAreas } from './areas.js?v=f075809';

const r2 = v => Math.round(v * 100) / 100;
const HALF = 0.92;

const DONE = new WeakMap();
export function openWorld(world) {
  if (world.street.open) return world;
  let by = DONE.get(allAreas());
  if (!by) DONE.set(allAreas(), by = new WeakMap());
  let w = by.get(world);
  if (!w) by.set(world, w = withAreas(build(world)));
  return w;
}

function build(world) {
  const E = TUNE.parkEdges, P = E.plan, st = world.street, [x0, z0, x1, z1] = st.park, foot = st.path, [bx0, bx1] = world.bounds.x;
  const far = st.edges.filter(e => e.rect[1] <= z0 && e.rect[3] < z1), ends = st.edges.filter(e => e.rect[1] >= st.road[3] - 1e-6);
  const kerb = [x0, far.length ? far[0].rect[3] : z0, r2(x0 + E.kerb.wide), foot[3]], road = [r2(x0 - E.road.wide), z0 - E.road.past, x0, foot[3]];
  const edges = [...ends, ...far,
    { kind: 'mesh', rect: [r2(x1 - E.fence.deep), z0, x1, z1] }, { kind: 'mesh', rect: [x1, r2(z1 - E.fence.deep), bx1, z1] },
    { kind: 'barrier', rect: [r2(bx1 - 0.1 - E.barrier), z1, r2(bx1 - 0.1), foot[3]] },
    { kind: 'barrier', rect: [road[0], r2(foot[3] - E.barrier - 0.2), x0, r2(foot[3] - 0.2)] },
    { kind: 'kerb', rect: kerb }];
  const gate = world.doors.find(d => d.id === 'gate'), gx = (gate.a + gate.b) / 2, crossing = [r2(gx - HALF), z1, r2(gx + HALF), foot[3]];
  const paved = [[foot[0], foot[1], road[0], foot[3]], crossing, [x1, foot[1], foot[2], foot[3]]];
  const M = P.mulch, left = r2(x1 - M.left), top = r2(z0 + M.far), [f0, f1] = M.front;
  const mulch = [[kerb[2], z0, r2(gx - HALF - M.byPath), top], [r2(gx + HALF + M.byPath), z0, x1, top], [left, top, x1, z1 - 0.3],
    [r2(x0 + E.right + 0.15), f0, r2(gx - HALF - M.byPath), f1], [r2(gx + HALF + M.byPath), f0, left, f1]];
  return { ...world, street: { ...st, playground: P.playground, court: P.court, edges,
    open: { lawn: [x0, z0, x1, foot[3]], paved, crossing, road, mulch, spot: P.spot, dogs: P.dogs, mum: P.mum, play: P.play } } };
}

export function carsFor(world, date) {
  const E = TUNE.parkEdges, C = E.cars, rand = dateRand(date, 'parkedCars'), pick = a => a[0] + rand() * (a[1] - a[0]), [x0, , , z1] = world.street.park;
  const front = rand() < C.front, first = Math.floor(rand() * C.kinds.length), second = (first + 1 + Math.floor(rand() * (C.kinds.length - 1))) % C.kinds.length;
  const c0 = Math.floor(rand() * C.colours.length), c1 = (c0 + 1 + Math.floor(rand() * (C.colours.length - 1))) % C.colours.length;
  const lots = C.along[front ? 'front' : 'right'], [from, to] = lots[Math.floor(rand() * lots.length)], a = C.kinds[first], b = C.kinds[second], gap = pick(C.gap);
  let at = from + rand() * (to - from - a[2] - b[2] - gap);
  return [[a, c0], [b, c1]].map(([[kind, len, wide], c], i) => {
    const out = pick(C.off), line = front ? z1 - E.front + E.stump.r : x0 + E.right - E.stump.r;
    const end = front ? line + out : line - out, mid = front ? end + len / 2 : end - len / 2;
    const nosed = rand() >= C.backed, nose = (front ? -1 : 1) * (nosed ? 1 : -1), s = at + wide / 2, x = r2(front ? s : mid), z = r2(front ? mid : s);
    const hx = (front ? wide : len) / 2, hz = (front ? len : wide) / 2, side = (i ? 1 : -1) * (wide / 2 + C.sniff), tail = -nose * len * 0.31;
    at += wide + gap;
    return { id: 'car-' + i, kind, colour: C.colours[c], side: front ? 'front' : 'right', x, z, nose, nosed, len, wide,
      rect: [r2(x - hx), r2(z - hz), r2(x + hx), r2(z + hz)], at: front ? [r2(x + side), r2(z + tail)] : [r2(x + tail), r2(z + side)] };
  });
}

export const tyreSpots = cars => (cars || []).map(c => ({ id: c.id, kind: 'post', x: c.at[0], z: c.at[1], where: 'car' }));
