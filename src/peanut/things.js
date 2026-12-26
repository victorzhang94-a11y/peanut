import { los } from '../geom.js?v=dc17f8a';
import { easeAngle } from '../ease.js?v=dc17f8a';
import { plan, openCell, herRects } from '../route.js?v=dc17f8a';
import { ACCEL, STOP, go, next, seek, move, tune, wrap, backOff } from './core.js?v=dc17f8a';
import { region, FENCE } from './escape.js?v=dc17f8a';
import { leadEnd } from './frenzy.js?v=dc17f8a';
import { setOff } from './social.js?v=dc17f8a';
import { dropCarry } from './outing.js?v=dc17f8a';

const FROM = new Set(['roam', 'follow', 'sit', 'plant', 'watch', 'comeSit', 'wanderIn', 'lap', 'chase', 'snap', 'tug', 'ask', 'content', 'stick']);
const AT = 0.2;
const NEAR = 1.4;
const STOP_AT = 0.45, NOSE = 0.2, SPRAY_AT = 0.7;
const STILL = [0, 0];
const TUGS = new Set(['toy', 'stick', 'lead']);
function backed(dog, o, T, dt, ctx) {
  if (dog.player || Math.hypot(dog.x - o.x, dog.z - o.z) >= T.tugGap || dog.stateT >= T.tugGap / T.tugBack + T.tugBackMore) return true;
  backOff(dog, ctx, dt, o, T.tugBack, ACCEL);
  return false;
}

