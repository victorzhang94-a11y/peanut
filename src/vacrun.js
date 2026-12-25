import { findPath, smooth } from './nav.js?v=49f6089';
import { openCell } from './route.js?v=49f6089';
import { dockNow, thingsOf, LOOP } from './things.js?v=49f6089';
import { cleanedBy, errand, onErrand, atErrand, chewSpots, addJob, messGone } from './jobs.js?v=49f6089';
import { sendable, openNear, youFree } from './ownerday.js?v=49f6089';
import { stashAt } from './peanutschemes.js?v=49f6089';
import { sayText, lineOf } from './texts.js?v=49f6089';
import { VAC_AT } from './ownerwords.js?v=49f6089';
import { grubbyOn } from './grubby.js?v=49f6089';
import { powerOut } from './powercut.js?v=49f6089';
import { dateRand } from './parkwalk.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { go, next } from './peanut/core.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const EPS = 1e-6;
const X = () => TUNE.hands.vac;
const MESS = new Set(['chewed', 'mud']);
const NO_DOOR = () => false;

export function createVacRun(game) {
  if (!game.handsOnOn || !game.ownerDayOn || !game.daily) return null;
  return { state: 'idle', job: null, t: 0, sock: false, ate: false, rode: false, asked: false, wait: false, beepT: 0, perch: null, texts: { sock: false, dog: false } };
}

export const rideDay = date => dateRand(date, 'vacRide')() < TUNE.hands.vac.rideDays;

const runOf = game => (game.ownerDay && game.ownerDay.vacRun) || null;
const live = game => !!runOf(game) && !game.asPeanut && !!game.day && !game.day.ended;
const closed = game => clockHours(game.day) >= TUNE.cozy.jobs.closeAt - EPS;


const SOLID = new WeakMap();
function solidOf(game) {
  let c = SOLID.get(game.solidRects);
  if (!c || c.sight !== game.sightRects) {
    const dock = game.world.things.find(t => t.id === 'robot_vacuum'), r = dock ? dock.w / 2 : 0;
    c = { sight: game.sightRects, rects: game.solidRects.filter(q => !(dock && q[0] <= dock.x && q[2] >= dock.x && q[1] <= dock.z && q[3] >= dock.z))
      .map(q => [q[0] - r, q[1] - r, q[2] + r, q[3] + r]).concat(game.sightRects) };
    SOLID.set(game.solidRects, c);
  }
  return c.rects;
}
function routeOf(game, from, to) {
  const p = findPath(game.grid, from, to, NO_DOOR);
  return p ? smooth(p, solidOf(game)) : null;
}
function messAt(game, job) {
  const s = job.home, [ax, az] = s.at;
  if (job.kind !== 'chewed') return openNear(game, s.at);
  const dx = s.look[0] - ax, dz = s.look[1] - az, l = Math.hypot(dx, dz) || 1, k = Math.min(0.6, l * 0.5);
  return openNear(game, [ax + dx / l * k, az + dz / l * k]);
}
const FROM_DOCK = new WeakMap();
function dockRoute(game, job) {
  if (!FROM_DOCK.has(job)) FROM_DOCK.set(job, routeOf(game, game.vac.out, messAt(game, job)));
  return FROM_DOCK.get(job);
}
const STASH = new WeakMap();
function stashSpot(game) {
  if (STASH.has(game.grid)) return STASH.get(game.grid);
  const g = game.grid, p = stashAt(game.world), out = game.vac.out;
  let best = null;
  for (let r = 0; r <= TUNE.ownerDay.stash.spot + EPS && !best; r += g.cell) {
    for (let k = 0; k < (r ? 16 : 1) && !best; k++) {
      const x = p[0] + Math.cos(k * Math.PI / 8) * r, z = p[1] + Math.sin(k * Math.PI / 8) * r;
      if (openCell(g, x, z) && routeOf(game, out, [x, z])) best = [x, z];
    }
  }
  STASH.set(game.grid, best);
  return best;
}
function sockOut(game) {
  const OD = game.ownerDay, S = OD.sock;
  return OD.stash.items.includes('sock') && S.state !== 'up' && S.state !== 'held';
}

