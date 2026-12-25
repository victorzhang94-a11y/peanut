import { easeAngle } from '../ease.js?v=49f6089';
import { inRect } from '../geom.js?v=49f6089';
import { ACCEL, STOP, go, next, move, seek, tune, wrap, isClose } from './core.js?v=49f6089';
import { pickPeemail, walkPlaces, retireeIn } from '../parkwalk.js?v=49f6089';
import { FAR_WORDS } from '../farwords.js?v=49f6089';
import { HEEL, MISSING, PEEMAIL } from '../parkwords.js?v=49f6089';
import { drinkAt, arrived } from './wants.js?v=49f6089';
import { dropCarry } from './outing.js?v=49f6089';
import { friendCome } from '../parkdogs.js?v=49f6089';

const TUG = 0.5;
const THOUGHT = 4;
const LOOK = 1;
const LOOKS = 3;
const NEARER = 1;
const BACK = 3, BESIDE = 0.5;
const STAND = 0.3;
const STILL = [0, 0];
const APART = 3;
const PRAISE = 6;
const BENCH_NEAR = 3;
const LEAN_AT = 0.2;
const LEANS = new Set(['follow', 'lookback', 'roam', 'loose']);
const NOSE = 0.9, NOSE_IN = 0.6;
const CLIMB = 1.2;
const MISSING_AT = 'retiree';
const REWARD = { tap: 'drink', shelter: 'chip', court: 'ball', gums: 'stick', loops: 'friend', bench: 'retiree' };
const ANSWERS = { tap: ['thirsty', 'hot'], shelter: ['hungry'], court: ['play'], gums: ['play'], loops: ['company'], bench: ['hungry'] };

export const states = {
  sniff: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.tugT = 0; },
    step(dog, ctx, dt, ev) {
      const s = spotOf(ctx, dog.sniffAt);
      if ((!dog.onLead && !dog.player) || !s) { dog.sniffAt = null; return go(dog, next(dog), ctx); }
      if (tugged(dog, ctx, dt)) return cutSniff(dog, ctx, ev);
      if (dog.stateT >= dog.sniffFor - 1e-9) return waitedOut(dog, ctx, s, ev);
      move(dog, ctx, dt, STILL, STOP);
      if (Math.hypot(s.x - dog.x, s.z - dog.z) > 0.05) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(s.x - dog.x, s.z - dog.z), 10, dt));
    },
  },
  lookback: {
    enter(dog) { dog.path = null; dog.target = null; },
    step(dog, ctx, dt) {
      if (!dog.onLead || dog.stateT >= LOOK - 1e-9) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, STILL, STOP);
      const o = ctx.owner;
      if (o && Math.hypot(o.x - dog.x, o.z - dog.z) > 0.05) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(o.x - dog.x, o.z - dog.z), 10, dt));
    },
  },
  lean: {
    enter(dog) { dog.path = null; dog.target = null; },
    step(dog, ctx, dt) {
      const b = ctx.bench, o = ctx.owner;
      if (!b || dog.frenzy) return go(dog, next(dog), ctx);
      const there = Math.hypot(b.leg[0] - dog.x, b.leg[1] - dog.z) <= LEAN_AT;
      move(dog, ctx, dt, there ? STILL : seek(dog, ctx, b.leg[0], b.leg[1], tune(ctx).dogTrot) || STILL, there ? STOP : ACCEL);
      if (!there) return;
      if (Math.hypot(o.x - dog.x, o.z - dog.z) > 0.05) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(o.x - dog.x, o.z - dog.z), 10, dt));
      dog.zoom = Math.max(0, dog.zoom - tune(ctx).parkwalk.benchCalm * dt);
    },
  },
  greet: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt) {
      const W = tune(ctx).parkwalk, q = dogOf(ctx, dog.greet), tied = !!ctx.tangle && !!q && ctx.tangle.dogId === q.id;
      if (!q || (!tied && (dog.zoom >= W.calmBelow || Math.hypot(q.x - dog.x, q.z - dog.z) > W.greetReach + W.greetPart))) {
        dog.greet = null;
        return go(dog, next(dog), ctx);
      }
      const g = Math.hypot(q.x - dog.x, q.z - dog.z), close = g > NOSE + 0.05;
      move(dog, ctx, dt, close ? seek(dog, ctx, q.x, q.z, NOSE_IN, NOSE) || STILL : STILL, close ? ACCEL : STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(q.x - dog.x, q.z - dog.z), 10, dt));
    },
  },
  climb: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt) {
      const p = dog.mark;
      if (!p || !(ctx.cast || []).includes(p) || dog.stateT >= CLIMB - 1e-9) { dog.mark = null; return go(dog, next(dog), ctx); }
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(p.x - dog.x, p.z - dog.z), 10, dt));
    },
  },
};
const dogOf = (ctx, id) => (id ? (ctx.parkDogs || []).find(q => q.id === id) || null : null);

