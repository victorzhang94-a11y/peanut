import { addCar } from './cars.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { neighbourLayout } from './neighbours.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const SAMPLE = 0.05;
const AT = 0.02;

export function createDrives(world) {
  const L = neighbourLayout(world), N = TUNE.neighbours.cars, road = world.street.road;
  const laneZ = (road[1] + 3 * road[3]) / 4, kerb = road[3];
  const make = (id, spot, mouth, front, yardZ) => {
    const [xm, zh] = spot, R = N.turnR, half = TUNE.cars.size[0] / 2, za = laneZ + R;
    const path = { xm, zh, za, cx: xm - R, R, S1: zh - za, S: zh - za + Math.PI * R / 2, sw: zh - (front + half),
      stopAt: xm - R, mouth: [mouth[0], mouth[1], kerb, front], yard: [mouth[0], mouth[1], kerb, yardZ], kerb, span: [Infinity, -Infinity] };
    const dr = { id, state: 'home', x: xm, z: zh, heading: Math.PI / 2, v: 0, colour: N[id].colour, waiting: false, car: null,
      leave: N[id].leave, back: N[id].back, path, s: 0, passed: false, carId: -1, block: { on: false, lane: 1, x0: 0, x1: 0 } };
    for (let s = 0; s <= path.S + 1e-9; s += SAMPLE) {
      place(dr, Math.min(s, path.S));
      const q = footprint(dr);
      if (Math.min(q[0][1], q[1][1], q[2][1], q[3][1]) < kerb) {
        for (const [x] of q) { path.span[0] = Math.min(path.span[0], x); path.span[1] = Math.max(path.span[1], x); }
      }
    }
    place(dr, 0);
    dr.block.x0 = path.span[0]; dr.block.x1 = path.span[1];
    return dr;
  };
  return { list: [make('east', L.east.car.at, L.mouths[3], L.east.lot[1], L.yards.east[0][3]), make('carport', L.west.car.at, L.mouths[1], L.west.lot[1], L.yards.west[0][3])] };
}

export function footprint(dr) {
  const C = TUNE.cars, h = C.size[0] / 2, w = C.size[1] / 2, nx = Math.cos(dr.heading), nz = Math.sin(dr.heading);
  return [[dr.x - nx * h + nz * w, dr.z - nz * h - nx * w], [dr.x + nx * h + nz * w, dr.z + nz * h - nx * w],
    [dr.x + nx * h - nz * w, dr.z + nz * h + nx * w], [dr.x - nx * h - nz * w, dr.z - nz * h + nx * w]];
}

export function parkedRects(game, out) {
  const D = game.drives;
  if (!D || !game.daily) return out;
  for (let i = 0; i < D.list.length; i++) {
    const dr = D.list[i];
    if (!(dr.state === 'home' || dr.state === 'leaving' || (dr.state === 'returning' && !dr.car))) continue;
    out.push(bounds(dr, dr.rect || (dr.rect = [0, 0, 0, 0])));
  }
  return out;
}

function bounds(dr, r) {
  const C = TUNE.cars, h = C.size[0] / 2, w = C.size[1] / 2, ax = Math.abs(Math.cos(dr.heading)), az = Math.abs(Math.sin(dr.heading));
  const hx = ax * h + az * w, hz = az * h + ax * w;
  r[0] = dr.x - hx; r[1] = dr.z - hz; r[2] = dr.x + hx; r[3] = dr.z + hz;
  return r;
}

export function stepDrives(game, dt) {
  const D = game.drives;
  if (!D || !game.day || !(dt > 0)) return;
  const h = clockHours(game.day);
  for (let i = 0; i < D.list.length; i++) {
    const dr = D.list[i];
    joined(game, dr);
    if (dr.state === 'home' && h >= dr.leave && h < dr.back) {
      dr.state = 'leaving'; dr.s = 0; dr.passed = false;
      game.events.push('drive:out:' + dr.id);
    }
    if (dr.state === 'leaving') leaving(game, dr, dt);
    else if (dr.state === 'away') {
      if (dr.car && (!dr.car.on || dr.car.id !== dr.carId)) dr.car = null;
      if (h >= dr.back && !dr.car) comeOn(game, dr);
    } else if (dr.state === 'returning') returning(game, dr, dt);
  }
}

