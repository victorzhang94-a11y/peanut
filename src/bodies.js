import { slide } from './geom.js?v=49f6089';

const SWEEPS = 4;
const EPS = 1e-9;

export function keepApart(game) {
  const all = game.bodies;
  if (!all) return;
  for (let s = 0; s < SWEEPS; s++) {
    let pushed = false;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) if (pushApart(game, all[i], all[j], i, j)) pushed = true;
    }
    if (!pushed) return;
  }
}

function pushApart(game, p, q, i, j) {
  const atIt = (p.wrestle && p.wrestle.with === q) || (q.wrestle && q.wrestle.with === p);
  if ((p.still && q.still) || overHer(game, p, q) || atIt) return false;
  const want = p.r + q.r;
  let dx = q.x - p.x, dz = q.z - p.z, g = Math.hypot(dx, dz);
  if (!(g < want - EPS)) return false;
  let ux = dx / g, uz = dz / g;
  if (!(g > 1e-6)) { const a = 2.4 * (i + 2 * j); ux = Math.sin(a); uz = Math.cos(a); }
  if (!p.still) {
    const share = q.still ? 1 : 0.5;
    [p.x, p.z] = slide(p.x, p.z, -ux * (want - g) * share, -uz * (want - g) * share, p.r, p.rects(game));
  }
  if (q.still) return true;
  dx = q.x - p.x; dz = q.z - p.z; g = Math.hypot(dx, dz);
  if (g > 1e-6) { ux = dx / g; uz = dz / g; }
  const rest = Math.max(0, want - g);
  [q.x, q.z] = slide(q.x, q.z, ux * rest, uz * rest, q.r, q.rects(game));
  if (p.still) return true;
  dx = q.x - p.x; dz = q.z - p.z; g = Math.hypot(dx, dz);
  if (g > 1e-6) { ux = dx / g; uz = dz / g; }
  const left = want - g;
  if (left > EPS) [p.x, p.z] = slide(p.x, p.z, -ux * left, -uz * left, p.r, p.rects(game));
  return true;
}

const overHer = (game, p, q) => (p === game.owner && q === game.dog) || (p === game.dog && q === game.owner);
