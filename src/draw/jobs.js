import * as THREE from 'three';
import { box, post } from './batch.js?v=0da81a3';
import { sceneryLayout } from '../scenery.js?v=0da81a3';
import { clockHours } from '../day.js?v=0da81a3';
import { drawnBy } from './parts.js?v=0da81a3';
import { WATER_Y } from './outdoor.js?v=0da81a3';
import { PAL } from './palette.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';
import { WIND, leanNow } from './wind.js?v=0da81a3';
import { frameOf, BOWL_BLUE, islandSpout, TAP_STREAM_R } from './furniture.js?v=0da81a3';
import { handAt } from './person.js?v=0da81a3';
import { bowlPlace, messGone } from '../jobs.js?v=0da81a3';
import { STEPS as JOB_STEPS } from '../jobwords.js?v=0da81a3';
import { houseLook } from '../houseday.js?v=0da81a3';
import { houseLooks, houseSig } from './houseday.js?v=0da81a3';

const CAP = { looks: 24000, soft: 1400, moving: 1400 };
const STEPS = 20, BLOOM_STEPS = 16, GROW = 0.6;
const FLOWERS = 7, PETALS = ['#e86f9a', '#f2c230', '#9b6fc4', '#f4f1ea', '#ef7d22', '#d94c5a'];
const LEAF_UP = '#5d9a45', LEAF_DRY = '#9a7440', STEM = '#4f8a3c', STEM_DRY = '#8a6a3a', CENTRE = '#f5d04a';
const BUD_DRY = '#6e4f33', SOIL_DRY = '#c2a77c';
const WEED = ['#86c23e', '#74b236'], WEED_DEAD = '#9c9a52', DANDELION = '#f5c724', HOLE = '#4a3b2f', CRUMB = '#6e5a45';
const FALL = ['#c8873a', '#b8642e', '#d9a441', '#8f6a3a', '#a7853f', '#c0703a'];
const WASH = [['#6f9fd8', 0.42, 0.5], ['#e9a23b', 0.36, 0.56], ['#f1efe8', 0.09, 0.22], ['#3d4e6a', 0.3, 0.32], ['#f1efe8', 0.09, 0.22],
  ['#e3b7bd', 0.32, 0.4]];
const SOCK = 2, WICKER = '#c9a46a', PEG = '#e8564a';
const SOCK_PINK = '#e85d75';
const FLUFF = ['#f4f1ea', '#e9e4d8'], TISSUE = '#fbfbf8', TISSUE_BOX = '#7fb6d6', SHOE = '#3a3d44', SOLE = '#ecebe6';
const PAD_TOP = 0.025, BOWL_TOP = 0.075;
const MUD = '#6b4a2f', MUD_WET = '#4f3420', TAP_POST = '#3d5a45', TAP_STEEL = '#a7afb6', PAD = '#cfcac0';
const GLINT = '#fff1c4', SHINE = '#ffffff', SPRAY = '#d6eefc';
const HANDLE = '#8a6b4a', BRISTLE = '#c9a35a', MOP = '#e6e2d6', NET = '#9fb8c2', NOZZLE = '#5b6b5e', JUG = '#4f8fd0';
const UP = new THREE.Vector3(0, 1, 0);
const OVER_RUG = 0.016, SHINE_Y = 0.018;


function shape(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return { pos: g.attributes.position.array, nrm: g.attributes.normal.array, n: g.attributes.position.count };
}
const S = {
  box: shape(new THREE.BoxGeometry(1, 1, 1)),
  blob: shape(new THREE.IcosahedronGeometry(1, 0)),
  puff: shape(new THREE.SphereGeometry(1, 10, 5)),
  bit: shape(new THREE.OctahedronGeometry(1, 0)),
  cyl: shape(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true)),
  bowl: shape(new THREE.CylinderGeometry(1, 0.78, 1, 16)),
  disc: shape(new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2)),
  leaf: shape(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
    [0, 0, -0.5, -0.5, 0, 0, 0.5, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0, 0, 0.5], 3))),
  blade: shape(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(
    [-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0], 3))),
};

const ATTRS = ['position', 'normal', 'color'];
class Buf {
  constructor(cap, alpha) {
    this.k = alpha ? 4 : 3;
    this.pos = new Float32Array(cap * 3); this.nrm = new Float32Array(cap * 3); this.col = new Float32Array(cap * this.k);
    this.cap = cap; this.n = 0; this.was = -1;
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, this.k).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
  }
  put(s, c, a = 1) {
    if (this.n + s.n > this.cap) return;
    const e = M.elements, ne = N.elements, P = this.pos, R = this.nrm, C = this.col, k = this.k;
    for (let i = 0; i < s.n; i++) {
      const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], o = (this.n + i) * 3;
      P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const u = s.nrm[i * 3], v = s.nrm[i * 3 + 1], w = s.nrm[i * 3 + 2];
      let nx = ne[0] * u + ne[3] * v + ne[6] * w, ny = ne[1] * u + ne[4] * v + ne[7] * w, nz = ne[2] * u + ne[5] * v + ne[8] * w;
      const l = Math.hypot(nx, ny, nz) || 1;
      R[o] = nx / l; R[o + 1] = ny / l; R[o + 2] = nz / l;
      const q = (this.n + i) * k;
      C[q] = c.r; C[q + 1] = c.g; C[q + 2] = c.b;
      if (k === 4) C[q + 3] = a;
    }
    this.n += s.n;
  }
  vert(x, y, z, c, a) {
    const o = this.n * 3, P = this.pos, R = this.nrm, C = this.col, q = this.n * this.k;
    P[o] = x; P[o + 1] = y; P[o + 2] = z; R[o] = 0; R[o + 1] = 1; R[o + 2] = 0;
    C[q] = c.r; C[q + 1] = c.g; C[q + 2] = c.b;
    if (this.k === 4) C[q + 3] = a;
    this.n++;
  }
  quad(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, c, a0 = 1, a1 = a0, a2 = a0, a3 = a0) {
    if (this.n + 6 > this.cap) return;
    this.vert(x0, y0, z0, c, a0); this.vert(x1, y1, z1, c, a1); this.vert(x2, y2, z2, c, a2);
    this.vert(x0, y0, z0, c, a0); this.vert(x2, y2, z2, c, a2); this.vert(x3, y3, z3, c, a3);
  }
  done() {
    const g = this.geo;
    g.setDrawRange(0, this.n);
    if (this.n === 0 && this.was === 0) return;
    this.was = this.n;
    for (const name of ATTRS) {
      const a = g.attributes[name];
      a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true;
    }
  }
}

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(),
  SC = new THREE.Vector3(), D = new THREE.Vector3(), Q2 = new THREE.Quaternion();
const colours = new Map();
const col = hex => { let c = colours.get(hex); if (!c) colours.set(hex, c = new THREE.Color(hex)); return c; };
const _mix = new THREE.Color(), _leaf = new THREE.Color(), _stem = new THREE.Color(), _petal = new THREE.Color();
const mix = (a, b, k, out = _mix) => out.copy(col(a)).lerp(col(b), Math.max(0, Math.min(1, k)));

function at(x, y, z, rx, ry, rz, sx, sy, sz) {
  M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), SC.set(sx, sy, sz));
  N.getNormalMatrix(M);
}
function rod(buf, ax, ay, az, bx, by, bz, r, c) {
  D.set(bx - ax, by - ay, bz - az);
  const len = D.length();
  if (len < 1e-6) return;
  Q.setFromUnitVectors(UP, D.divideScalar(len));
  M.compose(V.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Q, SC.set(r, len, r));
  N.getNormalMatrix(M);
  buf.put(S.cyl, c);
}
const vary = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const q = (v, n) => Math.round(Math.max(0, Math.min(1, v)) * n) / n;
const KIT = { at, S, col };


