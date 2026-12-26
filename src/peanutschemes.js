import { go } from './peanut/core.js?v=0da81a3';
import { indoorsAt } from './peanut/needs.js?v=0da81a3';
import { shadeAt } from './peanut/wants.js?v=0da81a3';
import { bedSide } from './peanut/player.js?v=0da81a3';
import { sees, crime, plateDown, mealOver } from './ownerbrain.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { thingsOf } from './things.js?v=0da81a3';
import { take, binned } from './peanutchaos.js?v=0da81a3';
import { leaveBigDay } from './bigday.js?v=0da81a3';
import { leaveSurprises } from './surprises.js?v=0da81a3';
import { leaveSecret } from './secrets.js?v=0da81a3';
import { inRect } from './geom.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { grubbyOn } from './grubby.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

export const TILES = new Set(['entry', 'living', 'dining', 'kitchen', 'passage', 'laundry', 'hall_back', 'ens']);

export function createSchemes(game) {
  const on = !!game.daily, pen = on ? { stage: 0, over: false, hop: null, chain: false } : null;
  if (pen) game.dog.up = 0;
  const couch = game.parkChaosOn ? { on: false, hop: null, from: [0, 0], pushT: 0 } : null;
  return { heat: 0, pen, food: on ? { plate: null, jump: null } : null, stash: on ? [] : null, couch };
}

function onTiles(game, x, z) {
  for (let i = 0; i < game.places.length; i++) if (inRect(x, z, game.places[i][1])) return TILES.has(game.places[i][0]);
  return false;
}

export function stepSchemes(game, P, dt) {
  const D = game.daily;
  if (P.schemes.couch) stepCouch(game, P, P.schemes.couch, dt);
  if (!D) return;
  if (D.twist === 'hot') stepHeat(game, P.schemes, dt);
  if (P.schemes.pen) stepPen(game, P, P.schemes.pen);
  if (P.schemes.food) stepFood(game, P, P.schemes.food);
}

function stepHeat(game, S, dt) {
  const d = game.dog, H = TUNE.daily.hot, h = clockHours(game.day);
  const sun = !indoorsAt(game, d.x, d.z) && h >= H.hours[0] && h < H.hours[1] && !shadeAt(game, d.x, d.z);
  S.heat = Math.min(H.heatMax, Math.max(0, S.heat + (sun ? H.heatSun : -H.heatCool) * dt));
  if (S.heat >= H.hotAt) d.panting = true;
  else if (S.heat <= 0) d.panting = false;
}

export function schemeContext(game, P) {
  const d = game.dog, pen = P.schemes && P.schemes.pen, couch = P.schemes && P.schemes.couch;
  if (couch && couch.on && d.state === 'perch') return 'pHopDown';
  if (pen) {
    if (d.state === 'perch') return pen.stage === 2 && !game.crate.door.open ? 'pHopOver' : null;
    if (d.state === 'steer' && !d.onLead && penShut(game)) {
      if (pen.stage === 1) return game.parkChaosOn ? 'pHopOut' : 'pHopCrate';
      if (hopOut(game, P, d)) return null;
      const b = TUNE.asPeanut.pen.bed;
      if (Math.hypot(d.x - b[0], d.z - b[1]) <= TUNE.asPeanut.pen.hopReach) return 'pHopBed';
    }
  }
  return jumpable(game, P) ? 'pJumpUp' : null;
}

function hopOut(game, P, d) {
  if (!game.parkChaosOn || P.schemes.pen.stage !== 0) return false;
  const q = game.crate.pose;
  return Math.hypot(d.x - (q.x + q.hw), d.z - q.z) <= TUNE.asPeanut.pen.outReach;
}
export function schemeBeside(game, P) {
  const d = game.dog, pen = P.schemes && P.schemes.pen;
  return pen && d.state === 'steer' && !d.onLead && penShut(game) && hopOut(game, P, d) ? 'pHopOut' : null;
}

export function flopContext(game, P) {
  const d = game.dog;
  if (!game.daily || game.daily.twist !== 'hot' || !d.panting || P.carry || d.carry) return null;
  return onTiles(game, d.x, d.z) || shadeAt(game, d.x, d.z) ? 'pFlop' : null;
}