export function leanAbout(dog, ctx) {
  const o = ctx.owner;
  if (!ctx.bench || dog.player || dog.frenzy || !LEANS.has(dog.state)) return;
  if (!dog.onLead && Math.hypot(o.x - dog.x, o.z - dog.z) > BENCH_NEAR) return;
  go(dog, ctx.bench.lazy ? 'shade' : 'lean', ctx);
}

export function heelAbout(dog, ctx, dt, ev) {
  if (!heelable(dog, ctx) || (ctx.lead && ctx.lead.taut) || dog.strainAlone) { heelOff(dog); return; }
  const W = tune(ctx).parkwalk, o = ctx.owner, gap = Math.hypot(o.x - dog.x, o.z - dog.z);
  if (dog.heel) {
    dog.apartT = gap > W.heelReach ? dog.apartT + dt : 0;
    if (dog.apartT >= APART - 1e-9) return heelOff(dog);
    return praise(dog, ctx, W, ev);
  }
  const walking = Math.hypot(o.vx || 0, o.vz || 0) > STAND;
  dog.heelRun = dog.state === 'follow' && !(dog.sulk > 0) && gap <= W.heelReach && walking ? dog.heelRun + dt : 0;
  if (dog.heelRun < W.heelFor - 1e-9) return;
  heelOff(dog);
  dog.heel = true;
  ev.push('heel:on');
}
const heelable = (dog, ctx) => dog.onLead && !dog.player && !dog.frenzy && !ctx.bench && !!ctx.walk && !!ctx.day && !!ctx.day.out &&
  dog.state !== 'sniff' && dog.state !== 'lock' && dog.state !== 'greet' && dog.state !== 'climb';
function heelOff(dog) { dog.heel = false; dog.heelRun = 0; dog.apartT = 0; }
function praise(dog, ctx, W, ev) {
  const w = ctx.walk, cast = ctx.cast || [];
  if (ctx.time - (w.heelSaid ?? -Infinity) < W.heelSayEvery - 1e-9) return;
  if (!cast.some(p => p.pose === 'walk' && !p.family && !p.apart && Math.hypot(p.x - dog.x, p.z - dog.z) <= PRAISE)) return;
  w.heelSaid = ctx.time;
  w.heelSays = (w.heelSays || 0) + 1;
  ctx.msg.text = HEEL[(w.heelSays - 1) % HEEL.length];
  ctx.msg.left = tune(ctx).game.msgSeconds;
  ev.push('heel:praise');
}

export function sniffAbout(dog, ctx, ev = ctx.events) {
  if (dog.state !== 'sniff') { dog.sniffAt = null; dog.sniffMiss = false; dog.chipAfter = false; }
  const w = ctx.walk;
  if (!w || !dog.onLead || dog.player || dog.state !== 'follow' || dog.frenzy || ctx.match || dog.sulk > 0 || dog.carry || isClose(dog)) return;
  const W = tune(ctx).parkwalk, spots = ctx.spots || [], miss = missOf(ctx);
  for (let i = 0; i <= spots.length; i++) {
    const s = i < spots.length ? spots[i] : miss && miss.id === MISSING_AT ? miss : null;
    if (!s || s.where === 'yard' || w.spotsDone.has(s.id) || Math.hypot(s.x - dog.x, s.z - dog.z) > W.sniffReach) continue;
    return startSniff(dog, ctx, s, ev);
  }
}
export function startSniff(dog, ctx, s, ev = ctx.events) {
  const w = ctx.walk, W = tune(ctx).parkwalk, miss = missOf(ctx);
  w.spotsDone.add(s.id);
  dog.sniffAt = s.id;
  dog.sniffFor = W.sniffFor[0] + w.rand() * (W.sniffFor[1] - W.sniffFor[0]);
  go(dog, 'sniff', ctx);
  if (miss && s.id === miss.id) {
    dog.sniffMiss = true;
    ctx.thought = { text: MISSING, t: THOUGHT };
    if (ev) ev.push('retiree:missing');
  }
}
const missOf = ctx => (ctx.date != null && ctx.lay && !retireeIn(ctx.date) ? missingSpot(ctx) : null);
const MISSING_OF = new WeakMap();
function missingSpot(ctx) {
  const spots = ctx.spots || [], key = spots;
  let m = MISSING_OF.get(key);
  if (m && m.lay === ctx.lay) return m.spot;
  const b = placesOf(ctx).bench, reach = tune(ctx).parkwalk.retiree.reach;
  let spot = null, bd = reach + 1e-9;
  for (const s of spots) { const g = Math.hypot(s.x - b.x, s.z - b.z); if (g <= bd) { spot = s; bd = g; } }
  m = { lay: ctx.lay, spot: spot || { id: MISSING_AT, kind: 'bench', x: b.x, z: b.z, where: 'park' } };
  MISSING_OF.set(key, m);
  return m.spot;
}

