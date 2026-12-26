import { los, inRect } from '../geom.js?v=f075809';
import { easeAngle } from '../ease.js?v=f075809';
import { ACCEL, STOP, ARRIVE, go, next, seek, move, tune, wrap, isClose, bringClose } from './core.js?v=f075809';
import { bondK } from '../bond.js?v=f075809';
import { jumpedOn } from '../people.js?v=f075809';
import { greetable } from '../parkdogs.js?v=f075809';
import { myPull, gripK } from '../lead.js?v=f075809';

const REACT = new Set(['roam', 'follow', 'loose', 'ask', 'content']);
const PATTED = new Set(['sit', ...REACT]);
const ON = new Set(['lunge', 'jump']);
const EASE = 0.05;
const TOUCH = 0.1;
const NOSE = 0.71, LOOK = 0.62;
const STILL = [0, 0], EMPTY = [], RUSH = [0, 0];
const REACTED = { pull: 0, wind: 0, held: false };
const ROMP = 8;
const ALERT = '!';

export const states = {
  lunge: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt) {
      const p = dog.mark, T = tune(ctx);
      if (!present(ctx, p)) return drop(dog, ctx);
      if (p.kind === 'dog') return atDog(dog, ctx, dt, p, T);
      const d = Math.hypot(p.x - dog.x, p.z - dog.z), touch = (dog.r || T.body.r) + p.r;
      if (d > T.social.giveUp) return leave(dog, ctx);
      strain(dog, ctx);
      if (d <= (dog.strain ? noseOff(dog, ctx, p, touch) : touch) + TOUCH) return go(dog, 'jump', ctx);
      const want = chase(dog, ctx, p, 0);
      if (!want) return leave(dog, ctx);
      move(dog, ctx, dt, want, ACCEL);
    },
  },

  jump: {
    enter(dog) { dog.path = null; dog.jumpT = 0; dog.upAt = -Infinity; },
    step(dog, ctx, dt, ev) {
      const p = dog.mark, T = tune(ctx), S = T.social;
      if (!present(ctx, p)) return drop(dog, ctx);
      const d = Math.hypot(p.x - dog.x, p.z - dog.z), touch = (dog.r || T.body.r) + p.r;
      if (d > S.giveUp) return leave(dog, ctx);
      dog.jumpT -= dt;
      if (p.pose === 'sit' && dog.zoom < S.calm) return greet(dog, ctx, p, S.hello);
      if (d <= S.lungeReach && dog.jumpT <= 0) {
        dog.jumpT = S.jumpEvery;
        if (lands(dog, ctx)) {
          ev.push('jumped:' + p.id);
          dog.upAt = dog.stateT;
          jumpOn(p, S, dog, ctx);
          if (p.downT > 0) return leave(dog, ctx);
        }
      }
      strain(dog, ctx);
      const stop = noseOff(dog, ctx, p, touch);
      const want = d > stop ? chase(dog, ctx, p, stop) : ctx.parkChaosOn && d < stop - EASE ? easeBack(dog, p, d, stop, T) : null;
      move(dog, ctx, dt, want || STILL, want ? ACCEL : STOP);
      face(dog, p, dt);
    },
  },

  lock: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.strain = false; },
    step(dog, ctx, dt) {
      move(dog, ctx, dt, STILL, STOP);
      const q = dog.lockOn;
      if (q) face(dog, q, dt);
    },
  },

  rush: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const q = dog.rushAt, T = tune(ctx), E = T.park;
      if (!q || dog.stateT >= E.goFor || (live(q) && !present(ctx, q))) { dog.rushAt = null; dog.strain = false; return go(dog, next(dog), ctx); }
      const d = Math.hypot(q.x - dog.x, q.z - dog.z);
      if (live(q) && d <= (q.kind === 'dog' ? T.dogs.lungeReach : T.social.lungeReach)) {
        dog.rushAt = null;
        return q.kind === 'dog' ? lungeAtDog(dog, ctx, q, ev) : lungeAt(dog, ctx, q);
      }
      if (!live(q) && d <= E.goReach) { dog.rushAt = null; dog.strain = false; return go(dog, next(dog), ctx); }
      strain(dog, ctx);
      const want = seek(dog, ctx, q.x, q.z, T.dogMax, 0);
      if (!want) { dog.rushAt = null; return go(dog, next(dog), ctx); }
      move(dog, ctx, dt, want, ACCEL);
      face(dog, q, dt);
    },
  },

  surge: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.mark = null; },
    step(dog, ctx, dt, ev) {
      const q = dog.surgeAt, T = tune(ctx);
      if (!q || dog.stateT >= T.surge.giveUp || !present(ctx, q) || !los(dog.x, dog.z, q.x, q.z, ctx.sightRects || EMPTY)) return go(dog, next(dog), ctx);
      if (Math.hypot(q.x - dog.x, q.z - dog.z) <= (q.kind === 'dog' ? T.dogs.lungeReach : T.social.lungeReach)) {
        return q.kind === 'dog' ? lungeAtDog(dog, ctx, q, ev) : lungeAt(dog, ctx, q);
      }
      strain(dog, ctx);
      const want = seek(dog, ctx, q.x, q.z, T.dogMax, 0);
      if (!want) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, want, ACCEL);
      face(dog, q, dt);
    },
    exit(dog, ctx) {
      dog.surgeAt = null; dog.strain = false;
      const th = ctx.thought;
      if (th && th.text === ALERT) ctx.thought = th.was && th.was.t > 1e-9 ? th.was : null;
    },
  },

  romp: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.strain = false; dog.mark = null; dog.romp = 'run'; },
    step(dog, ctx, dt) {
      const c = ctx.ladder && ctx.ladder.chase;
      if (!c || c.peanut) { dog.romp = null; return go(dog, next(dog), ctx); }
      dog.romp = c.phase;
      const wp = c.phase === 'wrestle' ? c.w.phase : null, going = c.phase === 'run' || c.phase === 'close' || wp === 'chase';
      if (!going && !wp) { move(dog, ctx, dt, STILL, STOP); face(dog, c.dog, dt); return; }
      const T = tune(ctx), dx = c.hx - dog.x, dz = c.hz - dog.z, d = Math.hypot(dx, dz);
      const sp = Math.min(T.dogMax, going ? (wp ? T.wrestle.run : T.ladder.loop.speed) + ARRIVE * d : T.wrestle.snap * d), k = d > 1e-6 ? sp / d : 0;
      RUSH[0] = dx * k; RUSH[1] = dz * k;
      move(dog, ctx, dt, RUSH, ROMP);
      if (wp === 'roll') dog.heading = wrap(dog.heading + T.wrestle.spin * dt);
      else if (wp && !going) face(dog, c.dog, dt);
    },
  },

  slats: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.mark = null; },
    exit(dog, ctx) {
      const L = dog.fenceLock, q = ctx && ctx.fenceDog;
      if (L && L.wrestled) { dog.puffT = tune(ctx).wrestle.puff; if (q) q.puffT = dog.puffT; }
      unSlats(dog, q);
      dog.fenceLock = null; dog.strain = false;
    },
    step(dog, ctx, dt, ev) {
      const q = ctx.fenceDog, L = dog.fenceLock, T = tune(ctx), K = T.fenceLock, o = ctx.owner;
      if (!q || !L || !dog.onLead || dog.loose || dog.player || ctx.match || offSlats(dog, q) > K.rearm) return go(dog, next(dog), ctx);
      L.t += dt;
      L.out = Math.max(0, L.out - K.skid * dt);
      if ((L.barkT -= dt) <= 1e-9) { L.barkT = T.daily.friend.barkEvery; ev.push('fence:bark'); }
      dog.strain = !!(ctx.lead && ctx.lead.taut);
      if (slatsWrestle(dog, ctx, dt, ev, q, L, T)) return;
      const s = q.line > q.front ? 1 : -1, sx = L.x, sz = q.front - s * (T.dogs.short + NOSE), back = L.out * K.drag;
      let gx = sx - dog.x, gz = sz - dog.z;
      if (o && back > 0) {
        const ox = o.x - sx, oz = o.z - sz, od = Math.hypot(ox, oz), k = od > 1e-6 ? Math.min(back, Math.max(0, od - T.close.gap)) / od : 0;
        gx += ox * k; gz += oz * k;
      }
      const g = Math.hypot(gx, gz), sp = Math.min(T.dogMax, ARRIVE * g);
      RUSH[0] = g > 1e-6 ? gx / g * sp : 0; RUSH[1] = g > 1e-6 ? gz / g * sp : 0;
      move(dog, ctx, dt, RUSH, RUSH[0] || RUSH[1] ? ACCEL : STOP);
      face(dog, q, dt);
      offFence(dog, q);
    },
  },

  hello: {
    enter(dog, ctx) {
      dog.path = null; dog.target = null; dog.urge = null;
      dog.zoom = Math.max(0, dog.zoom - tune(ctx).social.helloCalm);
    },
    step(dog, ctx, dt) {
      const p = dog.mark;
      if (!p || !(ctx.cast || EMPTY).includes(p)) return drop(dog, ctx);
      if (dog.stateT >= dog.helloFor - 1e-9) {
        const sat = dog.sat;
        alone(p, ctx);
        dog.mark = null; dog.sat = -1;
        if (!(sat >= 0)) return go(dog, next(dog), ctx);
        go(dog, 'sit', ctx);
        dog.stateT = sat;
        return;
      }
      move(dog, ctx, dt, STILL, STOP);
      face(dog, p, dt);
    },
  },
};

