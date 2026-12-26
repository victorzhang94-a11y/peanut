import { los } from '../geom.js?v=0da81a3';
import { easeAngle } from '../ease.js?v=0da81a3';
import { plan, openCell } from '../route.js?v=0da81a3';
import { ACCEL, STOP, go, next, seek, move, tune, wrap } from './core.js?v=0da81a3';
import { clockHours } from '../day.js?v=0da81a3';
import { cue } from '../react.js?v=0da81a3';

export const MEAL = new Set(['wait', 'breakfast', 'puzzle']);
const BUSY = new Set(['squat', 'come', 'munch', 'sleep', 'hide']);
const FOOD = 0.3;
const HEAD = 0.5;
const AT = 0.15;
const STILL = [0, 0];

export const states = {
  hide: {
    enter(dog, ctx) {
      dog.path = null; dog.target = null; dog.urge = null; dog.resist = 0; dog.hidden = false;
      dog.hideAt = hideSpot(dog, ctx);
    },
    step(dog, ctx, dt) {
      const o = ctx.owner, h = dog.hideAt, other = helperSwimming(ctx);
      if (!o || !swimmer(ctx)) return go(dog, 'comeOut', ctx);
      if (other) {
        const n = other.splashes || 0;
        if (dog.splashSeen === undefined || n < dog.splashSeen) dog.splashSeen = n;
        if (n > dog.splashSeen) {
          if (!o.swimming && Math.hypot(o.x - dog.x, o.z - dog.z) > tune(ctx).pool.near) dog.zoom = Math.min(100, (dog.zoom || 0) + tune(ctx).pool.splashZoom * (n - dog.splashSeen));
          dog.splashSeen = n;
        }
      }
      if (!dog.hidden && Math.hypot(h.x - dog.x, h.z - dog.z) <= AT) dog.hidden = true;
      const want = dog.hidden ? null : seek(dog, ctx, h.x, h.z, tune(ctx).swim.run);
      if (!dog.hidden && !want && !h.fallback) { dog.hideAt = backOff(dog, ctx); return; }
      move(dog, ctx, dt, want || STILL, want ? ACCEL : STOP);
      if (!want) dog.heading = wrap(easeAngle(dog.heading, h.face, 10, dt));
    },
  },
  comeOut: {
    enter(dog) { dog.path = null; dog.hidden = false; dog.splashSeen = undefined; },
    step(dog, ctx, dt, ev) {
      const S = tune(ctx).swim, o = ctx.owner;
      if (Math.hypot(o.x - dog.x, o.z - dog.z) <= S.back + 0.05) {
        cue(dog, 'shake');
        if (ev) ev.push('pool:shake');
        return go(dog, next(dog), ctx);
      }
      if (dog.stateT > S.comeFor) return go(dog, next(dog), ctx);
      const want = seek(dog, ctx, o.x, o.z, S.run, S.back);
      if (!want) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, want, ACCEL);
    },
  },
  wait: {
    enter: toMeal,
    step(dog, ctx, dt) {
      if (!arrive(dog, ctx, dt)) return;
      const H = tune(ctx).home, o = ctx.owner;
      const away = Math.hypot(o.x - dog.x, o.z - dog.z) > H.away || !los(dog.x, dog.z, o.x, o.z, ctx.sightRects || []);
      dog.awayT = away ? dog.awayT + dt : 0;
      if (dog.awayT >= H.patience - 1e-9) go(dog, 'breakfast', ctx);
    },
  },
  breakfast: {
    enter: toMeal,
    step(dog, ctx, dt, ev) { if (arrive(dog, ctx, dt)) eat(dog, ctx, dt, ev, tune(ctx).home.bowlEat, 0); },
  },
  puzzle: {
    enter: toMeal,
    step(dog, ctx, dt, ev) { const H = tune(ctx).home; if (arrive(dog, ctx, dt)) eat(dog, ctx, dt, ev, H.puzzleEat, H.puzzleCalm); },
  },
};

function toMeal(dog, ctx) {
  const m = ctx.meal;
  dog.target = null; dog.urge = null; dog.resist = 0; dog.mealT = 0; dog.awayT = 0;
  dog.atBowl = !!m && Math.hypot(m.sx - dog.x, m.sz - dog.z) <= AT;
}

function arrive(dog, ctx, dt) {
  const m = ctx.meal, H = tune(ctx).home;
  if (!m || !m.down || !(m.left > 0) || dog.onLead) { go(dog, next(dog), ctx); return false; }
  if (!dog.atBowl) {
    if (Math.hypot(m.sx - dog.x, m.sz - dog.z) <= AT) dog.atBowl = true;
    else {
      const want = seek(dog, ctx, m.sx, m.sz, H.run);
      if (!want || dog.stateT > H.walkMax) { go(dog, next(dog), ctx); return false; }
      move(dog, ctx, dt, want, ACCEL);
      return false;
    }
  }
  move(dog, ctx, dt, STILL, STOP);
  dog.heading = wrap(easeAngle(dog.heading, Math.atan2(m.x - dog.x, m.z - dog.z), 10, dt));
  return true;
}

