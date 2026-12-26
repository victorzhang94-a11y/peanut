import { TUNE } from './tune.js?v=f075809';

export function createTraffic(world, rand = Math.random, { flowing = true } = {}) {
  const road = world.street.road, mid = (road[1] + road[3]) / 2;
  const lanes = [{ z0: road[1], z1: mid, z: (road[1] + mid) / 2, dir: -1 }, { z0: mid, z1: road[3], z: (mid + road[3]) / 2, dir: 1 }];
  const cars = [];
  for (let i = 0; i < TUNE.cars.pool; i++) {
    cars.push({ id: -1, on: false, lane: 0, dir: 1, x: 0, z: 0, v: 0, braking: false, yielding: false, noticed: false, colour: 0,
      halted: false, skid: false, warned: false, startles: false, stopAt: null });
  }
  return { road, lanes, cars, rand, flowing, count: 0, wait: flowing ? gap(rand) : Infinity, hit: { car: null, who: null }, blocks: [] };
}

export const inLane = (lane, z) => z >= lane.z0 && z <= lane.z1;

export function stepTraffic(game, dt) {
  const tr = game.traffic;
  if (!tr || !(dt > 0)) return false;
  if (tr.flowing) {
    tr.wait -= dt;
    if (tr.wait <= 0) {
      if (arrive(tr, game)) tr.wait = gap(tr.rand);
      else tr.wait = 0;
    }
  }
  const cars = tr.cars;
  for (let i = 0; i < cars.length; i++) cars[i].startles = false;
  for (let i = 0; i < cars.length; i++) if (cars[i].on) drive(tr, i, game, dt);
  return close(tr, game);
}

export function addCar(tr, lane, x, v = TUNE.cars.speed, colour) {
  const car = free(tr);
  if (!car) return null;
  const L = tr.lanes[lane];
  car.id = tr.count++; car.on = true; car.lane = lane; car.dir = L.dir; car.x = x; car.z = L.z; car.v = v;
  car.braking = car.yielding = car.noticed = car.halted = car.skid = car.warned = car.startles = false;
  car.colour = Number.isInteger(colour) ? colour : (car.id * 5 + 3) % TUNE.cars.colours.length;
  car.stopAt = null;
  return car;
}

export function clearCars(tr, spots, r) {
  if (!tr) return;
  for (let i = 0; i < tr.cars.length; i++) {
    const c = tr.cars[i];
    if (!c.on) continue;
    for (let k = 0; k < spots.length; k++) if (Math.hypot(c.x - spots[k][0], c.z - spots[k][1]) < r) { c.on = false; break; }
  }
}


const gap = rand => TUNE.cars.every[0] + rand() * (TUNE.cars.every[1] - TUNE.cars.every[0]);
const free = tr => { for (let i = 0; i < tr.cars.length; i++) if (!tr.cars[i].on) return tr.cars[i]; return null; };

function arrive(tr, game) {
  const first = tr.rand() < 0.5 ? 0 : 1;
  for (let k = 0; k < 2; k++) {
    const lane = (first + k) % 2, L = tr.lanes[lane], half = TUNE.cars.size[0] / 2;
    const x = L.dir > 0 ? tr.road[0] - half : tr.road[2] + half;
    if (roomAhead(tr, lane, x, -1) <= 0) continue;
    scan(tr, game, lane, x, -1);
    const room = AHEAD.room, v = room === Infinity ? TUNE.cars.speed : Math.sqrt(2 * TUNE.cars.decel * Math.max(0, room));
    const car = addCar(tr, lane, x, Math.min(TUNE.cars.speed, v));
    if (car && room !== Infinity && v < TUNE.cars.speed) car.yielding = true;
    return !!car;
  }
  return false;
}