export function settleDrives(game) {
  const D = game.drives;
  if (!D || !game.day) return;
  const h = clockHours(game.day), late = TUNE.neighbours.cars.late;
  for (let i = 0; i < D.list.length; i++) {
    const dr = D.list[i];
    joined(game, dr);
    if (h < dr.leave) putHome(game, dr);
    else if (h < dr.leave + late) { if (dr.state !== 'away') putHome(game, dr); }
    else if (h < dr.back) putAway(game, dr);
    else if (h < dr.back + late) { if (dr.state !== 'home' && dr.state !== 'away') putAway(game, dr); }
    else putHome(game, dr);
  }
}


function joined(game, dr) {
  const tr = game.traffic;
  if (tr && tr.blocks.indexOf(dr.block) < 0) tr.blocks.push(dr.block);
}

function place(dr, s) {
  const P = dr.path;
  if (s <= P.S1) { dr.x = P.xm; dr.z = P.zh - s; dr.heading = Math.PI / 2; return; }
  const phi = -(s - P.S1) / P.R;
  dr.x = P.cx + P.R * Math.cos(phi); dr.z = P.za + P.R * Math.sin(phi); dr.heading = phi + Math.PI / 2;
}

function lift(game, dr) {
  dr.block.on = false;
  if (dr.car && dr.car.on && dr.car.id === dr.carId) dr.car.on = false;
  dr.car = null; dr.carId = -1;
  dr.v = 0; dr.waiting = false; dr.passed = false;
}
function putHome(game, dr) { lift(game, dr); dr.state = 'home'; dr.s = 0; place(dr, 0); }
function putAway(game, dr) {
  lift(game, dr); dr.state = 'away'; dr.s = dr.path.S; place(dr, dr.path.S);
}

function leaving(game, dr, dt) {
  const P = dr.path, N = TUNE.neighbours.cars;
  if (!dr.passed && dr.s >= P.sw - 1e-9) {
    if (mouthBusy(game, dr)) { hold(dr); return; }
    dr.passed = true;
  }
  const to = dr.passed ? P.S : P.sw;
  if (dr.s < to) { if (!move(game, dr, Math.min(to, dr.s + N.reverse * dt), N.reverse, -1)) return; }
  if (dr.s >= P.S - 1e-9) handOver(game, dr);
}

function handOver(game, dr) {
  const tr = game.traffic;
  let car = null;
  if (tr) { car = addCar(tr, 1, dr.x, 0, dr.colour); if (!car) { hold(dr); return; } }
  dr.block.on = false;
  dr.state = 'away'; dr.v = 0; dr.waiting = false;
  dr.car = car; dr.carId = car ? car.id : -1;
}

function comeOn(game, dr) {
  const tr = game.traffic, C = TUNE.cars, P = dr.path;
  if (!tr) { lift(game, dr); dr.state = 'returning'; dr.s = P.S; place(dr, P.S); dr.block.on = true; return; }
  const x = tr.road[0] - C.size[0] / 2;
  for (let i = 0; i < tr.cars.length; i++) {
    const c = tr.cars[i];
    if (c.on && c.lane === 1 && Math.abs(c.x - x) < C.queue + C.size[0]) return;
  }
  for (let i = 0; i < tr.blocks.length; i++) if (tr.blocks[i].on && tr.blocks[i].lane === 1 && tr.blocks[i].x0 < x + C.queue + C.size[0]) return;
  const car = addCar(tr, 1, x, C.speed, dr.colour);
  if (!car) return;
  car.stopAt = P.stopAt;
  dr.state = 'returning'; dr.car = car; dr.carId = car.id; dr.s = P.S; dr.v = car.v; dr.waiting = false;
  dr.x = car.x; dr.z = car.z; dr.heading = 0;
}

function returning(game, dr, dt) {
  const P = dr.path, N = TUNE.neighbours.cars;
  if (dr.car) {
    const car = dr.car;
    if (!car.on || car.id !== dr.carId) { dr.car = null; dr.carId = -1; dr.state = 'away'; return; }
    dr.x = car.x; dr.z = car.z; dr.heading = 0; dr.v = car.v;
    if (!(car.v < 1e-6 && Math.abs(car.x - P.stopAt) < AT)) return;
    if (laneBusy(game, dr, car)) { dr.waiting = true; return; }
    car.on = false; dr.car = null; dr.carId = -1;
    dr.s = P.S; place(dr, P.S); dr.v = 0;
    dr.block.on = true;
  }
  if (dr.s > 0) { if (!move(game, dr, Math.max(0, dr.s - N.crawl * dt), N.crawl, 1)) return; }
  if (!bodyIn(dr)) dr.block.on = false;
  if (dr.s <= 1e-9) {
    dr.state = 'home'; dr.s = 0; place(dr, 0); dr.v = 0; dr.waiting = false; dr.block.on = false;
    game.events.push('drive:in:' + dr.id);
  }
}

