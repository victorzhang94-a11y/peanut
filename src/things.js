import { los, inRect } from './geom.js?v=0da81a3';
import { easeAngle } from './ease.js?v=0da81a3';
import { react, feedDue, okayDue } from './peanut.js?v=0da81a3';
import { stepsMeal, foodDue, handsFull } from './feeding.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { crateBreakfast } from './peanut/home.js?v=0da81a3';
import { lunchBusy } from './cook.js?v=0da81a3';
import { sitDown, standUp, couchFront, couchSeat, LAP } from './owner.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { DEFS, IDS, MAIL, SAY } from './thingwords.js?v=0da81a3';
import { region } from './peanut/escape.js?v=0da81a3';
import { fillBowl } from './peanut/wants.js?v=0da81a3';
import { bondK } from './bond.js?v=0da81a3';
import { deskFor } from './work.js?v=0da81a3';
import { outfitsOf } from './outfits.js?v=0da81a3';
import { startMatch } from './game.js?v=0da81a3';
import { placeOf } from './daily.js?v=0da81a3';
import { pulledOff } from './peanut/social.js?v=0da81a3';
import { endChase } from './parkdogs.js?v=0da81a3';
import { go, next } from './peanut/core.js?v=0da81a3';
import { plan, createNav } from './route.js?v=0da81a3';
import { powerOut } from './powercut.js?v=0da81a3';
import { vacMessDue } from './vacrun.js?v=0da81a3';
import { fillCup, madeCup, stepCup, clearCup } from './coffee.js?v=0da81a3';
import { resetFlood, stepFlood, tapOn, tapOff } from './sink.js?v=0da81a3';
import { resetStove, stepStove, stoveOn, stoveOff, towelOffer, facingStove, atStove } from './stove.js?v=0da81a3';

export { DEFS, IDS, MAIL, dockNow, LOOP };

const OUT = 0.75, SIDE = 0.55, BENCH_OUT = 0.75, BALL_RANK = 4, BALL_UP = 1.0;
const LOOP = [[4.7, 8.2], [3.0, 7.75], [2.6, 8.6], [4.2, 9.0], [5.35, 9.4]];
const THROWN = 0.12;
const SEAT = 0.45;
const ROLL_RATE = 4, DONE = 0.02, TURN = 6, NOSE = 0.2;

const WORLDS = new WeakMap();
export function thingsOf(world) {
  let list = WORLDS.get(world);
  if (list) return list;
  const by = id => world.things.find(t => t.id === id), kind = k => world.things.filter(t => t.kind === k);
  const c = world.couch, front = couchFront(c), tv = by('tv'), sw = by('light_switch'), dock = by('robot_vacuum');
  const fridge = by('fridge'), washer = by('washer'), box = by('letterbox');
  const chime = by('chime_button'), tug = by('tug_toy'), pool = kind('pool')[0], ks = world.kitchenSink, oven = by('oven');
  const bench = t => t && { at: [t.x, t.z + BENCH_OUT], look: [t.x, t.z] };
  const desk = t => {
    if (!t) return null;
    const s = Math.sign(roomOf(world, t)[0] + roomOf(world, t)[2] - 2 * t.x) || 1, edge = t.x + s * t.w / 2;
    return s > 0 ? { at: [edge + 0.42, t.z + 0.5], look: [t.x, t.z + 0.35], rest: [edge + 0.6, t.z + 0.95], desk: t.id }
      : { at: [edge - 0.42, t.z + 0.1], look: [t.x, t.z], rest: [edge - 0.6, t.z - 0.75], desk: t.id };
  };
  const spot = (t, dx, dz, rest) => t && { at: [t.x + dx, t.z + dz], look: [t.x, t.z], rest };
  const F = TUNE.things.fit;
  const showers = kind('shower').map(t => {
    const ens = t.id === 'ens_shower', b = F.showerBack[t.id] || 0;
    const s = ens ? { at: [t.x + t.w / 2 + 0.2, t.z - 0.38], look: [t.x, t.z], rest: [t.x + t.w / 2 + 0.85, t.z - 0.33] }
      : { at: [t.x, t.z - t.d / 2 - 0.45], look: [t.x, t.z], rest: [t.x - 1.0, t.z - 0.7] };
    s.pose = posed(t, 0, b + F.headOut + F.under - depth(t), 0, 'shower');
    return s;
  });
  const basin = t => {
    if (!t) return null;
    const u = across(t) > 1 ? -across(t) / 6 : 0;
    return { at: ahead(t, u, F.basinOut), look: ahead(t, u, -depth(t) / 2), pose: posed(t, u, F.basin, 0, 'brush', true) };
  };
  const toilet = t => t && { at: ahead(t, F.queue, F.toiletOut), look: ahead(t, 0, -depth(t) / 2), rest: ahead(t, F.waitAcross, F.waitOut),
    pose: posed(t, 0, -SEAT * depth(t), 1) };
  const robe = (t, who) => t && { who, at: ahead(t, F.robeAcross[t.id] || 0, F.robeOut), look: ahead(t, F.robeAcross[t.id] || 0, -depth(t) / 2),
    pose: posed(t, F.robeAcross[t.id] || 0, F.robeIn, 0, 'dress', true) };
  const stool = by('emily_stool'), mirror = by('bed1_mirror');
  const makeup = stool && mirror && { who: 'emily', at: [stool.x, stool.z + F.stoolOut], look: [mirror.x, mirror.z],
    pose: { x: stool.x, z: stool.z, heading: Math.atan2(mirror.x - stool.x, mirror.z - stool.z), sit: 1, act: 'makeup' } };
  const chair = world.things.find(t => t.kind === 'office_chair');
  const seated = s => {
    if (s && chair && Math.hypot(chair.x - s.at[0], chair.z - s.at[1]) < 0.5) {
      s.pose = { x: chair.x, z: chair.z, heading: Math.atan2(s.look[0] - chair.x, s.look[1] - chair.z), sit: 1, act: null };
    }
    return s;
  };
  const spots = {
    couch: [{ at: [front[0] + 0.2, front[1]], look: [c.x, c.z] }],
    tv: [spot(tv, 0, tv && tv.d / 2 + OUT)],
    lights: [spot(sw, 0, SIDE)],
    vacuum: [spot(dock, 0, -0.7)],
    coffee: [bench(by('coffee_machine'))],
    sink: [ks && { at: ks.stand, look: [ks.x, ks.z] }],
    stove: [oven && world.smokeAlarm && { at: [...TUNE.ownerDay.cook.at], look: [oven.x, oven.z] }],
    fridge: [spot(fridge, -(fridge && fridge.w / 2 + 0.5), 0)],
    treats: [spot(by('treat_jar'), 0, -0.75)],
    water: [spot(by('water_bowl'), -0.05, -1.45)],
    shower: showers,
    teeth: [basin(by('ens_vanity')), basin(by('bath_vanity'))],
    toilet: [toilet(by('ens_toilet'))],
    dress: [robe(by('wir_robe'), 'victor'), robe(by('wir_robe_emily'), 'emily')],
    makeup: [makeup],
    computer: [desk(deskFor(world, 'victor')), seated(desk(deskFor(world, 'emily')))],
    washer: [spot(washer, 0, -0.72, washer && [washer.x - 0.5, washer.z - 0.62])],
    letterbox: [spot(box, 0, 0.6)],
    doorbell: [spot(chime, 0, -0.6)],
    ball: [spot(by('her_ball'), 0, 0)],
    tug: [spot(tug, 0, 0)],
    hose: kind('hose_reel').map(t => (t.w < t.d ? spot(t, -0.55, 0) : spot(t, 0, 0.6))),
    pool: [pool && { at: [pool.x - pool.w / 2 - 0.4, pool.z], look: [pool.x, pool.z] }],
  };
  list = [];
  for (const id of IDS) {
    const sp = (spots[id] || []).filter(Boolean);
    if (!sp.length) continue;
    list.push({ id, ...DEFS[id], at: sp[0].at, look: sp[0].look, spots: sp, reach: TUNE.things.reach,
      seconds: TUNE.things.seconds[id] || 0 });
  }
  WORLDS.set(world, list);
  return list;
}

