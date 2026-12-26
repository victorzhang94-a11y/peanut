import { TUNE } from './tune.js?v=f075809';
import { clockHours, clockRunning, MOMENTS } from './day.js?v=f075809';
import { couchSeat, couchFront, sitDown, LAP } from './owner.js?v=f075809';
import { go, next } from './peanut/core.js?v=f075809';
import { ownerOn, comeable, note, openNear, STOPS } from './ownerday.js?v=f075809';
import { locked } from './checkpoint.js?v=f075809';
import { powerOut } from './powercut.js?v=f075809';
import { handsFull } from './feeding.js?v=f075809';

const EPS = 1e-9;
const T = () => TUNE.ownerDay.couchGame;
const gameOf = game => (game.ownerDay && game.ownerDay.couchGame) || null;
const spots = new WeakMap(), atMe = [0, 0];

export const gaming = game => { const C = gameOf(game); return !!C && !!C.on; };
export const nudging = game => { const C = gameOf(game); return !!C && !!C.on && C.on.nudged; };

export function createCouchGame(game) {
  if (!game.ownerDayOn || !game.daily) return null;
  const X = T(), you = g => { atMe[0] = g.owner.x; atMe[1] = g.owner.z; return atMe; };
  if (game.offers) game.offers.push(
    { key: 'couchGame', ownerDay: true, at: you, reach: Infinity, sight: false, rank: X.rank, beside: true, when: canPlay },
    { key: 'stopGame', ownerDay: true, at: you, reach: Infinity, sight: false, rank: X.rank, beside: true, when: g => ownerOn(g) && gaming(g) },
    { key: 'giveIn', ownerDay: true, at: you, reach: Infinity, sight: false, rank: X.giveRank, beside: true, when: g => ownerOn(g) && nudging(g) });
  return { on: null };
}

function canPlay(game) {
  const C = gameOf(game), day = game.day, o = game.owner;
  return ownerOn(game) && !!C && !C.on && !game.asPeanut && !!day && !day.ended && !day.moments.bedtime && clockHours(day) < TUNE.day.bedtime - EPS &&
    o.couch === 'sit' && !game.ownerDay.nap && !locked(game) && !game.fading && !powerOut(game) &&
    !handsFull(game);
}

export function nudgeAt(game) {
  const o = game.owner;
  if (!o.seat) return null;
  let at = spots.get(game);
  if (!at) spots.set(game, at = openNear(game, [couchSeat(o.seat)[0], o.seat.z - o.seat.d / 2 - T().gap]));
  return at;
}

export function startGame(game) {
  if (!canPlay(game)) return false;
  const on = game.ownerDay.couchGame.on = { t: 0, nextT: T().first, nudged: false, tvWas: !!game.on.tv, tryT: 0 };
  game.on.tv = true;
  game.owner.gaming = true;
  clockRunning(game, 'couchGame', !on.nudged);
  game.events.push('game:start');
  return true;
}

function over(game, event) {
  const C = gameOf(game);
  if (!C || !C.on) return false;
  const on = C.on, d = game.dog;
  C.on = null;
  game.owner.gaming = false;
  clockRunning(game, 'couchGame', false);
  game.on.tv = on.tvWas;
  if (d.state === 'nudge') go(d, next(d), game);
  if (event) game.events.push(event);
  return true;
}

export function stopGame(game) {
  return ownerOn(game) && gaming(game) && over(game, 'game:end');
}

const noted = game => { if (!game.ownerDay.log.some(l => l.kind === 'couchGame')) note(game, 'couchGame'); };

export function giveIn(game) {
  if (!ownerOn(game) || !nudging(game)) return false;
  const o = game.owner, d = game.dog, th = d.thing, s = couchSeat(o.seat), f = couchFront(o.seat);
  Object.assign(th, { id: 'couch', x: f[0], z: f[1], lx: s[0], lz: s[1], lapX: s[0] + LAP, lapZ: s[1], at: false, carry: false, wind: 0, left: TUNE.things.sitFor });
  go(d, 'lap', game);
  over(game, null);
  game.events.push('game:givein');
  noted(game);
  return true;
}

export function leaveCouchGame(game) {
  over(game, 'game:end');
}

export function stepCouchGame(game, dt, from = game.events.length) {
  const C = gameOf(game);
  if (!C || !C.on) return;
  const on = C.on, d = game.dog, day = game.day, o = game.owner;
  let done = game.asPeanut || !day || day.ended || day.moments.bedtime || clockHours(day) >= TUNE.day.bedtime - EPS || o.couch !== 'sit';
  for (let i = from; i < game.events.length && !done; i++) {
    const e = game.events[i];
    done = STOPS.has(e) || (e.startsWith('moment:') && MOMENTS.includes(e.slice(7)));
  }
  if (done) { over(game, 'game:end'); return; }
  on.t += dt;
  const now = d.state === 'nudge' && !!d.nudging;
  if (on.nudged && !now) {
    on.nudged = false;
    on.nextT = on.t + T().every;
    on.tryT = 0;
    if (d.state === 'pat' || d.state === 'content') { game.events.push('game:settled'); noted(game); }
  } else if (!on.nudged && now) on.nudged = true;
  clockRunning(game, 'couchGame', !on.nudged);
  if (!on.nudged && d.state !== 'nudge' && on.t >= on.nextT - EPS) {
    on.tryT -= dt;
    if (on.tryT <= 0 && comeable(game)) { on.tryT = TUNE.ownerDay.stash.retry; go(d, 'nudge', game); }
  }
}

export function gameHook(game, kind) {
  const C = gameOf(game), o = game.owner, d = game.dog;
  if (!C || !game.day) return;
  over(game, null);
  if (o.couch !== 'sit') { if (!o.seat) return; sitDown(o); }
  if (!startGame(game)) return;
  if (kind !== 'nudge') return;
  const at = nudgeAt(game);
  Object.assign(d, { x: at[0], z: at[1], vx: 0, vz: 0, path: null, target: null, onLead: false, loose: false, frenzy: false, want: null, holds: null });
  go(d, 'nudge', game);
  C.on.nextT = C.on.t;
}
