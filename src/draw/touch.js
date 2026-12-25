import { TUNE } from '../tune.js?v=49f6089';
import { curtainStretch } from '../ownertouch.js?v=49f6089';

function run(mesh, from, to) {
  if (!mesh || !(to > from)) return null;
  const base = mesh.geometry.attributes.position.array.slice(from * 3, to * 3);
  let lo = Infinity, top = -Infinity;
  for (let i = 1; i < base.length; i += 3) { lo = Math.min(lo, base[i]); top = Math.max(top, base[i]); }
  return { mesh, from, to, base, lo, top };
}

export function makeTouch(view, game) {
  const runs = new Map(), td = { runs, moving: new Set(), shut: new Map(), lamps: [], rides: [] }, S = game.touch;
  if (!S) return td;
  const meshes = { stuff: view.group.getObjectByName('stuff'), props: view.group.getObjectByName('props'), fading: view.fadingMesh };
  for (const s of S.spots) {
    if (!TUNE.touch.look[s.kind]) continue;
    const list = [], own = view.touchRuns && view.touchRuns[s.id], th = view.thingRuns && view.thingRuns[s.id];
    if (s.kind === 'washing' && view.washing) list.push(run(view.washing.mesh, view.washing.from, view.washing.to));
    else if (own) list.push(run(meshes[own.batch], own.from, own.to));
    else if (th) list.push(run(meshes.stuff, th.stuff[0], th.stuff[1]), run(meshes.props, th.props[0], th.props[1]));
    const got = list.filter(Boolean);
    if (got.length) runs.set(s.id, got);
    if (s.kind === 'lamp' && got.length) td.lamps.push({ id: s.id, last: 0, list: got.map(shade).filter(Boolean) });
  }
  for (const id in view.touchRuns || {}) {
    const q = view.touchRuns[id];
    if (q.at) td.rides.push({ id, r: run(meshes[q.batch], q.from, q.to), at: q.at, on: false });
  }
  return td;
}

function turn({ id, r, at }, a) {
  const pos = r.mesh.geometry.attributes.position, p = pos.array, b = r.base, o = r.from * 3, c = Math.cos(a), n = Math.sin(a);
  const rider = id === 'rider', i = rider ? 0 : 2, mid = rider ? at[0] : at[1], y0 = rider ? 0 : r.top, k = rider ? 1 : -1;
  for (let j = 0; j < b.length; j += 3) {
    const d = b[j + i] - mid, y = b[j + 1] - y0;
    p[o + j + 2 - i] = b[j + 2 - i]; p[o + j + i] = mid + d * c + k * y * n; p[o + j + 1] = y0 + y * c - k * d * n;
  }
  pos.addUpdateRange(o, b.length);
  pos.needsUpdate = true;
}

function shade(r) {
  const col = r.mesh.geometry.attributes.color;
  if (!col || col.itemSize !== 3) return null;
  const a = col.array, idx = [], lo = TUNE.ownerTouch.shade;
  for (let v = r.from; v < r.to; v++) if (a[v * 3] > lo && a[v * 3 + 1] > lo && a[v * 3 + 2] > lo) idx.push(v);
  if (!idx.length) return null;
  const base = new Float32Array(idx.length * 3);
  idx.forEach((v, i) => base.set(a.subarray(v * 3, v * 3 + 3), i * 3));
  return { col, idx, base };
}
function glow(td, game) {
  const G = TUNE.ownerTouch.glow;
  for (const L of td.lamps) {
    const s = game.touch.spots.find(q => q.id === L.id), k = (s && s.litK) || 0;
    if (k === L.last) continue;
    L.last = k;
    for (const q of L.list) {
      const a = q.col.array;
      q.idx.forEach((v, i) => { for (let c = 0; c < 3; c++) a[v * 3 + c] = q.base[i * 3 + c] + (G[c] - q.base[i * 3 + c]) * k; });
      q.col.needsUpdate = true;
    }
  }
}