export function startThings(game) {
  let list = thingsOf(game.world);
  const T = TUNE.things, o = game.owner, R = T.rank;
  if (game.daily && game.daily.places.toy === 'yard') {
    const [x, z] = placeOf(game, 'toy'), was = list.find(t => t.id === 'tug');
    if (was) list = list.map(t => (t === was ? { ...t, at: [x, z], look: [x, z], spots: [{ ...was.spots[0], at: [x, z], look: [x, z] }] } : t));
  }
  game.thingList = list;
  game.hoseThing = list.find(t => t.id === 'hose') || null;
  const dock = game.world.things.find(t => t.id === 'robot_vacuum'), ball = game.world.things.find(t => t.id === 'her_ball');
  game.vac = { x: dock ? dock.x : 0, z: dock ? dock.z : 0, heading: Math.PI, leg: -1, t: 0, back: false, jam: null, stuck: false, route: null, routeI: 0, parked: false,
    home: dock ? [dock.x, dock.z] : [0, 0], out: dock ? [dock.x, dock.z - 0.7] : [0, 0] };
  game.ball = { x: 0, z: 0, y: 0, state: 'lying', t: 0, sx: 0, sz: 0, ax: 0, az: 0, ex: 0, ez: 0, y0: 0, arc: 0, flight: 1, px: null, pz: null, home: ball ? [ball.x, ball.z] : [0, 0] };
  game.parkBall = null;
  game.spray = { x0: 0, z0: 0, x1: 0, z1: 0 };
  game.turnTo = null;
  resetThings(game);
  const free = g => !g.use && !g.owner.inBed && !g.owner.couch && !g.owner.swimming && !handsFull(g) && !lunchBusy(g);
  const oneHand = g => !g.use && !g.owner.inBed && !g.owner.couch && !g.owner.swimming && !lunchBusy(g)
    && !(handsFull(g) && !(g.owner.hands === 'coffee' && !g.owner.food && !(g.waterBowl && g.waterBowl.held)));
  const R1 = () => (game.owner.hands === 'coffee' ? TUNE.things.oneHand : R);
  for (const t of list) {
    if (t.kind === 'swim') continue;
    if (t.kind === 'ball') {
      const you = [0, 0];
      const lying = b => !!b && (b.state === 'lying' || b.state === 'rolling');
      for (const ball of [g => g.ball, g => g.parkBall]) {
        const at = [0, 0];
        game.offers.push({ key: 'use:ball', thing: t, spot: t.spots[0], reach: t.reach, sight: true, rank: R, ball,
          at: g => { const b = ball(g); if (!b) return null; at[0] = b.x; at[1] = b.z; return at; },
          when: g => free(g) && lying(ball(g)) && !after(g, ball(g)) && !inHand(g) });
      }
      game.offers.push({ key: 'use:ball', thing: t, spot: t.spots[0], reach: Infinity, sight: false, rank: BALL_RANK, ball: inHand,
        at: g => { you[0] = g.owner.x; you[1] = g.owner.z; return you; }, when: g => free(g) && !!inHand(g) && !g.dog.onLead });
      continue;
    }
    t.spots.forEach((s, i) => {
      if (t.id === 'couch') {
        const me = [0, 0];
        game.offers.push({ key: 'use:couch', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, rank: R, when: free });
        game.offers.push({ key: 'stop:couch', thing: t, spot: s, reach: Infinity, sight: false, rank: R,
          at: g => { me[0] = g.owner.x; me[1] = g.owner.z; return me; }, when: g => g.owner.couch === 'sit' });
        return;
      }
      if (t.id === 'vacuum') {
        const v = [0, 0];
        game.offers.push({ key: 'use:vacuum', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, rank: R,
          when: g => free(g) && !g.on.vacuum && !g.vac.back && !powerOut(g) && !vacMessDue(g) });
        game.offers.push({ key: 'stop:vacuum', thing: t, spot: s, reach: t.reach + 0.4, sight: true, rank: R,
          at: g => { v[0] = g.vac.x; v[1] = g.vac.z; return v; }, when: g => free(g) && g.on.vacuum && !g.vac.back && !g.vac.stuck && !g.vac.route });
        return;
      }
      if (t.id === 'sink') {
        game.offers.push({ key: 'use:sink', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, get rank() { return R1(); },
          when: g => oneHand(g) && !!g.flood && !g.flood.on && !atStove(g) });
        game.offers.push({ key: 'stop:sink', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, get rank() { return T.offFirst; },
          when: g => oneHand(g) && !!g.flood && g.flood.on && !atStove(g) });
        return;
      }
      if (t.id === 'stove') {
        game.offers.push({ key: 'use:stove', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, get rank() { return R1(); },
          when: g => oneHand(g) && !!g.stove && !g.stove.on && facingStove(g) });
        game.offers.push({ key: 'stop:stove', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, get rank() { return T.offFirst; },
          when: g => oneHand(g) && !!g.stove && g.stove.on && facingStove(g) });
        game.offers.push(towelOffer(oneHand, game));
        return;
      }
      if (t.id === 'water') {
        game.offers.push({ key: 'use:water', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, rank: R,
          when: g => g.pace !== 'cozy' && free(g) && !!g.waterBowl && g.waterBowl.left < TUNE.wants.bowlHolds && !mealHere(g) });
        return;
      }
      if (t.id === 'computer') {
        game.offers.push({ key: 'use:computer', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, rank: R,
          when: g => free(g) && mine(g, s) });
        return;
      }
      if (t.id === 'tug') {
        game.offers.push({ key: 'use:tug', thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, rank: R,
          when: g => free(g) && !g.match && g.dog.state !== 'prance' && !(g.garden && g.garden.toy === 'buried') });
        return;
      }
      const yours = s.who ? g => free(g) && g.who === s.who : free;
      game.offers.push({ key: 'use:' + t.id, thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, rank: R,
        when: t.id === 'tv' ? g => yours(g) && !g.on.tv && !powerOut(g) : t.kind === 'toggle' ? g => yours(g) && !g.on[t.id]
          : t.id === 'toilet' ? g => yours(g) && !loo(g) : yours });
      if (t.kind === 'toggle') {
        game.offers.push({ key: 'stop:' + t.id, thing: t, spot: s, at: () => s.at, reach: t.reach, sight: true, rank: R,
          when: g => free(g) && (t.id === 'hose' ? g.on.hose === i + 1 : !!g.on[t.id]) });
      }
    });
  }
  return list;
}