function follow(v, route) {
  v.route = route; v.routeI = 0; v.parked = false;
}
const atEnd = v => !!v.route && v.parked && v.routeI >= v.route.length;


function waitingMess(game, j) {
  return MESS.has(j.kind) && !j.flood && !!j.steps && j.step === 0 && j.state === 'waiting' && j.made !== false && !j.vac && !messGone(j) &&
    j !== game.jobs.held && !!j.home && game.inside.has(j.home.area) && !!dockRoute(game, j);
}

export function vacMessDue(game) {
  const v = game.vac, J = game.jobs, R = runOf(game);
  if (!R || R.state !== 'idle' || !J || !live(game) || !v || !game.on) return null;
  if (v.leg !== -1 || game.on.vacuum || v.back || v.stuck) return null;
  const H = game.ownerDay.house;
  if ((H && H.state === 'stuck') || powerOut(game) || closed(game)) return null;
  for (const j of J.list) if (waitingMess(game, j)) return j;
  return null;
}

export function vacOffers(game) {
  const t = thingsOf(game.world).find(q => q.id === 'vacuum');
  if (!t) return [];
  const s = t.spots[0];
  return [{ key: 'vacMess', ownerDay: true, at: () => s.at, reach: t.reach, sight: true, rank: TUNE.things.rank,
    when: g => !!vacMessDue(g) && youFree(g) }];
}

export function sendVac(game) {
  const R = runOf(game), job = vacMessDue(game), v = game.vac;
  if (!job) return false;
  let route = null, sock = false;
  const at = sockOut(game) ? stashSpot(game) : null;
  if (at) { route = routeOf(game, v.out, at); sock = !!route; }
  if (!route) route = dockRoute(game, job);
  game.on.vacuum = true; v.leg = 0; v.t = 0; v.back = false; v.jam = null; v.stuck = false;
  follow(v, route.map(p => [p[0], p[1]]));
  job.vac = true;
  Object.assign(R, { state: 'going', job, t: 0, sock, ate: false, wait: false, perch: null });
  game.events.push('vac:sent');
  return true;
}


export function stepVacRun(game, dt, from = game.events.length) {
  const R = runOf(game);
  if (!R || R.state === 'idle' || game.asPeanut || !game.day) return;
  if (game.day.ended) { leaveVacRun(game); return; }
  const v = game.vac;
  if (!v.route && !v.back && !v.stuck) { over(game, R); return; }
  if (R.job && R.state !== 'home' && lost(game, R.job)) letMessGo(game, R);
  if (R.state === 'going') going(game, R);
  else if (R.state === 'riding') riding(game, R, dt);
  else if (R.state === 'cleaning') cleaning(game, R, dt);
  else if (R.state === 'jammed') { if ((R.beepT -= dt) <= EPS) { R.beepT += TUNE.ownerDay.house.vac.beepEvery; game.events.push('vac:beep'); } }
  else if (R.state === 'home' && atEnd(v)) { v.route = null; v.parked = false; v.back = true; v.leg = 0; }
}

const lost = (game, job) => job.state !== 'waiting' || job.step !== 0 || !game.jobs || !game.jobs.list.includes(job) || closed(game);

function letMessGo(game, R) {
  R.job.vac = false; R.job = null;
  if (R.state === 'riding') hopOff(game, R);
  if (R.wait) offErrand(game, R);
  if (R.state !== 'jammed') home(game, R);
}

function home(game, R) {
  const v = game.vac, route = routeOf(game, [v.x, v.z], v.out);
  R.state = 'home'; R.t = 0;
  if (route) follow(v, route);
  else { v.route = null; v.parked = false; v.back = true; }
}

