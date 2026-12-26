import { createStall, unstick } from './unstick.js?v=0da81a3';
import { findPath, smooth } from './nav.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { SAY, thingName } from './peanutwords.js?v=0da81a3';
import { GIVE_IN, KEEP } from './parkwords.js?v=0da81a3';
import { guide } from './guide.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { inRect } from './geom.js?v=0da81a3';
import { thingsOf, clearRun, throwPark } from './things.js?v=0da81a3';
import { dropCarry, dropSandwich } from './peanut/outing.js?v=0da81a3';
import { cue, binUp } from './react.js?v=0da81a3';
import { ownerTakes, putBack, leadToHim, take } from './peanutchaos.js?v=0da81a3';
import { deskFor, atDesk } from './work.js?v=0da81a3';
import { atHome as homeAt, following, bedSide } from './peanut/player.js?v=0da81a3';
import { go } from './peanut/core.js?v=0da81a3';
import { putLeadOn } from './peanut.js?v=0da81a3';
import { squatHolds } from './lead.js?v=0da81a3';
import { indoorsAt } from './peanut/needs.js?v=0da81a3';
import { dinnerDue } from './peanut/home.js?v=0da81a3';
import { stepsMeal, stopFeed } from './feeding.js?v=0da81a3';
import { grubbyOn } from './grubby.js?v=0da81a3';
import { waterDue, startWater, wateredByHim, WATER } from './gardenbed.js?v=0da81a3';
import { uproarLevel, giveBack, hidden, shouting } from './parkuproar.js?v=0da81a3';
import { ALFRESCO } from './peanut/morning.js?v=0da81a3';
import { lureOf, spotOf, blind, huntStop, huntStops } from './homechains.js?v=0da81a3';
import { walkOpen, walkAnswer } from './herwalks.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const SIDE = 0.6;
const NEAR = 0.25;
const CUP = 0.12;
const TIGHT = 0.15;
const REPLAN = 0.5;
const KERB = [-4.3, -13.6];
const OVER = [-13.8, -4.15];
const ROAD_MID = -9.5;
const INSIDE = 1.2;
const FLAGS = { business: 'business', grass: 'grass', dog: 'dog', kid: 'kid' };
export const WAITS = { business: 'mulchWait', grass: 'grassWait', dog: 'linger', kid: 'linger' };
const STAND = new Set(['munch', 'proll', 'scoff', 'bedJump', 'wreck', 'chew', 'sniff', 'pdrink']);
const OPEN = new Set(['openDoor', 'openGate']);

export function createBrain(game) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, day = game.day;
  const home = !!day && (day.moments.visitor || clockHours(day) >= TUNE.day.visitor - 1e-9 || day.walks >= 1), morn = !!day && clockHours(day) <= TUNE.day.start + 1e-9;
  const phase = home && game.indoors ? 'home' : home ? 'go'
    : o.inBed ? 'bed' : !game.flags.crate && !game.crate.door.open ? 'letIn' : game.leadAt === 'hook' ? 'coffee'
      : !d.onLead && morn ? 'clip' : 'go';
  const b = { t: 0, phase, left: 0, early: false, coffee: false, chaseT: 0, freeT: 0, stunT: 0, path: null, replan: 0, gx: NaN, gz: NaN,
    seen: {}, pullTaps: 0, pullNext: 0, restT: 0, sitAt: -Infinity, treatAt: -Infinity, kerb: null, crossing: false,
    kerbSat: false, kerbAt: NaN, linger: 0, lingerOn: '', parkT: 0, giveIn: null, graceTo: 0, why: null, rand: game.rand || Math.random,
    task: null, ei: 0, doT: 0, stepT: 0, wantOut: false, stopping: false, took: false, tug: false, tugFar: true, feedT: 0, dinnerT: 0, unclipT: 0,
    next: null, wantWork: false, pulledOff: false, offT: 0, mood: '', second: false, jogK: 1, asked: null,
    caught: null, caughtEnd: -Infinity, letGo: null, getaway: null,
    plate: null, away: null, awayDone: false,
    job: null,
    herWalk: null, herWalks: 0, backAt: -Infinity, herPark: false,
    out: { move: { x: 0, z: 0 }, actions: [] }, g: { key: '', text: '', at: null } };
  enter(game, b, phase);
  if (phase === 'go') b.leg = home ? 'home' : 'walk';
  if (phase === 'bed') b.left = Math.max(0, (A.upAt - clockHours(game.day)) * perHour());
  return b;
}

export function pester(b, seconds, game = null) {
  if (b.phase === 'home') {
    if (b.task && b.doT > 0 && b.task.id !== 'computer') b.doT -= seconds;
    if (game) {
      const k = front(game), d = game.dog;
      if (Math.hypot(d.x - k.doorIn[0], d.z - k.doorIn[1]) < WHINE_AT) b.wantOut = true;
    }
    return;
  }
  if (b.phase === 'go' || (b.phase === 'clip' && b.left <= 0)) return;
  b.left -= seconds;
  if (b.phase === 'bed') b.early = true;
}

const perHour = () => TUNE.day.length / (TUNE.day.end - TUNE.day.start);
const WAIT_OF = { letIn: 'letIn', coffee: 'coffee', grab: 'grab', clip: 'clip', out: 'out' };
function enter(game, b, phase) {
  if (phase === 'go' && b.phase !== 'go') b.leg = 'walk';
  if (phase === 'home' && b.phase === 'go' && game.day) b.backAt = clockHours(game.day);
  b.phase = phase;
  b.left = WAIT_OF[phase] ? TUNE.asPeanut[WAIT_OF[phase]] : 0;
  b.path = null; b.chaseT = 0;
  if (phase === 'coffee' && game.daily) { b.away = null; b.awayDone = false; plateDown(game, b, 'toast', game.daily.plates.breakfast); }
}

export function think(game, b, dt) {
  b.jog = false;
  const out = thinking(game, b, dt);
  if (b.plate && (b.plate.meal === 'toast' ? b.phase !== 'coffee' : !(b.task && b.task.id === 'lunch'))) mealOver(game, b);
  game.owner.hurry = b.jog ? b.jogK : 1;
  if (b.tapPoo) { out.actions.push(b.tapPoo); b.tapPoo = null; }
  return out;
}
function thinking(game, b, dt) {
  const out = b.out, o = game.owner, d = game.dog, A = TUNE.asPeanut;
  out.actions.length = 0; out.move.x = 0; out.move.z = 0;
  b.t += dt;
  if ((b.asked === 'walk' && !ASKED_WALK.has(b.phase)) || (b.asked === 'breakfast' && (!game.asPeanut || game.asPeanut.meal.done))) b.asked = null;
  if (!game.day || game.day.ended || game.fading || o.couch === 'lie') { b.path = null; if (b.caught || b.getaway) endCaught(b, game); return out; }
  if (b.caught && b.caught.size === 'accident' && caughtWaits(game)) holdAccident(game, b.caught);
  if (o.staggerT > 0) return out;
  if (b.getaway && (b.phase !== 'go' || d.onLead || game.leadAt !== 'hand')) endCaught(b, game);
  if (game.events.includes('retry')) { endJob(b, game); b.path = null; b.crossing = false; b.kerb = null; b.kerbSat = false; b.kerbAt = NaN; b.task = null; b.stopping = false; b.asked = null; endGiveIn(b); if (b.caught || b.getaway) endCaught(b, game); }
  if (game.match) return out;
  if (d.state === 'clipped') return out;
  if (offered(game, b, A)) { b.tug = true; b.tugFar = false; return out; }
  const id = legOf(game, b);
  if (b.phase === 'go' && id === 'home' && game.indoors) enter(game, b, 'home');
  if (b.phase === 'home') return home(game, b, dt, out);
  const g = guide(game, b.g, id);
  if (b.phase === 'go') { if (b.caught) endCaught(b, game); }
  else if (game.daily && !d.frenzy) {
    notice(game, b);
    if (caughtStep(game, b, dt, out)) return out;
  }
  if (b.phase !== 'go') return morning(game, b, dt, out, g);
  if (!d.onLead && game.leadAt === 'hand') return chase(game, b, dt, out);
  b.freeT = 0;
  const duty = !b.crossing && pooDuty(game, b, true);
  if (duty) {
    if (duty.stand) return onLead(game, b, dt, out, NaN, NaN, true);
    const r = road(game, b, duty.tx, duty.tz, false, out, front(game).gate.cx);
    return onLead(game, b, dt, out, r.tx, r.tz, r.stand);
  }

  let tx = NaN, tz = NaN, stand = false, kx = game.doors.find(q => q.kind === 'gate').cx;
  const G = garage(game);
  if (id === 'walk' && !b.way && o.z > 0.3 && zoneOf(front(game), o.x, o.z) === 2) b.way = nearer(game, 'out');
  if (id === 'home' && !b.wayHome && !game.indoors) b.wayHome = nearer(game, 'in');
  const viaG = (id === 'walk' && b.way === 'garage') || (id === 'home' && b.wayHome === 'garage');
  if (viaG) kx = G.x;
  const gw = viaG ? garageWay(game, b, out, id === 'walk') : null;
  if (gw) { tx = gw[0]; tz = gw[1]; stand = gw === STAND_HERE; if (stand) tx = NaN; }
  else if (id === 'walk' || id === 'home') {
    if (g.at) {
      tx = g.at[0]; tz = g.at[1];
      if (g.key === 'door' || g.key === 'gate') tz += (o.z < tz ? -1 : 1) * SIDE;
    }
    if (held(b, 'door', OPEN.has(game.context), A)) out.actions.push('context');
    if (id === 'home' && g.key === 'home') tz += INSIDE;
    if (id === 'home' && game.indoors) { tx = NaN; stand = true; }
  } else if (id === 'park') {
    b.parkT += dt;
    if (b.parkT > A.parkMax) for (const f of Object.values(FLAGS)) game.flags[f] = true;
    const flag = Object.hasOwn(FLAGS, g.key) ? FLAGS[g.key] : undefined, gv = b.giveIn ? givenIn(game, b, dt, A) : null;
    if (gv) { tx = gv.x; tz = gv.z; stand = gv.stand; }
    else if (flag && g.at) {
      tx = g.at[0]; tz = g.at[1];
      if (b.lingerOn !== flag) { b.lingerOn = flag; b.linger = 0; }
      if (Math.hypot(o.x - tx, o.z - tz) <= A.lingerAt) {
        stand = true;
        if ((b.linger += dt) >= A[WAITS[flag]]) game.flags[flag] = true;
      }
    } else if (flag) game.flags[flag] = true;
  }
  if (id === 'home' && !gw && shutGate(game, b, out)) { tx = NaN; stand = true; }
  ({ tx, tz, stand } = road(game, b, tx, tz, stand, out, kx));

  const sc = game.asPeanut && game.asPeanut.scraps, guard = !!sc && !game.asPeanut.scrapsGone &&
    Math.hypot(d.x - sc[0], d.z - sc[1]) < A.scrapsGuard;
  if (guard && !b.crossing) {
    const k = Math.hypot(o.x - sc[0], o.z - sc[1]) || 1;
    tx = o.x + (o.x - sc[0]) / k * 3; tz = o.z + (o.z - sc[1]) / k * 3; stand = false;
  }
  return onLead(game, b, dt, out, tx, tz, stand, guard);
}

function onLead(game, b, dt, out, tx, tz, stand, guard = false) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, P = game.asPeanut;
  if (his(P) && held(b, 'carryLead', true, A)) {
    if (gap(game) <= A.handReach) { give(game, b, out, A); return out; }
    tx = d.x; tz = d.z; stand = false; guard = true;
  } else if (!his(P)) held(b, 'carryLead', false, A);
  if (d.state === 'sit' && b.t - b.sitAt < A.sitWait + 0.5) stand = true;
  if (STAND.has(d.state) || (d.state === 'grab' && d.grabbing === 'leg')) stand = true;
  if (d.trick) stand = true;
  const L = game.lead, braced = d.state === 'brace';
  const taut = L.taut || gap(game) > TUNE.leadLength - TIGHT;
  const squat = squatHolds(game);
  const pulling = !d.trick && !squat && (L.dragged || (braced && taut) || (taut && offWay(o, d, tx, tz)) || (guard && taut));
  if (braced || (squat && taut)) stand = true;
  pull(b, pulling, A, guard ? 0.5 : 1, out);
  if (held(b, 'sit', heading(game, A) && !following(d), A) && game.canSit && d.state !== 'sit' && b.t - b.sitAt >= A.sitEvery) {
    out.actions.push('sit'); b.sitAt = b.t;
  }
  const planted = d.state === 'brace' && d.stateT >= A.plantTreat, onThem = d.state === 'jump' && d.stateT >= A.jumpTreat;
  if (held(b, 'treat', planted || onThem, A) && game.pouch > 0 && b.t - b.treatAt >= A.treatEvery) {
    if (gap(game) <= A.handReach) { out.actions.push('treat'); b.treatAt = b.t; b.why = planted ? 'plant' : 'jump'; }
    else { tx = d.x; tz = d.z; stand = false; }
  }

  if (unwedge(game, b, dt, stand || !Number.isFinite(tx))) { tx = d.x; tz = d.z; stand = false; }
  if (stand || !Number.isFinite(tx)) return out;
  walk(game, b, tx, tz, dt, out.move);
  if (squat && intoHer(o, d, out.move)) { out.move.x = 0; out.move.z = 0; }
  return out;
}

function intoHer(o, d, move) {
  const C = TUNE.lead, m = Math.hypot(move.x, move.z);
  if (!(m > 1e-6)) return false;
  const rx = d.x - o.x, rz = d.z - o.z, along = (rx * move.x + rz * move.z) / m, side = Math.abs(rx * move.z - rz * move.x) / m;
  if (!(along > 0)) return false;
  return (along <= C.squatLook ? side : Math.hypot(along - C.squatLook, side)) < C.squatClear;
}

function unwedge(game, b, dt, standing) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, L = TUNE.leadLength, caught = game.lead.snagged;
  const w = b.wedge || (b.wedge = { ox: NaN, oz: NaN, dx: NaN, dz: NaN, t: 0, back: 0 });
  const moved = Math.hypot(o.x - w.ox, o.z - w.oz) + Math.hypot(d.x - w.dx, d.z - w.dz);
  w.ox = o.x; w.oz = o.z; w.dx = d.x; w.dz = d.z;
  if (w.back > 0) {
    w.back = caught || !los(o.x, o.z, d.x, d.z, game.leadRects) ? w.back : gap(game) < L - 0.5 ? 0 : w.back - dt;
    if (!(w.back > 0)) b.path = null;
    return w.back > 0;
  }
  const stuck = (homeAt(game, d.x, d.z) || following(d)) &&
    (caught || (!standing && gap(game) > L - TIGHT && moved < A.wedgeSpeed * dt));
  w.t = stuck ? w.t + dt : 0;
  if (w.t < A.wedgeFor - 1e-9) return false;
  w.t = 0; w.back = A.backFor; b.path = null;
  return true;
}

