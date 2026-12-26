import { TUNE } from './tune.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { cue, fxSlot } from './react.js?v=0da81a3';
import { atDesk, deskFor } from './work.js?v=0da81a3';
import { thingsOf } from './things.js?v=0da81a3';
import { go, next } from './peanut/core.js?v=0da81a3';
import { react } from './peanut/things.js?v=0da81a3';
import { indoorsAt } from './peanut/needs.js?v=0da81a3';
import { region } from './peanut/escape.js?v=0da81a3';
import { openCell } from './route.js?v=0da81a3';
import { locked } from './checkpoint.js?v=0da81a3';
import { couchFront, couchSeat, sitDown, LAP } from './owner.js?v=0da81a3';

export const MOMENTS_OWNER = ['toy', 'lapCall', 'wiggle', 'kneeHead', 'couchCurl'];
const EPS = 1e-9;
const ROAMING = new Set(['roam', 'follow']);

export function createMoments(game) {
  const seen = {}, t = {};
  for (const id of MOMENTS_OWNER) { seen[id] = false; t[id] = 0; }
  const m = { seen, t, going: null, goT: 0, back: [0, 0, 0], hold: null, leash: false, wasOn: false, dent: null, out: [] };
  game.moments = m;
  if (game.day) game.day.stats.moments = seen;
  if (game.dog) game.dog.moment = null;
  if (game.owner) { game.owner.handOn = false; game.owner.marks = { knee: false, fur: false }; }
  return m;
}

export function stepMoments(game, dt) {
  const m = game.moments;
  if (!m) return [];
  const out = m.out;
  out.length = 0;
  const d = game.dog, o = game.owner, day = game.day;
  if (!d || !o || !day || day.ended || game.asPeanut || d.player || locked(game)) return out;
  const T = TUNE.moments, strong = !!game.bond && game.bond.v >= T.bond - EPS, push = e => { game.events.push(e); out.push(e); };
  holding(game, m, d, o);
  going(game, m, d, o, strong, push, dt);
  if (d.onLead && !m.wasOn) m.leash = true;
  if (!d.onLead || !indoorsAt(game, d.x, d.z)) m.leash = false;
  m.wasOn = d.onLead;
  if (!strong) { for (const id of MOMENTS_OWNER) m.t[id] = 0; return out; }
  const call = !!game.work && game.work.now === 'call', hour = clockHours(day), th = d.thing;
  const lap = o.couch === 'sit' && d.state === 'lap' && !!th && th.at;
  const desk = atDesk(game) && d.state === 'wanderIn' && !!th && th.id === 'computer' && th.at;
  wait(m, 'lapCall', call && (lap || (desk && d.moment !== 'kneeHead')) && d.moment !== 'lapCall', dt);
  wait(m, 'couchCurl', !call && lap && !d.moment, dt);
  wait(m, 'kneeHead', !call && desk && !d.moment && !m.going, dt);
  wait(m, 'toy', hour >= T.toyFrom - EPS && toyReady(game, d, o, T) && !m.going, dt);
  if (!m.seen.wiggle && m.leash && !d.frenzy && d.z > front(game).cz && Math.hypot(d.x - front(game).cx, d.z - front(game).cz) <= T.wiggleNear) wiggle(game, m, d, o, push);
  if (m.t.lapCall >= T.lapAfter - EPS) lapCall(game, m, d, o, push);
  if (m.t.couchCurl >= T.couchAfter - EPS) couchCurl(game, m, d, o, push);
  if (m.t.kneeHead >= T.kneeAfter - EPS) kneeGo(game, m, d, o);
  if (m.t.toy >= T.toyAfter - EPS) { m.t.toy = 0; d.thing.ball = game.ball; if (react(d, game, 'fetch')) m.going = 'toy'; }
  return out;
}

function wait(m, id, ok, dt) { m.t[id] = !m.seen[id] && ok ? m.t[id] + dt : 0; }
function seen(m, id, push) { m.seen[id] = true; m.t[id] = 0; push('moment:' + id); }

