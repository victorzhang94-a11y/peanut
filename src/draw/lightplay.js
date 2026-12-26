import * as THREE from 'three';
import { TUNE } from '../tune.js?v=dc17f8a';
import { hoseOf } from '../lifehour.js?v=dc17f8a';
import { windowLine } from './surfaces.js?v=dc17f8a';

const LP = () => TUNE.lightPlay;
const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = v => { const k = clamp01(v); return k * k * (3 - 2 * k); };
const hash = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
  forceSinglePass: true };
const COLS = 8, ROWS = [0, 0.14, 0.4, 0.7, 1], ROW_A = [0, 1, 0.6, 0.2, 0], SILL = 2;
const BOW_N = 24;


const BANDS = [[1, 2, 1, 1, 0.6], [-1, 2, 2, -1, 2.4]];
function causticTexture() {
  const N = 128, a = new Uint8Array(N * N * 4), T = 2 * Math.PI;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4;
    let c = 0;
    for (const [m, n, p, q, o] of BANDS) c += Math.pow(0.5 + 0.5 * Math.cos(T * (m * u + n * v) + 0.8 * Math.sin(T * (p * u + q * v) + o)), 2);
    a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = Math.round(255 * smooth((c - 0.3) / 1.6));
  }
  const t = new THREE.DataTexture(a, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function dotTexture() {
  const N = 16, a = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2), i = (y * N + x) * 4;
    a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = Math.round(255 * smooth((1 - d) / 0.6));
  }
  const t = new THREE.DataTexture(a, N, N);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
const SPECTRUM = ['#8a4dff', '#3d6bff', '#35c4ff', '#4ce06a', '#ffe94a', '#ff9b3a', '#ff4a3a'].map(h => new THREE.Color(h));
function bowTexture() {
  const W = 32, H = 16, a = new Uint8Array(W * H * 4), c = new THREE.Color();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (y + 0.5) / H, u = (x + 0.5) / W, f = v * (SPECTRUM.length - 1), j = Math.min(SPECTRUM.length - 2, Math.floor(f));
    c.copy(SPECTRUM[j]).lerp(SPECTRUM[j + 1], f - j);
    const i = (y * W + x) * 4, edge = Math.pow(Math.sin(Math.PI * v), 0.8), feet = smooth(Math.min(u, 1 - u) / 0.2);
    a[i] = Math.round(255 * c.r); a[i + 1] = Math.round(255 * c.g); a[i + 2] = Math.round(255 * c.b); a[i + 3] = Math.round(255 * edge * feet);
  }
  const t = new THREE.DataTexture(a, W, H);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}


function glassIn(data, f) {
  const v = f.n[0] !== 0, c = v ? f.at[0] : f.at[1], from = v ? f.at[1] : f.at[0];
  for (const w of data.windows || []) {
    const W = windowLine(data, w);
    if (W && W.o === (v ? 'v' : 'h') && Math.abs(W.c - c) < 0.15 && W.s0 > from && W.s1 < (v ? f.at[3] : f.at[2])) return { s0: W.s0 - from, s1: W.s1 - from, sill: w.sill };
  }
  return null;
}

function causticMesh(lp, data) {
  const C = LP().caustics, faces = C.faces, per = (COLS + 1) * ROWS.length, n = faces.length * per;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 4), idx = [];
  lp.uv0 = new Float32Array(n * 2); lp.edge = new Float32Array(n);
  faces.forEach((f, k) => {
    const [x0, z0, x1, z1] = f.at, len = Math.hypot(x1 - x0, z1 - z0), b = k * per;
    const G = glassIn(data, f), us = Array.from({ length: COLS + 1 }, (_, c) => c / COLS), ys = ROWS.map(r => f.y[0] + (f.y[1] - f.y[0]) * r);
    const ca = G ? Math.round(G.s0 / len * COLS) : 0, cb = G ? Math.round(G.s1 / len * COLS) : 0;
    if (G) { us[ca] = G.s0 / len; us[cb] = G.s1 / len; ys[SILL] = G.sill; }
    for (let r = 0; r < ROWS.length; r++) for (let c = 0; c <= COLS; c++) {
      const i = b + r * (COLS + 1) + c, u = us[c], y = ys[r];
      pos[i * 3] = x0 + (x1 - x0) * u + f.n[0] * C.off; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z0 + (z1 - z0) * u + f.n[1] * C.off;
      lp.uv0[i * 2] = (len * u + k * 0.37) / C.tile; lp.uv0[i * 2 + 1] = y / C.tile;
      lp.edge[i] = ROW_A[r] * (c === 0 || c === COLS ? 0 : 1);
      if (r && c && !(G && r > SILL && c > ca && c <= cb)) { const a = i - COLS - 2, d = i - 1, e = i - COLS - 1; idx.push(a, e, i, a, i, d); }
    }
  });
  uv.set(lp.uv0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: causticTexture(), vertexColors: true, ...ADD, opacity: 0,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  m.name = 'caustics'; m.visible = false; m.renderOrder = 2;
  return m;
}

