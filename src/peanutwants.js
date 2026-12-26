import { TUNE } from './tune.js?v=f075809';
import { clockHours } from './day.js?v=f075809';
import { cue, crumbsAt, scuffsAt, TOYS, gateZ } from './react.js?v=f075809';
import { atDesk, deskFor } from './work.js?v=f075809';
import { go, wrap } from './peanut/core.js?v=f075809';
import { easeAngle } from './ease.js?v=f075809';
import { atHome } from './peanut/player.js?v=f075809';
import { couchFront, couchSeat, LAP } from './owner.js?v=f075809';
import { moodDoes, askPlay } from './ownermood.js?v=f075809';
import { HINTS, SAY, fillWho } from './peanutwords.js?v=f075809';
import { tableSpot, swimmerIn } from './peanut/home.js?v=f075809';
import { grubbyOn } from './grubby.js?v=f075809';
import { inRect } from './geom.js?v=f075809';
import { uproarLevel } from './parkuproar.js?v=f075809';

export const HER_WANTS = ['breakfast', 'walk', 'cat', 'lap', 'bed', 'bin', 'couch', 'toy', 'offComputer', 'hide'];
const MORNING = new Set(['bed', 'letIn', 'coffee', 'grab', 'clip', 'out']);
const EATING = new Set(['breakfast', 'puzzle']);
const LOOSE = new Set(['lying', 'rolling']);
const EPS = 1e-9;
const NONE = [];
const CUSHION = 0.4;

export function createWants() {
  const got = {}, rest = {}, came = {};
  for (const id of HER_WANTS) { got[id] = false; rest[id] = 0; came[id] = false; }
  return { up: null, got, rest, came, gapT: 0, nag: 0, out: [], thrown: false, noT: 0, lapT: 0, inLap: false, look: [0, 0], whineAt: -Infinity,
    voice: 0, toyAt: -Infinity, hinted: false, hint: null, hintText: null, ask: null };
}

export function stepHerWants(game, dt) {
  const P = game.asPeanut, W = P && P.wants;
  if (!W) return NONE;
  const out = W.out, d = game.dog, A = TUNE.asPeanut.wants, ev = game.events, n0 = ev.length;
  out.length = 0;
  if (!game.day || game.day.ended) { if (W.up) end(W, d, 0); d.wantTick = 0; W.ask = null; d.asking = false; P.buttons.ask = false; return out; }
  if (d.wantTick > 0) d.wantTick = Math.max(0, d.wantTick - dt);
  hint(game, W, A);
  if (W.gapT > 0) W.gapT -= dt;
  if (W.noT > 0) W.noT -= dt;
  for (const id of HER_WANTS) if (W.rest[id] > 0) W.rest[id] -= dt;
  if (ev.includes('thrown') || ev.includes('kicked')) W.thrown = true;
  nags(game, P, W, A, dt);
  lap(game, P, W, A, dt);
  if (EATING.has(d.state) && game.meal.which !== 'dinner') P.ate = true;
  for (const id of HER_WANTS) if (!W.got[id] && W.came[id] && gotNow(game, P, W, id, ev)) got(game, P, W, id);
  if (!W.up && W.gapT <= 0) {
    for (const id of HER_WANTS) if (!W.got[id] && !(W.rest[id] > 0) && due(game, P, W, id)) { comeUp(game, W, d, id); break; }
  }
  const u = W.up;
  if (u && u.fresh) { u.fresh = false; W.came[u.id] = true; turn(game, d, u.id); ev.push('herwant:' + u.id); }
  else if (u) {
    if (!d.want) end(W, d, A.gap);
    else if (!u.forced && !due(game, P, W, u.id)) end(W, d, A.gap);
    else {
      u.t += dt;
      d.want.t = u.t;
      if (u.t >= A.bubbleAfter - EPS) d.want.urgent = true;
      if ((u.whineT -= dt) <= 0) { u.whineT = A.whineEvery; turn(game, d, u.id); ev.push('herwhine'); }
      if (u.t >= A.giveUp - EPS) { W.rest[u.id] = A.again; end(W, d, A.gap); }
    }
  }
  ask(game, P, W, A, d, ev, dt);
  for (let i = n0; i < ev.length; i++) out.push(ev[i]);
  return out;
}

export function wantNow(game, id) {
  const P = game.asPeanut, W = P && P.wants;
  if (!W || W.up || W.got[id] || !HER_WANTS.includes(id)) return false;
  comeUp(game, W, game.dog, id);
  W.up.forced = true;
  return true;
}

