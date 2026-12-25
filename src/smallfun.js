import { TUNE } from './tune.js?v=49f6089';
import { react } from './peanut.js?v=49f6089';
import { openCell, plan, createNav } from './route.js?v=49f6089';
import { dateRand } from './parkwalk.js?v=49f6089';
import { LOOK, WHINE, CAVE } from './smallfunwords.js?v=49f6089';
import { sees, busy } from './ownerbrain.js?v=49f6089';
import { flick } from './peanut/treats.js?v=49f6089';
import { go } from './peanut/core.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { handsFull } from './feeding.js?v=49f6089';
import { bagsHeld } from './poo.js?v=49f6089';

const EPS = 1e-9;
export const FUN_RANK = 9;

const funOf = game => game.fun || (game.fun = { callT: 0, looks: 0, whines: 0, whineT: 0, lookT: 0, tossT: 0, tosses: 0, eyesT: 0, eyesCool: 0 });
const gap = game => Math.hypot(game.dog.x - game.owner.x, game.dog.z - game.owner.z);
const free = game => !!game.parkChaosOn && !game.asPeanut && !game.dog.player && !!game.day && !game.day.ended && !game.fading &&
  !game.owner.inBed;

export function canCall(game) {
  const F = funOf(game), d = game.dog;
  return free(game) && !(F.callT > EPS) && !d.onLead && gap(game) > TUNE.smallFun.call.far;
}

const TOSS_FROM = new Set(['roam', 'follow', 'sit', 'plant', 'ask', 'content', 'watch', 'comeSit', 'wanderIn', 'lean']);
export function canToss(game) {
  const F = funOf(game), d = game.dog, o = game.owner;
  return free(game) && game.pouch > 0 && !(F.tossT > EPS) && TOSS_FROM.has(d.state) && !d.frenzy && !d.loose &&
    (d.zoom || 0) < TUNE.frenzy.at - EPS && bagsHeld(game) === 0 && !(game.handsOnOn && handsFull(game) && o.hands !== 'coffee') &&
    !o.couch && !o.swimming && gap(game) >= TUNE.smallFun.toss.near - EPS;
}

export function funOffers(game) {
  if (!game.parkChaosOn) return;
  const me = [0, 0], her = [0, 0];
  game.offers.push({ key: 'callHer', beside: true, reach: Infinity, sight: false, rank: FUN_RANK, when: canCall,
    at: g => { me[0] = g.owner.x; me[1] = g.owner.z; return me; } });
  game.offers.push({ key: 'tossHer', beside: true, reach: TUNE.smallFun.toss.far, sight: true, rank: FUN_RANK, when: canToss,
    at: g => { her[0] = g.dog.x; her[1] = g.dog.z; return her; } });
}

export function tossHer(game) {
  if (!canToss(game)) return false;
  const F = funOf(game), d = game.dog, o = game.owner, S = TUNE.smallFun.toss, g = gap(game) || 1;
  const knack = (dateRand(game.date, 'tossKnack')() * 2 - 1) * S.knack, r = dateRand(game.date, 'toss' + F.tosses++)();
  const pc = Math.max(0, S.odds[0] + knack - S.riledK * Math.min(1, (d.zoom || 0) / 100));
  const how = r < pc ? 'catch' : r < pc + S.odds[1] ? 'bonk' : 'fumble';
  game.pouch -= 1; F.tossT = S.cool;
  const t = flick(game, d.x + (o.x - d.x) / g * S.nose, d.z + (o.z - d.z) / g * S.nose, o.x, o.z);
  d.leap = { t, n: t.n, how };
  d.urge = null;
  go(d, 'leap', game);
  cue(o, 'toss');
  o.heading = Math.atan2(d.x - o.x, d.z - o.z);
  game.events.push('toss:throw');
  return how;
}

const riled = d => d.frenzy || (d.zoom || 0) >= TUNE.smallFun.call.riled - EPS || !!d.want;

