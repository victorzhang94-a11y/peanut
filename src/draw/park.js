import * as THREE from 'three';
import { box, post, blob, flat, disc, strip, hipRoof } from './batch.js?v=49f6089';
import { PATH_W, LOOP_W, distToPath } from '../scenery.js?v=49f6089';
import { sniffSpots } from '../parkwalk.js?v=49f6089';
import { drawPlayground, drawCourt, bench } from './playground.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';
import { GRAIN } from './grain.js?v=49f6089';

export const LAWN = ['#8db45b', '#94bb60'];
const STRIPE = 2.4, DARK = '#78a24b', DRY = '#a9ad69', GREEN = '#7aa64c';
const CELL = 0.8, PATCH_K = 0.8, EDGE_IN = 0.3, EDGE_OUT = 1.2;
const SAND_BED = '#d6ccb0', LUSH = '#4f9a3a';
export const MULCH = '#7a4a33', LIMESTONE = '#e4d9bf', EDGE = '#d6b648';
const CONCRETE = '#d4d1c9', SCORE = '#b8b5ad', TIMBER = '#8a6b4a', SHRUBS = ['#4c7a3a', '#5b8b40', '#41703a'];
const ROOF = '#6f7f74', SHELTER_POST = '#3d4540', TABLE = '#9a7552';
const TREE = {
  gum: { trunk: '#e5dbc7', leaf: ['#8ea27a', '#9db08a'] }, shade: { trunk: '#6d5a46', leaf: ['#4f6b3e', '#5d7a49'] },
  orange: { trunk: '#d9cdb6', leaf: ['#c58a4a', '#b99a5c'] }, young: { trunk: '#ddd2bd', leaf: ['#97aa7f', '#97aa7f'] },
};
export const SNIFF = { patch: '#6f7f3e', tuft: ['#5a8a34', '#4c7a2c'] };
const LIFT = 0.002;
const PATCH_R = 0.24, TUFT = { n: 5, r: 0.028, h: [0.12, 0.2] };
const EAVE = 2.3, RIDGE = 0.7;
export const LAMP = { h: 3.4, y0: 3.4, y1: 3.72, w: 0.26 };
const LAMP_POST = '#33453a';

