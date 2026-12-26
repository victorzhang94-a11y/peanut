import { createNav, tickNav, herRects } from './route.js?v=0da81a3';
import { tapPull, gripK, squatHolds } from './lead.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { bondK } from './bond.js?v=0da81a3';
import { STATES, defineStates, go, next, tune, bringClose, closeTick } from './peanut/core.js?v=0da81a3';
import { states as everyday, SLEEP, pickTarget, leadWentOn, urges, putLeadOn } from './peanut/everyday.js?v=0da81a3';
import { states as escape, getsOut } from './peanut/escape.js?v=0da81a3';
import { states as morning, letIn, comingIn, upFirst } from './peanut/morning.js?v=0da81a3';
import { states as backdoor, backAbout } from './peanut/backdoor.js?v=0da81a3';
import { states as pat, canPat, actPat } from './peanut/pat.js?v=0da81a3';
import { states as social, meet, pulledOff, calmNear, closeness, surgeCaught } from './peanut/social.js?v=0da81a3';
import { states as traffic, carsAbout } from './peanut/traffic.js?v=0da81a3';
import { states as frenzy, frenzied, frenzyWind, frenzyPull } from './peanut/frenzy.js?v=0da81a3';
import { states as needs, walkEnergy, needsAbout } from './peanut/needs.js?v=0da81a3';
import { states as home, actFeed, actOkay, feedDue, okayDue, atMeal, createMeal, pickBreakfast, poolWatch } from './peanut/home.js?v=0da81a3';
import { states as things, react } from './peanut/things.js?v=0da81a3';
import { states as fun } from './peanut/fun.js?v=0da81a3';
import { states as family, joinHug } from './peanut/family.js?v=0da81a3';
import { actTreat, treatsAbout } from './peanut/treats.js?v=0da81a3';
import { states as player, beforePlayer, reelK } from './peanut/player.js?v=0da81a3';
import { states as wants, wantsAbout } from './peanut/wants.js?v=0da81a3';
import { states as walk, leanAbout, sniffAbout, agendaAbout, heelAbout, cutSniff } from './peanut/walk.js?v=0da81a3';
import { states as outing, outingAbout } from './peanut/outing.js?v=0da81a3';
import { meetRetiree } from './people.js?v=0da81a3'; import { states as keep } from './peanut/keep.js?v=0da81a3'; import { states as trick } from './peanut/tricks.js?v=0da81a3'; import { states as homelife } from './peanut/homelife.js?v=0da81a3';

defineStates(everyday);
defineStates(escape);
defineStates(morning);
defineStates(backdoor);
defineStates(pat);
defineStates(social);
defineStates(traffic);
defineStates(frenzy);
defineStates(needs);
defineStates(home);
defineStates(things);
defineStates(family);
defineStates(player);
defineStates(wants);
defineStates(walk);
defineStates(outing); defineStates(keep); defineStates(trick); defineStates(homelife);
defineStates(fun);
export { joinHug, actTreat, comingIn, react, pickTarget, putLeadOn, canPat, actPat, actFeed, actOkay, feedDue, okayDue, atMeal, createMeal, pickBreakfast };

const DRIFT = 2.2;
const keyedUp = (dog, ctx) => dog.state === 'tug' && !!ctx.match && !!ctx.match.overdo;

export function createPeanut(start) {
  const [x, z] = Array.isArray(start) ? start : [start.x, start.z];
  return {
    x, z, vx: 0, vz: 0, heading: 0,
    state: 'sleep', stateT: 0, zoom: 5, onLead: false, loose: false, path: null, urge: null, urgeT: TUNE.urgeMax,
    target: null, pickT: 0, sleepFor: SLEEP[1], ahead: null, urgeLeft: 0, urgeDir: [0, 0], gateShut: null, leadWas: null,
    sniffing: false, out: null, sniffR: null, spell: null, resist: 0, wiggling: false, saidHi: false, sat: -1, slideShut: null, letIn: null,
    via: null, viaAt: null, back: null, backAt: false, backT: 0, backCue: 0,
    boltDoor: null, gaveUp: null, restT: 0,
    settle: 0, mark: null, drawn: [0, 0], wind: 0, strain: false, jumpT: 0, helloFor: TUNE.social.hello, car: null, away: [0, 0],
    holds: null, trickDo: null, frenzy: false, biteT: 0, blockT: 0, dartT: 0, dartV: [0, 0], side: 1, bites: 0, leadGrabbed: false, tellT: -1, whiffed: false,
    needs: TUNE.needs.start, poo: TUNE.poo.pooStart, going: null, needy: false, told: false, lushAt: -1, grassFor: 0, lure: [0, 0], walkT: -1, energy: 1,
    atBowl: false, mealT: 0, awayT: 0, hidden: false, hideAt: null, treat: null, treatT: 0, joinAt: null,
    sniffAt: null, sniffFor: 0, tugT: 0, carry: null, carryId: null, pullTo: null, pullWay: null, strainAlone: false, standT: 0, strainGone: false, backT: 0, aheadHeld: false, aheadWas: null, lookT: null, sulk: 0, headLow: false, sulkSit: false,
    heel: false, heelRun: 0, apartT: 0, greet: null, sniffMiss: false, chipAfter: false,
    balkT: 0, carried: false, arrive: null, closeT: 0, surgeAt: null, fenceLock: null, wrestle: null, puffT: 0,
    thing: { id: null, x: 0, z: 0, lx: 0, lz: 0, lapX: 0, lapZ: 0, wind: 0, left: 0, at: false, carry: false },
    nav: createNav(),
  };
}