const ASKED_WALK = new Set(['bed', 'letIn', 'coffee', 'grab', 'clip', 'out']);
function morning(game, b, dt, out, g) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut;
  if (b.asked === 'walk') { b.left = Math.min(b.left, 0); if (b.phase === 'bed') b.early = true; }
  if (game.parkChaosOn && leadRun(game, b, dt, out, A)) return out;
  if (game.parkChaosOn && slideIn(game, b, dt, out, A)) return out;
  switch (b.phase) {
    case 'bed':
      if (!o.inBed) { enter(game, b, 'letIn'); return out; }
      b.left -= dt;
      if (held(b, 'up', b.left <= 0, A)) out.move.z = 1;
      return out;
    case 'letIn':
      if (game.crate.door.open || game.flags.crate || (b.slid && !game.parkChaosOn)) { enter(game, b, 'coffee'); return out; }
      if ((b.left -= dt) > 0) return out;
      if (held(b, 'crate', game.context === 'openCrate', A)) out.actions.push('context');
      return to(game, b, game.crate.at[0], game.crate.at[1], dt, out);
    case 'coffee': {
      const c = coffeeAt(game);
      if (b.away) {
        if (awayStep(game, b, b.away, dt, out)) return out;
        b.away = null; b.awayDone = true;
      }
      if (Math.hypot(o.x - c[0], o.z - c[1]) > CUP && (b.chaseT += dt) < 8) return to(game, b, c[0], c[1], dt, out);
      if (!b.coffee && game.context === 'use:coffee' && held(b, 'coffee', true, A)) { out.actions.push('context'); b.coffee = true; }
      const pl = b.plate;
      if (pl && pl.meal === 'toast' && pl.away && !b.awayDone && b.left <= A.coffee / 2 + 1e-9) {
        b.away = { where: pl.away, at: c, leg: 'go', t: 0 };
        return out;
      }
      if ((b.left -= dt) <= 0) enter(game, b, 'grab');
      return out;
    }
    case 'grab':
      if (game.leadAt !== 'hook') { enter(game, b, 'clip'); return out; }
      if ((b.left -= dt) > 0) return out;
      return to(game, b, game.hook[0], game.hook[1], dt, out);
    case 'clip':
      if (d.onLead) { enter(game, b, 'out'); return out; }
      if ((b.left -= dt) > 0) return out;
      b.chaseT += dt;
      if (held(b, 'clip', game.context === 'leadOn', A)) out.actions.push('context');
      if (b.chaseT > A.clipPatience && game.canSit && d.state !== 'sit' && b.t - b.sitAt >= A.sitEvery) { out.actions.push('sit'); b.sitAt = b.t; }
      if (d.state === 'sit' || gap(game) < 0.6) return out;
      return to(game, b, d.x, d.z, dt, out);
    case 'out':
      if (!d.onLead) { enter(game, b, 'clip'); b.left = 0; return out; }
      if ((b.left -= dt) <= 0) enter(game, b, 'go');
      return out;
  }
  return out;
}

const SLIDE_IN = new Set(['letIn', 'coffee', 'grab']);
function slideIn(game, b, dt, out, A) {
  const S = A.slideIn, d = game.dog, door = game.doors.find(x => x.id === ALFRESCO);
  if (!door || !SLIDE_IN.has(b.phase) || d.onLead || game.leadAt === 'her') { if (b.slide) b.slide = null; b.slideT = 0; return false; }
  const sx = door.side === 'left' ? -1 : 1;
  const past = (d.x - door.cx) * sx, off = Math.hypot(d.x - door.cx, d.z - door.cz);
  if (b.slide) {
    if (past < -THROUGH_IN) { b.slide = null; b.slid = true; b.path = null; return false; }
    if (off > S.leave) { b.slide = null; b.path = null; return false; }
    return to(game, b, door.cx - sx * S.inside, door.cz, dt, out);
  }
  b.slideT = past > 0 && off <= S.ask ? (b.slideT || 0) + dt : 0;
  if (b.slideT < S.wait) return false;
  b.slideT = 0; b.slide = { t: 0 }; b.path = null;
  return to(game, b, door.cx - sx * S.inside, door.cz, dt, out);
}
const THROUGH_IN = 0.4;

const LEAD_RUN = new Set(['letIn', 'coffee', 'grab', 'clip']);
function leadSay(game, b) {
  if (b.leadSay && (!game.talk || shouting(game.talk))) { tell(game, b.leadSay); b.leadSay = null; }
}
function leadRun(game, b, dt, out, A) {
  const P = game.asPeanut, L = P && P.chaos.lead, o = game.owner;
  leadSay(game, b);
  if (!L || o.inBed || !LEAD_RUN.has(b.phase)) { b.leadT = 0; b.leadHad = false; b.leadFetch = false; b.leadWalkT = 0; return false; }
  if (game.leadAt !== 'her') {
    if (!b.leadHad) return false;
    b.leadHad = false; b.leadT = 0; b.leadFetch = false; b.leadWalkT = 0;
    if (game.leadAt === 'hand') { enter(game, b, 'clip'); b.left = 0; }
    return false;
  }
  b.leadHad = true;
  if (L.state === 'lying') {
    b.leadFetch = false;
    const r = Math.hypot(o.x - L.x, o.z - L.z);
    if (L.fresh && r <= A.leadGive + 1e-9) {
      leadToHim(game);
      b.leadSay = SAY.leadOk; leadSay(game, b); b.leadSaid = b.t;
      caughtEv(game, 'lead:given');
      b.given = true; b.leadHad = false; b.leadT = 0;
      enter(game, b, 'clip'); b.left = 0;
      return true;
    }
    b.leadWalkT = (b.leadWalkT || 0) + dt;
    if (r <= A.handReach + 1e-9 || b.leadWalkT >= A.leadGiveUp - 1e-9) { leadToHim(game); b.leadHad = false; b.leadT = 0; b.leadWalkT = 0; enter(game, b, 'clip'); b.left = 0; return true; }
    goTo(game, b, L.x, L.z, dt, out);
    return true;
  }
  b.leadWalkT = 0;
  if ((b.leadT += dt) < A.leadKeep) return false;
  if (!b.leadFetch) { b.leadFetch = true; b.leadSay = SAY.give; leadSay(game, b); }
  if (o.couch) { up(out); return true; }
  if (gap(game) <= A.handReach) { if (game.dog.state !== 'munch') give(game, b, out, A); return true; }
  b.jog = true; b.jogK = A.caught.jogK;
  goTo(game, b, game.dog.x, game.dog.z, dt, out);
  return true;
}

function chase(game, b, dt, out) {
  const d = game.dog, A = TUNE.asPeanut;
  if (b.stunT > 0) { b.stunT -= dt; return out; }
  if (keepAway(game, b, dt, out)) return out;
  b.freeT += dt;
  const k = b.getaway;
  if (!k && held(b, 'clip', game.context === 'leadOn', A)) out.actions.push('context');
  const P = game.asPeanut;
  if (his(P) && !(k && P.carry.kind === 'thing') && gap(game) <= A.handReach && d.state !== 'munch' && held(b, 'fetchFree', true, A)) give(game, b, out, A);
  const slow = Math.hypot(d.vx, d.vz) < A.stopped;
  if (held(b, 'hand', slow && gap(game) <= A.handReach && d.state !== 'munch' && d.state !== 'proll', A) && game.pouch > 0 &&
    b.t - b.treatAt >= A.treatEvery) { out.actions.push('treat'); b.treatAt = b.t; b.why = 'free'; }
  if (b.freeT > A.freeSit && game.canSit && d.state !== 'sit' && b.t - b.sitAt >= A.sitEvery) { out.actions.push('sit'); b.sitAt = b.t; }
  if (k) return getaway(game, b, k, dt, out);
  if (gap(game) < 0.6) return out;
  return chaseWay(game, b, dt, out);
}
function chaseWay(game, b, dt, out) {
  const d = game.dog;
  const f = frontWay(game, b, d.x, d.z, out), r = road(game, b, f.tx, f.tz, f.stand, out, game.owner.x);
  if (r.stand) return out;
  walk(game, b, r.tx, r.tz, dt, out.move);
  return out;
}

export function startGetaway(b) {
  b.getaway = { phase: 'chase', left: 0, t: 0, wait: 0, hx: 0, hz: 0, callAt: -Infinity, sorryAt: -Infinity, at: null };
  b.stunT = TUNE.asPeanut.ripStun;
}
function getaway(game, b, k, dt, out) {
  const d = game.dog, o = game.owner, P = game.asPeanut, L = uproarLevel(game), U = TUNE.asPeanut.uproar;
  if (L === 1 && b.t - k.callAt >= U.callEvery - 1e-9) { k.callAt = b.t; tell(game, SAY.come); caughtEv(game, 'owner:call'); }
  else if (L === 3 && b.t - k.sorryAt >= U.sorryEvery - 1e-9) { k.sorryAt = b.t; tell(game, SAY.friendly); caughtEv(game, 'owner:sorry'); }
  if (game.parkChaosOn) {
    const hid = hidden(game);
    if (!hid && sees(game, d.x, d.z)) { if (k.at) { k.at[0] = d.x; k.at[1] = d.z; } else k.at = [d.x, d.z]; }
    if (hid && k.phase === 'chase') return search(game, b, k, dt, out);
  }
  const r = pursue(game, b, k, dt, out, Infinity, () => chaseWay(game, b, dt, out));
  if (b.jog && L >= 2) b.jogK = L === 3 ? U.run : U.jog;
  if (r === 'dodge') caughtEv(game, 'getaway:dodge');
  else if (r === 'got') {
    if (putLeadOn(d, o)) {
      const back = !!game.parkChaosOn && giveBack(game, P);
      game.leadAt = 'dog'; game.trailing = false; dropSandwich(game);
      P.ev.push('leadOn');
      caughtEv(game, 'getaway:caught');
      const F = TUNE.leadFeel;
      cue(o, 'ruffle', game.parkChaosOn ? F.clipHold + F.ruffleOut : undefined);
      if (game.parkChaosOn) go(d, 'clipped', game);
      tell(game, back ? SAY.sorry : SAY.got);
      endCaught(b, game);
    } else { k.phase = 'chase'; k.wait = 0; }
  }
  return out;
}

function search(game, b, k, dt, out) {
  const o = game.owner, at = k.at || (k.at = [o.x, o.z]);
  k.wait = 0;
  if (Math.hypot(at[0] - o.x, at[1] - o.z) > NEAR) return goTo(game, b, at[0], at[1], dt, out);
  const a = b.t * TUNE.asPeanut.uproar.look;
  out.move.x = Math.sin(a) * STARE; out.move.z = Math.cos(a) * STARE;
  return out;
}

const R = { tx: 0, tz: 0, stand: false };
export const crossRoad = (game, b, tx, tz, stand, out, kx) => road(game, b, tx, tz, stand, out, kx);
function road(game, b, tx, tz, stand, out, kx) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut;
  R.tx = tx; R.tz = tz; R.stand = stand;
  if (Number.isFinite(tx) && !b.crossing) {
    const mine = o.z > ROAD_MID ? 0 : 1, theirs = tz > ROAD_MID ? 0 : 1;
    if (mine !== theirs) {
      const kz = KERB[mine];
      if (Math.hypot(o.x - kx, o.z - kz) > 0.5) { R.tx = kx; R.tz = kz; b.kerbSat = false; b.kerbAt = NaN; }
      else {
        R.stand = true; R.tx = kx; R.tz = kz;
        const chasing = !d.onLead;
        if (!Number.isFinite(b.kerbAt)) b.kerbAt = b.t;
        if (!chasing && !b.kerbSat && game.canSit && d.state !== 'sit' && held(b, 'kerb', true, A)) { out.actions.push('sit'); b.kerbSat = true; b.sitAt = b.t; }
        const long = !!game.parkChaosOn && b.t - b.kerbAt >= A.kerb.wait - 1e-9;
        if ((b.kerbSat || chasing || long) && d.state !== 'sit' && d.state !== 'munch' && (long ? nearClear(game, kx) : clearAt(game, kx, mine))) {
          b.crossing = true; b.kerb = [kx, OVER[mine]]; b.kerbAt = NaN;
        }
      }
    }
  }
  if (b.crossing) {
    R.tx = b.kerb[0]; R.tz = b.kerb[1]; R.stand = false;
    if (Math.abs(o.z - R.tz) < 0.4) b.crossing = false;
  }
  return R;
}

function pull(b, pulling, A, k, out) {
  if (held(b, 'pull', pulling, A, k) && b.restT <= b.t && b.t >= b.pullNext) {
    out.actions.push('pull');
    b.pullNext = b.t + A.pullEvery * (1 + (b.rand() * 2 - 1) * A.jitter);
    if (++b.pullTaps >= A.pullBurst) { b.pullTaps = 0; b.restT = b.t + A.pullRest * (1 + b.rand() * A.jitter); }
  } else if (!pulling) b.pullTaps = 0;
}

const gap = game => Math.hypot(game.dog.x - game.owner.x, game.dog.z - game.owner.z);
const COFFEE = new WeakMap();
function coffeeAt(game) {
  let c = COFFEE.get(game.world);
  if (!c) { c = thingsOf(game.world).find(t => t.id === 'coffee').at; COFFEE.set(game.world, c); }
  return c;
}

function held(b, key, cond, A, k = 1) {
  const s = b.seen[key] || (b.seen[key] = { since: -1, after: 0 });
  if (!cond) { s.since = -1; return false; }
  if (s.since < 0) { s.since = b.t; s.after = A.react * k * (1 + (b.rand() * 2 - 1) * A.jitter); }
  return b.t - s.since >= s.after;
}

function offWay(o, d, tx, tz) {
  if (!Number.isFinite(tx)) return true;
  const ax = tx - o.x, az = tz - o.z, bx = d.x - o.x, bz = d.z - o.z, la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
  if (la < 0.5 || lb < 1e-6) return true;
  return (ax * bx + az * bz) / (la * lb) < 0.35;
}

function heading(game, A) {
  const d = game.dog;
  if (d.state === 'lunge') return true;
  const near = q => {
    const dx = q.x - d.x, dz = q.z - d.z, r = Math.hypot(dx, dz);
    return r < A.sitNear && r > 1e-6 && (d.vx * dx + d.vz * dz) / r > 0.6;
  };
  for (const p of game.cast) if (!p.family && !p.apart && !(p.downT > 0) && near(p)) return true;
  for (const q of game.parkDogs) if (near(q)) return true;
  return !!game.fenceDog && near(game.fenceDog);
}

function to(game, b, x, z, dt, out) { walk(game, b, x, z, dt, out.move); return out; }

const pass = game => i => !game.doors[i].manual || game.doors[i].open;
const anyDoor = game => i => game.doors[i].kind !== 'crate';
function walk(game, b, x, z, dt, move) {
  const o = game.owner;
  b.replan -= dt;
  if (!b.path || b.replan <= 0 || Math.hypot(x - b.gx, z - b.gz) > 1) {
    const p = findPath(game.personGrid, [o.x, o.z], [x, z], pass(game)) || findPath(game.personGrid, [o.x, o.z], [x, z], anyDoor(game));
    b.path = p ? smooth(p, grown(game)).slice(1) : null;
    b.replan = REPLAN; b.gx = x; b.gz = z;
  }
  const path = b.path;
  while (path && path.length > 1 && Math.hypot(path[0][0] - o.x, path[0][1] - o.z) < NEAR) path.shift();
  const px = path && path.length ? path[0][0] : x, pz = path && path.length ? path[0][1] : z;
  const dx = px - o.x, dz = pz - o.z, len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const k = (path && path.length > 1 ? 1 : Math.min(1, len / 0.4)) * 0.92;
  move.x = dx / len * k; move.z = dz / len * k;
  if (game.parkChaosOn) {
    const wants = k > 0.3;
    unstick(b.stall || (b.stall = createStall()), o, dx / len, dz / len, wants, dt, TUNE.body.r, game.dog.onLead ? game.solidRects : game.youRects, AROUND);
    if (wants) { move.x = AROUND[0] * k; move.z = AROUND[1] * k; }
  }
}
const AROUND = [0, 0];
const GROWN = new WeakMap();
function grown(game) {
  let g = GROWN.get(game.solidRects);
  if (!g) { g = game.solidRects.map(r => [r[0] - 0.2, r[1] - 0.2, r[2] + 0.2, r[3] + 0.2]); GROWN.set(game.solidRects, g); }
  return g;
}

