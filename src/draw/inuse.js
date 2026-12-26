import * as THREE from 'three';
import { Batch, box, blob, post } from './batch.js?v=dc17f8a';
import { kitFor, frameOf } from './furniture.js?v=dc17f8a';
import { inUseNow } from '../inuse.js?v=dc17f8a';
import { ease } from '../ease.js?v=dc17f8a';
import { SEE } from './fade.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const U = () => TUNE.inUse;
const TOP = 7;
const MIRROR = '#bccbd1', MIRROR_Y = [1.05, 2.0], MIRROR_IN = 0.05, MIRROR_V = 0.065;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();

export function makeInUse(view, data, fx) {
  const group = view.group, by = id => data.things.find(t => t.id === id);
  const iu = { fx, now: { desks: [] }, k: {}, on: false, t: 0 };
  steamPool(iu, group, data, fx);
  mirrorFog(iu, group, data, view);
  drum(iu, group, by('washer'));
  screens(iu, group, data);
  fan(iu, group);
  vacBrush(iu, fx);
  iu.tvTex = tvTexture();
  for (const m of [iu.steam.mesh, iu.fog.mesh, iu.drum, iu.screens.mesh, iu.fan, iu.brush]) if (m) { m.visible = false; m.castShadow = false; m.receiveShadow = false; }
  return iu;
}

