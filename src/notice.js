import { TUNE } from './tune.js?v=0da81a3';
import { inRect, los } from './geom.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { onLadder } from './people.js?v=0da81a3';
import { uproarLevel } from './parkuproar.js?v=0da81a3';
import { go, next, isClose } from './peanut/core.js?v=0da81a3';

const NOT = new Set(['guest', 'delivery', 'helper', 'postie']);
const COMES = new Set(['follow', 'roam', 'loose', 'sit']);
const DRAWN = new Set(['follow', 'roam', 'loose']);
const KID_BUSY = new Set(['ask', 'step', 'wait', 'pat', 'home']);
const FRESH = new Set(['retry', 'skip', 'lieDown']);
const NONE = [], BEHIND = 2.2, UP = 0.4;
const RISEN = 5;

const dazed = p => p.downT > 0 || p.stunT > 0 || p.rubT > 0;
const stirred = p => !!(p.uproar || p.robbed || p.ew || p.crowd || p.tellingOff);
const cued = p => !!p.cue && !!p.cue.kind;
const gapTo = (p, b) => Math.hypot(b.x - p.x, b.z - p.z);
const span = (r, a) => a[0] + r * (a[1] - a[0]);
function off(p, b) {
  const a = Math.atan2(b.x - p.x, b.z - p.z) - (p.heading || 0);
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
}
const sees = (game, p, b) => los(p.x, p.z, b.x, b.z, game.sightRects || NONE);

function meet(game, p) {
  const S = TUNE.notice.share, r = dateRand(game.date, 'notice:' + p.id)(), grown = onLadder(p) && p.kind !== 'kid';
  return (p.noticed = { wary: grown && r < S.wary, friendly: grown && r >= 1 - S.friendly, at: null, low: false, heed: null,
    wait: 0, lookT: 0, rest: 0, youT: 0, youRest: 0, crouchRest: 0, pointRest: 0, gap: Infinity });
}

export function stepNotice(game, dt) {
  const d = game.dog, o = game.owner, cast = game.cast;
  if (!game.parkChaosOn || !d || !cast || !(dt > 0)) return;
  const N = game.notice || (game.notice = { rand: dateRand(game.date, 'notice'), heads: 0, coolT: 0, pointT: 0, c: { p: null, phase: '', t: 0 }, pointer: null, asks: false });
  if (N.coolT > 0) N.coolT -= dt;
  if (N.pointT > 0) N.pointT -= dt;
  const T = TUNE.notice, wild = !!d.frenzy || !!(game.ladder && game.ladder.chase) || uproarLevel(game) > 0;
  if (!game.asPeanut) bothered(game, d);
  crouching(game, N, d, o, wild, dt);
  let heads = 0, asks = false;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (NOT.has(p.kind) || p.family) continue;
    const q = p.noticed || meet(game, p), gap = gapTo(p, d);
    if (p.asking && p !== N.c.p) asks = true;
    if (q.rest > 0) q.rest -= dt;
    if (q.youRest > 0) q.youRest -= dt;
    if (q.crouchRest > 0) q.crouchRest -= dt;
    if (q.pointRest > 0) q.pointRest -= dt;
    look(game, N, p, q, d, o, gap, dt);
    room(game, p, q, d, gap, wild, dt);
    if (!wild && gap <= T.crouch.near) offer(game, N, p, q, d, o, gap);
    if (p.kind === 'kid' && gap <= T.point.see) point(game, N, p, q, d);
    if (q.at || q.lookT > 0) heads++;
    q.gap = gap;
  }
  N.heads = heads; N.asks = asks;
  const k = N.pointer, c = k && k.cue;
  if (c && c.kind === 'point' && c.how === 'at') { c.lx = d.x; c.lz = d.z; } else N.pointer = null;
}


function look(game, N, p, q, d, o, gap, dt) {
  const L = TUNE.notice.look;
  q.at = null; q.low = false;
  if (dazed(p) || stirred(p)) { q.lookT = 0; return; }
  if (q.youT > 0) { q.youT -= dt; q.at = o; return; }
  if (q.heed) { q.at = d; q.low = q.heed === 'room'; return; }
  if (q.lookT > 0) {
    if (q.wait > 0) { q.wait -= dt; return; }
    q.lookT -= dt;
    if (gap > L.see + 1 || off(p, d) > BEHIND) q.lookT = 0;
    else { q.at = d; q.low = true; }
    return;
  }
  if (q.rest > 0 || gap > L.see || N.heads >= L.most || p.riding || cued(p) || off(p, d) > L.side || !sees(game, p, d)) return;
  const r = N.rand;
  q.rest = span(r(), L.rest);
  if (r() >= L.odds) return;
  q.wait = span(r(), L.after); q.lookT = span(r(), L.for);
  N.heads++;
}