export const balls = game => (game.parkBall ? [game.ball, game.parkBall] : [game.ball]);
const inHand = g => (g.ball && g.ball.state === 'hand' ? g.ball : g.parkBall && g.parkBall.state === 'hand' ? g.parkBall : null);
const after = (g, b) => g.dog.state === 'fetch' && (g.dog.thing.ball || g.ball) === b;

const loo = g => !!g.helper && !!g.helper.at && !!g.helper.at.toilet;
const mine = (g, s) => { const d = deskFor(g.world, g.who); return !!d && s.desk === d.id; };
const roomOf = (world, t) => Object.values(world.rooms).find(r => t.x >= r[0] && t.x <= r[2] && t.z >= r[1] && t.z <= r[3]) ||
  [world.bounds.x[0], world.bounds.z[0], world.bounds.x[1], world.bounds.z[1]];
const facing = t => { const r = ((Math.round(t.rot || 0) % 360) + 360) % 360; return r === 90 ? [1, 0] : r === 180 ? [0, -1] : r === 270 ? [-1, 0] : [0, 1]; };
const across = t => (facing(t)[0] ? t.d : t.w), depth = t => (facing(t)[0] ? t.w : t.d);
export function ahead(t, u, out) {
  const [fx, fz] = facing(t), v = depth(t) / 2 + out;
  return [t.x + fz * u + fx * v, t.z - fx * u + fz * v];
}
function posed(t, u, out, sit, act = null, into = false) {
  const [x, z] = ahead(t, u, out), [fx, fz] = facing(t);
  return { x, z, heading: Math.atan2(into ? -fx : fx, into ? -fz : fz), sit, act };
}
export const mealHere = g => (((feedDue(g) && !stepsMeal(g)) || foodDue(g, 'foodUp')) && (!crateBreakfast(g) || !!g.parkChaosOn) || okayDue(g) || foodDue(g, 'foodDown')) && !!g.meal &&
  Math.hypot(g.owner.x - g.meal.x, g.owner.z - g.meal.z) <= TUNE.home.reach;

