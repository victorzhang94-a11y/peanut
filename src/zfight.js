const QN = 0.01, TOL_N = 0.002;
const QD = 0.01;
const CELL = 1;
const MERGE = 1;
const DOWN = -0.9;

export function coplanarPairs(tris, { eps = 5e-4, minArea = 1e-5 } = {}) {
  const info = [], buckets = new Map();
  tris.forEach((t, i) => {
    const n = normal(t);
    if (!n) return;
    const big = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2;
    const s = n[big] < 0 ? -1 : 1, m = [n[0] * s, n[1] * s, n[2] * s];
    const d = (dot(m, t.a) + dot(m, t.b) + dot(m, t.c)) / 3;
    info[i] = { n, m, s, d };
    const keys = [[]];
    for (let k = 0; k < 3; k++) {
      const q = m[k] / QN, c = Math.round(q), f = q - c, next = [];
      for (const key of keys) {
        next.push([...key, c]);
        if (Math.abs(Math.abs(f) - 0.5) * QN < TOL_N) next.push([...key, c + (f > 0 ? 1 : -1)]);
      }
      keys.splice(0, keys.length, ...next);
    }
    const q = d / QD, c = Math.floor(q), f = q - c, ds = [c];
    if (f * QD < eps) ds.push(c - 1);
    if ((1 - f) * QD < eps) ds.push(c + 1);
    for (const key of keys) for (const dc of ds) {
      const k = key.join(',') + '|' + dc;
      let b = buckets.get(k);
      if (!b) buckets.set(k, (b = { key, list: [] }));
      b.list.push(i);
    }
  });

  const seen = new Set(), finds = [], N = tris.length;
  for (const { key, list } of buckets.values()) {
    if (list.length < 2) continue;
    const ax = Math.abs(key[0]) >= Math.abs(key[1]) && Math.abs(key[0]) >= Math.abs(key[2]) ? 0 : Math.abs(key[1]) >= Math.abs(key[2]) ? 1 : 2;
    const U = (ax + 1) % 3, V = (ax + 2) % 3, scale = Math.abs(key[ax] * QN) || 1;
    const flat = new Map(), grid = new Map();
    for (const i of list) {
      const t = tris[i], p = [[t.a[U], t.a[V]], [t.b[U], t.b[V]], [t.c[U], t.c[V]]];
      const box = [Math.min(p[0][0], p[1][0], p[2][0]), Math.min(p[0][1], p[1][1], p[2][1]),
        Math.max(p[0][0], p[1][0], p[2][0]), Math.max(p[0][1], p[1][1], p[2][1])];
      flat.set(i, { p, box });
      for (let gu = Math.floor(box[0] / CELL); gu <= Math.floor(box[2] / CELL); gu++) {
        for (let gv = Math.floor(box[1] / CELL); gv <= Math.floor(box[3] / CELL); gv++) {
          const k = gu * 1e6 + gv;
          let c = grid.get(k);
          if (!c) grid.set(k, (c = []));
          c.push(i);
        }
      }
    }
    for (const cell of grid.values()) {
      for (let x = 0; x < cell.length; x++) for (let y = x + 1; y < cell.length; y++) {
        const i = Math.min(cell[x], cell[y]), j = Math.max(cell[x], cell[y]), id = i * N + j;
        if (seen.has(id)) continue;
        seen.add(id);
        const A = tris[i], B = tris[j];
        if (!differs(A, B) || A.offset || B.offset || (!A.depthWrite && !B.depthWrite)) continue;
        if (!sameSide(A, info[i], B, info[j])) continue;
        const fa = flat.get(i), fb = flat.get(j);
        if (fa.box[0] >= fb.box[2] || fb.box[0] >= fa.box[2] || fa.box[1] >= fb.box[3] || fb.box[1] >= fa.box[3]) continue;
        if (!inPlane(info[i], B, eps) || !inPlane(info[j], A, eps)) continue;
        const poly = clip(fa.p, fb.p), area = Math.abs(polyArea(poly)) / scale;
        if (area <= minArea) continue;
        const [cu, cv] = centroid(poly), at = [0, 0, 0], mm = info[i].m;
        at[U] = cu; at[V] = cv;
        at[ax] = (info[i].d - mm[U] * cu - mm[V] * cv) / mm[ax];
        finds.push({ at: [at[0], at[1], -at[2]], A, B, plane: mm.map(v => Math.round(v * 100)).join() + ',' + Math.round(info[i].d * 1000) });
      }
    }
  }
  return merge(finds);
}

