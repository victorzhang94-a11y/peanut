import * as THREE from 'three';
import { smooth, springTo } from './smooth.js?v=dc17f8a';
import { ease } from '../ease.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const REST = [-0.27, 0.74, 0.12], HOLD = [-0.08, 1.0, 0.42], BACK = [0.34, 1.02, -0.1], ROUND = [0.46, 0.98, 0.42], FOLLOW = [-0.4, 1.16, 0.62];
const READY = [-0.3, 1.12, 0.46], GIVE = [-0.1, 1.32, 0.42];
const DOWN = [-0.19, 0.44, 0.08];
const GRIP = 0.145;
const SIDE_ON = 1.1, OPEN = 0.65;
const NECK = 1.25, UP_DOWN = 0.6;
const IN = 9;
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
const out = u => 1 - (1 - Math.min(1, u)) ** 3;
const bump = (t, at, w) => { const u = 1 - Math.abs(t - at) / w; return u > 0 ? smooth(u) : 0; };
function mix(o, a, b, k) { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * k; }
function bend(o, a, c, b, k) { const j = 1 - k; for (let i = 0; i < 3; i++) o[i] = j * j * a[i] + 2 * j * k * c[i] + k * k * b[i]; }

const stateOf = model => model.ball || (model.ball = { w: 0, hand: REST.slice(), left: REST.slice(), leftW: 0, from: REST.slice(), fromL: REST.slice(), yaw: 0, tip: 0, dip: 0, hop: 0, grip: 0, lookY: 0, lookX: 0 });

function thrown(S, t) {
  const B = TUNE.ballPlay, w = B.wind, back = w * 0.52, go = w * 0.64;
  if (t < go) { mix(S.hand, HOLD, BACK, smooth(t / back)); S.yaw = SIDE_ON * smooth(t / back); S.tip = -0.06 * smooth(t / back); return; }
  if (t < w) { const k = ((t - go) / (w - go)) ** 1.6; bend(S.hand, BACK, ROUND, B.leave, k); S.yaw = SIDE_ON + (OPEN - SIDE_ON) * k; S.tip = -0.06 + 0.2 * k; return; }
  const a = t - w;
  if (a < 0.18) mix(S.hand, B.leave, FOLLOW, out(a / 0.18)); else mix(S.hand, FOLLOW, REST, smooth((a - 0.24) / 0.5));
  S.yaw = OPEN * (1 - smooth(a / 0.6)); S.tip = 0.14 * (1 - smooth(a / 0.5));
}
function caught(S, t) {
  const B = TUNE.ballPlay, c = t - TUNE.asPeanut.uproar.wreck.throwAir;
  if (c < 0) { const k = smooth((t - 0.25) / 0.75); bend(S.hand, REST, READY, B.take, k); S.left[0] = 0.3; S.left[1] = 0.8 + 0.32 * k; S.left[2] = 0.14 + 0.22 * k; S.leftW = 0.8 * k; S.dip = 0.14 * k; S.tip = 0.05 * k; return; }
  if (c < 0.14) mix(S.hand, B.take, GIVE, out(c / 0.14)); else mix(S.hand, GIVE, HOLD, smooth((c - 0.14) / 0.42));
  const k = 1 - smooth(c / 0.5);
  S.leftW = 0.8 * k; S.dip = 0.14 * k; S.tip = 0.05 * k - 0.09 * bump(c, 0.13, 0.13);
}
const _at = [0, 0];
function dribbled(ball, o) { o[0] = _at[0] - 0.02; o[1] = Math.max(ball.y + 0.27, TUNE.ballPlay.palm); o[2] = _at[1]; }
function ballFrom(model, ball) {
  const r = model.root, h = r.rotation.y, dx = ball.x - r.position.x, dz = ball.z - r.position.z;
  _at[0] = dx * Math.cos(h) - dz * Math.sin(h); _at[1] = dx * Math.sin(h) + dz * Math.cos(h);
}
const _d = [0, 0, 0], _s = [0, 0, 0];
function shot(S, t, ball) {
  const B = TUNE.ballPlay, g = B.gather, top = TUNE.asPeanut.uproar.wreck.hoops.hands + 0.12;
  if (t < g) {
    const k = smooth(t / (0.4 * g)), y = ball.y + 0.12, [x, z] = _at;
    dribbled(ball, _d); _s[0] = x - 0.1; _s[1] = y - 0.03; _s[2] = z - 0.05;
    mix(S.hand, _d, _s, k);
    S.left[0] = x + 0.12; S.left[1] = y; S.left[2] = z - 0.02; S.leftW = k;
    S.dip = 0.42 * smooth(t / (0.45 * g)) * (1 - smooth((t - 0.6 * g) / (0.4 * g))); S.tip = 0.06 * k;
    for (let i = 0; i < 3; i++) { S.from[i] = S.hand[i]; S.fromL[i] = S.left[i]; }
    return;
  }
  const a = t - g, k = smooth((a - 0.3) / 0.45);
  _s[0] = -0.06; _s[1] = top + 0.08; _s[2] = B.ahead + 0.1;
  mix(_d, S.from, _s, out(a / 0.2)); mix(S.hand, _d, DOWN, k);
  _s[0] = 0.12; mix(_d, S.fromL, _s, out(a / 0.2)); _s[0] = -DOWN[0]; _s[1] = DOWN[1]; _s[2] = DOWN[2]; mix(S.left, _d, _s, k); S.leftW = 1 - k;
  S.hop = 0.09 * bump(a, 0.1, 0.22); S.tip = 0.02 * (1 - k);
}