export function wantsScore(game) {
  const W = game.asPeanut && game.asPeanut.wants;
  return { got: W ? HER_WANTS.filter(id => W.got[id]) : [], of: HER_WANTS.length };
}

function comeUp(game, W, d, id) {
  const A = TUNE.asPeanut.wants;
  W.up = { id, t: 0, whineT: A.whineEvery, fresh: true };
  d.want = { kind: id, t: 0, at: false, urgent: A.bubbleAfter <= 0, whined: true };
  if (!W.hinted && !W.hint) W.hint = id;
}
function hint(game, W, A) {
  if (!W.hint || game.msg.left > 0) return;
  game.msg.text = W.hintText = fillWho(HINTS[W.hint], game.who); game.msg.left = A.hintFor;
  W.hint = null; W.hinted = true;
}
function end(W, d, gap) {
  W.up = null; W.gapT = gap;
  W.hint = null;
  if (d.want && HER_WANTS.includes(d.want.kind)) d.want = null;
}
function turn(game, d, id) {
  const q = d.cue, at = where(game, id);
  if (!at || (q && q.kind && q.kind !== 'stare' && q.t < q.dur)) return;
  cue(d, 'stare');
  d.cue.lx = at[0]; d.cue.lz = at[1];
}
const SPOT = [0, 0];
export function wantSpot(game) {
  const W = game.asPeanut && game.asPeanut.wants;
  return W && W.up ? where(game, W.up.id, SPOT) : null;
}
function where(game, id, L = game.asPeanut.wants.look) {
  const P = game.asPeanut, w = game.world, o = game.owner;
  switch (id) {
    case 'breakfast': L[0] = game.meal.x; L[1] = game.meal.z; return L;
    case 'walk': L[0] = P.door.cx; L[1] = P.door.cz; return L;
    case 'cat': { const c = game.calls && game.calls.list.cat; if (!c || !Number.isFinite(c.x)) return null; L[0] = c.x; L[1] = c.z; return L; }
    case 'lap': case 'offComputer': L[0] = o.x; L[1] = o.z; return L;
    case 'bed': L[0] = w.bed.x; L[1] = w.bed.z; return L;
    case 'couch': L[0] = w.couch.x; L[1] = w.couch.z; return L;
    case 'bin': { const b = P.chaos.wrecks.find(q => q.what === 'bin'); L[0] = b.x; L[1] = b.z; return L; }
    case 'toy': { const t = toyAt(game, P); if (!t) return null; L[0] = t.x; L[1] = t.z; return L; }
    case 'hide': { const t = tableSpot(game.world); if (!t) return null; L[0] = t.x; L[1] = t.z; return L; }
  }
  return null;
}
function toyAt(game, P) {
  const d = game.dog, w = game.walk, pb = game.parkBall;
  let best = null, bd = Infinity;
  const near = q => { const r = Math.hypot(q.x - d.x, q.z - d.z); if (r < bd) { bd = r; best = q; } };
  for (const q of P.chaos.items) if (TOYS.has(q.what) && (q.state === 'home' || q.state === 'lying')) near(q);
  if (w && w.sticks) for (const s of w.sticks) if (s.at === 'ground') near(s);
  if (pb && pb.state === 'lying') near(pb);
  if (atHome(game, d.x, d.z) && game.ball) return game.ball;
  return best;
}

export const chased = (game, P = game.asPeanut) => !!game.parkChaosOn && !!P && (!!(P.brain && P.brain.getaway) || uproarLevel(game) > 0);

function due(game, P, W, id) {
  if (W.got[id] || chased(game, P)) return false;
  const A = TUNE.asPeanut.wants, b = P.brain, d = game.dog, o = game.owner, hour = clockHours(game.day);
  const home = b.phase === 'home' && atHome(game, d.x, d.z) && !d.onLead && !d.loose;
  switch (id) {
    case 'breakfast': return home && !P.ate && (!P.meal.done || (game.meal.down && game.meal.left > 0));
    case 'walk': return MORNING.has(b.phase) && hour >= A.from.walk - EPS;
    case 'cat': { const c = game.calls && game.calls.list.cat; return home && !!c && c.on && (c.phase === 'walk' || c.phase === 'sit'); }
    case 'lap': return home && o.couch === 'sit' && moodDoes(game) === 'couch';
    case 'bed': return home && hour >= A.from.bed - EPS && !o.inBed;
    case 'bin': { const w = P.chaos.wrecks.find(q => q.what === 'bin'); return home && hour >= A.from.bin - EPS && !!w && !w.done; }
    case 'couch': return home && hour >= A.from.couch - EPS && o.couch !== 'sit';
    case 'toy': return (b.phase === 'go' && b.leg === 'park' && !!toyAt(game, P)) || (home && hour >= A.from.toy - EPS);
    case 'offComputer': return home && atDesk(game) && !(b.offT > 0);
    case 'hide': return home && swimmerIn(game) && !!tableSpot(game.world);
  }
  return false;
}

