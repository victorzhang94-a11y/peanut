import { TUNE } from './tune.js?v=e8f617c';

const TAU = Math.PI * 2;

function hash(i, n, k) {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(n + 0x7f4a7c15, 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
const homeX = (i, n) => TUNE.birds.walk.home * Math.cos(hash(i, n, 0) * TAU), homeZ = (i, n) => TUNE.birds.walk.home * Math.sin(hash(i, n, 0) * TAU);
const steps = (i, n, W) => W.steps[0] + Math.floor(hash(i, n, 2) * (W.steps[1] - W.steps[0] + 1));
const heading = (i, n) => hash(i, n, 1) * TAU;
const turn = (from, to) => ((to - from + Math.PI * 3) % TAU) - Math.PI;

export function birdWalk(t, i, out) {
  const W = TUNE.birds.walk, s = t + i * 1.37;
  const n = Math.floor(s / W.round), u = s - n * W.round;
  const hx = homeX(i, n), hz = homeZ(i, n), ha = heading(i, n);
  const walkT = steps(i, n, W) * W.stepFor, hopAt = W.round - W.hopFor;
  const len = Math.min(u, walkT) * W.speed, sx = Math.sin(ha), sz = Math.cos(ha);
  const ex = hx + sx * walkT * W.speed, ez = hz + sz * walkT * W.speed;
  out.peck = 0; out.y = 0;
  if (u < hopAt) {
    out.dx = hx + sx * len; out.dz = hz + sz * len;
    const p = (u - walkT) / W.peckFor;
    if (p > 0 && p < 1) out.peck = Math.sin(p * Math.PI);
    out.a = ha + (u < W.turn ? turn(ha, hopFacing(i, n - 1, W)) * (1 - u / W.turn) : 0);
  } else {
    const k = (u - hopAt) / W.hopFor, nx = homeX(i, n + 1), nz = homeZ(i, n + 1);
    out.dx = ex + (nx - ex) * k; out.dz = ez + (nz - ez) * k;
    out.y = W.hop * Math.sin(Math.PI * k);
    out.a = Math.atan2(nx - ex, nz - ez);
  }
  return out;
}

function hopFacing(i, n, W) {
  const ha = heading(i, n), walk = steps(i, n, W) * W.stepFor * W.speed;
  return Math.atan2(homeX(i, n + 1) - homeX(i, n) - Math.sin(ha) * walk, homeZ(i, n + 1) - homeZ(i, n) - Math.cos(ha) * walk);
}

export function walkReach(rects, x, z) {
  const W = TUNE.birds.walk;
  let near = Infinity;
  for (let k = 0; k < rects.length; k++) {
    const q = rects[k], dx = Math.max(q[0] - x, 0, x - q[2]), dz = Math.max(q[1] - z, 0, z - q[3]);
    const d = dx * dx + dz * dz;
    if (d < near) near = d;
  }
  return Math.max(0, Math.min(1, (Math.sqrt(near) - W.clear) / W.r));
}

export function walkBlend(cur, perched, dt) {
  const step = Math.max(0, dt) / TUNE.birds.walk.blend;
  return perched ? Math.min(1, cur + step) : Math.max(0, cur - step);
}
