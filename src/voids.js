import { groundAt } from './cammath.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const _p = [[0, 0], [0, 0], [0, 0], [0, 0]];
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
const HORIZON_STEPS = 16;

function corners(view) {
  if (view.corners) return view.corners;
  const P = TUNE.cam.phone;
  for (let k = 0; k < 4; k++) {
    const [fx, fy] = CORNERS[k];
    let hit = null;
    for (let s = 0; s <= HORIZON_STEPS && !hit; s++) hit = groundAt(view, fx * P[0], (fy + (1 - fy) * s / HORIZON_STEPS) * P[1], _p[k]);
    if (!hit) return null;
  }
  return _p;
}

export function eachFootprintCell(view, cell, fn) {
  const q = corners(view);
  if (!q) return;
  let z0 = Infinity, z1 = -Infinity;
  for (const [, z] of q) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let j = Math.ceil(z0 / cell - 0.5); j <= Math.floor(z1 / cell - 0.5); j++) {
    const zc = (j + 0.5) * cell;
    let a = Infinity, b = -Infinity;
    for (let k = 0; k < q.length; k++) {
      const [xa, za] = q[k], [xb, zb] = q[(k + 1) % q.length];
      if ((za <= zc && zb >= zc) || (zb <= zc && za >= zc)) {
        const x = za === zb ? Math.min(xa, xb) : xa + (xb - xa) * (zc - za) / (zb - za), x2 = za === zb ? Math.max(xa, xb) : x;
        a = Math.min(a, x); b = Math.max(b, x2);
      }
    }
    for (let i = Math.ceil(a / cell - 0.5); i <= Math.floor(b / cell - 0.5); i++) fn(i, j);
  }
}

export function footprintCells(view, { cell = TUNE.voids.cell } = {}) {
  const out = [];
  eachFootprintCell(view, cell, (i, j) => out.push([i, j]));
  return out;
}

const parse = k => { const c = k.indexOf(','); return [+k.slice(0, c), +k.slice(c + 1)]; };

export function findVoids(seen, tops, { near = TUNE.voids.near, min = TUNE.voids.min, cell = TUNE.voids.cell } = {}) {
  let i0 = Infinity, j0 = Infinity, i1 = -Infinity, j1 = -Infinity;
  for (const k of [...seen, ...tops.keys()]) { const [i, j] = parse(k); i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  if (!(i1 >= i0)) return [];
  const w = i1 - i0 + 1, h = j1 - j0 + 1, tall = new Uint8Array(w * h), empty = new Uint8Array(w * h);
  for (const [k, t] of tops) if (t.tall) { const [i, j] = parse(k); tall[(j - j0) * w + i - i0] = 1; }
  const r = Math.floor(near / cell + 1e-9), disc = [];
  for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (Math.hypot(di, dj) * cell <= near + 1e-9) disc.push([di, dj]);
  const tallNear = (i, j) => disc.some(([di, dj]) => { const a = i + di, b = j + dj; return a >= 0 && a < w && b >= 0 && b < h && tall[b * w + a]; });
  for (const k of seen) {
    const t = tops.get(k);
    if (t && t.top !== 'filler') continue;
    const [i, j] = parse(k);
    if (!tallNear(i - i0, j - j0)) empty[(j - j0) * w + i - i0] = 1;
  }
  const out = [], stack = [];
  for (let s = 0; s < w * h; s++) {
    if (empty[s] !== 1) continue;
    let n = 0, a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    empty[s] = 2; stack.push(s);
    while (stack.length) {
      const c = stack.pop(), i = c % w, j = (c - i) / w;
      n++; a0 = Math.min(a0, i); a1 = Math.max(a1, i); b0 = Math.min(b0, j); b1 = Math.max(b1, j);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj, d = b * w + a;
        if (a >= 0 && a < w && b >= 0 && b < h && empty[d] === 1) { empty[d] = 2; stack.push(d); }
      }
    }
    const area = n * cell * cell;
    if (area >= min - 1e-9) out.push({ rect: [(a0 + i0) * cell, (b0 + j0) * cell, (a1 + i0 + 1) * cell, (b1 + j0 + 1) * cell], area });
  }
  return out.sort((p, q) => q.area - p.area);
}
