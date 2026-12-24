import { los, slideOn, slide, inRect } from './geom.js?v=e8f617c';
import { ease, easeAngle } from './ease.js?v=e8f617c';
import { go, next } from './peanut/core.js?v=e8f617c';
import { herRects } from './route.js?v=e8f617c';
import { knockFlat, onLadder, leavePark, wayOut, WHO } from './people.js?v=e8f617c';
import { cue, fxSlot } from './react.js?v=e8f617c';
import { burstBags } from './poo.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';
import { neighbourLayout } from './neighbours.js?v=e8f617c';
import { GREET } from './parkwords.js?v=e8f617c';
import { sayable } from './withher.js?v=e8f617c';
import { tapBowl } from './parkplaces.js?v=e8f617c';
import { tapDogDay } from './parkwalk.js?v=e8f617c';

const BEHIND = 0.75;
const SLATS = 0.06;
const SPOT = [0, 0];

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createParkDog({ id, owner, level, coat, size = 1, name = WHO.aDog, onLead = true }) {
  const at = besideOf(owner);
  return {
    id, name, kind: 'dog', fence: false, level, coat, size, owner, onLead, x: at[0], z: at[1],
    vx: 0, vz: 0, heading: owner.heading || 0, r: TUNE.body.r, rects: game => game.solidRects, still: false,
    state: 'trot', barkT: 0, barked: Infinity, armed: true, reactT: 0, heldT: 0, came: false,
    roamT: 0, roamA: 0, roamX: at[0], roamZ: at[1],
    heel: false,
    keepOff: 0, leaveT: 0,
    free: !onLead, ball: null,
    greeting: false, greetT: 0, greeted: false, friendT: 0,
    atTap: false, tapT: 0,
  };
}

export function PARK_DOGS(cast) {
  const w = cast.find(p => p.id === 'walker2'), o = cast.find(p => p.id === 'dogowner'), dogs = [];
  if (w) dogs.push(createParkDog({ id: 'rover', name: WHO.bigDog, owner: w, level: 'bouncy', coat: 'grey', size: 1.15 }));
  if (o) dogs.push(lawnDog(o));
  const w1 = cast.find(p => p.id === 'walker1');
  if (w1) dogs.push(createParkDog({ id: FRIEND, name: WHO.littleDog, owner: w1, level: 'calm', coat: 'daisy', size: 0.8 }));
  return dogs;
}


const FRIEND = 'daisy';
const FRIEND_STOP = 2;
const FRIEND_NOSE = 0.8;
const GREETS = new Set(['follow', 'roam', 'loose', 'lookback']);
export const greetable = q => !!q && !!q.onLead && !q.fence && !(q.keepOff > 0) && !(q.leaveT > 0) && q.state !== 'romp' &&
  (TUNE.dogs.levels[q.level] || 0) <= TUNE.dogs.levels.calm;

function greeting(game, q, her, dt) {
  if (!her) return false;
  const W = TUNE.parkwalk, g = Math.hypot(q.x - her.x, q.z - her.z), now = her.state === 'greet' && her.greet === q.id;
  if (q.greeted && g > TUNE.dogs.rearm) q.greeted = false;
  if (q.greeting && !now) { q.greeting = false; q.greeted = true; q.greetT = 0; }
  if (q.greeting && !her.onLead && q.greetT >= TUNE.dogs.wait) {
    her.greet = null; go(her, next(her), game);
    q.greeting = false; q.greeted = true; q.greetT = 0;
    return false;
  }
  if (q.greeting) { q.greetT += dt; return true; }
  const w = q.owner;
  if (q.id === FRIEND && ((w && w.goal && w.goal.tap) || (game.walk && game.walk.hogged))) return false;
  if (q.greeted || !greetable(q) || !GREETS.has(her.state) || her.player || her.frenzy || her.zoom >= W.calmBelow ||
    g > W.greetReach || !w || !game.cast.includes(w) || w.downT > 0 || w.stunT > 0 || w.leaving) return false;
  her.greet = q.id;
  go(her, 'greet', game);
  q.greeting = true; q.greetT = 0;
  const walk = game.walk, n = walk ? (walk.greets = (walk.greets || 0) + 1) : 1;
  const line = GREET[(n - 1) % GREET.length];
  if (game.msg && sayable(game, line, w)) { game.msg.text = line; game.msg.left = TUNE.game.msgSeconds; }
  game.events.push('greet');
  return true;
}

export function friendCome(game) {
  const q = (game.parkDogs || []).find(x => x.id === FRIEND), w = q && q.owner;
  if (!q || !w || !game.cast.includes(w) || w.leaving || !q.onLead) return false;
  q.friendT = TUNE.parkwalk.friendFor;
  return true;
}
function befriend(game, q, w, her, dt) {
  if (!(q.friendT > 0)) return;
  q.friendT -= dt;
  if (q.friendT <= 0 || q.greeting || !her || !inRect(her.x, her.z, game.street.park) || !game.cast.includes(w) || w.leaving ||
    w.downT > 0 || (w.goal && !w.goal.friend && !w.goal.tap)) {
    q.friendT = 0;
    if (w.goal && w.goal.friend) w.goal = null;
    return;
  }
  const goal = w.goal && w.goal.friend ? w.goal : (w.goal = { friend: true, x: her.x, z: her.z, speed: TUNE.people.walk, stop: FRIEND_STOP, face: null });
  goal.x = her.x; goal.z = her.z;
}
function friendAt(q, w, her) {
  if (!(q.friendT > 0) || !her || Math.hypot(w.x - her.x, w.z - her.z) > FRIEND_STOP + 0.5) return null;
  const dx = q.x - her.x, dz = q.z - her.z, d = Math.hypot(dx, dz) || 1;
  _friend[0] = her.x + dx / d * FRIEND_NOSE; _friend[1] = her.z + dz / d * FRIEND_NOSE;
  return _friend;
}
const _friend = [0, 0];


