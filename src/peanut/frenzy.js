import { los } from '../geom.js?v=0da81a3';
import { easeAngle } from '../ease.js?v=0da81a3';
import { STOP, go, next, seek, move, tune, wrap, backOff } from './core.js?v=0da81a3';
import { overlay } from '../lang.js?v=0da81a3';
import * as ZH from '../zh/peanut/frenzy.js?v=0da81a3';
import { aim, bitOther } from '../parkloose.js?v=0da81a3';

const FRENZY = new Set(['growl', 'frenzy']);
const PAUSE = new Set(['sit', 'come', 'munch', 'hide', 'tug']);
const STILL = [0, 0], BACK = [0, 0];
const RING = { r: 0, green: false, spent: false };
export const BLOCKED_EN = 'Blocked!';
export const BLOCKED = overlay(BLOCKED_EN, ZH.BLOCKED);

export const states = {
  growl: {
    enter: drop,
    step(dog, ctx, dt) {
      if (dog.stateT >= tune(ctx).frenzy.windUp - 1e-9) return go(dog, dog.player ? 'steer' : 'frenzy', ctx);
      move(dog, ctx, dt, STILL, STOP);
      stare(dog, ctx.owner, dt);
    },
  },

  frenzy: {
    enter(dog, ctx) { drop(dog, ctx); dog.dartT = 0; dog.tellT = -1; },
    step(dog, ctx, dt, ev) {
      const F = tune(ctx).frenzy, o = aim(dog, ctx);
      if (dog.tellT >= 0) return tell(dog, ctx, dt, ev, F);
      if (dog.dartT > 0) {
        dog.dartT -= dt;
        move(dog, ctx, dt, dog.dartV, F.accel);
      } else if (dog.blockT > 0) {
        const dx = dog.x - o.x, dz = dog.z - o.z, d = Math.hypot(dx, dz), k = d > 1e-6 && room(dog, ctx, d, F) > 0 ? F.back / d : 0;
        BACK[0] = dx * k; BACK[1] = dz * k;
        move(dog, ctx, dt, BACK, F.accel);
      } else {
        const want = seek(dog, ctx, o.x, o.z, F.charge, F.gap);
        if (want) { want[0] += o.vx || 0; want[1] += o.vz || 0; }
        move(dog, ctx, dt, want || STILL, want ? F.accel : STOP);
      }
      stare(dog, o, dt);
      if (dog.biteT <= 1e-9 && !(dog.blockT > 0) && !(dog.dartT > 0) && Math.hypot(dog.x - o.x, dog.z - o.z) <= F.reach &&
        clear(dog, o, ctx)) {
        if (o !== ctx.owner) return other(dog, ctx, o, F);
        if (grabs(dog, ctx)) return grab(dog, ctx, ev);
        dog.tellT = 0; dog.whiffed = false;
        ev.push('bite:tell');
      }
    },
  },
};

export function peace(dog, ctx) {
  if (ctx.parkChaosOn && !dog.player && !ctx.asPeanut) { dog.peaceT = tune(ctx).frenzy.peace; dog.peaceCap = dog.zoom; }
}

export function frenzied(dog, ctx, dt, ev) {
  const F = tune(ctx).frenzy;
  if (dog.peaceT > 0) dog.zoom = Math.min(dog.zoom, dog.peaceCap);
  if (ctx.herBodyOn && dog.wobble && !ctx.bump) {
    dog.dizzy = Math.max(0, dog.dizzy - dt);
    if (!(dog.dizzy > 0)) dog.wobble = false;
  }
  if (dog.frenzy) {
    dog.biteT -= dt; dog.blockT -= dt;
    if (dog.state !== 'frenzy') dog.tellT = -1;
    if (dog.zoom <= F.out + 1e-9) {
      dog.frenzy = false; dog.dartT = 0; dog.blockT = 0; dog.leadGrabbed = false; dog.tellT = -1;
      ev.push('calmed');
      peace(dog, ctx);
      if (ctx.herBodyOn) { dog.dizzy = Math.max(dog.dizzy || 0, F.dizzyFor); dog.wobble = true; }
      if (FRENZY.has(dog.state)) go(dog, next(dog), ctx);
    } else if (!dog.player && !FRENZY.has(dog.state) && !PAUSE.has(dog.state)) go(dog, 'frenzy', ctx);
    return;
  }
  if (dog.zoom >= F.at - 1e-9 && couldGoFor(dog, ctx)) {
    dog.frenzy = true; dog.biteT = 0; dog.blockT = 0; dog.dartT = 0; dog.leadGrabbed = false;
    dog.tellT = -1; dog.whiffed = false;
    go(dog, 'growl', ctx);
    ev.push('frenzy');
  }
}

export const frenzyWind = (dog, ctx) => (dog.state === 'sit' ? -tune(ctx).frenzy.sitCalm : 0);