function gotNow(game, P, W, id, ev) {
  const d = game.dog, b = P.brain;
  switch (id) {
    case 'breakfast': return EATING.has(d.state) && game.meal.which !== 'dinner';
    case 'walk': return b.phase === 'go' && d.z < gateZ(game);
    case 'cat': return ev.includes('calls:hiss') || ev.includes('chase:cat');
    case 'lap': return d.state === 'lap' && !!d.thing && !!d.thing.at && d.thing.who === 'him';
    case 'bed': return d.state === 'bedJump';
    case 'bin': return ev.includes('wreck:bin');
    case 'couch': return ev.includes('wreck:couch') || ev.includes('hop:couch');
    case 'toy': {
      if ((P.carry && TOYS.has(P.carry.what)) || TOYS.has(d.carry) || ev.includes('tug:won:toy')) return true;
      const ball = game.ball;
      return W.thrown && !!ball && LOOSE.has(ball.state) && Math.hypot(ball.x - d.x, ball.z - d.z) <= TUNE.asPeanut.wants.toyReach;
    }
    case 'offComputer': return !!W.pulled;
    case 'hide': { const t = tableSpot(game.world); return swimmerIn(game) && !!t && Math.hypot(d.x - t.x, d.z - t.z) <= TUNE.asPeanut.wants.hideReach; }
  }
  return false;
}

function got(game, P, W, id) {
  const d = game.dog, o = game.owner;
  W.got[id] = true;
  if (W.up && W.up.id === id) end(W, d, TUNE.asPeanut.wants.gap);
  W.pulled = false;
  cue(d, 'wiggle');
  d.wantTick = TUNE.asPeanut.wants.tick;
  switch (id) {
    case 'bed': case 'cat': scuffsAt(game, d); break;
    case 'breakfast': crumbsAt(game, d); break;
    case 'lap': if (o.marks) o.marks.fur = true; break;
    case 'offComputer': if (o.marks) o.marks.knee = true; break;
    case 'couch': {
      const c = game.world.couch;
      if (game.moments) game.moments.dent = { x: Math.max(c.x - c.w / 2 + CUSHION, Math.min(d.x, c.x + c.w / 2 - CUSHION)), z: c.z };
      break;
    }
  }
  game.events.push('got:' + id);
}

function nags(game, P, W, A, dt) {
  const b = P.brain, d = game.dog, ev = game.events;
  W.pulled = false;
  if (b.offT > 0) b.offT -= dt;
  const C = P.chaos, n = C.stolen + C.wrecked + C.chased, was = W.chaosN;
  W.chaosN = n;
  if (!atDesk(game) || b.phase !== 'home') { W.nag = 0; return; }
  W.nag = Math.max(0, W.nag - A.nagFade * dt);
  const desk = deskFor(game.world, game.who);
  if (!desk || Math.hypot(d.x - desk.x, d.z - desk.z) > A.deskNear) return;
  const N = A.nags;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e === 'whine' || e === 'bigBark') voice(game, W, A, e === 'whine' ? N.whine : N.bigBark);
    else if (e === 'tug:leg') W.nag += N.tug;
    else if (e === 'dropped' && P.lastDrop && TOYS.has(P.lastDrop.what)) {
      if (game.time - W.toyAt >= TUNE.mood.toyRest - EPS) { W.toyAt = game.time; W.nag += N.toy; }
    }
  }
  if (was !== undefined && n > was) W.nag += N.chaos * (n - was);
  if (W.nag < (game.work && game.work.now ? A.offNagCall : A.offNag) - EPS) return;
  W.nag = 0; W.pulled = true;
  b.pulledOff = true; b.offT = A.offRest;
}

function voice(game, W, A, k) {
  if (game.time - W.whineAt >= A.whineEvery - EPS) { W.whineAt = game.time; W.voice = k; W.nag += k; }
  else if (k > W.voice) { W.nag += k - W.voice; W.voice = k; }
}