const NEAR_LANE = 25, FAR_LANE = 40, DUE = 1;
function nearClear(game, x) {
  const near = TUNE.asPeanut.kerb.near;
  for (const c of game.traffic.cars) {
    if (!c.on) continue;
    const coming = (x - c.x) * c.dir;
    if (coming > -3 && coming < near) return false;
  }
  return true;
}
function clearAt(game, x, side) {
  const tr = game.traffic, half = TUNE.cars.size[0] / 2, drive = TUNE.cars.speed * DUE;
  const nearEnd = x - (tr.road[0] - half), farEnd = tr.road[2] + half - x;
  if (tr.wait < DUE && (nearEnd - drive < NEAR_LANE || farEnd - drive < FAR_LANE)) return false;
  for (const c of tr.cars) {
    if (!c.on) continue;
    const coming = (x - c.x) * c.dir;
    if (coming > -3 && coming < (c.lane === 1 - side ? NEAR_LANE : FAR_LANE)) return false;
  }
  return true;
}

const DUTY = { tx: 0, tz: 0, stand: false };
function pooDuty(game, b, outWithHer) {
  const P = game.poo, o = game.owner, d = game.dog, A = TUNE.asPeanut;
  if (!P) return null;
  DUTY.stand = false;
  if (P.bagT > 0) { DUTY.tx = o.x; DUTY.tz = o.z; DUTY.stand = true; return DUTY; }
  if (!outWithHer && busy(b, game)) { held(b, 'pooSee', false, A); return null; }
  let q = null, bd = A.seeFar;
  for (const p of P.poos) {
    if (!p.on || p.bagging || p.acc) continue;
    const r = Math.hypot(p.x - o.x, p.z - o.z);
    if (r < bd && los(o.x, o.z, p.x, p.z, game.sightRects)) { bd = r; q = p; }
  }
  if (!held(b, 'pooSee', !!q, A)) q = null;
  if (q) {
    if (bd <= TUNE.poo.reach) {
      DUTY.tx = o.x; DUTY.tz = o.z; DUTY.stand = true;
      if (held(b, 'pooBag', true, A)) b.tapPoo = 'pickUp';
      return DUTY;
    }
    held(b, 'pooBag', false, A);
    DUTY.tx = q.x; DUTY.tz = q.z;
    return DUTY;
  }
  if (P.bags <= 0) return null;
  let bin = null, bx = 0, bz = 0;
  if (outWithHer && inRect(o.x, o.z, game.street.park)) {
    let best = A.binDetour;
    for (const k of P.bins) {
      if (k.kind !== 'park') continue;
      const r = Math.hypot(k.x - o.x, k.z - o.z);
      if (r < best) { best = r; bin = k; }
    }
    if (bin) { const s = binSide(game, bin); bx = s[0]; bz = s[1]; }
  } else if (outWithHer && !d.loose && (b.leg === 'home' && !inRect(o.x, o.z, game.street.park) || b.leg === 'walk' && outFront(game, b))) {
    for (const k of P.bins) if (k.kind === 'wheelie') bin = k;
    if (bin) { bx = bin.rect[2] + WHEELIE_OFF; bz = bin.z; }
  }
  if (!bin) return null;
  if (Math.hypot(o.x - bx, o.z - bz) <= 0.3 || game.bag === 'binIt' && Math.hypot(o.x - bx, o.z - bz) <= 1) {
    DUTY.tx = o.x; DUTY.tz = o.z; DUTY.stand = true;
    if (held(b, 'binIt', game.bag === 'binIt', A)) b.tapPoo = 'binIt';
    return DUTY;
  }
  DUTY.tx = bx; DUTY.tz = bz;
  return DUTY;
}
const WHEELIE_OFF = 0.45;
function outFront(game, b) {
  const o = game.owner, k = front(game), dw = game.world.rooms.driveway;
  if (b.way === 'garage' && !b.gDone) return false;
  return o.z > game.street.road[3] && (zoneOf(k, o.x, o.z) === 0 || !!dw && inRect(o.x, o.z, dw));
}
const SIDES = new WeakMap();
function binSide(game, bin) {
  let s = SIDES.get(bin);
  if (!s) { s = [bin.rect[0] - 0.45, bin.z]; SIDES.set(bin, s); }
  return s;
}

const WHINE_AT = 2.5;
const VISITING = p => p !== 'away' && p !== 'gone' && p !== 'done';
const GIVE_UP = 8;
const HUSH = new Set(['munch', 'sit']);

const LEAD_PHASES = new Set(['grab', 'clip', 'out', 'go']);
export function afterLead(game, b) {
  if (!b) return true;
  if (LEAD_PHASES.has(b.phase)) return true;
  if ((b.task && b.task.id === 'second') || (b.next && b.next.id === 'second')) return true;
  if (game.parkChaosOn && b.phase === 'home' && game.dog.loose) return true;
  const v = game.visit, day = game.day;
  if (v && VISITING(v.phase)) return true;
  return !!(day && day.moments.bedtime && clockHours(day) >= TUNE.asPeanut.bedtime - 1e-9);
}
export const busy = (b, game) => !!game.owner.couch || (!!b.task && b.doT > 0) || !!awayOf(b) || !!b.job;
export const freeToTug = (b, game) => !game.owner.inBed && !busy(b, game) && (!game.use || game.use.id === 'tug') && !b.caught &&
  !(!game.dog.onLead && ((b.phase === 'go' && game.leadAt === 'hand') || (b.phase === 'home' && game.dog.loose)));
const his = P => !!P && !!P.carry && P.carry !== P.chaos.toy && !P.carry.hers;
function offered(game, b, A) {
  const P = game.asPeanut, toy = P && P.carry && P.carry === P.chaos.toy;
  if (!toy) { b.tugFar = true; held(b, 'tug', false, A); return false; }
  const o = game.owner, d = game.dog, near = gap(game) <= TUNE.tug.offerReach;
  if (!near) b.tugFar = true;
  const sees = near && los(o.x, o.z, d.x, d.z, game.sightRects);
  return held(b, 'tug', sees && b.tugFar && !d.onLead && freeToTug(b, game) && d.state === 'steer', A);
}

function legOf(game, b) {
  if (b.phase !== 'go') return null;
  const o = game.owner, d = game.dog, park = game.street.park;
  if (game.day && game.day.moments.visitor && b.leg !== 'home') { b.leg = 'home'; b.path = null; }
  if (b.leg === 'walk' && inRect(o.x, o.z, park) && (inRect(d.x, d.z, park) || !d.onLead)) {
    b.leg = 'park'; b.parkT = 0; b.graceTo = b.herPark ? TUNE.asPeanut.herWalks.parkFor : 0; b.herPark = false;
  }
  if (b.leg === 'park') {
    let all = true;
    for (const f of Object.values(FLAGS)) if (!game.flags[f]) all = false;
    if (all && !b.giveIn && !(b.parkT < b.graceTo)) { b.leg = 'home'; b.path = null; }
  }
  if (b.leg !== 'park') endGiveIn(b);
  return b.leg || 'walk';
}

export function giveIn(b, game, place) {
  const o = game.owner, homeward = b.leg === 'home' && inRect(o.x, o.z, game.street.park);
  if (b.phase !== 'go' || !(b.leg === 'park' || homeward) || b.giveIn || !place) return false;
  const A = TUNE.asPeanut, W = A.walk, w = game.walk;
  b.leg = 'park';
  b.giveIn = { x: place.x, z: place.z, lingerT: 0, wait: A.react };
  b.parkT = Math.min(b.parkT, A.parkMax - W.giveGrace);
  b.graceTo = b.parkT + W.giveGrace;
  b.path = null;
  tell(game, GIVE_IN[((w ? w.no : 1) - 1 + GIVE_IN.length) % GIVE_IN.length]);
  return true;
}
export function endGiveIn(b) { if (b && b.giveIn) { b.giveIn = null; b.path = null; } }
const GV = { x: 0, z: 0, stand: false };
function givenIn(game, b, dt, A) {
  const g = b.giveIn, o = game.owner;
  if (!inRect(o.x, o.z, game.street.park) || b.parkT > A.parkMax) { endGiveIn(b); return null; }
  GV.x = g.x; GV.z = g.z; GV.stand = true;
  if (g.wait > 0) { g.wait -= dt; return GV; }
  if (game.dog.frenzy) return GV;
  if (Math.hypot(o.x - g.x, o.z - g.z) > A.lingerAt) { GV.stand = false; return GV; }
  if ((g.lingerT += dt) >= A.walk.giveLinger - 1e-9) { endGiveIn(b); return null; }
  return GV;
}

const HAND = 0.5;
const CLEAR = 2;
const KEEPS = new Set(['ball', 'stick']);
function keepAway(game, b, dt, out) {
  const P = game.asPeanut, H = P && P.walk, d = game.dog, o = game.owner, A = TUNE.asPeanut, K = A.walk.keep;
  if (!H || !game.day || !game.day.out || !game.walk || (H.keep && H.keep.phase === 'done')) return false;
  const hers = KEEPS.has(d.carry) && !d.onLead && !d.frenzy && !!game.street && inRect(d.x, d.z, game.street.park);
  let k = H.keep;
  if (!k) {
    if (!hers) return false;
    k = H.keep = { phase: 'come', t: 0, n: 0, left: 0, wait: 0, hx: 0, hz: 0, what: null, id: null };
  }
  if (k.phase === 'come' && !hers) { k.wait = 0; return false; }
  k.t += dt;
  if (k.phase === 'stumble') {
    if ((k.left -= dt) > 0) return true;
    k.phase = 'come'; k.wait = 0;
  } else if (k.phase === 'hold') {
    const s = k.what === 'stick' ? stickOf(game, k.id) : null;
    if (s) { s.x = o.x; s.z = o.z; }
    if ((k.left -= dt) > 0) return true;
    if (k.n >= K.rounds || k.t >= K.giveUp - 1e-9) { keepDone(game, k, P); return false; }
    keepThrow(game, k, P);
    return true;
  } else if (k.phase === 'reach') {
    if ((k.left -= dt) > 0) return true;
    k.phase = 'come'; k.wait = 0;
    if (!hers) return true;
    if (Math.hypot(d.x - (o.x + k.hx * HAND), d.z - (o.z + k.hz * HAND)) > K.reach + 1e-9) {
      k.phase = 'stumble'; k.left = K.recover;
      cue(o, 'stumble');
      tell(game, KEEP.dodge);
      H.dodges++;
      P.ev.push('keep:dodge');
    } else caughtIt(game, k, P);
    return true;
  }
  if (!hers) return false;
  if (k.t >= K.giveUp - 1e-9) { keepDone(game, k, P); return false; }
  return keepCome(game, b, k, dt, out);
}
function keepCome(game, b, k, dt, out) {
  const d = game.dog, o = game.owner, A = TUNE.asPeanut, K = A.walk.keep, g = gap(game);
  b.jog = true; b.jogK = K.jogK;
  if (g <= K.grabAt + 1e-9) {
    if ((k.wait += dt) >= A.react - 1e-9) {
      k.phase = 'reach'; k.left = K.windup; k.wait = 0;
      k.hx = g > 1e-6 ? (d.x - o.x) / g : Math.sin(o.heading); k.hz = g > 1e-6 ? (d.z - o.z) / g : Math.cos(o.heading);
      cue(o, 'reach', K.windup);
      game.asPeanut.ev.push('keep:grab');
      return out;
    }
  } else k.wait = 0;
  if (g < HAND) return out;
  const f = frontWay(game, b, d.x, d.z, out), r = road(game, b, f.tx, f.tz, f.stand, out, o.x);
  if (!r.stand) walk(game, b, r.tx, r.tz, dt, out.move);
  return out;
}
function caughtIt(game, k, P) {
  const d = game.dog, o = game.owner, w = game.walk, what = d.carry, id = d.carryId, n = w.sticks ? w.sticks.length : 0;
  dropCarry(game, o.x, o.z);
  k.what = what; k.id = null;
  if (what === 'stick') {
    const s = id ? stickOf(game, id) : w.sticks && w.sticks.length > n ? w.sticks[w.sticks.length - 1] : null;
    if (s) { s.at = 'hand'; k.id = s.id; }
  } else if (game.parkBall) game.parkBall.state = 'hand';
  k.phase = 'hold'; k.left = TUNE.tug.holdFor; k.n++;
  P.walk.caught++;
  cue(o, 'hold', TUNE.tug.holdFor);
  tell(game, KEEP.caught[(P.walk.caught - 1) % KEEP.caught.length]);
  P.ev.push('keep:caught');
}
function keepThrow(game, k, P) {
  const o = game.owner, K = TUNE.asPeanut.walk.keep, p = game.street.park;
  const len = K.throw[0] + game.walk.rand() * (K.throw[1] - K.throw[0]);
  const a0 = Math.atan2((p[0] + p[2]) / 2 - o.x, (p[1] + p[3]) / 2 - o.z);
  let hx = 0, hz = 0, far = -1, lx = 0, lz = 0, lf = -1;
  for (let i = 0; i < 12; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, ux = Math.sin(a), uz = Math.cos(a);
    const f = clearRun(game, o.x, o.z, ux, uz, len);
    if (f >= len - 0.1 - 1e-9 && clearOf(game, o.x + ux * f, o.z + uz * f, CLEAR)) { hx = ux; hz = uz; far = f; break; }
    if (f > lf) { lx = ux; lz = uz; lf = f; }
  }
  if (far < 0) { hx = lx; hz = lz; far = Math.max(0, lf); }
  if (k.what === 'stick') {
    const s = stickOf(game, k.id);
    if (s) Object.assign(s, { at: 'ground', x: o.x + hx * far, z: o.z + hz * far, dropped: true });
  } else if (game.parkBall && game.parkBall.state === 'hand') {
    const b = game.parkBall;
    b.x = o.x; b.z = o.z;
    throwPark(game, b, hx, hz, far);
  }
  k.phase = 'come'; k.wait = 0; k.what = null; k.id = null;
  P.ev.push('keep:throw');
}
function keepDone(game, k, P) {
  const o = game.owner;
  if (k.phase === 'hold' && k.what === 'stick') {
    const s = stickOf(game, k.id);
    if (s) Object.assign(s, { at: 'ground', x: o.x, z: o.z, dropped: true });
  }
  k.phase = 'done'; k.left = 0; k.wait = 0;
  P.ev.push('keep:done');
}
const stickOf = (game, id) => (id && game.walk && game.walk.sticks ? game.walk.sticks.find(q => q.id === id) || null : null);
function clearOf(game, x, z, r) {
  for (const q of game.cast || []) if (!q.gone && Math.hypot(q.x - x, q.z - z) < r) return false;
  for (const q of game.parkDogs || []) if (Math.hypot(q.x - x, q.z - z) < r) return false;
  return true;
}
export function endKeep(game) {
  const H = game.asPeanut && game.asPeanut.walk, k = H && H.keep, o = game.owner;
  o.hurry = 1;
  if (!k || k.phase === 'done') return;
  if (k.phase === 'hold' && k.what === 'stick') {
    const s = stickOf(game, k.id);
    if (s && s.at === 'hand') Object.assign(s, { at: 'ground', dropped: true });
  }
  if (o.cue && ((k.phase === 'reach' && o.cue.kind === 'reach') || (k.phase === 'hold' && o.cue.kind === 'hold'))) o.cue.kind = '';
  k.phase = 'come'; k.left = 0; k.wait = 0; k.what = null; k.id = null;
}