export function resetThings(game) {
  game.use = null;
  game.waterBowl = { left: TUNE.wants.bowlStart };
  game.on = { tv: false, lights: false, vacuum: false, hose: false };
  if (game.tried) game.tried.clear(); else game.tried = new Set();
  if (game.vac) dockNow(game.vac);
  if (game.ball) Object.assign(game.ball, { x: game.ball.home[0], z: game.ball.home[1], y: 0, state: 'lying', px: null, pz: null });
  game.parkBall = null;
  clearCup(game); game.cup = null;
  resetFlood(game);
  resetStove(game);
  tally(game);
}

export function tally(game) {
  const s = game.day && game.day.stats;
  if (!s) return;
  s.tried = game.tried ? game.tried.size : 0;
  s.things = (game.thingList || thingsOf(game.world)).length;
}


export function tapThing(game, entry) {
  if (!entry || !entry.thing) return;
  const t = entry.thing, o = game.owner, ev = game.events;
  if (entry.key.startsWith('stop:')) { stop(game, t); ev.push('stop:' + t.id); return; }
  if (t.id === 'ball' && game.dog.onLead) { say(game, SAY.fetchOnLead); return; }
  if (t.id === 'tug') { playTug(game, entry); return; }
  const ball = t.id === 'ball' ? (entry.ball ? entry.ball(game) : game.ball) : null;
  if (t.id === 'ball' && !ball) return;
  game.use = { id: t.id, thing: t, spot: entry.spot, t: 0, x: o.x, z: o.z, ball };
  if (t.id === 'couch') { sitDown(o); game.use.x = o.x; game.use.z = o.z; }
  if (ball) ball.state = 'hand';
  if (t.id === 'doorbell') say(game, SAY.doorbell);
  if (t.id === 'computer') {
    game.use.working = true;
    game.tried.add(t.id);
    tally(game);
  }
  ev.push('use:' + t.id);
  if (game.parkChaosOn && waitOf(game) >= 0 && !(entry.spot && entry.spot.pose) && !(o.cue && o.cue.kind && o.cue.t < o.cue.dur)) cue(o, 'fiddle', t.seconds);
  if (game.parkChaosOn && t.id === 'fridge') cue(o, 'handle');
  const asking = game.use && game.use.working && game.dog.want;
  if (t.id === 'coffee') fillCup(game);
  if (t.id !== 'ball' && t.kind !== 'toggle' && !asking && reactTo(game, t, entry.spot) && game.use && game.use.working) {
    game.dog.thing.left = TUNE.work.settleFor;
  }
}

const NO_WAIT = new Set(['couch', 'ball', 'tug', 'computer', 'fridge']);
export function waitOf(game) {
  const g = game.doing;
  if (g && g.dur >= TUNE.qol.ring - 1e-9) return Math.min(1, g.t / g.dur);
  const u = game.use;
  if (u && !u.working && !NO_WAIT.has(u.id) && u.thing.seconds >= TUNE.things.waitMin - 1e-9) return Math.min(1, u.t / u.thing.seconds);
  const F = game.feed;
  if (F && F.at === 'tub') return Math.min(1, F.t / TUNE.feed.fillFor);
  return -1;
}

function playTug(game, entry) {
  const t = entry.thing, o = game.owner;
  if (!reactTo(game, t, entry.spot)) { say(game, SAY.noTug); return; }
  game.use = { id: t.id, thing: t, spot: entry.spot, t: 0, x: o.x, z: o.z };
  game.events.push('use:tug');
  startMatch(game, 'toy', 'you');
}

function stop(game, t) {
  if (t.id === 'couch') { if (game.owner.couch === 'sit') standUp(game.owner); return; }
  if (t.id === 'vacuum') { game.vac.back = true; return; }
  if (t.id === 'sink') { tapOff(game); return; }
  if (t.id === 'stove') { stoveOff(game); return; }
  game.on[t.id] = false;
}