export function cutSniff(dog, ctx, ev = ctx.events) {
  dog.sniffAt = null;
  dog.urge = 'plant';
  dog.urgeLeft = tune(ctx).parkwalk.plantFor;
  go(dog, 'plant', ctx);
  if (ev) ev.push('sniff:cut');
}

export function breakOff(dog, ctx, at = null, keep = false) {
  if (dog.state === 'sniff' || dog.state === 'greet' || dog.state === 'climb') go(dog, next(dog), ctx);
  heelOff(dog);
  dog.sniffAt = null; dog.sniffMiss = false; dog.chipAfter = false; dog.greet = null;
  if (dog.mark && dog.mark.seated) dog.mark = null;
  if (!keep || (dog.carry !== 'ball' && dog.carry !== 'stick')) dropCarry(ctx, at ? at[0] : dog.x, at ? at[1] : dog.z);
  if (ctx.thought && !ctx.thought.pop) ctx.thought = null;
  if (ctx.park) ctx.park.longWarn = false;
}

export function agendaAbout(dog, ctx, dt, ev) {
  if (dog.sulk > 0 && (dog.sulk -= dt) <= 1e-9) unsulk(dog);
  dog.pullTo = null; dog.strainAlone = false;
  const w = ctx.walk;
  if (!ctx.agendaOn || !w || !w.agenda || w.reached || !dog.onLead || dog.player || dog.frenzy || !ctx.day || !ctx.day.out ||
      !inPark(ctx, dog) || !inPark(ctx, ctx.owner)) {
    afresh(dog, w);
    return;
  }
  const W = tune(ctx).parkwalk, p = placesOf(ctx)[w.agenda], gap = Math.hypot(p.x - dog.x, p.z - dog.z);
  if (!(gap >= w.near)) w.near = gap;
  const o = ctx.owner, still = !o || Math.hypot(o.vx || 0, o.vz || 0) <= STAND;
  dog.standT = still ? (dog.standT || 0) + dt : 0;
  if (!still) { dog.strainGone = false; dog.backT = 0; w.walked = true; }
  else if (dog.backT > 0 && ((dog.backT -= dt) <= 1e-9 || beside(dog, o))) dog.backT = 0;
  if (dog.state !== 'follow' && dog.state !== 'lookback') return;
  if (gap <= W.agendaReach) return reachPlace(dog, ctx, ev);
  if (isClose(dog)) { aheadBack(dog); return; }
  if (dog.sulk > 0) return;
  if (!w.sulked && gap >= w.near + W.sulkAway - 1e-9) return sulk(dog, ctx, w, ev);
  if (dog.state !== 'follow') return;
  const g = dog.ground, lr = dog.lure, others = !!dog.urge || tugs(dog.drawn) || tugs(dog.call) ||
    (!!lr && Math.abs(lr[0] - (g ? g[0] : 0)) + Math.abs(lr[1] - (g ? g[1] : 0)) > 1e-6);
  if (still && dog.aheadHeld && (tugs(dog.drawn) || tugs(dog.call))) dog.standT = Math.max(dog.standT, W.standGive);
  if (dog.standT >= W.standGive - 1e-9 || others) {
    if (dog.standT >= W.standGive - 1e-9 && !dog.strainGone) { dog.strainGone = true; dog.backT = BACK; }
    aheadBack(dog);
  } else {
    const lure = dog.lure || (dog.lure = [0, 0]), to = dog.pullTo = dog.pullWay || (dog.pullWay = [0, 0]), k = W.pull;
    dog.strainAlone = true;
    if (g) { lure[0] -= g[0]; lure[1] -= g[1]; }
    to[0] = (p.x - dog.x) / gap; to[1] = (p.z - dog.z) / gap;
    lure[0] += to[0] * k; lure[1] += to[1] * k;
    if (still) { if (!dog.aheadHeld) { dog.aheadHeld = true; dog.aheadWas = dog.ahead; } dog.ahead = Math.atan2(to[0], to[1]); }
    else dog.aheadHeld = false;
  }
  if (dog.lookT == null) dog.lookT = lookGap(W, w);
  if ((dog.lookT -= dt) > 1e-9) return;
  dog.lookT = lookGap(W, w);
  if (w.walked) {
    w.looks = w.near <= w.nearAtLook - NEARER ? 0 : w.looks + 1;
    w.nearAtLook = w.near;
    w.walked = false;
  }
  go(dog, 'lookback', ctx);
  ev.push('agenda:whine');
  if (!w.sulked && w.looks >= LOOKS) sulk(dog, ctx, w, ev);
}

