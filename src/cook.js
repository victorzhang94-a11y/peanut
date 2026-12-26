import { TUNE } from './tune.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { bagsHeld } from './poo.js?v=0da81a3';
import { clockHours, advanceClock } from './day.js?v=0da81a3';
import { go, next } from './peanut/core.js?v=0da81a3';
import { ownerOn, youIdle, comeable as comes, sendable as sends, openNear, note } from './ownerday.js?v=0da81a3';
import { earned } from './laterpay.js?v=0da81a3';
import { openCell } from './route.js?v=0da81a3';
import { fridgeSpot } from './household.js?v=0da81a3';
import { handsFull } from './feeding.js?v=0da81a3';
import { textLine } from './texts.js?v=0da81a3';
import { THOUGHTS } from './peanutwords.js?v=0da81a3';
import { herWords } from './peanutvoice.js?v=0da81a3';

const EPS = 1e-9;
const T = () => TUNE.ownerDay.cook;
const comeable = game => comes(game) && !earned(game, 'fed');
const sendable = game => sends(game) && !earned(game, 'fed');
const H = () => TUNE.hands.lunch;
const cookOf = game => (game.ownerDay && game.ownerDay.cook) || null;
const atOven = [0, 0], atYou = [0, 0];

export const cooking = game => { const C = cookOf(game); return !!C && !!C.on; };
export const lunchBusy = game => {
  const C = cookOf(game), on = C && C.on;
  return !!game.handsOnOn && !!on && !CARRIED.has(on.phase) && !on.left;
};
export const lunchLeft = game => { const C = cookOf(game); return !!game.handsOnOn && !!C && !!C.on && !!C.on.left; };

const CARRIED = new Set(['toBench', 'toStove', 'toTable']);
const STEP_OF = { toBench: 'chop', toStove: 'cook', toTable: 'eat' };
const WHERE = { toBench: 'bench', chop: 'bench', toStove: 'stove', cook: 'stove', toTable: 'table', eat: 'table' };
const STAGE = { toBench: 'cold', chop: 'cold', toStove: 'chopped', cook: 'chopped', toTable: 'cooked', eat: 'cooked' };
const standOf = where => (where === 'stove' ? T().at : H()[where]);

export function createCook(game) {
  if (!game.ownerDayOn || !game.daily) return null;
  const X = T(), R = TUNE.things.reach;
  if (game.offers) {
    game.offers.push(
      { key: 'cook', ownerDay: true, at: () => { atOven[0] = X.at[0]; atOven[1] = X.at[1]; return atOven; }, reach: R, sight: true, rank: X.rank,
        when: g => (g.handsOnOn ? canStep(g, 'toStove') : canCook(g)) },
      { key: 'grabBit', ownerDay: true, at: g => { atYou[0] = g.owner.x; atYou[1] = g.owner.z; return atYou; }, reach: Infinity, sight: false, rank: 0, beside: true,
        when: g => ownerOn(g) && !g.asPeanut && bitLying(g) && bitNear(g, g.owner) });
    if (game.handsOnOn) {
      const fridge = fridgeSpot(game);
      game.offers.push(
        { key: 'lunchOut', ownerDay: true, at: () => fridge.at, reach: R, sight: true, rank: X.rank, when: canLunch },
        { key: 'lunchChop', ownerDay: true, at: () => H().bench, reach: R, sight: true, rank: X.rank, when: g => canStep(g, 'toBench') },
        { key: 'lunchEat', ownerDay: true, at: () => H().table, reach: R, sight: true, rank: X.rank, when: g => canStep(g, 'toTable') });
    }
  }
  return { on: null, done: false, taken: false };
}

const live = game => !!game.day && !game.day.ended && !game.asPeanut;

