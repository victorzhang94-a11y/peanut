import { easeAngle } from '../ease.js?v=49f6089';
import { cue } from '../react.js?v=49f6089';
import { move, go, next, tune, wrap, STOP } from './core.js?v=49f6089';

export const CUES = { shake: 'paw', spin: 'spin', dead: 'dead', five: 'five' };
const MINE = new Set(Object.values(CUES)), STILL = [0, 0];

export const states = {
  trick: {
    enter(dog, ctx) {
      dog.path = null; dog.target = null; dog.urge = null;
      const t = dog.trickDo;
      if (!t) return;
      cue(dog, CUES[t.kind], tune(ctx).ownerDay.trick.doFor);
      dog.cue.how = t.how;
    },
    exit(dog, ctx) {
      if (dog.cue && MINE.has(dog.cue.kind)) dog.cue.kind = '';
      const o = ctx && ctx.owner;
      if (o && o.cue && o.cue.kind === 'holdup') o.cue.kind = '';
      dog.trickDo = null;
    },
    step(dog, ctx, dt, ev) {
      const t = dog.trickDo, o = ctx.owner;
      if (!t || dog.frenzy || dog.loose || dog.holds || dog.player) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, STILL, STOP);
      const f = t.face || o;
      if (Math.hypot(f.x - dog.x, f.z - dog.z) > 1e-3) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(f.x - dog.x, f.z - dog.z), 10, dt));
      const T = tune(ctx), done = T.ownerDay.trick.doFor, bow = T.react.cues.bow;
      if (dog.stateT < done - 1e-9) return;
      if (t.click) {
        if (!dog.gesture && dog.stateT < done + dt + 1e-9) {
          dog.gesture = { kind: 'bow', t: 0, dur: bow };
          if (dog.cue && MINE.has(dog.cue.kind)) dog.cue.kind = '';
        }
        if (dog.stateT < done + bow - 1e-9) return;
      }
      if (t.treat) { go(dog, 'munch', ctx); ev.push('munch'); } else go(dog, next(dog), ctx);
    },
  },
};