const TAP_W = 1.6;
const TAP_Q = 0.45;
const TAP_SIDE = 1.4;
const TAP_THERE = 0.6;
const TAP_HOLD = 1;
const TAP = { p: [0, 0], a: [0, 0], at: [0, 0] };
function tapWays(lay) {
  const t = lay.tap, ax = t.x - t.stand[0], az = t.z - t.stand[1], l = Math.hypot(ax, az) || 1;
  TAP.a[0] = ax / l; TAP.a[1] = az / l; TAP.p[0] = -az / l; TAP.p[1] = ax / l;
}
function tapWait(game, q, w, dt) {
  const b = tapBowl(game.lay), o = game.owner;
  const want = !!b && game.hoursOn && !!game.day && !game.day.ended && tapDogDay(game.date) && game.cast.includes(w) &&
    !w.leaving && !(w.downT > 0) && !(w.stunT > 0) && q.onLead && !(q.friendT > 0) && !(q.keepOff > 0) && !(q.leaveT > 0) &&
    !!o && inRect(o.x, o.z, game.street.park) && Math.hypot(o.x - b[0], o.z - b[1]) <= TUNE.parkwalk.tap.dogNear;
  if (!want) { q.atTap = false; q.tapT = 0; if (w.goal && w.goal.tap) w.goal = null; return; }
  if (w.goal && !w.goal.tap) { q.atTap = false; q.tapT = 0; return; }
  tapWays(game.lay);
  const x = b[0] + TAP.p[0] * TAP_W, z = b[1] + TAP.p[1] * TAP_W;
  if (!w.goal) w.goal = { tap: true, x, z, speed: TUNE.people.walk, stop: 0, face: [b[0], b[1]] };
  const qa = tapAt(game, q) || TAP.at, there = Math.hypot(w.x - x, w.z - z) <= TAP_THERE;
  q.tapT = there ? (q.tapT || 0) + dt : 0;
  q.atTap = there && (q.atTap || q.tapT >= TAP_HOLD - 1e-9 || Math.hypot(q.x - qa[0], q.z - qa[1]) <= TAP_THERE);
}
function tapAt(game, q) {
  const w = q.owner;
  if (!w || !w.goal || !w.goal.tap) return null;
  const b = tapBowl(game.lay);
  tapWays(game.lay);
  if (game.walk && game.walk.hogged) {
    TAP.at[0] = w.goal.x + TAP.a[0] * TAP_SIDE; TAP.at[1] = w.goal.z + TAP.a[1] * TAP_SIDE;
  } else { TAP.at[0] = b[0] + TAP.p[0] * TAP_Q; TAP.at[1] = b[1] + TAP.p[1] * TAP_Q; }
  return Math.hypot(w.x - w.goal.x, w.z - w.goal.z) <= TUNE.dogs.lead ? TAP.at : null;
}

const LAWN_OUT = 2;
export function lawnDog(o) {
  const q = createParkDog({ id: 'offlead', name: WHO.offLead, owner: o, level: 'bouncy', coat: 'white', size: 1.05, onLead: false });
  q.x = o.x + LAWN_OUT; q.z = o.z; q.roamX = q.x; q.roamZ = q.z;
  q.keepOff = TUNE.park.dogClear;
  q.ball = { state: 'held', x: o.x, z: o.z, y: 0, t: TUNE.park.ball.first, a: 0, x0: 0, z0: 0, x1: 0, z1: 0 };
  return q;
}
export function ballHome(q) {
  const b = q.ball;
  if (!b) return;
  b.state = 'held'; b.x = q.owner.x; b.z = q.owner.z; b.y = 0; b.t = TUNE.park.ball.first;
}

export function addParkDog(game, d) {
  game.parkDogs.push(d);
  game.bodies.push(d);
  return d;
}

export function dropParkDog(game, d) {
  const i = game.parkDogs.indexOf(d), j = game.bodies.indexOf(d);
  if (i >= 0) game.parkDogs.splice(i, 1);
  if (j >= 0) game.bodies.splice(j, 1);
}

export function createFenceDog(world, friend = false) {
  const z0 = world.street.neighbours[0][1], run = neighbourLayout(world).west.run.slice();
  return {
    id: 'fence', name: WHO.fenceDog, kind: 'dog', fence: true, level: friend ? 'calm' : 'barker', coat: 'black', size: 0.95,
    friend, face: 0, bowT: 0, thing: null, join: false, wrestle: null, puffT: 0, rattle: { x: 0, t: Infinity },
    run, line: z0 + BEHIND, front: z0 - SLATS, x: run[1], z: z0 + BEHIND, vx: 0, vz: 0, heading: Math.PI, r: TUNE.body.r,
    state: 'trot', barkT: 0, barked: Infinity, armed: true,
  };
}

export function stepParkDogs(game, dt) {
  if (!(dt > 0)) return;
  stepChase(game, dt);
  const dogs = game.parkDogs, park = !!game.day && inPark(game);
  if (dogs) for (let i = 0; i < dogs.length; i++) parkDog(game, dogs[i], dt, park);
  if (game.fenceDog) fenceDog(game, game.fenceDog, dt);
}

const inPark = game => { const p = game.street && game.street.park, d = game.dog; return !!p && d.x >= p[0] && d.x <= p[2] && d.z >= p[1] && d.z <= p[3]; };

export function leashDogs(game) {
  const dogs = game.parkDogs;
  if (dogs) for (let i = 0; i < dogs.length; i++) onLead(game, dogs[i]);
}


