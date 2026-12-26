import { easeAngle } from '../ease.js?v=f075809';
import { ACCEL, STOP, go, next, seek, move, tune, wrap } from './core.js?v=f075809';
import { plan, crateOpen } from '../route.js?v=f075809';
import { indoorsAt } from './needs.js?v=f075809';

export const ALFRESCO = 'dining-right-1';

const THERE = 0.3;
const GIVE_UP = 20;
const THROUGH = 0.35;

export const states = {
  hi: {
    enter(dog, ctx) {
      const at = ctx.bedside;
      dog.path = null; dog.wiggling = false;
      dog.target = at ? { kind: 'bed', x: at.x, z: at.z } : null;
    },
    step(dog, ctx, dt, ev) {
      const t = dog.target, T = tune(ctx).peanut.hi;
      if (dog.onLead || dog.loose || !t) return done(dog, ctx);
      if (dog.via && through(dog)) dog.via = null;
      if (!dog.wiggling) {
        if (Math.hypot(t.x - dog.x, t.z - dog.z) > THERE) {
          const want = dog.stateT < GIVE_UP ? seek(dog, ctx, t.x, t.z, T.run) : null;
          if (!want && ctx.parkChaosOn && ctx.crate && ctx.crate.door.open && !crateOpen(ctx)) { Object.assign(dog.nav, { fail: false, repathT: 0, bad: [] }); return move(dog, ctx, dt, [0, 0], STOP); }
          if (!want) return done(dog, ctx);
          return move(dog, ctx, dt, want, ACCEL);
        }
        dog.wiggling = true; dog.stateT = 0;
        ev.push('hi');
      }
      if (dog.stateT >= T.wiggle) return done(dog, ctx);
      move(dog, ctx, dt, [0, 0], STOP);
      const bed = ctx.owner && ctx.owner.bed;
      if (bed) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(bed.x - dog.x, bed.z - dog.z), 10, dt));
    },
  },
};

function done(dog, ctx) {
  dog.wiggling = false;
  dog.via = null;
  go(dog, next(dog), ctx);
}

export const inCrate = (ctx, dog) => { const c = ctx.world.crate; return Math.abs(dog.x - c.x) <= c.w / 2 && Math.abs(dog.z - c.z) <= c.d / 2; };

export function upFirst(dog, ctx, ev) {
  const crate = ctx.crate;
  if (!ctx.parkChaosOn || !ctx.ownerDayOn || ctx.asPeanut || dog.player || !crate || !ctx.day || !ctx.owner) return;
  if (!dog.letIn && !crate.door.open && !ctx.flags.crate && !dog.onLead && !dog.loose && !inCrate(ctx, dog)) {
    Object.assign(crate.door, { open: true, t: 1 });
    dog.letIn = 'self'; dog.gateShut = false;
    if (dog.saidHi) { dog.back = 'done'; return; }
    if (dog.state === 'sleep' && indoorsAt(ctx, dog.x, dog.z)) {
      const at = tune(ctx).backDoor.upAt;
      Object.assign(dog, { x: at[0], z: at[1], vx: 0, vz: 0, path: null, target: null });
      dog.been = true;
      go(dog, 'roam', ctx);
    }
  }
}

export const comingIn = dog => (dog.state === 'hi' && dog.via) || null;

function through(dog) {
  const v = dog.viaAt, off = ((v.o === 'h' ? dog.z : dog.x) - v.c) * v.into;
  if (off < -THROUGH) v.out = true;
  return v.out && off > THROUGH;
}

export function letIn(dog, ctx, ev) {
  const doors = ctx.doors || [];
  let crate = null, door = null;
  for (let i = 0; i < doors.length; i++) {
    if (doors[i].kind === 'crate') crate = doors[i];
    else if (doors[i].id === ALFRESCO) door = doors[i];
  }
  const byCrate = !!crate && crate.open && dog.gateShut === true;
  if (crate) dog.gateShut = !crate.open;
  const byDoor = !!door && door.open && dog.slideShut === true && !(crate && crate.open);
  if (door) dog.slideShut = !door.open;
  if ((!byCrate && !byDoor) || dog.saidHi || dog.onLead || dog.loose) return;
  if (dog.state !== 'sleep' && dog.state !== 'roam' && dog.state !== 'squat') return;
  const at = ctx.bedside;
  if (!byCrate && !(at && plan(dog, ctx, at.x, at.z))) return;
  dog.saidHi = true;
  dog.letIn = byCrate ? 'crate' : 'door';
  if (dog.state === 'sleep') ev.push('woke');
  go(dog, 'hi', ctx);
  if (!byCrate) {
    const into = door.o === 'h' ? (door.side === 'back' ? -1 : 1) : (door.side === 'right' ? -1 : 1);
    dog.via = door.id; dog.viaAt = { o: door.o, c: door.o === 'h' ? door.cz : door.cx, into, out: false };
  }
}