export function reaction(dog, p, ctx) {
  const S = tune(ctx).social;
  if (p.family || p.apart) return { pull: 0, wind: 0, odds: 0 };
  const k = boost(p, S), calm = settledWith(dog, p);
  return { pull: S.personPull * (1 - calm) * k, wind: S.personWind * (1 - calm) * k, odds: oddsOf(dog, p, S) };
}

export function dogReaction(dog, q, ctx) {
  return react(dog, q, ctx, Math.hypot(q.x - dog.x, q.z - dog.z), { pull: 0, wind: 0, held: false });
}

export function meet(dog, ctx, dt, ev) {
  const drawn = dog.drawn || (dog.drawn = [0, 0]), cast = ctx.cast || EMPTY;
  drawn[0] = 0; drawn[1] = 0; dog.wind = 0;
  if (dog.puffT > 0) dog.puffT = Math.max(0, dog.puffT - dt);
  if (!ON.has(dog.state)) dog.strain = false;
  if (dog.frenzy) return;
  const T = tune(ctx), S = T.social, sight = ctx.sightRects || EMPTY;
  const at = dogsAbout(dog, ctx, T, drawn), dogs = dog.wind > 0;
  if (fenceAbout(dog, ctx, T, ev)) return;
  let near = null, nd = Infinity, wind = 0, settling = 0, asker = null;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (p.family || p.apart || p.seated || p.downT > 0) continue;
    const d = Math.hypot(p.x - dog.x, p.z - dog.z);
    if (d > S.see || !los(dog.x, dog.z, p.x, p.z, sight)) continue;
    if (d <= S.settleNear) settling = Math.max(settling, p.kind === 'kid' ? 0.5 : 1);
    if (p.asking && d <= T.kid.reach) asker = p;
    if (p.leaveT > 0 || (dog.mark === p && dog.state === 'hello')) continue;
    wind = Math.max(wind, S.personWind * (1 - settledWith(dog, p)) * boost(p, S));
    if (d < nd) { near = p; nd = d; }
  }
  if (settling && !dogs && dog.zoom < S.calm && !ON.has(dog.state)) {
    dog.settle = Math.min(1, (dog.settle || 0) + S.settleRate * settling * dt);
  }
  dog.wind += wind;
  if (dog.onLead && ctx.lead && ctx.lead.pulling) dog.wind += S.pullWind * (dog.player ? T.asPeanut.pullWind : 1);
  if (near) {
    const pull = S.personPull * (1 - settledWith(dog, near)) * boost(near, S);
    drawn[0] += (near.x - dog.x) / Math.max(nd, 1e-6) * pull; drawn[1] += (near.z - dog.z) / Math.max(nd, 1e-6) * pull;
  }
  const peace = dog.peaceT > 0;
  const k = isClose(dog) || peace ? 0 : bondK(ctx, 'pull');
  drawn[0] *= k; drawn[1] *= k;
  if (at && !peace && REACT.has(dog.state) && !(!dog.player && dog.zoom < T.parkwalk.calmBelow && greetable(at))) return lungeAtDog(dog, ctx, at, ev);
  if (asker) return askRule(dog, ctx, asker, T);
  if (surgeAbout(dog, ctx, T, sight, ev)) return;
  if (near && !near.asking && nd <= S.lungeReach && REACT.has(dog.state)) {
    if (near.pose === 'sit') {
      if (peace || dog.zoom < S.calm) greet(dog, ctx, near, S.hello);
      else lungeAt(dog, ctx, near);
    } else if (!peace && (ctx.rand || Math.random)() < oddsOf(dog, near, S)) lungeAt(dog, ctx, near);
    else greet(dog, ctx, near, S.hello);
  }
}

