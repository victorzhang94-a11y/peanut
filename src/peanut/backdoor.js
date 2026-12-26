import { easeAngle } from '../ease.js?v=f075809';
import { STOP, ACCEL, go, next, seek, move, tune, wrap } from './core.js?v=f075809';
import { going, toiletAt, indoorsAt } from './needs.js?v=f075809';
import { clockHours } from '../day.js?v=f075809';
import { cue } from '../react.js?v=f075809';
import { ALFRESCO } from './morning.js?v=f075809';

const THERE = 0.3;
const THROUGH = 0.35;
const OPEN = 0.7;
const SPOT = [0, 0];

const DOORS = new WeakMap();
export function backDoor(game) {
  const list = game && game.doors;
  if (!list) return null;
  let d = DOORS.get(list);
  if (d === undefined) { d = list.find(q => q.id === ALFRESCO) || null; DOORS.set(list, d); }
  return d;
}
const intoOf = d => (d.o === 'h' ? (d.side === 'back' ? -1 : 1) : (d.side === 'right' ? -1 : 1));
const offOf = (dog, d) => ((d.o === 'h' ? dog.z : dog.x) - (d.o === 'h' ? d.cz : d.cx)) * intoOf(d);
function spotOf(d, sign, B) {
  const k = sign * intoOf(d) * B.gap;
  if (d.o === 'h') { SPOT[0] = d.cx; SPOT[1] = d.cz + k; } else { SPOT[0] = d.cx + k; SPOT[1] = d.cz; }
  return SPOT;
}
const on = (dog, ctx) => !!ctx.parkChaosOn && !!ctx.ownerDayOn && !ctx.asPeanut && !dog.player;
const live = b => b === 'in' || b === 'through' || b === 'out' || b === 'back' || b === 'coming';

function finish(dog, ctx) {
  dog.back = 'done'; dog.backAt = false; dog.backT = 0;
  if (dog.state === 'backdoor') go(dog, next(dog), ctx);
}

export function backAbout(dog, ctx) {
  if (!on(dog, ctx) || dog.back === 'done' || !ctx.day) return;
  if (dog.letIn === 'door') { dog.back = 'done'; return; }
  if (dog.letIn !== 'crate' && dog.letIn !== 'self') return;
  if (dog.onLead || dog.loose || ctx.day.ended || clockHours(ctx.day) >= tune(ctx).backDoor.till - 1e-9 || !backDoor(ctx)) return finish(dog, ctx);
  if (dog.state !== 'roam') return;
  if (!dog.back) {
    dog.back = dog.letIn === 'self' && !dog.saidHi ? (indoorsAt(ctx, dog.x, dog.z) ? 'out' : 'back') : 'in';
    dog.saidHi = true; dog.backT = 0;
  }
  go(dog, 'backdoor', ctx);
}

export const states = {
  backdoor: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.backAt = false; dog.backCue = 0; },
    step(dog, ctx, dt, ev) {
      const B = tune(ctx).backDoor, d = backDoor(ctx);
      if (!d || !live(dog.back) || dog.onLead || dog.loose) return finish(dog, ctx);
      const open = d.t >= OPEN - 1e-9, off = offOf(dog, d);
      if (dog.back === 'in' && open) { dog.back = 'through'; dog.backAt = false; if (d.forHer) ev.push('back:thud', 'back:yip'); }
      if (dog.back === 'back' && open) { dog.back = 'coming'; dog.backAt = false; if (d.forHer) ev.push('back:thud', 'back:yip'); }
      if (dog.back === 'through' && !open && off > 0) dog.back = 'in';
      if (dog.back === 'coming' && !open && off < 0) dog.back = 'back';
      if (dog.back === 'in' || dog.back === 'back') return sitAt(dog, ctx, dt, ev, d, dog.back === 'in' ? 1 : -1, B);
      if (dog.back === 'through' && off < -THROUGH) dog.back = 'out';
      if (dog.back === 'coming') {
        if (off > THROUGH) return finish(dog, ctx);
        return to(dog, ctx, dt, spotOf(d, 1, B), B) || finish(dog, ctx);
      }
      const y = B.yard;
      if (Math.hypot(y[0] - dog.x, y[1] - dog.z) > THERE) {
        if (to(dog, ctx, dt, y, B)) return;
        if (dog.back === 'through') return finish(dog, ctx);
      }
      if (dog.back !== 'out') return;
      dog.back = 'back'; dog.backT = 0;
      if (dog.needs >= tune(ctx).needs.go && toiletAt(ctx, dog.x, dog.z)) {
        going(dog, dog.poo >= tune(ctx).poo.pooAt ? 'poo' : 'wee', ev);
        go(dog, 'squat', ctx);
        ev.push('business');
      }
    },
  },
};