export function syncTouch(td, game, t) {
  const S = game.touch;
  if (!S || !td.runs.size) return;
  if (td.lamps.length) glow(td, game);
  for (const s of S.spots) {
    const list = td.runs.get(s.id);
    if (!list) continue;
    const shut = s.shutK > 0 ? s.shutK : 0;
    if (s.t < 0) {
      if (shut && td.shut.get(s.id) === shut) continue;
      if (!shut && td.moving.has(s.id)) { for (const r of list) put(r, r.base); td.moving.delete(s.id); td.shut.delete(s.id); }
      if (!shut) continue;
    }
    td.moving.add(s.id);
    if (shut) td.shut.set(s.id, s.t < 0 ? shut : -1); else td.shut.delete(s.id);
    const L = TUNE.touch.look[s.kind], dur = TUNE.touch.dur[s.kind] ?? TUNE.touch.dur.thing;
    const st = shut ? stretch(S, s, shut) : null;
    for (const r of list) pose(r, s, L, dur, st);
  }
  for (const q of td.rides) {
    const a = S.rides[q.id] || 0;
    if (a) turn(q, a); else if (q.on) put(q.r, q.r.base);
    q.on = a !== 0;
  }
}

const ST = { ax: 0, edge: 0, f: 1 };
function stretch(S, s, k) {
  const m = /^curtain:(\d+):([01])$/.exec(s.id), p = m && S.spots.find(q => q.id === `curtain:${m[1]}:${1 - m[2]}`);
  if (!p) return null;
  const c = curtainStretch(s, p);
  ST.ax = c.ax; ST.edge = c.edge; ST.f = 1 + (c.k - 1) * k;
  return ST;
}

function put(r, src) {
  const pos = r.mesh.geometry.attributes.position;
  pos.array.set(src, r.from * 3);
  pos.addUpdateRange(r.from * 3, (r.to - r.from) * 3);
  pos.needsUpdate = true;
}

function stretched(r, st) {
  const b = r.base, out = r.wide || (r.wide = new Float32Array(b.length)), ax = st.ax;
  out.set(b);
  for (let j = ax; j < b.length; j += 3) out[j] = st.edge + (b[j] - st.edge) * st.f;
  return out;
}

function pose(r, s, L, dur, st = null) {
  const pos = r.mesh.geometry.attributes.position, a = pos.array, n = r.base.length, o = r.from * 3;
  const b = st ? stretched(r, st) : r.base;
  const tt = s.t < 0 ? dur : s.t, ease = Math.min(1, Math.max(0, (dur - tt) / 0.25)), die = Math.exp(-L.decay * tt) * ease;
  const wave = Math.sin(2 * Math.PI * L.hz * tt), ux = Math.sin(s.dir), uz = Math.cos(s.dir), H = Math.max(1e-3, r.top - r.lo);
  if (L.how === 'lean') {
    const k = L.amp * s.k * die * wave, bend = L.bend || 1;
    for (let j = 0; j < n; j += 3) {
      const up = b[j + 1] - r.lo, sh = k * up * (bend === 1 ? 1 : Math.pow(up / H, bend - 1));
      a[o + j] = b[j] + ux * sh; a[o + j + 1] = b[j + 1]; a[o + j + 2] = b[j + 2] + uz * sh;
    }
  } else if (L.how === 'squash') {
    const q = L.amp * s.k * die * wave;
    for (let j = 0; j < n; j += 3) {
      a[o + j] = s.x + (b[j] - s.x) * (1 + q / 2); a[o + j + 1] = r.lo + (b[j + 1] - r.lo) * (1 - q); a[o + j + 2] = s.z + (b[j + 2] - s.z) * (1 + q / 2);
    }
  } else if (L.how === 'sway') {
    const k = L.amp * s.k * die * wave;
    for (let j = 0; j < n; j += 3) {
      const w = Math.min(1, Math.max(0, (r.top - b[j + 1]) / H));
      a[o + j] = b[j] + ux * k * w; a[o + j + 1] = b[j + 1]; a[o + j + 2] = b[j + 2] + uz * k * w;
    }
  } else if (L.how === 'swing') {
    const th = L.amp * s.k * die * wave * (Math.cos(s.dir) >= 0 ? 1 : -1), c = Math.cos(th), sn = Math.sin(th);
    for (let j = 0; j < n; j += 3) {
      const dy = b[j + 1] - r.top, dz = b[j + 2] - s.z;
      a[o + j] = b[j]; a[o + j + 1] = r.top + dz * sn + dy * c; a[o + j + 2] = s.z + dz * c - dy * sn;
    }
  } else {
    const k = L.amp * s.k * die, sx = k * wave, sz = k * Math.cos(2 * Math.PI * L.hz * tt * 1.3);
    for (let j = 0; j < n; j += 3) { a[o + j] = b[j] + sx; a[o + j + 1] = b[j + 1]; a[o + j + 2] = b[j + 2] + sz; }
  }
  pos.addUpdateRange(o, n);
  pos.needsUpdate = true;
}