export function closeness(dog, ctx) {
  const T = tune(ctx), sight = ctx.sightRects || EMPTY, cast = ctx.cast || EMPTY, parks = ctx.parkDogs || EMPTY;
  let c = 0;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (!p.family && !p.apart && !p.seated) c = Math.max(c, nearness(dog, p, T.social.see, sight));
  }
  for (let i = 0; i < parks.length; i++) c = Math.max(c, nearness(dog, parks[i], T.dogs.see, sight));
  if (ctx.fenceDog) c = Math.max(c, nearness(dog, ctx.fenceDog, T.dogs.see, sight));
  const q = dog.lockOn;
  if (q) c = Math.max(c, Math.max(0, 1 - Math.hypot(q.x - dog.x, q.z - dog.z) / T.park.see) * (q.pull ?? 1));
  return c;
}

export function setOff(dog, ctx, it) {
  dog.rushAt = it;
  dog.lockOn = null;
  go(dog, 'rush', ctx);
}

export function surgeCaught(dog, ctx, ev) {
  if (dog.state !== 'surge') return false;
  const o = ctx.owner, tug = ctx.tug ? ctx.tug.tug : 0;
  const g = o ? Math.hypot(dog.x - o.x, dog.z - o.z) : 0;
  const away = o && g > 1e-6 ? -((o.vx || 0) * (dog.x - o.x) + (o.vz || 0) * (dog.z - o.z)) / g : 0;
  if (myPull(tug, away, gripK(ctx)) < tune(ctx).surge.pull) return false;
  if (dog.surgeAt) alone(dog.surgeAt, ctx);
  dog.surgeAge = dog.stateT;
  if (ev) ev.push('surge:caught');
  return true;
}

