import { TUNE } from './tune.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { cue, crumbsAt, scuffsAt, TOYS, gateZ } from './react.js?v=dc17f8a';
import { los } from './geom.js?v=dc17f8a';
import { thingsOf } from './things.js?v=dc17f8a';
import { pester, walkAgain, busy, plateDown, mealOver, caughtWaits, freeForHer, dropForHer } from './ownerbrain.js?v=dc17f8a';
import { atHome } from './peanut/player.js?v=dc17f8a';
import { go } from './peanut/core.js?v=dc17f8a';
import { putLeadOn } from './peanut.js?v=dc17f8a';

export const MOMENTS_PEANUT = ['treatJar', 'secondWalk', 'onBed'];
const EPS = 1e-9;
const MORNING = new Set(['letIn', 'coffee', 'grab', 'clip', 'out']);
const YARD_IN = [9.2, 7.45], YARD_OUT = [11.3, 7.45], FLAP_IN = [9.15, 10.1];
const DOOR_IN = 0.6;

export const createMood = () => ({ v: TUNE.mood.start });

export function createHis(game) {
  const seen = {};
  for (const id of MOMENTS_PEANUT) seen[id] = false;
  return { n: -1, bigs: -1, t: game.time, sitAt: -Infinity, toyAt: -Infinity, bumpT: 0, showT: 0, yardT: 0, doorT: 0,
    yardRest: 0, doorRest: 0, playRest: 0, playDue: false, yardDue: false, jarDue: false, jarOn: false, lunched: false,
    shared: false, second: false, biteT: 0, collarT: 0, lunchDue: false, seen };
}

const up = (M, k) => { M.v += (1 - M.v) * Math.min(1, k); };
const down = (M, k) => { M.v -= M.v * Math.min(1, k); };
const good = M => M.v >= TUNE.mood.good - EPS;
const cross = M => M.v <= TUNE.mood.cross + EPS;

export function moodAbout(game, events) {
  const P = game.asPeanut, M = P && P.mood, S = P && P.his;
  if (!M || !S || !game.day || game.day.ended) return;
  const T = TUNE.mood, o = game.owner, d = game.dog, C = P.chaos, ev = game.events;
  const dt = Math.max(0, game.time - S.t), v0 = M.v;
  S.t = game.time;
  const k = Math.min(Math.abs(T.start - M.v), T.drift * dt);
  M.v += M.v < T.start ? k : -k;
  const vd = M.v;
  let lifted = false, cuddle = false;
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e === 'sit:yes') {
      if (game.time - S.sitAt >= T.sitRest - EPS) { S.sitAt = game.time; up(M, T.up.sit); lifted = true; }
    } else if (e === 'dropped') {
      const it = P.lastDrop;
      const near = !!it && TOYS.has(it.what) && Math.hypot(it.x - o.x, it.z - o.z) <= T.toyNear;
      if (near && game.time - S.toyAt >= T.toyRest - EPS) {
        S.toyAt = game.time; up(M, T.up.toy); lifted = cuddle = true;
      }
    } else if (e === 'got:lap') { up(M, T.up.cuddle); lifted = cuddle = true; }
    else if (e === 'took' && cross(M)) S.yardDue = true;
    else if (e === 'bedUp') onBed(game, P, M, S, T);
    else if (e === 'got:offComputer') { if (good(M)) S.playDue = true; }
  }
  const n = C ? C.stolen + C.wrecked + C.chased : 0, w = game.work && game.work.now ? T.work : 1;
  let bigs = 0;
  for (const key in P.bigs) if (key !== 'lead') bigs += P.bigs[key];
  if (S.n < 0) { S.n = n; S.bigs = bigs; }
  const was = S.n + S.bigs;
  for (; S.n < n; S.n++) down(M, T.down.chaos * w);
  for (; S.bigs < bigs; S.bigs++) down(M, T.down.big * w);
  if (S.n + S.bigs > was && cross(M) && P.brain && P.brain.phase === 'home' && !busy(P.brain, game) && sees(game)) S.yardDue = true;
  M.v = Math.min(1, Math.max(0, M.v));
  if (cuddle && M.v >= T.moment - EPS && !S.seen.treatJar) S.jarDue = true;
  if (S.showT > 0) return;
  if (M.v < vd - 1e-6) {
    S.showT = T.showRest;
    if (cross(M)) { cue(o, 'hips'); ev.push('mood:peanut'); } else { cue(o, 'sigh'); ev.push('mood:sigh'); }
  } else if (lifted && M.v > v0) { S.showT = T.showRest; cue(o, 'smile'); ev.push('mood:smile'); }
}

