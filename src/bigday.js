import { go } from './peanut/core.js?v=49f6089';
import { following } from './peanut/player.js?v=49f6089';
import { slideOn } from './geom.js?v=49f6089';
import { callSpots } from './calls.js?v=49f6089';
import { herRects } from './route.js?v=49f6089';
import { stepSpot } from './visitor.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

export function createBigDay(game) {
  if (!game.daily) return null;
  const rat = game.daily.event === 'rat' ? { phase: 'due', x: 0, z: 0, y: 0, t: 0, runs: 0, lostT: 0, rest: 0, wp: 0, leaving: false, slipT: 0 } : null;
  return { box: { state: 'due', x: 0, z: 0, shredT: 0, carried: false }, confetti: [], rat };
}

const boxOf = P => P.chaos && P.chaos.items.find(q => q.id === 'box');

function open(game, x, z) {
  const R = TUNE.body.r;
  for (const r of herRects(game, game.dog)) {
    if (Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3])) < R - 1e-6) return false;
  }
  return true;
}

function placeFor(game) {
  const B = TUNE.daily.box, d = game.dog, clear = TUNE.body.r * 2 + B.gap, s = stepSpot(game, B.side);
  if (Math.hypot(s[0] - d.x, s[1] - d.z) >= clear) return s;
  for (let i = 0; i < B.angles; i++) {
    const a = Math.PI + i * (Math.PI * 2 / B.angles), x = d.x + Math.sin(a) * clear, z = d.z + Math.cos(a) * clear;
    if (open(game, x, z)) return [x, z];
  }
  return s;
}

export function stepBigDay(game, P, dt) {
  const b = P.bigDay, D = game.daily;
  if (!b || !D) return;
  if (D.event === 'rat') return stepRat(game, P, b.rat, dt);
  if (D.event !== 'parcel') return;
  const it = boxOf(P), box = b.box, d = game.dog, B = TUNE.daily.box;
  if (!it) return;
  if (box.state === 'due') {
    if (clockHours(game.day) < B.at - 1e-9) return;
    const [x, z] = placeFor(game);
    it.x = x; it.z = z; it.home[0] = x; it.home[1] = z; it.state = 'lying';
    box.state = 'step'; box.x = x; box.z = z;
    P.ev.push('box:left');
    return;
  }
  if (box.state === 'shredded') return;
  const mine = P.carry === it;
  if (mine && !box.carried) P.ev.push('box:drag');
  box.carried = mine;
  if (!mine && d.state === 'chew' && d.chewing === 'box') go(d, 'steer', game);
  if (mine && d.sprinting) d.sprinting = false;
  box.shredT = mine && d.state === 'chew' && d.chewing === 'box' ? d.stateT : 0;
  if (mine && game.events.includes('shredded') && d.chewing === 'box') return shred(game, P, b, it);
  box.x = it.x; box.z = it.z;
  if (!mine && it.state === 'lying') box.state = Math.hypot(it.x - it.home[0], it.z - it.home[1]) < 1e-6 ? 'step' : 'moved';
}

function shred(game, P, b, it) {
  const d = game.dog, B = TUNE.daily.box, C = P.chaos, n = B.confetti;
  b.confetti.length = 0;
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, r = B.spread[0] + (B.spread[1] - B.spread[0]) * ((i * B.golden) % 1);
    b.confetti.push({ x: d.x + Math.sin(a) * r, z: d.z + Math.cos(a) * r, a });
  }
  it.state = 'gone'; it.counted = true; P.carry = null;
  b.box.state = 'shredded'; b.box.carried = false; b.box.shredT = 0; b.box.x = d.x; b.box.z = d.z;
  C.boxed++;
  P.ev.push('box:shred');
}

export function leaveBigDay(game, P) {
  const b = P && P.bigDay;
  if (b && b.rat && b.rat.phase !== 'due') { b.rat.phase = 'gone'; b.rat.y = 0; }
  if (!b || b.box.state === 'due' || b.box.state === 'shredded') return;
  const it = boxOf(P), d = game.dog;
  if (!it) return;
  if (d.state === 'chew' && d.chewing === 'box') go(d, 'steer', game);
  b.box.shredT = 0; b.box.carried = false;
  if (P.carry === it) {
    P.carry = null; it.state = 'lying'; it.x = d.x; it.z = d.z;
    b.box.state = 'moved'; b.box.x = d.x; b.box.z = d.z;
  }
}


const TOP = () => TUNE.fence.h + TUNE.fence.cap;

function inYard(game, x, z, m) {
  const rooms = game.world.rooms;
  for (const r of [rooms.rear_yard, rooms.pool_pad]) if (x >= r[0] + m && x <= r[2] - m && z >= r[1] + m && z <= r[3] - m) return true;
  return false;
}
function toYard(game, p, m) {
  if (inYard(game, p[0], p[1], m)) return;
  const rooms = game.world.rooms;
  let best = null, bd = Infinity;
  for (const r of [rooms.rear_yard, rooms.pool_pad]) {
    const x = Math.min(Math.max(p[0], r[0] + m), r[2] - m), z = Math.min(Math.max(p[1], r[1] + m), r[3] - m), e = Math.hypot(x - p[0], z - p[1]);
    if (e < bd) { bd = e; best = [x, z]; }
  }
  p[0] = best[0]; p[1] = best[1];
}
function ratFree(game, x, z) {
  const m = TUNE.daily.rat.r;
  if (!inYard(game, x, z, m)) return false;
  for (const q of game.solidRects) if (Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3])) < m - 1e-6) return false;
  return true;
}