function parkDog(game, q, dt, park) {
  if (q.ball) flight(game, q, dt);
  if (q.state === 'romp') return romping(game, q, dt);
  const D = TUNE.dogs, w = q.owner, her = game.dog;
  befriend(game, q, w, her, dt);
  if (q.id === FRIEND) tapWait(game, q, w, dt);
  const tied = !!game.tangle && game.tangle.dogId === q.id;
  const hi = greeting(game, q, her, dt) || tied;
  if (q.stirUp > 0) q.stirUp = Math.max(0, q.stirUp - dt);
  const on = !!her && ((her.mark === q && her.state === 'lunge') || (q.stirUp > 0 && q.onLead));
  if (q.leaveT > 0) q.leaveT = Math.max(0, q.leaveT - dt);
  const off = !!her && (q.keepOff > 0 || q.leaveT > 0) && !on && her.rushAt !== q;
  if (off) aside(game, q, w, her);
  else if (w.goal && w.goal.aside) w.goal = null;
  q.reactT = on ? q.reactT + dt : 0;
  q.state = on ? (D.levels[q.level] >= D.levels.barker ? 'bark' : 'look') : hi ? 'greet' : 'trot';
  let wx = 0, wz = 0;
  const to = !on && !q.onLead && q.ball ? fetching(game, q, w, her, dt) : null;
  if (hi) {
  } else if (to) {
    const dx = to[0] - q.x, dz = to[1] - q.z, d = Math.hypot(dx, dz), sp = Math.min(to[2], D.gain * d);
    if (d > 1e-6) { wx = dx / d * sp; wz = dz / d * sp; }
  } else if (!on && !q.onLead && !q.heel) {
    const R = TUNE.park.roam;
    if ((q.roamT -= dt) <= 0) {
      for (let i = 0; i < ROAM_TRIES; i++) {
        q.roamA += GOLDEN;
        const k = R.near + (1 - R.near) * ((q.roamA * HASH[0]) % 1);
        q.roamX = w.x + Math.sin(q.roamA) * R.r * k; q.roamZ = w.z + Math.cos(q.roamA) * R.r * k;
        if (!off || Math.hypot(q.roamX - her.x, q.roamZ - her.z) >= R.clear) break;
      }
      q.roamT = R.every[0] + (R.every[1] - R.every[0]) * ((q.roamA * HASH[1]) % 1);
    }
    const dx = q.roamX - q.x, dz = q.roamZ - q.z, d = Math.hypot(dx, dz), sp = Math.min(R.speed, D.gain * d);
    if (d > 1e-6) { wx = dx / d * sp; wz = dz / d * sp; }
  } else if (!on) {
    const at = off ? farSide(w, her) : friendAt(q, w, her) || (q.id === FRIEND && tapAt(game, q)) || besideOf(w), dx = at[0] - q.x, dz = at[1] - q.z, d = Math.hypot(dx, dz), sp = Math.min(D.trot, D.gain * d);
    if (d > 1e-6) { wx = dx / d * sp; wz = dz / d * sp; }
    wx += w.vx || 0; wz += w.vz || 0;
    const v = Math.hypot(wx, wz);
    if (v > D.trot) { wx *= D.trot / v; wz *= D.trot / v; }
  }
  const x0 = q.x, z0 = q.z;
  q.vx = ease(q.vx, wx, on || hi ? D.halt : D.accel, dt); q.vz = ease(q.vz, wz, on || hi ? D.halt : D.accel, dt);
  slideOn(q, q.vx * dt, q.vz * dt, q.r, game.solidRects);
  if (off) clear(game, q, her);
  onLead(game, q);
  if (off && !q.onLead) clear(game, q, her);
  const held = q.onLead && dist(q, w) > D.lead + 0.05;
  q.heldT = held ? q.heldT + dt : 0;
  if (q.heldT >= D.wait) {
    q.x = w.x; q.z = w.z;
    const at = besideOf(w);
    slideOn(q, at[0] - w.x, at[1] - w.z, q.r, game.solidRects);
    q.heldT = 0;
  }
  q.vx = (q.x - x0) / dt; q.vz = (q.z - z0) / dt;
  w.pause = (on && q.reactT < D.wait) || q.heldT > 0 || tied || (hi && (her.onLead || q.greetT < D.wait));
  w.pause = w.pause && q.onLead;
  if (on || hi) q.heading = turn(q.heading, Math.atan2(her.x - q.x, her.z - q.z), dt);
  else if (Math.hypot(q.vx, q.vz) > D.moving) q.heading = turn(q.heading, Math.atan2(q.vx, q.vz), dt);
  else q.heading = turn(q.heading, w.heading || 0, dt);
  barking(game, q, dt, q.state === 'bark');
  if (!park) q.came = false;
  else if (her) {
    const d = dist(q, her);
    if (d <= D.pass[0]) q.came = true;
    else if (q.came && d > D.pass[1]) game.flags.dog = true;
  }
}

function fenceDog(game, f, dt) {
  const D = TUNE.dogs, F = D.fence, o = game.owner, her = game.dog;
  const dYou = o && !o.inBed ? dist(o, f) : Infinity, dHer = her ? dist(her, f) : Infinity;
  const near = locked(game) || dYou > dHer ? her : o;
  if (near) {
    const tx = clamp(near.x, f.run[0], f.run[1]), want = clamp((tx - f.x) * D.gain + (f.friend ? near.vx || 0 : 0), -F.run, F.run);
    f.vx = ease(f.vx, want, f.wrestle ? TUNE.wrestle.snap : D.accel, dt);
  } else f.vx = ease(f.vx, 0, D.halt, dt);
  const x = clamp(f.x + f.vx * dt, f.run[0], f.run[1]), W = TUNE.wrestle;
  const up = !!f.wrestle && f.wrestle.phase === 'box', s = f.line > f.front ? 1 : -1;
  f.vx = (x - f.x) / dt; f.x = x; f.z = ease(f.z, up ? f.front + s * W.slats.off : f.line, W.slats.ease, dt); f.vz = 0;
  f.rattle.t += dt;
  if (f.puffT > 0) f.puffT = Math.max(0, f.puffT - dt);
  if (f.friend) return friendDog(game, f, dt, near, dHer);
  const sight = game.sightRects || [];
  const sees = (dYou <= F.reach && los(f.x, f.z, o.x, o.z, sight)) || (dHer <= F.reach && los(f.x, f.z, her.x, her.z, sight));
  f.state = sees ? 'bark' : 'trot';
  if (Math.abs(f.vx) > D.moving) f.heading = turn(f.heading, Math.atan2(f.vx, 0), dt);
  else if (near && !near.inBed) f.heading = turn(f.heading, Math.atan2(near.x - f.x, near.z - f.z), dt);
  barking(game, f, dt, sees);
}