const AHEAD = { room: 0, hard: 0, touch: 0, spare: Infinity };
function scan(tr, game, lane, x, skip) {
  const C = TUNE.cars, half = C.size[0] / 2, L = tr.lanes[lane], o = game.owner, d = game.dog, cast = game.cast || [];
  AHEAD.room = Infinity; AHEAD.hard = Infinity; AHEAD.touch = Infinity; AHEAD.spare = Infinity;
  if (o && !o.inBed) ahead(x, L, half, o.x, o.z, o.r || TUNE.body.r);
  if (d) ahead(x, L, half, d.x, d.z, d.r || TUNE.body.r);
  if (game.carsGiveWay) {
    if (o && !o.inBed) spared(x, L, half, o.x, o.z, o.r || TUNE.body.r);
    if (d && d.onLead) spared(x, L, half, d.x, d.z, d.r || TUNE.body.r);
  }
  for (let k = 0; k < cast.length; k++) ahead(x, L, half, cast[k].x, cast[k].z, cast[k].r || TUNE.body.r);
  const queue = roomAhead(tr, lane, x, skip);
  if (queue < AHEAD.room) AHEAD.room = queue;
  if (queue + C.queue - C.short < AHEAD.hard) AHEAD.hard = queue + C.queue - C.short;
  if (queue + C.queue < AHEAD.touch) AHEAD.touch = queue + C.queue;
}

function roomAhead(tr, lane, x, skip) {
  const C = TUNE.cars, dir = tr.lanes[lane].dir, cars = tr.cars, blocks = tr.blocks;
  let room = Infinity;
  for (let i = 0; i < cars.length; i++) {
    const o = cars[i];
    if (i === skip || !o.on || o.lane !== lane) continue;
    const d = (o.x - x) * dir;
    if (d > 0) room = Math.min(room, d - C.size[0] - C.queue);
  }
  for (let i = 0; blocks && i < blocks.length; i++) {
    const b = blocks[i];
    if (!b.on || b.lane !== lane) continue;
    const near = dir > 0 ? b.x0 : b.x1, far = dir > 0 ? b.x1 : b.x0;
    if ((far - x) * dir > 0) room = Math.min(room, (near - x) * dir - C.size[0] / 2 - C.queue);
  }
  return room;
}

function drive(tr, i, game, dt) {
  const car = tr.cars[i], C = TUNE.cars, half = C.size[0] / 2;
  scan(tr, game, car.lane, car.x, i);
  if (car.stopAt !== null && car.stopAt !== undefined) {
    const d = Math.max(0, (car.stopAt - car.x) * car.dir);
    if (d < AHEAD.room) AHEAD.room = d;
    if (d < AHEAD.hard) AHEAD.hard = d;
    if (d < AHEAD.touch) AHEAD.touch = d;
  }
  const { room, hard, touch } = AHEAD;
  const ad = C.decel * dt;
  const want = room === Infinity ? C.speed : Math.min(C.speed, Math.sqrt(ad * ad + 2 * C.decel * Math.max(0, room)) - ad);
  let v = car.v, a = 0;
  if (v > want) {
    if (!car.yielding && v <= Math.sqrt(2 * C.decel * Math.max(0, room)) + C.decel * TUNE.maxStep) car.yielding = true;
    a = car.yielding ? Math.max(C.decel, Math.min(C.firm, (v - want) / dt)) : C.decel;
    const need = hard > 1e-6 ? v * v / (2 * hard) : Infinity;
    car.skid = need > C.screech;
    a = car.skid ? Math.max(a, C.screech) : Math.max(a, need);
    v = Math.max(want, v - a * dt);
  } else { v = Math.min(want, v + C.accel * dt); car.skid = false; }
  if (car.halted) v = Math.min(v, Math.max(0, car.v - C.screech * dt));
  if (want >= C.speed) car.yielding = false;
  if (v < 1e-6) v = 0;
  let step = v * dt;
  if (car.skid) {
    const went = v > 0 ? (car.v + v) / 2 * dt : Math.min(car.v * dt, car.v * car.v / (2 * a));
    step = Math.min(went, Math.max(0, touch));
  } else if (step > Math.max(0, hard)) { step = Math.max(0, hard); v = step / dt; }
  if (step > Math.max(0, AHEAD.spare - TUNE.asPeanut.giveWay)) { step = Math.max(0, AHEAD.spare - TUNE.asPeanut.giveWay); v = Math.min(v, step / dt); if (v < 1e-6) v = 0; }
  car.braking = v < car.v - 1e-9 || (v < 1e-6 && (want < 1e-6 || car.halted));
  car.v = v;
  car.x += car.dir * step;
  if ((car.dir > 0 && car.x - half > tr.road[2]) || (car.dir < 0 && car.x + half < tr.road[0])) car.on = false;
}

