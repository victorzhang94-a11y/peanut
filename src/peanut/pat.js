import { easeAngle } from '../ease.js?v=f075809';
import { LOOK, walkClear, herRects } from '../route.js?v=f075809';
import { ACCEL, STOP, ARRIVE, go, next, move, toward, tune, wrap } from './core.js?v=f075809';

const FRENZY = new Set(['growl', 'frenzy']);
const BUSY = new Set(['come', 'munch', 'bolt', 'hi', 'lunge', 'jump', 'hello', 'squat', 'roll', 'wait', 'breakfast', 'puzzle', 'hide']);

export const states = {
  pat: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.leanTo = 0; dog.belly = false; },
    step(dog, ctx, dt) {
      const P = tune(ctx).pat, o = ctx.owner, dx = o.x - dog.x, dz = o.z - dog.z, d = Math.hypot(dx, dz);
      const away = (o.vx || 0) * dx + (o.vz || 0) * dz > 0, lasts = dog.belly ? tune(ctx).react.bellyFor : P.seconds;
      if (d > P.reach + (dog.belly ? 0.3 : 0) || away || dog.stateT >= lasts) { dog.leanTo = 0; return done(dog, ctx); }
      dog.zoom = Math.max(0, dog.zoom - P.calm * dt);
      if (dog.belly) { move(dog, ctx, dt, [0, 0], STOP); return; }
      const sidle = d > P.gap && walkClear(dog.x, dog.z, o.x, o.z, herRects(ctx, dog), LOOK);
      const want = sidle ? toward(dog, o, Math.min(tune(ctx).dogTrot, ARRIVE * (d - P.gap))) : [0, 0];
      move(dog, ctx, dt, want, sidle ? ACCEL : STOP);
      const at = Math.atan2(dx, dz), a = at - Math.PI / 2, b = at + Math.PI / 2;
      const side = Math.abs(wrap(a - dog.heading)) <= Math.abs(wrap(b - dog.heading)) ? a : b;
      dog.heading = wrap(easeAngle(dog.heading, side, 10, dt));
      const right = dx * Math.cos(dog.heading) - dz * Math.sin(dog.heading);
      dog.leanTo = right > 0 ? 1 : -1;
    },
  },
  content: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt) {
      const R = tune(ctx).react, o = ctx.owner;
      if (dog.onLead || dog.loose || dog.stateT >= R.contentFor || !o || Math.hypot(o.x - dog.x, o.z - dog.z) > R.contentNear) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, [0, 0], STOP);
    },
  },
};

function done(dog, ctx) {
  const sat = dog.sat;
  dog.sat = -1; dog.belly = false;
  if (sat >= 0) { go(dog, 'sit', ctx); dog.stateT = sat; return; }
  go(dog, !dog.onLead && !dog.loose && !dog.player ? 'content' : next(dog), ctx);
}

export function canPat(dog, ctx) {
  const T = tune(ctx);
  if (dog.state === 'pat') return !dog.belly;
  if (dog.state === 'sleep' || BUSY.has(dog.state) || FRENZY.has(dog.state) || dog.frenzy || dog.zoom >= T.pat.frenzy) return false;
  return !(dog.loose && dog.zoom > T.loose.dodgeZoom);
}

export function actPat(dog, ctx) {
  if (!canPat(dog, ctx)) return false;
  if (dog.state === 'pat') { dog.belly = true; dog.stateT = 0; dog.leanTo = 0; return true; }
  const sat = dog.state === 'sit' ? dog.stateT : -1;
  go(dog, 'pat', ctx);
  dog.sat = sat;
  return true;
}
