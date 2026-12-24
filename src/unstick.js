import { slide } from './geom.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

export const createStall = () => ({ x: NaN, z: NaN, t: 0, side: 0, sx: 0, sz: 0 });

export function stalled(s, x, z, wants, dt) {
  const U = TUNE.unstick;
  if (!wants || !(Math.hypot(x - s.x, z - s.z) <= U.move)) { s.x = x; s.z = z; s.t = 0; return false; }
  s.t += dt;
  if (s.t < U.after - 1e-9) return false;
  s.x = x; s.z = z; s.t = 0;
  return true;
}

export function unstick(s, b, ux, uz, wants, dt, r, rects, out) {
  const U = TUNE.unstick;
  out[0] = ux; out[1] = uz;
  if (s.side > 0) {
    s.side -= dt;
    if (!wants) { s.side = 0; return out; }
    out[0] = s.sx; out[1] = s.sz;
    stalled(s, b.x, b.z, false, dt);
    return out;
  }
  if (!stalled(s, b.x, b.z, wants, dt)) return out;
  let best = -1, bx = -ux, bz = -uz;
  for (const k of [1, -1]) {
    const px = -uz * k + ux * U.lean, pz = ux * k + uz * U.lean, pl = Math.hypot(px, pz) || 1;
    const [x, z] = slide(b.x, b.z, px / pl * U.probe, pz / pl * U.probe, r, rects);
    const got = Math.hypot(x - b.x, z - b.z);
    if (got > best + 1e-6) { best = got; bx = px / pl; bz = pz / pl; }
  }
  if (best < U.probe * 0.25) { bx = -ux; bz = -uz; }
  s.side = U.side; s.sx = bx; s.sz = bz;
  out[0] = bx; out[1] = bz;
  return out;
}

export function wedged(W, o, d, wants, dt) {
  const U = TUNE.unstick;
  for (const [s, b] of [[W.o, o], [W.d, d]]) {
    if (!wants || !(Math.hypot(b.x - s.x, b.z - s.z) <= U.move)) { s.x = b.x; s.z = b.z; s.t = 0; } else s.t += dt;
  }
  if (W.o.t < U.after - 1e-9 || W.d.t < U.after - 1e-9) return false;
  W.o.t = W.d.t = 0;
  return true;
}