function eat(dog, ctx, dt, ev, secs, calm) {
  const m = ctx.meal;
  dog.mealT += dt;
  m.left = Math.max(0, 1 - dog.mealT / secs);
  if (calm) dog.zoom = Math.max(0, dog.zoom - calm * dt);
  if (dog.mealT < secs - 1e-9) return;
  m.left = 0;
  if (m.which === 'dinner') ev.push('fed:dinner');
  else ev.push('fed');
  go(dog, next(dog), ctx);
}

const helperSwimming = ctx => (ctx.helper && ctx.helper.p.swimming ? ctx.helper.p : null);
const swimmer = ctx => !!(ctx.owner && ctx.owner.swimming) || !!helperSwimming(ctx);

export const swimmerIn = ctx => swimmer(ctx);

export function poolWatch(dog, ctx) {
  const o = ctx.owner;
  if (dog.player || !o || !swimmer(ctx) || dog.loose || dog.onLead || dog.state === 'hide' || dog.state === 'squat') return;
  go(dog, 'hide', ctx);
}

const TABLE = 'side_table_1', TUCK = 0.22;
const HIDES = new WeakMap();
export function tableSpot(w) {
  let s = w && HIDES.get(w);
  if (!s && w) {
    const t = w.things.find(q => q.id === TABLE);
    const r = (((t && t.rot) || 0) % 360 + 360) % 360, fx = r === 90 ? 1 : r === 270 ? -1 : 0, fz = r === 0 ? 1 : r === 180 ? -1 : 0;
    s = t ? { x: t.x + fx * (t.w / 2 + TUCK), z: t.z + fz * (t.d / 2 + TUCK), face: Math.atan2(-fx, -fz), fallback: false } : null;
    if (s) HIDES.set(w, s);
  }
  return s || null;
}
function hideSpot(dog, ctx) {
  const s = tableSpot(ctx.world);
  if (s && plan(dog, ctx, s.x, s.z)) return s;
  return backOff(dog, ctx);
}
const RING = [1.5, 3, 4.5, 6, 8], RAYS = 12;
function backOff(dog, ctx) {
  const p = ctx.pool, px = p ? (p[0] + p[2]) / 2 : ctx.owner.x, pz = p ? (p[1] + p[3]) / 2 : ctx.owner.z;
  let bx = dog.x, bz = dog.z, best = Math.hypot(dog.x - px, dog.z - pz);
  for (const r of RING) {
    for (let k = 0; k < RAYS; k++) {
      const a = 2 * Math.PI * k / RAYS, x = dog.x + Math.sin(a) * r, z = dog.z + Math.cos(a) * r, far = Math.hypot(x - px, z - pz);
      if (far > best && openCell(ctx.grid, x, z) && plan(dog, ctx, x, z)) { best = far; bx = x; bz = z; }
    }
  }
  dog.path = null;
  return { x: bx, z: bz, face: Math.atan2(bx - px, bz - pz), fallback: true };
}

export function createMeal(world) {
  const b = world.things.find(t => t.kind === 'dog_bowl'), x = b.x + FOOD, z = b.z;
  return { x, z, sx: x + HEAD, sz: z, down: false, left: 0, which: null };
}

export function pickBreakfast(game, rand = Math.random) {
  game.breakfast = rand() < tune(game).home.puzzleOdds ? 'puzzle' : 'bowl';
  game.meal.down = false; game.meal.left = 0;
}

export function feedDue(game) {
  const day = game.day;
  if (!day || day.ended || game.flags.fed || !herFree(game.dog)) return false;
  return breakfastDue(game);
}
const walkedOrLate = game => game.day.walks >= 1 || clockHours(game.day) >= tune(game).home.feedBy - 1e-9;
const crateOpen = game => !!game.ownerDayOn && !game.asPeanut && !!((game.crate && game.crate.door.open) || (game.dog && game.dog.letIn));
export const breakfastDue = game => walkedOrLate(game) || crateOpen(game);
export const crateBreakfast = game => !walkedOrLate(game) && crateOpen(game);
export const herFree = d => !MEAL.has(d.state) && !BUSY.has(d.state) && !d.frenzy && !d.onLead && !d.loose;

export function dinnerDue(game) {
  const day = game.day, m = game.meal, f = game.flags;
  if (!game.feed || !day || day.ended || !f.fed || f.dinner) return false;
  if (clockHours(day) < tune(game).feed.dinnerAt - 1e-9) return false;
  return !(m.down && m.which === 'dinner' && m.left > 0);
}

export const atMeal = dog => MEAL.has(dog.state);
export const okayDue = game => (game.breakfast === 'bowl' || game.meal.which === 'dinner') && game.dog.state === 'wait' && !!game.dog.atBowl;

export function actFeed(dog, ctx) {
  const m = ctx.meal, there = Math.hypot(m.sx - dog.x, m.sz - dog.z) <= AT;
  if (!there && !plan(dog, ctx, m.sx, m.sz)) return 'cantReach';
  const path = dog.path;
  m.down = true; m.left = 1;
  m.which = (ctx.feed && ctx.feed.which) || 'breakfast';
  go(dog, ctx.breakfast === 'puzzle' && m.which !== 'dinner' ? 'puzzle' : 'wait', ctx);
  dog.path = there ? null : path;
  return 'feeding';
}

export function actOkay(dog, ctx) {
  if (!okayDue(ctx)) return false;
  go(dog, 'breakfast', ctx);
  return true;
}