function steamPool(iu, group, data, fx) {
  const S = U().steam, n = S.pool;
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.MeshBasicMaterial({ color: S.colour, transparent: true, opacity: S.opacity, depthWrite: false, fog: false }), n);
  mesh.name = 'steamPool'; mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = TOP;
  for (let i = 0; i < n; i++) mesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
  group.add(mesh);
  const list = [];
  for (let i = 0; i < n; i++) list.push({ on: false, t: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vz: 0, s0: 0, s1: 0 });
  const showers = data.things.filter(t => t.kind === 'shower').map(t => t.id);
  iu.steam = { mesh, list, next: 0, seed: 0x57ea, acc: { kettle: 0, coffee: 0, shower: 0 },
    at: { kettle: S.kettle, coffee: fx.at.coffee, shower: showers.map((id, i) => (fx.at.rain[i] ? [fx.at.rain[i][0], S.showerY, fx.at.rain[i][2]] : null)) }, showers };
}
const r01 = st => { st.seed = (st.seed * 1664525 + 1013904223) >>> 0; return st.seed / 4294967296; };
function puff(st, at, big, spread) {
  const S = U().steam, q = st.list[st.next];
  st.next = (st.next + 1) % st.list.length;
  const a = r01(st) * Math.PI * 2, r = spread * Math.sqrt(r01(st)), d = S.drift * (0.5 + r01(st));
  q.on = true; q.t = 0; q.life = S.life[0] + (S.life[1] - S.life[0]) * r01(st);
  q.x = at[0] + Math.sin(a) * r; q.y = at[1]; q.z = at[2] + Math.cos(a) * r;
  q.vx = Math.sin(a) * d; q.vz = Math.cos(a) * d;
  q.s0 = S.size[0] * big; q.s1 = S.size[1] * big * (0.8 + 0.4 * r01(st));
}
function emit(st, key, on, at, dt, big, spread) {
  if (!on || !at) { st.acc[key] = 0; return; }
  const every = U().steam.every[key];
  st.acc[key] += dt;
  while (st.acc[key] >= every) { st.acc[key] -= every; puff(st, at, big, spread); }
}
function syncSteam(iu, N, dt, aim) {
  const st = iu.steam, S = U().steam, near = at => !!at && (!aim || Math.hypot(at[0] - aim.x, at[2] - aim.z) <= S.far);
  emit(st, 'kettle', N.kettle && near(st.at.kettle), st.at.kettle, dt, 1, 0.01);
  emit(st, 'coffee', N.coffee && near(st.at.coffee), st.at.coffee, dt, 1, 0.02);
  const sh = N.shower ? st.at.shower[st.showers.indexOf(N.shower)] : null;
  emit(st, 'shower', !!sh && near(sh), sh, dt, S.showerK, 0.18);
  const mesh = st.mesh;
  let live = 0, top = 0;
  for (let i = 0; i < st.list.length; i++) {
    const q = st.list[i];
    if (!q.on) continue;
    q.t += dt;
    if (q.t >= q.life) { q.on = false; mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    const k = q.t / q.life;
    q.x += q.vx * dt; q.z += q.vz * dt; q.y += S.rise * dt * (1 - 0.5 * k);
    const s = (q.s0 + (q.s1 - q.s0) * Math.sqrt(k)) * (1 - k * k * k);
    mesh.setMatrixAt(i, _m.compose(_p.set(q.x, q.y, q.z), _q.identity(), _s.set(s, s, s)));
    live++; top = i + 1;
  }
  mesh.count = top;
  mesh.visible = live > 0;
  if (top) mesh.instanceMatrix.needsUpdate = true;
}

function mirrorFog(iu, group, data, view) {
  const F = U().fog, col = new THREE.Color(F.colour), vans = data.things.filter(t => t.kind === 'vanity'), list = [];
  for (const sh of data.things.filter(t => t.kind === 'shower')) {
    let best = null, bd = Infinity;
    for (const v of vans) { const d = Math.hypot(v.x - sh.x, v.z - sh.z); if (d < bd) { bd = d; best = v; } }
    if (best && !list.some(e => e.van === best)) list.push({ shower: sh.id, van: best });
  }
  const pos = [], nrm = [], colr = [], idx = [];
  list.forEach((e, i) => {
    const F0 = frameOf(e.van), kit = kitFor(e.van, () => {}), W = F0.W, u0 = -W / 2 + MIRROR_IN, u1 = W / 2 - MIRROR_IN, v = MIRROR_V + 0.004;
    const a = kit.at(u0, v), b = kit.at(u1, v), base = pos.length / 3;
    for (const [[x, z], y] of [[a, MIRROR_Y[0]], [b, MIRROR_Y[0]], [b, MIRROR_Y[1]], [a, MIRROR_Y[1]]]) {
      pos.push(x, y, z); nrm.push(F0.f[0], 0, F0.f[1]); colr.push(col.r, col.g, col.b, 0);
    }
    const nx = -(b[1] - a[1]), nz = b[0] - a[0];
    if (nx * F0.f[0] + nz * F0.f[1] >= 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    e.from = base; e.k = 0; e.fader = faderOf(view, e.van, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  mesh.name = 'mirrorFog';
  group.add(mesh);
  iu.fog = { mesh, list, last: list.map(() => -1) };
}
function faderOf(view, van, x, z) {
  const c = new THREE.Color(MIRROR);
  for (const fb of view.fadeBatches || []) {
    const geo = fb.solid.geometry, col = geo.attributes.color, pos = geo.attributes.position, k = col.itemSize;
    for (const p of fb.parts) {
      if (!p.fader) continue;
      const o = p.start * k;
      if (Math.abs(col.array[o] - c.r) > 1e-3 || Math.abs(col.array[o + 1] - c.g) > 1e-3 || Math.abs(col.array[o + 2] - c.b) > 1e-3) continue;
      let sx = 0, sz = 0;
      for (let v = p.start; v < p.start + p.n; v++) { sx += pos.getX(v); sz += pos.getZ(v); }
      if (Math.abs(sx / p.n - x) < 0.15 && Math.abs(sz / p.n - z) < 0.15) return p.fader;
    }
  }
  return null;
}
function syncFog(iu, N, dt) {
  const F = U().fog, fg = iu.fog, ca = fg.mesh.geometry.attributes.color;
  let any = false, changed = false;
  for (let i = 0; i < fg.list.length; i++) {
    const e = fg.list[i], on = N.shower === e.shower;
    e.k = on ? Math.min(1, e.k + dt / F.up) : Math.max(0, e.k - dt / F.clear);
    const op = e.fader ? e.fader.opacity : 1, show = op < SEE ? op / SEE * F.ghost : F.ghost + (1 - F.ghost) * (op - SEE) / (1 - SEE);
    const a = F.alpha * e.k * e.k * (3 - 2 * e.k) * show;
    if (a > 0.003) any = true;
    if (Math.abs(a - fg.last[i]) < 1e-3) continue;
    fg.last[i] = a; changed = true;
    for (let v = e.from; v < e.from + 4; v++) ca.array[v * 4 + 3] = a;
  }
  if (changed) ca.needsUpdate = true;
  fg.mesh.visible = any;
}

function drum(iu, group, wa) {
  if (!wa) { iu.drum = null; return; }
  const F0 = frameOf(wa), H = wa.h, cy = (H - 0.15) / 2 + 0.06, r = Math.min(F0.W * 0.36, cy - 0.05) * 0.72;
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshLambertMaterial({ map: drumTexture(), transparent: true, opacity: 0.92, depthWrite: false }));
  m.name = 'washerDrum';
  iu.drumAt = { x: wa.x, z: wa.z, y: cy, f: F0.f, out: F0.D / 2 + 0.023, yaw: Math.atan2(F0.f[0], F0.f[1]) };
  m.position.set(wa.x + F0.f[0] * iu.drumAt.out, cy, wa.z + F0.f[1] * iu.drumAt.out);
  group.add(m);
  iu.drum = m; iu.drumA = 0;
}
function syncDrum(iu, N, dt, t) {
  const m = iu.drum;
  if (!m) return;
  const k = (iu.k.drum = ease(iu.k.drum || 0, N.washer ? 1 : 0, 2, dt));
  m.visible = k > 0.01;
  if (!m.visible) return;
  iu.drumA = (iu.drumA + U().washer.spin * 2 * Math.PI * k * dt) % (2 * Math.PI);
  const A = iu.drumAt, w = iu.fx.wash, s = w && w.visible ? 1.03 : 1;
  const ox = w && w.visible ? w.position.x - A.x : 0, oz = w && w.visible ? w.position.z - A.z : 0;
  m.position.set(A.x + A.f[0] * A.out * s + ox, A.y + 0.004 * Math.sin(t * 9) * k, A.z + A.f[1] * A.out * s + oz);
  m.rotation.set(0, A.yaw, iu.drumA);
  m.material.opacity = 0.92 * k;
}
function drumTexture() {
  return canvasTex(64, 64, g => {
    g.fillStyle = '#4a5157'; g.fillRect(0, 0, 64, 64);
    const bits = [['#e9b949', 18, 20, 13], ['#4f8fd6', 42, 22, 12], ['#e8eef2', 30, 44, 14], ['#d75b6c', 14, 42, 9], ['#7cc47d', 47, 45, 9]];
    for (const [c, x, y, r] of bits) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.7, x * 0.1, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(22, 16, 14, 6, -0.5, 0, Math.PI * 2); g.fill();
  });
}

const SCREENS = {
  standing_desk: [[-0.14, 0.14, 0.025, 0.19, null], [-0.31, 0.31, 0.26, 0.6, 0.163]],
  desk: [[-0.28, 0.28, 0.15, 0.45, 0.186]],
};
function screens(iu, group, data) {
  const pos = [], uv = [], colr = [], idx = [], list = [];
  for (const t of data.things) {
    const S = SCREENS[t.kind];
    if (!S || (t.kind === 'desk' && t.id !== 'bed2_desk')) continue;
    const F0 = frameOf(t), kit = kitFor(t, () => {}), H = t.h, e = { id: t.id, from: pos.length / 3, n: 0, k: 0 };
    for (const [u0, u1, y0, y1, v0] of S) {
      const v = v0 === null ? F0.D * 0.55 + 0.012 + 0.003 : v0, a = kit.at(u0, v), b = kit.at(u1, v), base = pos.length / 3;
      for (const [[x, z], y, s, w] of [[a, H + y0, 0, 0], [b, H + y0, 1, 0], [b, H + y1, 1, 1], [a, H + y1, 0, 1]]) { pos.push(x, y, z); uv.push(s, w * 0.5); colr.push(1, 1, 1, 0); }
      const nx = -(b[1] - a[1]), nz = b[0] - a[0];
      if (nx * F0.f[0] + nz * F0.f[1] >= 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      e.n += 4;
    }
    list.push(e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(idx);
  const tex = screenTexture();
  if (tex) { tex.wrapT = THREE.RepeatWrapping; }
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  mesh.name = 'deskScreens';
  group.add(mesh);
  iu.screens = { mesh, list, last: list.map(() => -1) };
}
function syncScreens(iu, N, dt, t) {
  const sc = iu.screens, ca = sc.mesh.geometry.attributes.color, A = U().screens.alpha;
  let any = false, changed = false;
  for (let i = 0; i < sc.list.length; i++) {
    const e = sc.list[i];
    e.k = ease(e.k, N.desks.includes(e.id) ? 1 : 0, 4, dt);
    const a = e.k > 0.005 ? A * e.k : 0;
    if (a > 0) any = true;
    if (Math.abs(a - sc.last[i]) < 1e-3) continue;
    sc.last[i] = a; changed = true;
    for (let v = e.from; v < e.from + e.n; v++) ca.array[v * 4 + 3] = a;
  }
  if (changed) ca.needsUpdate = true;
  sc.mesh.visible = any;
  const map = sc.mesh.material.map;
  if (any && map) map.offset.y = (t * U().screens.scroll) % 1;
}
function screenTexture() {
  return canvasTex(64, 128, g => {
    for (let half = 0; half < 2; half++) {
      const y0 = half * 64;
      g.fillStyle = '#e9f1f7'; g.fillRect(0, y0, 64, 64);
      g.fillStyle = '#3d7fd1'; g.fillRect(0, y0, 64, 9);
      g.fillStyle = '#9cc4ea'; g.fillRect(4, y0 + 14, 22, 16);
      for (let r = 0; r < 7; r++) { g.fillStyle = r % 3 ? '#8a96a3' : '#56616d'; g.fillRect(30, y0 + 14 + r * 6, 14 + ((r * 13 + half * 7) % 20), 2); }
      for (let r = 0; r < 3; r++) { g.fillStyle = '#b3bcc6'; g.fillRect(4, y0 + 36 + r * 8, 22, 3); }
    }
  });
}

function fan(iu, group) {
  const F = U().fan, h = F.h, r = F.r, b = new Batch(), WHITE = '#f1f1ec', GREY = '#8f969b';
  b.add(post(0, 0, 0.17, 0, 0.03, 18, 0.15), WHITE)
    .add(post(0, 0, 0.014, 0.03, h - 0.06, 8), GREY)
    .add(blob(0, h, -0.07, 0.075, 0.075, 0.09), WHITE)
    .add(new THREE.TorusGeometry(r + 0.02, 0.008, 6, 28).translate(0, h, 0.03), GREY)
    .add(new THREE.TorusGeometry(r * 0.45, 0.005, 6, 18).translate(0, h, 0.045), GREY);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    b.add(box(-0.003, 0, -0.003, 0.003, r + 0.02, 0.003).rotateZ(a).translate(0, h, 0.045), GREY);
  }
  const m = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.name = 'fan';
  const bl = new Batch();
  for (let i = 0; i < 3; i++) bl.add(blob(0, r * 0.55, 0, r * 0.28, r * 0.45, 0.008).rotateZ(i / 3 * Math.PI * 2), '#7fb6d0');
  bl.add(post(0, 0, 0.03, -0.01, 0.025, 12).rotateX(Math.PI / 2), WHITE);
  const blades = new THREE.Mesh(bl.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  blades.name = 'fanBlades'; blades.position.set(0, h, 0.01);
  m.add(blades);
  m.position.set(F.at[0], 0, F.at[1]);
  group.add(m);
  iu.fan = m; iu.blades = blades; iu.fanA = 0; iu.fanK = 0;
}
function syncFan(iu, N, dt, t) {
  const m = iu.fan, F = U().fan;
  m.visible = N.fan > 0;
  if (!m.visible) { iu.fanK = 0; return; }
  iu.fanK = ease(iu.fanK, N.fan === 2 ? 1 : 0, 1.5, dt);
  iu.fanA = (iu.fanA + F.spin * 2 * Math.PI * iu.fanK * dt) % (2 * Math.PI);
  iu.blades.rotation.z = iu.fanA;
  m.rotation.y = F.face + F.swivel * iu.fanK * Math.sin(t * 2 * Math.PI / F.swivelFor);
}

function vacBrush(iu, fx) {
  if (!fx.vac) { iu.brush = null; return; }
  const V = U().vac, b = new Batch();
  for (let i = 0; i < 3; i++) b.add(box(-0.004, 0, 0, 0.004, 0.004, V.brush).rotateY(i / 3 * Math.PI * 2), '#d9d4c8');
  const m = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.name = 'vacBrush'; m.position.set(0.12, 0.006, 0.11);
  fx.vac.add(m);
  fx.vac.rotation.order = 'YXZ';
  iu.brush = m; iu.leg = null; iu.bumpT = 0;
}
function syncVac(iu, game, N, dt, t) {
  const m = iu.brush, v = game.vac, fx = iu.fx, V = U().vac;
  if (!m || !v) return;
  m.visible = N.vacuum;
  if (N.vacuum) m.rotation.y = (t * V.spin * 2 * Math.PI) % (2 * Math.PI);
  if (N.vacuum && iu.leg !== null && v.leg !== iu.leg && v.leg >= 0 && !v.route) iu.bumpT = V.bump;
  iu.leg = N.vacuum ? v.leg : null;
  iu.bumpT = Math.max(0, iu.bumpT - dt);
  const k = iu.bumpT > 0 ? Math.sin(Math.PI * iu.bumpT / V.bump) : 0, h = fx.vac.rotation.y;
  fx.vac.position.x -= Math.sin(h) * V.back * k; fx.vac.position.z -= Math.cos(h) * V.back * k;
  fx.vac.rotation.x = -V.tip * k;
}

function tvTexture() {
  const [w, h] = U().tv.tex, half = h / 2;
  const tex = canvasTex(w, h, g => {
    let sky = g.createLinearGradient(0, 0, 0, half);
    sky.addColorStop(0, '#5ab8f0'); sky.addColorStop(1, '#bfe6ff');
    g.fillStyle = sky; g.fillRect(0, 0, w, half);
    for (const dx of [0, -w, w]) {
      g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(dx + w * 0.2, half * 0.3, half * 0.14, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5cbf6a'; g.beginPath(); g.ellipse(dx + w * 0.3, half * 1.02, w * 0.28, half * 0.45, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3f9e58'; g.beginPath(); g.ellipse(dx + w * 0.75, half * 1.05, w * 0.32, half * 0.55, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e8743b'; g.beginPath(); g.ellipse(dx + w * 0.58, half * 0.62, half * 0.13, half * 0.09, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; for (const [x, y] of [[0.45, 0.22], [0.9, 0.3]]) { g.beginPath(); g.ellipse(dx + w * x, half * y, half * 0.16, half * 0.06, 0, 0, Math.PI * 2); g.fill(); }
    }
    sky = g.createLinearGradient(0, half, 0, h);
    sky.addColorStop(0, '#6b3fa0'); sky.addColorStop(1, '#2d2160');
    g.fillStyle = sky; g.fillRect(0, half, w, half);
    const shapes = [['#ff6f91', 0.1, 0.4, 0.2], ['#ffd34d', 0.3, 0.7, 0.16], ['#4fd1c5', 0.52, 0.35, 0.22], ['#9bf08a', 0.72, 0.65, 0.17], ['#ff9f43', 0.9, 0.45, 0.2]];
    for (const dx of [0, -w, w]) for (const [c, x, y, r] of shapes) {
      g.fillStyle = c; g.beginPath();
      if (x > 0.5) g.arc(dx + w * x, half + half * y, half * r, 0, Math.PI * 2);
      else { const s = half * r; g.rect(dx + w * x - s, half + half * y - s, s * 2, s * 2); }
      g.fill();
    }
  });
  if (tex) { tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(0.5, 0.5); }
  return tex;
}
function syncTv(iu, game, N, t) {
  const sc = iu.fx.screen, mat = sc && sc.material, tex = iu.tvTex, on = !!game.inUse && !!tex;
  if (!mat) return;
  if (on !== iu.on) {
    iu.on = on;
    mat.map = on ? tex : null; mat.needsUpdate = true;
  }
  if (!on || !sc.visible) return;
  const T = U().tv;
  tex.offset.x = (t * T.pan) % 1;
  tex.offset.y = Math.floor(t / T.cut) % 2 ? 0.5 : 0;
  const f = T.flicker[0] + (T.flicker[1] - T.flicker[0]) * (0.5 + 0.5 * Math.sin(t * 23) * Math.sin(t * 7));
  mat.color.setRGB(f, f, f);
}

function canvasTex(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

export function syncInUse(iu, game, dt, t, aim = null) {
  const N = game.inUse ? inUseNow(game, iu.now) : OFF;
  syncTv(iu, game, N, t);
  if (game.inUse && iu.fx.steam) iu.fx.steam.visible = false;
  syncSteam(iu, N, dt, aim);
  syncFog(iu, N, dt);
  syncDrum(iu, N, dt, t);
  syncScreens(iu, N, dt, t);
  syncFan(iu, N, dt, t);
  syncVac(iu, game, N, dt, t);
}
const OFF = { tv: false, kettle: false, coffee: false, shower: null, washer: false, vacuum: false, desks: [], fan: 0 };