export const states = {
  watch: {
    enter: clear,
    step(dog, ctx, dt) {
      if (dog.loose || (dog.thing.left -= dt) <= 0) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, STILL, STOP);
      look(dog, dog.thing.lx, dog.thing.lz, dt);
    },
  },
  comeSit: {
    enter: clear,
    step(dog, ctx, dt) { settle(dog, ctx, dt, tune(ctx).things.run, dog.thing.id === 'doorbell' || dog.thing.id === 'call'); },
  },
  wanderIn: {
    enter: clear,
    step(dog, ctx, dt) { settle(dog, ctx, dt, tune(ctx).dogTrot, false); },
  },
  chase: {
    enter: clear,
    step(dog, ctx, dt) {
      const wheels = dog.thing.id === 'wheels', v = wheels ? wheelsTo(dog, ctx) : ctx.vac, T = tune(ctx).things;
      if (dog.loose || !v || (!wheels && (!ctx.on || !ctx.on.vacuum))) return go(dog, next(dog), ctx);
      const want = seek(dog, ctx, v.x, v.z, T.chase, STOP_AT);
      move(dog, ctx, dt, want || STILL, want ? ACCEL : STOP);
      if (Math.hypot(v.x - dog.x, v.z - dog.z) <= NEAR) { dog.wind += dog.thing.wind; dog.thing.at = true; look(dog, v.x, v.z, dt); }
    },
  },
  snap: {
    enter: clear,
    step(dog, ctx, dt, ev) {
      const s = ctx.spray, T = tune(ctx).things;
      if (dog.loose || !s || !ctx.on || !ctx.on.hose) return go(dog, next(dog), ctx);
      const [x, z] = water(ctx, s);
      if (strain(dog, ctx, dt, x, z, ev)) return;
      const want = round(dog, ctx, seek(dog, ctx, x, z, T.run, AT));
      move(dog, ctx, dt, want || STILL, want ? ACCEL : STOP);
      dog.thing.at = Math.hypot(x - dog.x, z - dog.z) <= NEAR;
      if (dog.thing.at) { dog.wind += dog.thing.wind; look(dog, s.x1, s.z1, dt); }
    },
  },
  lap: {
    enter: clear,
    step(dog, ctx, dt) {
      const th = dog.thing, o = ctx.owner, T = tune(ctx).things;
      if (dog.loose || !o || (o.couch !== 'sit' && !(dog.player && th.who === 'them'))) return go(dog, dog.player ? 'steer' : next(dog), ctx);
      if (!th.at && !to(dog, ctx, dt, th.x, th.z, T.run)) return;
      move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(th.lx - th.lapX, th.lz - th.lapZ), 10, dt));
      dog.zoom = Math.max(0, dog.zoom - T.couchCalm * dt);
    },
  },
  tug: {
    enter: clear,
    step(dog, ctx, dt) {
      const o = ctx.owner, th = dog.thing, T = tune(ctx).things, m = ctx.match;
      if (dog.loose || !m || !TUGS.has(m.kind)) return go(dog, next(dog), ctx);
      if (!th.at) {
        if (m.kind === 'lead') { if (!leadEnd(dog, ctx, dt)) return; }
        else if (Math.hypot(dog.x - o.x, dog.z - o.z) > T.tugGap + AT) {
          const want = seek(dog, ctx, o.x, o.z, T.run, T.tugGap);
          if (!want) return go(dog, next(dog), ctx);
          return move(dog, ctx, dt, want, ACCEL);
        } else if (!backed(dog, o, T, dt, ctx)) return;
        th.at = true;
      }
      if (m.from) { dog.vx = 0; dog.vz = 0; } else move(dog, ctx, dt, STILL, STOP);
      look(dog, o.x, o.z, dt);
    },
  },
  prance: {
    enter: clear,
    step(dog, ctx, dt) {
      const th = dog.thing;
      if (dog.loose || dog.stateT >= tune(ctx).tug.prance - 1e-9) return go(dog, next(dog), ctx);
      if (!th.at && !to(dog, ctx, dt, th.x, th.z, tune(ctx).dogTrot)) return;
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  fetch: {
    enter: clear,
    step(dog, ctx, dt, ev) {
      const b = fetched(dog, ctx), o = ctx.owner, th = dog.thing, T = tune(ctx).things;
      if (!b || dog.loose || dog.onLead) { drop(dog, b); return done(dog, ctx); }
      if (!th.carry) {
        const flying = b.state === 'flying', tx = flying ? b.ex : b.x, tz = flying ? b.ez : b.z;
        if (b.state === 'hand' || dog.stateT > T.fetchFor || !sameSide(dog, ctx, tx, tz)) return done(dog, ctx);
        const p = dog.peel;
        if (p && !about(ctx, p)) dog.peel = null;
        else if (p && Math.hypot(p.x - dog.x, p.z - dog.z) <= tune(ctx).parkwalk.ball.peel.at) {
          dog.peel = null;
          setOff(dog, ctx, p);
          if (ev) ev.push('ball:peel');
          return;
        }
        if (!flying && Math.hypot(tx - dog.x, tz - dog.z) <= AT + NOSE) { th.carry = true; b.state = 'mouth'; b.px = b.x; b.pz = b.z; dog.peel = null; return; }
        const want = seek(dog, ctx, tx, tz, T.fetchRun);
        if (!want) return done(dog, ctx);
        return move(dog, ctx, dt, want, ACCEL);
      }
      const side = sameSide(dog, ctx, o.x, o.z), want = side ? seek(dog, ctx, o.x, o.z, T.fetchRun, T.drop) : null;
      const by = side && Math.hypot(o.x - dog.x, o.z - dog.z) <= T.drop + 0.1;
      if (!want || by) { drop(dog, b, by); return done(dog, ctx); }
      move(dog, ctx, dt, want, ACCEL);
    },
  },
};

export function react(dog, ctx, kind) {
  const T = tune(ctx), th = dog.thing, o = ctx.owner;
  if (!Object.hasOwn(states, kind) || !FROM.has(dog.state) || dog.frenzy || dog.loose || dog.zoom >= T.frenzy.at - 1e-9) return false;
  if (bites(ctx) && dog.state === 'snap' && kind !== 'snap' && ctx.on && ctx.on.hose) return false;
  if (kind === 'watch') {
    if (Math.hypot(th.lx - dog.x, th.lz - dog.z) > T.things.see || !los(dog.x, dog.z, th.lx, th.lz, ctx.sightRects || [])) return false;
  } else {
    const b = kind === 'fetch' ? fetched(dog, ctx) : null;
    if (kind === 'fetch' && !b) return false;
    const at = kind === 'chase' ? (th.id === 'wheels' ? wheelsTo(dog, ctx) : ctx.vac) : kind === 'tug' ? o : kind === 'fetch' ? (b.state === 'flying' ? { x: b.ex, z: b.ez } : b)
      : kind === 'snap' ? snapAt(dog, ctx) : th;
    if (!at) return false;
    if (kind === 'fetch' && (dog.onLead || !sameSide(dog, ctx, at.x, at.z))) return false;
    if (kind === 'fetch' && dog.carry === 'ball' && b === ctx.parkBall) return false;
    if (dog.onLead && Math.hypot(at.x - o.x, at.z - o.z) > T.leadLength) return false;
    if (!plan(dog, ctx, at.x, at.z)) return false;
  }
  if (kind === 'fetch') dropCarry(ctx, dog.x, dog.z);
  th.at = false; th.carry = false; dog.peel = null; th.strain = false; th.lungeT = 0; th.lungeIn = 0;
  th.left = kind === 'watch' ? T.things.watch : kind === 'wanderIn' ? T.things.lieFor
    : th.id === 'doorbell' ? T.things.wiggle : T.things.sitFor;
  go(dog, kind, ctx);
  return true;
}

const WHEELS = { x: 0, z: 0 };
function wheelsTo(dog, ctx) {
  const w = ctx.wheels;
  if (!w) return null;
  let x = w.x, z = w.z;
  if (!dog.onLead) {
    const e = tune(ctx).hands.bins.edge, r = dog.thing.room;
    z = Math.max(z, (ctx.fence ?? FENCE) + e);
    if (r) { x = Math.min(Math.max(x, r[0] + e), r[2] - e); z = Math.min(Math.max(z, r[1] + e), r[3] - e); }
  }
  for (let f = 0; f <= 1 + 1e-9; f += 0.1) {
    const px = x + (dog.x - x) * f, pz = z + (dog.z - z) * f;
    if (!ctx.grid || openCell(ctx.grid, px, pz)) { WHEELS.x = px; WHEELS.z = pz; return WHEELS; }
  }
  WHEELS.x = dog.x; WHEELS.z = dog.z;
  return WHEELS;
}

const WATER = [0, 0];
function water(ctx, s) {
  for (let f = bites(ctx) ? tune(ctx).hoseBite.at : SPRAY_AT; f >= 0.2 - 1e-9; f -= 0.1) {
    const x = s.x0 + (s.x1 - s.x0) * f, z = s.z0 + (s.z1 - s.z0) * f;
    if (!ctx.grid || openCell(ctx.grid, x, z)) { WATER[0] = x; WATER[1] = z; return WATER; }
  }
  WATER[0] = s.x0 + (s.x1 - s.x0) * 0.2; WATER[1] = s.z0 + (s.z1 - s.z0) * 0.2;
  return WATER;
}

const bites = ctx => !!ctx.parkChaosOn && !ctx.asPeanut;
const SNAP = { x: 0, z: 0 };
function snapAt(dog, ctx) {
  const [x, z] = water(ctx, ctx.spray), o = ctx.owner, T = tune(ctx), r = T.leadLength - T.hoseBite.lead.margin;
  SNAP.x = x; SNAP.z = z;
  const g = o ? Math.hypot(x - o.x, z - o.z) : 0;
  if (bites(ctx) && dog.onLead && g > r) { SNAP.x = o.x + (x - o.x) / g * r; SNAP.z = o.z + (z - o.z) / g * r; }
  return SNAP;
}
function strain(dog, ctx, dt, x, z, ev) {
  const th = dog.thing, p = bites(ctx) && dog.onLead && ctx.owner ? snapAt(dog, ctx) : null;
  if (!p || (p.x === x && p.z === z)) { th.strain = false; th.lungeT = 0; return false; }
  const T = tune(ctx), B = T.hoseBite.lead, gap = Math.hypot(p.x - dog.x, p.z - dog.z);
  th.strain = true;
  if (th.lungeT > 0) {
    th.lungeT = Math.max(0, th.lungeT - dt);
    const g = Math.hypot(x - dog.x, z - dog.z) || 1;
    move(dog, ctx, dt, [(x - dog.x) / g * B.speed, (z - dog.z) / g * B.speed], STOP);
  } else if (gap > STRAIN_AT) {
    th.at = false;
    const want = round(dog, ctx, seek(dog, ctx, p.x, p.z, T.things.run, AT));
    if (!want) return go(dog, next(dog), ctx), true;
    move(dog, ctx, dt, want, ACCEL);
  } else {
    th.at = true;
    const want = gap > AT ? round(dog, ctx, seek(dog, ctx, p.x, p.z, T.things.run, AT)) : null;
    move(dog, ctx, dt, want || STILL, want ? ACCEL : STOP);
    if ((th.lungeIn -= dt) <= 1e-9) { th.lungeIn = B.every; th.lungeT = B.for; if (ev) ev.push('hose:lunge'); }
  }
  if (th.at) { dog.wind += th.wind; look(dog, x, z, dt); }
  return true;
}

const STRAIN_AT = 0.5;
const ROUND_AT = 0.75, ROUND_COS = 0.7, ROUND_LOOK = 0.6, ROUND = [0, 0];
function round(dog, ctx, want) {
  const o = ctx.owner;
  if (!want || !o || !bites(ctx)) return want;
  const ax = o.x - dog.x, az = o.z - dog.z, g = Math.hypot(ax, az), sp = Math.hypot(want[0], want[1]);
  if (g > ROUND_AT || g < 1e-6 || sp < 1e-6 || (ax * want[0] + az * want[1]) / (g * sp) < ROUND_COS) return want;
  let k = -az * want[0] + ax * want[1] >= 0 ? sp / g : -sp / g;
  const rects = herRects(ctx, dog), clear = q => los(dog.x, dog.z, dog.x - az / g * q * ROUND_LOOK, dog.z + ax / g * q * ROUND_LOOK, rects);
  if (!clear(Math.sign(k)) && clear(-Math.sign(k))) k = -k;
  ROUND[0] = -az * k; ROUND[1] = ax * k;
  return ROUND;
}

function sameSide(dog, ctx, x, z) {
  const here = region(ctx, dog.x, dog.z);
  return !!here && here === region(ctx, x, z);
}

function clear(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.resist = 0; }

function to(dog, ctx, dt, x, z, speed) {
  if (Math.hypot(x - dog.x, z - dog.z) <= AT) { dog.thing.at = true; return true; }
  const want = seek(dog, ctx, x, z, speed);
  if (!want || dog.stateT > tune(ctx).things.fetchFor) { go(dog, next(dog), ctx); return false; }
  move(dog, ctx, dt, want, ACCEL);
  return false;
}

function settle(dog, ctx, dt, speed, wiggle) {
  const th = dog.thing, u = ctx.use;
  if (dog.loose) return go(dog, next(dog), ctx);
  if (!th.at && !to(dog, ctx, dt, th.x, th.z, speed)) return;
  move(dog, ctx, dt, STILL, STOP);
  look(dog, th.lx, th.lz, dt);
  dog.wiggling = wiggle;
  if (!(u && u.id === th.id && !u.working) && (th.left -= dt) <= 0) go(dog, next(dog), ctx);
}

function fetched(dog, ctx) {
  const b = dog.thing.ball;
  if (!b) return ctx.ball || null;
  return b === ctx.ball || b === ctx.parkBall ? b : null;
}
const about = (ctx, p) => (p.kind === 'dog' ? (ctx.parkDogs || []).includes(p)
  : (ctx.cast || []).includes(p) && !(p.downT > 0) && !p.leaving && !p.gone);
function done(dog, ctx) { dog.peel = null; return go(dog, next(dog), ctx); }

function drop(dog, b, back = false) {
  if (!b || b.state !== 'mouth') return;
  if (!back) { b.px = null; b.pz = null; }
  b.state = 'lying'; b.y = 0;
  b.x = dog.x + Math.sin(dog.heading) * NOSE; b.z = dog.z + Math.cos(dog.heading) * NOSE;
  dog.thing.carry = false;
}

function look(dog, x, z, dt) {
  if (Math.hypot(x - dog.x, z - dog.z) > 1e-3) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(x - dog.x, z - dog.z), 10, dt));
}