export function fenceTug(dog, ctx, ev) {
  const L = dog.fenceLock;
  if (!L || dog.state !== 'slats') return false;
  L.out = Math.min(1, L.out + tune(ctx).fenceLock.tap);
  L.lastPull = ctx.time || 0;
  unSlats(dog, ctx.fenceDog);
  if (ev) ev.push('fence:tug');
  if (L.out < 1 - 1e-9) return true;
  if (ev) ev.push('fence:out');
  go(dog, next(dog), ctx);
  bringClose(dog, ctx, ev);
  return true;
}
export const fenceLocked = game => !!game.dog && game.dog.state === 'slats' && !!game.dog.fenceLock;

const SLATS_CYCLE = ['box', 'bow', 'chase'];
const AT = [0, 0];
function slatsWrestle(dog, ctx, dt, ev, q, L, T) {
  const W = T.wrestle, w = L.w;
  if (!w.phase) {
    if (L.out > 0 || L.t < W.idle - 1e-9 || (ctx.time || 0) - L.lastPull < W.idle - 1e-9) return false;
    L.wrestled = true;
    dog.wrestle = L.hw; q.wrestle = L.qw;
    const o = ctx.owner;
    w.dir = o && o.x < L.x ? -1 : 1;
    slatsPhase(dog, ctx, ev, q, L, 'box');
  } else if ((w.t += dt) >= (w.phase === 'box' ? W.slats.box : W.for[w.phase]) - 1e-9) {
    slatsPhase(dog, ctx, ev, q, L, SLATS_CYCLE[(SLATS_CYCLE.indexOf(w.phase) + 1) % SLATS_CYCLE.length]);
  }
  L.hw.t = L.qw.t = w.t;
  const s = q.line > q.front ? 1 : -1, up = w.phase === 'box';
  if (up && w.t > 0 && (L.rattleT -= dt) <= 1e-9) rattle(dog, ev, q, L, W);
  AT[0] = L.x + (w.phase === 'chase' ? w.dir * W.slats.run * Math.sin(2 * Math.PI * w.t / W.for.chase) : 0);
  AT[1] = q.front - s * (up ? W.slats.off : T.dogs.short + NOSE);
  const o = ctx.owner;
  if (o) {
    const R = T.leadLength - W.slack, gx = AT[0] - o.x, gz = AT[1] - o.z, g = Math.hypot(gx, gz);
    if (g > R) { AT[0] = o.x + gx / g * R; AT[1] = o.z + gz / g * R; }
  }
  AT[0] = Math.min(q.run[1], Math.max(q.run[0], AT[0]));
  const gx = AT[0] - dog.x, gz = AT[1] - dog.z, g = Math.hypot(gx, gz), sp = Math.min(T.dogMax, W.snap * g);
  RUSH[0] = g > 1e-6 ? gx / g * sp : 0; RUSH[1] = g > 1e-6 ? gz / g * sp : 0;
  move(dog, ctx, dt, RUSH, ROMP);
  if (w.phase !== 'chase') face(dog, q, dt);
  if (!up) offFence(dog, q);
  return true;
}
function slatsPhase(dog, ctx, ev, q, L, p) {
  const w = L.w;
  w.phase = p; w.t = 0;
  L.hw.phase = L.qw.phase = p;
  if (p !== 'box') return;
  ev.push('wrestle:box');
  rattle(dog, ev, q, L, tune(ctx).wrestle);
}
function rattle(dog, ev, q, L, W) {
  L.rattleT = W.rattleEvery;
  q.rattle.x = (dog.x + q.x) / 2; q.rattle.t = 0;
  ev.push('slats:rattle');
}
function unSlats(dog, q) {
  const L = dog.fenceLock;
  if (!L || !L.w.phase) return;
  L.w.phase = null; L.hw.phase = L.qw.phase = null;
  if (dog.wrestle === L.hw) dog.wrestle = null;
  if (q && q.wrestle === L.qw) q.wrestle = null;
}