const STARE = 0.06;
const FOOD = 'food';
const CAUGHT_CUES = new Set(['stare', 'shout', 'reach', 'wipe']);
const ACCIDENT_CUES = new Set(['yuck', 'point']);

export function sees(game, x, z, cone = true) {
  const o = game.owner, A = TUNE.asPeanut, dx = x - o.x, dz = z - o.z, r = Math.hypot(dx, dz);
  if (blind(game)) return false;
  if (o.inBed || o.couch === 'lie' || r > A.seeFar + 1e-9 || !los(o.x, o.z, x, z, game.sightRects)) return false;
  if (r < 1e-6 || !cone) return true;
  const a = Math.atan2(dx, dz) - o.heading;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= A.caught.cone + 1e-9;
}

function notice(game, b) {
  const P = game.asPeanut, d = game.dog;
  if (!P) return;
  if (!b.caught && findAccident(game, b)) return;
  const it = P.carry;
  if (it && it === P.chaos.lead) return;
  if (it && it.id === FOOD) {
    if (!sees(game, d.x, d.z)) return;
    crime(b, game, 'big', it);
    if (b.plate && b.plate.state === 'taken') b.plate.missed = true;
    return;
  }
  if (it && it.what === 'box') {
    if (sees(game, d.x, d.z)) crime(b, game, 'big', it);
    return;
  }
  if ((!his(P) && !P.doing) || busy(b, game) || !sees(game, d.x, d.z)) return;
  if (P.doing === 'chew') {
    if (his(P) && it !== b.letGo) crime(b, game, 'big', 'chew');
    return;
  }
  crime(b, game, 'small', it || (d.wrecking && d.wrecking.target) || P.doing);
}

export function caughtWaits(game) {
  const d = game.dog, o = game.owner, v = game.visit, day = game.day, parcel = game.calls && game.calls.list.parcel;
  return !!d.frenzy || !!game.match || o.staggerT > 0 || !!(v && VISITING(v.phase)) || !!(parcel && parcel.waiting) ||
    !!(day && day.moments.bedtime && clockHours(day) >= TUNE.asPeanut.bedtime - 1e-9);
}

export function crime(b, game, size, what) {
  const k = b.caught, A = TUNE.asPeanut, C = A.caught;
  if (caughtWaits(game)) return false;
  if (size === 'accident') {
    if (k && k.size !== 'small') return false;
    startAccident(game, b, what, 'shout');
    return true;
  }
  if (size === 'big') {
    if ((k && k.size === 'big') || (!!what && typeof what === 'object' && what === b.letGo)) return false;
  } else if (k || b.t - b.caughtEnd < C.smallRest - 1e-9) return false;
  if (k && k.size === 'accident') leaveAccident(game, k);
  b.caught = { size, what, phase: size === 'big' ? 'shout' : 'notice', left: A.react, t: 0, wait: 0, hx: 0, hz: 0 };
  b.path = null;
  if (what === 'chew' && game.asPeanut) b.caught.item = game.asPeanut.carry;
  if (size === 'big') {
    cue(game.owner, 'shout');
    tell(game, what === 'chew' ? SAY.bigChew.replace('{thing}', thingName(b.caught.item)) : SAY.big);
    caughtEv(game, 'caught:big');
  }
  return true;
}

export function caughtStep(game, b, dt, out) {
  const k = b.caught;
  if (!k) return false;
  return k.size === 'big' ? caughtBig(game, b, k, dt, out) : k.size === 'accident' ? caughtAccident(game, b, k, dt, out)
    : caughtSmall(game, b, k, dt, out);
}

function caughtSmall(game, b, k, dt, out) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, C = A.caught, P = game.asPeanut;
  switch (k.phase) {
    case 'notice':
      if ((k.left -= dt) > 1e-9) return true;
      k.phase = 'stare'; k.left = C.stare;
      cue(o, 'stare', C.stare);
      o.cue.how = 'her';
      caughtEv(game, 'caught:stare');
      return true;
    case 'stare': {
      const g = gap(game);
      if (g > 1e-6) { out.move.x = (d.x - o.x) / g * STARE; out.move.z = (d.z - o.z) / g * STARE; }
      if ((k.left -= dt) > 1e-9) return true;
      k.phase = 'sigh'; k.left = TUNE.react.cues.sigh;
      cue(o, 'sigh');
      tell(game, SAY.sigh);
      caughtEv(game, 'caught:sigh');
      return true;
    }
    case 'sigh':
      if ((k.left -= dt) > 1e-9) return true;
      if (k.what && k.what.stash) { k.phase = 'unstash'; k.left = C.giveUp; return true; }
      if (his(P) && gap(game) <= A.handReach) { b.took = true; caughtEv(game, 'caught:took'); return caughtDone(b); }
      return caughtDone(b);
    case 'unstash': {
      const it = k.what.stash;
      if (Math.hypot(it.x - o.x, it.z - o.z) <= A.handReach) { putBack(game, it); caughtEv(game, 'caught:unstash'); return caughtDone(b); }
      if ((k.left -= dt) <= 0) return caughtDone(b);
      if (o.couch) { up(out); return true; }
      goTo(game, b, it.x, it.z, dt, out);
      return true;
    }
  }
  return caughtDone(b);
}

function caughtBig(game, b, k, dt, out) {
  const o = game.owner, A = TUNE.asPeanut, C = A.caught;
  if (k.phase === 'shout') {
    if ((k.left -= dt) > 1e-9) return true;
    k.phase = 'chase'; k.t = 0; k.wait = 0;
    return true;
  }
  if (k.phase === 'wriggle') {
    const w = wriggleStep(game, b, dt);
    if (w === 'free') { airGrab(game, b); letGoOf(b, k); return caughtDone(b); }
    if (w === 'lost') return gotHer(game, b, k);
    return true;
  }
  const r = pursue(game, b, k, dt, out, C.giveUp, null);
  if (r === 'dodge') caughtEv(game, 'caught:dodge');
  else if (r === 'got') {
    if (wriggleOn(game)) { startWriggle(game, b, k); return true; }
    return gotHer(game, b, k);
  } else if (r === 'gaveUp') {
    cue(o, 'hips');
    tell(game, SAY.fine);
    caughtEv(game, 'caught:gaveUp');
    letGoOf(b, k);
    return caughtDone(b);
  }
  return true;
}
function gotHer(game, b, k) {
  const o = game.owner, P = game.asPeanut;
  if (k.what === 'pen') { tell(game, SAY.got); cue(o, 'ruffle'); }
  else if (k.what === 'chew') { if (P && P.carry && P.carry === k.item) b.took = true; }
  else if (P && P.carry && P.carry === k.what) ownerTakes(game, P);
  caughtEv(game, 'caught:got');
  return caughtDone(b);
}
function letGoOf(b, k) {
  if (k.what && typeof k.what === 'object') b.letGo = k.what;
  else if (k.what === 'chew' && k.item) b.letGo = k.item;
}

export const wriggleOn = game => !!game.parkChaosOn && !!game.daily && !!game.asPeanut;
function startWriggle(game, b, k) {
  const W = TUNE.asPeanut.loop.wriggle, o = game.owner, d = game.dog;
  k.phase = 'wriggle';
  b.wriggle = { left: W.for, fill: 0, tap: Math.max(W.least, W.tap * Math.pow(W.harder, hardness(game, b))), big: k.size === 'big' };
  d.vx = 0; d.vz = 0; o.vx = 0; o.vz = 0;
  cue(o, 'reach', W.for);
  cue(d, 'wiggle', W.for);
  caughtEv(game, 'wriggle:on');
}
function hardness(game, b) {
  if (!b.hard) return 0;
  const h = game.day ? clockHours(game.day) : 0;
  return Math.max(0, b.hard - Math.floor((h - b.hardAt) / TUNE.asPeanut.loop.wriggle.ease + 1e-9));
}
export function wriggleTap(b) {
  const w = b && b.wriggle;
  if (w) w.fill = Math.min(1, w.fill + w.tap);
}
function wriggleStep(game, b, dt) {
  const w = b.wriggle, W = TUNE.asPeanut.loop.wriggle;
  if (!w) return 'lost';
  if (w.fill >= 1 - 1e-9) {
    if (w.big) { b.hard = hardness(game, b) + 1; b.hardAt = game.day ? clockHours(game.day) : 0; }
    endWriggle(game, b); caughtEv(game, 'wriggle:free'); return 'free';
  }
  w.fill = Math.max(0, w.fill - W.fade * dt);
  if ((w.left -= dt) <= 1e-9) { endWriggle(game, b); caughtEv(game, 'wriggle:lost'); return 'lost'; }
  return '';
}
function endWriggle(game, b) {
  b.wriggle = null;
  const o = game.owner, d = game.dog;
  if (o.cue && o.cue.kind === 'reach') o.cue.kind = '';
  if (d.cue && d.cue.kind === 'wiggle') d.cue.kind = '';
}
export function wriggleHook(game) {
  const P = game.asPeanut, b = P && P.brain, d = game.dog, o = game.owner;
  if (!b || !wriggleOn(game)) return;
  const shoe = P.chaos.items.find(q => q.what === 'shoe' && q.state === 'home');
  if (shoe && !P.carry) take(game, P, shoe);
  Object.assign(o, { x: d.x + 0.75, z: d.z, vx: 0, vz: 0, heading: -Math.PI / 2, couch: null });
  d.heading = Math.PI / 2;
  b.caught = { size: 'big', what: 'chew', item: P.carry, phase: 'wriggle', left: 0, t: 0, wait: 0, hx: -1, hz: 0 };
  b.path = null; b.task = null;
  startWriggle(game, b, b.caught);
  b.wriggle.fill = 0.55;
}
function airGrab(game, b) {
  cue(game.owner, 'stumble');
  tell(game, SAY.air);
}

function pursue(game, b, k, dt, out, giveUp, way) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, C = A.caught;
  switch (k.phase) {
    case 'stumble':
      k.t += dt;
      if ((k.left -= dt) > 1e-9) return '';
      k.phase = 'chase'; k.wait = 0;
      return '';
    case 'reach':
      k.t += dt;
      if ((k.left -= dt) > 1e-9) return '';
      if (Math.hypot(d.x - (o.x + k.hx * HAND), d.z - (o.z + k.hz * HAND)) > C.reach + 1e-9) {
        k.phase = 'stumble'; k.left = C.recover; k.wait = 0;
        cue(o, 'stumble');
        return 'dodge';
      }
      return 'got';
  }
  k.t += dt;
  if (k.t >= giveUp - 1e-9) return 'gaveUp';
  b.jog = true; b.jogK = C.jogK;
  if (o.couch) { up(out); return ''; }
  const g = gap(game);
  if (g <= C.grabAt + 1e-9) {
    if ((k.wait += dt) >= A.react - 1e-9) {
      k.phase = 'reach'; k.left = C.windup; k.wait = 0;
      k.hx = g > 1e-6 ? (d.x - o.x) / g : Math.sin(o.heading); k.hz = g > 1e-6 ? (d.z - o.z) / g : Math.cos(o.heading);
      cue(o, 'reach', C.windup);
      return '';
    }
  } else k.wait = 0;
  if (g < HAND) return '';
  if (way) way(); else goTo(game, b, d.x, d.z, dt, out);
  return '';
}

function caughtDone(b) { b.caught = null; b.caughtEnd = b.t; b.path = null; b.wriggle = null; return false; }
function caughtEv(game, e) { if (game.asPeanut) game.asPeanut.ev.push(e); }
export function endCaught(b, game = null) {
  if (!b) return;
  endJob(b, game);
  const k = b.caught;
  b.jog = false;
  if (b.wriggle && game) endWriggle(game, b); else b.wriggle = null;
  if (b.getaway) { b.getaway = null; b.stunT = 0; if (game && game.owner.cue && game.owner.cue.kind === 'reach') game.owner.cue.kind = ''; }
  if (game) game.owner.hurry = 1;
  if (!k) return;
  b.caught = null; b.path = null;
  if (k.size === 'accident' && game) leaveAccident(game, k);
  const c = game && game.owner.cue;
  if (c && (CAUGHT_CUES.has(c.kind) || (k.size === 'accident' && ACCIDENT_CUES.has(c.kind)))) c.kind = '';
}

const AT_WEE = 0.4;
const AT_POO = 0.1;