export function frenzyPull(dog, owner, ctx, ev = null) {
  const T = tune(ctx), F = T.frenzy;
  if (dog.onLead) {
    const tug = ctx.tug || (ctx.tug = { tug: 0 });
    tug.tug = Math.min(T.tugMax, tug.tug + T.tugAdd);
  }
  if (dog.player) {
    hit(dog, owner, ctx, F, F.pullCalm);
    return true;
  }
  if (dog.state !== 'frenzy' || !(dog.tellT >= 0) || dog.whiffed) return true;
  if (dog.tellT < F.tell - F.window - 1e-9) {
    dog.whiffed = true;
    if (ev) ev.push('whiff');
    return true;
  }
  hit(dog, owner, ctx, F, F.blockCalm);
  if (ctx.parkChaosOn) dog.blockT = F.blockBack;
  if (!dog.onLead) owner.fends = (owner.fends || 0) + 1;
  dog.tellT = -1;
  dog.biteT = F.biteEvery;
  if (!(ctx.ownerDay && !dog.player)) ctx.thought = { text: BLOCKED, t: F.popFor, pop: true };
  if (ev) ev.push('blocked');
  return true;
}

export function ringOf(dog, F, out = RING) {
  if (dog.state !== 'frenzy' || !(dog.tellT >= 0)) return null;
  out.r = F.ring + (F.ringTo - F.ring) * Math.min(1, dog.tellT / F.tell);
  out.spent = !!dog.whiffed;
  out.green = !out.spent && dog.tellT >= F.tell - F.window - 1e-9;
  return out;
}

export function leadEnd(dog, ctx, dt) {
  const T = tune(ctx), F = T.frenzy, o = ctx.owner, d = Math.hypot(dog.x - o.x, dog.z - o.z);
  if (d >= T.leadLength - F.slack || dog.stateT >= T.leadLength / F.dart.speed) return true;
  backOff(dog, ctx, dt, o, F.dart.speed, F.accel);
  return false;
}


function grabs(dog, ctx) {
  if (!dog.onLead || dog.player || dog.leadGrabbed || ctx.match) return false;
  dog.leadGrabbed = true;
  const odds = tune(ctx).tug.leadGrab;
  return odds > 0 && (ctx.rand || Math.random)() < odds;
}
function grab(dog, ctx, ev) {
  dog.leadGrabbed = true;
  dog.vx = 0; dog.vz = 0;
  dog.thing.at = false;
  go(dog, 'tug', ctx);
  ev.push('leadGrab');
}

export const couldGoFor = (dog, ctx) => !dog.player && dog.state !== 'sleep' && dog.state !== 'romp' && atYou(dog, ctx, tune(ctx).frenzy);
function atYou(dog, ctx, F) {
  const o = ctx.owner;
  if (!o || o.inBed || o.couch) return false;
  if (dog.onLead) return true;
  return Math.hypot(o.x - dog.x, o.z - dog.z) <= F.near && clear(dog, o, ctx);
}
const clear = (dog, o, ctx) => los(dog.x, dog.z, o.x, o.z, ctx.leadRects || ctx.solidRects || []);
const room = (dog, ctx, d, F) => (dog.onLead ? Math.max(0, tune(ctx).leadLength - F.slack - d) : Infinity);

function drop(dog) {
  dog.path = null; dog.target = null; dog.urge = null; dog.mark = null; dog.strain = false; dog.car = null;
}

function tell(dog, ctx, dt, ev, F) {
  const o = ctx.owner;
  dog.tellT += dt;
  const there = Math.hypot(dog.x - o.x, dog.z - o.z) <= F.reach;
  const want = there ? null : seek(dog, ctx, o.x, o.z, F.charge, F.gap);
  if (want) { want[0] += o.vx || 0; want[1] += o.vz || 0; }
  move(dog, ctx, dt, want || STILL, want ? F.accel : STOP);
  stare(dog, o, dt);
  if (dog.tellT < F.tell - 1e-9) return;
  dog.tellT = -1;
  if (Math.hypot(dog.x - o.x, dog.z - o.z) <= F.reach && clear(dog, o, ctx)) bite(dog, ctx, F, ev);
}

export function hit(dog, owner, ctx, F, calm) {
  const dx = dog.x - owner.x, dz = dog.z - owner.z, d = Math.hypot(dx, dz);
  dog.blockT = F.pullBlock;
  dog.dartT = 0;
  dog.zoom = Math.max(0, dog.zoom - calm);
  const kick = Math.min(F.shove, F.accel * room(dog, ctx, d, F));
  if (d > 1e-6) { dog.vx += dx / d * kick; dog.vz += dz / d * kick; }
}

function other(dog, ctx, p, F) {
  const D = F.dart;
  bitOther(ctx, dog, p);
  dog.biteT = F.biteEvery;
  dog.side = dog.side > 0 ? -1 : 1;
  const a = Math.atan2(dog.x - p.x, dog.z - p.z) + dog.side * D.turn;
  dog.dartV[0] = Math.sin(a) * D.speed; dog.dartV[1] = Math.cos(a) * D.speed;
  dog.dartT = D.seconds;
}

function bite(dog, ctx, F, ev) {
  const o = ctx.owner, D = F.dart;
  ev.push('bite', 'bite:ow');
  dog.bites = (dog.bites || 0) + 1;
  dog.biteT = F.biteEvery;
  dog.side = dog.side > 0 ? -1 : 1;
  const a = Math.atan2(dog.x - o.x, dog.z - o.z) + dog.side * D.turn;
  dog.dartV[0] = Math.sin(a) * D.speed; dog.dartV[1] = Math.cos(a) * D.speed;
  dog.dartT = D.seconds;
}

function stare(dog, o, dt) { dog.heading = wrap(easeAngle(dog.heading, Math.atan2(o.x - dog.x, o.z - dog.z), 10, dt)); }