export function drawJobs(b, data, view) {
  const tap = sceneryLayout(data).tap;
  let bowl = null;
  if (tap) bowl = parkTap(b, tap);
  const mk = (buf, mat, name) => {
    const m = new THREE.Mesh(buf.geo, mat);
    m.name = name; m.frustumCulled = false; m.receiveShadow = true;
    view.group.add(m);
    return m;
  };
  const looks = new Buf(CAP.looks, false), soft = new Buf(CAP.soft, true), moving = new Buf(CAP.moving, false);
  const jv = {
    view, bowl, buf: { looks, soft, moving },
    looks: mk(looks, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'jobs'),
    soft: mk(soft, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'jobsSoft'),
    moving: mk(moving, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'jobsMoving'),
    glint: { id: null }, ranges: new Map(), sig: NaN, latest: new Map(), lastDone: new Map(), since: new WeakMap(),
    washing: [], beds: beds(data), line: clothesline(data), pool: data.things.find(t => t.kind === 'pool') || null, rooms: data.rooms,
    sinks: sinksOf(data), bowlSize: bowlSize(data), carried: { visible: false, x: 0, top: 0, z: 0 }, stream: { on: false, x0: 0, y0: 0, z0: 0 },
    basketAt: data.washBasket || null, washerFront: washerFront(data), kit: data.cleanKit || null, kitWall: kitWall(data),
    mr: { line: [0, 0], basket: [0, 0], mop: [0, 0], pan: [0, 0] },
    wash: { on: false, where: null, b0: 0, b1: 0, l0: 0, l1: 0, gone: false },
    house: null, houseOut: {},
  };
  jv.soft.renderOrder = 3;
  jv.soft.visible = jv.moving.visible = false;
  view.jobs = jv;
  return jv;
}

function parkTap(b, t) {
  const ax = t.x - t.stand[0], az = t.z - t.stand[1], l = Math.hypot(ax, az) || 1, ux = ax / l, uz = az / l;
  const px = -uz, pz = ux, bx = t.x + px * 0.28, bz = t.z + pz * 0.28;
  b.stuff.add(box(t.x - 0.32, -0.01, t.z - 0.32, t.x + 0.32, PAD_TOP, t.z + 0.32), PAD)
    .add(post(t.x, t.z, 0.045, 0.025, 0.86, 8, 0.04), TAP_POST)
    .add(box(t.x - 0.06, 0.8, t.z - 0.06, t.x + 0.06, 0.9, t.z + 0.06), TAP_POST)
    .add(post(t.x + px * 0.1, t.z + pz * 0.1, 0.018, 0.74, 0.86, 6), TAP_STEEL)
    .add(box(t.x - 0.015, 0.9, t.z - 0.07, t.x + 0.015, 0.92, t.z + 0.07), TAP_STEEL)
    .add(post(bx, bz, 0.09, PAD_TOP, BOWL_TOP, 12, 0.11), TAP_STEEL);
  return { x: bx, z: bz, y: BOWL_TOP + 0.005, r: 0.095, spout: [t.x + px * 0.1, 0.74, t.z + pz * 0.1] };
}

function beds(data) {
  const out = {};
  for (let i = 1; i <= 3; i++) {
    const p = data.things.find(t => t.id === 'garden_plant_' + i);
    if (p) out['bed' + i] = { x: p.x, z: p.z, r: Math.min(p.w, p.d) / 2 };
  }
  return out;
}
function clothesline(data) {
  const t = data.things.find(q => q.id === 'wall_clothesline');
  if (!t) return null;
  const y = 1.5 + t.h - 0.009, z = t.z - t.d / 2 + 0.05 + (t.d - 0.12) * 4 / 5;
  return { x0: t.x - t.w / 2 + 0.08, x1: t.x + t.w / 2 - 0.08, y, z, basket: [t.x - 0.6, t.z + t.d / 2 + 0.75] };
}

const SPOUT = [0.25, 0.27], SINK_SIT = 0.012;
function sinksOf(data) {
  const out = {}, t = data.things.find(q => q.id === 'trough'), isl = data.things.find(q => q.id === 'island');
  if (t) {
    const F = frameOf(t), v = SPOUT[0] - F.D / 2;
    out.sink = { spout: [F.x + F.f[0] * v, t.h + SPOUT[1], F.z + F.f[1] * v], top: t.h };
  }
  if (isl && data.kitchenSink) {
    out.kitchenSink = { spout: islandSpout(isl), top: data.kitchenSink.h };
  }
  return out;
}
function washerFront(data) {
  const t = data.things.find(q => q.id === 'washer');
  return t ? t.z - t.d / 2 : null;
}
function kitWall(data) {
  const r = data.rooms && data.rooms.laundry;
  return r ? r[1] + 0.04 : null;
}
function bowlSize(data) {
  const b = data.things.find(t => t.id === 'water_bowl');
  return b ? { r: b.w / 2, h: b.h } : { r: 0.13, h: 0.07 };
}


export const marks = j => !!j.spot && (!j.poo || (j.poo.on && j.poo.job === j));

export function syncJobs(jv, game, dt, t) {
  const J = game.jobs, hour = game.day ? clockHours(game.day) : 0;
  washState(jv, game, J);
  jv.house = houseLook(game, jv.houseOut);
  const sig = (signature(jv, J, hour, t) * 31 + houseSig(jv.house)) % 1e9;
  if (sig !== jv.sig) { jv.sig = sig; looks(jv, game, J, hour, t); }
  bowl(jv, game);
  glint(jv, game, J);
  soft(jv, game, J, t);
  moving(jv, game, J, t);
}

function signature(jv, J, hour, t) {
  if (!J) return -1;
  const now = Number.isNaN(jv.sig) ? -Infinity : t, L = J.list;
  let h = L.length;
  for (let i = 0; i < L.length; i++) {
    const j = L[i];
    if (!j.spot) continue;
    if (j.made && !jv.since.has(j)) jv.since.set(j, now);
    if (j.kind === 'mud' && messGone(j) && !jv.since.has(j)) jv.since.set(j, now);
    const bloom = j.kind === 'water' && j.state === 'done' && j.doneAt !== null ? q((hour - j.doneAt) / TUNE.cozy.jobs.bloom, BLOOM_STEPS) : 0;
    const grow = j.made === false ? -1 : j.made && jv.since.has(j) ? q((t - jv.since.get(j)) / GROW, 6) : 1;
    const v = (j.state === 'done' ? 3 : j.state === 'doing' ? 2 : 1) * 1000 + q(j.progress, STEPS) * 100 + bloom * 10 + grow + (j.peanut === 'help' ? 0.5 : 0);
    h = (h * 31 + v * 7 + i) % 1e9;
    if (j.steps) h = (h * 31 + j.step * 13) % 1e9;
  }
  const W = jv.wash;
  if (W.on) h = (h * 31 + (W.gone ? 7 : 3) + (W.where === 'washer' ? 1 : W.where === 'line' ? 2 : 0) * 17 + (W.b0 * 8 + W.b1) * 101) % 1e9;
  return h;
}