export function walkOver(dog, ctx, at = null, keep = false) {
  breakOff(dog, ctx, at, keep);
  unsulk(dog);
  if (dog.state === 'lookback') go(dog, next(dog), ctx);
  afresh(dog, ctx.walk);
}

const lookGap = (W, w) => W.lookEvery[0] + w.rand() * (W.lookEvery[1] - W.lookEvery[0]);
function afresh(dog, w) {
  dog.lookT = null; dog.pullTo = null; dog.standT = 0; dog.strainGone = false; dog.backT = 0; aheadBack(dog);
  if (w) { w.near = Infinity; w.nearAtLook = Infinity; w.looks = 0; w.walked = false; }
}
function beside(dog, o) {
  const a = dog.ahead ?? o.heading ?? 0;
  return Math.hypot(o.x + Math.sin(a) - dog.x, o.z + Math.cos(a) - dog.z) <= BESIDE;
}
const inPark = (ctx, a) => !!a && !!ctx.street && inRect(a.x, a.z, ctx.street.park);
const tugs = v => !!v && Math.abs(v[0]) + Math.abs(v[1]) > 1e-6;
function aheadBack(dog) { if (dog.aheadHeld) { dog.aheadHeld = false; dog.ahead = dog.aheadWas; } }
function unsulk(dog) { dog.sulk = 0; dog.headLow = false; dog.sulkSit = false; }

function sulk(dog, ctx, w, ev) {
  w.sulked = true;
  dog.sulk = tune(ctx).parkwalk.sulkFor;
  dog.headLow = true;
  dog.sulkSit = true;
  dog.lookT = null;
  ev.push('agenda:sulk');
}

export function reachPlace(dog, ctx, ev) {
  const w = ctx.walk, stats = ctx.day && ctx.day.stats;
  w.reached = true;
  afresh(dog, w);
  if (stats) stats.agenda = (stats.agenda || 0) + 1;
  ev.push('agenda:reached:' + w.agenda);
  if (dog.player) return herReward(dog, ctx, w, ev);
  const him = REWARD[w.agenda] === 'retiree';
  const here = him && !!ctx.retiree && (ctx.cast || []).includes(ctx.retiree);
  const what = him ? (here ? null : 'chip') : REWARD[w.agenda];
  if (here) w.benchOwed = true;
  else arrived(dog, ctx, ANSWERS[w.agenda], ev);
  if (what === 'drink') { const p = placesOf(ctx)[w.agenda]; drinkAt(dog, ctx, p.x, p.z); }
  else if (what === 'friend') { ev.push('agenda:friend'); go(dog, next(dog), ctx); }
  else if (what) found(dog, ctx, what, ev);
  else if (dog.state !== 'sniff') go(dog, next(dog), ctx);
}
function herReward(dog, ctx, w, ev) {
  const what = HER_REWARD[w.agenda];
  if (what === 'splash') w.splashOwed = true;
  else if (what === 'friend') { friendCome(ctx); ev.push('agenda:friend'); }
  else if (what) found(dog, ctx, what, ev);
}
const HER_REWARD = { tap: 'splash', shelter: 'chip', court: 'ball', gums: 'stick', loops: 'friend', bench: null };

const PLACES_OF = new WeakMap();
export function placesOf(ctx) {
  let p = PLACES_OF.get(ctx.lay);
  if (!p) { p = walkPlaces(ctx.lay); PLACES_OF.set(ctx.lay, p); }
  return p;
}

const spotOf = (ctx, id) => (!id ? null : id === MISSING_AT ? missingSpot(ctx) : (ctx.spots || []).find(s => s.id === id));