function canCook(game) {
  const C = cookOf(game);
  if (!ownerOn(game) || !C || C.on || C.done || !live(game)) return false;
  const hour = clockHours(game.day), X = T();
  return hour >= X.from - EPS && hour < X.to - EPS && youIdle(game) && bagsHeld(game) === 0;
}
const canLunch = game => !!game.handsOnOn && canCook(game) && !handsFull(game);
function canStep(game, phase) {
  const C = cookOf(game);
  return !!game.handsOnOn && ownerOn(game) && !!C && !!C.on && C.on.phase === phase && live(game) && youIdle(game) && bagsHeld(game) === 0;
}
const within = (game, at) => Math.hypot(game.owner.x - at[0], game.owner.z - at[1]) <= TUNE.things.reach + EPS;

const bitLying = game => { const C = cookOf(game); return !!C && !!C.on && !!C.on.bit; };
function bitNear(game, p) {
  const C = cookOf(game), bit = C && C.on && C.on.bit;
  return !game.handsOnOn || (!!bit && Math.hypot(p.x - bit.x, p.z - bit.z) <= H().bitNear + EPS);
}

const ovenOf = game => game.world.things.find(t => t.id === 'oven');

function spotsFor(game, on, her = null) {
  const o = game.owner, X = T(), h = o.heading, g = game.grid;
  const side = [[Math.cos(h), -Math.sin(h)], [-Math.cos(h), Math.sin(h)]];
  if (her && side[1][0] * (her.x - o.x) + side[1][1] * (her.z - o.z) > 0) side.reverse();
  const at = (s, m) => [o.x + s[0] * m, o.z + s[1] * m];
  for (const s of side) {
    const b = at(s, X.beg), d = at(s, X.drop);
    if (!g || (openCell(g, b[0], b[1]) && openCell(g, d[0], d[1]))) { on.begAt = b; on.bitAt = d; return; }
  }
  on.begAt = openNear(game, at(side[0], X.beg));
  on.bitAt = at(side[0], X.drop);
}

function begin(game) {
  const C = cookOf(game), o = game.owner, oven = ovenOf(game);
  const on = C.on = { phase: 'cook', t: 0, bit: null, shared: false, spot: [o.x, o.z], begAt: null, bitAt: null, dropped: false, paid: 0, tryT: 0, begged: false };
  if (oven) o.heading = Math.atan2(oven.x - o.x, oven.z - o.z);
  spotsFor(game, on);
  cue(o, 'stir', 0.4);
  return on;
}

export function startCook(game) {
  if (game.handsOnOn) return putDown(game, 'toStove', T().at, 'cook:start');
  if (!canCook(game)) return false;
  begin(game);
  game.events.push('cook:start');
  return true;
}


const fresh = phase => ({ phase, t: 0, bit: null, shared: false, spot: null, begAt: null, bitAt: null, dropped: false, paid: 0, tryT: 0, begged: false, left: null });

function begTo(d, at) {
  d.begAt = at;
  if (d.begging && Math.hypot(at[0] - d.x, at[1] - d.z) > H().follow + EPS) d.begging = false;
}
function sendHer(game, on) {
  const d = game.dog;
  if (d.state === 'cookBeg') begTo(d, on.begAt);
  else if (comeable(game)) { on.tryT = TUNE.ownerDay.stash.retry; d.begAt = on.begAt; go(d, 'cookBeg', game); }
}

function settle(game, phase) {
  const on = cookOf(game).on, o = game.owner, top = H().tops[WHERE[phase]];
  Object.assign(on, { phase, t: 0, spot: [o.x, o.z], left: null, tryT: 0, paid: 0 });
  if (phase === 'cook') { on.bit = null; on.dropped = false; }
  o.hands = null;
  o.heading = Math.atan2(top[0] - o.x, top[1] - o.z);
  spotsFor(game, on, game.dog);
  cue(o, phase === 'eat' ? 'eat' : 'stir', 0.4);
  sendHer(game, on);
}
function putDown(game, from, at, event) {
  if (!canStep(game, from) || !within(game, at)) return false;
  settle(game, STEP_OF[from]);
  game.events.push(event);
  return true;
}
function pickUp(game, phase) {
  const on = cookOf(game).on, o = game.owner;
  Object.assign(on, { phase, t: 0, spot: null, left: null });
  o.hands = 'lunch';
  if (o.cue && (o.cue.kind === 'stir' || o.cue.kind === 'eat')) o.cue.kind = '';
}

