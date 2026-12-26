import { los } from '../geom.js?v=0da81a3';
import { LOOK, plan, walkClear, herRects } from '../route.js?v=0da81a3';
import { go, tune } from './core.js?v=0da81a3';
import { pulledOff, calmNear } from './social.js?v=0da81a3';
import { bondK } from '../bond.js?v=0da81a3';

const FREE = new Set(['roam', 'follow', 'loose', 'growl', 'frenzy', 'ask', 'content']);

export function createTreats(n) {
  const list = [];
  for (let i = 0; i < n; i++) list.push({ on: false, x: 0, z: 0, sx: 0, sz: 0, t: 0, n: 0, wait: 0 });
  return { list, seq: 0 };
}
const treatsOf = ctx => ctx.treats || (ctx.treats = createTreats(tune(ctx).treat.most + 1));

function drop(ctx, x, z, sx, sz) {
  const tr = treatsOf(ctx), L = tr.list;
  let lying = 0, oldest = null, free = null;
  for (let i = 0; i < L.length; i++) {
    const s = L[i];
    if (s.on) { lying++; if (!oldest || s.n < oldest.n) oldest = s; } else if (!free || s.t > free.t) free = s;
  }
  if (oldest && lying >= tune(ctx).treat.most) { oldest.on = false; oldest.t = 0; if (!free) free = oldest; }
  Object.assign(free, { on: true, x, z, sx, sz, t: 0, n: ++tr.seq, wait: 0 });
  return free;
}

const SET_OFF = new Set(['lock', 'rush', 'lunge', 'jump']);

export function actTreat(dog, ctx, x, z) {
  const o = ctx.owner;
  if (!(ctx.pouch > 0)) return 'empty';
  if (dog.onLead && !dog.player && SET_OFF.has(dog.state) && Math.hypot(dog.x - o.x, dog.z - o.z) <= tune(ctx).park.lureNear) {
    ctx.pouch -= 1;
    const t = drop(ctx, o.x, o.z, o.x, o.z);
    dog.lockOn = null; dog.rushAt = null;
    return goFor(dog, ctx, t, false) ? 'lure' : 'lying';
  }
  if (x === undefined) { x = o.x; z = o.z; }
  ctx.pouch -= 1;
  const t = drop(ctx, x, z, o.x, o.z);
  if (dog.state === 'romp' && Math.hypot(dog.x - o.x, dog.z - o.z) > tune(ctx).ladder.cut) { t.wait = tune(ctx).treat.retry; return 'ignored'; }
  if (dog.state === 'slats') { t.wait = tune(ctx).treat.retry; return 'ignored'; }
  if (dog.state === 'hide') return 'hiding';
  if (dog.state === 'come' || dog.state === 'munch') return 'lying';
  const come = dog.onLead || dog.frenzy ? 1 : bondK(ctx, 'come');
  if (come < 1 && !((ctx.rand || Math.random)() < come)) { t.wait = tune(ctx).treat.retry; return 'ignored'; }
  return goFor(dog, ctx, t, !dog.onLead) ? 'coming' : 'lying';
}

function goFor(dog, ctx, t, look) {
  const o = ctx.owner;
  if (look && !los(dog.x, dog.z, t.x, t.z, ctx.sightRects || [])) return false;
  if (dog.onLead && o && Math.hypot(t.x - o.x, t.z - o.z) > tune(ctx).leadLength) return false;
  const straight = walkClear(dog.x, dog.z, t.x, t.z, herRects(ctx, dog), LOOK);
  if (!straight && !plan(dog, ctx, t.x, t.z)) return false;
  const path = straight ? null : dog.path;
  dog.urge = null;
  pulledOff(dog, ctx);
  calmNear(dog, ctx);
  go(dog, 'come', ctx);
  dog.path = path;
  dog.treat = t;
  return true;
}

export function treatsAbout(dog, ctx, dt) {
  const tr = ctx.treats;
  if (!tr) return;
  age(tr, dt);
  if ((dog.treatT = (dog.treatT || 0) - dt) > 0) return;
  const T = tune(ctx).treat, o = ctx.owner;
  dog.treatT = T.look;
  if (!FREE.has(dog.state)) return;
  let best = null, bestD = Infinity;
  for (let i = 0; i < tr.list.length; i++) {
    const t = tr.list[i];
    if (!t.on || t.wait > 0) continue;
    const d = Math.hypot(t.x - dog.x, t.z - dog.z);
    if (d >= bestD || d > T.see || (d > T.sniff && !los(dog.x, dog.z, t.x, t.z, ctx.sightRects || []))) continue;
    if (dog.onLead && o && Math.hypot(t.x - o.x, t.z - o.z) > tune(ctx).leadLength) continue;
    best = t; bestD = d;
  }
  if (best && !goFor(dog, ctx, best, false)) best.wait = T.retry;
}

function age(tr, dt) {
  for (let i = 0; i < tr.list.length; i++) {
    const t = tr.list[i];
    t.t += dt;
    if (t.wait > 0) t.wait = Math.max(0, t.wait - dt);
  }
}

export function eaten(t) { t.on = false; t.t = 0; }

export const flick = (ctx, x, z, sx, sz) => drop(ctx, x, z, sx, sz);
