import { TUNE } from './tune.js?v=49f6089';
import { inRect } from './geom.js?v=49f6089';
import { note, youThink, comeable, openNear } from './ownerday.js?v=49f6089';
import { cooking } from './cook.js?v=49f6089';
import { errand, onErrand, atErrand } from './jobs.js?v=49f6089';
import { showTo } from './tricks.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { atDesk } from './work.js?v=49f6089';
import { go, next } from './peanut/core.js?v=49f6089';
import { LATER } from './ownerwords.js?v=49f6089';

const EPS = 1e-9;
export const KINDS = ['walk', 'fed', 'ball', 'trick'];

export function createLater(game) {
  if (!game.laterOn || !game.ownerDayOn || !game.daily) return null;
  return { earned: { walk: false, fed: false, ball: false, trick: false }, fetches: 0, urgent: false, done: {}, tryT: 0 };
}

const laterOf = game => (game.ownerDay && game.ownerDay.later) || null;
export const earned = (game, what) => { const L = laterOf(game); return !!L && !!L.earned[what]; };

const onCouch = h => !!h && h.phase === 'up' && h.key === 'couch' && !!h.seat && h.seat === h.at;

function bothInPark(game) {
  const park = game.street && game.street.park, o = game.owner, d = game.dog;
  return !!park && inRect(o.x, o.z, park) && inRect(d.x, d.z, park);
}

function earn(game, L, from) {
  const W = game.work && game.work.stats, d = game.dog, ev = game.events;
  const w = d.want;
  if (w && w.kind === 'hungry' && !w.dinner && w.urgent) L.urgent = true;
  for (let i = from; i < ev.length; i++) {
    const e = ev[i];
    if (e === 'friend:run' && !(W && W.call)) L.earned.walk = true;
    else if (e === 'ball:back') {
      if (!(W && W.call) && bothInPark(game)) L.earned.walk = true;
      if (!(W && W.meeting) && ++L.fetches >= TUNE.ownerDay.later.fetches) L.earned.ball = true;
    } else if (e === 'fed' && !L.urgent) L.earned.fed = true;
  }
  if (game.ownerDay.trick && game.ownerDay.trick.clicked) L.earned.trick = true;
}

export function stepLater(game, dt, from) {
  const L = laterOf(game);
  if (!L || game.asPeanut || !game.day || game.day.ended) return;
  earn(game, L, from);
  const d = game.dog, w = game.work;
  if (L.earned.walk && w && w.now === 'call' && d.state !== 'callNap' && comeable(game)) {
    go(d, 'callNap', game);
    game.events.push('later:nap');
    landed(game, 'walk');
  }
  if (L.earned.fed && cooking(game)) {
    if (d.state !== 'tableLie' && (comeable(game) || d.state === 'cookBeg')) { d.tableAt = openNear(game, TUNE.ownerDay.later.table); go(d, 'tableLie', game); }
    if (d.state === 'tableLie' && d.tableOn) landed(game, 'fed');
  }
  if (L.tryT > 0) L.tryT -= dt;
  const h = game.helper, hour = clockHours(game.day), D = TUNE.day;
  if (L.earned.trick && !L.done.trick && hour >= D.couch - EPS && hour < D.bedtime && onCouch(h)) {
    if (atErrand(d, 'later:show')) {
      showTo(game, h.p.x, h.p.z);
      cue(h.p, 'clap', TUNE.ownerDay.trick.doFor);
      game.events.push('later:show');
      landed(game, 'trick');
    } else if (!onErrand(d, 'later:show') && L.tryT <= 0 && comeable(game)) {
      L.tryT = TUNE.ownerDay.later.retry;
      const c = game.world.couch, at = openNear(game, [h.p.x, c.z - c.d / 2 - TUNE.ownerDay.later.show]);
      errand(game, 'wanderIn', at, [h.p.x, h.p.z], TUNE.ownerDay.trick.doFor, 'later:show');
    }
  } else if (onErrand(d, 'later:show')) go(d, next(d), game);
  if (L.earned.ball && w && w.now === 'meeting' && atDesk(game)) {
    if (d.state !== 'feet' && comeable(game)) go(d, 'feet', game);
    if (d.state === 'feet') {
      d.feetHold = true;
      if (d.feetOn && !L.done.ball) { game.events.push('later:feet'); landed(game, 'ball'); }
    }
  }
}

export function landed(game, what) {
  const L = laterOf(game);
  if (!L || L.done[what]) return false;
  L.done[what] = true;
  youThink(game, LATER[what], 'later:' + what);
  note(game, 'later', { what });
  return true;
}

export function leaveLater(game) {
  const L = laterOf(game);
  if (!L) return;
  const d = game.dog;
  if (d.state === 'callNap' || d.state === 'tableLie' || onErrand(d, 'later:show')) go(d, next(d), game);
  d.feetHold = false;
}

export function laterHook(game, what) {
  const L = laterOf(game);
  if (!L || !KINDS.includes(what)) return;
  L.earned[what] = true;
}