const steppedMess = j => !!j.steps && (j.kind === 'mud' || j.kind === 'chewed');
const placeOf = j => (j.home && j.kind !== 'bowl' ? j.home : j.spot);
function looks(jv, game, J, hour, t) {
  const B = jv.buf.looks, R = jv.ranges, L = jv.latest, done = jv.lastDone, W = jv.wash;
  B.n = 0; R.clear(); L.clear(); done.clear();
  if (J) for (const j of J.list) if (j.spot) { const k = steppedMess(j) ? j : placeOf(j); L.set(k, j); if (j.state === 'done') done.set(k, j); }
  const mark = (id, from) => R.set(id, [from, B.n]);
  for (const id in jv.beds) {
    const from = B.n;
    let droop = 0, bloom = 1;
    if (J) {
      let job = null, last = null;
      for (const [s, j] of L) if (s.id === id) job = j;
      for (const [s, j] of done) if (s.id === id) last = j;
      bloom = last && last.doneAt !== null ? q((hour - last.doneAt) / TUNE.cozy.jobs.bloom, BLOOM_STEPS) : 0;
      if (job && job.state !== 'done') droop = 1 - 0.4 * job.progress;
      const spot = job && job.spot;
      bed(B, jv.beds[id], spot ? spot.at : null, droop, bloom);
    } else bed(B, jv.beds[id], null, 0, 1);
    mark(id, from);
  }
  if (J) {
    for (const [, j] of L) {
      if (j.kind === 'water') continue;
      const from = B.n, s = placeOf(j);
      switch (j.kind) {
        case 'weeds': weeds(B, s, j); break;
        case 'leaves': if (j.state !== 'done') leaves(B, s, j, jv.rooms); break;
        case 'washing':
          if (W.on) break;
          basket(B, jv, j);
          if (j.peanut === 'help' && (j.state === 'done' || j.progress * WASH.length >= SOCK + 1 - 1e-6)) sock(B, jv.rooms);
          break;
        case 'skim': if (j.state !== 'done') poolLeaves(B, jv.pool, j); break;
        case 'chewed': if (!messGone(j) && j.made !== false) chewed(B, s, j, jv.since.has(j) ? q((t - jv.since.get(j)) / GROW, 6) : 1); break;
        case 'mud': if (!messGone(j) && !j.flood) prints(B, s, j, J, jv.rooms); break;
        case 'parkTap': if (j.state === 'done' && jv.bowl) tapWater(B, jv.bowl); break;
      }
      mark(j.kind === 'mud' || steppedMess(j) ? j.id : s.id, from);
    }
    if (W.on) washLooks(B, jv, W, mark);
    if (game.handsOnOn) kitLooks(B, jv, J, mark);
  }
  houseLooks(B, jv.house, KIT, R);
  B.done();
}

function bed(B, p, from, droop, bloom) {
  const a0 = from ? Math.atan2(from[1] - p.z, from[0] - p.x) : 0, rad = p.r + 0.1;
  for (let i = 0; i < FLOWERS; i++) {
    const a = a0 + (i - (FLOWERS - 1) / 2) * 0.38, x = p.x + Math.cos(a) * rad, z = p.z + Math.sin(a) * rad;
    const H = 0.4 + 0.1 * vary(i, 1), ox = Math.cos(a), oz = Math.sin(a), leafC = mix(LEAF_UP, LEAF_DRY, droop, _leaf);
    const stemC = mix(STEM, STEM_DRY, droop, _stem);
    if (droop > 0) { at(x, 0.004, z, 0, vary(i, 4) * 3, 0, 0.2, 1, 0.17); B.put(S.disc, mix(HOLE, SOIL_DRY, droop)); }
    for (let k = 0; k < 6; k++) {
      const yaw = k * 1.05 + vary(i, 2) * 2, tilt = 0.3 + 1.2 * droop + 0.1 * (k % 2);
      at(x, 0.006, z, -tilt, yaw, 0, 0.13, (0.26 - 0.04 * (k % 2)) * (1 - 0.1 * droop), 1);
      B.put(S.blade, leafC);
    }
    const l1 = H * 0.45, l2 = H * 0.55, bend = 0.12 + droop * 2.2, mid = [x, l1, z];
    const top = [x + ox * Math.sin(bend) * l2, l1 + Math.cos(bend) * l2, z + oz * Math.sin(bend) * l2];
    rod(B, x, 0, z, x + ox * 0.04 * droop, l1, z + oz * 0.04 * droop, 0.01, stemC);
    mid[0] += ox * 0.04 * droop; mid[2] += oz * 0.04 * droop;
    top[0] += ox * 0.04 * droop; top[2] += oz * 0.04 * droop;
    rod(B, mid[0], l1, mid[2], top[0], top[1], top[2], 0.009, stemC);
    D.set(top[0] - mid[0], top[1] - mid[1], top[2] - mid[2]).normalize();
    Q2.setFromUnitVectors(UP, D);
    const petal = droop > 0 ? mix(PETALS[i % PETALS.length], BUD_DRY, 0.6 * droop, _petal) : col(PETALS[i % PETALS.length]), open = bloom;
    put(B, S.blob, top, Q2, 0, 0.01, 0, 0.026 + 0.008 * open, 0.03 - 0.008 * open, 0.026 + 0.008 * open, open > 0 ? col(CENTRE) : mix(STEM, BUD_DRY, droop));
    if (open > 0) {
      for (let k = 0; k < 5; k++) {
        const yaw = k * Math.PI * 2 / 5 + vary(i, 3), lift = 0.5 + 0.5 * open, len = 0.04 + 0.07 * open;
        const px = Math.cos(yaw) * Math.cos(lift) * len / 2, py = 0.012 + Math.sin(lift) * len / 2, pz = Math.sin(yaw) * Math.cos(lift) * len / 2;
        E.set(-lift, Math.PI / 2 - yaw, 0, 'YXZ');
        put(B, S.leaf, top, Q2, px, py, pz, 0.025 + 0.035 * open, 1, len, petal, E);
      }
    }
  }
}
const _o = new THREE.Vector3(), _q = new THREE.Quaternion();
function put(B, s, o, qf, ox, oy, oz, sx, sy, sz, c, e = null) {
  _o.set(ox, oy, oz).applyQuaternion(qf).add(V.set(o[0], o[1], o[2]));
  _q.copy(qf);
  if (e) _q.multiply(Q.setFromEuler(e));
  M.compose(_o, _q, SC.set(sx, sy, sz));
  N.getNormalMatrix(M);
  B.put(s, c);
}

function weeds(B, s, j) {
  const [lx, lz] = s.look, left = j.state === 'done' ? 0 : Math.ceil((1 - j.progress) * 3 - 1e-6);
  const OFF = [[-0.14, -0.12], [0.12, 0.08], [0.02, 0.24]];
  OFF.forEach(([dx, dz], i) => {
    const x = lx + dx, z = lz + dz;
    if (i >= 3 - left) {
      for (let k = 0; k < 6; k++) {
        const yaw = k * 1.05 + vary(i, 5), tilt = 0.25 + 0.3 * vary(i * 7 + k, 6);
        at(x, 0, z, -tilt, yaw, 0, 0.05, 0.18 + 0.1 * vary(i, k), 1);
        B.put(S.blade, col(WEED[k % 2]));
      }
      if (i === 0) {
        rod(B, x, 0, z, x + 0.03, 0.3, z, 0.005, col(WEED[0]));
        at(x + 0.03, 0.3, z, 0, 0, 0, 0.028, 0.012, 0.028);
        B.put(S.blob, col(DANDELION));
      }
      return;
    }
    at(x, 0.005, z, 0, vary(i, 8) * 3, 0, 0.07, 1, 0.055);
    B.put(S.disc, col(HOLE));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6 + vary(i, 9) * 3, r = 0.07 + 0.04 * vary(i, k + 10);
      at(x + Math.cos(a) * r, 0.01, z + Math.sin(a) * r, k, k * 2, 0, 0.014, 0.01, 0.014);
      B.put(S.bit, col(CRUMB));
    }
    for (let k = 0; k < 4; k++) {
      at(x + 0.11, 0.02, z + 0.04, -Math.PI / 2 + 0.15, 0.6 + k * 0.25, 0, 0.05, 0.2, 1);
      B.put(S.blade, col(WEED_DEAD));
    }
  });
}

const LEAVES = 28;
function leaves(B, s, j, rooms) {
  const [lx, lz] = s.look, r = rooms[s.area], p = j.progress, k = Math.pow(p, 0.7);
  const rx = r ? Math.min(0.8, (r[2] - r[0]) / 2 - 0.05) : 0.8, rz = r ? Math.min(0.8, (r[3] - r[1]) / 2 - 0.05) : 0.8;
  const cx = r ? Math.max(r[0] + rx + 0.05, Math.min(r[2] - rx - 0.05, lx)) : lx, cz = r ? Math.max(r[1] + rz + 0.05, Math.min(r[3] - rz - 0.05, lz)) : lz;
  for (let i = 0; i < LEAVES; i++) {
    const a = vary(i, 21) * Math.PI * 2, d = Math.sqrt(vary(i, 22)), x = cx + Math.cos(a) * d * rx, z = cz + Math.sin(a) * d * rz;
    const px = lx + (vary(i, 23) - 0.5) * 0.12, pz = lz + (vary(i, 24) - 0.5) * 0.12;
    const y = 0.012 + (i % 8) * 0.0012 + k * 0.05 * vary(i, 25);
    at(x + (px - x) * k, y, z + (pz - z) * k, (vary(i, 26) - 0.5) * 0.5, vary(i, 27) * 6.3, (vary(i, 28) - 0.5) * 0.4, 0.055, 1, 0.1);
    B.put(S.leaf, col(FALL[i % FALL.length]));
  }
  if (p > 0.02) {
    const s2 = 0.1 + 0.16 * p;
    at(lx, 0.01, lz, 0, 0, 0, s2, 0.05 + 0.08 * p, s2 * 0.9);
    B.put(S.blob, mix(FALL[0], FALL[3], 0.4));
  }
}

