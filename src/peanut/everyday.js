import { los } from '../geom.js?v=49f6089';
import { easeAngle } from '../ease.js?v=49f6089';
import { LOOK, route, plan, walkClear, openCell, herRects } from '../route.js?v=49f6089';
import { ACCEL, STOP, ARRIVE, go, next, seek, move, toward, tune, wrap, pulled, isClose } from './core.js?v=49f6089';
import { waysOut, bolt, inPark } from './escape.js?v=49f6089';
import { eaten } from './treats.js?v=49f6089';
import { mischief, grumpy } from './wants.js?v=49f6089';
import { bondK } from '../bond.js?v=49f6089';
import { roamAt } from '../areas.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

const AHEAD = 1, TRACK = 3;
const MOVING = 0.3;
const KEEP = 1.5;
const PICK = [3, 7], SPOT = [1.5, 5], YOU = 0.3, NAP = 0.15;
const SAY_HI = 1;
export const SLEEP = [10, 20];
const WAKE = 2.2;
const PUSH = 3.2;
const PASS = 0.45, ROUND = 0.6;
const URGE = { dart: 1.3, cross: 1.2, plant: 2.4 };
const TAUT = 0.05;
const COME_MAX = 10;

export const states = {
  roam: {
    enter(dog) { dog.target = null; dog.pickT = 0; dog.path = null; },
    step(dog, ctx, dt, ev) {
      if (dog.onLead || dog.loose) return go(dog, next(dog), ctx);
      const T = tune(ctx), rand = ctx.rand || Math.random, exits = waysOut(dog, ctx);
      dog.pickT -= dt * (dog.needy ? T.needs.fuss : 1);
      if (dog.restT > 0) dog.restT -= dt;
      if (dog.pickT <= 0) {
        dog.pickT = PICK[0] + rand() * (PICK[1] - PICK[0]);
        if (exits.length && rand() < Math.min(1, T.peanut.boltChance * mischief(dog, ctx) * bondK(ctx, 'mischief')) && bolt(dog, ctx, exits[0].door, rand, ev)) return;
        dog.target = (dog.want && dog.want.kind === 'go' && outBack(dog, ctx)) || pickTarget(dog, ctx);
      }
      let want = [0, 0];
      const t = dog.target;
      if (t) {
        if (t.kind === 'you') { t.x = ctx.owner.x; t.z = ctx.owner.z; }
        const d = Math.hypot(t.x - dog.x, t.z - dog.z);
        if (t.kind === 'nap' && d < 0.35) return go(dog, 'sleep', ctx);
        if (t.kind === 'spot' && d < 0.25) dog.target = null;
        else {
          const w = seek(dog, ctx, t.x, t.z, T.dogTrot, t.kind === 'you' ? SAY_HI : 0);
          if (w) want = w;
          else dog.target = null;
        }
      }
      for (const { door, d } of exits) {
        const k = T.peanut.exitPull * (1 - d / T.peanut.exitReach);
        want = [want[0] + (door.cx - dog.x) / d * k, want[1] + (door.cz - dog.z) / d * k];
      }
      pulled(dog, want);
      move(dog, ctx, dt, want, want[0] || want[1] ? ACCEL : STOP);
    },
  },

  sleep: {
    enter(dog, ctx) {
      const rand = ctx.rand || Math.random;
      dog.sleepFor = (SLEEP[0] + rand() * (SLEEP[1] - SLEEP[0])) * (ctx.daily && ctx.daily.twist === 'grey' ? tune(ctx).daily.grey.nap : 1);
      dog.target = null; dog.path = null; dog.napping = true;
    },
    step(dog, ctx, dt, ev) {
      const o = ctx.owner;
      const seen = o && Math.hypot(o.x - dog.x, o.z - dog.z) < WAKE && los(dog.x, dog.z, o.x, o.z, ctx.sightRects || []);
      if (dog.onLead || seen || dog.stateT >= dog.sleepFor) {
        const woken = dog.napping && dog.stateT < dog.sleepFor;
        dog.napping = false;
        go(dog, next(dog), ctx);
        ev.push('woke');
        if (woken) grumpy(dog, ctx, ev);
        return;
      }
      move(dog, ctx, dt, [0, 0], STOP);
    },
  },

  follow: {
    enter(dog) { dog.target = null; dog.path = null; dog.ahead = null; },
    step(dog, ctx, dt) {
      if (!dog.onLead) return go(dog, next(dog), ctx);
      const close = isClose(dog), want = close ? closeBy(dog, ctx, dt) : alongside(dog, ctx, dt);
      if (!close && (dog.urge === 'dart' || dog.urge === 'cross')) { want[0] += dog.urgeDir[0] * PUSH; want[1] += dog.urgeDir[1] * PUSH; }
      if (!close) pulled(dog, want);
      if (dog.sulk > 0 && !close) {
        const T = tune(ctx), top = T.parkwalk.sulkSpeed * T.walk, sp = Math.hypot(want[0], want[1]);
        if (sp > top) { want[0] *= top / sp; want[1] *= top / sp; }
      }
      move(dog, ctx, dt, want, ACCEL);
    },
  },

  plant: {
    enter(dog) { dog.path = null; },
    step(dog, ctx, dt) {
      if (dog.urge !== 'plant') return go(dog, next(dog), ctx);
      move(dog, ctx, dt, [0, 0], STOP);
    },
  },

  come: {
    enter(dog) { dog.target = null; dog.path = null; },
    step(dog, ctx, dt, ev) {
      const t = dog.treat, T = tune(ctx);
      if (!t || !t.on) { dog.treat = null; return go(dog, next(dog), ctx); }
      const d = Math.hypot(t.x - dog.x, t.z - dog.z);
      if (d <= T.treat.bite && t.t >= T.treat.flight - 1e-9) {
        const how = t.t <= T.treat.flight + T.react.catchFor ? 'snatched' : 'snuffled';
        eaten(t);
        dog.treat = null;
        go(dog, 'munch', ctx); ev.push(how, 'munch'); return;
      }
      const r = ctx.owner ? roundYou(dog, ctx, t.x, t.z, 0) : null, round = r && r[2] === 0;
      const want = seek(dog, ctx, round ? r[0] : t.x, round ? r[1] : t.z, T.dogMax);
      if (!want || dog.stateT > COME_MAX) { t.wait = T.treat.retry; dog.treat = null; return go(dog, next(dog), ctx); }
      move(dog, ctx, dt, want, ACCEL);
    },
  },

  munch: {
    enter(dog, ctx) { dog.path = null; dog.zoom = Math.max(0, dog.zoom - tune(ctx).treatCalm); },
    step(dog, ctx, dt) {
      if (dog.stateT >= tune(ctx).peanut.munch) {
        const o = ctx.owner, more = !!ctx.treats && ctx.treats.list.some(q => q.on);
        const hopeful = !more && !dog.onLead && !dog.player && !dog.loose && !!o && Math.hypot(o.x - dog.x, o.z - dog.z) < 2.5;
        return go(dog, hopeful ? 'sit' : next(dog), ctx);
      }
      move(dog, ctx, dt, [0, 0], STOP);
      const o = ctx.owner;
      if (o) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(o.x - dog.x, o.z - dog.z), 10, dt));
    },
  },

  sit: {
    enter(dog) { dog.path = null; dog.resist = 0; },
    step(dog, ctx, dt) {
      const T = tune(ctx), o = ctx.owner;
      if (dog.onLead && o && !dog.trick && Math.hypot(dog.x - o.x, dog.z - o.z) > T.leadLength - TAUT) {
        dog.resist += dt;
        if (dog.resist >= T.peanut.sitResist - 1e-9) return go(dog, 'follow', ctx);
      } else dog.resist = 0;
      if (dog.stateT >= T.sitSeconds) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, [0, 0], STOP);
    },
  },
};

