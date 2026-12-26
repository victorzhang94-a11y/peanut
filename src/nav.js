import { los } from './geom.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const CELL = 0.1;
const SNAP = 0.6;
const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];

function span(grid, r, g) {
  const { x0, z0, cell, w, h } = grid;
  return [
    Math.max(0, Math.ceil((r[0] - g - x0) / cell - 0.5)), Math.min(w - 1, Math.floor((r[2] + g - x0) / cell - 0.5)),
    Math.max(0, Math.ceil((r[1] - g - z0) / cell - 0.5)), Math.min(h - 1, Math.floor((r[3] + g - z0) / cell - 0.5)),
  ];
}

function paint(grid, arr, r, g, value) {
  const [i0, i1, j0, j1] = span(grid, r, g);
  for (let j = j0; j <= j1; j++) arr.fill(value, j * grid.w + i0, j * grid.w + i1 + 1);
}

export function buildGrid(bounds, rects, { cell = CELL, radius = TUNE.body.r } = {}) {
  const x0 = bounds.x[0], z0 = bounds.z[0];
  const w = Math.ceil((bounds.x[1] - x0) / cell - 1e-9), h = Math.ceil((bounds.z[1] - z0) / cell - 1e-9);
  const grid = { x0, z0, cell, w, h, radius, blocked: new Uint8Array(w * h) };
  for (const r of rects) paint(grid, grid.blocked, r, radius, 1);
  return grid;
}

export function markDoors(grid, doors) {
  const g = grid.radius ?? TUNE.body.r;
  grid.door = new Int16Array(grid.w * grid.h).fill(-1);
  grid.doorShared = new Map();
  grid.flap = null;
  grid.flapLine = [];
  doors.forEach((d, n) => {
    if (d.kind === 'crate') return;
    const s = span(grid, d.rect, g), [i0, i1, j0, j1] = s;
    for (let j = j0; j <= j1; j++) for (let k = j * grid.w + i0; k <= j * grid.w + i1; k++) mark(grid, k, n);
    if (d.flap) markFlap(grid, d, n, s, g);
  });
  return grid;
}
function markFlap(grid, d, n, [i0, i1, j0, j1], g) {
  const axis = d.o === 'h' ? 0 : 1, at = d.flap[axis], room = d.flap[2] / 2 - g, c = grid.cell;
  if (!grid.flap) grid.flap = new Int16Array(grid.w * grid.h).fill(-1);
  grid.flapLine[n] = [axis, at];
  if (room < 0) return;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const s = axis ? grid.z0 + (j + 0.5) * c : grid.x0 + (i + 0.5) * c;
      if (Math.abs(s - at) <= room + c / 2) grid.flap[j * grid.w + i] = n;
    }
  }
}
function mark(grid, k, n) {
  const door = grid.door, shared = grid.doorShared;
  if (door[k] < 0) door[k] = n;
  else if (door[k] !== n) shared.set(k, [...(shared.get(k) || [door[k]]), n]);
}

export function markShape(grid, corners, n) {
  const g = grid.radius ?? TUNE.body.r, xs = corners.map(c => c[0]), zs = corners.map(c => c[1]);
  const [i0, i1, j0, j1] = span(grid, [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], g);
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const k = j * grid.w + i, x = grid.x0 + (i + 0.5) * grid.cell, z = grid.z0 + (j + 0.5) * grid.cell;
      if (!grid.blocked[k] && toShape(x, z, corners) <= g) mark(grid, k, n);
    }
  }
  return grid;
}
function toShape(x, z, corners) {
  let best = Infinity, sign = 0, out = false;
  for (let i = 0; i < corners.length; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % corners.length], ex = bx - ax, ez = bz - az;
    const side = Math.sign(ex * (z - az) - ez * (x - ax));
    if (side && sign && side !== sign) out = true;
    if (side) sign = sign || side;
    const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    best = Math.min(best, Math.hypot(x - ax - u * ex, z - az - u * ez));
  }
  return out ? best : 0;
}