function barking(game, d, dt, at, fixed = false) {
  const B = TUNE.dogs.fence.bark, rand = game.rand || Math.random;
  d.barkT = Math.max(0, d.barkT - dt);
  d.barked += dt;
  if (!at || d.barkT > 1e-9) return false;
  game.events.push('bark:' + d.id);
  d.barkT = fixed ? TUNE.daily.friend.barkEvery : B[0] + rand() * (B[1] - B[0]);
  d.barked = 0;
  return true;
}

export const LEVEL = 1;
function friendDog(game, f, dt, near, dHer) {
  const Fr = TUNE.daily.friend, her = game.dog, ok = friendOk(game);
  const level = dHer <= Fr.near && Math.abs(her.x - f.x) <= LEVEL, up = !!f.wrestle && f.wrestle.phase === 'box';
  f.face = ease(f.face, level && !up ? 1 : 0, Fr.faceIn, dt);
  if (f.bowT > 0) f.bowT = Math.max(0, f.bowT - dt);
  const m = her.state === 'lunge' && ok && her.mark && her.mark.kind !== 'dog' && dist(her.mark, f) <= Fr.thing ? her.mark : null;
  f.thing = m || friendThing(game, f.x, f.z, Fr.thing);
  const lock = locked(game);
  f.state = f.thing || lock ? 'bark' : dHer <= Fr.near ? 'friend' : 'trot';
  if (Math.abs(f.vx) > TUNE.dogs.moving) f.heading = turn(f.heading, Math.atan2(f.vx, 0), dt);
  else if (near && !near.inBed) f.heading = turn(f.heading, Math.atan2(near.x - f.x, near.z - f.z), dt);
  const barked = barking(game, f, dt, !!f.thing || f.join || lock, true);
  f.join = false;
  if (barked && f.thing && !game.asPeanut && ok && !her.onLead && dHer <= Fr.hear) {
    cue(her, 'rear');
    game.events.push('friend:bark');
  }
}

const locked = game => { const d = game.dog; return !!d && d.state === 'slats' && !!d.fenceLock; };

export const friendOk = game => { const d = game.dog; return !!d && !d.frenzy && !game.match && d.state !== 'sleep' && !d.napping; };

export function friendThing(game, x, z, R) {
  let best = null, bd = R;
  const cast = game.cast;
  if (cast) for (let i = 0; i < cast.length; i++) {
    const p = cast[i], d = Math.hypot(p.x - x, p.z - z);
    if ((p.kind === 'walker' || p.kind === 'postie') && d <= bd) { best = p; bd = d; }
  }
  const tr = game.traffic;
  if (tr) {
    const near = Math.abs(tr.lanes[0].z - z) <= Math.abs(tr.lanes[1].z - z) ? 0 : 1;
    for (let i = 0; i < tr.cars.length; i++) {
      const c = tr.cars[i], d = Math.hypot(c.x - x, c.z - z);
      if (c.on && c.lane === near && d <= bd) { best = c; bd = d; }
    }
  }
  return best;
}

const turn = (a, b, dt) => wrap(easeAngle(a, b, TUNE.dogs.turn, dt));

function besideOf(w) {
  const B = TUNE.dogs.beside, h = w.heading || 0;
  SPOT[0] = w.x - Math.cos(h) * B[0] + Math.sin(h) * B[1]; SPOT[1] = w.z + Math.sin(h) * B[0] + Math.cos(h) * B[1];
  return SPOT;
}

const GOLDEN = 2.39996;
const HASH = [0.618, 0.382];
const ROAM_TRIES = 8;
const SIDE = [0, 0];
function farSide(w, her) {
  const B = TUNE.dogs.beside, gx = w.x - her.x, gz = w.z - her.z, g = Math.hypot(gx, gz) || 1, r = Math.hypot(B[0], B[1]);
  SIDE[0] = w.x + gx / g * r; SIDE[1] = w.z + gz / g * r;
  return SIDE;
}
function aside(game, q, w, her) {
  const A = TUNE.park.aside, C = TUNE.park.dogClear, g = Math.hypot(q.x - her.x, q.z - her.z);
  if (!q.onLead) {
    if (g < C + A.room) {
      const ux = g > 1e-6 ? (q.x - her.x) / g : 1, uz = g > 1e-6 ? (q.z - her.z) / g : 0;
      q.roamX = her.x + ux * (C + A.room * 2); q.roamZ = her.z + uz * (C + A.room * 2);
      q.roamT = Math.max(q.roamT, TUNE.park.roam.every[0]);
    }
    return;
  }
  const near = g < C + TUNE.dogs.lead + A.room;
  if (!near) { if (w.goal && w.goal.aside && g > C + TUNE.dogs.lead + 2 * A.room) w.goal = null; return; }
  const wx = w.x - her.x, wz = w.z - her.z, l = Math.hypot(wx, wz) || 1;
  const goal = w.goal && w.goal.aside ? w.goal : (w.goal = { aside: true, x: 0, z: 0, speed: A.speed, stop: 0, face: null });
  goal.x = w.x + wx / l * A.step; goal.z = w.z + wz / l * A.step;
}
function clear(game, q, her) {
  const C = TUNE.park.dogClear, gx = q.x - her.x, gz = q.z - her.z, g = Math.hypot(gx, gz);
  if (g >= C || g < 1e-6) return;
  slideOn(q, gx / g * (C - g), gz / g * (C - g), q.r, game.solidRects);
}
function onLead(game, q) {
  if (!q.onLead) return;
  const w = q.owner, L = TUNE.dogs.lead, gx = q.x - w.x, gz = q.z - w.z, g = Math.hypot(gx, gz);
  if (g > L) slideOn(q, -gx / g * (g - L), -gz / g * (g - L), q.r, game.solidRects);
}