function basket(B, jv, j) {
  const L = jv.line;
  if (!L || j.state === 'done') return;
  const [x, z] = L.basket, up = Math.floor(j.progress * WASH.length + 1e-6);
  at(x, 0.14, z, 0, 0.2, 0, 0.5, 0.28, 0.36);
  B.put(S.box, col(WICKER));
  for (let i = up; i < WASH.length; i++) {
    at(x + (vary(i, 31) - 0.5) * 0.3, 0.27 + 0.02 * (i % 2), z + (vary(i, 32) - 0.5) * 0.18, 0, i, 0, 0.12, 0.05, 0.09);
    B.put(S.blob, col(WASH[i][0]));
  }
}
function sock(B, rooms) {
  const t = rooms.turf;
  if (!t) return;
  const x = (t[0] + t[2]) / 2, z = Math.min(t[3] - 0.6, 15.6);
  at(x, 0.012, z, 0, 0.5, 0, 0.07, 0.022, 0.18); B.put(S.box, col(WASH[SOCK][0]));
  at(x + 0.06 * Math.sin(0.5) + 0.03, 0.012, z + 0.06 * Math.cos(0.5) + 0.05, 0, 0.5 + 1.3, 0, 0.07, 0.022, 0.12); B.put(S.box, col(WASH[SOCK][0]));
  at(x + 0.05, 0.026, z + 0.1, 0, 0.5, 0, 0.03, 0.01, 0.05); B.put(S.box, col('#b9bdbf'));
}

const FLOATERS = 14;
function poolLeaves(B, p, j) {
  if (!p) return;
  const n = Math.round(FLOATERS * (1 - j.progress));
  for (let i = 0; i < n; i++) {
    const x = p.x + (vary(i, 41) - 0.5) * (p.w - 0.4), z = p.z + (vary(i, 42) - 0.5) * (p.d - 0.4);
    at(x, WATER_Y + 0.004 + (i % 5) * 0.0008, z, 0, vary(i, 43) * 6.3, 0, 0.06, 1, 0.1);
    B.put(S.leaf, col(FALL[i % FALL.length]));
  }
}

function chewed(B, s, j, grow) {
  const [ax, az] = s.at, [lx, lz] = s.look, dx = lx - ax, dz = lz - az, l = Math.hypot(dx, dz) || 1, k = Math.min(0.6, l * 0.5);
  const x = ax + dx / l * k, z = az + dz / l * k, g = Math.max(0.05, grow), left = 1 - cleaned(j);
  const kind = s.id === 'cushion' ? 'cushion' : s.id === 'tissues' ? 'tissues' : 'shoe';
  if (kind === 'cushion') cushion(B, x + 0.12, z, 0.7, g); else if (kind === 'tissues') {
    at(x + 0.1, 0.06 * g, z - 0.05, 0, 0.4, Math.PI / 2, 0.12 * g, 0.24 * g, 0.12 * g); B.put(S.box, col(TISSUE_BOX));
  } else {
    at(x + 0.08, 0.015 * g, z, 0, 0.9, 0.3, 0.26 * g, 0.03 * g, 0.1 * g); B.put(S.box, col(SOLE));
    at(x + 0.05, 0.05 * g, z + 0.02, 0, 0.9, 0.3, 0.13 * g, 0.05 * g, 0.06 * g); B.put(S.blob, col(SHOE));
  }
  const n = Math.round(16 * left);
  for (let i = 0; i < n; i++) {
    const a = vary(i, 51) * Math.PI * 2, r = 0.08 + 0.4 * Math.sqrt(vary(i, 52)) * g, sz = (0.022 + 0.022 * vary(i, 53)) * g;
    const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
    if (kind === 'tissues' && i % 3) { at(bx, 0.008 + i * 0.0006, bz, (vary(i, 54) - 0.5) * 0.6, a, 0, sz * 2, 1, sz * 1.6); B.put(S.leaf, col(TISSUE)); continue; }
    at(bx, sz * 0.7, bz, i, i * 1.7, 0, sz, sz * 0.8, sz);
    B.put(S.bit, kind === 'shoe' && i % 2 ? col(SHOE) : kind === 'cushion' && i % 4 === 3 ? col(PAL.couchCushion) : col(FLUFF[i % 2]));
  }
}

function cushion(B, x, z, yaw, g) {
  const w = 0.23 * g, d = 0.21 * g, y = 0.055 * g, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const px = (u, v) => x + u * cy + v * sy, pz = (u, v) => z - u * sy + v * cy;
  at(x, y, z, 0, yaw, -0.06, w * 1.7, 0.06 * g, d * 1.7); B.put(S.box, col(PAL.couchCushion));
  at(x, y + 0.012 * g, z, 0, yaw, -0.06, w, 0.05 * g, d); B.put(S.puff, col(PAL.couchCushion));
  at(x, y - 0.01 * g, z, 0, yaw, -0.06, w, 0.045 * g, d); B.put(S.puff, col(PAL.couchCushion));
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hy = k => y + (C[k][0] > 0 ? -0.012 : 0.012) * g;
  for (let k = 0; k < 4; k++) {
    const a = C[k], b = C[(k + 1) % 4], ua = a[0] * w * 0.88, va = a[1] * d * 0.88, ub = b[0] * w * 0.88, vb = b[1] * d * 0.88;
    rod(B, px(ua, va), hy(k), pz(ua, va), px(ub, vb), hy((k + 1) % 4), pz(ub, vb), 0.007 * g, col(PAL.couch));
  }
  for (let k = 0; k < 5; k++) {
    const u = w * (0.8 + 0.25 * vary(k, 61)), v = d * (0.75 + 0.3 * vary(k, 62)), r = (0.035 + 0.025 * vary(k, 63)) * g;
    at(px(u, v), y + 0.02 * g + 0.02 * vary(k, 64) * g, pz(u, v), 0, k, 0, r, r * 0.8, r); B.put(S.puff, col(FLUFF[k % 2]));
  }
}

function cleaned(j) {
  if (!j.steps) return j.progress;
  const S = TUNE.hands.steps[j.kind].share, m = JOB_STEPS[j.kind].main;
  let from = 0;
  for (let i = 0; i < m; i++) from += S[i];
  return Math.max(0, Math.min(1, (j.progress - from) / S[m]));
}

function prints(B, s, j, J, rooms) {
  const wet = J.list.some(w => w.kind === 'water' && w.state === 'done' && w.doneAt !== null && w.doneAt <= j.since && j.since - w.doneAt <= 1);
  const [ax, az] = s.at, r = rooms[s.area], cx = r ? (r[0] + r[2]) / 2 : ax + 1, cz = r ? (r[1] + r[3]) / 2 : az;
  const d = Math.hypot(cx - ax, cz - az) || 1, ux = (cx - ax) / d, uz = (cz - az) / d, total = wet ? 14 : 10;
  const n = Math.round(total * (1 - cleaned(j))), c = col(wet ? MUD_WET : MUD);
  for (let i = total - n; i < total; i++) {
    const f = i * 0.17, bend = Math.sin(i * 0.5) * 0.15, side = i % 2 ? 1 : -1;
    const x = ax + ux * f - uz * (side * 0.06 + bend), z = az + uz * f + ux * (side * 0.06 + bend), yaw = Math.atan2(ux, uz), y = OVER_RUG + (i % 4) * 0.0006;
    at(x, y, z, 0, yaw, 0, 0.03, 1, 0.026); B.put(S.disc, c);
    for (let k = 0; k < 4; k++) {
      const t = (k - 1.5) * 0.45, tx = x + Math.sin(yaw + t) * 0.045, tz = z + Math.cos(yaw + t) * 0.045;
      at(tx, y + 0.0003, tz, 0, yaw, 0, 0.011, 1, 0.013); B.put(S.disc, c);
    }
  }
}