export function pulledOff(dog, ctx) {
  if (!dog.mark || !(ON.has(dog.state) || dog.state === 'hello')) return false;
  const p = dog.mark;
  if (p.kind !== 'dog' && !(p.eager > 0)) alone(p, ctx);
  if (p.kind === 'dog') p.surged = true;
  dog.mark = null;
  return true;
}

export function calmNear(dog, ctx) {
  const cast = ctx.cast, S = tune(ctx).social;
  if (!cast) return;
  let k = 0;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (!p.family && !p.apart && !p.seated && !(p.downT > 0) && Math.hypot(p.x - dog.x, p.z - dog.z) <= S.settleNear) k = Math.max(k, p.kind === 'kid' ? 0.5 : 1);
  }
  if (k) dog.settle = Math.min(1, (dog.settle || 0) + S.settleTreat * k);
}


const boost = (p, S) => (p.kind === 'kid' ? S.kidBoost : 1);
const settledWith = (dog, p) => (p.eager > 0 ? 0 : dog.settle || 0);
function oddsOf(dog, p, S) {
  if (p.eager > 0) return 1;
  const s = dog.settle || 0;
  return Math.min(1, (S.lungeOdds[0] + (S.lungeOdds[1] - S.lungeOdds[0]) * s) * boost(p, S));
}


