import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';
import { windowLine } from './surfaces.js?v=0da81a3';
import { windowsOf } from '../ownertouch.js?v=0da81a3';
import { pool } from './sky.js?v=0da81a3';

const Y = 0.04, MAXV = 10;
const LM = () => TUNE.lightMood;
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };
const HEAD = 2.2;
const inRect = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];

function panes(data) {
  const P = LM().patch, rooms = data.rooms, indoor = (data.indoor || []).map(k => rooms[k]).filter(Boolean), out = [];
  const groupOf = id => { const g = P.open.find(list => list.includes(id)); return (g || [id]).map(k => rooms[k]).filter(Boolean); };
  const add = (L, room, y0, y1, win) => {
    const mid = (L.s0 + L.s1) / 2, ox = L.o === 'h' ? mid : L.c - L.into * 0.3, oz = L.o === 'h' ? L.c - L.into * 0.3 : mid;
    if (indoor.some(r => inRect(r, ox, oz))) return;
    const s0 = L.s0 + P.frame, s1 = L.s1 - P.frame;
    out.push({ o: L.o, c: L.c, s0, s1, into: L.into, y0, y1, n: Math.max(1, Math.round((s1 - s0) / P.pane)), rects: groupOf(room), win, room });
  };
  (data.windows || []).forEach((w, i) => { const L = windowLine(data, w); if (L) add(L, w.place, w.sill, w.head ?? HEAD, i); });
  for (const d of data.doors || []) {
    if (d.kind !== 'slider' || !d.exterior || !rooms[d.room]) continue;
    add({ o: d.o, c: d.c, s0: d.a, s1: d.b, into: d.side === 'front' || d.side === 'left' ? 1 : -1 }, d.room, 0, P.door, -1);
  }
  return out;
}

function paneTexture() {
  const W = 64, H = 32, e = LM().patch.edge, a = new Uint8Array(W * H * 4);
  const soft = f => { const k = Math.min(1, Math.min(f, 1 - f) / e); return k * k * (3 - 2 * k); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    a[i] = a[i + 1] = a[i + 2] = 255;
    a[i + 3] = Math.round(255 * soft((x + 0.5) / W) * soft((y + 0.5) / H));
  }
  const t = new THREE.DataTexture(a, W, H);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function makeLightMood(view, game, data) {
  const md = { panes: panes(data), alpha: [], key: '', tvK: 0, flick: 0, spots: null, touch: null };
  const n = md.panes.length * 4 * MAXV;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(n * 3), 1).setUsage(THREE.DynamicDrawUsage));
  g.setDrawRange(0, 0);
  md.patches = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: paneTexture(), vertexColors: true, ...ADD, opacity: 0 }));
  md.patches.name = 'sunPatches'; md.patches.frustumCulled = false; md.patches.visible = false; md.patches.renderOrder = 2;
  md.patches.position.y = Y;
  const T = LM().tv, tv = data.things.find(q => q.id === 'tv');
  if (tv) {
    const at = [tv.x, tv.z + tv.d / 2 + T.out], tg = pool(T.r, T.colour, 32, [at]), r = data.rooms.living, p = tg.attributes.position.array;
    if (r) for (let i = 0; i < p.length; i += 3) { p[i] = Math.min(r[2], Math.max(r[0], p[i])); p[i + 2] = Math.min(r[3], Math.max(r[1], p[i + 2])); }
    md.tv = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, ...ADD, opacity: 0 }));
    md.tv.name = 'tvGlow'; md.tv.visible = false; md.tv.renderOrder = 2; md.tv.position.y = Y - 0.002;
    view.group.add(md.tv);
  }
  const lampSpots = game && game.touch ? game.touch.spots.filter(s => s.kind === 'lamp') : [];
  if (lampSpots.length) {
    md.lampIds = lampSpots.map(s => s.id);
    const lg = pool(LM().lamps.r, '#ffb35c', 24, lampSpots.map(s => [s.x, s.z]));
    md.lampBase = lg.attributes.color.array.slice();
    md.lampLast = lampSpots.map(() => -1);
    md.lamps = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ vertexColors: true, ...ADD, opacity: LM().lamps.opacity }));
    md.lamps.name = 'lampPools'; md.lamps.visible = false; md.lamps.renderOrder = 2; md.lamps.position.y = Y - 0.001;
    view.group.add(md.lamps);
  }
  view.group.add(md.patches);
  return md;
}