export function startLunch(game) {
  if (!canLunch(game) || !within(game, fridgeSpot(game).at)) return false;
  cookOf(game).on = fresh('toBench');
  cookOf(game).on.doors = H().doors;
  game.owner.hands = 'lunch';
  game.events.push('lunch:out');
  return true;
}
export const lunchDoors = game => { const C = cookOf(game); return !!(C && C.on && C.on.phase === 'toBench' && C.on.doors > 0); };
export const chopLunch = game => putDown(game, 'toBench', H().bench, 'lunch:chop');
export const eatLunch = game => putDown(game, 'toTable', H().table, 'cook:eat');

const place = { x: 0, y: 0, z: 0, stage: 'cold' };
export function lunchPlace(game) {
  const C = cookOf(game), on = C && C.on;
  if (!game.handsOnOn || !on) return null;
  const o = game.owner, L = H();
  place.stage = STAGE[on.phase];
  if (CARRIED.has(on.phase)) {
    place.x = o.x + Math.sin(o.heading) * L.carry; place.z = o.z + Math.cos(o.heading) * L.carry; place.y = L.held;
  } else {
    const top = L.tops[WHERE[on.phase]];
    place.x = top[0]; place.z = top[1]; place.y = top[2];
  }
  return place;
}

export function lunchNext(game) {
  const C = cookOf(game), on = C && C.on;
  if (!game.handsOnOn || !on || !CARRIED.has(on.phase)) return null;
  const at = standOf(WHERE[on.phase]);
  return within(game, at) ? null : at;
}

export function lunchAt(game) {
  const C = cookOf(game), on = C && C.on;
  if (!on) return fridgeSpot(game).at;
  return lunchNext(game) || standOf(WHERE[on.phase]);
}

function taken(game) {
  const C = cookOf(game);
  C.done = true; C.taken = true;
  over(game);
  game.events.push('cook:stole');
  note(game, 'lunchStole', { left: true });
  munch(game);
}

function shares(game, on, from) {
  for (let i = from; i < game.events.length; i++) {
    if (game.events[i] === 'sit:yes' && on.begged && !on.shared) {
      on.shared = true;
      game.events.push('cook:share');
      note(game, 'lunchShare');
      munch(game);
    }
  }
}
function bitStep(game, on, dt) {
  const d = game.dog;
  if (on.bit && (on.bit.t += dt) >= T().grabFor - EPS && begging(d) && bitNear(game, d)) {
    on.bit = null;
    game.events.push('cook:stole');
    note(game, 'lunchStole');
    munch(game);
  }
}