function outBack(dog, ctx) {
  const r = ctx.world && ctx.world.rooms && ctx.world.rooms.rear_yard;
  if (!r) return null;
  const x = (r[0] + r[2]) / 2, z = (r[1] + r[3]) / 2;
  return plan(dog, ctx, x, z) ? { kind: 'spot', x, z } : null;
}

export function pickTarget(dog, ctx) {
  const rand = ctx.rand || Math.random, o = ctx.owner, r = rand(), away = roamAt(ctx.world, dog.x, dog.z), park = away || inPark(ctx, dog.x, dog.z);
  const k = bondK(ctx, 'follow'), youOdds = Math.min(1, YOU * k), napOdds = Math.min(1 - youOdds, NAP / k);
  const reach = (kind, x, z) => (plan(dog, ctx, x, z) ? { kind, x, z } : null);
  const you = () => (o ? reach('you', o.x, o.z) : null);
  const nap = () => {
    if (park) return null;
    const naps = (ctx.naps || []).filter(([x, z]) => Math.hypot(x - dog.x, z - dog.z) > 1);
    for (let n = naps.length - 1; n > 0; n--) { const m = Math.floor(rand() * (n + 1)); [naps[n], naps[m]] = [naps[m], naps[n]]; }
    for (const [x, z] of naps) { const t = reach('nap', x, z); if (t) return t; }
    return null;
  };
  const spot = () => {
    for (let n = 0; n < 12; n++) {
      const a = rand() * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a);
      let far = 0;
      for (let d = SPOT[0]; d <= SPOT[1] + 1e-9 && walkClear(dog.x, dog.z, dog.x + sx * d, dog.z + sz * d, herRects(ctx, dog), LOOK); d += 0.5) far = d;
      if (!far) continue;
      const d = SPOT[0] + rand() * (far - SPOT[0]), x = dog.x + sx * d, z = dog.z + sz * d;
      if (!openCell(ctx.grid, x, z) || (park && !inPark(ctx, x, z, tune(ctx).peanut.parkEdge) && !(away && roamAt(ctx.world, x, z, tune(ctx).peanut.parkEdge)))) continue;
      const t = reach('spot', x, z);
      if (t) return t;
    }
    return null;
  };
  const order = r < youOdds ? [you, spot, nap] : r < youOdds + napOdds ? [nap, spot, you] : [spot, you, nap];
  for (const f of order) { const t = f(); if (t) return t; }
  return null;
}