const YARD_MID = new WeakMap();
function yardMid(game) {
  let m = YARD_MID.get(game.world);
  if (!m) { const r = game.world.rooms.rear_yard; m = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; YARD_MID.set(game.world, m); }
  return m;
}
function inReach(game) {
  const d = game.dog;
  return indoorsAt(game, d.x, d.z) && !(!game.crate.door.open && bedSide(game, d.x, d.z)) && !d.onLead && !d.loose && !d.frenzy;
}
function findAccident(game, b) {
  const Z = game.poo, o = game.owner, AC = TUNE.asPeanut.accident;
  if (!Z || !game.daily || o.inBed || o.couch === 'lie' || caughtWaits(game)) return false;
  for (const q of Z.wees) {
    if (q.on && q.acc && !q.found && Math.hypot(q.x - o.x, q.z - o.z) <= AC.step + 1e-9) { startAccident(game, b, q, 'found'); return true; }
  }
  for (const q of Z.poos) {
    if (!q.on || !q.acc || q.found || q.bagging || Math.hypot(q.x - o.x, q.z - o.z) > AC.find + 1e-9 || !sees(game, q.x, q.z)) continue;
    startAccident(game, b, q, 'found');
    return true;
  }
  return false;
}
function smellWalk(game, b, dt, out) {
  const Z = game.poo, o = game.owner, w = game.work, AC = TUNE.asPeanut.accident;
  if (!Z || o.inBed || b.caught || (b.task && b.doT > 0) || awayOf(b) || (w && w.now)) { b.smell = null; return false; }
  let q = null, best = Infinity;
  for (const l of [Z.wees, Z.poos]) {
    for (const p of l) {
      if (!p.on || !p.acc || p.found || p.bagging || game.time - (p.since || 0) < AC.smell - 1e-9) continue;
      const r = Math.hypot(p.x - o.x, p.z - o.z);
      if (r < best) { best = r; q = p; }
    }
  }
  if (!q) { b.smell = null; return false; }
  if (!b.smell || b.smell.q !== q) b.smell = { q, t: 0 };
  if (best <= AC.find + 1e-9 && sees(game, q.x, q.z)) {
    b.smell = null;
    startAccident(game, b, q, 'found');
    return true;
  }
  if ((b.smell.t += dt) > AC.giveUp) {
    b.smell = null;
    if (best <= AC.find + 1e-9) { startAccident(game, b, q, 'found'); return true; }
    q.since = game.time;
    return false;
  }
  if (o.couch) { up(out); return true; }
  goTo(game, b, q.x, q.z, dt, out);
  return true;
}
export function startAccident(game, b, q, phase) {
  const c = game.owner.cue;
  if (c && CAUGHT_CUES.has(c.kind)) c.kind = '';
  if (b.caught && b.caught.size === 'accident') leaveAccident(game, b.caught);
  q.found = true;
  b.caught = { size: 'accident', what: q, kind: game.poo.wees.includes(q) ? 'wee' : 'poo', phase: '', left: 0, t: 0, wait: 0, hx: 0, hz: 0, held: false };
  accidentTo(game, b, b.caught, phase);
}
function accidentTo(game, b, k, phase) {
  const o = game.owner, A = TUNE.asPeanut, AC = A.accident, q = k.what;
  k.phase = phase; k.wait = 0; b.path = null;
  switch (phase) {
    case 'found': cue(o, 'yuck'); tell(game, SAY.ugh); caughtEv(game, 'accident:found'); k.left = A.react; break;
    case 'shout': cue(o, 'shout'); tell(game, SAY.no); caughtEv(game, 'caught:accident'); k.left = A.react; break;
    case 'collar': k.left = AC.herFor; break;
    case 'out': k.left = AC.outFor; break;
    case 'back': k.left = AC.giveUp; break;
    case 'clean':
      o.vx = 0; o.vz = 0;
      if (k.kind !== 'wee') { k.left = A.react; break; }
      o.heading = Math.atan2(q.x - o.x, q.z - o.z) - Math.PI / 2;
      cue(o, 'wipe');
      o.cue.how = 'at'; o.cue.lx = q.x; o.cue.lz = q.z;
      k.left = TUNE.react.cues.wipe;
      caughtEv(game, 'accident:wipe');
      break;
  }
}
function holdAccident(game, k) {
  const c = game.owner.cue;
  if (c && (CAUGHT_CUES.has(c.kind) || ACCIDENT_CUES.has(c.kind))) c.kind = '';
  k.held = true;
}
function leaveAccident(game, k) {
  if (k.what) { k.what.found = false; k.what.since = game.time; }
  if (k.phase === 'out' || k.phase === 'collar') game.dog.collar = false;
}
function giveUp(game, q, kind) {
  if (kind === 'poo') { q.acc = false; q.found = false; }
  else { q.found = false; q.since = game.time; }
}
function caughtAccident(game, b, k, dt, out) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, AC = A.accident, q = k.what;
  k.t += dt;
  if (k.held) { k.held = false; if (k.phase === 'clean' && q && q.on) accidentTo(game, b, k, 'clean'); }
  if (!q || !q.on) {
    if (k.phase === 'clean' && q) { q.acc = false; q.found = false; caughtEv(game, 'accident:clean'); }
    if (k.phase === 'out' || k.phase === 'collar' || k.phase === 'wriggle') d.collar = false;
    return caughtDone(b);
  }
  switch (k.phase) {
    case 'wriggle': {
      const w = wriggleStep(game, b, dt);
      if (w === 'free') { d.collar = false; airGrab(game, b); accidentTo(game, b, k, 'back'); }
      else if (w === 'lost') { cue(o, 'point'); accidentTo(game, b, k, 'out'); }
      return true;
    }
    case 'found':
    case 'shout':
      if ((k.left -= dt) > 1e-9) return true;
      accidentTo(game, b, k, !inReach(game) ? 'back' : k.phase === 'found' ? 'shout' : 'collar');
      return true;
    case 'collar':
      if (!inReach(game)) { accidentTo(game, b, k, 'back'); return true; }
      if (gap(game) <= A.handReach + 1e-9) {
        if (d.state !== 'steer') go(d, 'steer', game);
        d.collar = true;
        if (game.asPeanut && game.asPeanut.his) game.asPeanut.his.collarT = 0;
        if (wriggleOn(game)) { startWriggle(game, b, k); return true; }
        cue(o, 'point');
        accidentTo(game, b, k, 'out');
        return true;
      }
      if ((k.left -= dt) <= 1e-9) { accidentTo(game, b, k, 'back'); return true; }
      if (o.couch) { up(out); return true; }
      goTo(game, b, d.x, d.z, dt, out);
      return true;
    case 'out': {
      if (!d.collar) { accidentTo(game, b, k, 'back'); return true; }
      const m = yardMid(game), there = Math.hypot(o.x - m[0], o.z - m[1]) <= AC.at + 1e-9;
      if ((there && inRect(d.x, d.z, game.world.rooms.rear_yard)) || (k.left -= dt) <= 1e-9) {
        d.collar = false;
        caughtEv(game, 'accident:out');
        accidentTo(game, b, k, 'back');
        return true;
      }
      if (!there) goTo(game, b, m[0], m[1], dt, out);
      return true;
    }
    case 'back': {
      const r = Math.hypot(o.x - q.x, o.z - q.z);
      if (r <= (k.kind === 'wee' ? AT_WEE : TUNE.poo.reach - AT_POO) + 1e-9) { accidentTo(game, b, k, 'clean'); return true; }
      if ((k.left -= dt) <= 1e-9) { giveUp(game, q, k.kind); return caughtDone(b); }
      if (o.couch) { up(out); return true; }
      goTo(game, b, q.x, q.z, dt, out);
      return true;
    }
    case 'clean':
      if (k.kind === 'wee') {
        o.vx = 0; o.vz = 0;
        if ((k.left -= dt) > 1e-9) return true;
        q.on = false; q.acc = false; q.found = false;
        caughtEv(game, 'accident:clean');
        return caughtDone(b);
      }
      if (q.bagging) return true;
      if ((k.wait += dt) > AC.giveUp) { giveUp(game, q, k.kind); return caughtDone(b); }
      if ((k.left -= dt) <= 1e-9) { b.tapPoo = 'pickUp'; k.left = A.react; }
      return true;
  }
  return caughtDone(b);
}

export function partOf(game, b) {
  const day = game.day;
  if (!day) return null;
  if (day.moments.visitor) return 'visitor';
  if (b.second && b.phase !== 'go') return 'home';
  if (b.phase === 'go') return b.leg || 'walk';
  if (b.phase === 'home') return 'home';
  return 'morning';
}

const hangs = (game, b) => game.leadAt === 'hand' && !game.dog.onLead && !game.dog.loose && !b.herWalk && !walkOn(b) &&
  walkOpen(game, b);
const walkOn = b => [b.task, b.next].some(t => !!t && (t.id === 'herWalk' || t.id === 'second'));
function herLead(game, b, dt, out, A) {
  const P = game.asPeanut, L = P && P.chaos.lead, o = game.owner, d = game.dog;
  if (!L) return false;
  leadSay(game, b);
  const open = walkOpen(game, b);
  if (b.herWalk && !open) b.herWalk = null;
  if (game.leadAt !== 'her') {
    b.leadT = 0; b.leadWalkT = 0; b.leadFetch = false;
    if (b.herWalk && !(game.work && game.work.now) && b.task && b.task.id === 'computer') b.pulledOff = true;
    if (b.herWalk) unWater(b);
    if (b.herWalk && freeForHer(game, b)) {
      dropForHer(game, b);
      b.next = { id: 'herWalk', i: 0, steps: [{ kind: 'her', reach: TUNE.peanut.leadReach, limit: A.herWalks.herFor }, { kind: 'do', fn: clipHer }] };
      b.herWalk = null;
    } else if (hangs(game, b)) game.leadAt = 'hook';
    return false;
  }
  if (L.state === 'lying') {
    b.leadFetch = false;
    const r = Math.hypot(o.x - L.x, o.z - L.z);
    if (L.fresh && r <= A.leadGive + 1e-9) { answer(game, b); return false; }
    b.leadT = (b.leadT || 0) + dt;
    if (open && (b.leadT < A.leadKeep || !freeForHer(game, b))) return false;
    b.leadWalkT = (b.leadWalkT || 0) + dt;
    if (r <= A.handReach + 1e-9 || b.leadWalkT >= A.leadGiveUp - 1e-9) { leadToHim(game); b.leadT = 0; b.leadWalkT = 0; return false; }
    goTo(game, b, L.x, L.z, dt, out);
    return true;
  }
  b.leadWalkT = 0;
  if (open || (b.leadT = (b.leadT || 0) + dt) < A.leadKeep) { if (open) { b.leadT = 0; b.leadFetch = false; } return false; }
  if (!b.leadFetch) { b.leadFetch = true; b.leadSay = SAY.give; leadSay(game, b); }
  if (o.couch) { up(out); return true; }
  if (gap(game) <= A.handReach) { if (d.state !== 'munch') give(game, b, out, A); return true; }
  b.jog = true; b.jogK = A.caught.jogK;
  goTo(game, b, d.x, d.z, dt, out);
  return true;
}
function unWater(b) {
  if (b.next && b.next.id === 'garden') b.next = null;
  if (b.task && b.task.id === 'garden' && b.task.i === 0) { b.task = null; b.doT = 0; }
}
const WALK_EV = { go: 'lead:walk', after: 'lead:after', rest: 'lead:justWent', enough: 'lead:enough' };
function answer(game, b) {
  const why = walkAnswer(game, b), w = game.work && game.work.now;
  leadToHim(game);
  b.leadT = 0; b.leadWalkT = 0;
  if (why === 'go' || why === 'after') { b.herWalk = { why }; cue(game.owner, 'smile'); }
  else game.leadAt = 'hook';
  if (!why) return;
  b.leadSay = why === 'go' ? SAY.walkOk : why === 'after' ? SAY.walkAfter[w] || SAY.walkAfter.call : why === 'rest' ? SAY.justWent : SAY.enough;
  leadSay(game, b);
  caughtEv(game, WALK_EV[why]);
}
function clipHer(game, b) {
  const d = game.dog;
  if (game.leadAt !== 'hand' || d.loose || !putLeadOn(d, game.owner)) return false;
  game.leadAt = 'dog';
  game.asPeanut.ev.push('leadOn');
  walkAgain(game, b);
  b.herPark = true; b.herWalks++;
  return true;
}

export function walkAgain(game, b) {
  b.second = true; b.task = null; b.next = null; b.wantWork = false; b.wantOut = false;
  b.way = null; b.wayHome = null; b.gDone = false; b.gShutT = 0; b.crossing = false; b.kerb = null; b.kerbSat = false; b.kerbAt = NaN;
  enter(game, b, 'out');
}

function home(game, b, dt, out) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, P = game.asPeanut, k = front(game), v = game.visit;
  if (b.job && (d.loose || d.frenzy || (v && VISITING(v.phase)) || d.onLead || (game.day && game.day.moments.bedtime && clockHours(game.day) >= A.bedtime - 1e-9) ||
    (game.calls && game.calls.list.parcel && game.calls.list.parcel.waiting))) endJob(b, game);
  if (d.loose) {
    b.task = null; b.stopping = false;
    if (o.couch) return up(out);
    if (game.parkChaosOn && game.leadAt === 'hook') return goTo(game, b, game.hook[0], game.hook[1], dt, out);
    return chase(game, b, dt, out);
  }
  b.freeT = 0;
  if (d.frenzy) { b.task = null; return calm(game, b, out); }
  if (game.parkChaosOn && herLead(game, b, dt, out, A)) return out;
  if (v && VISITING(v.phase)) {
    b.task = null; b.stopping = false;
    if (o.food) stopFeed(game);
    if (o.couch && !(game.parkChaosOn && o.couch === 'sit' && (guestSat(v, k) || withGuest(v, k, b)))) return up(out);
    return game.parkChaosOn ? visitLoose(game, b, dt, out, v, k) : visit(game, b, dt, out, v, k);
  }
  if (game.day && game.day.moments.bedtime && clockHours(game.day) >= A.bedtime - 1e-9) {
    if (b.caught || b.getaway) endCaught(b, game);
    if (o.food) stopFeed(game);
    return bedtime(game, b, dt, out, A);
  }
  if (d.onLead) { b.task = null; return bringIn(game, b, dt, out, k); }
  b.chaseT = 0;
  const parcel = game.calls && game.calls.list.parcel;
  if (parcel && parcel.waiting) {
    b.task = null;
    if (o.couch) return up(out);
    if (!k.door.open) return tapAt(game, b, dt, out, k.doorIn, 'openDoor', 'parcel');
    return goTo(game, b, k.door.cx, k.door.cz, dt, out);
  }
  if (job(game, b, dt, out)) return out;
  doubleTake(game, b);
  if (game.daily) {
    notice(game, b);
    if (caughtStep(game, b, dt, out)) return out;
    if (smellWalk(game, b, dt, out)) return out;
  } else {
    if (fetch(game, b, dt, out, P, A)) return out;
    if (stop(game, b, dt, out, P, A)) return out;
  }
  const duty = pooDuty(game, b, false);
  if (duty) {
    if (duty.stand) return out;
    if (o.couch) return up(out);
    return goTo(game, b, duty.tx, duty.tz, dt, out);
  }
  if (P && !P.meal.done) return mealRun(game, b, dt, out, P.meal, A, 'breakfast');
  if (P && P.dinner && !P.dinner.done && dinnerOn(game)) { b.task = null; return mealRun(game, b, dt, out, P.dinner, A, 'dinner'); }
  hoseDown(game, b, A);
  gardenWater(game, b);
  const hosing = game.parkChaosOn && b.task && b.task.id === 'hose';
  if (k.door.open && !busy(b, game) && !(b.task && b.task.id === 'front') && !hosing && d.z > k.door.cz + 0.4 && zoneOf(k, d.x, d.z) === 2) {
    if (o.couch) return up(out);
    return tapAt(game, b, dt, out, k.doorIn, 'closeDoor', 'shut');
  }
  const w = game.work;
  if (w && w.now && !atDesk(game) && !(b.offT > 0) && !(b.task && (b.task.id === 'computer' || b.task.id === 'front' || b.task.id === 'yard'))) {
    b.task = null; b.wantWork = true;
  }
  const day = game.day;
  if (day && day.moments.couch && !day.moments.bedtime && !(b.task && b.task.id === 'evening')) { b.task = null; b.next = null; b.evening = true; }
  return errand(game, b, dt, out, A);
}

const SHUT_AT = 0.45;
const DEEP = 0.7;
const ROUND = [[10.25, 10.1], [8.6, 7.2]];
const SLIPPED = 0.6;
function bedtime(game, b, dt, out, A) {
  const o = game.owner, d = game.dog, pen = game.world.penStart, L = game.world.rooms.laundry;
  b.task = null; b.next = null; b.stopping = false;
  if (o.couch) return up(out);
  const herIn = inRect(d.x, d.z, L);
  if (d.onLead) {
    b.bedNear = false; held(b, 'bedClip', false, A); held(b, 'bedShut', false, A);
    const out2 = !herIn && bedSide(game, d.x, d.z);
    if (out2 || (herIn && inRect(o.x, o.z, L) && d.x >= pen[0] - DEEP)) {
      if (held(b, 'bedOff', game.context === 'leadOff', A)) out.actions.push('context');
      return onLead(game, b, dt, out, NaN, NaN, true);
    }
    held(b, 'bedOff', false, A);
    const tx = pen[0] + DEEP, tz = pen[1], r = goTarget(game, b, tx, tz, out);
    return onLead(game, b, dt, out, r.tx, r.tz, r.stand || Math.hypot(o.x - tx, o.z - tz) < NEAR);
  }
  held(b, 'bedOff', false, A);
  if (bedSide(game, d.x, d.z)) {
    b.bedNear = false; held(b, 'bedClip', false, A);
    if (!game.crate.door.open) return out;
    if (!(b.round < ROUND.length) && inRect(o.x, o.z, L)) b.round = 0;
    if (b.round < ROUND.length) {
      const w = ROUND[b.round];
      if (Math.hypot(o.x - w[0], o.z - w[1]) <= NEAR * 2) b.round++;
      else return goTo(game, b, w[0], w[1], dt, out);
    }
    const c = game.world.crate, at = [c.x - c.w / 2 - SHUT_AT, c.z];
    return tapAt(game, b, dt, out, at, 'closeCrate', 'bedShut');
  }
  held(b, 'bedShut', false, A); b.round = ROUND.length;
  if (game.leadAt === 'hook') return goTo(game, b, game.hook[0], game.hook[1], dt, out);
  const g = gap(game);
  if (g <= TUNE.peanut.leadReach) b.bedNear = true;
  else if (b.bedNear && g > TUNE.peanut.leadReach + SLIPPED) { b.bedNear = false; b.dodged = true; }
  if (held(b, 'bedClip', game.context === 'leadOn', A)) out.actions.push('context');
  if (g < 0.6) return out;
  return goTo(game, b, d.x, d.z, dt, out);
}