function surgeAbout(dog, ctx, T, sight, ev) {
  const U = T.surge, cast = ctx.cast || EMPTY, parks = ctx.parkDogs || EMPTY, road = ctx.street && ctx.street.road, o = ctx.owner;
  const can = !dog.player && !(dog.peaceT > 0) && !!dog.onLead && !isClose(dog) && REACT.has(dog.state) &&
    !(road && (inRect(dog.x, dog.z, road) || (o && inRect(o.x, o.z, road))));
  let q = null, qd = Infinity;
  for (let i = 0; i < parks.length + cast.length; i++) {
    const c = i < parks.length ? parks[i] : cast[i - parks.length], d = Math.hypot(c.x - dog.x, c.z - dog.z);
    if (c.surged && d > U.rearm) c.surged = false;
    if (!can || c.surged || d > U.at || d >= qd || !surgeable(dog, c, ctx, T) || !los(dog.x, dog.z, c.x, c.z, sight)) continue;
    q = c; qd = d;
  }
  if (!q) return false;
  q.surged = true;
  const odds = Math.min(1, surgeOdds(q, U) * bondK(ctx, 'pull'));
  if (!(odds > 0) || !((ctx.rand || Math.random)() < odds)) return false;
  dog.surgeAt = q;
  go(dog, 'surge', ctx);
  ev.push('surge');
  const was = ctx.thought && ctx.thought.text !== ALERT ? ctx.thought : null;
  ctx.thought = { text: ALERT, t: Infinity, pop: true, was };
  return true;
}
function surgeable(dog, c, ctx, T) {
  const calm = dog.zoom < T.parkwalk.calmBelow;
  if (c.kind === 'dog') return !(c.leaveT > 0) && c.state !== 'romp' && !(calm && greetable(c));
  if (c.family || c.apart || c.seated || c.downT > 0 || c.leaveT > 0 || c.eager > 0 || c.asking || c.pose === 'sit') return false;
  if (calm) { const parks = ctx.parkDogs || EMPTY; for (let i = 0; i < parks.length; i++) if (parks[i].owner === c && greetable(parks[i])) return false; }
  return true;
}
function surgeOdds(c, U) {
  if (c.kind === 'dog') return U.odds[c.level] || 0;
  return c.kind === 'kid' ? U.odds.kid : c.look === 'jogger' ? U.odds.jogger : U.odds.adult;
}


function dogsAbout(dog, ctx, T, drawn) {
  const D = T.dogs, parks = ctx.parkDogs || EMPTY, fence = ctx.fenceDog, n = parks.length + (fence ? 1 : 0);
  const sight = ctx.sightRects || EMPTY, balking = dog.state === 'balk';
  let at = null, ad = Infinity;
  for (let i = 0; i < n; i++) {
    const q = i < parks.length ? parks[i] : fence, dx = q.x - dog.x, dz = q.z - dog.z, d = Math.hypot(dx, dz);
    if (!q.armed && d > D.rearm) q.armed = true;
    if (q.leaveT > 0) continue;
    if (dog.state === 'greet' && dog.greet === q.id) continue;
    if (d > D.see || !los(dog.x, dog.z, q.x, q.z, sight)) continue;
    const r = react(dog, q, ctx, d, REACTED);
    if (d > 1e-6) { drawn[0] += dx / d * r.pull; drawn[1] += dz / d * r.pull; }
    if (!(balking && q === fence)) dog.wind += r.wind;
    if (d <= D.lungeReach && d < ad && !q.friend) { at = q; ad = d; }
  }
  return at;
}