function lap(game, P, W, A, dt) {
  const d = game.dog, o = game.owner, s = game.steer;
  if (d.state === 'lap' && d.thing.who === 'them' && !themSat(game)) go(d, 'steer', game);
  const mine = d.state === 'lap' && !!d.thing.at && d.thing.who === 'him' && o.couch === 'sit';
  if (mine !== W.inLap) { W.inLap = mine; o.handOn = mine; }
  const at = s ? lapNear(game) : null, dx = at ? at.x - d.x : 0, dz = at ? at.z - d.z : 0, r = Math.hypot(dx, dz);
  if (!at || r < 1e-6 || (s.x * dx + s.z * dz) / r < TUNE.asPeanut.bedPush) { W.lapT = 0; return; }
  W.lapT += dt;
  if (W.lapT >= A.lapPush - EPS) { W.lapT = 0; lapUp(game, W, A, at); }
}
const LAP_AT = { who: 'him', x: 0, z: 0, lapX: 0, lapZ: 0 };
function themSat(game) {
  const h = game.helper, q = h && h.at;
  return !!q && (q === h.w.couch || q === h.w.couchMid) && h.seat === q && Math.hypot(h.p.x - q.x, h.p.z - q.z) < 0.05;
}
function lapNear(game) {
  const d = game.dog, o = game.owner, A = TUNE.asPeanut.wants, w = game.world, u = game.asPeanut.wants.up;
  if (d.state !== 'steer' || d.onLead || d.collar) return null;
  const seat = o.couch === 'sit' && o.seat ? couchSeat(o.seat) : null, f = seat && couchFront(o.seat);
  let him = !!seat && Math.hypot(f[0] - d.x, f[1] - d.z) <= A.lapReach, them = false;
  if (inRect(d.x, d.z, w.rooms.living) && couchGap(w, d.x, d.z) <= TUNE.asPeanut.grabReach + EPS) {
    him = him || (!!seat && Math.hypot(seat[0] - d.x, seat[1] - d.z) <= A.lapFar);
    them = themSat(game) && Math.hypot(game.helper.p.x - d.x, game.helper.p.z - d.z) <= A.lapFar;
  }
  if (!him && !them) return null;
  const L = LAP_AT, h = them ? game.helper.p : null;
  if (him && them && !(u && u.id === 'lap')) him = Math.hypot(seat[0] - d.x, seat[1] - d.z) <= Math.hypot(h.x - d.x, h.z - d.z) + A.lapHis;
  L.who = him ? 'him' : 'them';
  L.x = him ? seat[0] : h.x; L.z = him ? seat[1] : h.z;
  L.lapX = L.x + (him ? LAP : -LAP); L.lapZ = L.z;
  return L;
}
function couchGap(w, x, z) {
  let g = Infinity;
  for (const t of w.things) {
    if (t.kind !== 'couch' && t.kind !== 'ottoman') continue;
    g = Math.min(g, Math.hypot(Math.max(0, Math.abs(x - t.x) - t.w / 2), Math.max(0, Math.abs(z - t.z) - t.d / 2)));
  }
  return g;
}
export const lapHere = game => atHome(game, game.dog.x, game.dog.z) && !!lapNear(game);
export function lapTry(game) {
  const P = game.asPeanut, W = P && P.wants, at = W && lapNear(game);
  if (at) lapUp(game, W, TUNE.asPeanut.wants, at, P.ev);
}
export function lapDown(game) {
  if (game.dog.state !== 'lap') return false;
  go(game.dog, 'steer', game);
  return true;
}
function lapUp(game, W, A, at, evs = game.events) {
  const d = game.dog, th = d.thing, p = at.who === 'him' ? game.owner : game.helper.p;
  if (at.who === 'him' && moodDoes(game) !== 'couch') {
    if (!(W.noT > 0)) { game.msg.text = SAY.notLap; game.msg.left = TUNE.game.msgSeconds; }
    no(game, W, A, evs);
    return;
  }
  Object.assign(th, { id: 'couch', who: at.who, wind: 0, x: d.x, z: d.z, lapX: at.lapX, lapZ: at.lapZ, lx: at.x, lz: at.z, carry: false, left: 0 });
  go(d, 'lap', game);
  th.at = true;
  cue(p, 'smile'); cue(d, 'wiggle');
  evs.push('lap:up');
}
function no(game, W, A, evs = game.events) {
  if (W.noT > 0) return;
  W.noT = A.noRest;
  cue(game.owner, 'hips');
  evs.push('mood:peanut');
}