function tapWater(B, b) {
  at(b.x, b.y, b.z, 0, 0, 0, b.r * 0.92, 1, b.r * 0.92);
  B.put(S.disc, col(PAL.water));
}


const GLINT_Y = { water: 0.45, weeds: 0.32, leaves: 0.2, washing: 1.1, bowl: 0.25, skim: 0.25, chewed: 0.3, mud: 0.15, parkTap: 0.95 };
const _ha = new THREE.Vector3(), _hb = new THREE.Vector3();
function bowl(jv, game) {
  const W = game.waterBowl, C = jv.carried, St = jv.stream, home = jv.view.homeBowl, where = W && !game.asPeanut ? W.held || null : null;
  C.visible = false; St.on = false;
  if (home) {
    const g = home.mesh.geometry, cut = !!where;
    if ((g.drawRange.count <= home.from) !== cut) g.setDrawRange(0, cut ? home.from : Infinity);
  }
  if (!where) return;
  const z = jv.bowlSize, me = drawnBy.get(game.owner), p = bowlPlace(game);
  const J = game.jobs, sk = where === 'sink' && J && J.bowl ? jv.sinks[J.bowl.spot.id] : null;
  if (sk) {
    C.x = p[0]; C.z = p[1]; C.top = sk.top + SINK_SIT + z.h;
    const sp = sk.spout;
    St.on = true; St.x0 = sp[0]; St.y0 = sp[1]; St.z0 = sp[2];
  } else if (me) {
    handAt(me, 0, _ha); handAt(me, 1, _hb);
    C.x = (_ha.x + _hb.x) / 2; C.z = (_ha.z + _hb.z) / 2; C.top = (_ha.y + _hb.y) / 2 + 0.02;
  } else { C.x = p[0]; C.z = p[1]; C.top = 0.85; }
  C.visible = true;
  const v = jv.view.bowlWater;
  if (v) v.mesh.position.set(C.x, C.top - 0.012, C.z);
}

function glint(jv, game, J) {
  const G = jv.glint, o = game.owner, far = TUNE.cozy.jobs.glint;
  G.id = null;
  if (!J || game.asPeanut) return;
  const W = game.waterBowl, b = J.bowl;
  if (b && W && W.held === 'hands' && b.state === 'waiting') {
    const g = glintAt(jv, b);
    G.id = b.id; G.job = b; G.d = 0; G.x = g[0]; G.z = g[1];
    return;
  }
  let best = Infinity;
  for (const j of J.list) {
    if (j.state !== 'waiting' || !marks(j) || j.made === false) continue;
    const g = glintAt(jv, j), x = g[0], z = g[1], d = Math.hypot(x - o.x, z - o.z);
    if (d <= far && d < best) { best = d; G.id = j.id; G.job = j; G.d = d; G.x = x; G.z = z; }
  }
}
const _g = [0, 0];
export function glintAt(jv, j) {
  if (j.home && j.spot.top) { _g[0] = j.spot.look[0]; _g[1] = j.spot.look[1]; return _g; }
  const ax = j.spot.at[0], az = j.spot.at[1], lx = j.spot.look[0], lz = j.spot.look[1], dx = ax - lx, dz = az - lz, l = Math.hypot(dx, dz) || 1, p = jv.beds[j.spot.id];
  if (j.kind === 'water' && p) { _g[0] = p.x + dx / l * (p.r + 0.1); _g[1] = p.z + dz / l * (p.r + 0.1); return _g; }
  if (j.kind === 'chewed') { const k = Math.min(0.6, l * 0.5); _g[0] = ax - dx / l * k; _g[1] = az - dz / l * k; return _g; }
  _g[0] = lx; _g[1] = lz;
  return _g;
}

const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _inv = new THREE.Matrix4(), _h = new THREE.Vector3();
function soft(jv, game, J, t) {
  const B = jv.buf.soft, G = jv.glint, o = game.owner;
  B.n = 0;
  if (G.id) {
    const j = G.job, x = G.x, z = G.z, y = j.kind === 'skim' ? WATER_Y + 0.012 : j.kind === 'parkTap' ? PAD_TOP + 0.005 : j.spot.top ? j.spot.top + 0.005 : 0.024;
    const strength = (0.45 + 0.55 * Math.max(0, Math.min(1, (TUNE.cozy.jobs.glint - G.d) / 0.8))) * (0.7 + 0.3 * Math.sin(t * 3));
    ring(B, x, y, z, 0.14, 0.5, col(GLINT), 0.55 * strength, 0);
    ring(B, x, y, z, 0, 0.14, col(GLINT), 0.2 * strength, 0.55 * strength);
    twinkle(jv, B, x, (j.kind === 'skim' ? WATER_Y : j.spot.top || 0) + (GLINT_Y[j.kind] || 0.3), z, t, strength);
  }
  if (J) {
    for (const j of J.list) {
      if (j.kind !== 'mud' || !messGone(j) || !jv.since.has(j)) continue;
      const k = 1 - (t - jv.since.get(j)) / TUNE.cozy.jobs.shineFor;
      if (k > 0) shine(B, placeOf(j), k, jv.rooms);
    }
    for (const j of J.list) {
      if (j.state !== 'doing' || !j.spot) continue;
      const h = j.kind === 'water' || j.kind === 'bowl' ? hand(jv, game) : null, b = jv.bowl;
      if (j.kind === 'water' && h) { const g = glintAt(jv, j); stream(B, h[0], h[1], h[2], g[0], 0.15, g[1], 0.35, 0.035, 0.7, t); drops(B, h[0], h[1], h[2], g[0], 0.15, g[1], 0.35, t); }
      if (j.kind === 'parkTap' && b) stream(B, b.spout[0], b.spout[1], b.spout[2], b.x, b.y, b.z, 0, 0.03, 0.8, t);
      if (j.kind === 'bowl' && !j.home && h && o.cue && o.cue.kind === 'pour') stream(B, h[0], h[1] - 0.08, h[2], j.spot.look[0], 0.07, j.spot.look[1], 0, 0.03, 0.8, t);
    }
  }
  const St = jv.stream, C = jv.carried;
  if (St.on) stream(B, St.x0, St.y0, St.z0, C.x, C.top - 0.02, C.z, 0, TAP_STREAM_R, 0.8, t);
  B.done();
  jv.soft.visible = B.n > 0;
}
function ring(B, x, y, z, r0, r1, c, a0, a1) {
  const n = 14;
  for (let i = 0; i < n; i++) {
    const p = i / n * Math.PI * 2, s = (i + 1) / n * Math.PI * 2, cp = Math.cos(p), sp = Math.sin(p), cs = Math.cos(s), ss = Math.sin(s);
    B.quad(x + cp * r0, y, z + sp * r0, x + cp * r1, y, z + sp * r1, x + cs * r1, y, z + ss * r1, x + cs * r0, y, z + ss * r0, c, a0, a1, a1, a0);
  }
}
function twinkle(jv, B, x, y, z, t, k) {
  const cam = jv.view.camera;
  if (cam) {
    jv.view.group.updateWorldMatrix(true, false);
    _inv.copy(jv.view.group.matrixWorld).invert();
    _r.set(1, 0, 0).applyQuaternion(cam.quaternion).transformDirection(_inv);
    _u.set(0, 1, 0).applyQuaternion(cam.quaternion).transformDirection(_inv);
  } else { _r.set(1, 0, 0); _u.set(0, 1, 0); }
  const s = 0.11 * Math.pow(0.5 + 0.5 * Math.sin(t * 4), 2) + 0.02, w = s * 0.18, c = col(GLINT), a = 0.85 * k;
  for (let k = 0; k < 2; k++) {
    const A = k ? _u : _r, W = k ? _r : _u, lx = A.x * s, ly = A.y * s, lz = A.z * s, wx = W.x * w, wy = W.y * w, wz = W.z * w;
    B.quad(x - lx, y - ly, z - lz, x + wx, y + wy, z + wz, x + lx, y + ly, z + lz, x - wx, y - wy, z - wz, c, 0, a, 0, a);
  }
}
function shine(B, s, k, rooms) {
  const [ax, az] = s.at, r = rooms[s.area], cx = r ? (r[0] + r[2]) / 2 : ax + 1, cz = r ? (r[1] + r[3]) / 2 : az;
  const d = Math.hypot(cx - ax, cz - az) || 1, ux = (cx - ax) / d, uz = (cz - az) / d, len = 1.7, c = col(SHINE), y = SHINE_Y;
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * 0.12, w = 0.05 + 0.03 * (i % 2), x0 = ax - uz * off + ux * 0.1 * i, z0 = az + ux * off + uz * 0.1 * i;
    const x1 = x0 + ux * len * (0.7 + 0.15 * i), z1 = z0 + uz * len * (0.7 + 0.15 * i), a = 0.4 * k;
    B.quad(x0 - uz * w, y, z0 + ux * w, x1 - uz * w, y, z1 + ux * w, x1 + uz * w, y, z1 - ux * w, x0 + uz * w, y, z0 - ux * w, c, 0, a, 0, a);
  }
}
const arcY = (ay, by, up, f) => ay + (by - ay) * f + up * 4 * f * (1 - f);
function stream(B, ax, ay, az, bx, by, bz, up, w, op, t) {
  const n = 12, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, h = w / 2, c = col(SPRAY);
  let px = 0, py = 0, pz = 0;
  for (let i = 0; i <= n; i++) {
    const f = i / n, x = ax + dx * f, z = az + dz * f, y = arcY(ay, by, up, f) + 0.006 * Math.sin(t * 20 + i);
    if (i) {
      B.quad(px - nx, py, pz - nz, x - nx, y, z - nz, x + nx, y, z + nz, px + nx, py, pz + nz, c, op);
      B.quad(px, py - h, pz, x, y - h, z, x, y + h, z, px, py + h, pz, c, op);
    }
    px = x; py = y; pz = z;
  }
}
const DROPS = 9, SPLASH = 5;
function drops(B, ax, ay, az, bx, by, bz, up, t) {
  const c = col(SPRAY);
  for (let i = 0; i < DROPS; i++) {
    const f = (i / DROPS + t * 1.6) % 1, r = 0.018 + 0.008 * (i % 3);
    at(ax + (bx - ax) * f + (vary(i, 71) - 0.5) * 0.03, arcY(ay, by, up, f) + (vary(i, 72) - 0.5) * 0.03, az + (bz - az) * f, i, i, 0, r, r, r);
    B.put(S.bit, c, 0.85);
  }
  for (let i = 0; i < SPLASH; i++) {
    const k = (i / SPLASH + t * 2.2) % 1, a = i * 1.26 + vary(i, 73), r = 0.04 + 0.12 * k, s = 0.016 * (1 - k) + 0.006;
    at(bx + Math.cos(a) * r, by + 0.1 * k * (1 - k) * 4, bz + Math.sin(a) * r, i, i, 0, s, s, s);
    B.put(S.bit, c, 0.8 * (1 - k));
  }
}

