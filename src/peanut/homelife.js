import { easeAngle } from '../ease.js?v=0da81a3';
import { ACCEL, STOP, go, next, seek, move, tune, wrap } from './core.js?v=0da81a3';
import { cooking } from '../cook.js?v=0da81a3';
import { gaming, nudgeAt } from '../couchgame.js?v=0da81a3';
import { cue } from '../react.js?v=0da81a3';
import { seated, feetAt, greetAt } from '../heraround.js?v=0da81a3';
import { powerOut, sticks } from '../powercut.js?v=0da81a3';
import { couchFront } from '../owner.js?v=0da81a3';
import { onToilet, waitAt } from '../toilet.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

const AT = () => TUNE.ownerDay.around.at;
const STILL = [0, 0];
const MOVING = 0.05;
const FRONTS = new WeakMap();

function frontOf(seat) {
  let f = FRONTS.get(seat);
  if (!f) FRONTS.set(seat, f = couchFront(seat));
  return f;
}

function look(dog, x, z, dt) {
  if (Math.hypot(x - dog.x, z - dog.z) > 1e-3) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(x - dog.x, z - dog.z), 10, dt));
}

export const states = {
  yap: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.yap = { there: false, t: 0, bark: 0 }; dog.yapRest = false; dog.yapOf = null; },
    exit(dog) { dog.yap = null; dog.yapRest = false; dog.yapAt = null; dog.yapOf = null; },
    step(dog, ctx, dt, ev) {
      const alarm = dog.yapOf === 'alarm', A = ctx.world && ctx.world.smokeAlarm, v = alarm ? A : ctx.vac;
      const Y = tune(ctx).ownerDay.house.yap, y = dog.yap, at = dog.yapAt;
      const on = alarm ? !!A && !!ctx.stove && ctx.stove.alarm : !!v && v.stuck;
      if (!on || !at || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.player) return go(dog, next(dog), ctx);
      if (!y.there) {
        if (Math.hypot(at[0] - dog.x, at[1] - dog.z) <= AT()) y.there = true;
        else {
          const want = seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot);
          if (!want) return go(dog, next(dog), ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
      }
      move(dog, ctx, dt, STILL, STOP);
      look(dog, v.x, v.z, dt);
      y.t += dt;
      if (dog.yapRest) {
        if (y.t >= Y.rest - 1e-9) { dog.yapRest = false; y.t = 0; y.bark = 0; }
        return;
      }
      if (alarm) {
        if ((y.bark -= dt) <= 1e-9) { y.bark = Y.alarmEvery; ev.push('yap:alarm'); }
        return;
      }
      if (y.t >= Y.bout - 1e-9) { dog.yapRest = true; y.t = 0; return; }
      dog.wind += Y.wind;
      if ((y.bark -= dt) <= 1e-9) { y.bark = Y.every; ev.push('yap:bark'); }
    },
  },
  cookBeg: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.begging = false; },
    exit(dog) { dog.begging = false; dog.begAt = null; },
    step(dog, ctx, dt) {
      const o = ctx.owner, at = dog.begAt;
      if (!at || !cooking(ctx) || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.player) return go(dog, next(dog), ctx);
      if (!dog.begging) {
        if (Math.hypot(at[0] - dog.x, at[1] - dog.z) <= AT()) dog.begging = true;
        else {
          const want = seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot);
          if (!want) return go(dog, next(dog), ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
      }
      move(dog, ctx, dt, STILL, STOP);
      look(dog, o.x, o.z, dt);
    },
  },
  nudge: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.nudging = false; dog.bumpT = 0; },
    exit(dog) { dog.nudging = false; },
    step(dog, ctx, dt, ev) {
      const o = ctx.owner, at = gaming(ctx) ? nudgeAt(ctx) : null;
      if (!at || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.player) return go(dog, next(dog), ctx);
      if (!dog.nudging) {
        if (Math.hypot(at[0] - dog.x, at[1] - dog.z) <= AT()) { dog.nudging = true; ev.push('game:nudge'); }
        else {
          const want = seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot);
          if (!want) return go(dog, next(dog), ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
      }
      move(dog, ctx, dt, STILL, STOP);
      look(dog, o.x, o.z, dt);
      if ((dog.bumpT -= dt) <= 1e-9) { dog.bumpT = tune(ctx).ownerDay.couchGame.bump; cue(dog, 'nose'); }
    },
  },
  doorHi: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.hiT = 0; },
    step(dog, ctx, dt, ev) {
      const o = ctx.owner, G = tune(ctx).ownerDay.around.greet;
      if (!ctx.indoors || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.player) return go(dog, next(dog), ctx);
      if (!dog.wiggling) {
        const at = greetAt(ctx);
        if (Math.hypot(at[0] - dog.x, at[1] - dog.z) > AT()) {
          const want = seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot);
          if (!want) return go(dog, next(dog), ctx);
          move(dog, ctx, dt, want, ACCEL);
          return look(dog, o.x, o.z, dt);
        }
        dog.wiggling = true; dog.hiT = 0;
        ev.push('greet:door');
      }
      move(dog, ctx, dt, STILL, STOP);
      look(dog, o.x, o.z, dt);
      if ((dog.hiT += dt) >= G.wiggleFor - 1e-9) go(dog, next(dog), ctx);
    },
  },
  stare: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.strain = false; cue(dog, 'lockOn'); },
    exit(dog) { dog.lockOn = null; },
    step(dog, ctx, dt) {
      const q = dog.lockOn;
      if (!q || !dog.onLead || dog.loose || dog.frenzy || dog.player || dog.stateT >= tune(ctx).ownerDay.street.cat.stare - 1e-9) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, STILL, STOP);
      look(dog, q.x, q.z, dt);
    },
  },
  shade: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.shading = false; },
    exit(dog) { dog.shading = false; },
    step(dog, ctx, dt) {
      const b = ctx.bench, o = ctx.owner;
      if (!b || !b.lazy || dog.frenzy || dog.player) return go(dog, next(dog), ctx);
      const at = b.leg;
      if (!dog.shading) {
        if (Math.hypot(at[0] - dog.x, at[1] - dog.z) > AT()) {
          const want = seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot);
          if (!want) return go(dog, next(dog), ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
        dog.shading = true;
      }
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, o.heading, 10, dt));
      dog.zoom = Math.max(0, dog.zoom - tune(ctx).parkwalk.benchCalm * dt);
    },
  },
  stick: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.stickSit = false; },
    exit(dog) { dog.stickSit = false; },
    step(dog, ctx, dt) {
      const o = ctx.owner, side = tune(ctx).ownerDay.power.side;
      if (!powerOut(ctx) || !sticks(ctx)) return go(dog, next(dog), ctx);
      const seat = o.couch && o.seat ? frontOf(o.seat) : null, tx = seat ? seat[0] : o.x, tz = seat ? seat[1] : o.z;
      const off = Math.hypot(o.x - dog.x, o.z - dog.z), still = Math.hypot(o.vx || 0, o.vz || 0) <= MOVING;
      if (still && (off <= side || (seat && Math.hypot(tx - dog.x, tz - dog.z) <= AT()))) {
        move(dog, ctx, dt, STILL, STOP);
        look(dog, o.x, o.z, dt);
        dog.stickSit = Math.hypot(dog.vx, dog.vz) <= MOVING;
        return;
      }
      dog.stickSit = false;
      const want = seek(dog, ctx, tx, tz, tune(ctx).dogMax, seat ? 0 : side - AT());
      if (!want) { move(dog, ctx, dt, STILL, STOP); return look(dog, o.x, o.z, dt); }
      move(dog, ctx, dt, want, ACCEL);
    },
  },
  callNap: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt) {
      if (!ctx.work || ctx.work.now !== 'call' || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.carried || dog.player) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  tableLie: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.tableOn = false; },
    exit(dog) { dog.tableOn = false; },
    step(dog, ctx, dt, ev) {
      const at = dog.tableAt, o = ctx.owner;
      if (!at || !cooking(ctx) || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.carried || dog.player) return go(dog, next(dog), ctx);
      if (!dog.tableOn) {
        const far = Math.hypot(at[0] - dog.x, at[1] - dog.z) > AT() && dog.stateT < tune(ctx).ownerDay.later.lieAfter - 1e-9;
        const want = far ? seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot) : null;
        if (want) return move(dog, ctx, dt, want, ACCEL);
        dog.tableOn = true;
        ev.push('later:table');
      }
      move(dog, ctx, dt, STILL, STOP);
      look(dog, o.x, o.z, dt);
    },
  },
  toiletWait: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.toiletSat = false; dog.toiletT = 0; },
    exit(dog) { dog.toiletSat = false; dog.toiletT = 0; },
    step(dog, ctx, dt, ev) {
      if (!onToilet(ctx) || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.carried || dog.player) return go(dog, next(dog), ctx);
      const at = waitAt(ctx.world), him = ctx.helper.p;
      if (!dog.toiletSat) {
        if (Math.hypot(at[0] - dog.x, at[1] - dog.z) > AT()) {
          const want = seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot);
          if (!want) return go(dog, next(dog), ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
        dog.toiletSat = true; dog.toiletT = 0;
        ev.push('toilet:wait');
      }
      move(dog, ctx, dt, STILL, STOP);
      look(dog, him.x, him.z, dt);
      if ((dog.toiletT += dt) >= tune(ctx).toilet.waitFor - 1e-9) go(dog, next(dog), ctx);
    },
  },
  feet: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.feetOn = false; dog.feetT = 0; },
    exit(dog) { dog.feetOn = false; dog.feetHold = false; },
    step(dog, ctx, dt, ev) {
      const o = ctx.owner, F = tune(ctx).ownerDay.around.feet;
      const off = !seated(ctx) || dog.frenzy || dog.loose || dog.onLead || dog.holds || dog.player;
      const held = !!dog.feetHold && !!ctx.work && ctx.work.now === 'meeting';
      if (off || (dog.feetOn && dog.feetT >= F.stay - 1e-9 && !held)) {
        if (dog.feetOn) ev.push('feet:off');
        return go(dog, next(dog), ctx);
      }
      const at = feetAt(ctx);
      if (!dog.feetOn) {
        if (Math.hypot(at[0] - dog.x, at[1] - dog.z) > AT()) {
          const want = seek(dog, ctx, at[0], at[1], tune(ctx).dogTrot);
          if (!want) return go(dog, next(dog), ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
        dog.feetOn = true; dog.feetT = 0;
        ev.push('feet:on');
      }
      dog.feetT += dt;
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, wrap(o.heading + Math.PI / 2), 10, dt));
    },
  },
};