export function stepPeanut(dog, ctx, dt) {
  const ev = [];
  if (!(dt > 0)) return ev;
  dog.stateT += dt;
  tickNav(dog, dt);
  if (dog.state === 'carried' && !dog.player) { STATES.carried.step(dog, ctx, dt, ev); return ev; }
  upFirst(dog, ctx, ev);
  letIn(dog, ctx, ev);
  backAbout(dog, ctx);
  leadWentOn(dog, ctx);
  walkEnergy(dog, ctx, dt);
  urges(dog, ctx, dt, ev);
  frenzied(dog, ctx, dt, ev);
  meet(dog, ctx, dt, ev);
  meetRetiree(dog, ctx, ev);
  carsAbout(dog, ctx);
  needsAbout(dog, ctx, dt, ev);
  poolWatch(dog, ctx);
  treatsAbout(dog, ctx, dt);
  wantsAbout(dog, ctx, dt, ev);
  leanAbout(dog, ctx);
  sniffAbout(dog, ctx, ev);
  agendaAbout(dog, ctx, dt, ev);
  heelAbout(dog, ctx, dt, ev);
  outingAbout(dog, ctx, dt, ev);
  if (dog.player) beforePlayer(dog, ctx, dt);
  STATES[dog.state].step(dog, ctx, dt, ev);
  getsOut(dog, ctx, ev);
  closeTick(dog, dt);
  const wind = dog.frenzy ? frenzyWind(dog, ctx) : (dog.state === 'loose' ? tune(ctx).loose.wind : dog.urge || dog.wind > 0 || keyedUp(dog, ctx) ? 0 : -DRIFT) + dog.wind;
  dog.zoom = Math.min(dog.state === 'slats' ? tune(ctx).fenceLock.cap : 100, Math.max(0, dog.zoom + (dog.peaceT > 0 ? Math.min(wind, -DRIFT) : wind) * dt));
  if (dog.peaceT > 0) { dog.peaceT -= dt; dog.peaceCap = dog.zoom = Math.min(dog.zoom, dog.peaceCap); }
  return ev;
}


export function sitChance(dog, ctx) {
  const p = (0.9 - dog.zoom / 100 * 0.55 - closeness(dog, ctx) * 0.6 + ((ctx.pouch || 0) > 0 ? 0.2 : 0)) * bondK(ctx, 'sit');
  const k = Math.min(0.97, Math.max(0.05, p));
  return dog.player && dog.frenzy ? Math.min(k, tune(ctx).asPeanut.frenzySit) : k;
}

export function actSit(dog, ctx, rand = ctx.rand || Math.random) {
  if (dog.state === 'sleep' || dog.state === 'munch' || dog.state === 'hide' || dog.state === 'squat' || dog.grumpyT > 0) return false;
  if (dog.state === 'romp' || dog.state === 'slats') return false;
  if (dog.sulkSit) { dog.sulkSit = false; return false; }
  if (!(rand() < sitChance(dog, ctx))) return false;
  dog.urge = null;
  pulledOff(dog, ctx);
  calmNear(dog, ctx);
  go(dog, 'sit', ctx);
  return true;
}

export function actPull(dog, owner, ctx, ev = null) {
  if (dog.frenzy && (dog.onLead || !dog.player)) return frenzyPull(dog, owner, ctx, ev);
  if (!dog.onLead || squatHolds(ctx)) return false;
  const k = (dog.player ? reelK(dog) : 1) * gripK(ctx);
  tapPull(owner, dog, ctx.tug || (ctx.tug = { tug: 0 }), herRects(ctx, dog), k);
  if (dog.state === 'sniff') cutSniff(dog, ctx);
  else if (k > 0 && (surgeCaught(dog, ctx, ev) || pulledOff(dog, ctx))) go(dog, next(dog), ctx);
  bringClose(dog, ctx, ev);
  return true;
}