function stepLunch(game, dt, from) {
  const C = cookOf(game), on = C.on, o = game.owner, d = game.dog, X = T(), L = H();
  const carried = CARRIED.has(on.phase), doing = !!game.jobs && game.jobs.list.some(j => j.state === 'doing');
  const busy = !youIdle(game) || doing || (o.hands !== 'lunch' && handsFull(game));
  if (!carried) {
    const away = Math.hypot(o.x - on.spot[0], o.z - on.spot[1]) > X.leave + EPS;
    if (away && !on.left) { const top = L.tops[WHERE[on.phase]]; on.left = { x: top[0], z: top[1], t: 0 }; }
    else if (!away && on.left && !busy) on.left = null;
  }
  if ((carried && o.z < game.fence) || (!on.left && busy)) {
    over(game);
    game.events.push('cook:off');
    return;
  }
  if (carried) {
    if (on.doors > 0) on.doors -= dt;
    if (d.state === 'cookBeg') { spotsFor(game, on, d); begTo(d, on.begAt); }
    shares(game, on, from);
    on.begged = begging(d);
    bitStep(game, on, dt);
    return;
  }
  on.tryT -= dt;
  if (d.state !== 'cookBeg' && on.tryT <= 0) {
    if (!on.left ? comeable(game) : on.left.t >= L.lure - EPS && sendable(game)) { on.tryT = TUNE.ownerDay.stash.retry; d.begAt = on.begAt; go(d, 'cookBeg', game); }
  }
  if (!on.left) shares(game, on, from);
  on.begged = begging(d);
  if (on.left) {
    leftThought(game, C);
    if ((on.left.t += dt) >= X.grabFor - EPS && begging(d)) { taken(game); return; }
    bitStep(game, on, dt);
    return;
  }
  hold(o, on.phase === 'eat' ? 'eat' : 'stir');
  on.t += dt;
  if (on.phase === 'chop') {
    if (on.t >= L.chopFor - EPS) pickUp(game, 'toStove');
  } else if (on.phase === 'cook') {
    if (!on.dropped && on.t >= X.dropAt - EPS) {
      on.dropped = true;
      on.bit = { x: on.bitAt[0], z: on.bitAt[1], t: 0 };
      game.events.push('cook:drop');
    }
    if (on.t >= X.for - EPS) pickUp(game, 'toTable');
  } else {
    const share = Math.min(1, on.t / X.eat), owe = X.minutes * share - on.paid;
    if (owe > 0) { advanceClock(game, owe, TUNE.cozy.jobs.pay); on.paid += owe; }
    if (on.t >= X.eat - EPS) {
      C.done = true;
      over(game);
      game.events.push('cook:done');
      return;
    }
  }
  bitStep(game, on, dt);
}

function lunchHook(game, phase) {
  const C = cookOf(game), o = game.owner, d = game.dog;
  if (!game.handsOnOn || !Object.hasOwn(STAGE, phase)) return;
  const carried = CARRIED.has(phase);
  const ORDER = ['toBench', 'chop', 'toStove', 'cook', 'toTable', 'eat'];
  const from = carried ? (phase === 'toBench' ? fridgeSpot(game).at : standOf(WHERE[ORDER[ORDER.indexOf(phase) - 1]])) : standOf(WHERE[phase]);
  Object.assign(o, { x: from[0], z: from[1], vx: 0, vz: 0, inBed: false, couch: false, ground: false });
  const on = C.on = fresh(phase);
  if (carried) {
    const next = standOf(WHERE[phase]);
    o.heading = Math.atan2(next[0] - o.x, next[1] - o.z);
    o.hands = 'lunch';
    spotsFor(game, on);
  } else settle(game, phase);
  Object.assign(d, { x: on.begAt[0], z: on.begAt[1], vx: 0, vz: 0, path: null, target: null, onLead: false, loose: false, frenzy: false, want: null, holds: null });
  go(d, 'cookBeg', game);
  d.begAt = on.begAt;
  d.begging = true;
}

export function grabBit(game) {
  if (!ownerOn(game) || game.asPeanut || !bitLying(game) || !bitNear(game, game.owner)) return false;
  cookOf(game).on.bit = null;
  cue(game.owner, 'crouch');
  game.events.push('cook:grab');
  return true;
}

function leftThought(game, C) {
  if (C.thought || game.asPeanut || game.dog.state !== 'cookBeg' || (game.thought && !game.thought.quiet) || textLine(game)) return;
  C.thought = true;
  game.thought = { text: herWords(THOUGHTS.lunchLeft[0], game.who), t: TUNE.asPeanut.thoughts.for, pop: true, who: 'her' };
}

const begging = d => d.state === 'cookBeg' && !!d.begging;

function munch(game) {
  go(game.dog, 'munch', game);
  game.events.push('munch');
}