function bothered(game, d) {
  const ev = game.events, l = game.ladder;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.startsWith('jumped:')) { const id = e.slice(7); for (const p of game.cast) if (p.id === id) atYou(game, p); }
    else if ((e === 'loose:bump' || e === 'loose:bite') && l) atYou(game, l.who);
    else if (e === 'missed') atYou(game, d.rushAt);
  }
  if (d.state === 'jump' && d.strain) atYou(game, d.mark);
}
function atYou(game, p) {
  const Y = TUNE.notice.you;
  if (!p || !game.cast.includes(p) || NOT.has(p.kind) || p.family) return;
  const q = p.noticed || meet(game, p);
  if (q.youRest > 0 || gapTo(p, game.owner) > Y.within) return;
  q.youT = Y.for; q.youRest = Y.rest;
}


const free = p => !p.goal && !p.pause && !p.still && !p.leaving && !p.exit && !p.enter && !p.asking && !dazed(p) && !stirred(p) && p.loosePend == null;

function room(game, p, q, d, gap, wild, dt) {
  const R = TUNE.notice.room;
  if (q.heed === 'crouch') return;
  if (!q.wary || wild || !free(p)) { q.heed = null; return; }
  if (q.heed) { if (gap > R.at + R.keep) q.heed = null; }
  else if (gap <= R.at && gap < q.gap - R.closing * dt && sees(game, p, d)) q.heed = 'room';
}


function nothingOn(game, p) {
  if (!free(p) || cued(p) || p.speed || p.hurry || p.frisbee || p.lent) return false;
  const dogs = game.parkDogs || NONE;
  for (let i = 0; i < dogs.length; i++) if (dogs[i].owner === p) return false;
  return true;
}
function pattable(game, d, o) {
  const T = TUNE.social, road = game.street && game.street.road;
  return !d.frenzy && !(d.peaceT > 0) && d.zoom < T.calm && !d.sprinting && !d.carried && !game.match && !game.fading && !(game.park && game.park.on) &&
    !(game.day && game.day.ended) && !(road && (inRect(d.x, d.z, road) || inRect(o.x, o.z, road)));
}
const comes = d => (d.player ? d.state === 'steer' : COMES.has(d.state));

function offer(game, N, p, q, d, o, gap) {
  const C = TUNE.notice.crouch;
  if (!q.friendly || N.c.p || N.coolT > 0 || q.crouchRest > 0 || N.asks || q.youT > 0) return;
  if (!comes(d) || !pattable(game, d, o) || !nothingOn(game, p) || !sees(game, p, d)) return;
  if (N.rand() >= C.odds) { q.crouchRest = C.again; return; }
  down(N, p, q);
}
function down(N, p, q) {
  Object.assign(N.c, { p, phase: 'offer', t: 0 });
  q.heed = 'crouch'; p.asking = true;
  cue(p, 'greet', TUNE.notice.crouch.offer);
}

