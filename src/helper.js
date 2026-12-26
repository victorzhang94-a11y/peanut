import { toggleDoor } from './doors.js?v=dc17f8a';
import { easeAngle } from './ease.js?v=dc17f8a';
import { createPerson, addPerson } from './people.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { outfitAt } from './outfits.js?v=dc17f8a';
import { deskFor } from './work.js?v=dc17f8a';
import { POSES } from './jobs.js?v=dc17f8a';
import { thingsOf } from './things.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

export const OTHER = { victor: 'emily', emily: 'victor' };
export const NAMES = { victor: 'Victor', emily: 'Emily' };

const SIDE = 0.3, FEET = 0.85;
const OFF = 0.45, ALONG = 0.6;
const GAP = 0.08;
const MAT = 0.3;
const WALL = 0.1;
const IN = 0.6, OUT = 0.7;
const SIT = 0.65, MID = 1.0;
const DEEP = 0.25, STAND = 0.35;
const THERE = 0.25;
const POOL_IN = 0.37;
const LANE_END = 0.6;
const SEATED = 1e-3;

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const thing = (world, test) => world.things.find(test);
const inRoom = (world, id) => t => { const r = world.rooms[id]; return r && t.x >= r[0] && t.x <= r[2] && t.z >= r[1] && t.z <= r[3]; };
function standAt(t, dx, dz, r) {
  const x = t.x + dx * (t.w / 2 + r + GAP), z = t.z + dz * (t.d / 2 + r + GAP);
  return { x, z, pose: 'stand', face: [t.x, t.z] };
}

function spots(game, look) {
  const world = game.world, r = TUNE.people.r, bed = world.bed, c = world.couch, edge = c.z - c.d / 2;
  const oven = thing(world, t => t.id === 'oven') || thing(world, t => t.kind === 'oven');
  const isl = TUNE.ownerDay.helper.island, dk = TUNE.ownerDay.helper.deck;
  const desk = deskFor(world, look), rooms = Object.values(world.rooms);
  const room = rooms.find(q => desk.x >= q[0] && desk.x <= q[2] && desk.z >= q[1] && desk.z <= q[3]);
  const into = room ? Math.sign(room[0] + room[2] - 2 * desk.x) || 1 : 1;
  const mats = world.things.filter(t => t.kind === 'mat' && inRoom(world, 'bed3')(t)).sort((a, b) => a.x - b.x), mat = mats[0];
  const yoga = m => ({ x: m.x, z: m.z - MAT, pose: 'sit', face: [m.x, m.z + m.d], floor: true });
  const plant = world.things.filter(t => t.kind === 'plant' && inRoom(world, 'garden_bed')(t)).sort((a, b) => a.z - b.z)[0];
  const bins = thing(world, t => t.kind === 'wheelie_bins');
  const chaise = thing(world, t => t.kind === 'ottoman');
  const front = game.doors.find(d => d.manual && d.exitTo === 'frontyard');
  const seat = (x, sx) => ({ x, z: edge + DEEP, pose: 'sit', face: [x, edge - 10], stand: [sx, edge - STAND] });
  const end = c.x + c.w / 2 - SIT, mid = c.x - c.w / 2 + MID;
  const midStand = chaise ? Math.max(mid, chaise.x + chaise.w / 2 + r + GAP) : mid;
  const binsAt = { x: bins.x - bins.w / 2 - WALL - r - GAP, z: bins.z, pose: 'stand', face: [bins.x, bins.z] };
  const pool = thing(world, t => t.kind === 'pool');
  const pz = pool ? pool.z - pool.d / 2 + pool.d * POOL_IN : 0;
  const poolside = pool ? { x: pool.x - pool.w / 2 - r - GAP, z: pz, pose: 'stand', face: [pool.x, pz] } : null;
  const lane = pool ? { x: pool.x, z0: pool.z - pool.d / 2 + LANE_END, z1: pool.z + pool.d / 2 - LANE_END,
    inX: pool.x - pool.w / 2 + LANE_END, inZ: pz } : null;
  const loo = thingsOf(world).find(t => t.id === 'toilet'), ls = loo && loo.spots[0], lp = ls && ls.pose;
  const toilet = lp ? { x: lp.x, z: lp.z, pose: 'sit', face: [lp.x + Math.sin(lp.heading), lp.z + Math.cos(lp.heading)], stand: [...ls.at], toilet: true } : null;
  return {
    bed: { x: bed.x - SIDE, z: bed.z + FEET, pose: 'lie', face: null },
    out: [bed.x - bed.w / 2 - OFF, bed.z + ALONG],
    kitchen: standAt(oven, 0, 1, r),
    island: { x: isl[0], z: isl[1], pose: 'stand', face: [oven.x, oven.z] },
    deck: { x: dk[0], z: dk[1], pose: 'stand', face: pool ? [pool.x, pool.z] : null },
    yoga: yoga(mat), yoga2: yoga(mats[1] || mat),
    office: standAt(desk, into, 0, r),
    garden: standAt(plant, -1, 0, r),
    bins: binsAt, poolside, lane, toilet,
    couch: seat(end, end), couchMid: seat(mid, midStand),
    couchStand: { x: end, z: edge - STAND, pose: 'stand', face: [end, edge - 10] },
    front, doorIn: [front.cx, front.cz + IN], doorOut: [front.cx, front.cz - OUT],
  };
}