const vary = (t, k) => { const v = Math.sin(t.x * 12.9898 + t.z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

function limb(a, b, r0, r1) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  return new THREE.CylinderGeometry(r1, r0, len, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

export function tree(b, t, fader) {
  const c = TREE[t.kind], f = fader([[t.x - t.canopy, t.z - t.canopy, t.x + t.canopy, t.z + t.canopy]], { indoors: false });
  const r = t.canopy, y = t.h + r * 0.45;
  if (t.kind === 'young') {
    b.stuff.add(post(t.x, t.z, t.trunk, 0, t.h + r * 0.3, 7, t.trunk * 0.6), c.trunk);
    b.fading.add(blob(t.x, y, t.z, r, r * 0.75, r), c.leaf[0], f, 1, 1);
    return;
  }
  if (t.kind === 'shade') {
    b.stuff.add(post(t.x, t.z, t.trunk, 0, t.h + r * 0.3, 7, t.trunk * 0.6), c.trunk);
    for (let k = 0; k < 3; k++) {
      const a = vary(t, k) * 6.283 + k * 2.1, d = r * 0.35;
      b.fading.add(blob(t.x + Math.cos(a) * d, y + (k - 1) * r * 0.12, t.z + Math.sin(a) * d, r * 0.72, r * 0.6, r * 0.72), c.leaf[k % 2], f, 1, 1);
    }
    return;
  }
  const fork = t.h * (0.5 + 0.15 * vary(t, 1)), n = 2 + (vary(t, 2) < 0.5 ? 1 : 0), top = [t.x, fork, t.z];
  b.stuff.add(post(t.x, t.z, t.trunk, 0, fork + 0.05, 7, t.trunk * 0.75), c.trunk);
  const ends = [];
  for (let k = 0; k < n; k++) {
    const a = vary(t, 3) * 6.283 + k * 6.283 / n + (vary(t, 4 + k) - 0.5) * 0.8, out = r * (0.45 + 0.2 * vary(t, 7 + k));
    const end = [t.x + Math.cos(a) * out, t.h + r * (0.1 + 0.45 * vary(t, 10 + k)), t.z + Math.sin(a) * out];
    b.stuff.add(limb(top, end, t.trunk * 0.7, t.trunk * 0.35), c.trunk);
    ends.push(end);
  }
  ends.push([t.x + (vary(t, 13) - 0.5) * r * 0.3, t.h + r * 0.7, t.z + (vary(t, 14) - 0.5) * r * 0.3]);
  if (vary(t, 15) < 0.6) ends.push([t.x - (ends[0][0] - t.x) * 0.7, t.h + r * 0.2, t.z - (ends[0][2] - t.z) * 0.7]);
  ends.forEach(([x, cy, z], k) => {
    const s = r * (0.5 + 0.15 * vary(t, 20 + k));
    b.fading.add(blob(x, cy + s * 0.2, z, s, s * (0.42 + 0.1 * vary(t, 30 + k)), s * (0.9 + 0.2 * vary(t, 40 + k))), c.leaf[k % 2], f, 1, 1);
  });
}

function lawn(b, [px0, pz0, px1, pz1], lay, y) {
  const tint = c => new THREE.Color(c), c = new THREE.Color();
  const patches = [...lay.darks.map(d => ({ ...d, c: tint(DARK) })), ...lay.patches.map(p => ({ ...p, c: tint(p.kind === 'dry' ? DRY : GREEN) }))];
  for (let z = pz0, k = 0; z < pz1 - 1e-6; z += STRIPE, k++) {
    const z1 = Math.min(pz1, z + STRIPE), base = tint(LAWN[k % 2]);
    const g = new THREE.PlaneGeometry(px1 - px0, z1 - z, Math.ceil((px1 - px0) / CELL), Math.ceil((z1 - z) / CELL)).rotateX(-Math.PI / 2)
      .translate((px0 + px1) / 2, y, (z + z1) / 2);
    const P = g.attributes.position, rgb = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      c.copy(base);
      for (const p of patches) c.lerp(p.c, PATCH_K * (1 - THREE.MathUtils.smoothstep(Math.hypot(P.getX(i) - p.x, P.getZ(i) - p.z), p.r * EDGE_IN, p.r * EDGE_OUT)));
      c.toArray(rgb, i * 3);
    }
    g.setAttribute('aRgb', new THREE.BufferAttribute(rgb, 3));
    b.ground.add(g, LAWN[k % 2]).grain(GRAIN.LAWN);
  }
}

const BARK = ['#8f5b40', '#5f3826', '#a06a4b', '#6b412d'], BIT = 0.55;
function mulchBands(b, lay, Y) {
  const M = lay.mulch, P = lay.park, W = 0.1, ways = [lay.path, ...lay.loops], inM = (x, z) => M.some(m => x > m[0] && x < m[2] && z > m[1] && z < m[3]);
  M.forEach((m, k) => {
    b.ground.add(flat(m, Y.bed), MULCH).grain(GRAIN.BARK);
    const nx = Math.floor((m[2] - m[0]) / BIT), nz = Math.floor((m[3] - m[1]) / BIT);
    for (let i = 0; i < nx * nz; i++) {
      const q = { x: i + 0.5, z: k * 31 + 0.7 }, l = 0.05 + 0.09 * vary(q, 4), a = vary(q, 3) * Math.PI, room = BIT / 2 - l / 2 - 0.05;
      const x = m[0] + (i % nx + 0.5) * BIT + (vary(q, 1) * 2 - 1) * room, z = m[1] + (Math.floor(i / nx) + 0.5) * BIT + (vary(q, 2) * 2 - 1) * room, dx = Math.cos(a) * l / 2, dz = Math.sin(a) * l / 2;
      b.ground.add(strip(x - dx, z - dz, x + dx, z + dz, 0.03 + 0.03 * vary(q, 5), Y.lush), BARK[Math.floor(vary(q, 6) * BARK.length)]);
    }
    const sides = [[m[0], m[1], m[2], m[1], 0, -1], [m[0], m[3], m[2], m[3], 0, 1], [m[0], m[1], m[0], m[3], -1, 0], [m[2], m[1], m[2], m[3], 1, 0]];
    for (const [ax, az, bx, bz, ox, oz] of sides) {
      const len = Math.hypot(bx - ax, bz - az), c = Math.ceil(len / 0.5);
      let from = null;
      for (let i = 0; i <= c; i++) {
        const u = (i + 0.5) / c, x = ax + (bx - ax) * u + ox * 0.2, z = az + (bz - az) * u + oz * 0.2, edge = i < c && x > P[0] && x < P[2] && z > P[1] && z < P[3] && !inM(x, z) && ways.every(l => distToPath(l, x, z) > PATH_W / 2 + 0.3);
        if (edge && from === null) from = i / c;
        if (!edge && from !== null) { const t = i / c; b.stuff.add(box(Math.min(ax + (bx - ax) * from, ax + (bx - ax) * t) - (ox ? W / 2 : 0), -0.03, Math.min(az + (bz - az) * from, az + (bz - az) * t) - (oz ? W / 2 : 0),
          Math.max(ax + (bx - ax) * from, ax + (bx - ax) * t) + (ox ? W / 2 : 0), 0.05, Math.max(az + (bz - az) * from, az + (bz - az) * t) + (oz ? W / 2 : 0)), TIMBER); from = null; }
      }
    }
  });
}

export function drawPark(b, data, lay, fader, Y) {
  const park = data.street.park;
  lawn(b, park, lay, Y.lawn);
  if (lay.mulch) mulchBands(b, lay, Y);
  for (const d of lay.beds) {
    if (d.band) continue;
    b.ground.add(disc(d.x, d.z, d.r, Y.bed + (d.kind === 'mulch' ? 0 : LIFT), 16), d.kind === 'mulch' ? MULCH : SAND_BED);
    if (d.kind === 'mulch') b.ground.add(new THREE.RingGeometry(d.r - 0.07, d.r + 0.03, 24).rotateX(-Math.PI / 2).translate(d.x, Y.lush, d.z), TIMBER);
  }
  b.shrubRuns = lay.shrubs.map((h, k) => {
    const from = b.stuff.count;
    b.stuff.add(blob(h.x, h.h * 0.5, h.z, h.r, h.h * 0.55, h.r * 0.9), SHRUBS[k % SHRUBS.length], null, 1, -TUNE.gusts.shrub);
    return { x: h.x, z: h.z, h: h.h, from, to: b.stuff.count };
  });
  for (const l of lay.lush) {
    b.ground.add(disc(l.x, l.z, l.r, Y.lush, 24), LUSH).grain(GRAIN.LAWN);
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + l.x, rr = l.r * (0.25 + 0.1 * k);
      b.stuff.add(new THREE.ConeGeometry(0.05, 0.22, 4).translate(l.x + Math.cos(a) * rr, 0.11, l.z + Math.sin(a) * rr), '#3f8a30');
    }
  }
  for (const P of lay.open ? [lay.path, ...lay.loops] : [lay.path]) {
    for (let i = 1; i < P.length; i++) {
      b.ground.add(strip(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], PATH_W + 0.24, Y.edge), EDGE);
      b.ground.add(strip(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], PATH_W, Y.path), LIMESTONE);
    }
    for (const [x, z] of P.slice(1, -1)) b.ground.add(disc(x, z, PATH_W / 2 + 0.12, Y.edge, 12), EDGE).add(disc(x, z, PATH_W / 2, Y.path, 12), LIMESTONE);
  }
  for (const loop of lay.open ? [] : lay.loops) {
    let run = 0;
    for (let i = 1; i < loop.length; i++) {
      const [ax, az] = loop[i - 1], [bx, bz] = loop[i], len = Math.hypot(bx - ax, bz - az);
      b.ground.add(strip(ax, az, bx, bz, LOOP_W, Y.path + LIFT), CONCRETE);
      if (i < loop.length - 1) b.ground.add(disc(bx, bz, LOOP_W / 2, Y.path + LIFT, 10), CONCRETE);
      if (Math.floor((run + len) / 1.5) > Math.floor(run / 1.5)) {
        const u = (Math.floor((run + len) / 1.5) * 1.5 - run) / len, x = ax + (bx - ax) * u, z = az + (bz - az) * u, nx = -(bz - az) / len, nz = (bx - ax) / len;
        b.ground.add(strip(x - nx * LOOP_W / 2, z - nz * LOOP_W / 2, x + nx * LOOP_W / 2, z + nz * LOOP_W / 2, 0.03, Y.sand), SCORE);
      }
      run += len;
    }
  }
  shelter(b, lay.shelter, fader, Y);
  for (const s of lay.seats) bench(b, s.rect, s.face);
  for (const t of lay.trees.filter(t => t.kind !== 'young')) tree(b, t, fader);
  for (const [x, z] of lay.bollards) b.stuff.add(post(x, z, 0.08, 0, 0.6, 8), '#8a6b4a');
  for (const [x, z] of lay.lights) {
    const w = LAMP.w / 2 + 0.03;
    b.stuff.add(post(x, z, 0.07, 0, LAMP.h, 8, 0.05), LAMP_POST).add(box(x - w, LAMP.y0 - 0.06, z - w, x + w, LAMP.y0, z + w), LAMP_POST)
      .add(box(x - w - 0.04, LAMP.y1, z - w - 0.04, x + w + 0.04, LAMP.y1 + 0.07, z + w + 0.04), LAMP_POST);
  }
  drawPlayground(b, lay, fader, Y);
  drawCourt(b, lay, fader, Y);
  sniffMarks(b, sniffSpots(lay).filter(s => s.where === 'park'), Y.sniff);
}