function going(game, R) {
  const v = game.vac, d = game.dog, X0 = X();
  if (R.wait) {
    if (atErrand(d, 'ride')) { startRide(game, R); return; }
    if (!onErrand(d, 'ride') || atEnd(v)) offErrand(game, R);
    else { d.thing.x = v.x; d.thing.z = v.z; }
  }
  if (atEnd(v)) {
    if (R.sock && !R.ate) { jam(game, R); return; }
    R.state = 'cleaning'; R.t = 0;
    return;
  }
  const H = game.ownerDay.house;
  if (R.wait || R.asked || R.sock || !v.route || v.routeI < 1 || !rideDay(game.date) || (H && H.wasStuck) || !sendable(game) ||
    Math.hypot(d.x - v.x, d.z - v.z) > X0.rideNear + EPS) return;
  if (!errand(game, 'wanderIn', [v.x, v.z], ahead(v), X0.rideFor, 'ride')) return;
  R.asked = true; R.wait = true;
}
function offErrand(game, R) {
  const d = game.dog;
  R.wait = false;
  if (onErrand(d, 'ride')) go(d, next(d), game);
}
const _ahead = [0, 0];
function ahead(v) { _ahead[0] = v.x + Math.sin(v.heading); _ahead[1] = v.z + Math.cos(v.heading); return _ahead; }

function startRide(game, R) {
  const v = game.vac, d = game.dog;
  R.wait = false; R.rode = true; R.state = 'riding'; R.t = 0;
  R.perch = { x: v.x, z: v.z, y: X().rideY, sit: true };
  d.perch = R.perch;
  follow(v, loopRoute(game, [v.x, v.z]));
  sit(game, R);
  game.events.push('vac:ride');
}
function loopRoute(game, from) {
  let k = 0;
  for (let i = 1; i < LOOP.length; i++) if (Math.hypot(LOOP[i][0] - from[0], LOOP[i][1] - from[1]) < Math.hypot(LOOP[k][0] - from[0], LOOP[k][1] - from[1])) k = i;
  const out = [[from[0], from[1]]];
  let at = from;
  for (let n = 0; n < LOOP.length; n++) {
    const p = LOOP[(k + n) % LOOP.length], leg = routeOf(game, at, p);
    if (!leg) break;
    for (let i = 1; i < leg.length; i++) out.push([leg[i][0], leg[i][1]]);
    at = p;
  }
  return out;
}
function sit(game, R) {
  const v = game.vac, d = game.dog, th = d.thing;
  d.x = v.x; d.z = v.z; d.vx = 0; d.vz = 0; d.heading = v.heading; d.path = null; d.target = null;
  R.perch.x = v.x; R.perch.z = v.z;
  const a = ahead(v);
  th.x = v.x; th.z = v.z; th.lx = a[0]; th.lz = a[1]; th.at = true;
  th.left = Math.max(th.left, X().rideFor);
}

function riding(game, R, dt) {
  const v = game.vac, d = game.dog;
  if (!onErrand(d, 'ride')) { hopOff(game, R); onward(game, R); return; }
  sit(game, R);
  if ((R.t += dt) < X().rideFor - EPS && !atEnd(v)) return;
  hopOff(game, R);
  onward(game, R);
}
function hopOff(game, R) {
  const v = game.vac, d = game.dog, h = X().hop;
  if (d.perch === R.perch) d.perch = null;
  R.perch = null;
  if (R.state === 'riding') R.state = 'going';
  if (!onErrand(d, 'ride')) return;
  const p = openNear(game, [v.x + Math.cos(v.heading) * h, v.z - Math.sin(v.heading) * h]);
  Object.assign(d, { x: p[0], z: p[1], vx: 0, vz: 0, path: null, target: null });
  go(d, next(d), game);
}
function onward(game, R) {
  const v = game.vac;
  if (!R.job) { home(game, R); return; }
  const route = routeOf(game, [v.x, v.z], messAt(game, R.job));
  if (!route) { R.job.vac = false; R.job = null; home(game, R); return; }
  R.state = 'going';
  follow(v, route);
}

function jam(game, R) {
  const OD = game.ownerDay, v = game.vac, i = OD.stash.items.indexOf('sock');
  R.ate = true;
  if (i < 0) { onward(game, R); return; }
  OD.stash.items.splice(i, 1);
  v.stuck = true;
  R.state = 'jammed'; R.beepT = TUNE.ownerDay.house.vac.beepEvery;
  game.events.push('vac:sock');
  if (!R.texts.sock) { R.texts.sock = true; sayText(game, lineOf(game, 'app', VAC_AT.sock)); }
}

export const vacJammed = game => live(game) && runOf(game).state === 'jammed';

