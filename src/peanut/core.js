import { slide, glide } from '../geom.js?v=f075809';
import { createStall, unstick } from '../unstick.js?v=f075809';
import { ease, easeAngle } from '../ease.js?v=f075809';
import { route, herRects } from '../route.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';

export const ACCEL = 4, STOP = 10;
export const ARRIVE = 3;
const CLEAR = 0.4;

export const STATES = {};

export function defineStates(map) {
  for (const name of Object.keys(map)) {
    if (Object.hasOwn(STATES, name)) throw new Error(`Peanut already has a state called ${name}`);
  }
  Object.assign(STATES, map);
}

const KEEPS_CLOSE = new Set(['roam', 'follow', 'plant', 'lookback', 'sit', 'squat', 'lean', 'shade']);
export function go(dog, state, ctx) {
  dog.wiggling = false;
  if (dog.closeT > 0 && !KEEPS_CLOSE.has(state)) dog.closeT = 0;
  const was = STATES[dog.state];
  if (was && was.exit) was.exit(dog, ctx);
  dog.state = state;
  dog.stateT = 0;
  STATES[state].enter(dog, ctx);
}

export const next = dog => (dog.player ? 'steer' : dog.onLead ? 'follow' : dog.loose ? 'loose' : 'roam');

export function seek(dog, ctx, x, z, top, stop = 0, rules) {
  const way = route(dog, ctx, x, z, rules);
  return way ? toward(dog, way, Math.min(top, ARRIVE * Math.max(0, way.left - stop))) : null;
}

const WAY = [0, 0], ROUND = [0, 0];
export function move(dog, ctx, dt, want, rate) {
  if (ctx.parkChaosOn && !dog.player) want = roundIt(dog, ctx, dt, want);
  const T = tune(ctx), cap = dog.sprinting ? T.asPeanut.sprintRun : T.dogMax, rects = herRects(ctx, dog), o = ctx.owner;
  let vx = ease(dog.vx, want[0], rate, dt), vz = ease(dog.vz, want[1], rate, dt);
  const sp = Math.hypot(vx, vz);
  if (sp > cap) { vx *= cap / sp; vz *= cap / sp; }
  let dx = vx * dt, dz = vz * dt;
  const ox = o ? dog.x + dx - o.x : 0, oz = o ? dog.z + dz - o.z : 0, d = Math.hypot(ox, oz);
  if (o && d < CLEAR) {
    const ux = d > 1e-6 ? ox / d : -Math.sin(o.heading || 0), uz = d > 1e-6 ? oz / d : -Math.cos(o.heading || 0);
    dx += ux * (CLEAR - d); dz += uz * (CLEAR - d);
    const len = Math.hypot(dx, dz);
    if (len > cap * dt) { dx *= cap * dt / len; dz *= cap * dt / len; }
  }
  const [x, z] = ctx.parkChaosOn && ctx.asPeanut ? glide(dog.x, dog.z, dx, dz, TUNE.body.r, rects, TUNE.body.glide) : slide(dog.x, dog.z, dx, dz, TUNE.body.r, rects);
  dog.vx = (x - dog.x) / dt; dog.vz = (z - dog.z) / dt;
  dog.x = x; dog.z = z;
  const now = Math.hypot(dog.vx, dog.vz);
  if (now > cap) { dog.vx *= cap / now; dog.vz *= cap / now; }
  face(dog, dt);
}

function roundIt(dog, ctx, dt, want) {
  const w = Math.hypot(want[0], want[1]), wants = w > TUNE.unstick.want && !(dog.onLead && ctx.lead && ctx.lead.taut) && !dog.habit;
  const s = dog.stall || (dog.stall = createStall());
  dog.wantSp = wants ? w : 0;
  unstick(s, dog, wants ? want[0] / w : 0, wants ? want[1] / w : 0, wants, dt, TUNE.body.r, herRects(ctx, dog), ROUND);
  if (!wants || s.side <= 0) return want;
  WAY[0] = ROUND[0] * w; WAY[1] = ROUND[1] * w;
  return WAY;
}

const AWAY = [0, 0];
export function backOff(dog, ctx, dt, o, speed, rate) {
  const dx = dog.x - o.x, dz = dog.z - o.z, d = Math.hypot(dx, dz), k = d > 1e-6 ? speed / d : 0, heading = dog.heading;
  AWAY[0] = dx * k; AWAY[1] = dz * k;
  move(dog, ctx, dt, AWAY, rate);
  dog.heading = heading;
  if (Math.hypot(o.x - dog.x, o.z - dog.z) > 1e-3) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(o.x - dog.x, o.z - dog.z), 10, dt));
}

function face(dog, dt) {
  if (Math.hypot(dog.vx, dog.vz) > 0.2) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(dog.vx, dog.vz), 10, dt));
}

export function pulled(dog, want) {
  const p = dog.drawn, q = dog.lure, c = dog.call;
  if (p && !(dog.backT > 0)) { want[0] += p[0]; want[1] += p[1]; }
  if (q) { want[0] += q[0]; want[1] += q[1]; }
  if (c) { want[0] += c[0]; want[1] += c[1]; }
  const l = dog.lifePull;
  if (l) { want[0] += l[0]; want[1] += l[1]; }
  const f = dog.findPull;
  if (f) { want[0] += f[0]; want[1] += f[1]; }
  const b = dog.patPull;
  if (b && b[2]) { want[0] = b[0]; want[1] = b[1]; } else if (b) { want[0] += b[0]; want[1] += b[1]; }
  return want;
}

export function toward(dog, way, speed) {
  const dx = way.x - dog.x, dz = way.z - dog.z, d = Math.hypot(dx, dz);
  return d > 1e-6 ? [dx / d * speed, dz / d * speed] : [0, 0];
}

export const isClose = dog => dog.closeT > 0;
const NO_CLOSE = new Set(['sit', 'munch', 'come', 'tug', 'lock', 'rush', 'surge']);
export function bringClose(dog, ctx, ev) {
  if (dog.player || ctx.match || !dog.onLead || dog.frenzy || NO_CLOSE.has(dog.state)) return;
  dog.closeT = tune(ctx).close.for;
  if (dog.urge === 'dart' || dog.urge === 'cross') dog.urge = null;
  if (ev) ev.push('close');
}
export function closeTick(dog, dt) {
  if (dog.closeT > 0) dog.closeT = !dog.onLead || dog.frenzy || dog.player ? 0 : Math.max(0, dog.closeT - dt);
}

export const tune = ctx => ctx.tune || TUNE;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
