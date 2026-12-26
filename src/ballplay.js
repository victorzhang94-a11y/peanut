import { TUNE } from './tune.js?v=0da81a3';

export function tossing(p, as, t, at, ball = null) {
  const s = p.tossing || (p.tossing = { as: '', t: 0, at: null, ball: null });
  s.as = as; s.t = t; s.at = at; s.ball = ball;
  p.toss = s;
}
export function untoss(p) { if (p) p.toss = null; }
export function pointOf(p, to, [side, , ahead], out) {
  const dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz) || 1;
  out[0] = p.x + dx / l * ahead + dz / l * side; out[1] = p.z + dz / l * ahead - dx / l * side;
  return out;
}
export function discY(u) {
  const W = TUNE.asPeanut.uproar.wreck, y0 = TUNE.ballPlay.leave[1], y1 = TUNE.ballPlay.take[1];
  return y0 + (y1 - y0) * u + 4 * (W.throwHigh - (y1 - y0) / 2) * u * (1 - u);
}