class Heap {
  constructor() { this.n = 0; this.k = new Int32Array(1024); this.p = new Float64Array(1024); }
  get size() { return this.n; }
  clear() { this.n = 0; }
  push(key, pri) {
    if (this.n === this.k.length) {
      const k = new Int32Array(this.n * 2), p = new Float64Array(this.n * 2);
      k.set(this.k); p.set(this.p);
      this.k = k; this.p = p;
    }
    const K = this.k, P = this.p;
    let n = this.n++;
    while (n > 0) {
      const up = (n - 1) >> 1;
      if (P[up] <= pri) break;
      K[n] = K[up]; P[n] = P[up]; n = up;
    }
    K[n] = key; P[n] = pri;
  }
  pop() {
    const K = this.k, P = this.p, top = K[0], m = --this.n, key = K[m], pri = P[m];
    if (m > 0) {
      let n = 0;
      for (;;) {
        let c = 2 * n + 1;
        if (c >= m) break;
        if (c + 1 < m && P[c + 1] < P[c]) c++;
        if (P[c] >= pri) break;
        K[n] = K[c]; P[n] = P[c]; n = c;
      }
      K[n] = key; P[n] = pri;
    }
    return top;
  }
}

function scratch(grid) {
  const size = grid.w * grid.h;
  let s = grid.scratch;
  if (!s || s.mark.length !== size) {
    s = grid.scratch = { stamp: 1, mark: new Uint32Array(size), g: new Float64Array(size), came: new Int32Array(size), heap: new Heap() };
  }
  return s;
}

function nextStamp(s) {
  if (s.stamp >= 0xFFFFFFFF - 2) { s.mark.fill(0); s.stamp = 1; }
  const st = s.stamp;
  s.stamp += 2;
  return st;
}

const centre = (grid, k) => [grid.x0 + (k % grid.w + 0.5) * grid.cell, grid.z0 + (Math.floor(k / grid.w) + 0.5) * grid.cell];

function freeTest(grid, canPass, keepOut) {
  const { blocked, door, doorShared, flap } = grid, gate = [], hole = [];
  const pass = d => (gate[d] === undefined ? (gate[d] = !!canPass(d, false)) : gate[d]);
  const through = d => (hole[d] === undefined ? (hole[d] = !!canPass(d, true)) : hole[d]);
  return k => {
    if (blocked[k] || (keepOut && kept(grid, k, keepOut))) return false;
    const d = door ? door[k] : -1;
    if (d < 0) return true;
    const f = flap ? flap[k] : -1, all = doorShared && doorShared.get(k);
    if (all) return all.every(n => (n === f ? through(n) : pass(n)));
    return d === f ? through(d) : pass(d);
  };
}

function kept(grid, k, rects) {
  const x = grid.x0 + (k % grid.w + 0.5) * grid.cell, z = grid.z0 + (Math.floor(k / grid.w) + 0.5) * grid.cell;
  for (let i = 0; i < rects.length; i++) { const r = rects[i]; if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return true; }
  return false;
}

function via(grid, k, canPass) {
  const p = centre(grid, k), f = grid.flap ? grid.flap[k] : -1;
  if (f >= 0 && !canPass(f, false)) { const [axis, at] = grid.flapLine[f]; p[axis] = at; }
  return p;
}

function snap(grid, x, z, free) {
  const { x0, z0, cell, w, h } = grid;
  const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
  if (i >= 0 && j >= 0 && i < w && j < h && free(j * w + i)) return { k: j * w + i, snapped: false };
  const n = Math.ceil(SNAP / cell + 0.5);
  let best = -1, bd = SNAP * SNAP + 1e-9;
  for (let jj = Math.max(0, j - n); jj <= Math.min(h - 1, j + n); jj++) {
    for (let ii = Math.max(0, i - n); ii <= Math.min(w - 1, i + n); ii++) {
      const dx = x0 + (ii + 0.5) * cell - x, dz = z0 + (jj + 0.5) * cell - z, d = dx * dx + dz * dz;
      if (d < bd && free(jj * w + ii)) { best = jj * w + ii; bd = d; }
    }
  }
  return best < 0 ? null : { k: best, snapped: true };
}

const LONG = 20000;
function search(grid, s, t, free) {
  const { w, h } = grid, sc = scratch(grid), { mark, g, came, heap } = sc;
  const back = nextStamp(sc), open = nextStamp(sc), shut = open + 1;
  let closed = 0;
  const ti = t % w, tj = Math.floor(t / w);
  const octile = (i, j) => {
    const dx = Math.abs(i - ti), dz = Math.abs(j - tj);
    return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz);
  };
  heap.clear();
  mark[s] = open; g[s] = 0; came[s] = -1;
  heap.push(s, octile(s % w, Math.floor(s / w)));
  while (heap.size) {
    const k = heap.pop();
    if (mark[k] === shut) continue;
    if (k === t) return came;
    mark[k] = shut;
    if (++closed === LONG && cutOff(grid, sc, t, free, back, open)) return null;
    const i = k % w, j = Math.floor(k / w);
    for (let d = 0; d < 8; d++) {
      const ni = i + DI[d], nj = j + DJ[d];
      if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
      const nk = nj * w + ni;
      if (mark[nk] === shut || !free(nk)) continue;
      if (d >= 4 && !(free(j * w + ni) && free(nj * w + i))) continue;
      const ng = g[k] + (d < 4 ? 1 : Math.SQRT2);
      if (mark[nk] !== open || ng < g[nk]) { mark[nk] = open; g[nk] = ng; came[nk] = k; heap.push(nk, ng + octile(ni, nj)); }
    }
  }
  return null;
}

