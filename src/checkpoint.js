import { createNav, herRects } from './route.js?v=0da81a3';
import { slideOn, inRect } from './geom.js?v=0da81a3';
import { wayOut } from './nav.js?v=0da81a3';
import { go, next } from './peanut/core.js?v=0da81a3';
import { walkOver } from './peanut/walk.js?v=0da81a3';
import { arriveOff } from './peanut/outing.js?v=0da81a3';
import { lieDown, couchFront } from './owner.js?v=0da81a3';
import { resetOffers } from './offers.js?v=0da81a3';
import { occupied, dogCanOpen } from './doors.js?v=0da81a3';
import { settle, beside, endMatch, upBench, endTangle, roomAt } from './game.js?v=0da81a3';
import { clearCars } from './cars.js?v=0da81a3';
import { settleDrives } from './drives.js?v=0da81a3';
import { stopThings } from './things.js?v=0da81a3';
import { stopChat } from './chat.js?v=0da81a3';
import { snapJobs, restoreJobs, stopJobs } from './jobs.js?v=0da81a3';
import { stopFeed } from './feeding.js?v=0da81a3';
import { leaveOwnerDay } from './ownerday.js?v=0da81a3';
import { ease } from './ease.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { peace } from './peanut/frenzy.js?v=0da81a3';
import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/checkpoint.js?v=0da81a3';

const YOU = ['x', 'z', 'heading', 'inBed', 'couch', 'ground', 'lieT'];
const HER = ['x', 'z', 'heading', 'onLead', 'loose', 'zoom', 'settle', 'state', 'gateShut', 'slideShut', 'saidHi', 'letIn', 'back', 'frenzy', 'needs', 'walkT', 'peaceT', 'peaceCap'];
const DOOR = ['open', 't', 'hold'];
const MEAL = ['down', 'left', 'which'];
const TREAT = ['on', 'x', 'z', 'n'];
const KEEP = new Set(['sleep', 'sit']);
const FULL = 0.98, GONE = 0.01;

const pick = (from, keys) => { const o = {}; for (const k of keys) o[k] = from[k]; return o; };

export function snapshot(game) {
  return {
    owner: pick(game.owner, YOU), dog: pick(game.dog, HER), leadAt: game.leadAt, pouch: game.pouch,
    doors: game.doors.map(d => pick(d, DOOR)), crate: { angle: game.crate.angle, way: game.crate.way },
    meal: pick(game.meal, MEAL), treats: game.treats ? game.treats.list.map(t => pick(t, TREAT)) : null,
    jobs: snapJobs(game),
    grubby: game.grubby ? { on: game.grubby.on, washT: game.grubby.washT } : null,
  };
}

export function restore(game, snap) {
  const o = game.owner, d = game.dog, her = snap.dog, c = game.crate, at = [d.x, d.z];
  Object.assign(o, snap.owner, { vx: 0, vz: 0, dragged: false });
  o.still = o.inBed || !!o.couch;
  const cast = (game.cast || []).map(p => [p.x, p.z]);
  for (let i = 0; i < game.doors.length && i < snap.doors.length; i++) {
    const door = game.doors[i];
    if (door.open && !snap.doors[i].open && occupied(door, cast)) continue;
    Object.assign(door, snap.doors[i]);
  }
  c.angle = c.door.angle = snap.crate.angle;
  c.way = snap.crate.way;
  game.leadAt = snap.leadAt;
  game.pouch = snap.pouch;
  if (snap.meal) Object.assign(game.meal, snap.meal);
  if (snap.treats && game.treats) {
    for (let i = 0; i < snap.treats.length; i++) Object.assign(game.treats.list[i], snap.treats[i], { t: TUNE.treat.flight, wait: 0 });
  }
  o.dizzy = 0;
  afresh(d);
  Object.assign(d, { x: her.x, z: her.z, heading: her.heading, onLead: her.onLead, zoom: her.zoom, settle: her.settle,
    gateShut: her.gateShut, slideShut: her.slideShut, saidHi: her.saidHi, letIn: her.letIn, back: her.back ?? null, backAt: false, backT: 0, via: null, leadWas: her.onLead, frenzy: !!her.frenzy, needs: Math.min(her.needs, TUNE.needs.urge),
    walkT: her.walkT, peaceT: her.peaceT || 0, peaceCap: her.peaceT > 0 ? her.peaceCap : her.zoom });
  if (her.loose) outside(game, d);
  go(d, !her.loose && KEEP.has(her.state) ? her.state : next(d), game);
  if (snap.jobs) restoreJobs(game, snap.jobs);
  if (game.grubby) {
    const g = snap.grubby;
    game.grubby.on = !!(g && g.on); game.grubby.washT = g ? g.washT : 0;
  }
  letGo(game, at);
  settleDrives(game);
  game.events.push('retry');
}