function motesPoints(lp) {
  const M = LP().motes, n = M.n, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
  g.setDrawRange(0, 0);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
  lp.seed = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) lp.seed[i * 6 + k] = hash(i + 1, k + 1);
  lp.motePane = new Int16Array(n).fill(-1);
  lp.pick = new Int16Array(M.panes); lp.pickD = new Float32Array(M.panes);
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: M.size, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false,
    fog: false, opacity: 0, sizeAttenuation: true }));
  p.name = 'motes'; p.visible = false; p.renderOrder = 3;
  return p;
}

function bowMesh() {
  const band = LP().bow.band, pos = [], uv = [], idx = [];
  for (let i = 0; i <= BOW_N; i++) {
    const a = Math.PI * i / BOW_N, c = Math.cos(a), s = Math.sin(a);
    pos.push(c * (1 - band), s * (1 - band), 0, c, s, 0);
    uv.push(i / BOW_N, 0, i / BOW_N, 1);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bowTexture(), ...ADD, opacity: 0 }));
  m.name = 'rainbow'; m.visible = false; m.renderOrder = 3;
  return m;
}

function wallOf(view, f) {
  const x = (f.at[0] + f.at[2]) / 2 - f.n[0] * 0.04, z = (f.at[1] + f.at[3]) / 2 - f.n[1] * 0.04;
  return (view.faders || []).find(q => q.indoors && q.part !== 'cap' && q.part !== 'line' &&
    q.rects.some(r => Math.min(r[2] - r[0], r[3] - r[1]) < 0.3 && x > r[0] - 0.05 && x < r[2] + 0.05 && z > r[1] - 0.05 && z < r[3] + 0.05)) || null;
}

export function makeLightPlay(view, data, md) {
  const pool = (data.things || []).find(t => t.kind === 'pool');
  const lp = { md, pool: pool ? [pool.x, pool.z] : null, faces: LP().caustics.faces, faceK: LP().caustics.faces.map(() => 0),
    walls: LP().caustics.faces.map(f => wallOf(view, f)), off: false, show: 1,
    bowK: 0, bowAt: { x: 0, z: 0, r: 1 }, spray: { x: 0, z: 0, r: 1 }, last: null,
    lit: { sky: [1, 1, 1], sun: [0, 1, 0], colour: [1, 1, 1], k: 0, eye: { x: 0, y: 10, z: 0 } } };
  lp.caustics = causticMesh(lp, data);
  lp.motes = motesPoints(lp);
  lp.rainbow = bowMesh();
  view.group.add(lp.caustics, lp.motes);
  (view.group.parent || view.group).add(lp.rainbow);
  return lp;
}


export function sunStrength(sky, view, weather, shade) {
  const S = LP().sun, s = sky && sky.s, sun = view.sunDir;
  if (!s || !sun) return 0;
  const elev = Math.asin(Math.max(-1, Math.min(1, sun[1]))) * 180 / Math.PI;
  const wx = weather && weather.sky === 'grey' ? 0 : weather && weather.sky === 'hazy' ? S.hazy : 1;
  const rain = weather && weather.rain ? Math.min(1, weather.rain) : 0;
  return clamp01((elev - S.elev[0]) / (S.elev[1] - S.elev[0])) * wx * (1 - rain) * Math.max(0, 1 - S.cloud * (shade || 0)) *
    (1 - (s.glow || 0)) * Math.min(1, s.sunPower / 2.6) * (sky.dim ?? 1);
}