export function addHelper(game, who = 'victor') {
  const me = Object.hasOwn(OTHER, who) ? who : 'victor', look = OTHER[me];
  const p = createPerson({ id: 'helper', name: NAMES[look], kind: 'helper', look, x: 0, z: 0 });
  addPerson(game, p);
  game.helper = { p, g: { x: 0, z: 0, speed: 0, stop: 0, face: null }, who: me, phase: 'bed', hello: false, helloT: 0, key: null, at: null, seat: null, trip: null, tripT: 0, mat: null,
    binsDone: false, leftOpen: false, w: spots(game, look) };
  return game.helper;
}

export function setWho(game, who) {
  const h = game.helper;
  if (!Object.hasOwn(OTHER, who)) return;
  game.who = who;
  if (!h) return;
  h.who = who;
  h.p.look = OTHER[who];
  h.p.name = NAMES[OTHER[who]];
  const was = h.w.office;
  h.w = spots(game, OTHER[who]);
  if (h.at === was) h.at = null;
}

export function startHelper(game) {
  const h = game.helper;
  if (!h || !game.day) return;
  const p = h.p, w = h.w, hour = clockHours(game.day), S = scheduleOf(game);
  const bi = S.findIndex(e => e[1] === 'bins');
  Object.assign(h, { hello: false, helloT: 0, key: null, at: null, seat: null, trip: null, tripT: 0, mat: null, leftOpen: false, swim: null,
    binsDone: bi >= 0 && bi + 1 < S.length && hour >= S[bi + 1][0] - 1e-9, swum: false });
  Object.assign(p, { vx: 0, vz: 0, pace: 0, path: null, goal: null, spot: null, pause: false, still: false, at: null, onFloor: false,
    inBed: false, cuddle: false, swimming: false, splashes: 0, mug: false });
  p.outfit = outfitAt(hour);
  if (hour <= TUNE.day.start + 1e-9) {
    h.phase = 'bed';
    Object.assign(p, { x: w.bed.x, z: w.bed.z, heading: 0, spot: w.bed, pose: 'lie', pause: true, still: true, inBed: true });
    return;
  }
  h.phase = 'up';
  p.mug = mugged(game, hour);
  const key = due(h, hour, game), spot = key === 'pool' ? w.poolside : spotOf(game, h, key);
  h.key = key;
  place(p, spot);
  if (key === 'bins') { h.trip = 'bins'; h.tripT = 0; return; }
  if (key === 'pool') { h.swim = 'toPool'; return; }
  arrive(h, spot);
}