function fenceAbout(dog, ctx, T, ev) {
  const q = ctx.fenceDog, K = T.fenceLock;
  if (!q || !q.friend) return false;
  if (q.lockSpent && offSlats(dog, q) > K.rearm) q.lockSpent = false;
  if (q.lockSpent || dog.player || dog.peaceT > 0 || !dog.onLead || dog.loose || !REACT.has(dog.state) || ctx.match || (ctx.park && ctx.park.on)) return false;
  if (dog.x < q.run[0] || dog.x > q.run[1]) return false;
  const s = q.line > q.front ? 1 : -1, out = (q.front - dog.z) * s;
  if (out < 0 || out > K.reach) return false;
  const road = ctx.street && ctx.street.road, o = ctx.owner;
  if (road && (inRect(dog.x, dog.z, road) || (o && inRect(o.x, o.z, road)))) return false;
  q.lockSpent = true;
  dog.fenceLock = { out: 0, t: 0, lastPull: -Infinity, barkT: 0, x: dog.x, wrestled: false, rattleT: 0,
    w: { phase: null, t: 0, dir: 1 }, hw: { phase: null, t: 0, with: q, bark: Infinity, slams: false },
    qw: { phase: null, t: 0, with: dog, bark: Infinity, slams: false } };
  go(dog, 'slats', ctx);
  ev.push('fence:lock');
  return true;
}
function offSlats(dog, q) {
  const dx = Math.max(q.run[0] - dog.x, 0, dog.x - q.run[1]);
  return Math.hypot(dx, q.front - dog.z);
}

function react(dog, q, ctx, d, out) {
  const D = tune(ctx).dogs, k = d > D.see ? 0 : (D.levels[q.level] || 0) * (1 - d / D.see) ** 2;
  out.held = k > 0 && heldFrom(dog, q, ctx);
  out.pull = D.pullMax * k;
  out.wind = D.wind * k * (out.held ? D.heldWind : 1);
  return out;
}
function heldFrom(dog, q, ctx) {
  const o = ctx.owner;
  return !!dog.onLead && !!(ctx.lead && ctx.lead.taut) && !!o && (dog.x - o.x) * (q.x - dog.x) + (dog.z - o.z) * (q.z - dog.z) > 0;
}

function lungeAtDog(dog, ctx, q, ev) {
  if (q.armed) { q.armed = false; ev.push('lunged:' + q.id); }
  lungeAt(dog, ctx, q);
}

function atDog(dog, ctx, dt, q, T) {
  const D = T.dogs, dx = q.x - dog.x, dz = q.z - dog.z, d = Math.hypot(dx, dz);
  if (d > D.giveUp) return drop(dog, ctx);
  dog.strain = !!dog.onLead && !!(ctx.lead && ctx.lead.taut);
  if (q.fence) {
    const s = q.line > q.front ? 1 : -1, gx = q.x - dog.x, gz = q.front - s * (D.short + NOSE) - dog.z, g = Math.hypot(gx, gz);
    const sp = Math.min(T.dogMax, ARRIVE * g);
    RUSH[0] = (g > 1e-6 ? gx / g * sp : 0) + (q.vx || 0); RUSH[1] = g > 1e-6 ? gz / g * sp : 0;
  } else {
    const stop = NOSE + LOOK * (q.size || 1) + D.short, sp = Math.min(T.dogMax, Math.max(-T.dogTrot, ARRIVE * (d - stop)));
    RUSH[0] = (d > 1e-6 ? dx / d * sp : 0) + (q.vx || 0); RUSH[1] = (d > 1e-6 ? dz / d * sp : 0) + (q.vz || 0);
  }
  move(dog, ctx, dt, RUSH, RUSH[0] || RUSH[1] ? ACCEL : STOP);
  face(dog, q, dt);
  if (q.fence) offFence(dog, q);
}

function offFence(dog, q) {
  const s = q.line > q.front ? 1 : -1, room = (q.front - dog.z) * s;
  if (NOSE * Math.cos(dog.heading) * s <= room) return;
  const a = Math.acos(Math.max(-1, Math.min(1, room / NOSE)));
  dog.heading = (Math.sin(dog.heading) < 0 ? -1 : 1) * (s > 0 ? a : Math.PI - a);
}