function tugged(dog, ctx, dt) {
  const o = ctx.owner, L = ctx.lead, d = Math.hypot(o.x - dog.x, o.z - dog.z) || 1;
  const away = ((o.vx || 0) * (o.x - dog.x) + (o.vz || 0) * (o.z - dog.z)) / d;
  dog.tugT = L && L.taut && away >= tune(ctx).park.awayMin ? dog.tugT + dt : 0;
  return dog.tugT >= TUG - 1e-9;
}

function waitedOut(dog, ctx, s, ev) {
  const T = tune(ctx), W = T.parkwalk, w = ctx.walk, stats = ctx.day && ctx.day.stats;
  dog.sniffAt = null;
  dog.zoom = Math.max(0, dog.zoom - W.sniffCalm);
  if (ctx.park && !dog.player) ctx.park.longWarn = true;
  if (stats) stats.sniffs = (stats.sniffs || 0) + 1;
  ev.push('sniff:done');
  const miss = dog.sniffMiss, chip = dog.chipAfter;
  dog.sniffMiss = false; dog.chipAfter = false;
  if (chip) return munchFind(dog, ctx);
  const own = s.say && FAR_WORDS.her[s.say];
  if (own && !w.thoughtsUsed.has(own)) { w.thoughtsUsed.add(own); ctx.thought = { text: own, t: THOUGHT }; ev.push('sniff:thought'); }
  else if (!miss && (dog.player || w.rand() < W.thoughtOdds)) {
    const text = pickPeemail(w.thoughtsUsed, w.rand);
    if (text) { ctx.thought = { text, t: THOUGHT }; ev.push('sniff:thought'); }
  }
  const kind = w.finds.get(s.id);
  if (!kind || w.found.has(s.id)) return go(dog, next(dog), ctx);
  w.found.add(s.id);
  found(dog, ctx, kind, ev);
}

function found(dog, ctx, kind, ev) {
  const stats = ctx.day && ctx.day.stats;
  if (stats) stats.finds = (stats.finds || 0) + 1;
  ev.push('find:' + kind);
  if (kind === 'chip') {
    if (dog.state === 'sniff' && dog.sniffMiss) { dog.chipAfter = true; return; }
    return munchFind(dog, ctx);
  }
  dropCarry(ctx, dog.x, dog.z);
  dog.carry = kind;
  go(dog, next(dog), ctx);
}
export const foundAs = found;
export function munchFind(dog, ctx) {
  const zoom = dog.zoom;
  go(dog, 'munch', ctx);
  dog.zoom = zoom;
}

export function walkHook(game, kind) {
  const d = game.dog, w = game.walk, o = game.owner;
  if (!w || !d.onLead) return;
  if (kind === 'reached' || kind === 'heel') w.reached = true;
  if (kind === 'heel') { d.heel = true; d.heelRun = 0; d.apartT = 0; }
  if (kind === 'sniff') {
    const far = q => Math.hypot(q.x - d.x, q.z - d.z), s = (game.spots || []).reduce((b, q) => (!b || far(q) < far(b) ? q : b), null);
    if (!s) return;
    const g = Math.hypot(s.x - o.x, s.z - o.z) || 1;
    Object.assign(d, { x: s.x - (s.x - o.x) / g * 0.45, z: s.z - (s.z - o.z) / g * 0.45, vx: 0, vz: 0 });
    d.heading = Math.atan2(s.x - d.x, s.z - d.z);
    w.spotsDone.add(s.id);
    d.sniffAt = s.id; d.sniffFor = 600;
    go(d, 'sniff', game);
    game.thought = { text: PEEMAIL[0], t: 600 };
  }
  if (kind === 'daisy') {
    const p = (game.cast || []).find(q => q.id === 'walker1'), q = (game.parkDogs || []).find(x => x.id === 'daisy');
    if (!p || !q) return;
    const a = Math.atan2(d.x - o.x, d.z - o.z), x = o.x + Math.sin(a) * 1.8, z = o.z + Math.cos(a) * 1.8;
    Object.assign(p, { x, z, vx: 0, vz: 0, line: null, spot: { x, z, face: [o.x, o.z] }, heading: Math.atan2(o.x - x, o.z - z) });
    Object.assign(q, { x: d.x + Math.sin(a + 0.4) * 1.0, z: d.z + Math.cos(a + 0.4) * 1.0, vx: 0, vz: 0 });
    w.reached = true;
    d.zoom = 5;
  }
}