export function heardHi(game) {
  const h = game.helper;
  if (h && h.phase === 'bed') h.hello = true;
}

export function stepHelper(game, dt) {
  const h = game.helper;
  if (!h || !game.day || game.day.ended || !(dt > 0)) return;
  const p = h.p, T = TUNE.helper;
  if (p.downT > 0) return;
  if (game.chat && game.chat.phase) return;
  if (h.phase === 'bed') {
    if (h.hello) h.helloT += dt;
    if (h.helloT >= T.afterHi - 1e-9 || clockHours(game.day) >= T.upBy - 1e-9) outOfBed(h);
    return;
  }
  p.outfit = outfitAt(clockHours(game.day));
  p.mug = mugged(game, clockHours(game.day));
  yogaPose(p, dt);
  if (h.trip) return bins(game, h, dt);
  const key = swum(h, due(h, clockHours(game.day), game), game);
  if (h.swim || (key === 'pool' && h.w.poolside)) return swim(game, h, key, dt);
  if (key === 'bins') {
    if (!unseat(h, dt, game)) return;
    h.key = key; h.at = null; h.trip = 'toDoor'; h.tripT = 0;
    p.spot = null; p.onFloor = false; p.still = false;
    return bins(game, h, dt);
  }
  h.key = key;
  travel(game, h, spotOf(game, h, key), dt);
  phone(game, h, dt);
}

function phone(game, h, dt) {
  const p = h.p, T = TUNE.toilet;
  if (!onToilet(game)) { p.phoneT = 0; return; }
  if ((p.phoneT = (p.phoneT || 0) - dt) > 1e-9) return;
  p.phoneT = T.phoneEvery;
  if (!p.cue || !p.cue.kind) cue(p, 'checkPhone', T.phoneFor);
}


function yogaPose(p, dt) {
  if (!(p.spot && p.spot.floor)) { p.yogaT = 0; p.stretch = null; return; }
  p.yogaT = (p.yogaT || 0) + dt;
  p.stretch = POSES[Math.floor(p.yogaT / TUNE.cozy.stretch.pose + 1e-6) % POSES.length];
}

export const victorsMorning = game => !!game && !!game.helper && game.helper.who === 'emily' && !game.asPeanut;
const MORNINGS = new WeakMap();
function morningOf(base) {
  let S = MORNINGS.get(base);
  if (S) return S;
  const T = TUNE.toilet, rest = base.filter(e => e[0] >= T.until - 1e-9);
  if (!rest.length || rest[0][0] > T.until + 1e-9) {
    const on = base.filter(e => e[0] < T.until - 1e-9).pop();
    if (on) rest.unshift([T.until, on[1]]);
  }
  MORNINGS.set(base, S = [...T.slots, ...rest]);
  return S;
}
export const scheduleOf = game => {
  const base = game && game.ownerDay ? TUNE.ownerDay.helper.schedule : TUNE.helper.schedule;
  return victorsMorning(game) ? morningOf(base) : base;
};

export const onToilet = game => { const h = game && game.helper; return !!h && h.phase === 'up' && !!h.at && !!h.at.toilet && h.seat === h.at; };

function mugged(game, hour) {
  const S = scheduleOf(game), i = S.findIndex(e => e[1] === 'deck');
  return i >= 0 && i + 1 < S.length && hour < S[i + 1][0] - 1e-9;
}

function due(h, hour, game) {
  const S = scheduleOf(game);
  let i = 0;
  for (let k = 0; k < S.length; k++) if (hour >= S[k][0] - 1e-9) i = k;
  if (S[i][1] === 'bins' && h.binsDone && i + 1 < S.length) i++;
  return S[i][1];
}

function swum(h, key, game) {
  if (game.pace !== 'cozy') return key;
  if (key !== 'pool') { h.swum = false; return key; }
  if (!h.swum) return key;
  const S = scheduleOf(game), i = S.findIndex(e => e[1] === 'pool');
  return S[Math.min(i + 1, S.length - 1)][1];
}