export function schemeAct(game, P, key) {
  const d = game.dog, pen = P.schemes.pen;
  if (pen && (key === 'pHopBed' || key === 'pHopCrate' || key === 'pHopOut' || key === 'pHopOver')) {
    pen.chain = key === 'pHopOut' && !!game.parkChaosOn;
    hop(game, P, pen, key === 'pHopBed' ? 'bed' : key === 'pHopCrate' || key === 'pHopOut' ? 'crate' : 'over');
    return true;
  }
  if (key === 'pHopDown') { const c = P.schemes.couch; if (c && c.on && d.state === 'perch') couchHop(game, P, c, 'down'); return true; }
  if (key === 'pJumpUp') {
    const pl = jumpable(game, P);
    if (!pl) return true;
    d.wrecking = { secs: TUNE.asPeanut.food.jumpFor, x: pl.x, z: pl.z, target: P.chaos.food };
    P.schemes.food.jump = pl;
    go(d, 'wreck', game);
    return true;
  }
  if (key !== 'pFlop') return false;
  P.schemes.heat = 0;
  d.panting = false;
  d.zoom = Math.max(0, d.zoom - TUNE.daily.hot.flopCalm);
  go(d, 'pflop', game);
  P.ev.push('flop');
  return true;
}

export function leaveSchemes(game, P) {
  const d = game.dog, pen = P.schemes && P.schemes.pen;
  if (d.state === 'pflop') go(d, 'steer', game);
  leaveBigDay(game, P);
  if (P.carry) P.carry.lx = null;
  leaveSecret(game, P);
  leaveSurprises(game, P);
  const c = P.schemes && P.schemes.couch;
  if (c && (c.on || c.hop)) { offCouch(game, c); if (d.state === 'hop' || d.state === 'perch') go(d, 'steer', game); }
  if (!pen) return;
  if (d.state === 'hop' || d.state === 'perch') { down(game, pen); go(d, 'steer', game); }
  pen.stage = 0; pen.hop = null; pen.chain = false; d.hop = null; d.up = 0;
  leaveFood(game, P, P.schemes.food);
}


export const penShut = game => !game.crate.door.open && bedSide(game, game.dog.x, game.dog.z);

function onBed(d) {
  const b = TUNE.asPeanut.pen.bed;
  return Math.abs(d.x - b[0]) <= b[2] / 2 + 1e-9 && Math.abs(d.z - b[1]) <= b[3] / 2 + 1e-9;
}

function hop(game, P, pen, kind, quiet = false) {
  const d = game.dog, T = TUNE.asPeanut.pen, q = game.crate.pose;
  let x1, z1 = q.z, up1 = 0, then = 'steer';
  if (kind === 'bed') { x1 = T.bed[0]; z1 = T.bed[1]; up1 = T.bedUp; }
  else if (kind === 'crate') { x1 = q.x + q.hw - TUNE.body.r; up1 = T.crateUp; then = 'perch'; }
  else if (kind === 'over') x1 = q.x - q.hw - T.landPast;
  else x1 = q.x + q.hw + T.landPast;
  d.hop = { x0: d.x, z0: d.z, x1, z1, up0: d.up || 0, up1, t: 0, then };
  pen.hop = kind;
  go(d, 'hop', game);
  if (!quiet) P.ev.push('pen:hop');
}

function stepPen(game, P, pen) {
  const d = game.dog, T = TUNE.asPeanut.pen;
  if (pen.hop) {
    if (d.state === 'hop') return;
    const h = d.hop, kind = pen.hop;
    if (!h || h.t < T.hopFor - 1e-9) {
      down(game, pen);
      pen.stage = 0; pen.hop = null; pen.chain = false; d.hop = null; d.up = 0;
      return;
    }
    pen.hop = null; d.hop = null;
    if (kind === 'bed') { pen.stage = 1; d.up = T.bedUp; return; }
    if (kind === 'crate') {
      pen.stage = 2; d.up = T.crateUp;
      if (pen.chain) { pen.chain = false; hop(game, P, pen, 'over', true); }
      return;
    }
    pen.stage = 0; d.up = 0;
    if (kind === 'back') { P.ev.push('pen:back'); return; }
    pen.over = true;
    P.ev.push('pen:over');
    if (P.brain && sees(game, d.x, d.z)) crime(P.brain, game, 'big', 'pen');
    return;
  }
  if (pen.stage === 2) {
    if (d.state !== 'perch') { down(game, pen); pen.stage = 0; d.up = 0; return; }
    if (game.crate.door.open || d.stateT >= T.perchMax - 1e-9) hop(game, P, pen, 'back');
    return;
  }
  if (pen.stage === 1) {
    if (onBed(d)) d.up = T.bedUp;
    else { pen.stage = 0; d.up = 0; }
  }
}

