import { note } from './ownerday.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { go, next } from './peanut/core.js?v=dc17f8a';
import { setOff } from './peanut/social.js?v=dc17f8a';
import { createPerson, addPerson, dropPerson, WHO } from './people.js?v=dc17f8a';
import { neighbourLayout } from './neighbours.js?v=dc17f8a';
import { los, inRect } from './geom.js?v=dc17f8a';
import { locked } from './checkpoint.js?v=dc17f8a';
import { setSurging, surging } from './bikesurge.js?v=dc17f8a';
import { tryWrap, endWrap, wrapHook, streetLights } from './catwrap.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const EPS = 1e-6;
const STREET = new Set(['footpath', 'verge', 'street']);
const SIDE = new Set(['footpath', 'verge']);
const NONE = [];
const AT = new WeakMap();
const fresh = game => ({ armed: bothHome(game), walking: false, keep: false, streetT: 0, rung: false, proxy: { x: 0, z: 0 }, phase: 'sit', t: 0 });
const at = (game, W) => { let s = AT.get(W); if (!s) AT.set(W, s = fresh(game)); return s; };
const past = (game, b) => !!b && Number.isFinite(game.fence) && b.z < game.fence;
const bothHome = game => !past(game, game.dog) && !past(game, game.owner);
const walkOf = game => (game.ownerDay && game.ownerDay.walk) || null;

export function createWalkDay(game) {
  const W = { outing: 0, ranWith: 0, long: false, bike: { due: null, rider: null, state: 'done' }, cat: { due: null, at: null, state: 'done' } };
  AT.set(W, fresh(game));
  return W;
}

export const outingOf = game => (game.ownerDay && game.ownerDay.walk ? game.ownerDay.walk.outing : 0);

export function streetPicks(date, outing) {
  const T = TUNE.ownerDay.street;
  const pick = (kind, U) => {
    const r = dateRand(date, 'street:' + kind + ':' + outing);
    return r() < U.odds ? Math.round((U.after[0] + r() * (U.after[1] - U.after[0])) * 100) / 100 : null;
  };
  return { bike: pick('bike', T.bike), cat: pick('cat', T.cat) };
}

export const riderOf = game => { const W = walkOf(game); return W && W.bike.state === 'on' ? W.bike.rider : null; };

const CAT = { x: 0, y: 0, z: 0, phase: 'sit' };
export function streetCat(game) {
  const W = walkOf(game), C = W && W.cat;
  if (!C || C.state !== 'on' || !C.at) return null;
  CAT.x = C.at[0]; CAT.y = C.at[1]; CAT.z = C.at[2]; CAT.phase = at(game, W).phase;
  return CAT;
}

export function stepWalkDay(game, dt, from = 0) {
  const OD = game.ownerDay, W = OD && OD.walk, d = game.dog;
  if (!W || game.asPeanut || d.player) return;
  const s = at(game, W);
  if (bothHome(game)) { s.armed = true; s.walking = false; if (!d.onLead) s.keep = false; }
  else if (s.armed && past(game, d)) {
    s.armed = false;
    s.walking = d.onLead && !d.loose;
    if (s.walking && !s.keep) begin(game, W, s);
    s.keep = false;
  }
  street(game, W, s, dt, from);
  if (!s.walking || W.long || !game.day || game.day.ended || game.fading || !d.onLead || d.loose) return;
  const f = game.fenceDog, R = TUNE.ownerDay.route;
  if (!f || Math.hypot(d.x - f.x, d.z - f.z) > R.near + EPS) return;
  if ((W.ranWith += dt) < R.runFor - EPS) return;
  W.long = true;
  d.zoom = Math.max(0, d.zoom - R.calm);
  cue(d, 'wiggle');
  game.events.push('friend:run');
  if (game.park) game.park.longWarn = true;
  if (!OD.log.some(l => l.kind === 'longWay')) note(game, 'longWay');
}

function begin(game, W, s) {
  W.outing++; W.ranWith = 0; W.long = false;
  endBike(game, W, s); endCat(game, W, s);
  const p = streetPicks(game.date, W.outing);
  Object.assign(W.bike, { due: p.bike, rider: null, state: p.bike === null ? 'done' : 'due' });
  Object.assign(W.cat, { due: p.cat, at: null, state: p.cat === null ? 'done' : 'due' });
  s.streetT = 0;
}

export function leaveWalkDay(game) {
  const W = walkOf(game), d = game.dog;
  if (!W) return;
  if (!W.long) W.ranWith = 0;
  const s = at(game, W);
  endBike(game, W, s);
  endCat(game, W, s);
  endWrap(game);
  if (s.walking && bothHome(game) && d.onLead && !d.loose) s.keep = true;
}