export function leadWentOn(dog, ctx) {
  if (dog.onLead && dog.leadWas === false) {
    const T = tune(ctx), rand = ctx.rand || Math.random;
    dog.urgeT = T.urgeMin + rand() * (T.urgeMax - T.urgeMin);
    dog.ahead = null;
  }
  dog.leadWas = dog.onLead;
}

export function putLeadOn(dog, owner) {
  if (Math.hypot(dog.x - owner.x, dog.z - owner.z) > TUNE.peanut.leadReach) return false;
  if (dog.state === 'romp') return false;
  dog.onLead = true;
  dog.loose = false;
  return true;
}

export function urges(dog, ctx, dt, ev) {
  const T = tune(ctx), rand = ctx.rand || Math.random;
  dog.urgeT -= dt * (1 + dog.zoom / 50) * (dog.energy || 1);
  if (dog.urge) {
    dog.urgeLeft -= dt;
    if (dog.urgeLeft <= 0) dog.urge = null;
    return;
  }
  if (dog.urgeT > 0 || dog.state !== 'follow' || isClose(dog)) return;
  dog.urgeT = T.urgeMin + rand() * (T.urgeMax - T.urgeMin);
  const r = rand(), kind = r < 0.4 ? 'dart' : r < 0.7 ? 'cross' : 'plant';
  dog.urge = kind;
  dog.urgeLeft = URGE[kind];
  if (kind === 'dart') {
    const a = rand() * Math.PI * 2;
    dog.urgeDir = [Math.sin(a), Math.cos(a)];
  } else if (kind === 'cross') {
    const side = rand() < 0.5 ? 1 : -1, a = dog.ahead ?? ctx.owner.heading ?? 0;
    dog.urgeDir = [Math.cos(a) * side, -Math.sin(a) * side];
  } else go(dog, 'plant', ctx);
  ev.push('urge:' + kind);
}

