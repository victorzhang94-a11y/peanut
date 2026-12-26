import { note, youThink, eventPick, openNear, sendable } from './ownerday.js?v=0da81a3';
import { errand, onErrand, atErrand } from './jobs.js?v=0da81a3';
import { stepSpot } from './visitor.js?v=0da81a3';
import { sayText } from './texts.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { atHome } from './peanut/player.js?v=0da81a3';
import { go, next } from './peanut/core.js?v=0da81a3';
import { locked } from './checkpoint.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { NEXT } from './ownerwords.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const EPS = 1e-6;
const TAG = 'nextParcel';
const NOSE = 0.35;
const LYING = new Set(['step', 'floor']);
const MINE = new Set(['nose', 'shred']);
const HOOK = { you: [-0.95, -0.3], her: [0.35, -1.15] };

const AT = new WeakMap();
const side = P => { let s = AT.get(P); if (!s) AT.set(P, s = { tryT: 0, noseT: 0, shredT: 0, was: 'floor', step: null }); return s; };
const parcelOf = game => (game.ownerDay && game.ownerDay.nextParcel) || null;
const live = game => !game.asPeanut && !!game.day && !game.day.ended;
const T = () => TUNE.ownerDay.nextParcel;

export function createNextParcel(game) {
  if (!game.ownerDayOn || !game.daily || eventPick(game.date) !== 'parcel') return null;
  return { state: 'due', x: 0, z: 0, leftT: 0, after: false };
}

const TOPS = new WeakMap();
export function islandTop(world) {
  let t = TOPS.get(world);
  if (t === undefined) {
    const i = world.things.find(q => q.id === 'island');
    TOPS.set(world, t = i ? { x: i.x, z: i.z, h: i.h } : null);
  }
  return t;
}

function stepAt(game, P) {
  const s = side(P);
  if (!s.step) s.step = openNear(game, stepSpot(game, T().side));
  return s.step;
}

export const parcelHeld = game => { const P = parcelOf(game); return !!P && P.state === 'held' && !game.asPeanut; };
export const atHigh = game => { const P = parcelOf(game); return !!P && P.state === 'high' && !game.asPeanut; };

export function stepNextParcel(game, dt) {
  const P = parcelOf(game);
  if (!P || game.asPeanut || !game.day) return;
  const X = T(), s = side(P), o = game.owner;
  if (game.day.ended) {
    if (P.state === 'held') setDown(game, P, P.x, P.z);
    if (P.state === 'nosed') off(game, P, s);
    P.after = false;
    return;
  }
  const hour = clockHours(game.day);
  if (P.state === 'due') {
    if (hour < X.at - EPS) return;
    if (hour >= X.collect - EPS) { P.state = 'collected'; return; }
    left(game, P);
  }
  if (P.state === 'collected') return;
  if (hour >= X.collect - EPS) { collect(game, P, s); return; }
  if (P.state === 'held') { P.x = o.x; P.z = o.z; P.after = false; return; }
  if (P.state === 'nosed') { nosing(game, P, s, dt); return; }
  if (!LYING.has(P.state)) { P.after = false; return; }
  const d = game.dog, going = onErrand(d, TAG);
  if (going && atErrand(d, TAG)) {
    s.was = P.state; s.noseT = 0; s.shredT = 0;
    P.state = 'nosed'; P.after = true;
    cue(d, 'nose', X.nose);
    return;
  }
  const sees = !going && wants(game, P);
  P.after = going || sees;
  if (going || !sees || locked(game)) return;
  P.leftT += dt;
  s.tryT -= dt;
  if (P.leftT < X.leftFor - EPS || s.tryT > 0) return;
  s.tryT = TUNE.ownerDay.stash.retry;
  errand(game, 'wanderIn', standBy(game, P), [P.x, P.z], X.nose + X.shredFor, TAG);
}

function wants(game, P) {
  const d = game.dog;
  return sendable(game) && atHome(game, P.x, P.z) && Math.hypot(d.x - P.x, d.z - P.z) <= T().see + EPS && los(d.x, d.z, P.x, P.z, game.sightRects || []);
}

function standBy(game, P) {
  const d = game.dog, dx = d.x - P.x, dz = d.z - P.z, m = Math.hypot(dx, dz);
  return m < 1e-6 ? openNear(game, [P.x, P.z]) : openNear(game, [P.x + dx / m * NOSE, P.z + dz / m * NOSE]);
}

function nosing(game, P, s, dt) {
  const d = game.dog, X = T();
  if (!onErrand(d, TAG)) { off(game, P, s); return; }
  P.after = true;
  d.thing.left = Math.max(d.thing.left, X.nose);
  if (s.noseT < X.nose - EPS) {
    if ((s.noseT += dt) >= X.nose - EPS) cue(d, 'shred', X.shredFor);
    return;
  }
  if ((s.shredT += dt) < X.shredFor - EPS) return;
  P.state = 'shredded'; P.after = false; P.leftT = 0;
  herself(game);
  game.events.push('nextParcel:shred');
  note(game, 'parcelShred');
  youThink(game, NEXT.shred, 'next:shred');
}