const NEXT = { x: 0, z: 0, heading: 0, path: null };
function move(game, dr, s, speed, way) {
  if (lookBusy(game, dr, way)) { hold(dr); return false; }
  NEXT.path = dr.path;
  place(NEXT, s);
  if (bodyNear(game, NEXT)) { hold(dr); return false; }
  if (!dr.block.on && bodyIn(NEXT)) {
    if (comingTooClose(game, dr)) { hold(dr); return false; }
    dr.block.on = true;
  }
  dr.s = s; dr.x = NEXT.x; dr.z = NEXT.z; dr.heading = NEXT.heading;
  dr.v = speed; dr.waiting = false;
  return true;
}
function hold(dr) { dr.v = 0; dr.waiting = true; }

function anyone(game, near) {
  const o = game.owner, d = game.dog, cast = game.cast || [], r = TUNE.body.r;
  if (o && !o.inBed && near(o.x, o.z, o.r || r)) return true;
  if (d && near(d.x, d.z, d.r || r)) return true;
  for (let i = 0; i < cast.length; i++) if (near(cast[i].x, cast[i].z, cast[i].r || r)) return true;
  return false;
}

function mouthBusy(game, dr) {
  const N = TUNE.neighbours.cars, [x0, x1, z0, z1] = game.daily ? dr.path.yard : dr.path.mouth;
  const by = (x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < N.clear;
  if (anyone(game, by)) return true;
  const tr = game.traffic, half = TUNE.cars.size[0] / 2;
  if (!tr) return false;
  for (let i = 0; i < tr.cars.length; i++) {
    const c = tr.cars[i];
    if (c.on && c.lane === 1 && c.x + half >= x0 - N.gap && c.x - half <= x1) return true;
  }
  return false;
}

function lookBusy(game, dr, way) {
  const N = TUNE.neighbours.cars, k = way * (TUNE.cars.size[0] / 2 + N.look);
  const px = dr.x + Math.cos(dr.heading) * k, pz = dr.z + Math.sin(dr.heading) * k;
  return anyone(game, (x, z) => Math.hypot(x - px, z - pz) < N.clear);
}

function bodyNear(game, p) {
  const C = TUNE.cars, half = C.size[0] / 2, wide = C.size[1] / 2, nx = Math.cos(p.heading), nz = Math.sin(p.heading);
  return anyone(game, (x, z, r) => {
    const dx = x - p.x, dz = z - p.z;
    const a = Math.abs(dx * nx + dz * nz) - half, b = Math.abs(-dx * nz + dz * nx) - wide;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r < C.short;
  });
}

function bodyIn(p) {
  const q = footprint(p), kerb = p.path.kerb;
  return q[0][1] < kerb || q[1][1] < kerb || q[2][1] < kerb || q[3][1] < kerb;
}

function comingTooClose(game, dr) {
  const tr = game.traffic, C = TUNE.cars, half = C.size[0] / 2, [x0, x1] = dr.path.span;
  if (!tr) return false;
  for (let i = 0; i < tr.cars.length; i++) {
    const c = tr.cars[i];
    if (!c.on || c.lane !== 1 || c.x - half > x1) continue;
    const room = x0 - C.queue - (c.x + half);
    if (room < 0 || c.v * c.v / (2 * C.decel) > room) return true;
  }
  return false;
}

function laneBusy(game, dr, own) {
  const tr = game.traffic, C = TUNE.cars, half = C.size[0] / 2, [x0, x1] = dr.path.span;
  for (let i = 0; i < tr.cars.length; i++) {
    const c = tr.cars[i];
    if (c === own || !c.on || c.lane !== 1) continue;
    if (c.x + half > x0 && c.x - half < x1 + C.queue) return true;
  }
  return false;
}