const _hand = [0, 0, 0];
function hand(jv, game) {
  const me = drawnBy.get(game.owner);
  if (!me) return null;
  me.hand.getWorldPosition(_h);
  jv.view.group.worldToLocal(_h);
  _hand[0] = _h.x; _hand[1] = _h.y; _hand[2] = _h.z;
  return _hand;
}


function moving(jv, game, J, t) {
  const B = jv.buf.moving, MR = jv.mr, W = jv.wash;
  B.n = 0; MR.line[1] = MR.basket[1] = MR.mop[1] = MR.pan[1] = 0; MR.line[0] = MR.basket[0] = MR.mop[0] = MR.pan[0] = 0;
  if (J) {
    let wash = null;
    for (const j of J.list) if (j.kind === 'washing') wash = j;
    if (W.on) washMoving(B, jv, game, W, t);
    else if (wash) line(B, jv, wash, t);
    tool(B, jv, game, J, t);
    if (game.handsOnOn) kitMoving(B, jv, game, J);
  } else if (game.owner.cue && game.owner.cue.kind === 'hose') tool(B, jv, game, J, t);
  const C = jv.carried, z = jv.bowlSize;
  if (C.visible) { at(C.x, C.top - z.h / 2, C.z, 0, 0, 0, z.r, z.h, z.r); B.put(S.bowl, col(BOWL_BLUE)); }
  B.done();
  jv.moving.visible = B.n > 0;
}

function line(B, jv, j, t) {
  const up = j.state === 'done' ? WASH.length : Math.floor(j.progress * WASH.length + 1e-6), help = j.peanut === 'help';
  hang(B, jv, t, 0, up, help ? SOCK : -1, false);
}
function hang(B, jv, t, lo, hi, skip, pink) {
  const L = jv.line;
  if (!L) return;
  const W = jv.washing;
  let x = L.x0;
  for (let i = 0; i < WASH.length; i++) {
    const c = pink && i === SOCK ? SOCK_PINK : WASH[i][0], w = WASH[i][1], h = WASH[i][2];
    if (i < lo || i >= hi || i === skip) { W[i] = undefined; x += w + 0.06; continue; }
    if (W[i] === undefined) W[i] = W.seen ? t : -1;
    const g = W[i] < 0 ? 1 : Math.min(1, (t - W[i]) / 0.25), hh = h * g;
    cloth(B, x, x + w, L.y, L.z, hh, col(c), t, i, flapK(WIND.uWind.value), TUNE.gusts.line * leanNow(x, L.z) * hh);
    for (let k = 0; k < 2; k++) { at(x + 0.02 + k * (w - 0.04), L.y + 0.005, L.z, 0, 0, 0, 0.012, 0.04, 0.02); B.put(S.box, col(PEG)); }
    x += w + 0.06;
  }
  W.seen = true;
}
const CLOTH = 3;
export const flapK = wind => { const F = TUNE.daily.sway.flap; return F[0] + (F[1] - F[0]) * Math.min(1, wind); };
const flap = (z, u, v, t, i, k, tip) => z + tip * Math.pow(v, 1.2) + k * (0.06 * Math.pow(v, 1.3) * Math.sin(t * 3.1 + i * 1.7 + u * 1.8 + v * 0.9) + 0.015 * Math.sin(t * 7 + i + u * 4) * v);
function cloth(B, x0, x1, y, z, h, c, t, i, k, tip = 0) {
  for (let r = 0; r < CLOTH; r++) for (let n = 0; n < CLOTH; n++) {
    const u0 = n / CLOTH, u1 = (n + 1) / CLOTH, v0 = r / CLOTH, v1 = (r + 1) / CLOTH, xa = x0 + (x1 - x0) * u0, xb = x0 + (x1 - x0) * u1;
    B.quad(xa, y - h * v0, flap(z, u0, v0, t, i, k, tip), xb, y - h * v0, flap(z, u1, v0, t, i, k, tip), xb, y - h * v1, flap(z, u1, v1, t, i, k, tip),
      xa, y - h * v1, flap(z, u0, v1, t, i, k, tip), c);
  }
}