const _c = new THREE.Color(), _tint = new THREE.Color(), _f = new THREE.Vector3(), _p = new THREE.Vector3(), _inv = new THREE.Matrix4();

function syncCaustics(lp, sun, k, s, focus, indoors, t) {
  const C = LP().caustics, m = lp.caustics, h = Math.hypot(sun[0], sun[2]) || 1;
  let any = 0;
  for (let i = 0; i < lp.faces.length; i++) {
    const n = lp.faces[i].n, facing = (sun[0] * n[0] + sun[2] * n[1]) / h;
    lp.faceK[i] = C.floor + (1 - C.floor) * Math.max(0, facing);
    const w = lp.walls[i], see = TUNE.walls.see;
    if (w) lp.faceK[i] *= clamp01((w.opacity - see) / (1 - see));
    any = Math.max(any, lp.faceK[i]);
  }
  const far = !lp.pool || !focus || Math.hypot(focus.x - lp.pool[0], focus.z - lp.pool[1]) > C.reach;
  const op = C.opacity * k;
  if (indoors || far || !(op * any > 0.003)) { m.visible = false; m.material.opacity = 0; return; }
  m.visible = true; m.material.opacity = op;
  const g = m.geometry, uv = g.attributes.uv.array, col = g.attributes.color.array, u0 = lp.uv0, per = (COLS + 1) * ROWS.length;
  const dx = C.drift[0] * t / C.tile, dy = C.drift[1] * t / C.tile, w = C.wobble / C.tile, hz = C.hz;
  _c.setRGB(s.sunColour[0], s.sunColour[1], s.sunColour[2], THREE.SRGBColorSpace).lerp(_tint.set(C.colour), C.tint);
  for (let i = 0; i < u0.length / 2; i++) {
    const a = u0[i * 2], b = u0[i * 2 + 1];
    uv[i * 2] = a + dx + w * Math.sin(hz * t + b * 5.1 + a * 2.3);
    uv[i * 2 + 1] = b + dy + w * Math.cos(hz * 0.83 * t + a * 4.7 - b * 1.9);
    const f = lp.faceK[Math.floor(i / per)] * (1 - C.swell * (0.5 + 0.5 * Math.sin(hz * 0.6 * t + a * 3.1 + b * 1.7)));
    col[i * 4] = _c.r; col[i * 4 + 1] = _c.g; col[i * 4 + 2] = _c.b; col[i * 4 + 3] = lp.edge[i] * f;
  }
  g.attributes.uv.needsUpdate = true; g.attributes.color.needsUpdate = true;
}

function hideMotes(pts) { pts.visible = false; pts.material.opacity = 0; pts.geometry.setDrawRange(0, 0); }

const EDGE = 0.12;
function within(rects, x, z) {
  let k = 0;
  for (let r = 0; r < rects.length; r++) { const R = rects[r]; k = Math.max(k, Math.min(x - R[0], R[2] - x, z - R[1], R[3] - z) / EDGE); }
  return Math.min(1, k);
}