export function sniffMarks(b, spots, y) {
  for (const s of spots) {
    b.ground.add(disc(s.x, s.z, PATCH_R, y, 12), SNIFF.patch);
    const a0 = vary(s, 50) * 6.283;
    for (let k = 0; k < TUFT.n; k++) {
      const a = a0 + (k - (TUFT.n - 1) / 2) * 0.45, d = 0.14 + 0.1 * vary(s, 51 + k), h = TUFT.h[0] + (TUFT.h[1] - TUFT.h[0]) * vary(s, 60 + k);
      b.stuff.add(new THREE.ConeGeometry(TUFT.r, h, 4).translate(s.x + Math.cos(a) * d, h / 2, s.z + Math.sin(a) * d), SNIFF.tuft[k % 2]);
    }
  }
}

function shelter(b, s, fader, Y) {
  const f = fader([s.roof], { indoors: false });
  b.ground.add(flat(s.roof, Y.path), CONCRETE);
  for (const [x, z] of s.posts) b.stuff.add(post(x, z, 0.06, 0, EAVE, 6), SHELTER_POST);
  const [rx0, rz0, rx1, rz1] = s.roof;
  b.fading.add(box(rx0, EAVE - 0.12, rz0, rx1, EAVE, rz1), SHELTER_POST, f).add(hipRoof(rx0, rz0, rx1, rz1, EAVE, RIDGE), ROOF, f);
  const [tx0, tz0, tx1, tz1] = s.table;
  b.stuff.add(box(tx0, 0.72, tz0, tx1, 0.77, tz1), TABLE);
  for (const x of [tx0 + 0.2, tx1 - 0.26]) b.stuff.add(box(x, 0, tz0 + 0.1, x + 0.06, 0.72, tz1 - 0.1), SHELTER_POST);
  for (const [ax, az, bx, bz] of s.seats) {
    b.stuff.add(box(ax, 0.42, az, bx, 0.46, bz), TABLE);
    for (const x of [ax + 0.2, bx - 0.26]) b.stuff.add(box(x, 0, az + 0.05, x + 0.06, 0.42, bz - 0.05), SHELTER_POST);
  }
}