function toyReady(game, d, o, T) {
  const b = game.ball;
  if (d.want || !ROAMING.has(d.state) || d.onLead || d.loose || d.frenzy || !b || b.state !== 'lying') return false;
  if (o.inBed || o.couch || o.swimming || game.use || Math.hypot(d.x - o.x, d.z - o.z) > T.toyNear) return false;
  if (Math.hypot(b.x - o.x, b.z - o.z) < T.toyAway) return false;
  return region(game, o.x, o.z) === 'home' && region(game, b.x, b.z) === 'home' && region(game, d.x, d.z) === 'home';
}

function going(game, m, d, o, strong, push, dt = 0) {
  const T = TUNE.moments;
  if (m.going === 'toy' && d.state !== 'fetch') {
    m.going = null;
    const b = game.ball;
    if (strong && b && b.state === 'lying' && Math.hypot(b.x - o.x, b.z - o.z) <= T.toyDrop + EPS) {
      go(d, 'content', game);
      cue(d, 'gift');
      d.cue.lx = o.x; d.cue.lz = o.z;
      if (!o.couch && !o.inBed) cue(o, 'ruffle');
      seen(m, 'toy', push);
    }
  } else if (m.going === 'kneeHead') {
    if (d.state !== 'wanderIn' || !atDesk(game)) { m.going = null; d.moment = null; }
    else if (!d.thing.at && (m.goT += dt) >= T.kneeWalk - EPS) back(game, m, d);
    else if (d.thing.at) {
      m.going = null; m.hold = 'wanderIn';
      if (!strong) { d.moment = null; return; }
      d.moment = 'kneeHead';
      o.handOn = true; o.marks.knee = true;
      seen(m, 'kneeHead', push);
    }
  }
}

function holding(game, m, d, o) {
  if (!d.moment || m.going) return;
  const desk = atDesk(game);
  if (d.state !== m.hold || (d.moment === 'kneeHead' && !desk)) {
    if (d.moment === 'kneeHead' && d.state === m.hold) go(d, next(d), game);
    d.moment = null; m.hold = null; o.handOn = false;
    return;
  }
  if (d.moment === 'lapCall' && d.state === 'wanderIn' && desk) d.thing.left = Math.max(d.thing.left, TUNE.moments.dozeHold);
}

function wiggle(game, m, d, o, push) {
  const T = TUNE.moments;
  cue(d, 'wiggle');
  cue(o, 'laugh');
  for (let i = 0; i < T.scuffs; i++) {
    const a = d.heading + i * 2 * Math.PI / T.scuffs, s = fxSlot(game.fx, 'scuffs');
    s.on = true; s.x = d.x + Math.sin(a) * T.scuffR; s.z = d.z + Math.cos(a) * T.scuffR; s.a = a;
  }
  m.leash = false;
  seen(m, 'wiggle', push);
}

function lapCall(game, m, d, o, push) {
  m.hold = d.state;
  d.moment = 'lapCall';
  if (d.state === 'lap') { o.handOn = true; o.marks.fur = true; }
  else { o.handOn = false; cue(o, 'aww'); }
  seen(m, 'lapCall', push);
}

function couchCurl(game, m, d, o, push) {
  m.hold = 'lap';
  d.moment = 'couchCurl';
  o.handOn = true;
  m.dent = { x: d.thing.lapX, z: d.thing.lapZ };
  seen(m, 'couchCurl', push);
}

function kneeGo(game, m, d, o) {
  const T = TUNE.moments, th = d.thing, h = o.heading || 0, rx = Math.cos(h), rz = -Math.sin(h);
  m.t.kneeHead = 0;
  let side = Math.sign((th.x - o.x) * rx + (th.z - o.z) * rz) || 1;
  if (!openCell(game.grid, o.x + rx * side * T.kneeGap, o.z + rz * side * T.kneeGap)) side = -side;
  const x = o.x + rx * side * T.kneeGap, z = o.z + rz * side * T.kneeGap;
  if (!openCell(game.grid, x, z)) return;
  m.back[0] = th.x; m.back[1] = th.z; m.back[2] = th.left;
  th.x = x; th.z = z; th.lx = o.x; th.lz = o.z; th.at = false; th.left = T.kneeFor;
  go(d, 'wanderIn', game);
  m.going = 'kneeHead'; m.goT = 0;
}