function tool(B, jv, game, J, t) {
  const o = game.owner, c = o.cue;
  if (!c || !c.kind) return;
  const h = hand(jv, game);
  if (!h) return;
  const fx = Math.sin(o.heading), fz = Math.cos(o.heading), sx = fz, sz = -fx, u = c.t;
  switch (c.kind) {
    case 'broom': case 'mop': {
      const mop = c.kind === 'mop', s = mop ? 0 : Math.sin(u * 7), push = mop ? Math.sin(Math.PI * Math.min(1, u / c.dur)) : 0;
      const ahead = 0.55 + 0.25 * push, x = o.x + fx * ahead + sx * 0.22 * s, z = o.z + fz * ahead + sz * 0.22 * s;
      rod(B, h[0] - (x - h[0]) * 0.3, h[1] + 0.25, h[2] - (z - h[2]) * 0.3, x, 0.06, z, 0.013, col(HANDLE));
      if (mop) { at(x, 0.04, z, 0, o.heading, 0, 0.13, 0.05, 0.11); B.put(S.blob, col(MOP)); }
      else { at(x, 0.035, z, 0, o.heading, 0, 0.32, 0.06, 0.07); B.put(S.box, col(BRISTLE)); }
      break;
    }
    case 'net': {
      const job = doing(J, 'skim'), s = Math.sin(u * 2.5), lx = job ? job.spot.look[0] : o.x + fx * 1.5, lz = job ? job.spot.look[1] : o.z + fz * 1.5;
      const x = lx + sx * 0.4 * s + fx * 0.2, z = lz + sz * 0.4 * s + fz * 0.2, y = WATER_Y + 0.03;
      rod(B, h[0] - fx * 0.3, h[1] + 0.1, h[2] - fz * 0.3, x, y, z, 0.012, col(HANDLE));
      at(x + fx * 0.18, y, z + fz * 0.18, 0, 0, 0, 0.18, 1, 0.18); B.put(S.disc, col(NET));
      break;
    }
    case 'hose': {
      const job = doing(J, 'water'), lx = job ? job.spot.look[0] : o.x + fx, lz = job ? job.spot.look[1] : o.z + fz;
      const dx = lx - h[0], dz = lz - h[2], l = Math.hypot(dx, dz) || 1;
      rod(B, h[0], h[1], h[2], h[0] + dx / l * 0.14, h[1] + 0.03, h[2] + dz / l * 0.14, 0.018, col(NOZZLE));
      rod(B, h[0], h[1], h[2], h[0] - fx * 0.1, 0.02, h[2] - fz * 0.1, 0.012, col(PAL.hose));
      break;
    }
    case 'pour':
      at(h[0], h[1] - 0.05, h[2], 0, o.heading, 0.6 * Math.min(1, u / 0.4), 0.09, 0.13, 0.08);
      B.put(S.box, col(JUG));
      break;
  }
}

function doing(J, kind) {
  if (!J) return null;
  for (const j of J.list) if (j.state === 'doing' && j.kind === kind) return j;
  return null;
}


function washState(jv, game, J) {
  const W = jv.wash, N = WASH.length;
  W.on = false; W.where = null; W.b0 = W.b1 = W.l0 = W.l1 = 0; W.gone = false;
  const wash = washOut(game);
  if (!wash) return W;
  let back = null;
  for (const j of J.list) if (j.kind === 'washIn' && j.steps) back = j;
  W.on = true; W.gone = pinched(game);
  if (wash.state !== 'done') {
    if (wash.step === 0) { W.where = 'washer'; W.b1 = N; return W; }
    const n = pieces(cleaned(wash));
    W.where = wash.state === 'doing' ? 'line' : 'hands'; W.l1 = n; W.b0 = n; W.b1 = N;
    return W;
  }
  if (!back || back.step === 0) {
    const n = back && back.state !== 'done' ? pieces(back.progress / TUNE.hands.steps.washIn.share[0]) : 0;
    W.where = 'line'; W.l0 = n; W.l1 = N; W.b1 = n;
    return W;
  }
  W.where = back.state === 'done' ? 'washer' : 'hands'; W.b1 = N;
  return W;
}
export function washOut(game) {
  const J = game.jobs;
  if (!J || !game.handsOnOn || game.asPeanut) return null;
  for (const j of J.list) if (j.kind === 'washing' && j.steps) return j;
  return null;
}
const pieces = f => Math.floor(Math.max(0, Math.min(1, f)) * WASH.length + 1e-6);
function pinched(game) {
  const OD = game.ownerDay, S = OD && OD.sock;
  if (!S || (S.state !== 'held' && S.state !== 'stashed')) return false;
  for (const e of OD.log) if (e.kind === 'sock' && e.pinch) return true;
  return false;
}
const inBasket = (W, i) => i >= W.b0 && i < W.b1 && !(W.gone && i === SOCK);
const gone = W => (W.gone ? SOCK : -1);
const _wcol = i => (i === SOCK ? SOCK_PINK : WASH[i][0]);

function washLooks(B, jv, W, mark) {
  let from = B.n;
  const at = jv.basketAt, L = jv.line;
  if (W.where === 'washer' && at) {
    basketShape(B, at.x, at.h, at.z, 0, at.size, W.b0, W.b1, SOCK);
    mark('basket', from);
    from = B.n;
    if (inBasket(W, SOCK) && jv.washerFront !== null) draped(B, at, jv.washerFront);
    mark('washerSock', from);
  } else if (W.where === 'line' && L && at) {
    basketShape(B, L.basket[0], 0, L.basket[1], 0.2, at.size, W.b0, W.b1, gone(W));
    mark('basket', from);
  }
}
const BASKET = { h: 0.2, deep: 1.4, wall: 0.022, rim: '#9c7a4c' };
function basketShape(B, x, y, z, yaw, size, lo, hi, skip) {
  const w = size, d = size * BASKET.deep, h = BASKET.h, t = BASKET.wall, c = col(TUNE.hands.look.basket), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const px = (u, v) => x + u * cy + v * sy, pz = (u, v) => z - u * sy + v * cy;
  const slab = (u, v, yy, sx, sh, sz, cc) => { at(px(u, v), yy, pz(u, v), 0, yaw, 0, sx, sh, sz); B.put(S.box, cc); };
  slab(0, 0, y + t / 2, w, t, d, c);
  for (const k of [-1, 1]) {
    slab(k * (w - t) / 2, 0, y + h / 2, t, h, d, c);
    slab(0, k * (d - t) / 2, y + h / 2, w, h, t, c);
    slab(k * (w - t) / 2, 0, y + h, t * 1.6, t * 1.2, d + t * 0.6, col(BASKET.rim));
    slab(0, k * (d - t) / 2, y + h, w + t * 0.6, t * 1.2, t * 1.6, col(BASKET.rim));
  }
  let n = 0;
  for (let i = lo; i < hi; i++) if (i !== skip) n++;
  let k = 0;
  for (let i = lo; i < hi; i++) {
    if (i === skip) continue;
    const u = (vary(i, 81) - 0.5) * (w - 0.08), v = ((k + 0.5) / n - 0.5) * (d - 0.08), top = y + h * (0.35 + 0.65 * n / WASH.length);
    at(px(u, v), top + 0.015 * (k % 2), pz(u, v), 0, yaw + i, 0, w * 0.36, 0.055, d * 0.26);
    B.put(S.blob, col(_wcol(i)));
    k++;
  }
}
const DRAPE = 0.3;
function draped(B, at, front) {
  const d = at.size * BASKET.deep, x = at.x + at.size * 0.18, rim = at.z - d / 2, top = at.h + BASKET.h, c = col(SOCK_PINK);
  rod(B, x, top + 0.01, rim + 0.03, x, at.h + 0.015, front + 0.01, 0.028, c);
  rod(B, x, at.h + 0.015, front - 0.012, x, at.h - DRAPE, front - 0.012, 0.028, c);
  at3(x - 0.01, at.h - DRAPE + 0.01, front - 0.04, 0.035, 0.025, 0.06); B.put(S.box, c);
}
const at3 = (x, y, z, sx, sy, sz) => at(x, y, z, 0, 0, 0, sx, sy, sz);