export function alongside(dog, ctx, dt) {
  const o = ctx.owner;
  const [gx, gz, stop] = roundYou(dog, ctx, ...aheadOf(dog, ctx, dt));
  const way = route(dog, ctx, gx, gz);
  const gain = way && way.direct ? KEEP : ARRIVE;
  const want = way ? toward(dog, way, Math.min(tune(ctx).dogMax, gain * Math.max(0, way.left - stop))) : [0, 0];
  if (way && way.direct) {
    const pace = Math.hypot(o.vx || 0, o.vz || 0);
    want[0] += Math.sin(dog.ahead) * pace; want[1] += Math.cos(dog.ahead) * pace;
  }
  return want;
}

export function closeBy(dog, ctx, dt) {
  const C = tune(ctx).close, o = ctx.owner, vx = o.vx || 0, vz = o.vz || 0;
  track(dog, o, dt);
  const h = Math.hypot(vx, vz) > MOVING ? Math.atan2(vx, vz) : (o.heading || 0), fx = Math.sin(h), fz = Math.cos(h);
  const out = Math.sqrt(Math.max(0, C.gap * C.gap - C.back * C.back)), rects = herRects(ctx, dog);
  let gx = o.x, gz = o.z, stop = C.gap;
  for (const s of [1, -1]) {
    const x = o.x - fz * out * s - fx * C.back, z = o.z + fx * out * s - fz * C.back;
    if (walkClear(o.x, o.z, x, z, rects, LOOK)) { gx = x; gz = z; stop = 0; break; }
  }
  const [rx, rz, rs] = roundYou(dog, ctx, gx, gz, stop);
  const way = route(dog, ctx, rx, rz);
  if (!way) return [vx, vz];
  const want = toward(dog, way, Math.min(C.reel, ARRIVE * Math.max(0, way.left - rs)));
  if (way.direct) { want[0] += vx; want[1] += vz; }
  return want;
}

function track(dog, o, dt) {
  const vx = o.vx || 0, vz = o.vz || 0, moving = Math.hypot(vx, vz) > MOVING;
  if (dog.ahead === null) dog.ahead = moving ? Math.atan2(vx, vz) : (o.heading || 0);
  else if (moving) dog.ahead = wrap(easeAngle(dog.ahead, Math.atan2(vx, vz), TRACK, dt));
}

function aheadOf(dog, ctx, dt) {
  const o = ctx.owner;
  track(dog, o, dt);
  const hx = Math.sin(dog.ahead), hz = Math.cos(dog.ahead);
  for (const f of [1, 2 / 3, 1 / 3]) {
    const x = o.x + hx * AHEAD * f, z = o.z + hz * AHEAD * f;
    if (walkClear(o.x, o.z, x, z, herRects(ctx, dog), LOOK)) return [x, z, 0.15];
  }
  return [o.x, o.z, 0.6];
}

function roundYou(dog, ctx, gx, gz, stop) {
  const o = ctx.owner, dx = gx - dog.x, dz = gz - dog.z, len = Math.hypot(dx, dz);
  if (len < 1e-6) return [gx, gz, stop];
  const t = ((o.x - dog.x) * dx + (o.z - dog.z) * dz) / (len * len);
  if (t <= 0 || t >= 1 || Math.hypot(dog.x + dx * t - o.x, dog.z + dz * t - o.z) >= PASS) return [gx, gz, stop];
  const cross = dx * (dog.z - o.z) - dz * (dog.x - o.x), side = cross < 0 ? -1 : 1;
  const sx = o.x - dz / len * ROUND * side, sz = o.z + dx / len * ROUND * side, rects = herRects(ctx, dog);
  if (walkClear(o.x, o.z, sx, sz, rects, LOOK) && walkClear(dog.x, dog.z, sx, sz, rects, LOOK)) return [sx, sz, 0];
  return [o.x, o.z, 0.6];
}