export function stepThings(game, dt) {
  const u = game.use, o = game.owner;
  if (u && u.id === 'tug') {
    const d = game.dog;
    if (!game.match) game.use = null;
    else if (Math.hypot(d.x - o.x, d.z - o.z) > 0.1) o.heading = easeAngle(o.heading, Math.atan2(d.x - o.x, d.z - o.z), 10, dt);
  } else if (u) {
    const T = TUNE.things, gone = u.id === 'couch' ? o.couch !== 'sit' : u.id === 'ball' && game.ownerDay ? false
      : Math.hypot(o.x - u.x, o.z - u.z) > T.cancel;
    if (gone || o.inBed || o.swimming || o.couch === 'lie') {
      game.use = null;
      game.events.push('cancel:' + u.id);
      if (o.cue && o.cue.kind === 'fiddle') o.cue.t = o.cue.dur;
    } else {
      const look = u.spot.look, lx = look[0], lz = look[1];
      if (u.id !== 'couch' && u.id !== 'ball' && Math.hypot(lx - o.x, lz - o.z) > 0.1) o.heading = easeAngle(o.heading, Math.atan2(lx - o.x, lz - o.z), 10, dt);
      u.t += dt;
      if (u.working) deskCall(game, u, dt);
      else if (u.t >= u.thing.seconds - 1e-9) finish(game, u);
    }
  }
  o.posed = (game.use && game.use.spot && game.use.spot.pose) || null;
  if (game.turnTo !== null && game.turnTo !== undefined) {
    if (Math.hypot(o.vx || 0, o.vz || 0) > 0.05 || !game.on.hose) game.turnTo = null;
    else {
      o.heading = easeAngle(o.heading, game.turnTo, TURN, dt);
      if (Math.abs(Math.atan2(Math.sin(o.heading - game.turnTo), Math.cos(o.heading - game.turnTo))) < 0.02) game.turnTo = null;
    }
  }
  if (game.on.vacuum || game.vac.back) vacuum(game, dt);
  if (game.on.hose) hose(game);
  ball(game, dt);
  stepCup(game, dt);
  stepFlood(game, dt);
  stepStove(game, dt);
}

function finish(game, u) {
  const t = u.thing, id = t.id, T = TUNE.things, ev = game.events;
  game.use = null;
  game.tried.add(id);
  tally(game);
  ev.push('used:' + id);
  if (t.kind === 'toggle') {
    if (id === 'sink') tapOn(game);
    else if (id === 'stove') stoveOn(game);
    else game.on[id] = id === 'hose' ? t.spots.indexOf(u.spot) + 1 : true;
    if (id === 'vacuum') { const v = game.vac; v.leg = 0; v.t = 0; v.back = false; }
    if (id === 'hose') {
      const o = game.owner, r = u.spot.look;
      game.turnTo = Math.atan2(o.x - r[0], o.z - r[1]);
      hose(game);
    }
    reactTo(game, t, u.spot);
    return;
  }
  if (id === 'treats') { game.pouch = game.parkChaosOn ? TUNE.peanut.pouchFull : TUNE.peanut.pouch; if (game.ownerDay && game.ownerDay.needs) game.ownerDay.needs.jar = true; }
  else if (id === 'water') fillBowl(game);
  else if (id === 'letterbox') say(game, MAIL[rand(game) < T.postcard ? 0 : 1]);
  else if (id === 'coffee') madeCup(game);
  else if (id === 'washer') say(game, SAY.washer);
  else if (id === 'dress') game.owner.outfit = ((game.owner.outfit || 0) + 1) % outfitsOf(game.who).length;
  else if (id === 'ball' && u.ball && balls(game).includes(u.ball)) throwBall(game, u.ball);
}

const CALLED = new Set(['roam', 'follow', 'sit', 'plant']);
function deskCall(game, u, dt) {
  const d = game.dog, W = TUNE.work;
  if (d.state === 'wanderIn' && d.thing.id === 'computer') { u.callT = W.settleEvery; return; }
  if ((u.callT = (u.callT ?? W.callEvery) - dt) > 0) return;
  if (d.want || !CALLED.has(d.state)) { u.callT = W.callEvery; return; }
  if (reactTo(game, u.thing, u.spot)) { d.thing.left = W.settleFor; u.callT = W.settleEvery; } else u.callT = W.callEvery;
}

function reactTo(game, t, s, ball = null) {
  if (!t.react) return false;
  const d = game.dog, o = game.owner, T = TUNE.things, spec = d.thing, was = spec.ball;
  const desk = t.id === 'computer' && !d.player && !(d.state === 'wanderIn' && spec.id === 'computer') ? TUNE.bond.desk * bondK(game, 'follow') : 1;
  if (desk < 1) {
    if (game.time < (d.deskNo ?? -Infinity)) return false;
    if (!(rand(game) < desk)) { d.deskNo = game.time + TUNE.bond.deskRest; return false; }
  }
  spec.id = t.id; spec.wind = 0; spec.lx = s.look[0]; spec.lz = s.look[1];
  spec.ball = t.id === 'ball' ? ball || game.ball : null;
  switch (t.id) {
    case 'couch': {
      const f = couchFront(o.seat), seat = couchSeat(o.seat);
      spec.x = f[0]; spec.z = f[1]; spec.lapX = seat[0] + LAP; spec.lapZ = seat[1]; spec.lx = seat[0]; spec.lz = seat[1]; break;
    }
    case 'doorbell': {
      const door = game.doors.find(q => q.manual && q.exitTo === 'frontyard'), inside = game.indoors || d.z > door.cz;
      spec.x = door.cx; spec.z = door.cz + (inside ? 0.65 : -0.65); spec.lx = door.cx; spec.lz = door.cz; break;
    }
    case 'fridge': case 'treats': {
      const k = Math.hypot(s.look[0] - o.x, s.look[1] - o.z) || 1;
      spec.x = o.x - (s.look[0] - o.x) / k * 0.6; spec.z = o.z - (s.look[1] - o.z) / k * 0.6;
      if (t.id === 'treats') { spec.lx = s.look[0]; spec.lz = s.look[1]; } else { spec.lx = o.x; spec.lz = o.z; }
      break;
    }
    case 'shower': case 'toilet': case 'computer': case 'washer': spec.x = s.rest[0]; spec.z = s.rest[1]; spec.lx = o.x; spec.lz = o.z; break;
    case 'vacuum': spec.wind = T.vacuumWind; break;
    case 'hose': spec.wind = T.hoseWind; break;
    default: spec.x = s.look[0]; spec.z = s.look[1];
  }
  if (react(d, game, t.react)) return true;
  spec.ball = was;
  return false;
}


