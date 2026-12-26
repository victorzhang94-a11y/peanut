import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';
import { ease, spring } from '../ease.js?v=0da81a3';

const M = () => TUNE.peopleMotion;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a) => Math.max(-a, Math.min(a, v));
export const smooth = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const inOut = (u, dur, inn, out) => smooth(u / inn) * smooth((dur - u) / out + 1e-4);

export function settle(model, key, to, dt, sit = false) {
  const p = model.pose, v = model.poseV || (model.poseV = {});
  if (model.fresh || !(dt > 0) || dt === Infinity || p[key] === undefined) { p[key] = to; v[key] = 0; return p[key]; }
  const S = M().settle;
  if (!(sit && to > p[key] - 1e-6 && to > 0)) { spring(p, v, key, to, S.w, dt); return p[key]; }
  const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n, w = S.w, z = S.give;
  for (let i = 0; i < n; i++) { v[key] = (v[key] || 0) + (-w * w * (p[key] - to) - 2 * z * w * (v[key] || 0)) * h; p[key] += v[key] * h; }
  return p[key];
}

const OFFS = ['ox', 'oy', 'oz'];
export function placeBody(model, x, y, z, dt, jump = M().place.jump) {
  const f = model.follow, P = M().place, v = f.v || (f.v = { ox: 0, oy: 0, oz: 0 });
  if (model.fresh) { f.ox = f.oy = f.oz = 0; v.ox = v.oy = v.oz = 0; }
  else if (jumped(Math.hypot(x - f.x, y - f.y, z - f.z), dt, jump)) { f.ox += f.x - x; f.oy += f.y - y; f.oz += f.z - z; }
  f.x = x; f.y = y; f.z = z;
  if (dt > 0) for (const k of OFFS) spring(f, v, k, 0, P.w, dt);
  model.root.position.set(x + f.ox, y + f.oy, z + f.oz);
}

export function turnBody(model, face, speed, upright, dt) {
  const T = M().turn, r = model.root;
  if (model.fresh || model.yawV === undefined || !(dt > 0)) { r.rotation.y = face; model.yawV = 0; model.tilt = 0; return; }
  const left = wrap(face - r.rotation.y);
  model.yawV = ease(model.yawV, clamp(T.rate * left, T.max), T.ease, dt);
  let step = model.yawV * dt;
  if (Math.abs(step) > Math.abs(left) && Math.sign(step) === Math.sign(left)) { step = left; model.yawV = left / dt; }
  r.rotation.y += step;
  const L = M().lean, want = upright ? clamp(-L.k * model.yawV * speed, L.max) : 0;
  model.tilt = ease(model.tilt || 0, want, L.ease, dt);
}
export function leanIn(model) { model.lean.rotation.z += model.tilt || 0; }

export function legSwing(phase, gait) {
  let p = (phase + Math.PI / 2) % (2 * Math.PI);
  if (p < 0) p += 2 * Math.PI;
  const u = (p - Math.PI) / Math.PI, g = p < Math.PI ? 1 - 2 * p / Math.PI : ((-8 * u + 12) * u - 2) * u - 1;
  return -Math.asin(Math.max(-1, Math.min(1, Math.sin(gait) * g)));
}
export function swingTo(model, now, to, rate, dt) {
  const v = model.springV || (model.springV = {});
  if (model.fresh || !(dt > 0) || dt === Infinity) { v.swing = 0; return to; }
  if (to > now && now < 0.004) model.phase = Math.round(model.phase / Math.PI) * Math.PI;
  if (to > now && now < 0.05 && Math.abs(Math.sin(model.phase)) < 0.2) { v.swing = 0; return to; }
  if (to < now && to === 0) {
    const o = { s: now }, w = { s: v.swing || 0 };
    spring(o, w, 's', to, M().stop, dt); v.swing = w.s;
    return o.s;
  }
  v.swing = 0;
  return ease(now, to, rate, dt);
}
export const stance = (phase, l0, l1) => (Math.cos(phase) >= 0 ? l0 : l1);

export function springTo(obj, key, to, w, dt) {
  const v = obj.springV || (obj.springV = {});
  if (obj.fresh || !(dt > 0) || dt === Infinity || obj[key] === undefined) { obj[key] = to; v[key] = 0; return to; }
  spring(obj, v, key, to, w, dt);
  return obj[key];
}
export const jumped = (step, dt, jump = M().place.jump) => step > Math.max(jump, 4 * TUNE.walk * dt);

const jointsOf = m => m.joints || (m.joints = [m.lean, m.hips, m.legs[0], m.legs[1], m.shins[0], m.shins[1], m.arms[0], m.arms[1], m.fores[0], m.fores[1], m.head]);
const _q = new THREE.Quaternion(), _i = new THREE.Quaternion();
export function unblend(model) {
  const X = model.mix;
  if (!X || !X.wrote) return;
  const J = jointsOf(model);
  for (let i = 0; i < J.length; i++) if (Math.abs(X.off[i].w) < 1 - 1e-6) J[i].quaternion.copy(X.tq[i]);
  model.lean.position.copy(X.tp); model.hips.position.y = X.th;
}
export function crossfade(model, key, dt, walking = false) {
  const J = jointsOf(model);
  let X = model.mix;
  if (!X) X = model.mix = { tq: J.map(() => new THREE.Quaternion()), dq: J.map(() => new THREE.Quaternion()), off: J.map(() => new THREE.Quaternion()),
    tp: new THREE.Vector3(), dp: new THREE.Vector3(), op: new THREE.Vector3(), th: 0, dh: 0, oh: 0, t: Infinity, key };
  for (let i = 0; i < J.length; i++) X.tq[i].copy(J[i].quaternion);
  X.tp.copy(model.lean.position); X.th = model.hips.position.y;
  if (model.fresh || !(dt > 0)) X.t = Infinity;
  else if (key !== X.key) {
    for (let i = 0; i < J.length; i++) X.off[i].copy(X.dq[i]).multiply(_q.copy(X.tq[i]).invert());
    X.op.copy(X.dp).sub(X.tp); X.oh = X.dh - X.th; X.t = 0;
    if (walking) { for (let i = 2; i < 6; i++) X.off[i].identity(); X.oh = 0; }
  }
  X.key = key;
  const T = M().cross;
  X.wrote = X.t < T;
  if (X.t < T) {
    X.t += dt;
    const k = 1 - smooth(X.t / T);
    for (let i = 0; i < J.length; i++) if (Math.abs(X.off[i].w) < 1 - 1e-6) J[i].quaternion.copy(_q.copy(_i.identity()).slerp(X.off[i], k).multiply(X.tq[i]));
    model.lean.position.addScaledVector(X.op, k); model.hips.position.y += X.oh * k;
  }
  for (let i = 0; i < J.length; i++) X.dq[i].copy(J[i].quaternion);
  X.dp.copy(model.lean.position); X.dh = model.hips.position.y;
}
export function cueKey(model, b) {
  const c = b && b.cue, on = c && c.kind && c.kind !== 'stir' && c.kind !== 'eat';
  if (on && c.t < (model.cueT ?? 0) - 1e-6) model.cueN = (model.cueN || 0) + 1;
  model.cueT = on ? c.t : 0;
  return on ? c.kind + (model.cueN || 0) : '';
}