const A = new Float32Array(MAXV * 4 * 2), B = new Float32Array(MAXV * 4 * 2);
function clipEdge(src, n, dst, ax, lim, keepLess) {
  let m = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4, q = ((i + 1) % n) * 4, a = src[p + ax], b = src[q + ax];
    const ain = keepLess ? a <= lim : a >= lim, bin = keepLess ? b <= lim : b >= lim;
    if (ain) { for (let k = 0; k < 4; k++) dst[m * 4 + k] = src[p + k]; m++; }
    if (ain !== bin && m < MAXV) { const t = (lim - a) / (b - a); for (let k = 0; k < 4; k++) dst[m * 4 + k] = src[p + k] + (src[q + k] - src[p + k]) * t; m++; }
    if (m >= MAXV) break;
  }
  return m;
}
function clipRect(n, r) {
  n = clipEdge(A, n, B, 0, r[0], false); if (n < 3) return 0;
  n = clipEdge(B, n, A, 0, r[2], true); if (n < 3) return 0;
  n = clipEdge(A, n, B, 1, r[1], false); if (n < 3) return 0;
  n = clipEdge(B, n, A, 1, r[3], true);
  return n;
}

const _lin = new THREE.Color();
function shutOf(md, game) {
  if (md.touch !== game.touch) {
    md.touch = game.touch;
    md.spots = new Map();
    if (game.touch) {
      const byId = new Map(game.touch.spots.map(s => [s.id, s]));
      for (const w of windowsOf(game)) md.spots.set(w.i, [byId.get(w.ids[0]), byId.get(w.ids[1])]);
    }
  }
  return md.spots;
}

function syncPatches(md, game, sky, view, weather, shade) {
  const P = LM().patch, s = sky.s, sun = view.sunDir, m = md.patches;
  if (!s || !sun) { m.visible = false; return; }
  const elev = Math.asin(Math.max(-1, Math.min(1, sun[1]))) * 180 / Math.PI;
  const up = Math.min(1, Math.max(0, (elev - P.elev[0]) / (P.elev[1] - P.elev[0])));
  const wx = weather && weather.sky === 'grey' ? 0 : weather && weather.sky === 'hazy' ? P.hazy : 1;
  const rain = weather && weather.rain ? Math.min(1, weather.rain) : 0;
  const hi = Math.min(1, Math.max(0, (elev - P.high.elev[0]) / (P.high.elev[1] - P.high.elev[0])));
  md.elev = elev;
  const k = P.opacity * (1 - (1 - P.high.k) * hi) * up * wx * (1 - rain) * Math.max(0, 1 - P.cloud * shade) * (1 - (s.glow || 0)) * Math.min(1.1, s.sunPower / 2.6) * (sky.dim ?? 1);
  if (!(k > 0.003)) { m.visible = false; md.alpha.length = 0; md.last = null; return; }
  const shut = shutOf(md, game);
  m.material.opacity = k;
  let shutSum = 0;
  for (const cs of shut.values()) for (const q of cs) shutSum += q ? q.shutK || 0 : 0;
  const L = md.last, c = s.sunColour;
  if (L && L[0] === sun[0] && L[1] === sun[1] && L[2] === sun[2] && L[3] === shutSum && L[4] === c[0] && L[5] === c[1] && L[6] === c[2]) { m.visible = m.geometry.drawRange.count > 0; return; }
  md.last = [sun[0], sun[1], sun[2], shutSum, c[0], c[1], c[2]];
  _lin.setRGB(s.sunColour[0], s.sunColour[1], s.sunColour[2], THREE.SRGBColorSpace);
  const g = m.geometry, pos = g.attributes.position.array, uv = g.attributes.uv.array, col = g.attributes.color.array, idx = g.index.array;
  let v = 0, ix = 0;
  md.alpha.length = 0;
  const sx = sun[0] / sun[1], sz = sun[2] / sun[1];
  for (const p of md.panes) {
    const out = p.o === 'h' ? sun[2] * -p.into : sun[0] * -p.into;
    let a = out > 0.02 ? Math.min(1, out * 4) : 0;
    const cs = p.win >= 0 && shut.get(p.win);
    if (a > 0 && cs) a *= 1 - Math.max(cs[0] ? cs[0].shutK || 0 : 0, cs[1] ? cs[1].shutK || 0 : 0);
    md.alpha.push(a);
    if (!(a > 0.01)) continue;
    for (let rI = 0; rI < p.rects.length; rI++) {
      for (let i = 0; i < 4; i++) {
        const sAlong = i === 0 || i === 3 ? p.s0 : p.s1, y = i < 2 ? p.y0 : p.y1, u = i === 0 || i === 3 ? 0 : p.n, w = i < 2 ? 0 : 1;
        const x = p.o === 'h' ? sAlong - y * sx : p.c - y * sx, z = p.o === 'h' ? p.c - y * sz : sAlong - y * sz;
        A[i * 4] = x; A[i * 4 + 1] = z; A[i * 4 + 2] = u; A[i * 4 + 3] = w;
      }
      const n = clipRect(4, p.rects[rI]);
      if (n < 3 || v + n > pos.length / 3) continue;
      for (let i = 0; i < n; i++) {
        pos[(v + i) * 3] = A[i * 4]; pos[(v + i) * 3 + 1] = 0; pos[(v + i) * 3 + 2] = A[i * 4 + 1];
        uv[(v + i) * 2] = A[i * 4 + 2]; uv[(v + i) * 2 + 1] = A[i * 4 + 3];
        col[(v + i) * 4] = _lin.r; col[(v + i) * 4 + 1] = _lin.g; col[(v + i) * 4 + 2] = _lin.b; col[(v + i) * 4 + 3] = a;
      }
      for (let i = 1; i + 1 < n; i++) { idx[ix++] = v; idx[ix++] = v + i; idx[ix++] = v + i + 1; }
      v += n;
    }
  }
  g.setDrawRange(0, ix);
  for (const k2 of ['position', 'uv', 'color']) g.attributes[k2].needsUpdate = true;
  g.index.needsUpdate = true;
  m.visible = ix > 0;
}

