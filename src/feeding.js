import { actFeed, breakfastDue, dinnerDue, herFree } from './peanut/home.js?v=49f6089';
import { herWant } from './peanut/wants.js?v=49f6089';
import { clockHours, setClock } from './day.js?v=49f6089';
import { outfitAt } from './outfits.js?v=49f6089';
import { playerFeed } from './peanut/player.js?v=49f6089';
import { BOWL_FIRST, HANDS_FIRST } from './jobwords.js?v=49f6089';
import { DID, NOTICES } from './ownerwords.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';
import { cue } from './react.js?v=49f6089';

const EPS = 1e-6;

export function createFeed(game) {
  game.owner.food = false;
  const tub = game.world.biscuitTub;
  if (!game.feedHandOn || !game.daily || !tub) return null;
  if (game.day) game.day.stats.meals = { breakfast: null, dinner: null };
  return { at: 'floor', t: 0, which: null, sat: 0, late: false, ignored: false, tub };
}

export function stepsMeal(game) {
  const F = game.feed, day = game.day, m = game.meal;
  if (!F || !day || day.ended) return null;
  if (game.flags.fed) return dinnerDue(game) ? 'dinner' : null;
  if (game.breakfast !== 'bowl') return null;
  if (m.down && m.left > 0) return null;
  return breakfastDue(game) ? 'breakfast' : null;
}

export const handsFull = game => !!(game.waterBowl && game.waterBowl.held) || !!game.owner.food || !!game.owner.hands;

export function foodDue(game, key) {
  const F = game.feed;
  if (!F || !stepsMeal(game)) return false;
  if (key === 'foodUp') return F.at === 'floor' && !handsFull(game);
  if (key === 'foodFill') return F.at === 'hands';
  if (key === 'foodDown') return F.at === 'full' && herFree(game.dog);
  return false;
}

const _food = [0, 0];
function spotOf(game, key) {
  if (key === 'foodFill') return game.feed.tub.stand;
  _food[0] = game.meal.x; _food[1] = game.meal.z;
  return _food;
}
const reachOf = key => (key === 'foodFill' ? TUNE.feed.tubReach : TUNE.home.reach);
const within = (game, key) => { const s = spotOf(game, key), o = game.owner; return Math.hypot(o.x - s[0], o.z - s[1]) <= reachOf(key) + EPS; };

export function foodStep(game, key) {
  if (!foodDue(game, key) || !within(game, key)) return false;
  const F = game.feed, ev = game.events;
  if (key === 'foodUp') {
    F.which = stepsMeal(game);
    F.at = 'hands'; F.t = 0;
    game.owner.food = true;
    game.meal.down = false; game.meal.left = 0;
    ev.push('food:up');
    return 'up';
  }
  if (key === 'foodFill') {
    F.at = 'tub'; F.t = 0;
    ev.push('food:fill');
    if (game.parkChaosOn) cue(game.owner, 'pour', TUNE.feed.fillFor);
    return 'filling';
  }
  const r = putFood(game);
  if (r === 'feeding') { F.at = 'floor'; F.t = 0; F.sat = 0; game.owner.food = false; }
  return r;
}

export function putFood(game) {
  const d = game.dog, r = d.player ? playerFeed(d, game) : actFeed(d, game);
  game.events.push('feed:' + r);
  return r;
}

export function stepFeed(game, dt, from = 0) {
  const F = game.feed;
  if (!F) return;
  const o = game.owner, ev = game.events;
  if (F.at !== 'floor' && o.z < game.fence) stopFeed(game);
  if (o.food || o.hands) for (let i = from; i < ev.length; i++) if (ev[i] === 'gotLead') say(game, o.hands ? HANDS_FIRST[o.hands] : BOWL_FIRST);
  if (F.at === 'tub') {
    const s = F.tub.stand;
    if (Math.hypot(o.x - s[0], o.z - s[1]) > TUNE.feed.tubReach + EPS) {
      F.at = 'hands'; F.t = 0;
      if (o.cue && o.cue.kind === 'pour') o.cue.t = o.cue.dur;
    }
    else if ((F.t += dt) >= TUNE.feed.fillFor - EPS) { F.at = 'full'; F.t = TUNE.feed.fillFor; ev.push('food:filled'); }
  }
  const d = game.dog;
  if (d.state === 'wait' && d.atBowl) F.sat += dt;
  const day = game.day, meals = day && day.stats.meals;
  if (meals) for (let i = from; i < ev.length; i++) {
    if (ev[i] === 'fed') meals.breakfast = 'fed';
    else if (ev[i] === 'fed:dinner') meals.dinner = 'fed';
  }
  if (!F.late && !game.asPeanut && day && clockHours(day) >= TUNE.day.couch - EPS && dinnerDue(game)) {
    F.late = true;
    ev.push('dinner:late');
  }
}

export function stopFeed(game) {
  const F = game.feed;
  if (!F || F.at === 'floor') return;
  F.at = 'floor'; F.t = 0; F.which = null;
  game.owner.food = false;
}

function say(game, text) { game.msg.text = text; game.msg.left = TUNE.game.msgSeconds; }