function vacuum(game, dt) {
  const v = game.vac, T = TUNE.things;
  if (v.stuck) return;
  if (v.route) { routeOn(v, dt, T); return; }
  v.t += dt;
  if (!v.back && !v.jam && v.t >= T.vacuumRun) v.back = true;
  let to;
  if (v.back) to = v.leg === -2 ? v.home : v.out;
  else if (v.jam) to = v.jam;
  else to = v.leg < 0 ? v.out : LOOP[v.leg % LOOP.length];
  const dx = to[0] - v.x, dz = to[1] - v.z, d = Math.hypot(dx, dz), go = T.vacuumSpeed * (v.dash > 0 ? v.dashK : 1) * dt;
  if (d > 1e-6) v.heading = easeAngle(v.heading, Math.atan2(dx, dz), 6, dt);
  if (d > go) { v.x += dx / d * go; v.z += dz / d * go; return; }
  v.x = to[0]; v.z = to[1];
  if (v.back) {
    if (v.leg === -2) { dockNow(v); game.on.vacuum = false; return; }
    v.leg = -2;
    return;
  }
  if (v.jam) { v.stuck = true; return; }
  v.leg++;
}
function dockNow(v) { v.x = v.home[0]; v.z = v.home[1]; v.leg = -1; v.t = 0; v.back = false; v.heading = Math.PI; v.jam = null; v.stuck = false; v.route = null; v.routeI = 0; v.parked = false; }
function routeOn(v, dt, T) {
  if (v.parked) return;
  let go = T.vacuumSpeed * dt;
  while (go > 0 && v.routeI < v.route.length) {
    const to = v.route[v.routeI], dx = to[0] - v.x, dz = to[1] - v.z, d = Math.hypot(dx, dz);
    if (d > 1e-6) v.heading = easeAngle(v.heading, Math.atan2(dx, dz), 6, dt);
    if (d > go) { v.x += dx / d * go; v.z += dz / d * go; return; }
    v.x = to[0]; v.z = to[1]; v.routeI++; go -= d;
  }
  if (v.routeI >= v.route.length) v.parked = true;
}

function hose(game) {
  const t = game.hoseThing, s = t && t.spots[game.on.hose - 1], o = game.owner, w = game.spray, T = TUNE.things;
  if (!s || Math.hypot(o.x - s.look[0], o.z - s.look[1]) > T.hoseReach || o.swimming) { game.on.hose = false; return; }
  const hx = Math.sin(o.heading), hz = Math.cos(o.heading);
  w.x0 = s.look[0]; w.z0 = s.look[1];
  let far = T.spray;
  for (let k = 0.25; k <= T.spray + 1e-9; k += 0.25) if (!los(w.x0, w.z0, w.x0 + hx * k, w.z0 + hz * k, game.leadRects)) { far = k - 0.25; break; }
  w.x1 = w.x0 + hx * far; w.z1 = w.z0 + hz * far;
}

function throwBall(game, b) {
  const o = game.owner, T = TUNE.things, hx = Math.sin(o.heading), hz = Math.cos(o.heading), k = runUp(game);
  const far = clearRun(game, o.x, o.z, hx, hz, (T.throw + T.roll) * k), air = Math.min(far, T.throw * k);
  Object.assign(b, { state: 'flying', t: 0, sx: o.x, sz: o.z, x: o.x, z: o.z, y: BALL_UP, y0: BALL_UP, arc: T.arc, flight: T.flight,
    ax: o.x + hx * air, az: o.z + hz * air, ex: o.x + hx * far, ez: o.z + hz * far, px: null, pz: null, k });
  game.events.push('thrown');
  chase(game, b);
}
function runUp(game) {
  if (!game.ownerDay) return 1;
  const F = TUNE.ownerDay.fetch, T = TUNE.things, o = game.owner;
  return Math.min(1 + F.runK * Math.hypot(o.vx || 0, o.vz || 0) / TUNE.walk, F.max / (T.throw + T.roll));
}
function kickBall(game, b, vx, vz, speed) {
  const K = TUNE.things.kick, hx = vx / speed, hz = vz / speed;
  const far = clearRun(game, b.x, b.z, hx, hz, K.far * Math.min(1, speed / TUNE.walk));
  if (far < 0.1 - 1e-9) return false;
  const air = far * K.air;
  Object.assign(b, { state: 'flying', t: 0, sx: b.x, sz: b.z, y: 0, y0: 0, arc: K.arc, flight: K.flight,
    ax: b.x + hx * air, az: b.z + hz * air, ex: b.x + hx * far, ez: b.z + hz * far, px: null, pz: null });
  game.events.push('kicked');
  if (!game.tried.has('ball')) { game.tried.add('ball'); tally(game); }
  chase(game, b);
  return true;
}
export function throwPark(game, b, hx, hz, far) {
  const T = TUNE.things, ex = b.x + hx * far, ez = b.z + hz * far;
  Object.assign(b, { state: 'flying', t: 0, sx: b.x, sz: b.z, y: BALL_UP, y0: BALL_UP, arc: T.arc, flight: T.flight,
    ax: ex, az: ez, ex, ez, px: null, pz: null });
}
function chase(game, b) {
  const d = game.dog;
  d.zoom = Math.min(100, d.zoom + TUNE.things.fetchWind);
  if (ballSwitch(game, b)) return;
  if (reactTo(game, ballThing(game), { look: [b.ex, b.ez] }, b)) peel(game, b);
}
const ballThing = game => game.thingList.find(q => q.id === 'ball');