export function afresh(d) {
  Object.assign(d, { vx: 0, vz: 0, loose: false, path: null, target: null, nav: createNav(), urge: null, urgeLeft: 0,
    ahead: null, resist: 0, sniffing: false, out: null, sniffR: null, spell: null, leanTo: 0, mark: null, strain: false, sat: -1, car: null,
    biteT: 0, blockT: 0, dartT: 0, tellT: -1, whiffed: false, closeT: 0, surgeAt: null, atBowl: false, mealT: 0, awayT: 0, dizzy: 0, treat: null, treatT: 0 });
}
export function letGo(game, at = null, out = false) {
  endMatch(game, 'stopped');
  stopThings(game, at);
  stopChat(game);
  stopJobs(game);
  stopFeed(game);
  leaveOwnerDay(game);
  upBench(game);
  if (game.tangle) endTangle(game);
  const d = game.dog;
  if (d.state === 'beg' || d.state === 'raid' || d.state === 'splash' || d.state === 'balk' || d.state === 'carried' || d.state === 'slats') go(d, next(d), game);
  game.owner.carrying = false; d.carried = false;
  arriveOff(d, game);
  if (game.walk && !out) Object.assign(game.walk, { away: false, homeAt: null, deep: false });
  if (game.picnic && !out) game.picnic.owe = null;
  walkOver(d, game, at);
  game.tug.tug = 0;
  game.snagT = 0;
  game.lead.taut = game.lead.dragged = game.lead.snagged = game.lead.pulling = false;
  resetOffers(game);
  settle(game);
}

function outside(game, d) {
  settle(game);
  if (!beside(game)) { d.x = game.owner.x; d.z = game.owner.z; }
  d.zoom = Math.min(d.zoom, TUNE.game.calm);
  if (d.z < game.fence || game.leadAt === 'hand') { d.onLead = true; game.leadAt = 'dog'; }
}

export function startFade(game, act, seconds, { wait = 0, beat = null } = {}) {
  game.fading = { back: false, act, rate: -Math.log(1 - FULL) / seconds, wait, beat };
}

export const locked = game => !!(game.fading && !game.fading.back);

export function stepFade(game, dt) {
  const f = game.fading;
  if (!f) return;
  if (!f.back && f.wait > 0) {
    f.wait -= dt;
    if (f.beat) f.beat(game, dt);
    return;
  }
  if (!f.back) {
    game.fade = ease(game.fade, 1, f.rate, dt);
    if (game.fade < FULL) return;
    game.fade = 1;
    f.back = true;
    f.act(game);
    return;
  }
  game.fade = ease(game.fade, 0, f.rate, dt);
  if (game.fade < GONE) { game.fade = 0; game.fading = null; game.bump = null; }
}

export function startLieDown(game) {
  const spot = sitsDown(game);
  startFade(game, g => {
    if (spot) onTheSpot(g);
    else onCouch(g);
    g.events.push('lieDown');
  }, TUNE.frenzy.fade);
}

export const sitsDown = game => !game.dog.player && !inHouse(game, game.owner.x, game.owner.z) && !game.owner.swimming;

const ROUND = 8;
function inHouse(g, x, z) {
  const room = roomAt(g, x, z);
  if (room) return g.inside.has(room);
  const R = TUNE.body.r;
  for (let i = 0; i < ROUND; i++) {
    const a = 2 * Math.PI * i / ROUND, at = roomAt(g, x + R * Math.sin(a), z + R * Math.cos(a));
    if (at && g.inside.has(at)) return true;
  }
  return false;
}

const OFF_ROAD = { gap: 0.15, reach: 2.5 };
const clearOfRoad = g => { const road = g.world.street.road, R = TUNE.body.r; return (x, z) => z >= road[3] + R || z <= road[1] - R; };
function offRoad(g) {
  const o = g.owner, road = g.world.street.road, R = TUNE.body.r, clear = clearOfRoad(g);
  if (!inRect(o.x, o.z, road)) return false;
  const off = (x, z) => clear(x, z) &&
    !g.solidRects.some(r => x > r[0] - R && x < r[2] + R && z > r[1] - R && z < r[3] + R);
  const ours = road[3] + R + OFF_ROAD.gap, park = road[1] - R - OFF_ROAD.gap;
  const sides = road[3] - o.z <= o.z - road[1] ? [ours, park] : [park, ours];
  const pass = i => g.doors[i].open || dogCanOpen(g.doors[i]);
  for (const z of sides) {
    const at = wayOut(g.personGrid, [o.x, z], pass, off, { reach: OFF_ROAD.reach });
    if (at) { o.x = at[0]; o.z = at[1]; return true; }
  }
  return false;
}