function up(out) { out.move.z = -1; return out; }

function calm(game, b, out) {
  const d = game.dog, A = TUNE.asPeanut, g = gap(game);
  if (game.owner.couch) return up(out);
  if (d.onLead && !game.daily) pull(b, g < 1.4 && !HUSH.has(d.state), A, 0.5, out);
  if (held(b, 'fTreat', g <= A.handReach && !HUSH.has(d.state), A) && game.pouch > 0 && b.t - b.treatAt >= A.treatEvery) {
    out.actions.push('treat'); b.treatAt = b.t; b.why = 'frenzy';
  }
  if (game.canSit && d.state !== 'sit' && b.t - b.sitAt >= A.sitEvery) { out.actions.push('sit'); b.sitAt = b.t; }
  return out;
}

function visit(game, b, dt, out, v, k) {
  const d = game.dog, o = game.owner, A = TUNE.asPeanut, p = v.p, door = k.door;
  if (!d.onLead) {
    if (game.leadAt === 'hook') return goTo(game, b, game.hook[0], game.hook[1], dt, out);
    b.chaseT += dt;
    if (held(b, 'clip', game.context === 'leadOn', A)) out.actions.push('context');
    if (b.chaseT > A.clipPatience && game.canSit && d.state !== 'sit' && b.t - b.sitAt >= A.sitEvery) { out.actions.push('sit'); b.sitAt = b.t; }
    if (d.state === 'sit' || gap(game) < 0.6) return out;
    return goTo(game, b, d.x, d.z, dt, out);
  }
  b.chaseT = 0;
  const inside = p.z > door.cz + 1, herIn = d.z > door.cz + 0.5;
  const coming = v.phase === 'kerb' || v.phase === 'cross' || v.phase === 'gate' || v.phase === 'path' || v.phase === 'ring';
  const gone = v.kind === 'delivery' ? !coming && v.phase !== 'hand' : (v.phase === 'in' || v.phase === 'sit') && inside;
  let x = k.couchStand[0], z = k.couchStand[1], stand = false;
  if (!herIn || o.z < door.cz) { x = k.inside[0]; z = k.inside[1]; }
  else if (coming || v.phase === 'hand') {
    x = k.doorIn[0]; z = k.doorIn[1];
    if (Math.hypot(o.x - x, o.z - z) < 0.45) {
      stand = true;
      if (v.phase === 'ring' && !door.open && held(b, 'vDoor', game.context === 'openDoor', A)) out.actions.push('context');
    }
  } else if (door.open && gone) {
    x = k.doorIn[0]; z = k.doorIn[1];
    if (Math.hypot(o.x - x, o.z - z) < 0.45) {
      stand = true;
      if (held(b, 'vShut', game.context === 'closeDoor', A)) out.actions.push('context');
    }
  } else if (Math.hypot(o.x - x, o.z - z) < 0.4) stand = true;
  const r = stand ? still(o) : goTarget(game, b, x, z, out);
  return onLead(game, b, dt, out, r.tx, r.tz, stand || r.stand);
}
const still = o => { R.tx = o.x; R.tz = o.z; R.stand = true; return R; };
const guestSat = (v, k) => v.kind === 'guest' && v.phase === 'sit' && !k.door.open;
const withGuest = (v, k, b) => v.kind === 'guest' && (v.phase === 'sit' || (v.phase === 'in' && (b.guestT || 0) >= TUNE.asPeanut.guest.standFor));
function visitLoose(game, b, dt, out, v, k) {
  const d = game.dog, o = game.owner, A = TUNE.asPeanut, p = v.p, door = k.door;
  if (v.kind === 'guest' && b.waved !== v && (v.phase === 'in' || v.phase === 'sit') && p.z > door.cz + 0.3 &&
    Math.hypot(p.x - o.x, p.z - o.z) <= A.guest.wave && los(o.x, o.z, p.x, p.z, game.sightRects)) { b.waved = v; cue(o, 'wave', A.guest.waveFor); }
  if (d.onLead) {
    const inHouse = q => q.z > door.cz + CLEAR_OF && game.inside.has(roomOf(game, q));
    if (!inHouse(o) || !inHouse(d)) { const r = goTarget(game, b, k.inside[0], k.inside[1], out); return onLead(game, b, dt, out, r.tx, r.tz, r.stand); }
    const at = (b.unclipT += dt) > GIVE_UP ? k.unclip2 : A.unclip;
    if (Math.hypot(o.x - at[0], o.z - at[1]) > 0.3) return onLead(game, b, dt, out, at[0], at[1], false);
    if (held(b, 'vUnclip', game.context === 'leadOff', A)) { out.actions.push('context'); b.unclipT = 0; tell(game, SAY.sayHi); }
    return onLead(game, b, dt, out, NaN, NaN, true);
  }
  b.chaseT = 0;
  const inside = p.z > door.cz + 1;
  const coming = v.phase === 'kerb' || v.phase === 'cross' || v.phase === 'gate' || v.phase === 'path' || v.phase === 'ring';
  const gone = v.kind === 'delivery' ? !coming && v.phase !== 'hand' : (v.phase === 'in' || v.phase === 'sit') && inside;
  let x = k.couchStand[0], z = k.couchStand[1];
  if (coming || v.phase === 'hand' || (door.open && gone)) {
    x = k.doorIn[0]; z = k.doorIn[1];
    if (Math.hypot(o.x - x, o.z - z) < 0.45) {
      if (v.phase === 'ring' && !door.open && held(b, 'vDoor', game.context === 'openDoor', A)) out.actions.push('context');
      if (door.open && gone && held(b, 'vShut', game.context === 'closeDoor', A)) out.actions.push('context');
      return out;
    }
  } else if (guestSat(v, k) || withGuest(v, k, b)) {
    if (o.couch === 'sit') return out;
    return tapAt(game, b, dt, out, thingAt(game, 'couch'), 'use:couch', 'vSit');
  } else if (Math.hypot(o.x - x, o.z - z) < 0.4) { if (v.phase === 'in') b.guestT = (b.guestT || 0) + dt; return out; }
  return goTo(game, b, x, z, dt, out);
}

function bringIn(game, b, dt, out, k) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut;
  if (shutGate(game, b, out)) return onLead(game, b, dt, out, NaN, NaN, true);
  const inHouse = q => q.z > k.door.cz + CLEAR_OF && game.inside.has(roomOf(game, q));
  if (!inHouse(o) || !inHouse(d)) {
    const r = goTarget(game, b, k.inside[0], k.inside[1], out);
    return onLead(game, b, dt, out, r.tx, r.tz, r.stand);
  }
  if (k.door.open) {
    if (held(b, 'inShut', game.context === 'closeDoor', A)) out.actions.push('context');
    if (game.context === 'closeDoor') return onLead(game, b, dt, out, NaN, NaN, true);
    return onLead(game, b, dt, out, k.doorIn[0], k.doorIn[1], false);
  }
  const at = (b.unclipT += dt) > GIVE_UP ? k.unclip2 : A.unclip;
  if (Math.hypot(o.x - at[0], o.z - at[1]) > 0.3) return onLead(game, b, dt, out, at[0], at[1], false);
  if (held(b, 'unclip', game.context === 'leadOff', A)) { out.actions.push('context'); b.unclipT = 0; }
  return onLead(game, b, dt, out, NaN, NaN, true);
}
function roomOf(game, q) {
  for (let i = 0; i < game.places.length; i++) { const r = game.places[i][1]; if (q.x >= r[0] && q.x <= r[2] && q.z >= r[1] && q.z <= r[3]) return game.places[i][0]; }
  return null;
}

function shutGate(game, b, out) {
  const k = front(game), o = game.owner, d = game.dog, gate = k.gate, v = game.visit;
  const yard = q => q.z > gate.cz + 0.3 && q.z < k.door.cz && q.x > k.yard[0] && q.x < k.yard[2];
  if (!gate.open || (v && VISITING(v.phase)) || !yard(o) || !(yard(d) || d.z > k.door.cz) || d.loose) return false;
  if (d.z < gate.cz + CLEAR_OF) { walk(game, b, gate.cx, gate.cz + 2.8, TUNE.maxStep, out.move); return true; }
  if (o.z < k.gateIn[1] - 0.1) { walk(game, b, k.gateIn[0], k.gateIn[1] + 0.1, TUNE.maxStep, out.move); return true; }
  tapAt(game, b, TUNE.maxStep, out, k.gateIn, 'closeGate', 'gateShut');
  return true;
}
const CLEAR_OF = 0.75;

function stop(game, b, dt, out, P, A) {
  const o = game.owner, d = game.dog, doing = !!P && !!P.doing;
  if (!doing) { b.stopping = false; held(b, 'notice', false, A); return false; }
  if (!b.stopping) {
    const sees = !busy(b, game) && gap(game) <= A.seeFar && los(o.x, o.z, d.x, d.z, game.sightRects);
    if (!held(b, 'notice', sees, A)) return false;
    b.stopping = true; b.task = null;
  }
  if (o.couch) { up(out); return true; }
  if (gap(game) <= A.stopReach) {
    if (b.mood !== 'cross' && game.pouch > 0 && gap(game) <= A.handReach) { out.actions.push('treat'); b.treatAt = b.t; b.why = 'swap'; }
    else b.took = true;
    b.stopping = false;
    return true;
  }
  goTo(game, b, d.x, d.z, dt, out);
  return true;
}

function fetch(game, b, dt, out, P, A) {
  const o = game.owner, d = game.dog;
  if (!his(P)) { b.fetching = false; held(b, 'fetchSee', false, A); return false; }
  const sees = gap(game) <= A.seeFar && los(o.x, o.z, d.x, d.z, game.sightRects);
  if (!b.fetching) {
    if (!held(b, 'fetchSee', sees && !busy(b, game), A)) return false;
    b.fetching = true; b.lostT = 0; b.task = null;
    tell(game, SAY.give);
  }
  if (o.couch) { up(out); return true; }
  b.lostT = sees ? 0 : (b.lostT || 0) + dt;
  if (b.lostT > A.fetchGiveUp) { b.fetching = false; return false; }
  if (gap(game) <= A.handReach) { if (d.state !== 'munch') give(game, b, out, A); return true; }
  goTo(game, b, d.x, d.z, dt, out);
  return true;
}
function give(game, b, out, A) {
  if (b.mood === 'cross') b.took = true;
  else if (game.pouch > 0 && b.t - b.treatAt >= 0.6) { out.actions.push('treat'); b.treatAt = b.t; b.why = 'swap'; }
  else if (!(game.pouch > 0)) b.took = true;
  b.fetching = false;
}

function mealRun(game, b, dt, out, M, A, which) {
  const o = game.owner, m = game.meal, at = A.feedAt, F = game.feed, dinner = which === 'dinner', T = dinner ? 'dinnerT' : 'feedT';
  if (o.couch) return up(out);
  if (!dinner && b.asked === 'breakfast') { b.jog = true; b.jogK = A.wants.ask.jogK; }
  const late = dinner && !!game.day && clockHours(game.day) >= TUNE.day.couch - 1e-9;
  if ((b[T] += dt) > A.mealGiveUp || late) {
    M.done = true; M.holding = false;
    if (F && F.at !== 'floor' && F.which === which) stopFeed(game);
    return out;
  }
  const down = dinner ? m.down && m.which === 'dinner' : m.down;
  if (!down) {
    if (F && (F.at !== 'floor' || stepsMeal(game) === which)) return foodSteps(game, b, dt, out, F, at);
    if (dinner) return out;
    if (Math.hypot(o.x - at[0], o.z - at[1]) > 0.3) return goTo(game, b, at[0], at[1], dt, out);
    if (game.breakfast === 'puzzle') {
      if (!M.holding) { M.holding = true; M.holdT = 0; tell(game, SAY.feeder); }
      if ((M.holdT += dt) < A.feederDown) return out;
    }
    if (held(b, 'feed', game.context === 'feed', A)) out.actions.push('context');
    return out;
  }
  M.holding = false;
  if ((game.breakfast === 'bowl' || dinner) && !M.ok) {
    if (!M.waitT) tell(game, SAY.wait);
    if ((M.waitT += dt) >= A.waitOk) { M.ok = true; tell(game, SAY.ok); }
    return out;
  }
  M.done = true;
  return out;
}

function dinnerOn(game) {
  const F = game.feed, m = game.meal;
  if (!F) return false;
  return dinnerDue(game) || (F.at !== 'floor' && F.which === 'dinner') || (m.down && m.which === 'dinner' && m.left > 0);
}

function foodSteps(game, b, dt, out, F, at) {
  if (F.at === 'tub') return out;
  const key = F.at === 'floor' ? 'foodUp' : F.at === 'hands' ? 'foodFill' : 'foodDown';
  return tapSteady(game, b, dt, out, key === 'foodFill' ? F.tub.stand : at, key);
}

function tapSteady(game, b, dt, out, spot, key) {
  const o = game.owner, s = b.seen[key] || (b.seen[key] = { since: -1, after: 0 });
  if (game.context === key) {
    if (s.since < 0) s.since = b.t;
    if (b.t - s.since >= TUNE.asPeanut.react - 1e-9) { s.since = -1; out.actions.push('context'); }
    return out;
  }
  s.since = -1;
  if (Math.hypot(o.x - spot[0], o.z - spot[1]) <= 0.3) return out;
  return goTo(game, b, spot[0], spot[1], dt, out);
}