function down(game, pen) {
  const d = game.dog, h = d.hop, q = game.crate.pose;
  if (h && (pen.hop === 'bed' || pen.hop === 'crate')) { d.x = h.x0; d.z = h.z0; }
  else { d.x = q.x + q.hw + TUNE.asPeanut.pen.landPast; d.z = q.z; }
  d.vx = 0; d.vz = 0; d.path = null; d.up = 0;
}


const rectGap = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));
export function couchUp(game, P) {
  const c = P.schemes && P.schemes.couch, w = P.chaos && P.chaos.couch, d = game.dog, C = P.chaos;
  if (!c || !w || c.on || c.hop || d.state !== 'steer' || game.owner.couch) return false;
  if (!w.done && (C.muddy > 0 || P.sandy > 0 || grubbyOn(game))) return false;
  if (rectGap(w.rect, d.x, d.z) > TUNE.asPeanut.grabReach + 1e-9) return false;
  c.from[0] = d.x; c.from[1] = d.z;
  couchHop(game, P, c, 'up');
  return true;
}
function couchHop(game, P, c, kind) {
  const d = game.dog, T = TUNE.asPeanut.couch, co = game.world.couch;
  let x1 = c.from[0], z1 = c.from[1], up1 = 0, then = 'steer';
  if (kind === 'up') {
    const lo = co.x - co.w / 2 + T.endIn, hi = co.x + co.w / 2 - T.endIn;
    x1 = Math.max(lo, Math.min(hi, d.x)); z1 = co.z - co.d / 2 + T.seatIn; up1 = T.up; then = 'perch';
  }
  d.hop = { x0: d.x, z0: d.z, x1, z1, up0: d.up || 0, up1, t: 0, then };
  c.hop = kind; c.pushT = 0;
  go(d, 'hop', game);
  P.ev.push('pen:hop');
}
function offCouch(game, c) {
  const d = game.dog;
  d.x = c.from[0]; d.z = c.from[1]; d.vx = 0; d.vz = 0; d.path = null; d.up = 0; d.hop = null;
  c.on = false; c.hop = null; c.pushT = 0;
}
function stepCouch(game, P, c, dt) {
  const d = game.dog, T = TUNE.asPeanut;
  if (c.hop) {
    if (d.state === 'hop') return;
    const h = d.hop, kind = c.hop;
    if (!h || h.t < T.pen.hopFor - 1e-9) { offCouch(game, c); return; }
    c.hop = null; d.hop = null;
    if (kind === 'down') { c.on = false; d.up = 0; return; }
    c.on = true; d.up = T.couch.up; d.heading = Math.PI;
    P.ev.push('hop:couch');
    return;
  }
  if (!c.on) return;
  if (d.state !== 'perch') { offCouch(game, c); return; }
  const s = game.steer;
  c.pushT = s && Math.hypot(s.x, s.z) > 0.5 ? c.pushT + dt : 0;
  if (c.pushT >= T.couch.pushFor - 1e-9 || game.owner.couch) couchHop(game, P, c, 'down');
}


function jumpable(game, P) {
  const d = game.dog, f = P.schemes && P.schemes.food, pl = f && P.brain && P.brain.plate;
  if (!pl || pl.state !== 'bench' || d.state !== 'steer' || d.onLead || P.carry || d.carry || !P.chaos.food) return null;
  if (Math.hypot(d.x - pl.x, d.z - pl.z) > TUNE.asPeanut.food.reach + 1e-9 || sees(game, d.x, d.z)) return null;
  return pl;
}

function stepFood(game, P, f) {
  const d = game.dog;
  if (!f.jump || d.state === 'wreck') return;
  const pl = f.jump, it = P.chaos.food;
  f.jump = null;
  if (!game.events.includes('wrecked') || pl.state !== 'bench' || P.carry || d.carry || it.state !== 'home') return;
  take(game, P, it);
  it.counted = true;
  pl.state = 'taken';
  P.ev.push('grabbed', 'bench:jump');
}