const _p = new THREE.Vector3();
function toHips(model, i, at, short) {
  _p.set(at[0], at[1], at[2]).divideScalar(model.scale);
  model.root.localToWorld(_p); model.hips.worldToLocal(_p);
  if (short) { const A = model.arms[i].position, dx = _p.x - A.x, dy = _p.y - A.y, dz = _p.z - A.z, k = short / (Math.hypot(dx, dy, dz) || 1); _p.x -= dx * k; _p.y -= dy * k; _p.z -= dz * k; }
  return _p;
}

export function ballPose(model, b, dt, K) {
  const T = b.toss || null;
  if (!T && !model.ball) return;
  const S = stateOf(model), arms = !!T && T.as !== 'watch';
  S.w = ease(S.w, arms ? 1 : 0, IN, model.fresh ? Infinity : dt);
  if (arms) {
    S.yaw = 0; S.tip = 0; S.dip = 0; S.hop = 0; S.leftW = 0; S.grip = T.as === 'dribble' || T.as === 'shoot' ? 0 : GRIP;
    if (T.ball) ballFrom(model, T.ball);
    if (T.as === 'throw') thrown(S, T.t); else if (T.as === 'catch') caught(S, T.t); else if (T.as === 'dribble') { dribbled(T.ball, S.hand); S.dip = 0.12; S.tip = 0.12; }
    else if (T.as === 'shoot') shot(S, T.t, T.ball); else mix(S.hand, HOLD, HOLD, 0);
  }
  if (S.w > 1e-3) {
    const w = S.w;
    if (S.dip > 1e-3) K.squat(model, S.dip * w, 0.1);
    model.lean.position.y += S.hop / model.scale * w;
    model.lean.rotation.y += S.yaw * w; model.lean.rotation.x += S.tip * w;
    model.hips.updateWorldMatrix(true, false);
    let q = toHips(model, 1, S.hand, S.grip);
    K.reach(model, 1, q.x, q.y, q.z, w);
    if (S.leftW > 1e-3) { q = toHips(model, 0, S.left, 0); K.reach(model, 0, q.x, q.y, q.z, w * S.leftW); }
  }
  let yaw = 0, nod = 0;
  if (T && T.at) {
    const dx = T.at.x - b.x, dz = T.at.z - b.z, y = Math.atan2(dx, dz) - model.root.rotation.y - model.lean.rotation.y;
    yaw = clamp(Math.atan2(Math.sin(y), Math.cos(y)), NECK);
    nod = clamp(-Math.atan2((T.at.y ?? 1.4) - 0.9 * model.height * model.scale, Math.max(0.5, Math.hypot(dx, dz))), UP_DOWN);
  }
  if (S.lookYv === undefined) { springTo(S, 'lookY', S.lookY, 12, 0); springTo(S, 'lookX', S.lookX, 12, 0); }
  springTo(S, 'lookY', yaw, 12, dt); springTo(S, 'lookX', nod, 12, dt);
  model.head.rotation.y += S.lookY; model.head.rotation.x += S.lookX;
}

const _q = new THREE.Quaternion(), HUNG = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), HUNG_AT = [0.06, -0.07];
export function discInHand(model) {
  const S = model.ball, w = S ? S.w : 0, m = model.prop;
  if (!S || S.laid === w && w === 0) return;
  S.laid = w;
  _q.identity();
  for (let o = model.hand; o; o = o.parent) _q.premultiply(o.quaternion);
  m.quaternion.copy(HUNG).slerp(_q.invert(), w);
  m.position.set(HUNG_AT[0] * (1 - w), HUNG_AT[1] + (-0.13 - HUNG_AT[1]) * w, 0);
}