function shutAway(game) {
  const d = game.dog, o = game.owner;
  return !d.loose && !plan({ ...d, nav: createNav(), path: null }, game, o.x, o.z);
}
function lookUp(game, F, lines, n) {
  const d = game.dog, o = game.owner, C = TUNE.smallFun.call, pick = Math.floor(dateRand(game.date, 'recall')() * lines.length);
  d.perkT = C.look; d.perkAt = [o.x, o.z]; F.lookT = C.look;
  game.msg.text = lines[(pick + n) % lines.length]; game.msg.left = TUNE.game.msgSeconds; game.msg.key = null;
}

export function callHer(game) {
  if (!canCall(game)) return false;
  const F = funOf(game), d = game.dog, o = game.owner, C = TUNE.smallFun.call, ev = game.events;
  F.callT = C.cool;
  ev.push('recall:call');
  if (!d.frenzy && shutAway(game)) {
    lookUp(game, F, WHINE, F.whines++);
    F.whineT = C.again;
    ev.push('recall:whine');
    return true;
  }
  if (!riled(d)) {
    const g = gap(game) || 1, x = o.x + (d.x - o.x) / g * C.gap, z = o.z + (d.z - o.z) / g * C.gap, ok = openCell(game.grid, x, z);
    const th = d.thing;
    th.id = 'call'; th.x = ok ? x : o.x; th.z = ok ? z : o.z; th.lx = o.x; th.lz = o.z; th.wind = 0; th.ball = null;
    if (react(d, game, 'comeSit')) { ev.push('recall:come'); return true; }
  }
  lookUp(game, F, LOOK, F.looks++);
  ev.push('recall:look');
  return true;
}

export function stepFun(game, dt) {
  const F = game.fun;
  if (!F || !game.parkChaosOn) return;
  if (F.callT > 0) F.callT = Math.max(0, F.callT - dt);
  if (F.tossT > 0) F.tossT = Math.max(0, F.tossT - dt);
  if (F.whineT > 0 && (F.whineT -= dt) <= EPS) { F.whineT = 0; if (!game.asPeanut && gap(game) > 1) game.events.push('recall:whine'); }
  if (F.lookT > 0) {
    const d = game.dog;
    F.lookT = Math.max(0, F.lookT - dt);
    if (!game.asPeanut && d.perkT > 0) d.perkT = Math.min(d.perkT, F.lookT);
  }
}

export function puppyEyes(game, dt, held, input) {
  const P = game.asPeanut, d = game.dog, o = game.owner, E = TUNE.smallFun.eyes;
  if (!game.parkChaosOn || !P || !d) return;
  const F = funOf(game);
  if (F.eyesCool > 0) F.eyesCool = Math.max(0, F.eyesCool - dt);
  const on = !!held && !(F.eyesCool > EPS) && d.player && d.state === 'steer' && !d.collar && !d.frenzy && !!game.day && !game.day.ended &&
    !P.ended && Math.hypot(d.vx || 0, d.vz || 0) < E.still && gap(game) <= E.near + EPS && sees(game, d.x, d.z, false) && !busy(P.brain, game);
  if (!on) { d.puppy = false; F.eyesT = 0; return; }
  if (!d.puppy) { d.puppy = true; P.ev.push('eyes:on'); }
  d.heading = Math.atan2(o.x - d.x, o.z - d.z);
  if ((F.eyesT += dt) < E.hold - EPS) return;
  F.eyesT = 0; F.eyesCool = E.cool; d.puppy = false;
  o.heading = Math.atan2(d.x - o.x, d.z - o.z);
  const strict = dateRand(game.date, 'puppyEyes')() < E.strict;
  if (!strict && game.pouch > 0) { input.actions.push('treat'); P.ev.push('eyes:treat'); }
  else { cue(o, 'crouch', 1.2); cue(d, 'lean'); P.ev.push('eyes:pat'); }
  game.msg.text = CAVE[!strict && game.pouch > 0 ? 'treat' : 'pat']; game.msg.left = TUNE.game.msgSeconds; game.msg.key = null;
}