function onBed(game, P, M, S, T) {
  const o = game.owner, d = game.dog;
  if (M.v >= T.moment - EPS && game.indoors && !S.seen.onBed) {
    S.seen.onBed = true;
    d.bedFor = T.onBedFor; P.bedRest = T.onBedFor + T.bedAgain;
    cue(o, 'smile');
    game.events.push('moment:onBed');
    return;
  }
  if (!good(M) && sees(game)) down(M, T.down.bed);
}

function sees(game) {
  const o = game.owner, d = game.dog;
  return Math.hypot(d.x - o.x, d.z - o.z) <= TUNE.asPeanut.seeFar && los(o.x, o.z, d.x, d.z, game.sightRects || []);
}

export function moodDoes(game) {
  const P = game.asPeanut, M = P && P.mood, S = P && P.his, b = P && P.brain;
  if (!M || !S || !b || !game.day || game.day.ended) return null;
  const T = TUNE.mood, d = game.dog, o = game.owner, home = b.phase === 'home';
  if (cross(M)) {
    if (S.yardDue && S.yardRest <= 0 && home && !d.loose && !d.onLead && !d.flapShut) return 'yard';
    if (b.phase === 'go' && b.leg === 'park') return 'shortWalk';
    if (home && S.doorRest <= 0 && !d.flapShut && !d.loose && herIn(game) && !busy(b, game) && !b.next) return 'shutDoor';
    return null;
  }
  if (good(M) && MORNING.has(b.phase)) return 'outEarly';
  if (o.couch === 'sit') return 'couch';
  if (!good(M)) return null;
  if (lunching(b) && !S.shared && d.state === 'steer' && Math.hypot(d.x - o.x, d.z - o.z) <= T.shareNear) return 'share';
  const W = P.wants, toy = !!W && !!W.up && W.up.id === 'toy' && Math.hypot(d.x - o.x, d.z - o.z) <= T.playNear;
  if (home && S.playRest <= 0 && (S.playDue || toy) && !busy(b, game) && !b.next && !d.onLead && !d.loose) return 'play';
  return null;
}
const lunching = b => !!b.task && b.task.id === 'lunch' && b.doT > 0 && !b.job;
function herIn(game) {
  const d = game.dog;
  for (let i = 0; i < game.places.length; i++) {
    const [id, r] = game.places[i];
    if (game.inside.has(id) && d.x >= r[0] && d.x <= r[2] && d.z >= r[1] && d.z <= r[3]) return true;
  }
  return false;
}