function errand(game, b, dt, out, A) {
  const o = game.owner;
  if (!b.task) {
    if (b.next) { b.task = b.next; b.next = null; }
    else {
      const list = A.errands;
      let id = b.evening ? 'evening' : b.wantWork ? 'computer' : b.wantOut ? 'front' : list[b.ei++ % list.length][0];
      b.evening = false;
      if (id === 'computer' && b.offT > 0 && !b.wantWork) id = list[b.ei++ % list.length][0];
      if (!b.wantWork) b.wantOut = false;
      b.wantWork = false;
      b.task = { id, steps: steps(game, id, A), i: 0 };
    }
    b.stepT = 0; b.doT = 0; b.used = false; b.pulledOff = false;
  }
  const t = b.task, s = t.steps[t.i];
  if (!s) { b.task = null; return out; }
  b.stepT += dt;
  const next = () => { t.i++; b.stepT = 0; b.doT = 0; };
  switch (s.kind) {
    case 'use':
      if (t.id === 'hose' && !b.used && game.parkChaosOn) s.at = hoseReel(game);
      if (b.used) { if (!game.use || game.use.working || b.stepT > 12) { b.used = false; next(); } return out; }
      if (o.couch) return up(out);
      if (Math.hypot(o.x - s.at[0], o.z - s.at[1]) > 0.25) { if (b.stepT > 40) next(); else goTo(game, b, s.at[0], s.at[1], dt, out); return out; }
      if (s.steady ? steady(b, 'useSteady', game.context === s.key) : held(b, 'use', game.context === s.key, A)) { out.actions.push('context'); b.used = true; b.stepT = 0; }
      else if (b.stepT > 40 + GIVE_UP) next();
      return out;
    case 'stay':
      if (b.stepT <= dt + 1e-9) b.doT = s.secs;
      if ((b.doT -= dt) <= 0) next();
      return out;
    case 'tap':
      if ((s.steady ? steady(b, 'tapSteady', game.context === s.key) : held(b, 'tap', game.context === s.key, A)) || b.stepT > GIVE_UP) { if (game.context === s.key) out.actions.push('context'); next(); }
      return out;
    case 'spray': {
      if (!game.on.hose) { b.task = null; return out; }
      const d = game.dog;
      if (!grubbyOn(game) || indoorsAt(game, d.x, d.z) || b.stepT >= TUNE.hands.hose.hoseFor - 1e-9) { next(); return out; }
      const w = game.spray, ax = d.x - w.x0, az = d.z - w.z0, k = Math.hypot(ax, az);
      if (game.parkChaosOn) {
        b.hoseLost = b.stepT <= dt + 1e-9 || k <= TUNE.things.spray + A.hoseReach ? 0 : (b.hoseLost || 0) + dt;
        if (b.hoseLost >= TUNE.asPeanut.hoseLost - 1e-9) { b.hoseLost = 0; next(); return out; }
      }
      if (k > 1e-6) {
        const a = Math.atan2(ax, az) - o.heading;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > FACE) { out.move.x = ax / k * STARE; out.move.z = az / k * STARE; }
      }
      return out;
    }
    case 'up':
      if (!o.couch) { next(); return out; }
      return up(out);
    case 'till':
      if (clockHours(game.day) >= s.hour - 1e-9 || !o.couch) next();
      return out;
    case 'gate': {
      const k = front(game);
      if (!k.gate.open || b.stepT > 40) { next(); return out; }
      return tapAt(game, b, dt, out, k.gateIn, 'closeGate', 'gateTap');
    }
    case 'go':
      if (Math.hypot(o.x - s.at[0], o.z - s.at[1]) < (s.near || 0.3) || b.stepT > 40) { next(); return out; }
      if (o.couch) return up(out);
      return goTo(game, b, s.at[0], s.at[1], dt, out);
    case 'work': {
      if (b.stepT <= dt + 1e-9) b.doT = s.secs;
      const off = b.pulledOff || !game.use || !game.use.working;
      if (!off && game.work && game.work.now) return out;
      if (!off && (b.doT -= dt) > 0) return out;
      b.pulledOff = false; b.doT = 0;
      if (game.use && game.use.working) { game.use = null; game.asPeanut.ev.push('work:leave'); }
      next();
      return out;
    }
    case 'away':
      if (awayStep(game, b, s, dt, out)) return out;
      next();
      return out;
    case 'her':
      if (gap(game) <= s.reach) { next(); return out; }
      if (b.stepT > s.limit || game.dog.loose) { b.task = null; return out; }
      if (o.couch) return up(out);
      return goTo(game, b, game.dog.x, game.dog.z, dt, out);
    case 'do':
      if (s.fn(game, b, out) === false) { b.task = null; return out; }
      next();
      return out;
    case 'treat':
      if (gap(game) <= A.handReach && game.pouch > 0 && game.dog.state === 'steer') { out.actions.push('treat'); b.treatAt = b.t; b.why = 'jar'; next(); }
      else if (b.stepT > GIVE_UP) next();
      else goTo(game, b, game.dog.x, game.dog.z, dt, out);
      return out;
  }
  return out;
}

function steps(game, id, A) {
  let list;
  const secs = (A.errands.find(e => e[0] === id) || [id, 10])[1], k = front(game);
  const use = thing => ({ kind: 'use', key: 'use:' + thing, at: thingAt(game, thing) });
  if (id === 'front') list = [{ kind: 'go', at: k.doorIn }, use('letterbox'), { kind: 'gate' }, use('hose'), { kind: 'stay', secs },
    { kind: 'tap', key: 'stop:hose' }, { kind: 'go', at: k.inside }];
  else if (id === 'tv') list = [use('tv'), use('couch'), { kind: 'stay', secs }, { kind: 'up' }, { kind: 'go', at: thingAt(game, 'tv') },
    { kind: 'tap', key: 'stop:tv' }];
  else if (id === 'computer') list = [use('computer'), { kind: 'work', secs }];
  else if (id === 'evening') list = [use('couch'), { kind: 'till', hour: TUNE.day.bedtime }];
  else list = secs > 0 ? [use(id), { kind: 'stay', secs }] : [use(id)];
  return list;
}
function thingAt(game, id) {
  const t = thingsOf(game.world).find(q => q.id === id), k = front(game);
  if (!t) return k.inside;
  if (id === 'computer') { const desk = deskFor(game.world, game.who); return (t.spots.find(s => s.desk === (desk && desk.id)) || t.spots[0]).at; }
  if (id !== 'hose') return t.spots[0].at;
  const far = s => Math.hypot(s.at[0] - k.door.cx, s.at[1] - k.door.cz);
  return t.spots.reduce((a, c) => (far(c) < far(a) ? c : a)).at;
}

function hoseDown(game, b, A) {
  const d = game.dog, P = game.asPeanut;
  if (!grubbyOn(game) || !P || P.hoseTries >= TUNE.hands.hose.brainTries || game.on.hose || !freeForHer(game, b)) return;
  if (indoorsAt(game, d.x, d.z) || !sees(game, d.x, d.z, false)) return;
  dropForHer(game, b);
  P.hoseTries++;
  b.next = { id: 'hose', i: 0, steps: hoseSteps(game) };
}
function gardenWater(game, b) {
  if (!waterDue(game) || !freeForHer(game, b)) return;
  if (game.asPeanut && lureOf(game, game.asPeanut, b, true)) return;
  dropForHer(game, b);
  game.garden.his = 'on';
  b.next = { id: 'garden', i: 0, steps: [{ kind: 'go', at: WATER(game.world).at }, { kind: 'do', fn: g => { startWater(g); } },
    { kind: 'stay', secs: TUNE.garden.waterFor }, { kind: 'do', fn: g => { wateredByHim(g); } }] };
}
const ROTA = new Set(TUNE.asPeanut.errands.map(e => e[0]));
const idleStay = (game, b) => {
  const t = b.task, s = t && t.steps[t.i];
  return !!s && s.kind === 'stay' && t.i === t.steps.length - 1 && ROTA.has(t.id) && !game.owner.couch && !awayOf(b);
};
export function freeForHer(game, b) {
  const t = b.task, day = game.day, idle = idleStay(game, b);
  if (b.next || (!idle && busy(b, game))) return false;
  if (t && !idle && (!ROTA.has(t.id) || t.i > 0 || b.used)) return false;
  return !((game.work && game.work.now) || (day && day.moments.couch) || b.wantWork || b.evening);
}
export function dropForHer(game, b) {
  const t = b.task;
  if (!t) return;
  const A = TUNE.asPeanut, n = A.errands.length;
  if (!idleStay(game, b) && b.ei > 0 && A.errands[(b.ei - 1) % n][0] === t.id) b.ei--;
  b.task = null; b.doT = 0;
}
function hoseReel(game) {
  const d = game.dog, spots = thingsOf(game.world).find(q => q.id === 'hose').spots, far = s => Math.hypot(s.at[0] - d.x, s.at[1] - d.z);
  return spots.reduce((a, c) => (far(c) < far(a) ? c : a)).at;
}
function hoseSteps(game) {
  return [{ kind: 'use', key: 'use:hose', at: hoseReel(game), steady: true }, { kind: 'spray' }, { kind: 'tap', key: 'stop:hose', steady: true }];
}
function steady(b, key, cond) {
  const s = b.seen[key] || (b.seen[key] = { since: -1, after: 0 });
  if (!cond) { s.since = -1; return false; }
  if (s.since < 0) s.since = b.t;
  if (b.t - s.since < TUNE.asPeanut.react - 1e-9) return false;
  s.since = -1;
  return true;
}

function tapAt(game, b, dt, out, at, key, name) {
  const o = game.owner;
  if (held(b, name, game.context === key, TUNE.asPeanut)) { out.actions.push('context'); return out; }
  if (game.context === key || Math.hypot(o.x - at[0], o.z - at[1]) <= 0.3) return out;
  return goTo(game, b, at[0], at[1], dt, out);
}

function goTo(game, b, x, z, dt, out) {
  const r = goTarget(game, b, x, z, out);
  if (!r.stand && Number.isFinite(r.tx)) walk(game, b, r.tx, r.tz, dt, out.move);
  return out;
}
function goTarget(game, b, x, z, out) {
  const f = frontWay(game, b, x, z, out);
  return road(game, b, f.tx, f.tz, f.stand, out, front(game).gate.cx);
}

const F = { tx: 0, tz: 0, stand: false };
function frontWay(game, b, x, z, out) {
  const o = game.owner, k = front(game), a = zoneOf(k, o.x, o.z), t = zoneOf(k, x, z);
  F.tx = x; F.tz = z; F.stand = false;
  if (a === t) return F;
  const inward = a < t, D = (inward ? a : a - 1) === 0 ? k.gate : k.door;
  if (D.open) return F;
  const sx = D.cx, sz = D.cz + (inward ? -0.7 : 0.7);
  F.tx = sx; F.tz = sz;
  if (Math.hypot(o.x - sx, o.z - sz) < 0.45) {
    F.stand = true;
    if (held(b, 'way', game.context === (D.kind === 'gate' ? 'openGate' : 'openDoor'), TUNE.asPeanut)) out.actions.push('context');
  }
  return F;
}

function zoneOf(k, x, z) {
  for (let i = 0; i < k.yards.length; i++) { const r = k.yards[i]; if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return 1; }
  return z < k.gate.cz ? 0 : 2;
}

const FRONT = new WeakMap();
function front(game) {
  let k = FRONT.get(game);
  if (!k) {
    const door = game.doors.find(q => q.manual && q.exitTo === 'frontyard'), gate = game.doors.find(q => q.kind === 'gate');
    const c = game.world.couch;
    k = { door, gate, doorIn: [door.cx, door.cz + 0.65], doorOut: [door.cx, door.cz - 0.7], inside: [door.cx, door.cz + 2.6],
      gateIn: [gate.cx, gate.cz + 0.7], couchStand: [c.x + 1.5, c.z - 1.6], unclip2: [door.cx, door.cz + 3.4],
      yard: game.world.rooms.front_yard,
      yards: game.world.floors.filter(f => f.place === 'front_yard').map(f => [f.x, f.z, f.x + f.w, f.z + f.d]) };
    FRONT.set(game, k);
  }
  return k;
}

function tell(game, text) { game.msg.text = text; game.msg.left = TUNE.game.msgSeconds; }

const STAND_HERE = [NaN, NaN];
const GARAGE = new WeakMap();
function garage(game) {
  let G = GARAGE.get(game);
  if (!G) {
    const door = game.doors.find(q => q.kind === 'garage'), car = game.world.things.find(t => t.id === 'car');
    const x = car ? (door.rect[0] + car.x - car.w / 2) / 2 : door.cx;
    G = { door, x, inside: [x, door.cz + 1.0], outside: [x, door.cz - 1.4], house: [8.2, 7.6] };
    GARAGE.set(game, G);
  }
  return G;
}
function routeLen(game, from, to) {
  const p = findPath(game.personGrid, from, to, i => game.doors[i].kind !== 'crate');
  if (!p) return Infinity;
  let l = 0;
  for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return l;
}
function nearer(game, dir) {
  const o = game.owner, G = garage(game), k = front(game), park = game.world.street.park, across = [k.gate.cx, park[3] - 1.5];
  const here = [o.x, o.z];
  if (dir === 'out') {
    const viaFront = routeLen(game, here, k.doorIn) + Math.hypot(k.doorOut[0] - k.gate.cx, k.doorOut[1] - k.gate.cz) +
      Math.hypot(k.gate.cx - across[0], k.gate.cz - across[1]);
    const viaGarage = routeLen(game, here, G.inside) + Math.hypot(G.outside[0] - across[0], G.outside[1] - across[1]) + 2.4;
    return viaGarage < viaFront ? 'garage' : 'front';
  }
  const viaFront = routeLen(game, here, k.inside), viaGarage = routeLen(game, here, G.house);
  return viaGarage < viaFront ? 'garage' : 'front';
}
function garageWay(game, b, out, leaving) {
  const G = garage(game), door = G.door, o = game.owner, d = game.dog, A = TUNE.asPeanut;
  const inSide = q => q.z > door.cz + CLEAR_OF, outSide = q => q.z < door.cz - CLEAR_OF;
  const to = leaving ? outSide : inSide, mine = leaving ? G.inside : G.outside, theirs = leaving ? G.outside : G.inside;
  if (b.gDone) return leaving ? null : G.house;
  if (!to(o)) {
    if (!door.open) {
      if (Math.hypot(o.x - mine[0], o.z - mine[1]) > 0.45) return mine;
      if (held(b, 'gOpen', game.context === 'openGarage', A)) out.actions.push('context');
      return STAND_HERE;
    }
    return theirs;
  }
  if (!door.open) { b.gDone = true; return leaving ? null : G.house; }
  b.gShutT = (b.gShutT || 0) + TUNE.maxStep;
  if (b.gShutT > 2 * GIVE_UP) { b.gDone = true; return leaving ? null : G.house; }
  if (!to(d)) {
    const k = leaving ? -1 : 1, fx = G.x, fz = door.cz + k * (CLEAR_OF + TUNE.leadLength + 0.3);
    return Math.hypot(o.x - fx, o.z - fz) > 0.3 ? (G.further || (G.further = [0, 0]), G.further[0] = fx, G.further[1] = fz, G.further) : STAND_HERE;
  }
  if (held(b, 'gShut', game.context === 'closeGarage', A)) out.actions.push('context');
  return game.context === 'closeGarage' || Math.hypot(o.x - theirs[0], o.z - theirs[1]) <= 0.45 ? STAND_HERE : theirs;
}

const FACE = 0.05;
export function plateAt(world) {
  const m = world.things.find(t => t.id === 'coffee_machine'), r = world.things.find(t => t.id === 'bench_r'), F = TUNE.asPeanut.food;
  return [m.x + F.plate[0], r.z + F.plate[1]];
}
export function plateDown(game, b, meal, away) {
  const S = game.asPeanut && game.asPeanut.schemes;
  if (!game.daily || !S || !S.food) return null;
  const [x, z] = plateAt(game.world);
  b.plate = S.food.plate = { meal, x, z, state: 'bench', away: away || null, missed: false };
  b.letGo = null;
  return b.plate;
}
export function mealOver(game, b) {
  const pl = b.plate, S = game.asPeanut && game.asPeanut.schemes;
  if (!pl) return;
  if (pl.state === 'bench') pl.state = 'eaten';
  else if (pl.state === 'taken') missing(game, b, pl);
  b.plate = null; b.away = null;
  if (S && S.food && S.food.plate === pl) S.food.plate = null;
}
function missing(game, b, pl) {
  if (pl.missed) return;
  pl.missed = true;
  cue(game.owner, 'stare');
  if (b.leadSaid !== b.t) tell(game, SAY.where[pl.meal]);
  caughtEv(game, 'plate:gone');
}
function awayStep(game, b, s, dt, out) {
  const o = game.owner, F = TUNE.asPeanut.food, pl = b.plate;
  if (!pl) return false;
  if (pl.missed && s.leg !== 'back') { s.leg = 'back'; s.t = 0; b.path = null; }
  s.t += dt;
  if (o.couch) { up(out); return true; }
  if (s.leg === 'go') {
    const p = F[s.where];
    if (Math.hypot(o.x - p[0], o.z - p[1]) > CUP && s.t < F.walk) { goTo(game, b, p[0], p[1], dt, out); return true; }
    s.leg = 'there'; s.t = 0; b.path = null;
    if (s.where === 'phone') cue(o, 'phone', F.away);
    return true;
  }
  if (s.leg === 'there') {
    if (s.where === 'phone') {
      const ax = o.x - pl.x, az = o.z - pl.z, k = Math.hypot(ax, az) || 1, a = Math.atan2(ax, az) - o.heading;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > FACE) { out.move.x = ax / k * STARE; out.move.z = az / k * STARE; }
    }
    if (s.t < F.away - 1e-9) return true;
    s.leg = 'back'; s.t = 0; b.path = null;
    const c = o.cue;
    if (c && c.kind === 'phone') c.kind = '';
  }
  if (Math.hypot(o.x - s.at[0], o.z - s.at[1]) > CUP && s.t < F.walk) { goTo(game, b, s.at[0], s.at[1], dt, out); return true; }
  if (pl.state === 'taken') missing(game, b, pl);
  return false;
}
function awayOf(b) {
  const t = b.task, st = t && t.steps[t.i], s = b.phase === 'coffee' ? b.away : st && st.kind === 'away' ? st : null;
  return s && s.leg === 'there' && b.plate ? s : null;
}

