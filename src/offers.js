import { los, inRect } from './geom.js?v=0da81a3';
import { doorContext } from './context.js?v=0da81a3';
import { manualReach } from './doors.js?v=0da81a3';
import { feedDue, okayDue, atMeal } from './peanut.js?v=0da81a3';
import { crateBreakfast } from './peanut/home.js?v=0da81a3';
import { inCrate } from './peanut/morning.js?v=0da81a3';
import { stepsMeal, foodDue, handsFull } from './feeding.js?v=0da81a3';
import { bedSide } from './owner.js?v=0da81a3';
import { canCuddle, canLieIn } from './liein.js?v=0da81a3';
import { lazySpot } from './scenery.js?v=0da81a3';
import { openNear, youIdle, youFree } from './ownerday.js?v=0da81a3';
import { lostAt, lostAsked } from './lostthings.js?v=0da81a3';
import { nextBox, parcelHeld, islandTop } from './nextparcel.js?v=0da81a3';
import { openCell } from './route.js?v=0da81a3';
import { cupOffer } from './coffee.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { fenceLocked } from './peanut/social.js?v=0da81a3';
import { backDoor, backOffer } from './peanut/backdoor.js?v=0da81a3';
import { chewDue } from './ownerneeds.js?v=0da81a3';
import { CHEW } from './ownerwords.js?v=0da81a3';
import { DODGY } from './dodgywords.js?v=0da81a3';

export function startOffers(game) {
  const you = [0, 0], her = [0, 0];
  const atYou = g => { you[0] = g.owner.x; you[1] = g.owner.z; return you; };
  const atHer = g => { her[0] = g.dog.x; her[1] = g.dog.z; return her; };
  const list = [
    { key: 'getUp', at: atYou, reach: Infinity, sight: false, when: g => g.owner.inBed, rank: 0 },
  ];
  const bowl = [game.meal.x, game.meal.z], atBowl = () => bowl, R = TUNE.home.reach;
  const feed = { key: 'feed', at: atBowl, reach: R, sight: true, when: g => feedDue(g) && !stepsMeal(g), rank: 3 };
  const foodUp = { key: 'foodUp', at: atBowl, reach: R, sight: true, when: g => foodDue(g, 'foodUp'), rank: 3 };
  for (const e of [feed, foodUp]) Object.defineProperty(e, 'aside', { get: () => crateBreakfast(game), enumerable: true });
  const foodFill = { key: 'foodFill', at: g => (g.feed ? g.feed.tub.stand : null), reach: TUNE.feed.tubReach, sight: true,
    when: g => foodDue(g, 'foodFill'), rank: 3 };
  const foodDown = { key: 'foodDown', at: atBowl, reach: R, sight: true, when: g => foodDue(g, 'foodDown'), rank: 3 };
  const leadOn = { key: 'leadOn', at: atHer, reach: TUNE.peanut.leadReach, sight: g => g.leadRects,
    when: g => g.leadAt === 'hand' && !g.dog.onLead && !g.owner.swimming && !atMeal(g.dog) && !handsFull(g) && !(g.parkChaosOn && !g.crate.door.open && inCrate(g, g.dog)) &&
      (crateBreakfast(g) || (howFar(g, feed, g.owner) < 0 && howFar(g, foodUp, g.owner) < 0)) };
  Object.defineProperty(leadOn, 'rank', { get: () => (wantsLead(game) ? 1 : TUNE.things.rank + 0.5), enumerable: true });
  list.push(leadOn);
  for (const door of game.doors) {
    if (!door.manual) continue;
    const spot = [door.cx, door.cz], at = door.kind === 'crate' ? g => g.crate.at : () => spot;
    for (const open of [false, true]) {
      const key = doorContext({ ...door, open });
      if (key) list.push({ key, door, at, reach: manualReach(door), sight: true, when: () => doorContext(door) === key, rank: 2 });
    }
  }
  const back = backDoor(game);
  if (back) {
    const spot = [back.cx, back.cz];
    for (const key of ['letHerOut', 'letHerIn']) list.push({ key, at: () => spot, reach: manualReach(back), sight: true, when: g => backOffer(g) === key, rank: 0.5 });
  }
  const leadOff = { key: 'leadOff', at: atYou, reach: Infinity, sight: false, when: g => g.dog.onLead && !g.owner.carrying && !fenceLocked(g) };
  Object.defineProperty(leadOff, 'rank', { get: () => (bedside(game) ? 1 : 3), enumerable: true });
  list.push(leadOff);
  list.push(feed, { key: 'okay', at: atBowl, reach: R, sight: true, when: okayDue, rank: 3 }, foodUp, foodFill, foodDown);
  const J = TUNE.cozy.jobs;
  list.push({ key: 'bench', at: g => { const b = benchAt(g); return b ? b.at : null; }, reach: J.reach, sight: true, rank: J.rank,
    when: g => benchFree(g) && !g.owner.carrying });
  list.push({ key: 'lazy', at: g => { const b = benchAt(g, true); return b ? b.at : null; }, reach: J.reach, sight: true, rank: J.rank,
    when: g => !!g.ownerDay && benchFree(g) && !g.owner.carrying });
  list.push({ key: 'benchUp', at: atYou, reach: Infinity, sight: false, rank: 0, when: g => !!g.bench });
  list.push({ key: 'untangle', at: atYou, reach: Infinity, sight: false, rank: 0, when: g => !!g.tangle });
  list.push({ key: 'stickTug', at: atHer, reach: TUNE.parkwalk.stick.offer, sight: true, rank: 2,
    when: g => g.dog.carry === 'stick' && !g.match && !g.dog.frenzy && !(g.park && g.park.on) && !g.bench &&
      g.dog.state !== 'prance' && !g.asPeanut && !g.dog.player && !g.owner.carrying });
  list.push({ key: 'carry', at: atYou, reach: Infinity, sight: false, rank: 1,
    when: g => g.dog.state === 'balk' && g.dog.onLead && !g.owner.carrying && !g.asPeanut && !g.dog.player && !handsFull(g) });
  list.push({ key: 'putDown', at: atYou, reach: Infinity, sight: false, rank: 2.1, when: g => !!g.owner.carrying });
  const side = bedSide(game.owner.bed);
  list.push({ key: 'backToBed', at: () => side, reach: J.reach, sight: true, rank: TUNE.liein.rank, when: canLieIn });
  list.push({ key: 'cuddle', at: atYou, reach: Infinity, sight: false, rank: 0, beside: true, when: canCuddle });
  list.push(cupOffer());
  return list;
}