function syncMotes(lp, s, sun, focus, indoors, t) {
  const M = LP().motes, md = lp.md, pts = lp.motes, P = md && md.patches, eye = lp.lit.eye;
  if (!indoors || !(lp.show > 0.01) || !P || !P.visible || !(P.material.opacity > 0.003) || !(sun[1] > 0.02) || !focus) { hideMotes(pts); return; }
  let np = 0;
  const sx = sun[0] / sun[1], sz = sun[2] / sun[1], down = 0.6;
  for (let j = 0; j < md.panes.length; j++) {
    if (!(md.alpha[j] > 0.05)) continue;
    const p = md.panes[j], mid = (p.s0 + p.s1) / 2, x = (p.o === 'h' ? mid : p.c) - p.y1 * down * sx, z = (p.o === 'h' ? p.c : mid) - p.y1 * down * sz;
    let d = Infinity, here = false;
    for (let r = 0; r < p.rects.length; r++) {
      const R = p.rects[r], rx = Math.min(R[2], Math.max(R[0], x)), rz = Math.min(R[3], Math.max(R[1], z));
      d = Math.min(d, Math.hypot(rx - focus.x, rz - focus.z));
      if (focus.x >= R[0] && focus.x <= R[2] && focus.z >= R[1] && focus.z <= R[3]) here = true;
    }
    if (d > M.near) continue;
    if (here) d -= M.near;
    let at = np < lp.pick.length ? np++ : -1;
    if (at < 0) { let worst = 0; for (let q = 1; q < np; q++) if (lp.pickD[q] > lp.pickD[worst]) worst = q; if (lp.pickD[worst] <= d) continue; at = worst; }
    lp.pick[at] = j; lp.pickD[at] = d;
  }
  if (!np) { hideMotes(pts); return; }
  const g = pts.geometry, pos = g.attributes.position.array, col = g.attributes.color.array, S = lp.seed, n = M.n;
  const kP = Math.sqrt(Math.min(1, P.material.opacity / TUNE.lightMood.patch.opacity));
  _c.setRGB(s.sunColour[0], s.sunColour[1], s.sunColour[2], THREE.SRGBColorSpace);
  _c.lerp(_tint.set(M.colour), M.tint);
  let any = false, x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const j = lp.pick[i % np], p = md.panes[j], o = i * 6, D = M.drift;
    const u = 0.08 + 0.84 * S[o] + D * Math.sin(t * M.hz * (0.6 + S[o + 3]) + S[o + 4] * 6.283);
    const v = 0.05 + 0.9 * (1 - S[o + 1] * S[o + 1]) + D * Math.cos(t * M.hz * (0.5 + S[o + 4]) + S[o + 3] * 6.283);
    const along = p.s0 + (p.s1 - p.s0) * u, y = Math.min(p.y1, p.y0 + (p.y1 - p.y0) * v);
    const h = Math.min(y * 0.9, M.high[0] + (M.high[1] - M.high[0]) * S[o + 2] + D * Math.sin(t * M.hz * 0.7 * (0.5 + S[o + 5]) + S[o] * 6.283)), d = y - h;
    const x = (p.o === 'h' ? along : p.c) - d * sx, z = (p.o === 'h' ? p.c : along) - d * sz;
    const e = eye.y / Math.max(0.1, eye.y - h), in2 = Math.min(within(p.rects, x, z), within(p.rects, eye.x + (x - eye.x) * e, eye.z + (z - eye.z) * e));
    const w = 0.5 + 0.5 * Math.sin(t * M.twinkle * (0.7 + S[o + 5]) + S[o + 1] * 6.283);
    const a = in2 * md.alpha[j] * kP * (M.faint + (1 - M.faint) * w * w * w * w * w * w);
    if (a > 0.01) {
      any = true;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, h); y1 = Math.max(y1, h); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
    col[i * 4] = _c.r; col[i * 4 + 1] = _c.g; col[i * 4 + 2] = _c.b; col[i * 4 + 3] = a;
    lp.motePane[i] = j;
  }
  if (!any) { hideMotes(pts); return; }
  g.setDrawRange(0, n);
  const B = g.boundingSphere;
  B.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); B.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + M.size;
  g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  pts.visible = true; pts.material.opacity = M.opacity * lp.show;
}

const nearer = (out, best, x, z, sx, sz, r) => {
  const d = Math.hypot(sx - x, sz - z);
  if (d >= best) return best;
  out.x = sx; out.z = sz; out.r = r;
  return d;
};
const LANDS = 0.85;
export function sprayNear(game, x, z, out) {
  let best = LP().bow.near;
  const C = game.calls;
  if (C && C.list && C.list.sprinklers && C.list.sprinklers.on && C.heads) {
    for (const h of C.heads) best = nearer(out, best, x, z, h.x, h.z, TUNE.calls.reach);
  }
  const P = game.asPeanut;
  if (P && P.surprises) for (const s of P.surprises) if (s.kind === 'sprinkler' && s.state === 'on') best = nearer(out, best, x, z, s.x, s.z, TUNE.daily.surprises.spray);
  const w = game.spray;
  if (game.on && game.on.hose && w) best = nearer(out, best, x, z, w.x0 + (w.x1 - w.x0) * LANDS, w.z0 + (w.z1 - w.z0) * LANDS, Math.max(0.5, Math.hypot(w.x1 - w.x0, w.z1 - w.z0) / 2));
  const o = game.owner;
  if (o && game.jobs) for (const j of game.jobs.list) {
    if (j.kind !== 'water' || j.state !== 'doing' || !j.spot || !j.spot.at) continue;
    const [ax, az] = j.spot.at;
    best = nearer(out, best, x, z, (o.x + ax) / 2, (o.z + az) / 2, Math.max(0.5, Math.hypot(ax - o.x, az - o.z) / 2));
  }
  if (o && o.cue && o.cue.kind === 'hose' && Number.isFinite(o.heading)) best = nearer(out, best, x, z, o.x + Math.sin(o.heading) * 0.9, o.z + Math.cos(o.heading) * 0.9, 0.9);
  const hz = game.life ? hoseOf(game) : null;
  if (hz) best = nearer(out, best, x, z, (hz.x + hz.tx) / 2, (hz.z + hz.tz) / 2, Math.max(0.5, Math.hypot(hz.tx - hz.x, hz.tz - hz.z) / 2));
  return best < LP().bow.near ? out : null;
}