function hold(o, kind) {
  const c = o.cue;
  if (c && c.kind && c.t < c.dur - EPS && c.kind !== kind && c.kind !== 'stir' && c.kind !== 'eat') return;
  if (c && c.kind === kind) c.t = 0; else cue(o, kind, 0.4);
}

function herself(game) {
  const d = game.dog;
  if (d.state === 'cookBeg') go(d, next(d), game);
}

function over(game) {
  const C = cookOf(game), o = game.owner;
  C.on = null;
  if (o.hands === 'lunch') o.hands = null;
  if (o.cue && (o.cue.kind === 'stir' || o.cue.kind === 'eat')) o.cue.kind = '';
  herself(game);
}

export function leaveCook(game) {
  const C = cookOf(game);
  if (C && C.on) over(game);
}

export function stepCook(game, dt, from = game.events.length) {
  const C = cookOf(game);
  if (!C || !C.on) return;
  if (!live(game)) { over(game); return; }
  if (game.handsOnOn) { stepLunch(game, dt, from); return; }
  const on = C.on, o = game.owner, d = game.dog, X = T();
  if (Math.hypot(o.x - on.spot[0], o.z - on.spot[1]) > X.leave + EPS || !youIdle(game) || game.jobs && game.jobs.list.some(j => j.state === 'doing')) {
    over(game);
    game.events.push('cook:off');
    return;
  }
  hold(o, on.phase === 'cook' ? 'stir' : 'eat');
  on.t += dt;
  if (d.state !== 'cookBeg') {
    on.tryT -= dt;
    if (on.tryT <= 0 && comeable(game)) { on.tryT = TUNE.ownerDay.stash.retry; d.begAt = on.begAt; go(d, 'cookBeg', game); }
  }
  for (let i = from; i < game.events.length; i++) {
    if (game.events[i] === 'sit:yes' && on.begged && !on.shared) {
      on.shared = true;
      game.events.push('cook:share');
      note(game, 'lunchShare');
      munch(game);
    }
  }
  on.begged = begging(d);
  if (on.phase === 'cook') {
    if (!on.dropped && on.t >= X.dropAt - EPS) {
      on.dropped = true;
      on.bit = { x: on.bitAt[0], z: on.bitAt[1], t: 0 };
      game.events.push('cook:drop');
    }
    if (on.t >= X.for - EPS) {
      on.phase = 'eat'; on.t = 0;
      cue(o, 'eat', 0.4);
      game.events.push('cook:eat');
    }
  } else {
    const share = Math.min(1, on.t / X.eat), owe = X.minutes * share - on.paid;
    if (owe > 0) { advanceClock(game, owe, TUNE.cozy.jobs.pay); on.paid += owe; }
    if (on.t >= X.eat - EPS) {
      C.done = true;
      over(game);
      game.events.push('cook:done');
      return;
    }
  }
  if (on.bit && (on.bit.t += dt) >= X.grabFor - EPS && begging(d)) {
    on.bit = null;
    game.events.push('cook:stole');
    note(game, 'lunchStole');
    munch(game);
  }
}

export function cookHook(game, kind) {
  const C = cookOf(game), o = game.owner, d = game.dog, X = T();
  if (!C || !game.day) return;
  if (C.on) over(game);
  C.done = false; C.taken = false;
  if (kind.startsWith('lunch:')) { lunchHook(game, kind.slice(6)); return; }
  Object.assign(o, { x: X.at[0], z: X.at[1], vx: 0, vz: 0, inBed: false, couch: false, ground: false });
  const on = begin(game);
  Object.assign(d, { x: on.begAt[0], z: on.begAt[1], vx: 0, vz: 0, path: null, target: null, onLead: false, loose: false, frenzy: false, want: null, holds: null, begAt: on.begAt });
  go(d, 'cookBeg', game);
  d.begging = true;
  if (kind === 'bit') {
    on.t = X.dropAt; on.dropped = true;
    on.bit = { x: on.bitAt[0], z: on.bitAt[1], t: 0 };
  }
}