function onCouch(g) {
  const o = g.owner, d = g.dog, F = TUNE.frenzy, [fx, fz] = couchFront(o.seat), at = [d.x, d.z];
  Object.assign(o, { x: fx, z: fz, vx: 0, vz: 0, inBed: false, couch: false, dragged: false });
  afresh(d);
  Object.assign(d, { onLead: false, leadWas: false, zoom: F.calm, frenzy: false });
  peace(d, g);
  if (g.leadAt !== 'hook') g.leadAt = 'hand';
  settle(g);
  if (!beside(g)) { d.x = fx; d.z = fz; }
  lieDown(o, F.lieDown);
  const by = g.bodies.map(b => [b.x, b.z]);
  for (const door of g.doors) if (door.manual && door.exitTo && !occupied(door, by)) { door.open = false; door.t = 0; door.hold = 0; }
  o.still = true;
  go(d, next(d), g);
  letGo(g, at);
}

function onTheSpot(g) {
  const o = g.owner, d = g.dog, F = TUNE.frenzy, at = [d.x, d.z], loose = d.loose;
  offRoad(g);
  lieDown(o, F.lieDown, true);
  o.dragged = false;
  afresh(d);
  Object.assign(d, { zoom: F.calm, frenzy: false, loose });
  peace(d, g);
  settle(g);
  if (!beside(g, clearOfRoad(g)) && inRect(d.x, d.z, g.world.street.road)) { d.x = o.x; d.z = o.z; }
  o.still = true;
  letGo(g, at, true);
  go(d, 'sit', g);
  d.stateT = (g.tune || TUNE).sitSeconds - F.lieDown;
}

export function startRetry(game, seconds = TUNE.cars.retryFade, opts) {
  const snap = retryPoint(game.day);
  startFade(game, g => {
    if (g.bump) { g.bump.card = null; if (g.bump.car) { g.bump.car.on = false; g.bump.car.halted = false; } }
    if (snap) restore(g, snap);
    const o = g.owner, d = g.dog;
    clearCars(g.traffic, [[o.x, o.z], [d.x, d.z]], TUNE.cars.clear);
  }, seconds, opts);
}

export const BUMPED_EN = { you: ['A car bumped you!', 'Back to where this outing started'],
  peanut: ['A car bumped Peanut!', 'Back to where this outing started'] };
export const BUMPED = overlay(BUMPED_EN, ZH.BUMPED);

export function startBump(game, who, car) {
  const C = TUNE.cars, body = who === 'peanut' ? game.dog : game.owner;
  let ux = body.x - car.x, uz = body.z - car.z, len = Math.hypot(ux, uz);
  if (len < 1e-6) { ux = car.dir; uz = 0; len = 1; }
  ux /= len; uz /= len;
  car.halted = true;
  body.dizzy = C.dizzy; body.wobble = false;
  const b = game.bump = { who, car, card: BUMPED[who], ux, uz, left: C.knock.dist, t: 0 };
  game.events.push('bumped:' + who);
  startRetry(game, C.bumpFade, { wait: C.dizzy, beat: (g, dt) => knock(g, b, body, dt) });
}

function knock(game, b, body, dt) {
  const K = TUNE.cars.knock;
  b.t += dt;
  body.dizzy = Math.max(0, body.dizzy - dt);
  if (game.parkChaosOn) clearOfCar(game, b, body === game.dog ? game.owner : game.dog);
  if (b.left <= 0) return;
  const k = Math.min(1, b.t / K.time), done = K.dist * (1 - (1 - k) * (1 - k)), go = Math.min(b.left, done - (K.dist - b.left));
  if (go > 0) {
    slideOn(body, b.ux * go, b.uz * go, TUNE.body.r, body === game.dog ? herRects(game, body) : game.solidRects);
    b.left -= go;
  }
  if (k >= 1) b.left = 0;
}

function clearOfCar(game, b, p) {
  const c = b.car, L = game.traffic && game.traffic.lanes[c.lane];
  if (!p || !L) return;
  const C = TUNE.cars, r = p.r || TUNE.body.r, hx = C.size[0] / 2 + r, hz = C.size[1] / 2 + r, dz = p.z - L.z;
  if (Math.abs(p.x - c.x) >= hx || Math.abs(dz) >= hz) return;
  const to = (dz >= 0 ? 1 : -1) * (hz + C.clearOf) - dz;
  slideOn(p, 0, to, r, p === game.dog ? herRects(game, p) : game.solidRects);
}

const retryPoint = day => (day ? day.outing || day.start : null);