const pulled = (ev, from) => { for (let i = from; i < ev.length; i++) if (ev[i] === 'pull') return true; return false; };
const WITH = new Set(['follow', 'plant', 'lookback']);
const free = game => {
  const d = game.dog;
  return d.onLead && !d.loose && !d.frenzy && WITH.has(d.state) && !(game.park && game.park.on) && !game.fading && !locked(game);
};
const onStreet = game => STREET.has(game.room) && !inRect(game.owner.x, game.owner.z, game.street.park);

function street(game, W, s, dt, from) {
  const B = W.bike, C = W.cat, pull = pulled(game.events, from);
  if (B.state === 'on') riding(game, W, s, pull);
  if (C.state === 'on') catAbout(game, W, s, dt, pull);
  if (!s.walking || !game.day || game.day.ended || !game.street || !onStreet(game)) return;
  s.streetT += dt;
  if (B.state === 'on' || C.state === 'on' || !SIDE.has(game.room) || !free(game)) return;
  if (B.state === 'due' && s.streetT >= B.due - EPS) startBike(game, W, s);
  else if (C.state === 'due' && s.streetT >= C.due - EPS) startCat(game, W, s);
}

function startBike(game, W, s) {
  const T = TUNE.ownerDay.street.bike, road = game.street.road, z = road[3] - T.lane;
  const p = createPerson({ id: 'cyclist', name: WHO.cyclist, kind: 'cyclist', look: 'cyclist', x: road[0], z, path: [[road[0], z], [road[2], z]], riding: 'bike' });
  p.apart = true;
  p.speed = T.speed; p.pace = T.speed;
  p.heading = Math.PI / 2;
  addPerson(game, p);
  W.bike.rider = p; W.bike.state = 'on';
  s.rung = false;
}

function riding(game, W, s, pull) {
  const T = TUNE.ownerDay.street.bike, p = W.bike.rider, o = game.owner, d = game.dog, end = p && p.line ? p.line[p.line.length - 1] : null;
  if (!p || !game.cast.includes(p) || !end || Math.hypot(end[0] - p.x, end[1] - p.z) <= T.there) { endBike(game, W, s); return; }
  const kerb = kerbLine(game);
  if (surging(W)) {
    if (d.state !== 'rush' || d.rushAt !== s.proxy) stopSurge(game, W, s, pull);
    else {
      s.proxy.x = p.x; s.proxy.z = kerb;
      if (pull || d.stateT >= T.giveUp - EPS || d.z <= kerb + EPS) { stopSurge(game, W, s, pull); return; }
    }
  }
  if (s.rung || Math.hypot(p.x - o.x, p.z - o.z) > T.bell + EPS) return;
  s.rung = true;
  game.events.push('bike:bell');
  if (!free(game)) return;
  s.proxy.x = p.x; s.proxy.z = kerb;
  setOff(d, game, s.proxy);
  setSurging(W, true);
  if (!game.ownerDay.log.some(l => l.kind === 'bike')) note(game, 'bike');
}

function stopSurge(game, W, s, pulled = false) {
  const d = game.dog;
  if (!surging(W) && d.rushAt !== s.proxy) return;
  if (pulled && surging(W)) game.events.push('bike:held');
  setSurging(W, false);
  if (d.rushAt === s.proxy) {
    d.rushAt = null; d.strain = false;
    if (d.state === 'rush') go(d, next(d), game);
  }
  const way = Math.sign(game.street.road[3] - game.street.road[1]);
  if (d.vz * way < 0) d.vz = 0;
}
const kerbLine = game => game.street.road[3] + TUNE.ownerDay.street.bike.kerb;

function endBike(game, W, s) {
  const B = W.bike;
  stopSurge(game, W, s);
  if (B.state !== 'on') return;
  if (B.rider && game.cast && game.cast.includes(B.rider)) dropPerson(game, B.rider);
  B.rider = null; B.state = 'done';
}

function startCat(game, W, s) {
  const spot = catSpot(game);
  if (!spot) return;
  const d = game.dog, C = W.cat;
  C.at = [spot[0], spot[1], spot[2]]; C.state = 'on';
  s.phase = 'sit'; s.t = 0;
  d.lockOn = { x: spot[0], z: spot[2], pull: TUNE.park.pull.cat };
  go(d, 'stare', game);
  game.events.push('street:cat');
  if (!game.ownerDay.log.some(l => l.kind === 'streetCat')) note(game, 'streetCat');
}

function catAbout(game, W, s, dt, pull) {
  const T = TUNE.ownerDay.street.cat, C = W.cat, d = game.dog, o = game.owner, [x, , z] = C.at;
  if (s.phase === 'sit' && tryWrap(game, W, C.at)) return;
  if (d.state === 'stare') {
    if (pull && !game.catWrap) { go(d, next(d), game); game.events.push('street:moveOn'); }
    return;
  }
  if (game.catWrap) return;
  s.t += dt;
  if (s.phase === 'sit') {
    if (Math.hypot(x - o.x, z - o.z) <= T.see + EPS || Math.hypot(x - d.x, z - d.z) <= T.see + EPS) return;
    s.phase = 'off'; s.t = 0;
    game.events.push('street:catGone');
    return;
  }
  if (s.t >= T.drop - EPS) C.state = 'done';
}