function washMoving(B, jv, game, W, t) {
  let from = B.n;
  hang(B, jv, t, W.l0, W.l1, gone(W), true);
  part(jv, 'line', from, B.n);
  if (W.where !== 'hands' || !jv.basketAt) return;
  from = B.n;
  const o = game.owner, h = o.heading || 0, c = TUNE.feed.carry;
  basketShape(B, o.x + Math.sin(h) * c, TUNE.feed.held - BASKET.h / 2, o.z + Math.cos(h) * c, h + Math.PI / 2, jv.basketAt.size, W.b0, W.b1, gone(W));
  part(jv, 'basket', from, B.n);
}

const kitOut = (J, kind) => J.list.some(j => j.kind === kind && j.steps && j.step > 0 && j.state !== 'done');
function mopHead(B, x, z, dx, dz, round) {
  const K = TUNE.hands.look.kit, [across, long, thick] = K.fan, [bw, bh, bd] = K.block, n = K.strings, c = col(TUNE.hands.look.mop);
  const yaw = Math.atan2(dx, dz);
  at(x, bh / 2, z, 0, yaw, 0, bw, bh, bd); B.put(S.box, c);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) * 2 - 1;
    let ex, ez, sx, sz;
    if (round) { const a = (i / n) * Math.PI * 2; sx = x; sz = z; ex = x + Math.sin(a) * across / 2; ez = z + Math.cos(a) * across / 2; }
    else {
      const px = dz, pz = -dx;
      sx = x + px * u * bw / 2; sz = z + pz * u * bw / 2;
      ex = x + px * u * (across - thick) / 2 + dx * long; ez = z + pz * u * (across - thick) / 2 + dz * long;
    }
    rod(B, sx, thick / 2 + 0.004 * (i % 2), sz, ex, thick / 2, ez, thick / 2, c);
  }
}
const _up = [0, 0, 0];
function dustpan(B, x, y, z, fx, fz, up, brush) {
  const H = TUNE.hands.look, K = H.kit, [w, d] = K.pan, c = col(H.pan), yaw = Math.atan2(fx, fz);
  at(x, y + 0.006, z, 0, yaw, 0, w, 0.012, d); B.put(S.box, c);
  const bx0 = x - fx * d / 2, bz0 = z - fz * d / 2;
  at(bx0, y + K.back / 2, bz0, 0, yaw, 0, w, K.back, 0.014); B.put(S.box, c);
  for (const k of [-1, 1]) { at(x + fz * k * w / 2, y + K.back / 4, z - fx * k * w / 2, 0, yaw, 0, 0.012, K.back / 2, d); B.put(S.box, c); }
  if (up) rod(B, bx0, y + K.back, bz0, bx0 + up[0] * K.grip[0], y + K.back + up[1] * K.grip[0], bz0 + up[2] * K.grip[0], K.grip[1], c);
  if (!brush) return;
  const [bl, bw2, bh] = K.brush, back = d / 2 - bw2 / 2 - 0.02, cx = x - fx * back, cz = z - fz * back;
  at(cx, y + 0.012 + bh * 0.75, cz, 0, yaw, 0, bl, bh / 2, bw2); B.put(S.box, col(H.brush));
  at(cx, y + 0.012 + bh * 0.25, cz, 0, yaw, 0, bl * 0.95, bh / 2, bw2 * 0.9); B.put(S.box, col(H.bristles));
  const ex = cx - fz * (bl / 2), ez = cz + fx * (bl / 2);
  rod(B, ex, y + 0.012 + bh * 0.75, ez, ex - fz * K.brushGrip, y + 0.012 + bh, ez + fx * K.brushGrip, 0.014, col(H.brush));
}
function kitLooks(B, jv, J, mark) {
  const K = jv.kit, wall = jv.kitWall, H = TUNE.hands.look, T = H.kit;
  if (!K || wall === null) return;
  let from = B.n;
  if (!kitOut(J, 'mud')) {
    const { x, z } = K.mop, [len, r] = T.handle, lean = Math.max(0.02, z - wall), top = Math.sqrt(len * len - lean * lean);
    rod(B, x, 0.04, z, x, top, wall + r, r, col(H.mopHandle));
    mopHead(B, x, z, 0, 1, false);
  }
  mark('mopKit', from);
  from = B.n;
  if (!kitOut(J, 'chewed')) {
    const d = T.pan[1];
    _up[0] = 0; _up[1] = 0.94; _up[2] = -0.34;
    dustpan(B, K.pan.x, 0, wall + 0.02 + d / 2, 0, 1, _up, true);
  }
  mark('panKit', from);
}
const _grip = [0, 0, 0];
const MOP_AT = [0.3, 0.14];
const PAN_DOWN = 0.85;
function kitMoving(B, jv, game, J) {
  const o = game.owner, H = TUNE.hands.look, T = H.kit, c = o.cue, use = c && c.kind && (c.kind === 'mop' || c.kind === 'broom') ? c.kind : null;
  const fx = Math.sin(o.heading || 0), fz = Math.cos(o.heading || 0), rx = -fz, rz = fx;
  const me = hand(jv, game);
  if (o.hands === 'mop' && use !== 'mop') {
    const from = B.n, [len, r] = T.handle;
    const fx0 = o.x + rx * MOP_AT[0] + fx * MOP_AT[1], fz0 = o.z + rz * MOP_AT[0] + fz * MOP_AT[1];
    const g = me || grip(o, rx, rz, fx, fz, 0.24, 0.1, 0.8);
    const dx = g[0] - fx0, dy = g[1] - 0.05, dz = g[2] - fz0, l = Math.hypot(dx, dy, dz) || 1;
    rod(B, fx0, 0.04, fz0, fx0 + dx / l * len, 0.04 + dy / l * len, fz0 + dz / l * len, r, col(H.mopHandle));
    mopHead(B, fx0, fz0, fx, fz, true);
    part(jv, 'mop', from, B.n);
  }
  if (o.hands !== 'pan') return;
  const from = B.n, d = T.pan[1];
  let x, y, z;
  if (use === 'broom') { x = o.x + fx * PAN_DOWN; y = 0; z = o.z + fz * PAN_DOWN; dustpan(B, x, y, z, -fx, -fz, null, false); }
  else {
    const g = me || grip(o, rx, rz, fx, fz, 0.2, 0.22, 0.6);
    x = g[0] + fx * (T.hang[0] + d / 2); y = g[1] - T.hang[1]; z = g[2] + fz * (T.hang[0] + d / 2);
    const bx0 = x - fx * d / 2, bz0 = z - fz * d / 2;
    dustpan(B, x, y, z, fx, fz, null, true);
    rod(B, g[0], g[1], g[2], bx0, y + T.back, bz0, T.grip[1], col(H.pan));
  }
  if (swept(J)) {
    const w = T.pan[0];
    for (let i = 0; i < 7; i++) {
      const u = (vary(i, 91) - 0.5) * w * 0.7, v = (0.05 + vary(i, 92) * 0.3) * d, s2 = 0.018 + 0.01 * vary(i, 93);
      at(x + u * fz + v * fx, y + 0.02, z - u * fx + v * fz, i, i * 1.3, 0, s2, s2 * 0.8, s2); B.put(S.bit, col(FLUFF[i % 2]));
    }
  }
  part(jv, 'pan', from, B.n);
}
function part(jv, id, from, to) { const r = jv.mr[id]; r[0] = from; r[1] = to; }
function swept(J) {
  for (const j of J.list) if (j.kind === 'chewed' && j.steps && j.step === 2 && j.state !== 'done') return true;
  return false;
}
function grip(o, rx, rz, fx, fz, side, ahead, up) {
  _grip[0] = o.x + rx * side + fx * ahead; _grip[1] = up; _grip[2] = o.z + rz * side + fz * ahead;
  return _grip;
}

export function partBox(jv, id) {
  const m = jv.mr[id], r = jv.ranges.get(id) || (m && m[1] > m[0] ? m : null);
  if (!r) return null;
  const P = (jv.ranges.has(id) ? jv.buf.looks : jv.buf.moving).pos, b = new THREE.Box3();
  for (let i = r[0]; i < r[1]; i++) b.expandByPoint(V.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
  return b;
}