const caughtAs = (game, k) => (k.size === 'big' ? 'chase' : k.size !== 'accident' ? 'stare'
  : k.phase === 'back' || k.phase === 'clean' || (k.phase === 'found' && !inReach(game)) ? 'cleanUp' : 'putOut');
const PARK_WAITS = ['business', 'grass', 'dog', 'kid'], PARK_WORDS = { business: 'mulch', grass: 'grass', dog: 'dog', kid: 'kid' };
export function doing(game, b, out) {
  const o = game.owner, d = game.dog, A = TUNE.asPeanut, P = game.asPeanut, day = game.day;
  out.what = ''; out.secs = -1; out.at = NaN; out.who = '';
  if (!day || day.ended) return out;
  if (o.couch === 'lie') { out.what = 'lying'; out.secs = o.lieT > 0 ? o.lieT : -1; return out; }
  if (o.staggerT > 0) { out.what = 'oof'; return out; }
  if (b.caught && b.phase !== 'home' && b.phase !== 'go' && !d.frenzy) { out.what = caughtAs(game, b.caught); return out; }
  const id = b.phase === 'go' ? b.leg || 'walk' : null;
  const aw = awayOf(b);
  if (aw && (b.phase === 'coffee' || (b.phase === 'home' && !d.loose && !d.frenzy && !b.caught))) { out.what = aw.where; out.secs = Math.max(0, A.food.away - aw.t); return out; }
  switch (b.phase) {
    case 'bed': out.what = 'bed'; out.at = clockHours(day) + Math.max(0, b.left) / perHour(); return out;
    case 'letIn': case 'coffee': case 'grab': case 'clip': case 'out':
      out.what = b.phase; out.secs = b.left > 0 ? b.left : -1; return out;
    case 'go': {
      if (!d.onLead && game.leadAt === 'hand') { out.what = 'chase'; return out; }
      if (id === 'park') {
        const left = A.parkMax - b.parkT;
        if (left <= A.homeSoon) { out.what = 'homeSoon'; out.secs = Math.max(0, left); return out; }
        for (const f of PARK_WAITS) {
          if (game.flags[f]) continue;
          out.what = PARK_WORDS[f];
          if (b.lingerOn === f && b.linger > 0) out.secs = Math.max(0, A[WAITS[f]] - b.linger);
          return out;
        }
        out.what = 'homeward'; return out;
      }
      if (id === 'home') { out.what = 'homeward'; return out; }
      out.what = !b.crossing && o.z < -3.4 && o.z > ROAD_MID && Math.hypot(o.vx, o.vz) < 0.2 ? 'gap' : 'walk';
      return out;
    }
  }
  const v = game.visit;
  if (d.loose) { out.what = 'chase'; return out; }
  if (d.frenzy) { out.what = 'calm'; return out; }
  if (v && VISITING(v.phase)) {
    out.what = game.parkChaosOn && v.kind === 'guest' && v.phase === 'sit' ? 'withGuest' : 'visitor'; out.who = v.p.name; return out;
  }
  if (d.onLead) { out.what = 'unclip'; return out; }
  if (b.job) { out.what = JOB_WORD[b.job.kind]; out.secs = b.job.leg === 'busy' && b.job.kind !== 'shoe' ? Math.max(0, b.job.left) : -1; return out; }
  if (b.caught) { out.what = caughtAs(game, b.caught); return out; }
  if (b.fetching) { out.what = 'fetch'; return out; }
  if (b.stopping) { out.what = 'stop'; return out; }
  if (P && !P.meal.done) { out.what = 'breakfast'; return out; }
  const t = b.task, st = t && t.steps[t.i];
  if (t && t.id === 'hose') { out.what = game.parkChaosOn && st && st.kind === 'use' ? 'hoseGet' : 'hose'; return out; }
  if (t && t.id === 'garden') { out.what = 'garden'; out.secs = st && st.kind === 'stay' && b.doT > 0 ? b.doT : -1; return out; }
  if (t && st && st.kind === 'work' && game.work && game.work.now) { out.what = game.work.now; return out; }
  if (t && ((st && (st.kind === 'stay' || st.kind === 'work') && b.doT > 0) || o.couch)) { out.what = t.id; out.secs = b.doT > 0 ? b.doT : -1; return out; }
  out.what = !day.moments.visitor ? 'doorbell' : 'evening';
  return out;
}

const JOB_CUE = { bin: 'crouch', window: 'squint', tp: 'crouch', shoe: 'crouch' };
const JOB_WORD = { bin: 'binUp', window: 'window', tp: 'tpUp', shoe: 'hunt' };
const JOB_SPOT = { at: [0, 0], face: [0, 0] };
function job(game, b, dt, out) {
  const P = game.asPeanut, C = P && P.chains, o = game.owner;
  if (!C) return false;
  if (!b.job) {
    if (b.caught || b.fetching) return false;
    const kind = lureOf(game, P, b, freeForHer(game, b) && !(game.work && game.work.now));
    if (!kind) return false;
    spotOf(game, kind, b, JOB_SPOT);
    const t = b.task, lunch = !!t && t.id === 'lunch', desk = atDesk(game);
    b.job = C.job = { kind, leg: 'go', t: 0, left: TUNE.asPeanut.chains[kind].busy || 0, at: JOB_SPOT.at.slice(), face: JOB_SPOT.face.slice(),
      back: lunch ? [o.x, o.z] : null, from: lunch ? 'lunch' : desk ? 'desk' : o.couch ? 'couch' : null };
    C.used[kind] = true;
    b.path = null; b.stopping = false;
    if (!lunch) { b.task = null; b.doT = 0; }
    if (desk) { game.use = null; P.ev.push('work:leave'); if (P.wants) P.wants.pulled = true; b.pulledOff = true; b.offT = TUNE.asPeanut.wants.offRest; P.ev.push('called:desk'); }
    tell(game, SAY.chain[kind]);
    caughtEv(game, 'called:' + kind);
  }
  const j = b.job, K = TUNE.asPeanut.chains;
  j.t += dt;
  if (o.couch) return up(out), true;
  if (j.leg === 'go') {
    if (Math.hypot(o.x - j.at[0], o.z - j.at[1]) > K.near && j.t < K.walk) { goTo(game, b, j.at[0], j.at[1], dt, out); return true; }
    j.leg = 'busy'; j.t = 0; b.path = null;
    if (j.kind === 'tp') j.left = Math.min(K.tp.max, P.chaos.tp.n * K.tp.per);
    if (j.kind === 'shoe') { j.stop = 0; j.left = K.shoe.look; C.tubOpen = true; }
    j.full = j.left;
    if (JOB_CUE[j.kind]) cue(o, JOB_CUE[j.kind], j.left);
    return true;
  }
  if (j.leg === 'busy') {
    const ax = j.face[0] - o.x, az = j.face[1] - o.z, k = Math.hypot(ax, az);
    if (k > 1e-6) {
      const a = Math.atan2(ax, az) - o.heading;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > FACE) { out.move.x = ax / k * STARE; out.move.z = az / k * STARE; }
    }
    if (j.kind === 'shoe' && hunt(game, b, j, dt, out, K.shoe)) return true;
    if (j.kind === 'tp') {
      rollUp(game, j, dt, K.tp);
      const T = P.chaos.tp, q = T.n > 0 ? T.pts[(T.n - 1) % T.pts.length] : null;
      if (q && Math.hypot(o.x - q.x, o.z - q.z) > K.tp.reach) { goTo(game, b, q.x, q.z, dt, out); j.left -= dt; return true; }
    }
    if ((j.left -= dt) > 1e-9) return true;
    jobDone(game, j);
    j.leg = j.back ? 'back' : 'done'; j.t = 0; b.path = null;
    if (j.leg === 'done') { b.job = null; return false; }
    return true;
  }
  if (j.leg === 'back') {
    if (Math.hypot(o.x - j.back[0], o.z - j.back[1]) > K.near && j.t < K.walk) { goTo(game, b, j.back[0], j.back[1], dt, out); return true; }
    if (b.plate && b.plate.state === 'taken') missing(game, b, b.plate);
  }
  j.leg = 'done'; b.job = null;
  return false;
}
function rollUp(game, j, dt, T) {
  const tp = game.asPeanut.chaos.tp;
  j.roll = (j.roll || 0) + dt;
  while (j.roll >= T.per - 1e-9 && tp.n > 0) { j.roll -= T.per; tp.n--; }
  if (tp.n <= 0) { tp.n = 0; j.left = Math.min(j.left, 0); }
}
function jobDone(game, j) {
  const o = game.owner;
  if (o.cue && o.cue.kind === JOB_CUE[j.kind]) o.cue.kind = '';
  if (j.kind === 'bin') binUp(game);
  else if (j.kind === 'tp') game.asPeanut.chaos.tp.n = 0;
  else if (j.kind === 'shoe') { game.asPeanut.chains.tubOpen = false; cue(o, 'hips'); }
}
const HUNT = [0, 0];
function hunt(game, b, j, dt, out, S) {
  const o = game.owner;
  if (j.walking) {
    if (!huntStop(game, j.stop, HUNT)) { j.left = 0; j.walking = false; return false; }
    if (Math.hypot(o.x - HUNT[0], o.z - HUNT[1]) > TUNE.asPeanut.chains.near && (j.walkT += dt) < TUNE.asPeanut.chains.walk) { goTo(game, b, HUNT[0], HUNT[1], dt, out); return true; }
    j.walking = false; j.left = S.look; j.face[0] = HUNT[0]; j.face[1] = HUNT[1]; cue(o, 'crouch', S.look); b.path = null;
    return true;
  }
  if (j.left - dt > 1e-9 || j.stop + 1 >= huntStops(game)) return false;
  j.stop++; j.walking = true; j.walkT = 0; j.left = S.look;
  if (o.cue && o.cue.kind === 'crouch') o.cue.kind = '';
  return true;
}
function doubleTake(game, b) {
  const C = game.asPeanut && game.asPeanut.chains, k = C && C.last;
  if (!C || C.job || !k || !C.landed[k] || (C.took || (C.took = {}))[k] || b.caught) return;
  C.took[k] = true;
  cue(game.owner, 'headScratch');
  if (!(game.msg.left > 0)) tell(game, SAY.take[k]);
  caughtEv(game, 'chain:take');
}
export function endJob(b, game) {
  const j = b && b.job;
  if (!j) return;
  if (game && game.owner.cue && game.owner.cue.kind === JOB_CUE[j.kind]) game.owner.cue.kind = '';
  j.leg = 'done'; b.job = null;
  if (j.kind === 'shoe' && game && game.asPeanut && game.asPeanut.chains) game.asPeanut.chains.tubOpen = false;
}
export function chainHook(game, kind) {
  const P = game.asPeanut, C = P && P.chains, b = P && P.brain, o = game.owner, d = game.dog, K = TUNE.asPeanut.chains;
  if (!C || !b || b.phase !== 'home' || !K[kind]) return;
  if (kind === 'bin') {
    const w = P.chaos.wrecks.find(q => q.id === 'bin'), f = game.fx.bin;
    w.done = true; Object.assign(f, { t: 2, x: w.x, z: w.z, dir: Math.PI / 2, roll: 0.25 });
    game.fx.bits.slice(0, 8).forEach((s, i) => Object.assign(s, { on: true, x: w.x + 0.2 + 0.12 * i, z: w.z + 0.35 + 0.18 * Math.sin(i * 1.7), vx: 0, vz: 0, a: i * 1.3, va: 0 }));
    b.task = { id: 'lunch', i: 0, steps: [{ kind: 'stay', secs: 60 }] }; b.doT = 60;
    plateDown(game, b, 'sandwich', null);
    const pl = plateAt(game.world);
    Object.assign(d, { x: pl[0] - 0.3, z: pl[1] + 0.62, heading: Math.PI, vx: 0, vz: 0 });
  } else if (kind === 'window') {
    Object.assign(d, { x: game.world.couch.x - 1.0, z: game.world.couch.z - 0.85, heading: 0, vx: 0, vz: 0 });
  } else if (kind === 'tp') {
    const T = P.chaos.tp, w = P.chaos.wrecks.find(q => q.id === 'tpPowder');
    let i = 0;
    for (let z = 11.0; z >= 8.0 - 1e-9; z -= 0.3) Object.assign(T.pts[i++], { x: 4.55, z, brk: i === 1 });
    for (let x = 4.25; x >= 2.5 - 1e-9; x -= 0.3) Object.assign(T.pts[i++], { x, z: 8.0, brk: false });
    T.n = i; w.done = true; w.roll.state = 'gone';
    const door = game.doors.find(q => q.manual && q.exitTo === 'frontyard');
    door.open = true;
    Object.assign(d, { x: door.cx, z: door.cz + 0.5, heading: Math.PI, vx: 0, vz: 0 });
  } else if (kind === 'shoe') {
    const tub = game.world.biscuitTub;
    P.chaos.items.find(q => q.what === 'shoe').state = 'stashed';
    if (tub) Object.assign(d, { x: tub.stand[0], z: tub.stand[1] + 0.3, heading: Math.PI, vx: 0, vz: 0 });
  }
  spotOf(game, kind, b, JOB_SPOT);
  if (kind === 'shoe') huntStop(game, 2, JOB_SPOT.at), JOB_SPOT.face[0] = JOB_SPOT.at[0], JOB_SPOT.face[1] = JOB_SPOT.at[1] + 1;
  const left = kind === 'tp' ? Math.min(K.tp.max, P.chaos.tp.n * K.tp.per) : kind === 'shoe' ? K.shoe.look : K[kind].busy;
  b.job = C.job = { kind, leg: 'busy', t: 0, left, full: left, at: JOB_SPOT.at.slice(), face: JOB_SPOT.face.slice(), back: null, from: null, stop: 2, walking: false, walkT: 0 };
  C.used[kind] = true;
  if (kind === 'shoe') C.tubOpen = true;
  if (kind !== 'bin') b.task = null;
  const [x, z] = kind === 'tp' ? [P.chaos.tp.pts[(P.chaos.tp.n - 1) % P.chaos.tp.pts.length].x, P.chaos.tp.pts[(P.chaos.tp.n - 1) % P.chaos.tp.pts.length].z] : b.job.at;
  Object.assign(o, { x, z, vx: 0, vz: 0, heading: Math.atan2(b.job.face[0] - x, b.job.face[1] - z) });
  if (o.couch) o.couch = null;
  cue(o, JOB_CUE[kind], left);
}