function nearness(dog, p, see, sight) {
  const d = Math.hypot(p.x - dog.x, p.z - dog.z);
  return d < see && los(dog.x, dog.z, p.x, p.z, sight) ? 1 - d / see : 0;
}

function askRule(dog, ctx, p, T) {
  if (dog.state === 'hello' && dog.mark === p) return;
  if (dog.state === 'sit' || dog.zoom < T.social.calm) {
    if (PATTED.has(dog.state)) greet(dog, ctx, p, T.kid.pat);
    return;
  }
  if (REACT.has(dog.state) && !(p.leaveT > 0)) lungeAt(dog, ctx, p);
}

function lungeAt(dog, ctx, p) { dog.mark = p; go(dog, 'lunge', ctx); }
function chase(dog, ctx, p, stop) {
  const at = p.at, want = seek(dog, ctx, at ? at[0] : p.x, at ? at[1] : p.z, tune(ctx).dogMax, at ? 0 : stop);
  if (want) { want[0] += p.vx || 0; want[1] += p.vz || 0; }
  return want;
}
function noseOff(dog, ctx, p, touch) {
  const S = tune(ctx).social;
  if (!ctx.parkChaosOn || p.at || (!dog.strain && dog.stateT - dog.upAt < S.onThem)) return touch;
  return Math.max(touch, p.r + (dog.strain ? S.noseHeld : S.nose));
}
function easeBack(dog, p, d, stop, T) {
  const k = d > 1e-6 ? Math.min(T.dogTrot, ARRIVE * (stop - d)) / d : 0;
  RUSH[0] = (dog.x - p.x) * k + (p.vx || 0); RUSH[1] = (dog.z - p.z) * k + (p.vz || 0);
  return RUSH;
}
function greet(dog, ctx, p, seconds) {
  const sat = dog.state === 'sit' ? dog.stateT : -1;
  dog.mark = p; dog.helloFor = seconds;
  go(dog, 'hello', ctx);
  dog.sat = sat;
}

const live = q => q.kind === 'dog' || Object.hasOwn(q, 'pose');
const present = (ctx, p) => !!p && (p.kind === 'dog' ? p === ctx.fenceDog || (ctx.parkDogs || EMPTY).includes(p)
  : !p.family && !p.apart && !p.seated && !(p.downT > 0) && !(p.leaveT > 0) && (ctx.cast || EMPTY).includes(p));
const lands = (dog, ctx) => !dog.onLead || (dog.player ? dog.wonT > 0 : !!(ctx.lead && ctx.lead.dragged));
const strain = (dog, ctx) => { dog.strain = dog.onLead && !lands(dog, ctx); };

function jumpOn(p, S, dog, ctx) {
  if (jumpedOn(ctx, p, dog)) return;
  p.jumps = p.pose === 'sit' ? Math.min(p.jumps + 1, S.dizzyJumps - 1) : p.jumps + 1;
  p.calmT = 0;
  p.dizzy = Math.min(1, p.jumps / S.dizzyJumps);
  if (p.jumps < S.dizzyJumps) return;
  Object.assign(p, { downT: S.downSeconds, pose: 'lie', still: true, vx: 0, vz: 0 });
  p.heading = Math.atan2(dog.x - p.x, dog.z - p.z);
}

function alone(p, ctx) {
  const L = tune(ctx).social.leaveAlone, rand = ctx.rand || Math.random;
  p.leaveT = Math.max(p.leaveT || 0, L[0] + rand() * (L[1] - L[0]));
}
function leave(dog, ctx) { if (dog.mark) alone(dog.mark, ctx); drop(dog, ctx); }
function drop(dog, ctx) { dog.mark = null; dog.strain = false; go(dog, next(dog), ctx); }

function face(dog, p, dt) { dog.heading = wrap(easeAngle(dog.heading, Math.atan2(p.x - dog.x, p.z - dog.z), 10, dt)); }