const SIT = 0.45;
const LEG = [0.25, 0.45];
const BENCHES = new WeakMap();
const LAZY = new WeakMap();
export function benchSpots(lay, game = null) {
  let list = BENCHES.get(lay);
  if (!list) BENCHES.set(lay, list = baseSpots(lay));
  if (!game || !game.ownerDay || !game.grid) return list;
  let all = LAZY.get(game.grid);
  if (all && all.lay === lay) return all.list;
  const z = lazyBench(game, lay);
  all = { lay, list: z ? [...list, z] : list };
  LAZY.set(game.grid, all);
  return all.list;
}
function lazyBench(game, lay) {
  const S = lazySpot(lay);
  if (!S) return null;
  const at = openNear(game, [S.x, S.z]), a = S.heading, k = TUNE.ownerDay.lazy.side, c = Math.cos(a) * k, s = Math.sin(a) * k;
  const right = [at[0] - c, at[1] + s], left = [at[0] + c, at[1] - s];
  const leg = openCell(game.grid, right[0], right[1]) ? right : openCell(game.grid, left[0], left[1]) ? left : openNear(game, right);
  return { at, seat: { x: at[0], z: at[1] }, heading: a, leg, tree: S.tree, lazy: true,
    pose: { x: at[0], z: at[1], heading: a, sit: 0, act: 'lazy' } };
}
function baseSpots(lay) {
  return [...lay.benches, ...lay.seats].map(({ rect: r, face: [fx, fz] }) => {
    const mx = (r[0] + r[2]) / 2, mz = (r[1] + r[3]) / 2, half = Math.min(r[2] - r[0], r[3] - r[1]) / 2, heading = Math.atan2(fx, fz);
    const out = k => [mx + fx * (half + k), mz + fz * (half + k)];
    const [lx, lz] = out(LEG[0]);
    return { at: out(SIT), seat: { x: mx, z: mz }, heading, leg: [lx + fz * LEG[1], lz - fx * LEG[1]],
      pose: { x: mx, z: mz, heading, sit: 1, act: null } };
  });
}

export function lostOffer() {
  const spot = [0, 0];
  return { key: 'lostGet', ownerDay: true, beside: true, reach: TUNE.ownerDay.lost.reach, sight: true, rank: TUNE.things.rank,
    at: g => { const p = lostAt(g); if (!p) return null; spot[0] = p.x; spot[1] = p.z; return spot; },
    when: g => lostAsked(g) && !!g.day && !g.day.ended && youIdle(g) && g.owner.hands !== 'lunch' };
}

export function parcelOffers() {
  const X = TUNE.ownerDay.nextParcel, box = [0, 0], me = [0, 0], top = [0, 0];
  return [
    { key: 'takeParcel', ownerDay: true, parcel: true, beside: true, reach: X.reach, sight: true, rank: X.rank,
      at: g => { const b = nextBox(g); if (!b || !CAN_TAKE.has(b.state)) return null; box[0] = b.x; box[1] = b.z; return box; },
      when: g => !!g.day && !g.day.ended && youFree(g) },
    { key: 'shelfParcel', ownerDay: true, parcel: true, reach: X.reach, sight: true, rank: X.rank,
      at: g => { const t = islandTop(g.world); if (!t) return null; top[0] = t.x; top[1] = t.z; return top; }, when: parcelHeld },
    { key: 'dropParcel', ownerDay: true, parcel: true, beside: true, reach: Infinity, sight: false, rank: X.rank,
      at: g => { me[0] = g.owner.x; me[1] = g.owner.z; return me; }, when: parcelHeld },
  ];
}
const CAN_TAKE = new Set(['step', 'floor', 'nosed']);

