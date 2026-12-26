import { easeAngle } from '../ease.js?v=0da81a3';
import { STOP, ACCEL, go, move, tune, wrap } from './core.js?v=0da81a3';
import { pulledOff, calmNear } from './social.js?v=0da81a3';
import { alongside, closeBy } from './everyday.js?v=0da81a3';
import { inRect } from '../geom.js?v=0da81a3';
import { atHome } from '../withher.js?v=0da81a3';
import { indoorsAt } from './needs.js?v=0da81a3';

const AUTO = new Set(['follow', 'roam', 'loose', 'plant']);
const PICKED = new Set(['lunge', 'jump', 'eat', 'brace', 'chew', 'dig', 'wreck', 'lap', 'sniff', 'lookback', 'pflop', 'pdrink']);
const WANT = [0, 0], STILL = [0, 0], NONE = { x: 0, z: 0 }, SEAT = { x: 0, z: 0 };
const PUSHED = 0.05;
const LEG = 0.45;

export const states = {
  steer: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.mark = null; dog.strain = false; },
    step(dog, ctx, dt) {
      const s = ctx.steer || NONE, A = tune(ctx).asPeanut, len = Math.hypot(s.x, s.z);
      dog.letGo = len > PUSHED || dog.sprinting ? 0 : (dog.letGo || 0) + dt;
      if (dog.collar || (dog.onLead && dog.letGo >= A.leadBack - 1e-9)) {
        if (!dog.tagging) { dog.tagging = true; dog.ahead = null; }
        move(dog, ctx, dt, dog.collar && ctx.daily ? closeBy(dog, ctx, dt) : alongside(dog, ctx, dt), ACCEL);
        return;
      }
      dog.tagging = false;
      const carried = ctx.asPeanut && ctx.asPeanut.carry, drag = carried && carried.what === 'box' ? tune(ctx).daily.box.dragK : 1;
      const top = (dog.sprinting ? A.sprintRun : dog.wonT > 0 ? A.wonRun : A.run) * drag;
      if (len > PUSHED) { WANT[0] = s.x * top; WANT[1] = s.z * top; }
      else if (dog.sprinting) { WANT[0] = Math.sin(dog.heading) * top; WANT[1] = Math.cos(dog.heading) * top; }
      else { WANT[0] = 0; WANT[1] = 0; }
      move(dog, ctx, dt, WANT, len > PUSHED || dog.sprinting ? (dog.sprinting ? A.sprintAccel : A.accel) : STOP);
      if (len > PUSHED) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(s.x, s.z), 8, dt));
    },
  },
  brace: {
    enter(dog) { dog.path = null; dog.urge = null; dog.braceX = dog.x; dog.braceZ = dog.z; },
    step(dog, ctx, dt, ev) {
      const A = tune(ctx).asPeanut;
      if (!dog.onLead || Math.hypot(dog.x - dog.braceX, dog.z - dog.braceZ) > A.plantSlip || dog.stateT >= A.plantMax) {
        ev.push('slipped');
        return go(dog, 'steer', ctx);
      }
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  proll: {
    enter(dog) { dog.path = null; dog.urge = null; dog.vx = 0; dog.vz = 0; },
    step(dog, ctx, dt) {
      const T = tune(ctx);
      if (dog.stateT >= T.asPeanut.roll - 1e-9) {
        if (dog.trick === 'roll') dog.trick = 'rolled';
        return go(dog, 'steer', ctx);
      }
      if (!dog.trick) dog.wind += T.grass.roll;
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  grab: {
    enter(dog) { dog.path = null; dog.urge = null; },
    step(dog, ctx, dt) {
      const A = tune(ctx).asPeanut, o = ctx.owner, lead = dog.grabbing === 'lead', m = ctx.match;
      const over = lead && !dog.nip ? !(m && m.kind === 'lead' && m.player === 'her') || !dog.onLead
        : dog.stateT >= (dog.frenzy ? A.frenzyGrab : A.grabFor) - 1e-9;
      if (over || !o) return letGo(dog, ctx);
      const dx = o.x - dog.x, dz = o.z - dog.z, d = Math.hypot(dx, dz);
      if (!lead && d > LEG + 0.05) { WANT[0] = dx / d * Math.min(A.run, 3 * (d - LEG)); WANT[1] = dz / d * Math.min(A.run, 3 * (d - LEG)); }
      else { WANT[0] = 0; WANT[1] = 0; }
      move(dog, ctx, dt, WANT, WANT[0] || WANT[1] ? ACCEL : STOP);
      if (d > 1e-6) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(dx, dz), 10, dt));
    },
  },
  clipped: {
    enter(dog) { dog.path = null; dog.urge = null; dog.strain = false; },
    step(dog, ctx, dt) {
      const F = tune(ctx).leadFeel, o = ctx.owner;
      if (dog.stateT >= F.clipHold - 1e-9 || !o) return go(dog, 'steer', ctx);
      const dx = o.x - dog.x, dz = o.z - dog.z, d = Math.hypot(dx, dz), v = Math.min(F.clipIn, 4 * Math.max(0, d - F.clipAt));
      WANT[0] = d > 1e-6 ? dx / d * v : 0; WANT[1] = d > 1e-6 ? dz / d * v : 0;
      move(dog, ctx, dt, WANT, v > 0 ? ACCEL : STOP);
      if (d > 1e-6) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(dx, dz), 10, dt));
    },
  },
  bedJump: {
    enter(dog) { dog.path = null; dog.urge = null; dog.wiggling = true; },
    step(dog, ctx, dt) {
      const A = tune(ctx).asPeanut, bed = ctx.owner && ctx.owner.bed;
      if (dog.stateT >= (dog.bedFor || A.onBed) - 1e-9) { dog.wiggling = false; dog.bedFor = 0; return go(dog, 'steer', ctx); }
      move(dog, ctx, dt, STILL, STOP);
      if (bed) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(bed.x - dog.x, bed.z - dog.z), 10, dt));
    },
  },
  scoff: {
    enter(dog) { dog.path = null; dog.urge = null; },
    step(dog, ctx, dt) {
      if (dog.stateT >= tune(ctx).asPeanut.scoff - 1e-9) return go(dog, 'steer', ctx);
      move(dog, ctx, dt, STILL, STOP);
      const at = dog.scrapsAt;
      if (at) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(at[0] - dog.x, at[1] - dog.z), 10, dt));
    },
  },
  chew: {
    enter(dog) { dog.path = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const T = tune(ctx), A = T.asPeanut, box = dog.chewing === 'box', shred = box || dog.chewing === 'cushion';
      if (dog.stateT >= (box ? T.daily.box.shredFor : shred ? A.shredFor : A.chewFor) - 1e-9) { ev.push(shred ? 'shredded' : 'chewed'); return go(dog, 'steer', ctx); }
      move(dog, ctx, dt, STILL, STOP);
      const at = dog.chewAt;
      if (at) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(at[0] - dog.x, at[1] - dog.z) + Math.PI / 2, 6, dt));
    },
  },
  dig: {
    enter(dog) { dog.path = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const A = tune(ctx).asPeanut, bury = !!dog.burying;
      if (dog.stateT >= (bury ? A.buryFor : A.digFor) - 1e-9) { ev.push(bury ? 'buried' : 'dug'); return go(dog, 'steer', ctx); }
      dog.wind += A.digWind;
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  crash: {
    enter(dog) { dog.path = null; dog.urge = null; dog.wiggling = true; },
    step(dog, ctx, dt) {
      const A = tune(ctx).asPeanut, m = dog.mark;
      if (dog.stateT >= A.crashFor - 1e-9 || !m) { dog.wiggling = false; dog.mark = null; return go(dog, 'steer', ctx); }
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(m.x - dog.x, m.z - dog.z), 10, dt));
    },
  },
  pflop: {
    enter(dog) { dog.path = null; dog.urge = null; },
    step(dog, ctx, dt) {
      if (dog.stateT >= tune(ctx).daily.hot.flopFor - 1e-9) return go(dog, 'steer', ctx);
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  snooze: {
    enter(dog) { dog.path = null; dog.urge = null; dog.vx = 0; dog.vz = 0; },
    step(dog, ctx, dt) {
      if (!ctx.fading) return go(dog, 'steer', ctx);
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  hop: {
    enter(dog) { dog.path = null; dog.urge = null; dog.vx = 0; dog.vz = 0; },
    step(dog, ctx, dt) {
      const h = dog.hop, T = tune(ctx).asPeanut.pen;
      if (!h) { dog.up = 0; return go(dog, 'steer', ctx); }
      h.t = Math.min(T.hopFor, h.t + dt);
      const k = h.t / T.hopFor;
      dog.x = h.x0 + (h.x1 - h.x0) * k; dog.z = h.z0 + (h.z1 - h.z0) * k; dog.vx = 0; dog.vz = 0;
      dog.up = h.up0 + (h.up1 - h.up0) * k + T.arc * 4 * k * (1 - k);
      if (h.x1 !== h.x0 || h.z1 !== h.z0) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(h.x1 - h.x0, h.z1 - h.z0), 12, dt));
      if (k >= 1 - 1e-9) { dog.up = h.up1; go(dog, h.then, ctx); }
    },
  },
  perch: {
    enter(dog) { dog.path = null; dog.urge = null; dog.vx = 0; dog.vz = 0; },
    step(dog, ctx, dt) {
      const s = ctx.steer || NONE;
      dog.vx = 0; dog.vz = 0;
      if (Math.hypot(s.x, s.z) > PUSHED) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(s.x, s.z), 8, dt));
    },
  },
  pdrink: {
    enter(dog) { dog.path = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const w = dog.drinking;
      if (!w) return go(dog, 'steer', ctx);
      if (dog.stateT >= w.secs - 1e-9) { dog.drinking = null; ev.push('drank'); return go(dog, 'steer', ctx); }
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(w.x - dog.x, w.z - dog.z), 8, dt));
    },
  },
  wreck: {
    enter(dog) { dog.path = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const w = dog.wrecking;
      if (!w) return go(dog, 'steer', ctx);
      if (dog.stateT >= w.secs - 1e-9) { ev.push(w.clean ? 'hopped' : 'wrecked'); return go(dog, 'steer', ctx); }
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(w.x - dog.x, w.z - dog.z), 8, dt));
    },
  },
};