export function stepMood(game, dt) {
  const P = game.asPeanut, M = P && P.mood, S = P && P.his, b = P && P.brain, d = game.dog, o = game.owner;
  if (!M || !S || !b) return;
  const T = TUNE.mood, ev = game.events;
  if (!game.day || game.day.ended) { d.flapShut = false; d.collar = false; return; }
  for (const k of ['showT', 'yardRest', 'doorRest', 'playRest']) if (S[k] > 0) S[k] = Math.max(0, S[k] - dt);
  if (S.yardT > 0) S.yardT = Math.max(0, S.yardT - dt);
  if (S.doorT > 0) S.doorT = Math.max(0, S.doorT - dt);
  if (d.flapShut && !(S.yardT > 0) && !(S.doorT > 0)) { d.flapShut = false; ev.push('mood:flapOpen'); }
  bumpFlap(game, S, T, dt);
  if (d.collar) {
    S.collarT += dt;
    const k = b.caught, acc = !!k && k.size === 'accident' && (k.phase === 'collar' || k.phase === 'out') && !caughtWaits(game);
    const yard = !!b.task && b.task.id === 'yard' && !(k && k.size === 'accident');
    if (!(yard || acc) || S.collarT > (acc ? TUNE.asPeanut.accident.outFor : T.yardWalk) || d.loose || d.onLead) d.collar = false;
  } else S.collarT = 0;
  b.mood = good(M) ? 'good' : cross(M) ? 'cross' : '';
  o.moodLook = M.v >= T.start ? (M.v - T.start) / (1 - T.start) : (M.v - T.start) / T.start;
  const hour = clockHours(game.day), home = b.phase === 'home';
  switch (moodDoes(game)) {
    case 'outEarly': pester(b, dt * (T.early - 1), game); break;
    case 'shortWalk': b.parkT += dt * (T.short - 1); break;
    case 'yard':
      if (!(b.task && b.task.id === 'yard')) { b.task = null; b.next = yardTask(game); S.yardDue = false; S.yardRest = T.yardRest; }
      break;
    case 'shutDoor': b.next = flapTask(game); S.doorRest = T.doorRest; break;
    case 'play': b.next = playTask(game); S.playRest = T.playRest; S.playDue = false; break;
    case 'share': share(game, P, S); break;
  }
  if (!cross(M)) S.yardDue = false;
  if (!S.lunched && (home || game.daily) && hour >= T.lunch[0] - EPS && hour <= T.lunch[1]) S.lunchDue = true;
  if (S.lunchDue && !S.lunched && home && !game.day.moments.visitor && (!b.next || b.next.id === 'flap' || b.next.id === 'play')) {
    S.lunched = true; b.next = lunchTask(game);
  }
  if (lunching(b) && (S.biteT -= dt) <= 0) { S.biteT = T.biteEvery; cue(o, 'sip'); }
  if (S.jarDue && !S.seen.treatJar && M.v >= T.moment - EPS && home && !busy(b, game) && !b.next && !d.onLead && !d.loose) {
    S.jarDue = false; S.jarOn = true; b.task = null; b.next = jarTask(game);
  }
  if (S.jarOn) {
    if (ev.includes('treat:munch') && b.task && b.task.id === 'jar') {
      S.jarOn = false; S.seen.treatJar = true;
      crumbsAt(game, d);
      cue(o, 'crouch');
      ev.push('moment:treatJar');
    } else if (!(b.task && b.task.id === 'jar') && !(b.next && b.next.id === 'jar')) S.jarOn = false;
  }
  if (!S.second && !S.seen.secondWalk && M.v >= T.moment - EPS && home && game.day.walks >= 1 && hour >= T.second[0] - EPS &&
    hour <= T.second[1] && !game.day.moments.visitor && !d.onLead && !d.loose && atDoor(game, P, T) &&
    (ev.includes('whine') || ev.includes('bigBark'))) {
    S.second = true;
    b.task = null; b.next = walkTask(game);
  }
  if (S.second && !S.seen.secondWalk && !(b.task && b.task.id === 'second') && !(b.next && b.next.id === 'second') && b.phase === 'home') S.second = false;
  if (S.second && !S.seen.secondWalk && b.phase === 'go' && d.onLead && d.z < gateZ(game)) {
    S.seen.secondWalk = true;
    cue(d, 'wiggle'); cue(o, 'smile');
    scuffsAt(game, d);
    ev.push('moment:secondWalk');
  }
}
function bumpFlap(game, S, T, dt) {
  if (S.bumpT > 0) S.bumpT = Math.max(0, S.bumpT - dt);
  const d = game.dog, s = game.steer;
  if (!d.flapShut || !d.player || d.onLead || d.collar || d.state !== 'steer' || !s || S.bumpT > 0) return;
  const door = game.doors.find(q => q.dogDoor && q.flap);
  if (!door || door.open) return;
  const v = door.o === 'v', across = (v ? d.x : d.z) - door.c, along = v ? d.z - door.flap[1] : d.x - door.flap[0];
  const push = (v ? s.x : s.z) * Math.sign(across);
  if (Math.abs(across) > T.bumpNear || Math.abs(along) > door.flap[2] / 2 + TUNE.body.r || push > -BUMP_PUSH) return;
  S.bumpT = T.bumpRest;
  cue(d, 'bump');
  game.events.push('flap:bump');
}
const BUMP_PUSH = 0.5;

function atDoor(game, P, T) {
  const d = game.dog, k = P.door;
  return Math.hypot(d.x - k.cx, d.z - (k.cz + DOOR_IN)) <= T.doorNear;
}

function share(game, P, S) {
  const d = game.dog;
  S.shared = true;
  go(d, 'munch', game);
  crumbsAt(game, d);
  cue(game.owner, 'crouch');
  game.events.push('mood:share');
}