function leaveFood(game, P, f) {
  if (!f) return;
  const d = game.dog;
  if (f.jump && d.state === 'wreck') { d.wrecking = null; go(d, 'steer', game); }
  f.jump = null;
  if (P.carry && P.carry.what === 'food') { binned(game, P.carry); P.carry = null; }
  const pl = f.plate;
  if (pl && pl.state === 'bench') pl.state = 'eaten';
  if (pl && P.brain && P.brain.plate === pl) P.brain.plate = null;
  f.plate = null;
  const it = P.chaos.food;
  if (it && it.state === 'home') it.state = 'hidden';
}


export function stashAt(world) {
  const c = world.couch, S = TUNE.asPeanut.stash;
  return [c.x + c.w / 2 + S.at[0], c.z + c.d / 2 + S.at[1]];
}

const NEVER = new Set(['tp', 'food', 'sandwich', 'tug', 'box', 'lead']);
export const stashable = (P, it) => !!it && it !== P.chaos.toy && !NEVER.has(it.what);
export function stashDrop(game, P, it) {
  const d = game.dog, S = P.schemes && P.schemes.stash, T = TUNE.asPeanut.stash;
  if (!S || !stashable(P, it) || !inRect(d.x, d.z, game.world.rooms.living)) return false;
  const at = stashAt(game.world);
  if (Math.hypot(d.x - at[0], d.z - at[1]) > T.reach + 1e-9) return false;
  stashIt(game, P, it);
  if (P.brain && !it.hers && sees(game, d.x, d.z)) crime(P.brain, game, 'small', { stash: it });
  return true;
}
function stashIt(game, P, it) {
  const S = P.schemes.stash, T = TUNE.asPeanut.stash, at = stashAt(game.world), C = P.chaos;
  let k = 0;
  while (S.some(q => Math.abs(q.x - (at[0] - k * T.apart)) < 1e-6)) k++;
  it.state = 'stashed'; it.x = at[0] - k * T.apart; it.z = at[1];
  if (!it.counted) { it.counted = true; C.stolen++; }
  C.stolen++; C.stashed++;
  if (P.carry === it) P.carry = null;
  S.push(it);
  P.ev.push('stash');
}


export function schemeHooks(game, params) {
  const P = game.asPeanut, S = P && P.schemes;
  if (!S || !S.pen) return;
  const perch = params.get('perch'), plate = params.get('plate'), stash = params.get('stash');
  if (perch === 'bed' || perch === 'crate') perchHook(game, S.pen, perch);
  if ((plate === 'toast' || plate === 'sandwich') && P.brain) plateHook(game, P, plate);
  for (const what of (stash || '').split(',').filter(Boolean)) {
    const it = P.chaos.items.find(q => q.what === what && q.state !== 'stashed' && q !== P.chaos.toy && !NEVER.has(q.what));
    if (it) stashIt(game, P, it);
  }
}
function perchHook(game, pen, where) {
  const d = game.dog, T = TUNE.asPeanut.pen, q = game.crate.pose;
  Object.assign(d, { vx: 0, vz: 0, path: null, hop: null, onLead: false });
  pen.hop = null;
  if (where === 'bed') { d.x = T.bed[0]; d.z = T.bed[1]; d.up = T.bedUp; pen.stage = 1; go(d, 'steer', game); return; }
  d.x = q.x + q.hw - TUNE.body.r; d.z = q.z; d.up = T.crateUp; pen.stage = 2;
  go(d, 'perch', game);
}
function plateHook(game, P, meal) {
  const b = P.brain, o = game.owner, F = TUNE.asPeanut.food, at = thingsOf(game.world).find(t => t.id === 'coffee').at;
  const pl = plateDown(game, b, meal, 'phone');
  if (!pl) return;
  const away = { where: 'phone', at, leg: 'there', t: 0 };
  if (meal === 'toast') { b.phase = 'coffee'; b.left = TUNE.asPeanut.coffee / 2; b.coffee = true; b.away = away; b.awayDone = false; }
  else {
    b.phase = 'home';
    b.task = { id: 'lunch', i: 0, steps: [{ kind: 'away', ...away }, { kind: 'do', fn: (g, q) => { mealOver(g, q); return true; } }] };
  }
  Object.assign(o, { x: F.phone[0], z: F.phone[1], vx: 0, vz: 0, inBed: false });
  o.heading = Math.atan2(o.x - pl.x, o.z - pl.z);
  b.path = null;
  cue(o, 'phone', F.away);
  const it = P.chaos.food;
  if (it) { it.plate = pl; it.state = 'home'; it.x = it.home[0] = pl.x; it.z = it.home[1] = pl.z; it.counted = false; }
}