const SWITCH = new Set(['rush', 'lunge', 'hello', 'romp']);
const offLead = (game, d) => !!game.agendaOn && !!game.walk && !d.onLead && !d.loose && !d.player && !d.frenzy &&
  !!game.street && inRect(d.x, d.z, game.street.park);

export function ballSwitch(game, b) {
  const d = game.dog, c = game.ladder && game.ladder.chase;
  if (!offLead(game, d) || !SWITCH.has(d.state) || d.zoom >= TUNE.frenzy.at - 1e-9 || (d.state === 'romp' && (!c || c.peanut)) ||
    Math.hypot(b.ex - d.x, b.ez - d.z) > TUNE.parkwalk.ball.switchReach || !canFetch(game, d, b)) return false;
  if (d.state === 'romp') endChase(game, 'ball');
  pulledOff(d, game);
  d.rushAt = null; d.mark = null; d.strain = false;
  if (SWITCH.has(d.state)) go(d, next(d), game);
  if (!reactTo(game, ballThing(game), { look: [b.ex, b.ez] }, b)) return true;
  game.events.push('ball:switch');
  peel(game, b);
  return true;
}

function canFetch(game, d, b) {
  const here = region(game, d.x, d.z);
  if (d.carry === 'ball' && b === game.parkBall) return false;
  return !!here && here === region(game, b.ex, b.ez) && !!plan({ ...d, nav: createNav(), path: null, target: null }, game, b.ex, b.ez);
}

export function peelTarget(game, b) {
  const d = game.dog, park = game.street && game.street.park, reach = TUNE.parkwalk.ball.peel.reach;
  if (!park) return null;
  let best = null, bd = Infinity;
  const consider = q => {
    if (!inRect(q.x, q.z, park)) return;
    const r = toLine(q.x, q.z, d.x, d.z, b.ex, b.ez);
    if (r <= reach && r < bd) { best = q; bd = r; }
  };
  for (const p of game.cast || []) {
    if (p.family || p.apart || p.seated || p.downT > 0 || p.leaving || p.gone || p.leaveT > 0) continue;
    consider(p);
  }
  for (const q of game.parkDogs || []) if (!q.fence && !(q.leaveT > 0)) consider(q);
  return best;
}
function peel(game, b) {
  const d = game.dog;
  d.peel = null;
  if (!offLead(game, d) || d.state !== 'fetch') return;
  const q = peelTarget(game, b);
  if (!q) return;
  const O = TUNE.parkwalk.ball.peel.odds, k = Math.min(1, Math.max(0, d.zoom / TUNE.frenzy.at));
  if (game.walk.rand() < O[0] + (O[1] - O[0]) * k) d.peel = q;
}
function toLine(x, z, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
  const u = l2 > 1e-9 ? Math.min(1, Math.max(0, ((x - x0) * dx + (z - z0) * dz) / l2)) : 0;
  return Math.hypot(x - x0 - dx * u, z - z0 - dz * u);
}
export function clearRun(game, x0, z0, hx, hz, most) {
  const side = region(game, x0, z0, TUNE.peanut.parkEdge) || region(game, x0, z0);
  let far = 0;
  for (let k = 0.1; k <= most + 1e-9; k += 0.1) {
    const x = x0 + hx * k, z = z0 + hz * k;
    if (blocked(game, x, z) || !side || region(game, x, z, side === 'park' ? TUNE.peanut.parkEdge : 0) !== side) break;
    far = k;
  }
  return far;
}
const KERB = 0.25;
export function treatSpot(game, out) {
  const o = game.owner, hx = Math.sin(o.heading || 0), hz = Math.cos(o.heading || 0), p = game.pool;
  let x = o.x, z = o.z;
  if (p && x > p[0] && x < p[2] && z > p[1] && z < p[3]) poolside(game, p, x, z, out);
  else {
    const far = clearRun(game, x, z, hx, hz, TUNE.treat.toss);
    out[0] = x + hx * far; out[1] = z + hz * far;
  }
  const r = game.street && game.street.road;
  if (r && out[0] > r[0] && out[0] < r[2] && out[1] > r[1] && out[1] < r[3]) out[1] = out[1] - r[1] < r[3] - out[1] ? r[1] - KERB : r[3] + KERB;
  return out;
}
const SIDES = [0, 1, 2, 3], OFF = THROWN + 0.05;
function poolside(game, p, x, z, out) {
  const gap = i => (i === 0 ? x - p[0] : i === 1 ? z - p[1] : i === 2 ? p[2] - x : p[3] - z);
  SIDES.sort((a, b) => gap(a) - gap(b));
  for (let k = 0; k < 4; k++) {
    const i = SIDES[k], ax = i === 0 ? p[0] - OFF : i === 2 ? p[2] + OFF : x, az = i === 1 ? p[1] - OFF : i === 3 ? p[3] + OFF : z;
    if (!blocked(game, ax, az)) { out[0] = ax; out[1] = az; return; }
  }
  out[0] = p[0] - OFF; out[1] = z;
}
function blocked(game, x, z) {
  const rs = game.solidRects, r = THROWN;
  for (let i = 0; i < rs.length; i++) { const q = rs[i]; if (x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r) return true; }
  return false;
}
function back(game, b) {
  const OD = game.ownerDay;
  if (OD && OD.fetch && b.state === 'lying') {
    OD.fetch.last = Math.round(Math.hypot(b.px - b.sx, b.pz - b.sz));
    game.events.push('ball:back');
  }
  b.px = null; b.pz = null;
}
function ball(game, dt) {
  oneBall(game, game.ball, dt);
  if (game.parkBall) oneBall(game, game.parkBall, dt);
}
function oneBall(game, b, dt) {
  const T = TUNE.things, o = game.owner, d = game.dog;
  if (b.px != null && b.state !== 'mouth') back(game, b);
  if (b.state === 'flying') {
    b.t += dt;
    const u = Math.min(1, b.t / b.flight);
    b.x = b.sx + (b.ax - b.sx) * u; b.z = b.sz + (b.az - b.sz) * u;
    b.y = b.y0 * (1 - u) + b.arc * 4 * u * (1 - u);
    if (u >= 1) { b.state = 'rolling'; b.y = 0; }
  } else if (b.state === 'rolling') {
    const k = 1 - Math.exp(-ROLL_RATE * dt);
    b.x += (b.ex - b.x) * k; b.z += (b.ez - b.z) * k;
    if (Math.hypot(b.ex - b.x, b.ez - b.z) < DONE) { b.x = b.ex; b.z = b.ez; b.state = 'lying'; }
  } else if (b.state === 'mouth') {
    if (after(game, b) || (b === game.ball && d.state === 'ask' && d.want && d.want.carry && !d.want.dropped)) { b.x = d.x; b.z = d.z; }
    else { b.state = 'lying'; b.y = 0; b.x = d.x + Math.sin(d.heading) * NOSE; b.z = d.z + Math.cos(d.heading) * NOSE; b.px = null; }
  }
  else if (b.state === 'hand') { b.x = o.x; b.z = o.z; }
  if (b.state !== 'lying' || game.use || o.inBed || o.couch || o.swimming || (game.asPeanut && b === game.parkBall)) return;
  const gx = b.x - o.x, gz = b.z - o.z, apart = Math.hypot(gx, gz), speed = Math.hypot(o.vx || 0, o.vz || 0);
  if (apart <= T.kick.at && speed >= T.kick.min && (o.vx * gx + o.vz * gz) > 0 && kickBall(game, b, o.vx, o.vz, speed)) return;
  if (!after(game, b) && !inHand(game) && apart <= T.pickUp) b.state = 'hand';
}