function stepRat(game, P, r, dt) {
  const R = TUNE.daily.rat, f = callSpots(game.world).fence, h = clockHours(game.day);
  if (!r || game.day.ended) return;
  if (r.phase === 'due' || r.phase === 'gone') {
    const passed = R.at.filter(a => h >= a - 1e-9).length;
    if (r.runs > passed) r.runs = passed;
    if (r.runs >= passed || h >= TUNE.day.end) return;
    Object.assign(r, { phase: 'fence', runs: passed, x: f.x0, z: f.z, y: TOP(), t: 0, lostT: 0, wp: 0, leaving: false, slipT: 0 });
    P.ev.push('rat:on');
    return;
  }
  r.t += dt;
  if (r.phase === 'fence') {
    r.x = Math.min(R.dropX, r.x + R.fenceSpeed * dt);
    if (r.x >= R.dropX - 1e-9) { r.phase = 'down'; r.t = 0; P.ev.push('rat:down'); }
    return;
  }
  if (r.phase === 'down') {
    const k = Math.min(1, r.t / R.dropFor);
    r.z = f.z - R.land * k; r.y = TOP() * (1 - k);
    if (k >= 1) { r.phase = 'run'; r.t = 0; r.y = 0; }
    return;
  }
  runRat(game, P, r, dt, R, f);
}

function runRat(game, P, r, dt, R, f) {
  const d = game.dog;
  let dist = Math.hypot(r.x - d.x, r.z - d.z);
  r.lostT = dist > R.lose ? r.lostT + dt : 0;
  if (!r.leaving && (r.t >= R.runFor || r.lostT >= R.loseFor)) { r.leaving = true; r.slipT = 0; }
  if (r.leaving) {
    r.slipT += dt;
    if (r.z >= f.z - R.foot - R.r || r.slipT >= R.slip) {
      r.phase = 'gone'; r.z = f.z; r.t = 0; P.ev.push('rat:gone');
      return;
    }
  }
  const wp = R.loop[r.wp % R.loop.length];
  if (!r.leaving && dist >= R.flee && Math.hypot(wp[0] - r.x, wp[1] - r.z) < R.look) r.wp = (r.wp + 1) % R.loop.length;
  const goal = r.leaving ? [r.x, f.z] : R.loop[r.wp];
  let best = null, bs = -Infinity;
  for (let i = 0; i < R.dirs; i++) {
    const a = i * Math.PI * 2 / R.dirs, dx = Math.sin(a), dz = Math.cos(a), x = r.x + dx * R.look, z = r.z + dz * R.look;
    if (!ratFree(game, x, z)) continue;
    const g = Math.hypot(x - goal[0], z - goal[1]);
    const s = r.leaving ? -g : Math.min(Math.hypot(x - d.x, z - d.z), R.flee) - R.pull * g;
    if (s > bs) { bs = s; best = [dx, dz]; }
  }
  const body = { x: r.x, z: r.z }, p = [0, 0];
  if (best) slideOn(body, best[0] * R.runSpeed * dt, best[1] * R.runSpeed * dt, R.r, game.solidRects);
  p[0] = body.x; p[1] = body.z; toYard(game, p, R.r);
  dist = Math.hypot(p[0] - d.x, p[1] - d.z);
  if (dist < R.keep) {
    const ux = dist > 1e-6 ? (p[0] - d.x) / dist : 1, uz = dist > 1e-6 ? (p[1] - d.z) / dist : 0;
    body.x = p[0]; body.z = p[1];
    slideOn(body, ux * (R.keep - dist), uz * (R.keep - dist), R.r, game.solidRects);
    p[0] = body.x; p[1] = body.z; toYard(game, p, R.r);
    if (Math.hypot(p[0] - d.x, p[1] - d.z) < R.keep - 1e-9) hop(game, d, r, p, R);
  }
  r.x = p[0]; r.z = p[1];
  chaseRat(game, P, r, dt, R);
}

function hop(game, d, r, p, R) {
  let best = null, bd = Infinity;
  for (let k = 0; k < R.hopTries && !best; k++) {
    const rad = R.keep + R.hopGap + k * R.hopStep;
    for (let i = 0; i < R.dirs; i++) {
      const a = i * Math.PI * 2 / R.dirs, x = d.x + Math.sin(a) * rad, z = d.z + Math.cos(a) * rad;
      if (!ratFree(game, x, z)) continue;
      const e = Math.hypot(x - r.x, z - r.z);
      if (e < bd) { bd = e; best = [x, z]; }
    }
  }
  if (best) { p[0] = best[0]; p[1] = best[1]; }
}

function chaseRat(game, P, r, dt, R) {
  const d = game.dog, A = TUNE.asPeanut, sp = Math.hypot(d.vx, d.vz), s = game.steer, C = P.chaos;
  if (r.rest > 0) r.rest = Math.max(0, r.rest - dt);
  if (r.rest > 0 || !C || d.frenzy || following(d) || sp < A.chaseSpeed || d.state !== 'steer' || !s || Math.hypot(s.x, s.z) <= R.stick) return;
  const dx = r.x - d.x, dz = r.z - d.z, k = Math.hypot(dx, dz);
  if (k > R.chase || (d.vx * dx + d.vz * dz) / (sp * k) <= R.aim) return;
  r.rest = A.chaseRest;
  if (P.bigs.rat > 0) C.chased++;
  P.ev.push('chased:rat');
}


export function bigDayHooks(game, params) {
  const P = game.asPeanut, b = P && P.bigDay, it = P && boxOf(P);
  if (!b || !it || params.get('box') !== 'shredded' || b.box.state === 'shredded') return;
  const [x, z] = placeFor(game);
  it.x = x; it.z = z; it.home[0] = x; it.home[1] = z; it.state = 'lying';
  P.carry = it;
  shred(game, P, b, it);
  P.ev.length = 0;
}