function flight(game, q, dt) {
  const b = q.ball, B = TUNE.park.ball;
  if (b.state === 'mouth' && q.state === 'romp') b.state = 'lying';
  if (b.state === 'lying' || b.state === 'mouth') b.y = 0;
  if (b.state !== 'air') return;
  b.t += dt;
  const u = Math.min(1, b.t / B.air);
  b.x = b.x0 + (b.x1 - b.x0) * u; b.z = b.z0 + (b.z1 - b.z0) * u; b.y = 4 * B.high * u * (1 - u);
  if (u >= 1) { b.state = 'lying'; b.y = 0; game.events.push('lawn:land'); }
}
const AT = [0, 0, 0];
function fetching(game, q, w, her, dt) {
  const b = q.ball, B = TUNE.park.ball, R = TUNE.park.roam;
  const able = game.cast.includes(w) && !(w.downT > 0) && !(w.stunT > 0) && !(w.rubT > 0) && !w.leaving && !(w.goal && w.goal.chase);
  const nearHer = her && Math.hypot(q.x - her.x, q.z - her.z) < TUNE.park.dogClear + TUNE.park.aside.room;
  if (b.state === 'held') {
    b.x = w.x; b.z = w.z;
    if ((b.t -= dt) > 0 || !able || nearHer || Math.hypot(q.x - w.x, q.z - w.z) > R.r + 1) return null;
    throwIt(game, q, w);
    return null;
  }
  if (b.state === 'air') return null;
  if (nearHer) return null;
  if (b.state === 'lying') {
    if (her && Math.hypot(b.x - her.x, b.z - her.z) < R.clear) return null;
    if (Math.hypot(b.x - q.x, b.z - q.z) <= B.pick) { b.state = 'mouth'; game.events.push('lawn:fetch'); return null; }
    AT[0] = b.x; AT[1] = b.z; AT[2] = B.run;
    return AT;
  }
  b.x = q.x + Math.sin(q.heading) * 0.45 * q.size; b.z = q.z + Math.cos(q.heading) * 0.45 * q.size;
  if (!able) return null;
  if (Math.hypot(q.x - w.x, q.z - w.z) <= B.give) {
    b.state = 'held'; b.x = w.x; b.z = w.z;
    b.t = B.every[0] + (B.every[1] - B.every[0]) * ((b.a * HASH[1]) % 1);
    return null;
  }
  AT[0] = w.x; AT[1] = w.z; AT[2] = R.speed;
  return AT;
}
function throwIt(game, q, w) {
  const b = q.ball, B = TUNE.park.ball, p = game.street.park;
  b.a += GOLDEN;
  const k = B.far[0] + (B.far[1] - B.far[0]) * ((b.a * HASH[0]) % 1);
  const tx = clamp(w.x + Math.sin(b.a) * k, p[0] + 1.5, p[2] - 1.5), tz = clamp(w.z + Math.cos(b.a) * k, p[1] + 1.5, p[3] - 1.5);
  const [x, z] = slide(w.x, w.z, tx - w.x, tz - w.z, 0.05, game.solidRects);
  Object.assign(b, { state: 'air', t: 0, x0: w.x, z0: w.z, x1: x, z1: z, x: w.x, z: w.z, y: 0 });
  w.heading = Math.atan2(x - w.x, z - w.z);
  cue(w, 'toss');
  game.events.push('lawn:throw');
}


const RING = 16;
const ROOM = 0.5;
const AROUND = [2, 4, 6, 8, 10, 13];
const ROMP_RATE = 8;
const AHEAD = 1.4;
const BEHIND_HER = 0.6;
const WIDE = 0.7;
const draw = (r, rand) => r[0] + rand() * (r[1] - r[0]);

export function startChase(game, q, rand = Math.random, peanut = false) {
  const L = TUNE.ladder, d = game.dog;
  const c = { dog: q, owner: q.owner || null, peanut, t: 0, dur: draw(L.chase, rand), grabAt: draw(L.grabAt, rand), phase: 'run', phaseT: 0,
    bowAt: draw(L.bowEvery, rand), barkT: 0, shoutT: L.barkEvery / 2, cx: 0, cz: 0, tx: 0, tz: 0, r: L.loop.r, a: 0,
    dir: rand() < 0.5 ? -1 : 1, swept: 0, hx: d.x, hz: d.z, qx: q.x, qz: q.z, ix: NaN, iz: NaN, rand, how: null,
    w: { phase: null, t: 0, n: 0, r: 0, mx: 0, mz: 0, ux: 0, uz: 1, a: 0, who: 0, barkT: 0 },
    hw: { phase: null, t: 0, with: q, bark: Infinity, slams: false }, qw: { phase: null, t: 0, with: d, bark: Infinity, slams: false } };
  const m = middle(game, (d.x + q.x) / 2, (d.z + q.z) / 2, rand);
  c.cx = c.tx = m[0]; c.cz = c.tz = m[1]; c.r = m[2];
  c.a = Math.atan2(d.x - c.cx, d.z - c.cz);
  marks(c);
  q.state = 'romp'; q.romp = 'run'; q.keepOff = 0; q.leaveT = 0;
  if (!peanut) go(d, 'romp', game);
  if (c.owner) { c.owner.pause = false; cue(c.owner, 'shout'); }
  if (game.ladder) game.ladder.chase = c;
  game.events.push('chase');
  const P = peanut && game.parkChaosOn ? game.asPeanut : null;
  if (P && P.park) P.park.races = (P.park.races || 0) + 1;
  return c;
}