export function benchAt(game, lazy = false) {
  const o = game.owner;
  let best = null, bd = TUNE.cozy.jobs.reach + 1e-9;
  for (const b of benchSpots(game.lay, game)) {
    if (!!b.lazy !== lazy) continue;
    const d = Math.hypot(b.at[0] - o.x, b.at[1] - o.z);
    if (d <= bd && !taken(game, b)) { best = b; bd = d; }
  }
  return best;
}
const TAKEN = 1;
const taken = (game, b) => (game.cast || []).some(p => p.seated && Math.hypot(p.x - b.seat.x, p.z - b.seat.z) <= TAKEN);

export function benchFree(game) {
  const o = game.owner, J = game.jobs;
  return !game.bench && !game.asPeanut && !game.dog.player && !o.inBed && !o.couch && !o.swimming && !game.use && !game.match &&
    !(J && (J.chair || J.stretch)) && !(game.poo && game.poo.bagT > 0) && !(o.bowledT > 0) && !game.fading &&
    !(game.park && game.park.on) && !(game.day && game.day.ended) && !game.tangle;
}

const VISITING = p => p !== 'away' && p !== 'gone' && p !== 'done';
const bedside = game => !!game.day && game.day.moments.bedtime && inRect(game.dog.x, game.dog.z, game.world.rooms.laundry);
const OUT = new Set(['footpath', 'verge', 'street', 'park', 'farstreet']);
function wantsLead(game) {
  const day = game.day, d = game.dog;
  if (d.loose || !day) return true;
  if ((d.want && d.want.kind === 'out') || OUT.has(game.room) || day.walks === 0 || day.moments.bedtime) return true;
  return !!(game.visit && VISITING(game.visit.phase));
}

export function offer(game) {
  const o = game.owner, s = game.showing, now = game.time, hold = TUNE.game.ctxHold - 1e-9;
  let best = null, bestD = Infinity, side = null, aside = null, aside2 = null;
  const box = parcelHeld(game);
  for (let i = 0; i < game.offers.length; i++) {
    const e = game.offers[i], d = box && !e.parcel && !e.door ? -1 : howFar(game, e, o), up = d >= 0;
    if (up !== !!e.up) {
      if (up) { e.upAt = now; e.downFor = now - (e.downAt ?? -Infinity); } else e.downAt = now;
      e.up = up;
    }
    if (e.beside) { if (up && (!side || e.rank < side.rank)) side = e; continue; }
    if (up && e.aside) { if (!aside || e.rank < aside.rank) { aside2 = aside; aside = e; } else if (!aside2 || e.rank < aside2.rank) aside2 = e; }
    if (up && (!best || e.rank < best.rank || (e.rank === best.rank && d < bestD))) { best = e; bestD = d; }
  }
  let show = best;
  if (s.offer && s.offer.up && best && best !== s.offer && game.offers.includes(s.offer)) {
    const steady = now - best.upAt >= hold || best.downFor >= hold;
    if (now - s.at < hold || !steady) show = s.offer;
  }
  if (show !== s.offer) { s.offer = show; s.at = now; }
  const lost = aside && aside !== show ? aside : aside2 && aside2 !== show ? aside2 : null;
  game.beside = side ? side.key : lost ? lost.key : null;
  game.context = show ? show.key : null;
  game.contextDoor = (show && show.door) || null;
}

export function resetOffers(game) {
  for (let i = 0; i < game.offers.length; i++) {
    const e = game.offers[i];
    e.up = false; e.upAt = e.downAt = e.downFor = undefined;
  }
  game.showing.offer = null;
  game.showing.at = game.time;
}

export function contextOffer(game) {
  const o = game.showing.offer;
  return o && game.context === o.key ? o : null;
}

export function contextView(game, v) {
  const o = contextOffer(game), how = o && o.how;
  v.word = !o ? null : o.key === 'use:treats' && chewDue(game) ? CHEW.get : o.key === 'dealYes' ? DODGY.take[game.dodgy.deal] : null;
  v.how = o ? how || 'tap' : null;
  v.progress = how === 'hold' && o.job ? o.job.progress : 0;
}

export function wireContext(input, game, taps) {
  const how = () => { const o = contextOffer(game); return o && o.how; };
  input.onAction('context', () => { const h = how(); if (h !== 'hold' && h !== 'swipe') taps.push('context'); });
  const swipe = () => { if (how() === 'swipe') taps.push('job:' + contextOffer(game).id); };
  input.onSwipe('context', swipe);
  input.onTap('context', swipe);
  return () => { if (input.held('context') && how() === 'hold') taps.push('hold:' + contextOffer(game).id); };
}

function howFar(game, e, o) {
  if (!e.when(game)) return -1;
  const at = e.at(game);
  if (!at) return -1;
  const d = Math.hypot(at[0] - o.x, at[1] - o.z);
  if (!(d <= e.reach)) return -1;
  if (e.sight && !los(o.x, o.z, at[0], at[1], e.sight === true ? game.world.walls : e.sight(game))) return -1;
  return d;
}