function syncBow(lp, game, view, sun, k, camera, focus, dt) {
  const B = LP().bow, m = lp.rainbow;
  let target = 0;
  const sp = k > 0 && focus && camera ? sprayNear(game, focus.x, focus.z, lp.spray) : null;
  if (sp) {
    view.group.updateWorldMatrix(true, false);
    _inv.copy(view.group.matrixWorld).invert();
    camera.getWorldDirection(_f).transformDirection(_inv);
    const fh = Math.hypot(_f.x, _f.z) || 1, sh = Math.hypot(sun[0], sun[2]) || 1;
    const behind = -(_f.x * sun[0] + _f.z * sun[2]) / (fh * sh);
    const elev = Math.asin(Math.max(-1, Math.min(1, sun[1]))) * 180 / Math.PI;
    target = k * smooth((behind - B.behind[0]) / (B.behind[1] - B.behind[0])) * (1 - smooth((elev - B.elev[0]) / (B.elev[1] - B.elev[0])));
    lp.bowAt.x = sp.x; lp.bowAt.z = sp.z; lp.bowAt.r = sp.r;
  }
  lp.bowK = dt > 0 ? lp.bowK + (target - lp.bowK) * Math.min(1, B.ease * dt) : target;
  const op = B.opacity * lp.bowK;
  m.visible = op > 0.002;
  m.material.opacity = m.visible ? op : 0;
  if (!m.visible || !camera) return;
  _p.set(lp.bowAt.x, B.y, lp.bowAt.z);
  view.group.localToWorld(_p);
  if (m.parent && m.parent !== view.group.parent) m.parent.worldToLocal(_p);
  m.position.copy(_p);
  m.quaternion.copy(camera.quaternion);
  m.scale.setScalar(Math.min(B.most, B.size * lp.bowAt.r));
}

export function syncLightPlay(lp, game, sky, view, weather, shade, camera, focus, indoors, t, dt) {
  const s = sky && sky.s, sun = view.sunDir, k = sunStrength(sky, view, weather, shade), up = lp.off ? 0 : 1;
  lp.show = dt > 0 ? lp.show + (up - lp.show) * Math.min(1, LP().ease * dt) : up;
  if (Math.abs(up - lp.show) < 0.005) lp.show = up;
  if (!s || !sun) { lp.caustics.visible = lp.motes.visible = lp.rainbow.visible = false; lp.lit.k = 0; return; }
  const L = lp.lit;
  if (camera) { camera.getWorldPosition(_p); view.group.worldToLocal(_p); L.eye.x = _p.x; L.eye.y = _p.y; L.eye.z = _p.z; }
  syncCaustics(lp, sun, k * lp.show, s, focus, indoors, t);
  syncMotes(lp, s, sun, focus, indoors, t);
  syncBow(lp, game, view, sun, k * lp.show, camera, focus, dt);
  L.sky[0] = s.background[0]; L.sky[1] = s.background[1]; L.sky[2] = s.background[2];
  L.sun[0] = sun[0]; L.sun[1] = sun[1]; L.sun[2] = sun[2];
  L.colour[0] = s.sunColour[0]; L.colour[1] = s.sunColour[1]; L.colour[2] = s.sunColour[2];
  L.k = k;
}