export const patchAlpha = md => md.alpha.slice();


function syncTv(md, game, sky, t, dt) {
  if (!md.tv) return;
  const T = LM().tv, on = !!(game.on && game.on.tv);
  md.tvK += ((on ? 1 : 0) - md.tvK) * Math.min(1, Math.max(0, dt) * 4);
  if (on && md.tvK < 1e-3 && dt === 0) md.tvK = 1;
  const s = sky.s, light = s ? Math.min(1, s.sunPower * Math.max(0, s.sun[1]) / 1.6) : 1;
  const f = T.flicker[0] + (T.flicker[1] - T.flicker[0]) * (0.5 + 0.5 * Math.sin(t * 13.1) * Math.sin(t * 3.7 + 1.3));
  const k = T.opacity * md.tvK * (T.day + (1 - T.day) * (1 - light)) * f;
  md.tv.visible = k > 0.003;
  md.tv.material.opacity = k;
}

function syncLamps(md, game) {
  if (!md.lamps || !game.touch) { if (md.lamps) md.lamps.visible = false; return; }
  const col = md.lamps.geometry.attributes.color, a = col.array, base = md.lampBase, per = a.length / md.lampIds.length;
  let any = false, changed = false;
  md.lampIds.forEach((id, j) => {
    const s = game.touch.spots.find(q => q.id === id), k = (s && s.litK) || 0;
    if (k > 0.003) any = true;
    if (k === md.lampLast[j]) return;
    md.lampLast[j] = k; changed = true;
    for (let i = j * per + 3; i < (j + 1) * per; i += 4) a[i] = base[i] * k;
  });
  if (changed) col.needsUpdate = true;
  md.lamps.visible = any;
}

export function syncLightMood(md, game, sky, view, weather, shade, t, dt) {
  syncPatches(md, game, sky, view, weather, shade);
  syncTv(md, game, sky, t, dt);
  syncLamps(md, game);
}


const _v = new THREE.Vector3();
export function roadQuad(camera, view, road, cx, reach, out) {
  const x0 = Math.max(road[0], cx - reach), x1 = Math.min(road[2], cx + reach);
  if (!(x1 > x0)) return null;
  const C = [[x0, road[1]], [x1, road[1]], [x1, road[3]], [x0, road[3]]];
  for (let i = 0; i < 4; i++) {
    _v.set(C[i][0], 0, C[i][1]);
    view.group.localToWorld(_v);
    _v.project(camera);
    if (_v.z > 1 || _v.z < -1) return null;
    out[i][0] = (_v.x + 1) / 2; out[i][1] = (_v.y + 1) / 2;
  }
  return out;
}
