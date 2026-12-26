import { slide, glide } from './geom.js?v=dc17f8a';
import { easeAngle } from './ease.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const GET_UP_PUSH = 0.6;
const HEALTH = 100;
const OFF = 0.45;

export function createOwner(bed, seat = null) {
  return { x: bed.x, z: bed.z, vx: 0, vz: 0, heading: 0, inBed: true, lieIn: false, cuddling: false, couch: false, ground: false, lieT: 0, dragged: false, bed, seat,
    health: HEALTH, bites: 0, carrying: false, hurry: 1, callT: 0 };
}

export function getUp(owner, bed) {
  if (owner.lieIn) [owner.x, owner.z] = bedSide(bed);
  else { owner.x = bed.x; owner.z = bed.z + bed.d / 2 + OFF; }
  owner.inBed = false; owner.lieIn = false; owner.cuddling = false; owner.vx = 0; owner.vz = 0;
}

export const bedSide = bed => [bed.x + bed.w / 2 + OFF, bed.z];

export function intoBed(owner) {
  Object.assign(owner, { x: owner.bed.x, z: owner.bed.z, vx: 0, vz: 0, heading: 0, inBed: true, lieIn: true, cuddling: false });
}

export function stepOwner(owner, move, dt, solidRects, glides = false) {
  const len = Math.hypot(move.x, move.z);
  if (owner.inBed) {
    if (len > GET_UP_PUSH) getUp(owner, owner.bed);
    return;
  }
  if (owner.couch) {
    owner.vx = 0; owner.vz = 0;
    if (owner.couch === 'lie' && (owner.lieT -= dt) <= 1e-9) {
      if (owner.ground) Object.assign(owner, { couch: false, ground: false, lieT: 0 });
      else offCouch(owner);
    }
    if (owner.couch === 'sit' && len > GET_UP_PUSH) offCouch(owner);
    return;
  }
  const speed = TUNE.walk * (owner.dragged ? 0.5 : 1) * (owner.swimming ? TUNE.swim.speed : 1) *
    (owner.carrying ? TUNE.parkwalk.home.carrySlow : 1) * (owner.hurry || 1) *
    (1 + (owner.jog || 0)) * (owner.hands === 'bins' ? TUNE.hands.bins.slow : 1);
  owner.vx = move.x * speed; owner.vz = move.z * speed;
  [owner.x, owner.z] = glides ? glide(owner.x, owner.z, owner.vx * dt, owner.vz * dt, TUNE.body.r, solidRects, TUNE.body.glide)
    : slide(owner.x, owner.z, owner.vx * dt, owner.vz * dt, TUNE.body.r, solidRects);
  if (len > 0.05) owner.heading = easeAngle(owner.heading, Math.atan2(move.x, move.z), 10, dt);
}

export function bitten(owner) {
  owner.health = Math.max(0, owner.health - TUNE.frenzy.bite);
  owner.bites = (owner.bites || 0) + 1;
  return owner.health <= 0;
}

export function heal(owner, dt) {
  if (owner.health < HEALTH) owner.health = Math.min(HEALTH, owner.health + TUNE.frenzy.regen * dt);
}

export function lieDown(owner, seconds, here = false) {
  const s = owner.seat, x = here ? owner.x : s.x, z = here ? owner.z : s.z;
  Object.assign(owner, { x, z, vx: 0, vz: 0, inBed: false, couch: 'lie', ground: here, lieT: seconds, health: HEALTH });
}

export const couchFront = seat => [seat.x, seat.z - seat.d / 2 - OFF];

const SEAT_IN = 0.6, SEAT_BACK = 0.25;
export const LAP = 0.55;
export const couchSeat = seat => [seat.x - seat.w / 2 + SEAT_IN, seat.z - seat.d / 2 + SEAT_BACK];
export function sitDown(owner) {
  const [x, z] = couchSeat(owner.seat);
  Object.assign(owner, { x, z, vx: 0, vz: 0, couch: 'sit', ground: false, lieT: 0, heading: Math.PI });
}
export function standUp(owner) { offCouch(owner); }

function offCouch(owner) {
  const [x, z] = couchFront(owner.seat);
  Object.assign(owner, { x, z, couch: false, ground: false, lieT: 0, heading: Math.PI });
}