export function shrubsOf(mesh, runs) {
  return runs && runs.length ? { mesh, runs, on: null, base: null, swell: 0, t: null } : null;
}
export function twitchShrubs(view, game, t) {
  const T = view.shrubs, U = game.uproar, s = U && U.shrub;
  if (!T) return;
  const dt = T.t === null ? 0 : Math.min(0.1, Math.max(0, t - T.t));
  T.t = t;
  const run = s ? T.runs.find(r => Math.abs(r.x - s.x) < 1e-6 && Math.abs(r.z - s.z) < 1e-6) || null : null;
  if (!run && !T.on) return;
  const pos = T.mesh.geometry.attributes.position, a = pos.array;
  let at = run;
  if (T.on && T.on !== run) {
    if (T.swell > 0) at = T.on;
    else { back(T, pos); at = run; }
  }
  if (at) {
    if (!T.on) { T.on = at; T.base = a.slice(at.from * 3, at.to * 3); }
    const SW = TUNE.asPeanut.uproar.swell, mine = at === run, want = mine && U.hiding ? 1 : 0;
    T.swell = want > T.swell ? Math.min(1, T.swell + dt / SW.for) : Math.max(0, T.swell - dt / SW.for);
    if (!mine && T.swell === 0) back(T, pos);
    else {
      const W = TUNE.asPeanut.uproar.twitch, b = T.base, w = 2 * Math.PI * W.hz * t, amp = mine ? W.amp : 0;
      const e = T.swell * T.swell * (3 - 2 * T.swell), sx = 1 + (SW.r - 1) * e, sy = 1 + (Math.max(1, at.h > 0 ? SW.top / at.h : 1) - 1) * e;
      for (let j = 0, k = at.from * 3; j < b.length; j += 3, k += 3) {
        const up = at.h > 0 ? Math.min(1, Math.max(0, b[j + 1] / at.h)) : 0, ph = (b[j] + b[j + 2]) * W.spread;
        const x = e ? at.x + (b[j] - at.x) * sx : b[j], z = e ? at.z + (b[j + 2] - at.z) * sx : b[j + 2];
        a[k] = x + amp * up * Math.sin(w + ph); a[k + 1] = e ? b[j + 1] * sy : b[j + 1]; a[k + 2] = z + amp * up * Math.cos(w * W.wobble + ph);
      }
      pos.addUpdateRange(at.from * 3, (at.to - at.from) * 3);
    }
  }
  pos.needsUpdate = true;
}
function back(T, pos) {
  pos.array.set(T.base, T.on.from * 3);
  pos.addUpdateRange(T.on.from * 3, (T.on.to - T.on.from) * 3);
  T.on = null; T.base = null; T.swell = 0;
}