export function stopThings(game, at = null) {
  if (game.use) { game.events.push('cancel:' + game.use.id); game.use = null; }
  if (game.on) game.on.hose = false;
  if (game.vac && game.on && game.on.vacuum) { dockNow(game.vac); game.on.vacuum = false; }
  const d = game.dog;
  if (d) d.peel = null;
  for (const b of [game.ball, game.parkBall]) {
    if (b && (b.state === 'flying' || b.state === 'rolling')) { b.x = b.ex; b.z = b.ez; b.y = 0; b.state = 'lying'; }
    if (b && b.state === 'mouth') { b.x = at ? at[0] : d.x; b.z = at ? at[1] : d.z; b.y = 0; b.state = 'lying'; }
    if (b) b.px = null;
  }
  const pb = game.parkBall, p = game.street && game.street.park, e = TUNE.peanut.parkEdge;
  if (pb && pb.state === 'hand' && p) {
    const [x, z] = at || [d.x, d.z];
    pb.x = Math.min(p[2] - e, Math.max(p[0] + e, x)); pb.z = Math.min(p[3] - e, Math.max(p[1] + e, z)); pb.y = 0; pb.state = 'lying';
  }
}


const BALL_AT = [0, 0];
export function nearestUntried(game) {
  const list = game.thingList || thingsOf(game.world), o = game.owner;
  let best = null, bd = Infinity;
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (game.tried.has(t.id)) continue;
    for (let k = 0; k < t.spots.length; k++) {
      const s = t.id === 'ball' ? BALL_AT : t.spots[k].at;
      if (s === BALL_AT) { BALL_AT[0] = game.ball.x; BALL_AT[1] = game.ball.z; }
      const g = Math.hypot(s[0] - o.x, s[1] - o.z);
      if (g < bd) { bd = g; best = t; }
    }
  }
  return best;
}
export function spotFor(game, t, out) {
  const o = game.owner;
  if (t.id === 'ball') { out[0] = game.ball.x; out[1] = game.ball.z; return out; }
  let bd = Infinity;
  for (const s of t.spots) { const g = Math.hypot(s.at[0] - o.x, s.at[1] - o.z); if (g < bd) { bd = g; out[0] = s.at[0]; out[1] = s.at[1]; } }
  return out;
}

function say(game, text) { game.msg.text = text; game.msg.left = TUNE.game.msgSeconds; }
const rand = game => (game.rand || Math.random)();