function spotOf(game, h, key) {
  const w = h.w;
  if (key !== 'yoga') h.mat = null;
  else {
    if (!h.mat) h.mat = game.jobs && game.jobs.stretch && game.jobs.stretch.mat === 'mat1' ? w.yoga2 : w.yoga;
    return h.mat;
  }
  if (key !== 'couch') return w[key];
  const v = game.visit, guest = v && v.kind === 'guest' && (v.phase === 'in' || v.phase === 'sit');
  const o = game.owner, lying = !!o && o.couch === 'lie' && !o.ground;
  if (o && (lying || (o.couch === 'sit' && guest))) return w.couchStand;
  return guest ? w.couchMid : w.couch;
}

function outOfBed(h) {
  const p = h.p, [x, z] = h.w.out;
  Object.assign(p, { x, z, vx: 0, vz: 0, heading: -Math.PI / 2, inBed: false, cuddle: false, still: false, pause: false, spot: null, pose: 'stand' });
  p.goal = null;
  h.phase = 'up';
}

function place(p, s) {
  Object.assign(p, { x: s.x, z: s.z, vx: 0, vz: 0, pose: s.pose || 'stand', path: null });
  if (s.face) p.heading = Math.atan2(s.face[0] - s.x, s.face[1] - s.z);
  p.goal = null;
}

function travel(game, h, s, dt) {
  const p = h.p;
  if (h.at === s) {
    if (h.seat === s) sitDown(p, s, dt);
    return;
  }
  if (!unseat(h, dt, game)) return;
  p.spot = null; p.onFloor = false; p.still = false;
  const target = s.stand || [s.x, s.z];
  if (!to(h, target[0], target[1], s.face)) return;
  arrive(h, s);
  if (s.toilet) game.events.push('toilet:in');
}

function arrive(h, s) {
  const p = h.p;
  h.at = s;
  p.goal = null; p.spot = s; p.onFloor = !!s.floor; p.still = s.pose === 'sit';
  if (s.stand) { h.seat = s; p.pause = true; }
}

function sitDown(p, s, dt) {
  step(p, s.x, s.z, dt);
  if (s.face) p.heading = wrap(easeAngle(p.heading, Math.atan2(s.face[0] - p.x, s.face[1] - p.z), TUNE.people.turn, dt));
}

function unseat(h, dt, game = null) {
  const s = h.seat, p = h.p;
  if (!s) return true;
  p.spot = null; p.pause = true; p.at = null;
  if (!step(p, s.stand[0], s.stand[1], dt)) return false;
  p.pause = false; p.still = false; h.seat = null; h.at = null;
  if (s.toilet && game) game.events.push('toilet:out');
  return true;
}

function step(p, x, z, dt) {
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), k = TUNE.people.walk * dt;
  if (d <= Math.max(k, SEATED)) { p.x = x; p.z = z; return true; }
  p.x += dx / d * k; p.z += dz / d * k;
  return false;
}

function to(h, x, z, face = null) {
  const p = h.p, g = h.g;
  g.x = x; g.z = z; g.face = face;
  p.goal = g;
  return Math.hypot(p.x - x, p.z - z) < THERE;
}