const AT = new WeakMap();
function spotOf(game, id) {
  let m = AT.get(game.world);
  if (!m) { m = {}; AT.set(game.world, m); }
  if (!m[id]) { const t = thingsOf(game.world).find(q => q.id === id); m[id] = t ? t.spots[0].at : null; }
  return m[id];
}
function yardTask(game) {
  return { id: 'yard', i: 0, steps: [
    { kind: 'her', reach: TUNE.asPeanut.handReach, limit: TUNE.mood.herFor }, { kind: 'do', fn: collarOn },
    { kind: 'go', at: YARD_IN }, { kind: 'go', at: YARD_OUT }, { kind: 'do', fn: putOut }, { kind: 'go', at: YARD_IN }] };
}
function collarOn(game) {
  const d = game.dog, P = game.asPeanut;
  if (d.loose || d.onLead || Math.hypot(d.x - game.owner.x, d.z - game.owner.z) > TUNE.mood.collarReach) return false;
  if (d.state !== 'steer') go(d, 'steer', game);
  d.collar = true; P.his.collarT = 0;
  cue(game.owner, 'point');
  return true;
}
function putOut(game, b, out) {
  const d = game.dog, P = game.asPeanut, S = P.his, T = TUNE.mood;
  const was = d.collar;
  d.collar = false;
  if (!was || herIn(game) || !atHome(game, d.x, d.z)) return false;
  d.flapShut = true; S.yardT = T.yardMax; S.doorT = 0; S.doorRest = T.doorRest;
  cue(game.owner, 'hips');
  P.ev.push('mood:yard');
  if (game.canSit) out.actions.push('sit');
  return true;
}
function flapTask(game) {
  return { id: 'flap', i: 0, steps: [{ kind: 'go', at: FLAP_IN }, { kind: 'do', fn: coverFlap }] };
}
function coverFlap(game) {
  const d = game.dog, P = game.asPeanut, S = P.his;
  if (d.flapShut || !herIn(game)) return false;
  d.flapShut = true; S.doorT = TUNE.mood.doorMax;
  cue(game.owner, 'hips');
  P.ev.push('mood:flap');
  return true;
}
export function askPlay(game) {
  const P = game.asPeanut, b = P && P.brain, S = P && P.his;
  if (!b || !S || !P.mood) return null;
  if (cross(P.mood)) return 'cross';
  if ((b.next && b.next.id === 'play') || (b.task && b.task.id === 'play')) return 'play';
  const d = game.dog;
  if (b.phase !== 'home' || d.onLead || d.loose || b.caught || !game.ball || !freeForHer(game, b)) return null;
  dropForHer(game, b);
  b.next = playTask(game); S.playRest = TUNE.mood.playRest; S.playDue = false;
  return 'play';
}

function playTask(game) {
  const ball = game.ball, at = [ball.x, ball.z];
  cue(game.owner, 'smile');
  return { id: 'play', i: 0, steps: [{ kind: 'go', at }, { kind: 'do', fn: g => g.ball.state === 'hand' }, { kind: 'tap', key: 'use:ball' }] };
}
function walkTask(game) {
  const steps = [];
  if (game.leadAt === 'hook') steps.push({ kind: 'go', at: game.hook, near: TUNE.mood.hookNear });
  steps.push({ kind: 'her', reach: TUNE.peanut.leadReach, limit: TUNE.mood.herFor }, { kind: 'do', fn: clipOn });
  return { id: 'second', i: 0, steps };
}
function clipOn(game, b) {
  const d = game.dog;
  if (game.leadAt !== 'hand' || d.loose || !putLeadOn(d, game.owner)) return false;
  game.leadAt = 'dog';
  game.asPeanut.ev.push('leadOn');
  walkAgain(game, b);
  return true;
}
function lunchTask(game) {
  const at = spotOf(game, 'coffee'), T = TUNE.mood;
  if (!game.daily) return { id: 'lunch', i: 0, steps: [{ kind: 'go', at }, { kind: 'stay', secs: T.lunchFor }] };
  const where = game.daily.plates.lunch, half = T.lunchFor / 2;
  const steps = [{ kind: 'go', at }, { kind: 'do', fn: (g, b) => { plateDown(g, b, 'sandwich', where); return true; } }, { kind: 'stay', secs: half }];
  if (where) steps.push({ kind: 'away', where, at, leg: 'go', t: 0 });
  steps.push({ kind: 'stay', secs: half }, { kind: 'do', fn: (g, b) => { mealOver(g, b); return true; } });
  return { id: 'lunch', i: 0, steps };
}
function jarTask(game) {
  return { id: 'jar', i: 0, steps: [{ kind: 'go', at: spotOf(game, 'treats') }, { kind: 'do', fn: jarOut },
    { kind: 'her', reach: TUNE.asPeanut.handReach, limit: TUNE.mood.herFor }, { kind: 'treat' }] };
}
function jarOut(game) {
  game.pouch = TUNE.peanut.pouch;
  cue(game.owner, 'crouch');
  game.asPeanut.ev.push('use:treats');
  return true;
}
