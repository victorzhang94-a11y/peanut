import { easeAngle } from '../ease.js?v=0da81a3';
import { inRect } from '../geom.js?v=0da81a3';
import { herRects, walkClear } from '../route.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';
import { move, go, next, tune, wrap, ACCEL, STOP } from './core.js?v=0da81a3';
import { atHome } from './player.js?v=0da81a3';

const STILL = [0, 0], _want = [0, 0];
const STOOD = new WeakMap();

function openAt(ctx, x, z) {
  const pool = ctx.world.rooms.pool_area;
  return atHome(ctx, x, z) && !(pool && inRect(x, z, pool));
}

function faceYou(dog, o, dt) {
  if (Math.hypot(o.x - dog.x, o.z - dog.z) > 1e-3) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(o.x - dog.x, o.z - dog.z), 10, dt));
}

export const states = {
  keep: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; STOOD.set(dog, 0); },
    exit(dog) { if (dog.gesture && dog.gesture.kind === 'bow') dog.gesture = null; STOOD.delete(dog); },
    step(dog, ctx, dt) {
      if (dog.holds !== 'sock' || dog.frenzy || dog.onLead || dog.loose) return go(dog, next(dog), ctx);
      const K = tune(ctx).ownerDay.sock, o = ctx.owner, ax = dog.x - o.x, az = dog.z - o.z;
      if (Math.hypot(ax, az) < K.dodge) {
        const a0 = Math.atan2(ax, az), rects = herRects(ctx, dog), g = TUNE.body.r;
        for (const turn of K.turns) {
          const ux = Math.sin(a0 + turn), uz = Math.cos(a0 + turn), x = dog.x + ux * K.open, z = dog.z + uz * K.open;
          if (!openAt(ctx, x, z) || !walkClear(dog.x, dog.z, x, z, rects, g)) continue;
          _want[0] = ux * K.run; _want[1] = uz * K.run;
          STOOD.set(dog, 0);
          return move(dog, ctx, dt, _want, ACCEL);
        }
      }
      move(dog, ctx, dt, STILL, STOP);
      faceYou(dog, o, dt);
      const still = (STOOD.get(dog) || 0) + dt;
      if (still >= K.bowEvery - 1e-9 && !dog.gesture) {
        dog.gesture = { kind: 'bow', t: 0, dur: tune(ctx).react.cues.bow };
        STOOD.set(dog, 0);
      } else STOOD.set(dog, still);
    },
  },
};