const _place = { x: 0, y: 0, z: 0 };
export function foodPlace(game) {
  const F = game.feed, o = game.owner, P = _place;
  if (F && F.at === 'tub') {
    const trough = basketOnWasher(game) ? troughOf(game.world) : null;
    P.x = F.tub.x + (trough ? TUNE.feed.side : -TUNE.feed.side); P.y = trough ? trough.h : F.tub.h; P.z = F.tub.z;
    return P;
  }
  if (F && F.at !== 'floor') {
    const c = TUNE.feed.carry, h = o.heading || 0;
    P.x = o.x + Math.sin(h) * c; P.y = TUNE.feed.held; P.z = o.z + Math.cos(h) * c;
    return P;
  }
  P.x = game.meal.x; P.y = 0; P.z = game.meal.z;
  return P;
}

function basketOnWasher(game) {
  const J = game.jobs;
  if (!J || !game.handsOnOn) return false;
  let wash = null, back = null;
  for (const j of J.list) { if (j.kind === 'washing' && j.steps) wash = j; else if (j.kind === 'washIn' && j.steps) back = j; }
  if (!wash) return false;
  return wash.state !== 'done' ? wash.step === 0 : !!back && back.state === 'done';
}
const TROUGH = new WeakMap();
function troughOf(world) {
  if (!TROUGH.has(world)) TROUGH.set(world, world.things.find(t => t.id === 'trough') || null);
  return TROUGH.get(world);
}

export function foodFill(game) {
  const F = game.feed;
  if (!F || F.at === 'floor') return null;
  if (F.at === 'full') return 1;
  if (F.at === 'hands') return 0;
  return Math.max(0, Math.min(1, F.t / TUNE.feed.fillFor));
}

export function foodNext(game) {
  const F = game.feed;
  if (!F || (F.at !== 'hands' && F.at !== 'full')) return null;
  const key = F.at === 'hands' ? 'foodFill' : 'foodDown';
  return within(game, key) ? null : spotOf(game, key);
}

export function feedCard(game) {
  const F = game.feed, meals = game.day && game.day.stats.meals, did = [], notices = [];
  if (!F || game.asPeanut || !meals) return { did, notices };
  if (meals.breakfast === 'fed' && meals.dinner === 'fed') did.push(DID.fed);
  if (meals.dinner === null && F.late && NOTICES.dinnerForgotten != null) notices.push(NOTICES.dinnerForgotten);
  return { did, notices };
}

export function feedHook(game, spec) {
  const F = game.feed;
  if (!F || !spec) return;
  if (spec === 'dinner' || spec === 'beg') return dinnerHook(game, spec);
  if (spec === 'fed') {
    Object.assign(game.flags, { fed: true, dinner: true });
    if (game.day && game.day.stats.meals) Object.assign(game.day.stats.meals, { breakfast: 'fed', dinner: 'fed' });
    return;
  }
  if (spec !== 'carry' && spec !== 'tub' && spec !== 'full') return;
  F.which = stepsMeal(game) || 'breakfast';
  game.owner.food = true;
  F.at = spec === 'carry' ? 'hands' : spec;
  F.t = spec === 'tub' ? TUNE.feed.fillFor / 2 : spec === 'full' ? TUNE.feed.fillFor : 0;
  const o = game.owner, s = F.tub.stand, m = game.meal, to = spec === 'full' ? [m.x, m.z] : [F.tub.x, F.tub.z];
  Object.assign(o, { x: s[0], z: s[1], vx: 0, vz: 0, inBed: false, heading: Math.atan2(to[0] - s[0], to[1] - s[1]) });
}

function dinnerHook(game, spec) {
  const F = game.feed, S = TUNE.feed.shot, day = game.day, beg = spec === 'beg', h = beg ? TUNE.day.couch + S.begAt : TUNE.feed.dinnerAt;
  setClock(game, h);
  day.walks = Math.max(day.walks, 1); day.lastWalk = h;
  Object.assign(game.flags, { up: true, crate: true, fed: true, dinner: false });
  game.crate.door.open = true; game.crate.door.t = 1;
  F.late = beg;
  const d = game.dog, o = game.owner, m = game.meal;
  Object.assign(d, { onLead: false, loose: false, frenzy: false, want: null, state: 'roam', stateT: 0, path: null, target: null });
  if (game.leadAt === 'dog') game.leadAt = 'hook';
  const w = herWant(game, 'hungry');
  if (!w || !w.dinner) return;
  w.at = true; w.cue = 0;
  const back = beg ? [w.x + S.side[0], w.z + S.side[1]] : [m.x + S.byFood[0], m.z + S.byFood[1]];
  Object.assign(d, { x: w.x, z: w.z, vx: 0, vz: 0, path: null });
  Object.assign(o, { x: back[0], z: back[1], vx: 0, vz: 0, inBed: false, couch: false, outfit: outfitAt(h),
    heading: Math.atan2(d.x - back[0], d.z - back[1]) });
  d.heading = beg ? Math.atan2(o.x - d.x, o.z - d.z) : Math.atan2(m.x - d.x, m.z - d.z);
}