function off(game, P, s) {
  P.state = s.was;
  P.after = false; P.leftT = 0;
  s.noseT = 0; s.shredT = 0;
  herself(game);
}

function herself(game) {
  const d = game.dog;
  if (onErrand(d, TAG)) go(d, next(d), game);
  if (d.cue && MINE.has(d.cue.kind)) d.cue.kind = '';
}

function setDown(game, P, x, z) {
  [P.x, P.z] = openNear(game, [x, z]);
  P.state = 'floor'; P.after = false; P.leftT = 0;
}

function left(game, P) {
  const [x, z] = stepAt(game, P);
  P.state = 'step'; P.x = x; P.z = z; P.leftT = 0; P.after = false;
  game.events.push('nextParcel:left');
  sayText(game, NEXT.from + NEXT.left);
}

function collect(game, P, s) {
  const shredded = P.state === 'shredded';
  if (P.state === 'nosed') off(game, P, s);
  else herself(game);
  P.state = 'collected'; P.after = false;
  game.events.push('nextParcel:collected');
  sayText(game, NEXT.from + (shredded ? NEXT.shredded : NEXT.kept));
  if (!shredded) note(game, 'parcelKept');
}


export function takeParcel(game) {
  const P = parcelOf(game), o = game.owner;
  if (!P || !live(game) || !(LYING.has(P.state) || P.state === 'nosed')) return false;
  if (Math.hypot(o.x - P.x, o.z - P.z) > T().reach + EPS) return false;
  const s = side(P);
  if (P.state === 'nosed') off(game, P, s);
  else herself(game);
  P.state = 'held'; P.x = o.x; P.z = o.z; P.leftT = 0; P.after = false;
  s.tryT = 0;
  cue(o, 'crouch');
  return true;
}

export function shelfParcel(game) {
  const P = parcelOf(game), o = game.owner, top = islandTop(game.world);
  if (!P || !top || !live(game) || P.state !== 'held') return false;
  if (Math.hypot(o.x - top.x, o.z - top.z) > T().reach + EPS) return false;
  P.state = 'high'; P.x = top.x; P.z = top.z; P.after = false; P.leftT = 0;
  return true;
}

export function dropParcel(game) {
  const P = parcelOf(game), o = game.owner;
  if (!P || !live(game) || P.state !== 'held') return false;
  setDown(game, P, o.x, o.z);
  cue(o, 'crouch');
  return true;
}

const BOX = { x: 0, y: 0, z: 0, state: '', after: false };
export function nextBox(game) {
  const P = parcelOf(game);
  if (!P || game.asPeanut || P.state === 'due' || P.state === 'collected') return null;
  const held = P.state === 'held', top = P.state === 'high' ? islandTop(game.world) : null;
  BOX.x = held ? game.owner.x : P.x; BOX.z = held ? game.owner.z : P.z; BOX.y = top ? top.h : 0;
  BOX.state = P.state; BOX.after = P.after;
  return BOX;
}

export function leaveNextParcel(game) {
  const P = parcelOf(game);
  if (!P) return;
  const s = side(P);
  if (P.state === 'held') setDown(game, P, P.x, P.z);
  else if (P.state === 'nosed') off(game, P, s);
  else herself(game);
  P.after = false; P.leftT = 0; s.tryT = 0;
}


export function parcelHook(game, arg) {
  const OD = game.ownerDay;
  if (!OD || !game.day) return;
  const P = OD.nextParcel || (OD.nextParcel = { state: 'due', x: 0, z: 0, leftT: 0, after: false });
  const o = game.owner, d = game.dog, [x, z] = stepAt(game, P);
  herself(game);
  Object.assign(P, { state: 'step', x, z, leftT: 0, after: false });
  const you = openNear(game, [x + HOOK.you[0], z + HOOK.you[1]]), her = openNear(game, [x + HOOK.her[0], z + HOOK.her[1]]);
  Object.assign(o, { x: you[0], z: you[1], vx: 0, vz: 0, heading: Math.atan2(x - you[0], z - you[1]), inBed: false, couch: false, ground: false });
  Object.assign(d, { x: her[0], z: her[1], vx: 0, vz: 0, heading: 0, path: null, target: null, onLead: false, loose: false, want: null, holds: null });
  if (game.leadAt === 'dog') game.leadAt = 'hand';
  if (arg === 'shred') { P.state = 'shredded'; if (!OD.log.some(l => l.kind === 'parcelShred')) note(game, 'parcelShred'); }
  else if (arg === 'held') { P.state = 'held'; P.x = o.x; P.z = o.z; }
  else if (arg === 'high') { const t = islandTop(game.world); if (t) { P.state = 'high'; P.x = t.x; P.z = t.z; } }
}