function bins(game, h, dt) {
  const p = h.p, w = h.w, f = w.front, T = TUNE.helper, b = w.bins;
  h.tripT += dt;
  switch (h.trip) {
    case 'toDoor':
      if (p.z > f.cz) {
        if (!to(h, w.doorIn[0], w.doorIn[1])) return;
        if (!f.open) toggleDoor(f, NONE);
      }
      return next(h, 'out');
    case 'out':
      if (!f.open && p.z > f.cz) return next(h, 'toDoor');
      if (to(h, b.x, b.z, b.face)) next(h, 'bins');
      return;
    case 'bins':
      to(h, b.x, b.z, b.face);
      if (h.tripT >= T.bins - 1e-9) next(h, 'back');
      return;
    case 'back':
      if (!to(h, w.doorOut[0], w.doorOut[1])) return;
      if (!f.open) toggleDoor(f, NONE);
      return next(h, 'in');
    case 'in':
      if (!f.open && p.z < f.cz) return next(h, 'back');
      if (!to(h, w.doorIn[0], w.doorIn[1])) return;
      if (!h.leftOpen && (game.rand || Math.random)() < T.outsideOnce) {
        h.leftOpen = true;
        game.events.push('leftOpen:' + f.id);
        return done(h);
      }
      return next(h, 'shut');
    case 'shut':
      to(h, w.doorIn[0], w.doorIn[1]);
      if (!f.open || toggleDoor(f, everyone(game)) === 'closed') done(h);
      return;
  }
}
const NONE = [];

function swim(game, h, key, dt) {
  const p = h.p, w = h.w, T = TUNE.pool, s = w.poolside, L = w.lane;
  if (key !== 'pool') {
    if (h.swim === 'in') {
      Object.assign(p, { x: s.x, z: s.z, vx: 0, vz: 0, swimming: false, pause: false, still: false, spot: null, pose: 'stand' });
      game.events.push('climbOut');
    }
    h.swim = null; h.at = null; p.goal = null;
    return;
  }
  if (!h.swim) {
    if (!unseat(h, dt, game)) return;
    h.swim = 'toPool'; h.at = null; p.spot = null; p.onFloor = false; p.still = false;
  }
  if (h.swim === 'toPool') {
    if (!to(h, s.x, s.z, s.face)) return;
    h.swim = 'in';
    p.goal = null; p.swimming = true; p.pause = true; p.still = true; p.lap = 1; p.splashT = 0; p.swimT = 0;
    p.x = L.inX; p.z = L.inZ; p.vx = p.vz = 0;
    p.spot = { x: p.x, z: p.z, pose: 'swim', face: null };
    p.pose = 'swim';
    game.events.push('jumpIn');
    return;
  }
  const tz = p.lap > 0 ? L.z1 : L.z0, dx = L.x - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), k = T.lap * dt;
  if (d <= k) { p.x = L.x; p.z = tz; p.lap = -p.lap; p.vx = p.vz = 0; }
  else { p.vx = dx / d * T.lap; p.vz = dz / d * T.lap; p.x += dx / d * k; p.z += dz / d * k; }
  if (d > 1e-6) p.heading = wrap(easeAngle(p.heading, Math.atan2(dx, dz), TUNE.people.turn, dt));
  p.spot.x = p.x; p.spot.z = p.z; p.pose = 'swim';
  p.splashT += dt;
  p.swimT += dt;
  if (game.pace === 'cozy' && p.swimT >= TUNE.cozy.stays.swim - 1e-9) h.swum = true;
  if (p.splashT >= T.splashEvery - 1e-9) { p.splashT = 0; p.splashes = (p.splashes || 0) + 1; game.events.push('splash:helper'); }
}

function next(h, phase) { h.trip = phase; h.tripT = 0; }
function done(h) { h.trip = null; h.tripT = 0; h.binsDone = true; h.at = null; h.p.goal = null; }

const _by = [];
function everyone(game) {
  const b = game.bodies;
  while (_by.length < b.length) _by.push([0, 0]);
  _by.length = b.length;
  for (let i = 0; i < b.length; i++) { _by[i][0] = b[i].x; _by[i][1] = b[i].z; }
  return _by;
}

export function sayInPerson(game, line) {
  const h = game.helper, L = game.talk;
  if (!game.chatter || !game.ownerDay || game.asPeanut || !h || !line || (L && L.p !== h.p)) return false;
  game.talk = { who: h.p.id, role: 'helper', text: line, t: TUNE.talk.for, p: h.p };
  return true;
}