function stepChase(game, dt) {
  const c = game.ladder && game.ladder.chase;
  if (!c) return;
  const L = TUNE.ladder, ev = game.events, q = c.dog;
  if (!game.parkDogs.includes(q)) return endChase(game, 'gone');
  c.t += dt; c.phaseT += dt;
  if (c.phase !== 'pant' && c.t >= c.dur - 1e-9) { unwrestle(game, c); c.phase = 'pant'; c.phaseT = 0; ev.push('romp:pant'); }
  if (c.phase === 'pant' && c.phaseT >= L.pant - 1e-9) {
    game.dog.zoom = Math.min(game.dog.zoom, L.puffed);
    return endChase(game, 'pant');
  }
  if (after(game, c, dt)) return;
  if (c.phase === 'pant') return;
  if (c.phase === 'bow' && c.phaseT >= L.bowFor - 1e-9) {
    if (c.peanut) backToRun(game, c);
    else { c.phase = 'close'; c.phaseT = 0; }
  } else if (c.phase === 'run' && c.t >= c.bowAt) { c.phase = 'bow'; c.phaseT = 0; ev.push('romp:bow'); }
  if ((c.phase === 'close' || c.phase === 'wrestle') && wrestling(game, c, dt)) return;
  if ((c.barkT -= dt) <= 0) { c.barkT = L.barkEvery; ev.push('romp:bark'); }
  if (c.phase !== 'run') return;
  const d = game.dog, O = L.loop;
  if (c.peanut) {
    const h = Math.hypot(d.vx || 0, d.vz || 0) > 0.5 ? Math.atan2(d.vx, d.vz) : d.heading, k = L.gap + BEHIND_HER, b = h + Math.PI + c.dir * WIDE;
    c.hx = d.x; c.hz = d.z; c.qx = d.x + Math.sin(b) * k; c.qz = d.z + Math.cos(b) * k;
    c.swept += O.speed / O.r * dt;
    if (c.swept >= 2 * Math.PI) { c.swept -= 2 * Math.PI; churn(game, d.x, d.z, h, 0); churn(game, q.x, q.z, q.heading || 0, 1); }
  } else {
    const da = O.speed / c.r * dt;
    c.a += c.dir * da; c.swept += da;
    if (c.swept >= 2 * Math.PI) {
      c.swept -= 2 * Math.PI;
      for (let i = 0; i < L.churn; i++) {
        const a = c.a + i * 2 * Math.PI / L.churn;
        churn(game, c.cx + Math.sin(a) * c.r, c.cz + Math.cos(a) * c.r, a + Math.PI / 2, i);
      }
      if (c.t < c.grabAt) {
        const a = c.rand() * 2 * Math.PI, m = middle(game, c.cx + Math.sin(a) * O.drift * c.rand(), c.cz + Math.cos(a) * O.drift * c.rand(), c.rand);
        c.tx = m[0]; c.tz = m[1]; c.r = Math.min(c.r, m[2]); c.ix = NaN;
      }
    }
    c.cx = ease(c.cx, c.tx, O.ease, dt); c.cz = ease(c.cz, c.tz, O.ease, dt);
    marks(c);
  }
  bowl(game, c);
}


const CYCLE = ['box', 'slam', 'roll', 'bow', 'chase'];

const HOOK_OFF = 1.6;
export function wrestleHook(game, phase = 'box') {
  const c = game.ladder && game.ladder.chase, d = game.dog, o = game.owner;
  if (!c || c.peanut || !CYCLE.includes(phase)) return;
  const q = c.dog;
  d.x = o.x + HOOK_OFF; d.z = o.z; d.vx = d.vz = 0;
  q.x = d.x + TUNE.wrestle.gap.box; q.z = d.z; q.vx = q.vz = 0;
  c.grabAt = Infinity; c.dur = Math.max(c.dur, c.t + 60);
  startWrestle(game, c);
  if (phase !== 'box') { phaseTo(game, c, phase); wrestleMarks(c); }
}

function backToRun(game, c) {
  const d = game.dog;
  c.phase = 'run'; c.phaseT = 0; c.bowAt = c.t + draw(TUNE.ladder.bowEvery, c.rand);
  c.a = Math.atan2(d.x - c.cx, d.z - c.cz); c.ix = NaN;
  marks(c);
}

