import { easeAngle } from './ease.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

export const LOOK_Y = 0.5;
const _cam = { ex: 0, ey: 0, ez: 0, xx: 0, xz: 0, yx: 0, yy: 0, yz: 0, zx: 0, zy: 0, zz: 0, t: 0, a: 0 };
const ramp = (v, [a, b]) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
export const lookOf = areas => { if (areas) for (let i = 0; i < areas.length; i++) if (areas[i].look) return areas[i].look; return null; };
export const lookAt = (areas, z) => (!areas ? null : z > TUNE.homeStreet.look.from ? TUNE.homeStreet.look : lookOf(areas));
export function lift(areas, x, z, yaw) {
  const L = lookAt(areas, z);
  return L ? ramp(z, L.z) * (L.end ? ramp(z, L.end) : 1) * ramp(Math.cos(yaw - (L.way || 0)), L.face) : 0;
}
const _at = { up: 0, back: 0, ahead: 0 };
export function camAt(k, look, out = _at) {
  const u = look ? k || 0 : 0;
  out.up = TUNE.camHeight; out.back = TUNE.camBack; out.ahead = 0;
  if (u) { out.up += (look.height - TUNE.camHeight) * u; out.back += (look.back - TUNE.camBack) * u; out.ahead = look.ahead * u; }
  return out;
}
function basis(view) {
  const C = _cam, s = Math.sin(view.yaw || 0), c = Math.cos(view.yaw || 0), P = TUNE.cam.phone, K = camAt(view.lift, view.look), tx = view.x + s * K.ahead, tz = view.z - c * K.ahead;
  C.ex = view.x - s * K.back; C.ey = K.up; C.ez = -(view.z + c * K.back);
  let zx = C.ex - tx, zy = C.ey - LOOK_Y, zz = C.ez + tz;
  const n = Math.hypot(zx, zy, zz); zx /= n; zy /= n; zz /= n;
  let xx = zz, xz = -zx;
  const m = Math.hypot(xx, xz); xx /= m; xz /= m;
  C.xx = xx; C.xz = xz; C.zx = zx; C.zy = zy; C.zz = zz;
  C.yx = zy * xz; C.yy = zz * xx - zx * xz; C.yz = -zy * xx;
  C.t = Math.tan(TUNE.cam.fov * Math.PI / 360); C.a = P[0] / P[1];
  return C;
}
export function screenAt(view, x, y, z, out = [0, 0]) {
  const C = basis(view), P = TUNE.cam.phone, dx = x - C.ex, dy = y - C.ey, dz = -z - C.ez;
  const cx = dx * C.xx + dz * C.xz, cy = dx * C.yx + dy * C.yy + dz * C.yz, cz = dx * C.zx + dy * C.zy + dz * C.zz;
  if (!(cz < 0)) { out[0] = NaN; out[1] = NaN; return out; }
  out[0] = (cx / -cz / (C.t * C.a) + 1) / 2 * P[0]; out[1] = (1 - cy / -cz / C.t) / 2 * P[1];
  return out;
}
export function groundAt(view, px, py, out = [0, 0]) {
  const C = basis(view), P = TUNE.cam.phone, u = (px / P[0] * 2 - 1) * C.t * C.a, v = (1 - py / P[1] * 2) * C.t;
  const rx = C.xx * u + C.yx * v - C.zx, ry = C.yy * v - C.zy, rz = C.xz * u + C.yz * v - C.zz;
  if (!(ry < -1e-6)) return null;
  const k = -C.ey / ry;
  out[0] = C.ex + rx * k; out[1] = -(C.ez + rz * k);
  return out;
}
const _seen = [0, 0];
export function seenAt(view, x, z) {
  const O = TUNE.cam.offstage, P = TUNE.cam.phone, m = O.margin;
  for (let i = 0; i < 2; i++) {
    screenAt(view, x, i ? O.head : 0, z, _seen);
    if (_seen[0] >= -m && _seen[0] <= P[0] + m && _seen[1] >= -m && _seen[1] <= P[1] + m) return true;
  }
  return false;
}
export function camReach(aspect, up = 0, areas = null) {
  const K = camAt(up, lookOf(areas)), k = 1 + TUNE.cam.pull.out, ey = K.up * k, ez = K.back * k, run = ez + K.ahead, d = Math.hypot(run, ey - LOOK_Y), t = Math.tan(TUNE.cam.fov * Math.PI / 360);
  const fy = (LOOK_Y - ey) / d, fz = -run / d, m = (ey - TUNE.cam.offstage.head) / -(fy - t * fz);
  return Math.hypot(t * aspect * m, ez + (fz + t * fy) * m);
}
export function inSafe(px, py) {
  const S = TUNE.cam.safe;
  return px >= S[0] && px <= S[2] && py >= S[1] && py <= S[3];
}

export function camAim(game, asPeanut, out) {
  const P = asPeanut && game.asPeanut, G = P && (P.drag || (P.stirOn && (P.stirT || 0) - P.stirOn.at <= TUNE.asPeanut.stir.forget + 1e-9 ? P.stirOn : null));
  if (G && G.w && Math.hypot(G.w.x - game.dog.x, G.w.z - game.dog.z) < TUNE.cam.together) {
    out.x = (G.w.x + game.dog.x) / 2; out.z = (G.w.z + game.dog.z) / 2;
    return out;
  }
  const o = game.owner, d = game.dog, near = Math.hypot(d.x - o.x, d.z - o.z) < TUNE.cam.together;
  const mid = near && (!!game.match || (!asPeanut && d.onLead)), by = asPeanut ? d : o;
  out.x = mid ? (o.x + d.x) / 2 : by.x;
  out.z = mid ? (o.z + d.z) / 2 : by.z;
  return out;
}

export function camPull(level) {
  const C = TUNE.cam.pull;
  return level >= C.at ? 1 + C.out : 1;
}
export function stickToWorld(ix, iy, yaw, out = { x: 0, z: 0 }) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const fwd = -iy;
  out.x = fwd * s - ix * c;
  out.z = -fwd * c - ix * s;
  return out;
}

export function steadyFor(state, move, dt) {
  if (!move || Math.hypot(move.x, move.z) < 1e-6) { state.for = 0; state.dir = null; return 0; }
  const dir = Math.atan2(move.x, move.z), turn = state.dir === null ? Infinity : Math.abs(Math.atan2(Math.sin(dir - state.dir), Math.cos(dir - state.dir)));
  if (turn > TUNE.cam.swingSteady) { state.dir = dir; state.for = 0; }
  state.for += dt;
  return state.for;
}

export function swingYaw(yaw, travelDir, movingFor, dt) {
  const C = TUNE.cam;
  if (!travelDir || movingFor < C.swingHold) return yaw;
  if (Math.hypot(travelDir.x, travelDir.z) < 1e-6) return yaw;
  const target = Math.atan2(travelDir.x, -travelDir.z), step = easeAngle(yaw, target, 1 / C.swingTau, dt) - yaw;
  const cap = C.swingMax * dt;
  return yaw + Math.min(cap, Math.max(-cap, step));
}