export function unjam(game) {
  const R = runOf(game), v = game.vac;
  if (!vacJammed(game)) return false;
  cue(game.owner, 'crouch');
  v.stuck = false;
  sockHome(game);
  game.events.push('vac:freed');
  onward(game, R);
  return true;
}
function sockHome(game) {
  const S = game.ownerDay.sock;
  if (S.state !== 'held' && S.state !== 'up') { S.state = 'back'; S.from = null; }
}

function cleaning(game, R, dt) {
  if ((R.t += dt) < X().cleanFor - EPS) return;
  const job = R.job;
  job.vac = false; R.job = null;
  game.events.push('vac:cleaned');
  cleanedBy(game, job);
  if (grubbyOn(game) && !R.texts.dog) { R.texts.dog = true; sayText(game, lineOf(game, 'app', VAC_AT.dog)); }
  home(game, R);
}

function over(game, R) {
  if (R.state === 'jammed') sockHome(game);
  if (R.job) R.job.vac = false;
  const d = game.dog;
  if (R.perch && d.perch === R.perch) d.perch = null;
  if (onErrand(d, 'ride')) go(d, next(d), game);
  Object.assign(R, { state: 'idle', job: null, t: 0, sock: false, ate: false, wait: false, perch: null });
  const v = game.vac;
  v.route = null; v.parked = false;
}

export function leaveVacRun(game) {
  const R = runOf(game);
  if (!R || R.state === 'idle') return;
  dockNow(game.vac);
  game.on.vacuum = false;
  over(game, R);
}


const SHOT = { run: 3, ride: 2.5, back: 1.2, side: 0.9 };
export function vacHook(game, kind) {
  const R = runOf(game), OD = game.ownerDay, d = game.dog, v = game.vac;
  if (!R || !game.jobs || !game.day || !['run', 'jam', 'ride'].includes(kind)) return;
  leaveVacRun(game);
  const spot = chewSpots(game.world).find(s => s.id === 'cushion');
  let job = game.jobs.list.find(j => j.home === spot && j.state !== 'done');
  if (!job) job = addJob(game, 'chewed', spot);
  job.made = true;
  if (kind === 'jam' && !OD.stash.items.includes('sock')) OD.stash.items.push('sock');
  if (kind !== 'jam' && OD.stash.items.includes('sock')) OD.stash.items.splice(OD.stash.items.indexOf('sock'), 1);
  const was = game.on.vacuum;
  if (was) { dockNow(v); game.on.vacuum = false; }
  if (!sendVac(game)) return;
  Object.assign(d, { onLead: false, loose: false, frenzy: false, want: null, holds: null, zoom: 0 });
  if (game.leadAt === 'dog') game.leadAt = 'hook';
  if (kind === 'jam') {
    const p = v.route[v.route.length - 1];
    v.x = p[0]; v.z = p[1]; v.routeI = v.route.length; v.parked = true;
    jam(game, R);
    const at = openNear(game, [v.x + SHOT.side, v.z - SHOT.back]);
    Object.assign(game.owner, { x: at[0], z: at[1], vx: 0, vz: 0, heading: Math.atan2(v.x - at[0], v.z - at[1]), inBed: false, couch: false });
    return;
  }
  walkOn(v, SHOT.run);
  if (kind !== 'ride') return;
  Object.assign(d, { x: v.x, z: v.z, vx: 0, vz: 0, path: null, target: null });
  go(d, 'roam', game);
  if (!errand(game, 'wanderIn', [v.x, v.z], ahead(v), X().rideFor, 'ride')) return;
  R.asked = true;
  d.thing.at = true;
  startRide(game, R);
  walkOn(v, SHOT.ride);
  sit(game, R);
  R.t = SHOT.ride;
}
function walkOn(v, secs) {
  let left = secs * TUNE.things.vacuumSpeed;
  while (left > 0 && v.routeI < v.route.length) {
    const p = v.route[v.routeI], dx = p[0] - v.x, dz = p[1] - v.z, l = Math.hypot(dx, dz);
    if (l > EPS) v.heading = Math.atan2(dx, dz);
    if (l > left) { v.x += dx / l * left; v.z += dz / l * left; return; }
    v.x = p[0]; v.z = p[1]; v.routeI++; left -= l;
  }
  if (v.routeI >= v.route.length) v.parked = true;
}