const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

function normal(t) {
  const u = [t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2]], v = [t.c[0] - t.a[0], t.c[1] - t.a[1], t.c[2] - t.a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  return l < 1e-12 ? null : [n[0] / l, n[1] / l, n[2] / l];
}

const differs = (A, B) => A.colour !== B.colour || (A.material || '') !== (B.material || '');

function sameSide(A, a, B, b) {
  const sides = (t, s) => (t.side === 2 ? [1, -1] : t.side === 1 ? [-s] : [s]);
  const sb = sides(B, b.s);
  return sides(A, a.s).some(x => sb.includes(x) && a.m[1] * x >= DOWN);
}

const inPlane = ({ m, d }, t, eps) => [t.a, t.b, t.c].every(p => Math.abs(dot(m, p) - d) <= eps);

function clip(p, q) {
  let out = p;
  const w = polyArea(q) > 0 ? 1 : -1;
  for (let k = 0; k < 3 && out.length; k++) {
    const e0 = q[k], e1 = q[(k + 1) % 3], inside = r => w * ((e1[0] - e0[0]) * (r[1] - e0[1]) - (e1[1] - e0[1]) * (r[0] - e0[0])) >= 0;
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const r = src[i], s = src[(i + 1) % src.length], ri = inside(r), si = inside(s);
      if (ri) out.push(r);
      if (ri !== si) {
        const a = (e1[0] - e0[0]) * (r[1] - e0[1]) - (e1[1] - e0[1]) * (r[0] - e0[0]);
        const b = (e1[0] - e0[0]) * (s[1] - e0[1]) - (e1[1] - e0[1]) * (s[0] - e0[0]), k2 = a / (a - b);
        out.push([r[0] + (s[0] - r[0]) * k2, r[1] + (s[1] - r[1]) * k2]);
      }
    }
  }
  return out;
}

function polyArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const r = p[i], s = p[(i + 1) % p.length]; a += r[0] * s[1] - s[0] * r[1]; }
  return a / 2;
}

const centroid = p => [p.reduce((s, r) => s + r[0], 0) / p.length, p.reduce((s, r) => s + r[1], 0) / p.length];

function merge(finds) {
  const groups = new Map(), out = [];
  for (const { at, A, B, plane } of finds) {
    const [x, y] = [[A.mesh, A.colour], [B.mesh, B.colour]].sort((u, v) => (u.join('\n') < v.join('\n') ? -1 : 1));
    const key = x.join('\n') + '\n' + y.join('\n') + '\n' + plane;
    let list = groups.get(key);
    if (!list) groups.set(key, (list = []));
    let g = list.find(g => Math.hypot(g.at[0] - at[0], g.at[1] - at[1], g.at[2] - at[2]) <= MERGE);
    if (!g) { list.push((g = { at, sum: [0, 0, 0], n: 0, meshes: [x[0], y[0]], colours: [x[1], y[1]] })); out.push(g); }
    for (let k = 0; k < 3; k++) g.sum[k] += at[k];
    g.n++;
  }
  const mm = v => Math.round(v * 1000) / 1000;
  const name = p => p.meshes.join() + ' ' + p.colours.join();
  return out.map(g => ({ at: g.sum.map(v => mm(v / g.n)), meshes: g.meshes, colours: g.colours }))
    .sort((u, v) => name(u).localeCompare(name(v)) || u.at[0] - v.at[0] || u.at[2] - v.at[2]);
}
