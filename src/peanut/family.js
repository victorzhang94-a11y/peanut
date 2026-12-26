import { easeAngle } from '../ease.js?v=0da81a3';
import { ACCEL, STOP, go, next, seek, move, tune, wrap } from './core.js?v=0da81a3';
import { plan, openCell } from '../route.js?v=0da81a3';

const THERE = 0.3;
const GIVE_UP = 4;
const FREE = new Set(['roam', 'follow', 'sit', 'plant', 'watch', 'comeSit', 'wanderIn', 'comeOut', 'ask']);

export const states = {
  join: {
    enter(dog) { dog.path = null; dog.wiggling = false; },
    step(dog, ctx, dt, ev) {
      const c = ctx.chat, T = tune(ctx).chat, at = dog.joinAt;
      if (!c || c.phase !== 'hug' || dog.onLead || dog.loose || dog.frenzy || !at) return done(dog, ctx);
      if (!dog.wiggling) {
        if (Math.hypot(at.x - dog.x, at.z - dog.z) > THERE) {
          const want = dog.stateT < GIVE_UP ? seek(dog, ctx, at.x, at.z, T.run) : null;
          if (!want) return done(dog, ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
        dog.wiggling = true;
        dog.zoom = Math.max(0, dog.zoom - T.calm);
        ev.push('joined');
      }
      move(dog, ctx, dt, [0, 0], STOP);
      const o = ctx.owner, p = ctx.helper.p, mx = (o.x + p.x) / 2, mz = (o.z + p.z) / 2;
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(mx - dog.x, mz - dog.z), 10, dt));
    },
  },
};

function done(dog, ctx) { go(dog, next(dog), ctx); }

export function joinHug(dog, ctx) {
  const T = tune(ctx), o = ctx.owner, h = ctx.helper;
  if (!h || dog.onLead || dog.loose || dog.frenzy || !FREE.has(dog.state) || dog.zoom >= T.frenzy.at - 1e-9) return false;
  if (Math.hypot(dog.x - o.x, dog.z - o.z) > T.chat.join) return false;
  const p = h.p, mx = (o.x + p.x) / 2, mz = (o.z + p.z) / 2, lx = p.x - o.x, lz = p.z - o.z, L = Math.hypot(lx, lz) || 1;
  const ux = lx / L, uz = lz / L, side = (dog.x - mx) * -uz + (dog.z - mz) * ux >= 0 ? 1 : -1, b = T.chat.beside;
  let spot = null;
  for (let i = 0; i < 4 && !spot; i++) {
    const s = i === 0 ? side : -side, x = i < 2 ? mx - uz * b * s : i === 2 ? o.x - ux * b : p.x + ux * b;
    const z = i < 2 ? mz + ux * b * s : i === 2 ? o.z - uz * b : p.z + uz * b;
    if ((!ctx.grid || openCell(ctx.grid, x, z)) && plan(dog, ctx, x, z)) spot = { x, z };
  }
  if (!spot) return false;
  dog.joinAt = spot;
  go(dog, 'join', ctx);
  return true;
}