function crouching(game, N, d, o, wild, dt) {
  const c = N.c, p = c.p, C = TUNE.notice.crouch, pull = d.patPull;
  if (pull) pull[0] = pull[1] = pull[2] = 0;
  if (!p) return;
  const q = p.noticed;
  c.t += dt;
  const gone = !game.cast.includes(p) || p.goal || p.pause || p.leaving || dazed(p) || stirred(p);
  if (gone || c.phase === 'up') { if (gone || c.t >= UP) risen(N, p, q); return; }
  const gap = gapTo(p, d), hello = d.state === 'hello' && d.mark === p, taut = d.onLead && game.lead.taut, ev = game.events;
  for (let i = 0; i < ev.length; i++) if (FRESH.has(ev[i])) return up(c, p);
  if (wild || !pattable(game, d, o) || gap > C.near + 1 || !cued(p)) return up(c, p);
  if (hello && taut && Math.hypot(o.vx || 0, o.vz || 0) > 0.3) {
    p.leaveT = Math.max(p.leaveT, RISEN);
    d.mark = null; d.sat = -1;
    go(d, next(d), game);
    return up(c, p);
  }
  if (c.phase === 'offer') {
    if (hello || (d.player && gap <= C.reach)) {
      c.phase = 'pat'; c.t = 0;
      if (hello) d.helloFor = C.pat;
      cue(p, 'ruffle', C.pat + UP); cue(d, 'wiggle', C.pat);
      if (game.life) { game.life.at[0] = p.x; game.life.at[1] = p.z; }
      game.events.push('life:pat');
      return;
    }
    if (c.t >= C.offer - UP) { p.leaveT = Math.max(p.leaveT, RISEN); return up(c, p); }
    if (!d.player && !taut && !isClose(d) && DRAWN.has(d.state) && gap > 1e-6) {
      const w = pull || (d.patPull = [0, 0, 0]);
      w[0] = (p.x - d.x) / gap * C.pull; w[1] = (p.z - d.z) / gap * C.pull;
      w[2] = Math.hypot(o.vx || 0, o.vz || 0) < 0.3 ? 1 : 0;
    }
  } else if (c.t >= C.pat || (d.player ? gap > C.reach + 0.5 : !hello)) up(c, p);
}
function up(c, p) {
  c.phase = 'up'; c.t = 0; p.asking = false;
  rise(p);
}
function rise(p) {
  const k = p.cue;
  if (k && (k.kind === 'greet' || k.kind === 'ruffle')) k.t = Math.max(k.t, k.dur - UP);
}
function risen(N, p, q) {
  const C = TUNE.notice.crouch;
  rise(p);
  N.c.p = null; N.c.phase = '';
  p.asking = false; q.heed = null; q.crouchRest = C.rest; N.coolT = C.every;
}


const kidFree = p => !p.ride && !p.riding && !p.kick && !p.sitDown && !p.exit && !p.leaving && !KID_BUSY.has(p.phase) && !dazed(p) && !stirred(p) && !cued(p);
function point(game, N, p, q, d) {
  const P = TUNE.notice.point;
  if (N.pointer || N.pointT > 0 || q.pointRest > 0 || !kidFree(p) || off(p, d) > P.side || !sees(game, p, d)) return;
  if (N.rand() >= P.odds) { q.pointRest = P.again; return; }
  q.pointRest = P.rest; N.pointT = P.every;
  pointAt(N, p, q, d);
}
function pointAt(N, p, q, d) {
  const P = TUNE.notice.point;
  cue(p, 'point', P.for);
  Object.assign(p.cue, { how: 'at', lx: d.x, lz: d.z });
  N.pointer = p; q.wait = 0; q.lookT = P.for;
}


export function noticeHook(game, kind) {
  if (!kind || !game.parkChaosOn) return;
  stepNotice(game, 1e-6);
  const N = game.notice, d = game.dog, o = game.owner, p = game.cast.find(a => a.id === (kind === 'point' ? 'kid' : 'parent'));
  if (!p) return;
  const q = p.noticed || meet(game, p), put = (b, x, z, h) => Object.assign(b, { x, z, vx: 0, vz: 0, path: null, heading: h });
  const h = kind === 'head' || kind === 'you' ? 0.35 : Math.PI / 2;
  p.heading = h; p.spot = { x: p.x, z: p.z, face: [p.x + Math.sin(h), p.z + Math.cos(h)] };
  put(o, p.x + 2.1, p.z + 1.2, -Math.PI / 2); put(d, p.x + (kind === 'pat' ? 1.25 : 1.7), p.z + (0.1), kind === 'pat' ? -Math.PI / 2 : Math.PI);
  for (const a of [...game.cast, ...(game.parkDogs || [])]) { a.surged = true; if (a !== p && a.kind !== 'dog') a.leaveT = 60; }
  d.zoom = 0; p.leaveT = kind === 'pat' ? 0 : 60;
  if (kind === 'pat') down(N, p, q);
  else if (kind === 'room') { q.wary = true; q.heed = 'room'; }
  else if (kind === 'point') pointAt(N, p, q, d);
  else if (kind === 'you') q.youT = 60;
  else { q.wait = 0; q.lookT = 60; }
}