export const following = dog => !!dog.player && dog.state === 'steer' && !!dog.tagging;

export { atHome };

export function bedSide(ctx, x, z) {
  return inRect(x, z, ctx.world.rooms.laundry) || (atHome(ctx, x, z) && !indoorsAt(ctx, x, z));
}

export function playerFeed(dog, ctx) {
  const m = ctx.meal;
  m.down = true; m.left = 1;
  m.which = (ctx.feed && ctx.feed.which) || 'breakfast';
  return 'feeding';
}

export function letGo(dog, ctx) {
  dog.grabbing = null; dog.nip = false;
  go(dog, 'steer', ctx);
}

export function beforePlayer(dog, ctx, dt) {
  const A = tune(ctx).asPeanut, s = ctx.steer || NONE;
  if (dog.wonT > 0) dog.wonT = Math.max(0, dog.wonT - dt);
  if (AUTO.has(dog.state)) return go(dog, 'steer', ctx);
  if (!PICKED.has(dog.state)) return;
  const limit = dog.state === 'lunge' ? A.lungeFor : dog.state === 'jump' ? A.jumpFor : Infinity;
  const lap = dog.state === 'lap' && dog.thing && dog.thing.at;
  if (lap) { SEAT.x = dog.thing.lx; SEAT.z = dog.thing.lz; }
  const m = lap ? SEAT : dog.mark, len = Math.hypot(s.x, s.z), r = m ? Math.hypot(m.x - dog.x, m.z - dog.z) : 0;
  const away = !m || r < 1e-6 || (s.x * (m.x - dog.x) + s.z * (m.z - dog.z)) / (r * Math.max(len, 1e-6)) < 0.3;
  if (dog.stateT >= limit || (dog.stateT >= (lap ? A.wants.lapStay : A.commit) && len > A.push && away)) {
    dog.mark = null; dog.strain = false;
    go(dog, 'steer', ctx);
  }
}

export function heaveOf(dog, ctx) {
  const A = tune(ctx).asPeanut;
  if (ctx.match) return 0;
  if (dog.wonT > 0) return A.wonPull;
  if (dog.state === 'proll') return A.rollHold;
  if (dog.state === 'brace') return A.brace;
  return (dog.bar || 0) * A.barPull;
}

export function reelK(dog) {
  if (dog.wonT > 0 || dog.state === 'proll') return 0;
  return 1 - (dog.bar || 0);
}

export function handTreat(dog, ctx) {
  const o = ctx.owner;
  if (!(ctx.pouch > 0)) return 'empty';
  if (dog.state === 'proll') return 'rolling';
  if (o && Math.hypot(dog.x - o.x, dog.z - o.z) > tune(ctx).asPeanut.handReach + 0.2) return 'far';
  ctx.pouch--;
  pulledOff(dog, ctx);
  calmNear(dog, ctx);
  dog.strain = false; dog.grabbing = null;
  go(dog, 'munch', ctx);
  return 'munch';
}