function wrestling(game, c, dt) {
  const W = TUNE.wrestle, d = game.dog, q = c.dog, w = c.w;
  if (c.phase === 'close') {
    if (Math.hypot(q.x - d.x, q.z - d.z) <= W.near + 1e-9) { startWrestle(game, c); return true; }
    if (c.phaseT >= W.closeFor - 1e-9) { backToRun(game, c); return false; }
    c.hx = q.x; c.hz = q.z; c.qx = d.x; c.qz = d.z;
    return true;
  }
  w.t += dt; c.hw.bark += dt; c.qw.bark += dt;
  if (w.t >= W.for[w.phase] - 1e-9) {
    const i = CYCLE.indexOf(w.phase) + 1;
    if (i >= CYCLE.length) { unwrestle(game, c); backToRun(game, c); return false; }
    if (w.phase === 'roll' && ++w.r < W.rounds) phaseTo(game, c, 'box');
    else phaseTo(game, c, CYCLE[i]);
  }
  c.hw.t = c.qw.t = w.t;
  if ((w.barkT -= dt) <= 1e-9) bark(game, c);
  wrestleMarks(c);
  return true;
}
function startWrestle(game, c) {
  const d = game.dog, q = c.dog, w = c.w, g = Math.hypot(q.x - d.x, q.z - d.z);
  c.phase = 'wrestle'; c.phaseT = 0;
  w.n++; w.r = 0; w.mx = (d.x + q.x) / 2; w.mz = (d.z + q.z) / 2;
  w.ux = g > 1e-6 ? (q.x - d.x) / g : Math.sin(d.heading || 0); w.uz = g > 1e-6 ? (q.z - d.z) / g : Math.cos(d.heading || 0);
  w.who = 0; w.barkT = 0;
  c.hw.bark = c.qw.bark = Infinity;
  d.wrestle = c.hw; q.wrestle = c.qw;
  phaseTo(game, c, 'box');
  bark(game, c);
  wrestleMarks(c);
}
function phaseTo(game, c, p) {
  const w = c.w, d = game.dog;
  w.phase = p; w.t = 0;
  c.hw.phase = c.qw.phase = p; c.hw.t = c.qw.t = 0;
  c.hw.slams = (w.n + w.r) % 2 === 1; c.qw.slams = !c.hw.slams;
  if (p === 'chase') w.a = Math.atan2(d.x - w.mx, d.z - w.mz);
  if (p !== 'bow' && p !== 'chase') game.events.push('wrestle:' + p);
}
function bark(game, c) {
  const w = c.w;
  (w.who ? c.qw : c.hw).bark = 0;
  w.who = 1 - w.who;
  w.barkT += TUNE.wrestle.barkEvery;
  game.events.push('wrestle:bark');
}
function unwrestle(game, c) {
  const d = game.dog, q = c.dog;
  if (!c.w || !q) return;
  c.w.phase = null; c.hw.phase = c.qw.phase = null;
  if (d && d.wrestle === c.hw) d.wrestle = null;
  if (q.wrestle === c.qw) q.wrestle = null;
}
function wrestleMarks(c) {
  const W = TUNE.wrestle, G = W.gap, w = c.w, ux = w.ux, uz = w.uz, vx = -uz, vz = ux;
  let h = 0, k = 0;
  switch (w.phase) {
    case 'box': case 'slam': h = G.box / 2; break;
    case 'roll': h = G.roll / 2; break;
    case 'bow': h = G.bow / 2; break;
    case 'chase': {
      const a = w.a + c.dir * W.run / W.circle * w.t, b = a - c.dir * W.lag;
      c.hx = w.mx + Math.sin(a) * W.circle; c.hz = w.mz + Math.cos(a) * W.circle;
      c.qx = w.mx + Math.sin(b) * W.circle; c.qz = w.mz + Math.cos(b) * W.circle;
      return;
    }
  }
  c.hx = w.mx - ux * h; c.hz = w.mz - uz * h;
  c.qx = w.mx + ux * h; c.qz = w.mz + uz * h;
  if (w.phase !== 'slam') return;
  k = Math.min(1, w.t / (W.for.slam / 2));
  const sx = vx * W.shove * k, sz = vz * W.shove * k;
  if (c.hw.slams) { c.hx += ux * h * k + sx / 2; c.hz += uz * h * k + sz / 2; c.qx += sx; c.qz += sz; }
  else { c.qx -= ux * h * k - sx / 2; c.qz -= uz * h * k - sz / 2; c.hx += sx; c.hz += sz; }
}

function churn(game, x, z, a, i) {
  if (!game.fx) return;
  const s = fxSlot(game.fx, 'scuffs'), k = (i % 2 ? 1 : -1) * CHURN_OFF;
  s.on = true; s.x = x + Math.cos(a) * k; s.z = z - Math.sin(a) * k; s.a = a;
}
const CHURN_OFF = 0.15;

function marks(c) {
  const lag = TUNE.ladder.loop.lag;
  c.hx = c.cx + Math.sin(c.a) * c.r; c.hz = c.cz + Math.cos(c.a) * c.r;
  c.qx = c.cx + Math.sin(c.a - c.dir * lag) * c.r; c.qz = c.cz + Math.cos(c.a - c.dir * lag) * c.r;
}

function after(game, c, dt) {
  const L = TUNE.ladder, o = c.owner, q = c.dog;
  if (!o || !game.cast.includes(o) || o.downT > 0) return false;
  if ((c.shoutT -= dt) <= 0) { c.shoutT = L.barkEvery; game.events.push('romp:shout'); cue(o, 'shout'); }
  const g = o.goal && o.goal.chase ? o.goal : (o.goal = { chase: true, x: q.x, z: q.z, speed: L.jog, stop: 0, face: null });
  o.pause = false;
  if (c.t < c.grabAt) { g.x = q.x; g.z = q.z; return false; }
  if (c.phase === 'pant' || c.phase === 'close' || c.phase === 'wrestle' || c.peanut) { g.x = q.x; g.z = q.z; }
  else {
    if (!Number.isFinite(c.ix)) {
      const aq = c.a - c.dir * L.loop.lag + c.dir * AHEAD;
      c.ix = c.cx + Math.sin(aq) * c.r; c.iz = c.cz + Math.cos(aq) * c.r;
    }
    g.x = c.ix; g.z = c.iz;
  }
  if (Math.hypot(o.x - q.x, o.z - q.z) > L.grab) return false;
  endChase(game, 'grab');
  return true;
}

function bowl(game, c) {
  const L = TUNE.ladder, d = game.dog, q = c.dog, cast = game.cast, o = game.owner;
  if (o && !(o.bowledT > 0) && !o.inBed && !o.couch && (Math.hypot(o.x - d.x, o.z - d.z) <= (o.r || TUNE.body.r) + (d.r || TUNE.body.r) + L.bowl ||
    Math.hypot(o.x - q.x, o.z - q.z) <= (o.r || TUNE.body.r) + q.r + L.bowl)) bowlYou(game, q);
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (p === c.owner || !onLadder(p) || p.downT > 0 || p.leaving) continue;
    if (Math.hypot(p.x - d.x, p.z - d.z) <= p.r + (d.r || TUNE.body.r) + L.bowl) knockFlat(game, p, d);
    else if (Math.hypot(p.x - q.x, p.z - q.z) <= p.r + q.r + L.bowl) knockFlat(game, p, q);
  }
}

export function bowlYou(game, by) {
  const o = game.owner, T = TUNE.ladder.youDown;
  if (!o || o.bowledT > 0) return false;
  o.bowledT = T; o.dizzy = Math.max(o.dizzy || 0, 1); o.vx = o.vz = 0;
  if (by) o.heading = Math.atan2(by.x - o.x, by.z - o.z);
  if (game.asPeanut) o.staggerT = Math.max(o.staggerT || 0, T);
  game.events.push('bowled');
  burstBags(game, o.heading);
  return true;
}