function endCat(game, W, s) {
  const C = W.cat, d = game.dog;
  if (C.state !== 'on') return;
  if (d.state === 'stare') go(d, next(d), game);
  C.state = 'done'; s.phase = 'sit'; s.t = 0;
}

function ahead(o) {
  const t = TUNE.ownerDay.street.cat.turned;
  if (Math.abs(o.vx || 0) > t) return Math.sign(o.vx);
  const sx = Math.sin(o.heading || 0);
  return Math.abs(sx) > t ? Math.sign(sx) : 0;
}

const SPOT = [0, 0, 0], FIND = { game: null, dir: 0, r: Infinity };
function catSpot(game) {
  const dir = ahead(game.owner), T = TUNE.ownerDay.street.cat;
  if (!dir) return null;
  const L = neighbourLayout(game.world), wall = L.east.wall, sl = L.west.slats, p = L.perch;
  FIND.game = game; FIND.dir = dir; FIND.r = Infinity;
  consider(p[0], p[1], p[2], wall.rect[1] - T.front);
  for (let k = T.step; k <= T.see + EPS; k += T.step) consider(Math.min(sl.x1 - T.edge, Math.max(sl.x0 + T.edge, game.owner.x + dir * k)), sl.h, sl.z, sl.z - T.front);
  FIND.game = null;
  return FIND.r < Infinity ? SPOT : null;
}
function consider(x, y, z, face) {
  const game = FIND.game, o = game.owner, d = game.dog, sight = game.sightRects || NONE, r = Math.hypot(x - o.x, z - o.z);
  if ((x - o.x) * FIND.dir <= EPS || r > TUNE.ownerDay.street.cat.see + EPS || r >= FIND.r) return;
  if (!los(o.x, o.z, x, face, sight) || !los(d.x, d.z, x, face, sight)) return;
  SPOT[0] = x; SPOT[1] = y; SPOT[2] = z; FIND.r = r;
}


const LOCK_ZOOM = 60;

export function walkHook(game, arg) {
  const OD = game.ownerDay, W = OD && OD.walk, d = game.dog, o = game.owner, f = game.fenceDog;
  if (!W || !game.street || !game.street.footpath || !['long', 'bike', 'cat', 'lock', 'wrap', 'twice'].includes(arg)) return;
  if ((arg === 'long' || arg === 'lock') && !f) return;
  const s = at(game, W), foot = game.street.footpath, west = -Math.PI / 2, L = neighbourLayout(game.world);
  const wrap = arg === 'wrap' || arg === 'twice', light = wrap ? streetLights(game.world).find(p => p[0] < L.west.slats.x1) : null;
  const x = arg === 'long' || arg === 'lock' ? (f.run[0] + f.run[1]) / 2 : arg === 'cat' ? L.west.slats.x1 + 0.2 : wrap ? light[0] + 1 : (game.world.doors.find(q => q.id === 'gate') || { a: 5, b: 5 }).b - 0.75;
  Object.assign(o, { x: x + 0.9, z: foot[1] + (foot[3] - foot[1]) * 0.35, vx: 0, vz: 0, heading: west, inBed: false, couch: false, ground: false });
  Object.assign(d, { x, z: foot[3] - 0.4, vx: 0, vz: 0, heading: west, path: null, target: null, onLead: true, loose: false, want: null, holds: null });
  game.leadAt = 'dog';
  if (f && (arg === 'long' || arg === 'lock')) Object.assign(f, { x: d.x, vx: 0, face: 1 });
  if (arg === 'lock') { o.x = x + 1.6; f.lockSpent = false; d.zoom = Math.max(d.zoom, LOCK_ZOOM); }
  if (!s.walking) begin(game, W, s);
  s.armed = false; s.walking = true; s.keep = false;
  if (d.state !== 'follow') go(d, next(d), game);
  if (arg === 'long') { W.ranWith = TUNE.ownerDay.route.runFor; return; }
  if (arg === 'lock') return;
  if (arg === 'bike') {
    endBike(game, W, s);
    startBike(game, W, s);
    const p = W.bike.rider;
    const dz = p.z - o.z, r = TUNE.ownerDay.street.bike.bell - 0.05;
    p.x = o.x - Math.sqrt(Math.max(0, r * r - dz * dz));
    return;
  }
  endCat(game, W, s);
  startCat(game, W, s);
  if (wrap && W.cat.state === 'on') { d.stateT = TUNE.wishCat.wrap.after; wrapHook(game, W, W.cat.at, arg === 'twice'); }
}
