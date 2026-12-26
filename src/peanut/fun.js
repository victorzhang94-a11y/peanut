import { go, next, move, tune, STOP, wrap } from './core.js?v=f075809';
import { easeAngle } from '../ease.js?v=f075809';
import { eaten } from './treats.js?v=f075809';
import { openCell } from '../route.js?v=f075809';
import { cue } from '../react.js?v=f075809';
import { TOSS } from '../smallfunwords.js?v=f075809';

const STILL = [0, 0];
const line = (ctx, how) => { if (ctx.msg) { ctx.msg.text = TOSS[how]; ctx.msg.left = tune(ctx).game.msgSeconds; ctx.msg.key = null; } };

export const states = {
  leap: {
    enter(dog) { dog.path = null; dog.leapUp = false; },
    exit(dog) { dog.leapUp = false; },
    step(dog, ctx, dt, ev) {
      const L = dog.leap, T = tune(ctx), S = T.smallFun.toss;
      if (!L || !L.t.on || L.t.n !== L.n) { dog.leap = null; return go(dog, next(dog), ctx); }
      const t = L.t, f = t.t / T.treat.flight;
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(t.sx - dog.x, t.sz - dog.z), 10, dt));
      dog.leapUp = f >= S.rear;
      if (L.how === 'catch' && f >= S.catchAt) {
        eaten(t); dog.leap = null;
        go(dog, 'munch', ctx); ev.push('toss:catch', 'snatched', 'munch'); line(ctx, 'catch');
        return;
      }
      if (L.how === 'bonk' && f >= S.catchAt) {
        const g = Math.hypot(dog.x - t.sx, dog.z - t.sz) || 1, x = dog.x + (dog.x - t.sx) / g * S.bonk, z = dog.z + (dog.z - t.sz) / g * S.bonk;
        const open = !ctx.grid || openCell(ctx.grid, x, z);
        Object.assign(t, { sx: t.x, sz: t.z, x: open ? x : dog.x, z: open ? z : dog.z, t: 0 });
        cue(dog, 'binJump');
        dog.leap = null; dog.treat = t;
        go(dog, 'come', ctx); ev.push('toss:bonk'); line(ctx, 'bonk');
        return;
      }
      if (L.how === 'fumble' && f >= 1) {
        dog.leap = null; dog.treat = t;
        go(dog, 'come', ctx); ev.push('toss:fumble'); line(ctx, 'fumble');
      }
    },
  },
};