export function endChase(game, how) {
  const c = game.ladder && game.ladder.chase;
  if (!c) return;
  const q = c.dog, d = game.dog, o = c.owner;
  unwrestle(game, c);
  game.ladder.chase = null;
  c.how = how;
  q.state = 'trot'; q.romp = null; q.roamT = 0;
  q.leaveT = Math.max(q.leaveT || 0, TUNE.park.letGo);
  q.keepOff = TUNE.park.dogClear;
  if (o && o.goal && o.goal.chase) o.goal = null;
  if (how === 'grab' && c.peanut && game.parkChaosOn) {
    game.events.push('romp:grab');
  } else if (how === 'grab') {
    q.onLead = true;
    game.events.push('romp:grab');
    if (o && game.cast.includes(o)) leavePark(game, o, wayOut(game, o.x, o.z));
  }
  d.romp = null;
  if (d.state === 'romp') go(d, next(d), game);
  game.events.push('romp:end');
}

function romping(game, q, dt) {
  const c = game.ladder && game.ladder.chase, her = game.dog;
  if (!c || c.dog !== q) { q.state = 'trot'; q.romp = null; return; }
  q.romp = c.phase;
  let wx = 0, wz = 0;
  const wp = c.phase === 'wrestle' ? c.w.phase : null, going = c.phase === 'run' || c.phase === 'close' || wp === 'chase';
  if (going || wp) {
    const dx = c.qx - q.x, dz = c.qz - q.z, d = Math.hypot(dx, dz);
    const sp = Math.min(TUNE.dogMax, going ? (wp ? TUNE.wrestle.run : TUNE.ladder.loop.speed) + 3 * d : TUNE.wrestle.snap * d);
    if (d > 1e-6) { wx = dx / d * sp; wz = dz / d * sp; }
  }
  const x0 = q.x, z0 = q.z;
  q.vx = ease(q.vx, wx, ROMP_RATE, dt); q.vz = ease(q.vz, wz, ROMP_RATE, dt);
  slideOn(q, q.vx * dt, q.vz * dt, q.r, game.solidRects);
  q.vx = (q.x - x0) / dt; q.vz = (q.z - z0) / dt;
  if (wp === 'roll') q.heading = wrap(q.heading - TUNE.wrestle.spin * dt);
  else if (going && Math.hypot(q.vx, q.vz) > TUNE.dogs.moving) q.heading = turn(q.heading, Math.atan2(q.vx, q.vz), dt);
  else q.heading = turn(q.heading, Math.atan2(her.x - q.x, her.z - q.z), dt);
}

export function keepGap(game) {
  const c = game.ladder && game.ladder.chase, dogs = game.parkDogs, d = game.dog;
  if (c) apart(game, c.dog, d, c.phase === 'close' || c.phase === 'wrestle' ? TUNE.wrestle.floor : TUNE.ladder.gap);
  if (dogs && d) for (let i = 0; i < dogs.length; i++) if (!dogs[i].onLead && !dogs[i].fence && (!c || dogs[i] !== c.dog)) apart(game, dogs[i], d, TUNE.park.offFloor);
}
function apart(game, q, d, G) {
  for (let i = 0; i < 6; i++) {
    let gx = q.x - d.x, gz = q.z - d.z, g = Math.hypot(gx, gz);
    if (g >= G) return;
    if (g < 1e-6) { gx = Math.sin(q.heading || 0); gz = Math.cos(q.heading || 0); g = 1; } else { gx /= g; gz /= g; }
    const want = G - Math.hypot(q.x - d.x, q.z - d.z) + 1e-3;
    slideOn(q, gx * want, gz * want, q.r, game.solidRects);
    const left = G - Math.hypot(q.x - d.x, q.z - d.z) + 1e-3;
    if (left > 0) { const [x, z] = slide(d.x, d.z, -gx * left, -gz * left, TUNE.body.r, herRects(game, d)); d.x = x; d.z = z; }
  }
}

const PARK_RECTS = new WeakMap();
function parkRects(game) {
  const all = game.solidRects || [], p = game.street.park;
  let rs = PARK_RECTS.get(all);
  if (!rs) {
    rs = all.filter(q => q[2] > p[0] - ROOM && q[0] < p[2] + ROOM && q[3] > p[1] - ROOM && q[1] < p[3] + ROOM);
    PARK_RECTS.set(all, rs);
  }
  return rs;
}

function middle(game, x, z, rand) {
  const O = TUNE.ladder.loop, rs = [O.r, (O.r + O.rMin) / 2, O.rMin], a0 = rand() * 2 * Math.PI;
  for (const r of rs) if (fits(game, x, z, r)) return [x, z, r];
  for (const k of AROUND) for (let j = 0; j < 8; j++) {
    const a = a0 + j * Math.PI / 4, px = x + Math.sin(a) * k, pz = z + Math.cos(a) * k;
    for (const r of rs) if (fits(game, px, pz, r)) return [px, pz, r];
  }
  return [x, z, O.rMin];
}
const NEAR_LOOP = [];
function fits(game, x, z, r) {
  const p = game.street.park, sand = game.street.playground, all = parkRects(game), rects = NEAR_LOOP, m = r + ROOM;
  if (!(x - r > p[0] + 1 && x + r < p[2] - 1 && z - r > p[1] + 1 && z + r < p[3] - 1)) return false;
  rects.length = 0;
  for (let j = 0; j < all.length; j++) { const q = all[j]; if (q[2] > x - m && q[0] < x + m && q[3] > z - m && q[1] < z + m) rects.push(q); }
  for (let i = 0; i < RING; i++) {
    const px = x + Math.sin(i * 2 * Math.PI / RING) * r, pz = z + Math.cos(i * 2 * Math.PI / RING) * r;
    if (sand && px > sand[0] - ROOM && px < sand[2] + ROOM && pz > sand[1] - ROOM && pz < sand[3] + ROOM) return false;
    for (let j = 0; j < rects.length; j++) {
      const q = rects[j];
      if (px > q[0] - ROOM && px < q[2] + ROOM && pz > q[1] - ROOM && pz < q[3] + ROOM) return false;
    }
  }
  return true;
}