function cutOff(grid, { mark, came }, t, free, st, open) {
  const { w, h } = grid, all = w * h, own = k => mark[k] === open || mark[k] === open + 1;
  if (own(t)) return false;
  let last = t;
  mark[t] = st; came[t] = -1;
  for (let c = t; c >= 0; c = came[c]) {
    const i = c % w;
    for (let d = 0; d < 4; d++) {
      const m = d === 0 ? (i > 0 ? c - 1 : -1) : d === 1 ? (i < w - 1 ? c + 1 : -1) : d === 2 ? c - w : c + w;
      if (m < 0 || m >= all || mark[m] === st) continue;
      if (own(m)) return false;
      if (!free(m)) continue;
      mark[m] = st; came[last] = m; came[m] = -1; last = m;
    }
  }
  return true;
}

export function findPath(grid, from, to, canPass = () => true, keepOut = null) {
  const free = freeTest(grid, canPass, keepOut);
  const s = snap(grid, from[0], from[1], free), t = snap(grid, to[0], to[1], free);
  if (!s || !t) return null;
  const came = search(grid, s.k, t.k, free);
  if (!came) return null;
  const cells = [];
  for (let k = t.k; k !== s.k; k = came[k]) cells.push(k);
  cells.push(s.k);
  cells.reverse();
  const out = [[from[0], from[1]]];
  cells.forEach((k, n) => {
    const last = n === cells.length - 1;
    if (n === 0 && !s.snapped && !(last && t.snapped)) return;
    if (last && !t.snapped) return;
    out.push(via(grid, k, canPass));
  });
  if (!t.snapped) out.push([to[0], to[1]]);
  return out;
}

function flood(grid, mark, k, free, limit, st) {
  const { w, h } = grid, q = [k];
  mark[k] = st;
  for (let n = 0; n < q.length && q.length < limit; n++) {
    const c = q[n], i = c % w;
    for (const m of [i > 0 ? c - 1 : -1, i < w - 1 ? c + 1 : -1, c - w, c + w < w * h ? c + w : -1]) {
      if (m >= 0 && mark[m] !== st && free(m)) { mark[m] = st; q.push(m); }
    }
  }
  return q.length >= limit;
}

export function wayOut(grid, from, canPass = () => true, clear = () => true,
  { limit = 200, reach = 1.2, keepOut = null } = {}) {
  const { x0, z0, cell, w, h } = grid, free = freeTest(grid, canPass, keepOut);
  const [x, z] = from, n = Math.ceil(reach / cell) + 1;
  const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
  const near = [];
  for (let jj = Math.max(0, j - n); jj <= Math.min(h - 1, j + n); jj++) {
    for (let ii = Math.max(0, i - n); ii <= Math.min(w - 1, i + n); ii++) {
      const dx = x0 + (ii + 0.5) * cell - x, dz = z0 + (jj + 0.5) * cell - z, d = dx * dx + dz * dz;
      if (d <= reach * reach + 1e-9 && free(jj * w + ii)) near.push([d, jj * w + ii]);
    }
  }
  near.sort((a, b) => a[0] - b[0]);
  const sc = scratch(grid), st = nextStamp(sc);
  for (const [, k] of near) {
    if (sc.mark[k] === st) continue;
    const c = centre(grid, k);
    if (clear(c[0], c[1]) && flood(grid, sc.mark, k, free, limit, st)) return c;
  }
  return null;
}

export function smooth(path, sightRects) {
  if (path.length <= 2) return path.slice();
  const out = [path[0]];
  let a = path[0];
  for (let n = 1; n < path.length - 1; n++) {
    const b = path[n + 1];
    if (!los(a[0], a[1], b[0], b[1], sightRects)) { out.push(path[n]); a = path[n]; }
  }
  out.push(path[path.length - 1]);
  return out;
}