function to(dog, ctx, dt, at, B) {
  const want = seek(dog, ctx, at[0], at[1], B.run);
  if (!want) return false;
  move(dog, ctx, dt, want, ACCEL);
  return true;
}
function sitAt(dog, ctx, dt, ev, d, sign, B) {
  const at = spotOf(d, sign, B);
  if (!dog.backAt && Math.hypot(at[0] - dog.x, at[1] - dog.z) > THERE) {
    if (!to(dog, ctx, dt, at, B)) finish(dog, ctx);
    return;
  }
  dog.backAt = true;
  move(dog, ctx, dt, [0, 0], STOP);
  dog.heading = wrap(easeAngle(dog.heading, Math.atan2(d.cx - dog.x, d.cz - dog.z), 8, dt));
  if ((dog.backCue += dt) >= B.whineEvery) { dog.backCue = 0; ev.push('whine'); }
  if (!(ctx.owner && ctx.owner.inBed) && (dog.backT += dt) >= B.waitFor - 1e-9) finish(dog, ctx);
}

export function backWant(game) {
  const d = game.dog;
  if (!d || !on(d, game) || (d.letIn !== 'crate' && d.letIn !== 'self') || d.back === 'done') return null;
  if (d.back === 'out' || (d.back === 'back' && !d.backAt && d.letIn !== 'self')) return 'busy';
  return d.back === 'back' || d.back === 'coming' ? 'in' : 'out';
}
export function backOffer(game) {
  const d = game.dog, door = backDoor(game);
  if (!d || !door || door.open || !on(d, game)) return null;
  return d.back === 'in' ? 'letHerOut' : d.back === 'back' ? 'letHerIn' : null;
}
export const backLatch = game => !!game.dog && on(game.dog, game) && (game.dog.back === 'in' || game.dog.back === 'back');
export const backKeep = dog => dog.back === 'through' || dog.back === 'coming';

export function flyScreen(game) {
  const d = backDoor(game), day = game.day;
  if (!d || !game.parkChaosOn || !game.asPeanut || !day) return false;
  return !!day.glass || clockHours(day) >= tune(game).backDoor.screenFrom - 1e-9;
}
export function screenKeep(game) {
  const d = backDoor(game), dog = game.dog;
  if (!d || !game.parkChaosOn || !game.asPeanut || !game.day || !dog) return false;
  if (d.t >= OPEN - 1e-9) game.day.glass = true;
  if (!flyScreen(game) || Math.hypot(dog.x - d.cx, dog.z - d.cz) > tune(game).autoDoorReach + 1e-9) return false;
  const off = offOf(dog, d), v = (d.o === 'h' ? dog.vz : dog.vx) * intoOf(d);
  return Math.abs(off) <= THROUGH || Math.sign(off) * v < -SCREEN_GO;
}
const SCREEN_GO = 0.3;

export function openBack(game) {
  const d = backDoor(game), o = game.owner;
  if (!d || d.open) return false;
  d.open = true; d.forHer = true; d.hold = tune(game).autoDoorHold + tune(game).backDoor.slide;
  o.heading = Math.atan2(d.cx - o.x, d.cz - o.z);
  cue(o, 'handle');
  game.events.push('opened:' + d.id);
  return true;
}