function back(game, m, d) {
  const th = d.thing;
  m.going = null; d.moment = null;
  th.x = m.back[0]; th.z = m.back[1]; th.left = m.back[2]; th.at = false;
  go(d, 'wanderIn', game);
}

const FRONT = new WeakMap();
function front(game) {
  let f = FRONT.get(game.doors);
  if (!f) { f = game.doors.find(q => q.manual && q.exitTo === 'frontyard'); FRONT.set(game.doors, f); }
  return f;
}


export function startMoment(game, id, where = '') {
  if (!MOMENTS_OWNER.includes(id) || !game.moments) return false;
  const m = game.moments, d = game.dog, o = game.owner, T = TUNE.moments, push = e => game.events.push(e);
  if (game.bond) game.bond.v = Math.max(game.bond.v, T.bond);
  m.seen[id] = false;
  const things = thingsOf(game.world), th = d.thing;
  const place = (x, z, state) => { Object.assign(d, { x, z, vx: 0, vz: 0, path: null, target: null, onLead: false, loose: false }); go(d, state, game); };
  if (id === 'couchCurl' || (id === 'lapCall' && where !== 'desk' && !atDesk(game))) {
    sitDown(o);
    const seat = couchSeat(o.seat), f = couchFront(o.seat);
    Object.assign(th, { id: 'couch', x: f[0], z: f[1], lapX: seat[0] + LAP, lapZ: seat[1], lx: seat[0], lz: seat[1], at: true, left: 1, wind: 0 });
    place(f[0], f[1], 'lap');
    d.thing.at = true;
    d.heading = Math.atan2(seat[0] - th.lapX, 0);
    return (id === 'couchCurl' ? couchCurl : lapCall)(game, m, d, o, push), true;
  }
  if (id === 'kneeHead' || id === 'lapCall') {
    const spot = things.find(t => t.id === 'computer').spots.find(s => s.desk === deskFor(game.world, game.who).id);
    Object.assign(o, { x: spot.at[0], z: spot.at[1], vx: 0, vz: 0, inBed: false, couch: false });
    o.heading = Math.atan2(spot.look[0] - o.x, spot.look[1] - o.z);
    const comp = things.find(t => t.id === 'computer');
    game.use = { id: 'computer', thing: comp, spot, t: 0, x: o.x, z: o.z, working: true, callT: 99 };
    Object.assign(th, { id: 'computer', x: spot.rest[0], z: spot.rest[1], lx: o.x, lz: o.z, at: true, left: TUNE.work.settleFor, wind: 0 });
    place(spot.rest[0], spot.rest[1], 'wanderIn');
    d.thing.at = true;
    if (id === 'lapCall') return lapCall(game, m, d, o, push), true;
    kneeGo(game, m, d, o);
    const k = d.thing;
    Object.assign(d, { x: k.x, z: k.z, heading: Math.atan2(o.x - k.x, o.z - k.z) });
    k.at = true;
    going(game, m, d, o, true, push);
    return true;
  }
  if (id === 'wiggle') {
    const f = front(game);
    Object.assign(o, { x: f.cx, z: f.cz + 0.9, vx: 0, vz: 0, inBed: false, couch: false, heading: Math.PI });
    Object.assign(d, { x: f.cx + 0.4, z: f.cz + 0.5, vx: 0, vz: 0, path: null, onLead: true, loose: false, heading: Math.PI });
    go(d, 'follow', game);
    game.leadAt = 'dog';
    return wiggle(game, m, d, o, push), true;
  }
  Object.assign(o, { inBed: false, couch: false });
  const hx = Math.sin(o.heading || 0), hz = Math.cos(o.heading || 0);
  Object.assign(game.ball, { x: o.x + hx * 0.55, z: o.z + hz * 0.55, y: 0, state: 'lying', px: null, pz: null });
  Object.assign(d, { x: o.x + hx * 0.85, z: o.z + hz * 0.85, vx: 0, vz: 0, path: null, onLead: false, heading: Math.atan2(-hx, -hz) });
  game.leadAt = game.leadAt === 'dog' ? 'hand' : game.leadAt;
  m.going = 'toy';
  go(d, 'roam', game);
  going(game, m, d, o, true, push);
  return true;
}