const ASK = [0, 0];
export function askOf(game) {
  const P = game.asPeanut, W = P && P.wants, u = W && W.up, d = game.dog, A = TUNE.asPeanut.wants;
  if (!u || d.state !== 'steer' || d.collar) return null;
  switch (u.id) {
    case 'breakfast': { const m = game.meal; if (m.down && m.left > 0) return null; break; }
    case 'walk': break;
    case 'toy': {
      const ball = game.ball;
      if (!ball || toyAt(game, P) !== ball || (W.thrown && LOOSE.has(ball.state))) return null;
      break;
    }
    default: return null;
  }
  const at = where(game, u.id, ASK);
  return at && Math.hypot(d.x - at[0], d.z - at[1]) <= A.ask.reach ? u.id : null;
}
function ask(game, P, W, A, d, ev, dt) {
  const id = W.up ? askOf(game) : null;
  W.ask = id;
  P.buttons.ask = !!id;
  d.asking = !!id && Math.hypot(d.vx, d.vz) < A.ask.still;
  if (d.asking) {
    const at = where(game, id, ASK);
    if (at) d.heading = wrap(easeAngle(d.heading, Math.atan2(at[0] - d.x, at[1] - d.z), A.ask.turn, dt));
    if (!(d.cue && d.cue.kind === 'stare' && d.cue.t < d.cue.dur)) turn(game, d, id);
  }
  if (!id || !(ev.includes('whine') || ev.includes('bigBark'))) return;
  if (id === 'breakfast' || id === 'walk') P.brain.asked = id;
  if (id === 'breakfast') P.brain.feedT = 0;
  else if (id === 'toy' && askPlay(game) === 'cross') no(game, W, A);
}

export function wantKey(game, P, upOnly) {
  const d = game.dog, u = P.wants && P.wants.up ? P.wants.up.id : null;
  if (d.state !== 'steer' || d.onLead || d.collar || !atHome(game, d.x, d.z)) return null;
  if ((!upOnly || u === 'lap') && lapNear(game)) return 'pLap';
  if ((!upOnly || u === 'couch') && couchHop(game, P)) { P.chaosAt = P.chaos.couch; return 'pHop'; }
  if ((!upOnly || u === 'bed') && bedNear(game, P)) return 'pBed';
  return null;
}
function couchHop(game, P) {
  const C = P.chaos, w = C && C.couch, d = game.dog;
  if (!w || game.owner.couch || !inRect(d.x, d.z, game.world.rooms.living) || (!w.done && (C.muddy > 0 || P.sandy > 0 || grubbyOn(game)))) return false;
  const r = w.rect, gx = Math.max(r[0] - d.x, 0, d.x - r[2]), gz = Math.max(r[1] - d.z, 0, d.z - r[3]);
  return Math.hypot(gx, gz) <= TUNE.asPeanut.grabReach;
}
export function bedNear(game, P) {
  const d = game.dog, b = game.world.bed, A = TUNE.asPeanut;
  const over = !!(P.schemes && P.schemes.pen && P.schemes.pen.over);
  if (d.state !== 'steer' || P.bedRest > 0 || !(game.crate.door.open || game.flags.crate || over)) return false;
  const nx = Math.max(b.x - b.w / 2, Math.min(d.x, b.x + b.w / 2)), nz = Math.max(b.z - b.d / 2, Math.min(d.z, b.z + b.d / 2));
  return Math.hypot(nx - d.x, nz - d.z) <= A.bedReach + TUNE.body.r;
}

export function wantHooks(game, params) {
  const P = game.asPeanut;
  if (!P) return;
  const v = Number(params.get('mood') ?? NaN);
  if (Number.isFinite(v)) P.mood.v = Math.min(1, Math.max(0, v));
  const n = Number(params.get('wants') ?? NaN);
  if (Number.isFinite(n)) for (let i = 0; i < Math.min(n, HER_WANTS.length); i++) P.wants.got[HER_WANTS[i]] = true;
  if (params.get('hermoments') === '1') P.his.seen.treatJar = true;
  if (params.get('desk') === '1') { P.meal.done = true; P.ate = true; P.brain.wantWork = true; }
  if (params.get('flapshut') === '1') { game.dog.flapShut = true; P.his.doorT = TUNE.mood.doorMax; }
  if (params.get('tick') === '1') game.dog.wantTick = 1e6;
  const id = params.get('want');
  if (id && wantNow(game, id)) { P.wants.up.t = TUNE.asPeanut.wants.bubbleAfter; game.dog.want.urgent = true; }
}