function spared(cx, L, half, x, z, r) {
  if (!inLane(L, z)) return;
  const s = (x - cx) * L.dir;
  if (s < -half - r) return;
  const g = s - half - r;
  if (g < AHEAD.spare) AHEAD.spare = g;
}

function ahead(cx, L, half, x, z, r) {
  if (!inLane(L, z)) return;
  const s = (x - cx) * L.dir;
  if (s < half) return;
  const g = s - half - r, C = TUNE.cars;
  if (g - C.brakeAt < AHEAD.room) AHEAD.room = g - C.brakeAt;
  if (g - C.short < AHEAD.hard) AHEAD.hard = g - C.short;
  if (g < AHEAD.touch) AHEAD.touch = g;
}

function close(tr, game) {
  const C = TUNE.cars, half = C.size[0] / 2, o = game.owner, d = game.dog, cars = tr.cars;
  let hit = false;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (!c.on) continue;
    if (!(c.v > C.closeSpeed)) {
      if (c.warned && !c.halted) { c.warned = false; c.startles = true; game.events.push('nearMiss'); }
      continue;
    }
    const L = tr.lanes[c.lane];
    const you = o && !o.inBed ? gapTo(c, L, half, o.x, o.z, o.r || TUNE.body.r) : Infinity;
    const her = d ? gapTo(c, L, half, d.x, d.z, d.r || TUNE.body.r) : Infinity;
    const g = Math.min(you, her);
    if (g === Infinity) { c.warned = false; continue; }
    if (g < C.closeAt && !c.warned) { c.warned = true; game.events.push('horn'); }
    if (o && o.carrying) continue;
    if (game.carsGiveWay) {
      if (hit || d.onLead || !(her <= C.contact)) continue;
      tr.hit.car = c; tr.hit.who = 'peanut'; hit = true;
      continue;
    }
    if (hit || !(g <= C.contact)) continue;
    tr.hit.car = c;
    tr.hit.who = you <= her ? 'you' : 'peanut';
    hit = true;
  }
  return hit;
}
function gapTo(c, L, half, x, z, r) {
  if (!inLane(L, z)) return Infinity;
  const s = (x - c.x) * c.dir;
  return s >= -half - r ? s - half - r : Infinity;
}

const WARNED = [];
export function oncoming(game, out) {
  out.length = 0;
  const tr = game.traffic, st = game.world.street, verge = game.world.rooms.verge;
  if (!tr) return out;
  const C = TUNE.cars, W = C.warn, z0 = st.path[1], z1 = verge ? verge[3] : st.road[3], o = game.owner, d = game.dog;
  const you = !game.asPeanut && !o.inBed && o.z >= z0 && o.z <= z1, her = d.z >= z0 && d.z <= z1;
  if (!you && !her) return out;
  for (let i = 0; i < tr.cars.length; i++) {
    const c = tr.cars[i];
    if (!c.on || !(c.v > C.closeSpeed)) continue;
    let best = Infinity, x = 0;
    if (you) { const a = (o.x - c.x) * c.dir; if (a >= 0 && a < best) { best = a; x = o.x; } }
    if (her) { const a = (d.x - c.x) * c.dir; if (a >= 0 && a < best) { best = a; x = d.x; } }
    if (!(best <= W.reach)) continue;
    const e = WARNED[out.length] || (WARNED[out.length] = { car: null, near: 0, x: 0 });
    e.car = c; e.near = 1 - best / W.reach; e.x = x;
    out.push(e);
  }
  for (let i = 1; i < out.length; i++) {
    const e = out[i];
    let j = i - 1;
    for (; j >= 0 && out[j].near < e.near; j--) out[j + 1] = out[j];
    out[j + 1] = e;
  }
  if (out.length > W.most) out.length = W.most;
  return out;
}
