import { TUNE } from './tune.js?v=e8f617c';
import { slide } from './geom.js?v=e8f617c';
import { bagsHeld } from './poo.js?v=e8f617c';

const SLACK = 0.02;

const EXTRA = { plant: 2.6, roll: 2.2, eat: 1.1, sniff: 1.1, sit: 0.9 };
export const PULL_STATES = Object.freeze(['lunge', 'plant', 'roll', 'eat', 'sniff', 'sit']);

export function herPull(state, wantAway) {
  if (state === 'surge') return TUNE.surge.pull;
  return Math.max(0, wantAway) * (state === 'lunge' || state === 'rush' ? 1.5 : 1) + (EXTRA[state] || 0);
}

export function myPull(tug, walkAway, k = 1) {
  return TUNE.myPullBase + tug + 0.7 * Math.max(0, walkAway) * k;
}

export function gripK(game) {
  return TUNE.poo.hand.grip ** bagsHeld(game);
}

export function squatHolds(game) {
  const d = game.dog;
  return !!game.squatHoldOn && !!d && !!d.onLead && d.state === 'squat';
}

function moveTowards(a, b, dist, rects) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  if (d < 1e-9 || dist <= 0) return 0;
  const [x, z] = slide(a.x, a.z, dx / d * dist, dz / d * dist, TUNE.body.r, rects);
  const moved = Math.hypot(x - a.x, z - a.z);
  a.x = x; a.z = z;
  return moved;
}

function cancelOutward(owner, dog) {
  const nx = dog.x - owner.x, nz = dog.z - owner.z, nd = Math.hypot(nx, nz) || 1;
  const out = (dog.vx * nx + dog.vz * nz) / nd;
  if (out > 0) { dog.vx -= out * nx / nd; dog.vz -= out * nz / nd; }
}

const dist = (o, d) => Math.hypot(d.x - o.x, d.z - o.z);

export function applyLead(owner, dog, her, mine, rects, dogRects = rects) {
  const L = TUNE.leadLength;
  let d = dist(owner, dog);
  if (!Number.isFinite(d)) return { taut: false, dragged: false, snagged: false };
  const taut = d > L - 0.05;
  let ownerMoved = 0, dogMoved = 0;
  if (d > L) {
    if (her > mine) ownerMoved += moveTowards(owner, dog, d - L, rects);
    else dogMoved += moveTowards(dog, owner, d - L, dogRects);
  }
  for (let i = 0; i < 4; i++) {
    d = dist(owner, dog);
    if (d <= L + SLACK) break;
    dogMoved += moveTowards(dog, owner, d - L, dogRects);
    d = dist(owner, dog);
    if (d > L + SLACK) ownerMoved += moveTowards(owner, dog, d - L, rects);
  }
  if (dogMoved > 0) cancelOutward(owner, dog);
  return { taut, dragged: her > mine && ownerMoved > 1e-6 && dogMoved <= 1e-6, snagged: dist(owner, dog) > L + SLACK };
}

export function holdLead(owner, dog, rects, dogRects = rects) {
  const L = TUNE.leadLength;
  for (let i = 0; i < 4; i++) {
    let d = dist(owner, dog);
    if (!(d > L + 1e-9)) return;
    moveTowards(dog, owner, d - L, dogRects);
    d = dist(owner, dog);
    if (d > L + SLACK) moveTowards(owner, dog, d - L, rects);
  }
}

export function tapPull(owner, dog, tugState, rects, k = 1) {
  if (!Array.isArray(rects)) throw new Error('tapPull needs rects');
  tugState.tug = Math.min(TUNE.tugMax, tugState.tug + TUNE.tugAdd);
  const dx = owner.x - dog.x, dz = owner.z - dog.z, d = Math.hypot(dx, dz);
  const room = d - 1.1;
  if (!(room > 0) || !(k > 0)) return;
  const ux = dx / d, uz = dz / d;
  moveTowards(dog, owner, Math.min(TUNE.pullReel * k, room), rects);
  dog.vx += ux * TUNE.pullYank * k; dog.vz += uz * TUNE.pullYank * k;
}

export function ripFree(game) {
  const d = game.dog;
  if (!d.onLead) return false;
  d.onLead = false;
  game.leadAt = 'hand';
  game.trailing = true;
  if (game.tug) game.tug.tug = 0;
  game.events.push('ripped');
  return true;
}
