import * as THREE from 'three';
import { box, post, blob } from './batch.js?v=49f6089';
import { PAL, SPINES } from './palette.js?v=49f6089';
import { legs, cushion } from './shapes.js?v=49f6089';
import { OUTDOOR, OUTDOOR_UP } from './outdoor.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';
import { smokeAlarm } from '../worlddata.js?v=49f6089';

export const UP = { coffee_machine: 0.9, microwave: 0.9, treat_jar: 0.76, light_switch: 1.15, chime: 1.25, ...OUTDOOR_UP };
export const COUCH_SEAT = 0.45;
export const TV_SCREEN = { v: 0.075, y0: 0.47, y1: 1.26, w: 1.42 };
export const BENCH_TOP = 0.9;
const SHOWER_BACK = TUNE.things.fit.showerBack, HEAD_OUT = TUNE.things.fit.headOut;
export const TEETH = new Set(['ens_vanity', 'bath_vanity']);
const H_CHAIR = 1.0;
const HAIR = 0.003;
export const WALL_UNIT_UP = 0.25;

export const PLAIN = {
  dog_crate: 'drawn by draw/doormesh.js (its bars and working doors)',
  pergola: 'the roofs (draw/world.js)', slat_fence: 'the fences (draw/world.js)',
  robot_vacuum: 'moves: draw/things.js', toy_ball: 'moves: draw/things.js', tug_toy: 'moves: draw/things.js',
};

export const OAK = { top: '#cda26b', base: '#c0915a', bench: '#c68b55', benchEdge: '#ad7646', chair: '#d9b27a', fabric: '#ddd7cc' };
export function roundedShape(pts, r) {
  const s = new THREE.Shape(), n = pts.length, at = (p, q, d) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    return [p[0] + dx / L * d, p[1] + dy / L * d];
  };
  for (let i = 0; i < n; i++) {
    const c = pts[i], a = at(c, pts[(i + n - 1) % n], r[i]), b = at(c, pts[(i + 1) % n], r[i]);
    if (i === 0) s.moveTo(a[0], a[1]); else s.lineTo(a[0], a[1]);
    s.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  }
  s.closePath();
  return s;
}

export const BOWL_BLUE = '#8fc3e6';
export const ISLAND_SPOUT = [0.06, 0.62, 0.3], TAP_STREAM_R = 0.025;
export function islandSpout(isl) {
  const [x, z] = kitFor(isl, () => {}).at(ISLAND_SPOUT[0], frameOf(isl).D * ISLAND_SPOUT[1]);
  return [x, isl.h + ISLAND_SPOUT[2], z];
}
const FACING = { bathroom: 180 };
export function frameOf(t) {
  const rot = ((((FACING[t.id] ?? t.rot) || 0) % 360) + 360) % 360;
  const f = rot === 90 ? [1, 0] : rot === 180 ? [0, -1] : rot === 270 ? [-1, 0] : [0, 1];
  const a = [f[1], -f[0]];
  const ax = a[0] !== 0;
  return { f, a, ax, W: ax ? t.w : t.d, D: ax ? t.d : t.w, x: t.x, z: t.z };
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4();
export function kitFor(t, sink) {
  const F = frameOf(t), { f, a, ax } = F;
  const at = (u, v) => [F.x + a[0] * u + f[0] * (v - F.D / 2), F.z + a[1] * u + f[1] * (v - F.D / 2)];
  const k = {
    t, W: F.W, D: F.D, H: t.h, hw: F.W / 2,
    box(u0, y0, v0, u1, y1, v1, c, layer = 'solid') {
      const [px, pz] = at(u0, v0), [qx, qz] = at(u1, v1);
      sink(box(Math.min(px, qx), y0, Math.min(pz, qz), Math.max(px, qx), y1, Math.max(pz, qz)), c, layer);
      return k;
    },
    cyl(u, v, r, y0, y1, c, layer = 'solid', seg = 10, rTop = r) {
      const [x, z] = at(u, v);
      sink(post(x, z, r, y0, y1, seg, rTop), c, layer);
      return k;
    },
    blob(u, y, v, ru, ry, rv, c, layer = 'solid', detail = 1) {
      const [x, z] = at(u, v);
      sink(blob(x, y, z, ax ? ru : rv, ry, ax ? rv : ru, detail), c, layer);
      return k;
    },
    hcyl(u0, u1, y, v, r, c, layer = 'solid', seg = 12) {
      const g = new THREE.CylinderGeometry(r, r, Math.abs(u1 - u0), seg), [x, z] = at((u0 + u1) / 2, v);
      if (ax) g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
      sink(g.translate(x, y, z), c, layer);
      return k;
    },
    dcyl(u, y, v0, v1, r, c, layer = 'solid', seg = 16, rBack = r) {
      const g = new THREE.CylinderGeometry(r, rBack, Math.abs(v1 - v0), seg), [x, z] = at(u, (v0 + v1) / 2);
      if (ax) g.rotateX(Math.PI / 2); else g.rotateZ(Math.PI / 2);
      sink(g.translate(x, y, z), c, layer);
      return k;
    },
    limb(u0, y0, v0, u1, y1, v1, r, c, layer = 'solid', seg = 5, r1 = r) {
      const [ax0, az0] = at(u0, v0), [ax1, az1] = at(u1, v1);
      _a.set(ax0, y0, az0); _b.set(ax1, y1, az1);
      const len = _a.distanceTo(_b);
      if (len < 1e-4) return k;
      const g = new THREE.CylinderGeometry(r1, r, len, seg);
      g.applyQuaternion(_q.setFromUnitVectors(_up, _b.clone().sub(_a).normalize()));
      g.translate((ax0 + ax1) / 2, (y0 + y1) / 2, (az0 + az1) / 2);
      g.computeBoundingBox();
      if (Math.min(y0, y1) >= 0 && g.boundingBox.min.y < 0) g.translate(0, -g.boundingBox.min.y, 0);
      sink(g, c, layer);
      return k;
    },
    at,
    geo(g, c, layer = 'solid') {
      const tx = F.x - f[0] * F.D / 2, tz = F.z - f[1] * F.D / 2;
      sink(g.applyMatrix4(_m.set(a[0], 0, f[0], tx, 0, 1, 0, 0, a[1], 0, f[1], tz, 0, 0, 0, 1)), c, layer);
      return k;
    },
    ring(u, y, v, r, tube, c, layer = 'small') {
      const g = new THREE.TorusGeometry(r, tube, 6, 20), [x, z] = at(u, v);
      if (!ax) g.rotateY(Math.PI / 2);
      sink(g.translate(x, y, z), c, layer);
      return k;
    },
  };
  return k;
}

export function drawThing(t, sink) {
  const b = BUILDERS[t.kind];
  if (!b) return false;
  b(kitFor(t, sink));
  return true;
}

function doors(k, u0, u1, y0, y1, v, n, c, handle = PAL.handle, { rows = false, bar = true } = {}) {
  const g = 0.006;
  for (let i = 0; i < n; i++) {
    if (rows) {
      const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n;
      k.box(u0 + g, a + g, v, u1 - g, b - g, v + 0.012, c, 'small');
      if (bar) k.box((u0 + u1) / 2 - 0.12, b - 0.07, v + 0.012, (u0 + u1) / 2 + 0.12, b - 0.055, v + 0.03, handle, 'small');
    } else {
      const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, hu = i % 2 ? a + 0.04 : b - 0.04;
      k.box(a + g, y0 + g, v, b - g, y1 - g, v + 0.012, c, 'small');
      if (bar) k.box(hu - 0.008, y1 - 0.2, v + 0.012, hu + 0.008, y1 - 0.06, v + 0.03, handle, 'small');
    }
  }
}
const pick = (list, i) => list[((i % list.length) + list.length) % list.length];

export const BUILDERS = {
  couch(k) {
    const out = k.t.id === 'outdoor_lounge', study = k.t.id === 'study_sofa';
    const body = out ? PAL.sofaBeige : study ? PAL.couchStudy : PAL.couch, soft = out ? PAL.sofaCushion : study ? PAL.couchStudyCushion : PAL.couchCushion;
    const H = k.H, W = k.W, D = k.D, arm = Math.min(0.16, W * 0.08), back = Math.min(0.24, D * 0.24), foot = out ? 0.14 : 0.1;
    if (out) {
      for (const u of [-W / 2 + 0.04, W / 2 - 0.04]) for (const v of [0.04, D - 0.04]) k.box(u - 0.025, 0, v - 0.025, u + 0.025, foot, v + 0.025, PAL.sofaTimber, 'small');
      k.box(-W / 2 - HAIR, foot, -HAIR, W / 2 + HAIR, foot + 0.04, D + HAIR, PAL.sofaTimber);
    } else legs(k, foot, 0.025, PAL.legs, 0.07);
    k.box(-W / 2, foot, 0, W / 2, 0.3, D, body);
    k.box(-W / 2, foot, 0, W / 2, H - 0.06, back, body);
    for (const s of [-1, 1]) k.box(s * W / 2 - (s > 0 ? arm : 0), foot, 0, s * W / 2 + (s < 0 ? arm : 0), 0.62, D, body);
    const n = W - 2 * arm > 1.7 ? 3 : 2, cw = (W - 2 * arm) / n;
    for (let i = 0; i < n; i++) {
      const u0 = -W / 2 + arm + i * cw;
      cushion(k, u0 + 0.01, 0.3, back - 0.02, u0 + cw - 0.01, COUCH_SEAT, D - 0.02, soft);
      cushion(k, u0 + 0.02, COUCH_SEAT - 0.02, back - 0.05, u0 + cw - 0.02, H - 0.02, back + 0.12, soft);
    }
    const throws = out ? [] : study ? [PAL.throwPink] : [PAL.throwCream, PAL.throwPink];
    throws.forEach((c, i) => {
      const u = (i ? 1 : -1) * (W / 2 - arm - 0.22);
      k.blob(u, COUCH_SEAT + 0.15, back + 0.18, 0.19, 0.17, 0.07, c, 'small');
    });
  },
  ottoman(k) {
    legs(k, 0.1, 0.025, PAL.legs, 0.07);
    k.box(-k.hw, 0.1, 0, k.hw, 0.3, k.D, PAL.couch);
    cushion(k, -k.hw + 0.01, 0.3, 0.01, k.hw - 0.01, k.H, k.D - 0.01, PAL.couchCushion);
  },
  bed(k) {
    const W = k.W, D = k.D;
    k.box(-W / 2, 0.05, 0.04, W / 2, 0.24, D, PAL.bedTimber);
    for (const u of [-W / 2 + 0.1, W / 2 - 0.1]) for (const v of [0.15, D - 0.15]) k.box(u - 0.04, 0, v - 0.04, u + 0.04, 0.05, v + 0.04, PAL.bedTimber, 'small');
    k.box(-W / 2, 0.05, 0, W / 2, k.H, 0.05, PAL.bedTimber);
    k.box(-W / 2 + 0.07, 0.24, 0.07, W / 2 - 0.07, 0.47, D - 0.05, PAL.linen);
    cushion(k, -W / 2 + 0.03, 0.4, 0.62, W / 2 - 0.03, 0.5, D - 0.03, PAL.doona);
    cushion(k, -W / 2 + 0.03, 0.44, 0.55, W / 2 - 0.03, 0.53, 0.82, PAL.doonaFold);
    for (const s of [-1, 1]) k.blob(s * W / 4, 0.53, 0.3, W / 4 - 0.06, 0.07, 0.16, PAL.pillow, 'small');
  },
  mattress(k) {
    const u1 = -k.hw + 0.24;
    k.box(-k.hw, 0, 0.02, u1, k.H, k.D - 0.02, '#8b8f94');
    for (let y = 0.25; y < k.H - 0.1; y += 0.25) k.box(u1, y - 0.006, 0.04, u1 + 0.004, y + 0.006, k.D - 0.04, '#7c8085', 'small');
  },
  bedside(k) {
    k.box(-k.hw, 0.04, 0, k.hw, k.H, k.D, PAL.paleTimber);
    legs(k, 0.04, 0.02, PAL.paleTimber, 0.04);
    for (let i = 0; i < 2; i++) {
      const y0 = 0.08 + i * 0.22;
      k.box(-k.hw + 0.02, y0, k.D, k.hw - 0.02, y0 + 0.2, k.D + 0.01, '#dcc29d', 'small');
      k.dcyl(0, y0 + 0.1, k.D + 0.01, k.D + 0.03, 0.015, '#b49770', 'small', 8);
    }
    k.cyl(0.08, k.D / 2, 0.06, k.H, k.H + 0.02, PAL.pillow, 'top', 12);
    k.cyl(0.08, k.D / 2, 0.018, k.H + 0.02, k.H + 0.14, PAL.pillow, 'top', 8);
    k.blob(0.08, k.H + 0.18, k.D / 2, 0.1, 0.07, 0.1, '#f7f3ea', 'top');
  },
  floor_mirror(k) {
    const W = k.W, H = k.H;
    k.box(-W / 2, 0, 0, W / 2, H - W / 2, k.D * 0.5, '#efe6d6');
    k.blob(0, H - W / 2, k.D * 0.25, W / 2, W / 2, k.D * 0.25, '#efe6d6');
    k.box(-W / 2 + 0.06, 0.08, k.D * 0.5, W / 2 - 0.06, H - W / 2, k.D * 0.6, '#c3d2d8', 'small');
    k.blob(0, H - W / 2, k.D * 0.5, W / 2 - 0.06, W / 2 - 0.06, k.D * 0.1, '#c3d2d8', 'small');
  },
  cabinet(k) {
    if (k.t.id === 'tv_sub') {
      k.box(-k.hw, 0, 0, k.hw, k.H, k.D, PAL.blackSoft);
      k.dcyl(0, k.H * 0.55, k.D, k.D + 0.01, Math.min(k.hw, k.H / 2) * 0.7, '#17181a', 'small');
      return;
    }
    k.box(-k.hw, 0.05, 0, k.hw, k.H, k.D, PAL.shelfWhite);
    k.box(-k.hw + 0.02, 0, 0.02, k.hw - 0.02, 0.05, k.D - 0.02, '#d8d6d0', 'small');
    doors(k, -k.hw, k.hw, 0.06, k.H - 0.01, k.D, 2, '#f7f6f2');
  },
  basket(k) {
    const r = Math.min(k.W, k.D) / 2;
    k.cyl(0, k.D / 2, r * 0.85, 0, k.H - 0.03, '#c3a173', 'solid', 12, r);
    k.cyl(0, k.D / 2, r, k.H - 0.03, k.H, '#9c7c52', 'small', 12);
    k.blob(0, k.H - 0.05, k.D / 2, r * 0.75, 0.05, r * 0.75, '#e6e1d8', 'small');
  },
  tub(k) {
    k.box(-k.hw + 0.02, 0, 0.02, k.hw - 0.02, k.H - 0.05, k.D - 0.02, PAL.tubClear);
    k.box(-k.hw, k.H - 0.05, 0, k.hw, k.H, k.D, PAL.tubGrey, 'small');
  },
  beanbag(k) {
    const c = k.t.id === 'entry_beanbag' ? PAL.beanbag : PAL.beanbagGrey;
    k.blob(0, k.H * 0.45, k.D / 2, k.hw * 0.98, k.H * 0.45, k.D / 2 * 0.98, c, 'solid', 2);
    k.blob(0, k.H * 0.8, k.D / 2, k.hw * 0.6, k.H * 0.2, k.D / 2 * 0.6, c, 'small', 1);
  },
  robe_bay(k) {
    const W = k.W, D = k.D, H = k.H, E = k.t.id === 'wir_robe_emily', c = PAL.shelfWhite, T = 0.018;
    const cloth = E ? ['#efe4d0', '#e4b7b0', '#a9b79a', '#26272a', '#c49a6c', '#f4f3ef', '#b56576']
      : ['#2f3e5a', '#8a8f96', '#e9e8e3', '#6b7046', '#26272a', '#a9c1d9', '#7a4e3a'];
    k.box(-W / 2 + T, 0, -HAIR, W / 2 - T, H - HAIR, 0.012, '#e9e7e2');
    for (const u of [-W / 2 + HAIR, W / 2 - T]) k.box(u, 0, -HAIR, u + T - HAIR, H - HAIR, D, c);
    k.box(-W / 2 + T, 1.6, 0.012, W / 2 - T, 1.62, D * 0.5, c, 'small');
    const boxes = E ? ['#d9cbb3', '#efe9de', '#d9cbb3'] : ['#b9b2a8', '#d9cbb3', '#b9b2a8'];
    const bw = (W - 2 * T - 0.08) / 3;
    boxes.forEach((bc, i) => { const u0 = -W / 2 + T + 0.02 + i * (bw + 0.02); k.box(u0, 1.62, 0.03, u0 + bw, 1.62 + 0.2 - (i % 2) * 0.04, D * 0.5 - 0.02, bc, 'small'); });
    const m = -W / 2 + W * 0.6;
    k.box(m, 0, 0.012, m + T, 1.6, D, c);
    k.hcyl(-W / 2 + T, m, 1.5, D / 2, 0.012, PAL.chrome, 'small');
    let i = 0;
    for (let u = -W / 2 + T + 0.04; u < m - 0.02; u += 0.045, i++) {
      const long = E && i % 3 === 1, y0 = long ? 0.45 : 0.9 + 0.05 * (i % 2), col = pick(cloth, i * 3 + (i >> 1));
      k.box(u - 0.014, y0, D / 2 - 0.2, u + 0.014, 1.46, D / 2 + 0.2, col, 'small');
      k.limb(u, 1.46, D / 2, u, 1.51, D / 2, 0.004, PAL.chrome, 'small', 3);
    }
    k.box(-W / 2 + T + 0.04, 0, 0.1, -W / 2 + T + 0.36, 0.3, D - 0.08, E ? '#d9cbb3' : '#8a8f96', 'small');
    k.box(m + T, 0, 0.012, W / 2 - T, 0.6, D - 0.012, c);
    doors(k, m + T, W / 2 - T, 0.02, 0.6, D - 0.012, 3, c, PAL.handle, { rows: true });
    const su = m + T + 0.02, sw = W / 2 - T - 0.02 - su;
    [0.6, 0.94, 1.28].forEach((y, j) => {
      if (j) k.box(m + T, y, 0.012, W / 2 - T, y + 0.018, D, c, 'small');
      for (let s = 0; s < 2; s++) {
        const u0 = su + s * sw / 2 + 0.01, n = 3 + ((j + s) % 2);
        for (let f = 0; f < n; f++) k.box(u0, y + 0.018 + f * 0.04, 0.08, u0 + sw / 2 - 0.03, y + 0.052 + f * 0.04, D - 0.06, pick(cloth, j * 2 + s + f), 'small');
      }
    });
  },
  stool(k) {
    const r = Math.min(k.W, k.D) / 2, c = k.D / 2, H = k.H;
    for (const [du, dv] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.limb(du * r * 0.55, 0, c + dv * r * 0.55, du * r * 0.7, H - 0.1, c + dv * r * 0.7, 0.012, '#c9a24c', 'small', 5);
    k.cyl(0, c, r * 0.95, H - 0.1, H - 0.03, '#d9a3a6', 'solid', 18, r);
    k.blob(0, H - 0.04, c, r * 0.95, 0.035, r * 0.95, '#e0adb0', 'solid', 2);
    k.blob(0, H - 0.008, c, 0.015, 0.008, 0.015, '#b98589', 'small', 0);
  },
  office_chair(k) {
    const W = k.W, D = k.D, c = D / 2, mesh = '#232427', frame = '#151517';
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * Math.PI / 5, r = Math.min(W, D) / 2 - 0.03;
      k.limb(0, 0.06, c, Math.sin(a) * r, 0.05, c + Math.cos(a) * r, 0.014, frame, 'small', 4);
      k.blob(Math.sin(a) * r, 0.025, c + Math.cos(a) * r, 0.025, 0.025, 0.025, frame, 'small', 0);
    }
    k.cyl(0, c, 0.025, 0.06, 0.42, '#3a3b3e', 'solid', 8);
    k.box(-0.24, 0.42, c - 0.22, 0.24, 0.5, c + 0.24, mesh);
    k.box(-0.22, 0.55, 0.03, 0.22, H_CHAIR - HAIR, 0.07, mesh);
    k.box(-0.23, 0.55, 0.02, 0.23, 0.57, 0.08, frame, 'small');
    k.box(-0.23, H_CHAIR - 0.02, 0.02, 0.23, H_CHAIR, 0.08, frame, 'small');
    k.limb(0, 0.42, c - 0.22, 0, 0.6, 0.06, 0.02, frame, 'small', 5);
    for (const s of [-1, 1]) {
      k.box(s * 0.25 - 0.02, 0.45, c - 0.05, s * 0.25 + 0.02, 0.66, c + 0.0, frame, 'small');
      k.box(s * 0.25 - 0.03, 0.66, c - 0.15, s * 0.25 + 0.03, 0.69, c + 0.1, frame, 'small');
    }
  },
  pillar(k) {
    k.box(-k.hw, 0, 0, k.hw, k.H, k.D, PAL.wall);
    k.box(-k.hw - 0.01, 0, -0.01, k.hw + 0.01, 0.08, k.D + 0.01 - HAIR, PAL.skirting, 'small');
    if (k.t.id === 'kitchen_nib') k.box(-k.hw - 0.01, k.H - 0.03, -0.01, k.hw + 0.01, k.H + HAIR, k.D + 0.01 - HAIR, PAL.stoneDark, 'small');
  },
  shower(k) {
    const W = k.W, D = k.D, b = SHOWER_BACK[k.t.id] || 0, ens = k.t.id === 'ens_shower', tile = ens ? PAL.marbleLight : PAL.marbleDark;
    const grout = ens ? '#c9bfb0' : '#2b201b', vein = ens ? '#b9ad9b' : PAL.marbleVein;
    k.box(-W / 2, 0, b, W / 2, 0.04, D, PAL.porcelain, 'small');
    k.box(-W / 2 + 0.06, 0.04, b + 0.06, W / 2 - 0.06, 0.045, D - 0.06, '#e3e6e7', 'small');
    k.box(-0.1, 0.045, (b + D) / 2 - 0.03, 0.1, 0.05, (b + D) / 2 + 0.03, PAL.chrome, 'small');
    k.box(-W / 2, 0.04, b, W / 2, 2.05, b + 0.006, tile, 'wall');
    for (const y of [0.64, 1.24, 1.84]) k.box(-W / 2, y, b + 0.006, W / 2, y + 0.005, b + 0.008, grout, 'wall');
    for (let r = 0; r < 4; r++) for (let u = -W / 2 + (r % 2 ? 0.15 : 0.3); u < W / 2 - 0.05; u += 0.3) {
      const y0 = 0.04 + r * 0.6, y1 = Math.min(2.05, y0 + 0.6);
      k.box(u - 0.0025, y0, b + 0.006, u + 0.0025, y1, b + 0.008, grout, 'wall');
    }
    for (const [u, y, du, dy] of [[-0.3, 0.3, 0.22, 0.12], [0.1, 0.9, 0.18, -0.1], [-0.15, 1.5, 0.25, 0.08]]) {
      k.limb(u, y, b + 0.009, u + du, y + dy, b + 0.009, 0.004, vein, 'wall', 4);
    }
    k.box(W / 2 - 0.42, 1.05, b + 0.006 + HAIR, W / 2 - 0.12, 1.07, b + 0.11, PAL.chrome, 'top');
    for (const [u, c, h] of [[-0.37, '#f4f3ef', 0.2], [-0.29, '#8d9396', 0.17], [-0.21, '#a9b79a', 0.22]]) {
      k.cyl(W / 2 + u + 0.05, b + 0.06, 0.028, 1.07, 1.07 + h, c, 'top', 8);
    }
    k.cyl(-W / 2 + 0.15, b + 0.03, 0.012, 0.9, 1.9, PAL.chrome, 'top', 6);
    k.box(-W / 2 + 0.13, 1.45, b + 0.03, -W / 2 + 0.17, 1.47, b + 0.1, PAL.chrome, 'top');
    k.cyl(-W / 2 + 0.15, b + 0.1, 0.022, 1.3, 1.47, PAL.chrome, 'top', 8);
    k.box(-0.012, 2.0, b + HAIR, 0.012, 2.02, b + HEAD_OUT, PAL.chrome, 'top');
    k.cyl(0, b + HEAD_OUT, 0.13, 1.975, 1.99, PAL.chrome, 'top', 20);
    k.cyl(0, b + HEAD_OUT, 0.11, 1.97, 1.975, '#9aa0a3', 'top', 20);
    k.box(W / 2 - 0.012, 0.04, b + 0.02, W / 2, 1.95, D, '#cfe7ef', 'glass');
    k.box(-W / 2 + 0.02, 0.04, D - 0.012, 0.06, 1.95, D, '#cfe7ef', 'glass');
    k.box(-0.06, 0.05, D - 0.032, W / 2 - 0.02, 1.93, D - 0.02, '#cfe7ef', 'glass');
    k.box(W / 2 - 0.1, 0.85, D - 0.045, W / 2 - 0.085, 1.3, D - 0.032, PAL.chrome, 'top');
    k.box(-W / 2, 1.95, D - 0.04, W / 2, 1.98, D, PAL.chrome, 'top');
    k.box(W / 2 - 0.03, 0.04, D - 0.03, W / 2 + HAIR, 1.98, D + HAIR, PAL.chrome, 'top');
  },
  vanity(k) {
    const ens = k.t.id === 'ens_vanity', W = k.W, D = k.D;
    k.box(-W / 2, 0.12, 0, W / 2, k.H - 0.03, D - 0.02, PAL.oak);
    k.box(-W / 2 + 0.03, 0, 0.03, W / 2 - 0.03, 0.12, D - 0.05, '#4a3a30', 'small');
    doors(k, -W / 2, W / 2, 0.13, k.H - 0.04, D - 0.02, W > 0.9 ? 2 : 1, PAL.oakLight, PAL.steel, { rows: true });
    k.box(-W / 2, k.H - 0.03, 0, W / 2, k.H, D, PAL.stoneLight);
    const bu = W > 1 ? -W / 6 : 0, r = Math.min(0.2, D * 0.38);
    k.cyl(bu, D * 0.55, r * 0.6, k.H, k.H + 0.03, ens ? '#3d3d3b' : PAL.porcelain, 'top', 14, r);
    k.cyl(bu, D * 0.55, r, k.H + 0.03, k.H + 0.13, ens ? '#3d3d3b' : PAL.porcelain, 'top', 14, r * 1.05);
    k.cyl(bu, D * 0.55, r * 0.85, k.H + 0.131, k.H + 0.135, '#cfd5d8', 'top', 14);
    k.cyl(bu, 0.06, 0.015, k.H, k.H + 0.28, PAL.chrome, 'top', 6);
    k.box(bu - 0.012, k.H + 0.25, 0.06, bu + 0.012, k.H + 0.28, D * 0.4, PAL.chrome, 'top');
    k.box(-W / 2 + 0.05, 1.05, 0.04 + HAIR, W / 2 - 0.05, 2.0, 0.065, '#bccbd1', 'wall');
    if (!TEETH.has(k.t.id)) return;
    const cu = Math.min(W / 2 - 0.1, bu + r + 0.14);
    k.cyl(cu, 0.12, 0.035, k.H, k.H + 0.1, ens ? '#2f3134' : '#e9e6df', 'top', 10);
    k.limb(cu - 0.01, k.H + 0.06, 0.12, cu - 0.03, k.H + 0.22, 0.11, 0.006, '#4fa3d1', 'top', 4);
    k.limb(cu + 0.01, k.H + 0.06, 0.12, cu + 0.03, k.H + 0.21, 0.13, 0.006, '#e98fae', 'top', 4);
    k.box(cu - 0.09, k.H, 0.2, cu + 0.05, k.H + 0.03, 0.24, '#f4f3ef', 'top');
    k.box(cu + 0.05, k.H, 0.2, cu + 0.075, k.H + 0.03, 0.24, '#c0392b', 'top');
    k.cyl(cu + 0.02, D * 0.65, 0.03, k.H, k.H + 0.13, ens ? '#2f3134' : '#efe9de', 'top', 10);
    k.box(cu + 0.014, k.H + 0.13, D * 0.65 - 0.006, cu + 0.026, k.H + 0.17, D * 0.65 + 0.04, PAL.chrome, 'top');
  },
  toilet(k) {
    const W = k.W, D = k.D, ens = k.t.id === 'ens_toilet';
    k.box(-W / 2 + 0.02, 0.38, 0, W / 2 - 0.02, k.H, 0.18, PAL.porcelain);
    k.box(-0.04, k.H, 0.07, 0.04, k.H + 0.008, 0.11, PAL.chrome, 'small');
    k.cyl(0, 0.36, 0.13, 0, 0.3, PAL.porcelain, 'solid', 14, 0.16);
    k.blob(0, 0.33, D * 0.6, W / 2 - 0.02, 0.08, D * 0.36, PAL.porcelain, 'solid');
    k.blob(0, 0.42, D * 0.58, W / 2 - 0.03, 0.025, D * 0.35, '#ecebe7', 'small');
    if (!ens) return;
    k.box(-W / 2 + 0.03, 0.39, 0.2, W / 2 - 0.03, 0.44, 0.27, '#e4e5e3', 'small');
    k.box(W / 2 - 0.035, 0.4, 0.27, W / 2, 0.47, 0.44, '#d4d7d8', 'small');
    for (const v of [0.31, 0.35, 0.39]) k.box(W / 2 - 0.03, 0.47, v, W / 2 - 0.012, 0.476, v + 0.02, '#4fa3d1', 'small');
    k.limb(W / 2 - 0.05, 0.3, 0.05, W / 2 - 0.03, 0.4, 0.22, 0.008, PAL.chrome, 'small', 4);
    for (const u of [-W / 2 + 0.01, W / 2 - 0.05]) k.box(u, 0, D - 0.16, u + 0.04, 0.17, D - 0.02, '#e9e6df', 'small');
    k.box(-W / 2 + 0.01, 0.17, D - 0.16, W / 2 - 0.01, 0.2, D - 0.02, '#e9e6df', 'small');
    k.box(-W / 2 + 0.02, 1.58, 0.04 + HAIR, W / 2 - 0.02, 1.6, 0.17, PAL.shelfWhite, 'wall');
    k.cyl(-0.09, 0.1, 0.045, 1.6, 1.68, '#efe9de', 'wall', 10);
    k.blob(-0.09, 1.73, 0.1, 0.06, 0.06, 0.05, PAL.plantLeaf, 'wall');
    k.cyl(0.08, 0.1, 0.05, 1.6, 1.71, '#f7f6f3', 'wall', 12);
  },
  side_table(k) {
    const r = Math.min(k.W, k.D) / 2;
    if (k.t.id === 'living_side_table') {
      k.cyl(0, k.D / 2, r, k.H - 0.025, k.H, PAL.black, 'solid', 18);
      k.cyl(0, k.D / 2, r * 0.9, 0.22, 0.24, PAL.black, 'small', 18);
      for (let i = 0; i < 3; i++) { const a = i * 2.09; k.cyl(Math.cos(a) * r * 0.8, k.D / 2 + Math.sin(a) * r * 0.8, 0.012, 0, k.H - 0.025, PAL.black, 'small', 6); }
      k.box(-0.12, k.H, k.D / 2 - 0.08, 0.1, k.H + 0.05, k.D / 2 + 0.08, '#c9a24b', 'top');
      return;
    }
    if (k.t.id === 'living_ctable') {
      k.cyl(0, k.D / 2, r * 0.95, k.H - 0.03, k.H, PAL.paleTimber, 'solid', 18);
      k.cyl(0, k.D / 2, 0.02, 0.02, k.H - 0.03, PAL.paleTimber, 'small', 8);
      k.cyl(0, k.D / 2, r * 0.6, 0, 0.02, PAL.paleTimber, 'small', 14);
      return;
    }
    if (k.t.id === 'side_table_1') {
      const e = 0.018, top = 0.03, c = PAL.tableWhite;
      k.box(-k.hw, k.H - top, 0, k.hw, k.H, k.D, c);
      for (const u of [-k.hw + e, k.hw - e]) for (const v of [e, k.D - e]) k.box(u - e, 0, v - e, u + e, k.H - top, v + e, c, 'small');
      for (const v of [e, k.D - e]) k.box(-k.hw, 0, v - e, k.hw, 2 * e, v + e, c, 'small');
      for (const u of [-k.hw + e, k.hw - e]) k.box(u - e, 0, e, u + e, 2 * e, k.D - e, c, 'small');
      k.box(-0.1, k.H, k.D * 0.3, 0.08, k.H + 0.03, k.D * 0.3 + 0.12, '#3d7fc1', 'top');
      k.box(0.04, k.H, k.D * 0.55, 0.15, k.H + 0.1, k.D * 0.55 + 0.06, '#2f5f9e', 'top');
      return;
    }
    const L = 0.035, T = 0.04, c = '#b48a5e';
    k.box(-k.hw, k.H - T, 0, k.hw, k.H, k.D, c);
    for (const u of [-k.hw + L, k.hw - L]) for (const v of [L, k.D - L]) k.box(u - L, 0, v - L, u + L, k.H - T, v + L, c);
  },
  cube_shelf(k) {
    const W = k.W, D = k.D, H = k.H, t = 0.018, cols = Math.max(1, Math.round(W / 0.38)), rows = 2;
    k.box(-W / 2, 0, 0, W / 2, t, D, PAL.shelfWhite).box(-W / 2, H - t, 0, W / 2, H, D, PAL.shelfWhite);
    k.box(-W / 2, 0, 0, W / 2, H, 0.01, PAL.shelfWhite);
    for (let i = 0; i <= cols; i++) { const u = -W / 2 + i * (W - t) / cols; k.box(u, 0, 0, u + t, H, D, PAL.shelfWhite); }
    k.box(-W / 2, H / 2 - t / 2, 0, W / 2, H / 2 + t / 2, D, PAL.shelfWhite, 'small');
    const cw = (W - t) / cols, ch = H / 2 - t * 1.5;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u0 = -W / 2 + t + c * cw, y0 = t + r * (H / 2), n = (r * cols + c) % 3;
      if (n === 2) { k.box(u0 + 0.02, y0, 0.03, u0 + cw - 0.04, y0 + ch * 0.85, D - 0.02, '#77797c', 'small'); continue; }
      for (let i = 0, u = u0 + 0.01; u < u0 + cw - 0.06; i++) {
        const bw = 0.025 + ((i * 7 + c) % 3) * 0.008, bh = ch * (0.7 + ((i * 5 + r) % 4) * 0.06);
        k.box(u, y0, 0.05, u + bw, y0 + bh, D - 0.04, pick(SPINES, i + c * 3 + r), 'small');
        u += bw + 0.003;
      }
    }
    for (let c = 0; c < cols; c++) {
      const u = -W / 2 + (c + 0.5) * cw;
      if (c % 2) k.box(u - 0.07, H, D * 0.4, u + 0.07, H + 0.17, D * 0.5, '#e9e4d8', 'top');
      else { k.cyl(u, D / 2, 0.04, H, H + 0.15, '#c9603f', 'top', 8); k.blob(u, H + 0.2, D / 2, 0.09, 0.07, 0.09, '#d97ca0', 'top'); }
    }
  },
  floor_lamp(k) {
    const c = k.D / 2, H = k.H;
    k.cyl(0, c, 0.12, 0, 0.025, PAL.blackSoft, 'small', 14);
    k.cyl(0, c, 0.012, 0.025, H - 0.25, '#b49a62', 'small', 6);
    k.box(-0.012, H - 0.27, c - 0.012, 0.09, H - 0.24, c + 0.012, '#b49a62', 'small');
    k.cyl(0.03, c, 0.12, H - 0.25, H - 0.02, '#f6f2e6', 'solid', 14, 0.05);
  },
  indoor_plant(k) {
    const r = Math.min(k.W, k.D) / 2, H = k.H, pot = Math.min(0.35, H * 0.3), c = k.D / 2;
    k.cyl(0, c, r * 0.55, 0, pot, k.t.id === 'living_plant' ? PAL.potDark : PAL.pot, 'solid', 12, r * 0.7);
    k.cyl(0, c, r * 0.62, pot - 0.02, pot + HAIR, PAL.soil, 'small', 12);
    k.cyl(0, c, 0.02, pot, H * 0.8, '#5b4a37', 'small', 5);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4, y = pot + (H - pot) * (0.3 + 0.1 * i), rr = r * (0.55 - 0.03 * i);
      k.blob(Math.cos(a) * rr * 0.6, Math.min(y, H - 0.12), c + Math.sin(a) * rr * 0.6, rr * 0.7, 0.11, rr * 0.7, i % 2 ? PAL.plantLeaf : PAL.plantLeaf2, 'solid');
    }
  },
  stick_vacuum(k) {
    const c = k.D / 2;
    k.box(-0.06, 0, c - 0.08, 0.06, 0.03, c + 0.08, '#9fa3a6', 'small');
    k.cyl(0, c, 0.014, 0.03, 0.95, '#8c9095', 'small', 6);
    k.cyl(0, c + 0.03, 0.05, 0.85, 1.12, PAL.purple, 'solid', 10);
    k.cyl(0, c + 0.03, 0.04, 1.12, 1.2, '#c9a03c', 'small', 10);
  },
  tv(k) {
    const W = k.W, D = k.D, S = TV_SCREEN;
    k.box(-W / 2 + 0.03, 0.06, 0, W / 2 - 0.03, 0.44, D, '#26272a');
    legs(k, 0.06, 0.014, PAL.black, 0.06);
    doors(k, -W / 2 + 0.03, W / 2 - 0.03, 0.07, 0.43, D, 3, '#2e2f33', '#5a5c60', { bar: false });
    k.box(-0.18, 0.44, 0.02, 0.18, 0.46, 0.18, PAL.black, 'small');
    k.box(-0.03, 0.46, 0.02, 0.03, S.y0 + 0.05, 0.05, PAL.black, 'small');
    k.box(-S.w / 2 - 0.02, S.y0 - 0.02, 0.025, S.w / 2 + 0.02, S.y1 + 0.02, S.v - 0.003, '#151618');
    k.box(-S.w / 2, S.y0, S.v - 0.003, S.w / 2, S.y1, S.v, '#0c0d0e', 'small');
    k.box(-0.45, 0.46, D - 0.12, 0.45, 0.53, D - 0.04, PAL.blackSoft, 'small');
  },
  wardrobe(k) {
    const timber = k.t.id === 'laundry_tall', c = timber ? PAL.oak : PAL.shelfWhite, front = timber ? PAL.oakLight : '#f7f6f2';
    k.box(-k.hw + HAIR, 0, -HAIR, k.hw - HAIR, k.H, k.D - 0.015, c);
    k.box(-k.hw + 0.01, 0, k.D - 0.03, k.hw - 0.01, 0.07, k.D - 0.015 + HAIR, timber ? '#5f4a3b' : PAL.skirting, 'small');
    doors(k, -k.hw, k.hw, 0.07, k.H - 0.01, k.D - 0.015, Math.max(1, Math.round(k.W / 0.6)), front, PAL.steel);
  },
  mat(k) {
    const id = k.t.id;
    if (id === 'door_turf') {
      const e = 0.025, y = 0.016, c = '#3f7a32';
      k.box(-k.hw, 0, 0, k.hw, y, e, c, 'small').box(-k.hw, 0, k.D - e, k.hw, y, k.D, c, 'small')
        .box(-k.hw, 0, e, -k.hw + e, y, k.D - e, c, 'small').box(k.hw - e, 0, e, k.hw, y, k.D - e, c, 'small');
      for (const [u, v, a, col] of [[-0.2, 0.2, 0.3, '#f1efe9'], [0.15, 0.55, -0.4, '#232426'], [-0.1, 1.0, 1.2, '#8b7458']]) shoePair(k, u, v, a, col);
      return;
    }
    if (id === 'front_path') {
      for (let v = 0.1, i = 0; v < k.D - 0.1; v += 0.23, i++) for (const s of [-1, 1]) {
        const u = s * (k.hw + 0.01 - 0.03 * (i % 2)), h = 0.06 + 0.05 * ((i * 7 + (s > 0)) % 3) / 2;
        k.limb(u, 0, v, u + s * 0.03, h, v + 0.02, 0.025, i % 3 ? PAL.dryGrass : '#9fa25e', 'top', 3, 0.004);
      }
      return;
    }
    const c = { yoga_mat_1: PAL.yogaMat, yoga_mat_2: PAL.yogaMat, study_mat: PAL.mint }[id] || '#d4cdbf';
    k.box(-k.hw, 0, 0, k.hw, 0.008, k.D, c, 'small');
  },
  ball(k) { k.blob(0, k.H / 2, k.D / 2, k.hw, k.H / 2, k.D / 2, PAL.pink, 'solid', 2); },
  desk(k) {
    const E = k.t.id === 'bed2_desk', top = E ? '#f4f3ef' : '#c3a37d', legs = E ? '#e6e5e0' : PAL.black, H = k.H;
    k.box(-k.hw, H - 0.03, 0, k.hw, H, k.D, top);
    for (const u of [-k.hw + 0.04, k.hw - 0.04]) for (const v of [0.04, k.D - 0.04]) k.box(u - 0.02, 0, v - 0.02, u + 0.02, H - 0.03, v + 0.02, legs, 'small');
    if (!E) {
      k.box(-0.17, H, k.D * 0.3, 0.17, H + 0.015, k.D * 0.3 + 0.24, '#9ea3a8', 'top');
      k.box(-0.17, H + 0.015, k.D * 0.3, 0.17, H + 0.23, k.D * 0.3 + 0.015, '#9ea3a8', 'top');
      return;
    }
    k.box(-0.12, H, 0.1, 0.12, H + 0.012, 0.26, '#2a2b2e', 'top');
    k.box(-0.025, H + 0.012, 0.12, 0.025, H + 0.2, 0.15, '#2a2b2e', 'top');
    k.box(-0.31, H + 0.12, 0.15, 0.31, H + 0.48, 0.18, '#111214', 'top');
    k.box(-0.29, H + 0.14, 0.181, 0.29, H + 0.46, 0.183, '#1d2a36', 'top');
    k.box(-0.21, H, 0.42, 0.21, H + 0.02, 0.55, '#e9e8e3', 'top');
    k.blob(0.3, H + 0.012, 0.5, 0.03, 0.012, 0.05, '#e9e8e3', 'top', 1);
    k.box(-k.hw + 0.08, H, 0.15, -k.hw + 0.4, H + 0.02, 0.38, '#9ea3a8', 'top');
  },
  standing_desk(k) {
    const W = k.W, D = k.D, H = k.H;
    k.box(-W / 2, H - 0.03, 0, W / 2, H, D, '#232326');
    for (const u of [-W / 2 + 0.1, W / 2 - 0.1]) {
      k.box(u - 0.035, 0, 0.05, u + 0.035, 0.03, D - 0.05, PAL.black, 'small');
      k.box(u - 0.03, 0.03, D / 2 - 0.04, u + 0.03, H - 0.03, D / 2 + 0.03, PAL.black);
    }
    k.box(-W / 2 + 0.1, H - 0.1, D / 2 - 0.02, W / 2 - 0.1, H - 0.05, D / 2 + 0.02, PAL.black, 'small');
    k.cyl(0, 0.06, 0.015, H, H + 0.42, '#2a2b2e', 'top', 6);
    k.box(-0.015, H + 0.4, 0.06, 0.015, H + 0.43, 0.14, '#2a2b2e', 'top');
    k.box(-0.33, H + 0.24, 0.14, 0.33, H + 0.62, 0.16, '#111214', 'top');
    k.box(-0.15, H, D * 0.55, 0.15, H + 0.012, D * 0.55 + 0.21, '#9ea3a8', 'top');
    k.box(-0.15, H + 0.012, D * 0.55, 0.15, H + 0.2, D * 0.55 + 0.012, '#9ea3a8', 'top');
  },
  washer(k) { washerParts(k); },
  bench(k) {
    const laundry = k.t.id === 'trough', W = k.W, D = k.D, H = k.H;
    const front = laundry ? PAL.oak : k.t.id === 'bench_l' ? PAL.gloss : PAL.oakLight;
    k.box(-W / 2, 0.1, -HAIR, W / 2, H - 0.03, D - 0.03, laundry ? PAL.oak : '#e9e7e2');
    k.box(-W / 2, 0, -HAIR, W / 2, 0.1, D - 0.07, '#3a3634', 'small');
    const n = Math.max(1, Math.round(W / 0.5));
    doors(k, -W / 2, W / 2, 0.11, H - 0.04, D - 0.03, k.t.id === 'bench_r' || k.t.id === 'bench_e' ? 3 : n, front, PAL.steel,
      { rows: k.t.id === 'bench_r' || k.t.id === 'bench_e' });
    k.box(-W / 2, H - 0.03, -HAIR, W / 2, H, D, laundry ? PAL.stoneLight : PAL.stoneDark);
    if (laundry) {
      k.box(-0.22, H - 0.002, 0.12, 0.22, H + 0.004, D - 0.1, PAL.steel, 'small');
      k.box(-0.19, H - 0.001, 0.15, 0.19, H + 0.005, D - 0.13, '#7c8286', 'small');
      k.cyl(0, 0.07, 0.015, H, H + 0.3, PAL.chrome, 'top', 6);
      k.box(-0.012, H + 0.27, 0.07, 0.012, H + 0.3, 0.25, PAL.chrome, 'top');
    }
  },
  island(k) {
    const W = k.W, D = k.D, H = k.H;
    k.box(-W / 2, 0.08, 0.25, W / 2, H - 0.04, D, PAL.wenge);
    k.box(-W / 2 + 0.02, 0, 0.27, W / 2 - 0.02, 0.08, D - 0.05, '#1f1916', 'small');
    doors(k, -W / 2, W / 2, 0.09, H - 0.04, D, 3, '#43342b', '#6d6f72');
    k.box(-W / 2, H - 0.04, 0, W / 2, H, D, PAL.stoneDark);
    k.box(-0.35, H - 0.005, D * 0.45, 0.15, H + 0.002, D * 0.8, PAL.steel, 'small');
    k.box(-0.32, H - 0.004, D * 0.48, 0.12, H + 0.003, D * 0.77, '#6f7579', 'small');
    const [su, sv, sy] = ISLAND_SPOUT;
    k.cyl(0.24, D * sv, 0.016, H, H + sy + 0.03, PAL.chrome, 'top', 8);
    k.box(su, H + sy, D * sv - 0.012, 0.25, H + sy + 0.03, D * sv + 0.012, PAL.chrome, 'top');
    k.blob(-0.5, H + 0.05, D * 0.35, 0.13, 0.05, 0.13, '#e6e2da', 'top');
    for (const [u, c] of [[-0.55, '#e0b52c'], [-0.47, '#c5402e'], [-0.5, '#7aa33c']]) k.blob(u, H + 0.1, D * 0.35 + (u + 0.5) * 0.5, 0.04, 0.04, 0.04, c, 'top');
  },
  dishwasher(k) {
    const W = k.W, D = k.D, H = k.H;
    k.box(-W / 2, 0, 0.25, W / 2, H - 0.04, D - 0.02, PAL.steel);
    k.box(-W / 2 + 0.01, H - 0.12, D - 0.02, W / 2 - 0.01, H - 0.05, D - 0.005, '#3c3f42', 'small');
    k.box(-W / 2 + 0.08, H - 0.17, D - 0.005, W / 2 - 0.08, H - 0.15, D + 0.01, PAL.chrome, 'small');
    k.box(-W / 2, H - 0.04, 0, W / 2, H, D, PAL.stoneDark);
  },
  fridge(k) { fridgeInside(k); fridgeFront(k); },
  fridge_white(k) { fridgeParts(k, PAL.fridgeWhite, '#c9cac6'); },
  oven(k) {
    const W = k.W, D = k.D, H = k.H;
    k.box(-W / 2, 0, 0, W / 2, H - 0.03, D - 0.02, PAL.steel);
    k.box(-W / 2, H - 0.03, 0, W / 2, H, D - 0.02, PAL.hob);
    for (const [u, v, r] of [[-0.25, 0.2, 0.06], [0.25, 0.2, 0.06], [-0.25, 0.45, 0.05], [0.25, 0.45, 0.05], [0, 0.32, 0.08]]) {
      k.cyl(u * W / 0.9, v * D / 0.62, r, H, H + 0.012, '#3a3c3f', 'small', 12);
      k.cyl(u * W / 0.9, v * D / 0.62, r * 0.45, H + 0.012, H + 0.02, '#111', 'small', 10);
    }
    k.box(-W / 2 + 0.01, H - 0.12, D - 0.02, W / 2 - 0.01, H - 0.04, D - 0.005, '#c3c7ca', 'small');
    for (let i = 0; i < 6; i++) k.dcyl(-W / 2 + 0.1 + i * (W - 0.2) / 5, H - 0.08, D - 0.005, D + 0.02, 0.018, '#2b2c2e', 'small', 8);
    k.box(-W / 2 + 0.05, 0.2, D - 0.02, W / 2 - 0.05, H - 0.17, D - 0.006, PAL.ovenGlass, 'small');
    k.box(-W / 2 + 0.08, H - 0.2, D - 0.006, W / 2 - 0.08, H - 0.18, D + 0.02, PAL.chrome, 'small');
    k.box(-W / 2 + 0.05, 0.03, D - 0.02, W / 2 - 0.05, 0.17, D - 0.008, '#b4b9bc', 'small');
    const A = smokeAlarm, [ar, ad] = TUNE.things.stove.look.alarm, av = D / 2 + A.out;
    k.cyl(0, av, ar, A.h, A.h + ad, '#f4f4f0', 'top', 18, ar * 0.9);
    k.cyl(0, av, ar * 0.3, A.h - 0.004, A.h, '#cfd2d4', 'top', 12);
  },
  round_table(k) {
    const r = Math.min(k.W, k.D) / 2, c = k.D / 2, H = k.H;
    k.cyl(0, c, r, H - 0.035, H, '#d9c3a2', 'solid', 28);
    k.cyl(0, c, r * 0.97, H - 0.05, H - 0.035, '#c7ad87', 'small', 28);
    k.cyl(0, c, 0.07, 0.04, H - 0.05, '#2b2c2e', 'solid', 10, 0.05);
    k.cyl(0, c, 0.3, 0, 0.04, '#2b2c2e', 'small', 18, 0.26);
  },
  oak_table(k) {
    const W = k.W, D = k.D, H = k.H, T = 0.05;
    const top = roundedShape([[-W / 2, -D * 0.41], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D * 0.41]], [0.22, 0.14, 0.14, 0.22]);
    const g = new THREE.ExtrudeGeometry(top, { depth: T - 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.012, bevelSegments: 2, curveSegments: 8 });
    k.geo(g.rotateX(Math.PI / 2).translate(0, H - 0.008, D / 2), OAK.top);
    const base = new THREE.CylinderGeometry(0.21, 0.31, H - T, 36, 4).scale(2.2, 1, 1), p = base.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), q = 1 + 0.05 * Math.cos(6 * Math.atan2(z, x / 2.2));
      p.setXYZ(i, x * q, p.getY(i), z * q);
    }
    base.computeVertexNormals();
    k.geo(base.translate(0, (H - T) / 2, D / 2), OAK.base);
  },
  x_bench(k) {
    const W = k.W, D = k.D, H = k.H, e = W / 2 - 0.14;
    k.box(-W / 2, H - 0.04, 0, W / 2, H, D, OAK.bench);
    k.box(-W / 2 + 0.01, H - 0.07, 0.015, W / 2 - 0.01, H - 0.04, D - 0.015, OAK.benchEdge, 'small');
    for (const u of [-e, e]) {
      k.limb(u, 0, 0.03, u, H - 0.07, D - 0.03, 0.026, OAK.bench);
      k.limb(u, 0, D - 0.03, u, H - 0.07, 0.03, 0.026, OAK.bench);
    }
    k.limb(-e, 0.2, D / 2, e, 0.2, D / 2, 0.02, OAK.benchEdge, 'small');
  },
  bar_stool(k) {
    const r = Math.min(k.W, k.D) / 2, c = k.D / 2, H = k.H;
    k.cyl(0, c, r * 0.95, H - 0.05, H, '#2b2b2d', 'solid', 14);
    for (const [du, dv] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box(du * r * 0.6 - 0.012, 0, c + dv * r * 0.6 - 0.012, du * r * 0.6 + 0.012, H - 0.05, c + dv * r * 0.6 + 0.012, '#1d1d1f', 'small');
    k.box(-r * 0.65, 0.22, c - r * 0.65, r * 0.65, 0.24, c + r * 0.65, '#1d1d1f', 'small');
  },
  shoe_bench(k) {
    const W = k.W, D = k.D, H = k.H;
    k.box(-W / 2, 0, 0, W / 2, 0.02, D, PAL.shelfWhite);
    for (const u of [-W / 2, W / 2 - 0.02]) k.box(u, 0, 0, u + 0.02, H - 0.06, D, PAL.shelfWhite);
    k.box(-W / 2, H - 0.25, 0, W / 2, H - 0.06, D, PAL.shelfWhite);
    k.box(-W / 2 + 0.02, 0.02, 0, W / 2 - 0.02, H - 0.25, 0.02, PAL.shelfWhite, 'small');
    cushion(k, -W / 2, H - 0.06, 0, W / 2, H, D, '#45474a');
    shoes(k, -W / 2 + 0.04, W / 2 - 0.04, 0.02, D, ['#e8e4da', '#3b3d40', '#c9b48e', '#5d6c80']);
  },
  shoe_rack(k) {
    const W = k.W, D = k.D, H = k.H;
    for (const u of [-W / 2 + 0.01 - HAIR, W / 2 - 0.01 + HAIR]) for (const v of [0.01 - HAIR, D - 0.01 + HAIR]) k.box(u - 0.01, 0, v - 0.01, u + 0.01, H + HAIR, v + 0.01, '#26272a', 'small');
    for (const y of [0.05 + HAIR, 0.32, H - 0.02]) k.box(-W / 2, y, 0, W / 2, y + 0.02, D, '#2d2e31');
    shoes(k, -W / 2 + 0.02, W / 2 - 0.02, 0.07, D, ['#d9d4c8', '#2f3033', '#8a6f52']);
    shoes(k, -W / 2 + 0.02, W / 2 - 0.02, 0.34, D, ['#3d4e66', '#e0dcd1']);
  },
  bin(k) {
    const white = k.t.id === 'bin_white', W = k.W, D = k.D, H = k.H;
    k.box(-W / 2 + 0.01, 0, 0.01, W / 2 - 0.01, H - 0.06, D - 0.01, white ? PAL.fridgeWhite : '#232426');
    k.blob(0, H - 0.06, D / 2, W / 2, 0.06, D / 2, white ? '#8b8f92' : '#3a3c3f', 'small');
  },
  wall_unit(k) {
    k.box(-k.hw, WALL_UNIT_UP, 0, k.hw, WALL_UNIT_UP + k.H, k.D, '#e9e9e4');
    k.box(-k.hw - HAIR, WALL_UNIT_UP - HAIR, HAIR, k.hw + HAIR, WALL_UNIT_UP + 0.04, k.D + HAIR, '#c9cac5', 'small');
  },
  chest_freezer(k) {
    k.box(-k.hw, 0.04, 0, k.hw, k.H - 0.08, k.D, PAL.fridgeWhite);
    k.box(-k.hw, 0, 0.03, k.hw, 0.04, k.D - 0.03, '#9a9c9a', 'small');
    k.box(-k.hw, k.H - 0.08, 0, k.hw, k.H, k.D, '#f6f6f3');
    k.box(-0.12, k.H - 0.1, k.D, 0.12, k.H - 0.07, k.D + 0.01, '#9a9c9a', 'small');
  },
  rack(k) {
    const W = k.W, D = k.D, H = k.H, n = 4;
    for (const u of [-W / 2 + 0.02, W / 2 - 0.02]) for (const v of [0.02, D - 0.02]) k.box(u - 0.02, 0, v - 0.02, u + 0.02, H, v + 0.02, PAL.rackBlack);
    for (let i = 0; i < n; i++) {
      const y = 0.08 + i * (H - 0.1) / (n - 1);
      k.box(-W / 2 + HAIR, y - 0.02, HAIR, W / 2 - HAIR, y, D - HAIR, '#3a3c3e', 'small');
      if (i === n - 1) continue;
      let u = -W / 2 + 0.05, j = 0;
      while (u < W / 2 - 0.25) {
        const bw = 0.25 + ((i * 3 + j) % 3) * 0.1, bh = Math.min(0.3, (H - 0.1) / (n - 1) - 0.06) * (0.7 + ((i + j) % 2) * 0.3);
        if (u + bw > W / 2 - 0.04) break;
        const c = [PAL.boxCard, PAL.tubClear, '#c45a2c', PAL.tubGrey, '#e0c23a'][(i * 2 + j) % 5];
        k.box(u, y, 0.05, u + bw, y + bh, D - 0.05, c, i === 0 ? 'solid' : 'small');
        u += bw + 0.05; j++;
      }
    }
  },
  bbq(k) {
    const W = k.W, D = k.D, H = k.H;
    for (const u of [-W / 2 + 0.04, W / 2 - 0.04]) for (const v of [0.05, D - 0.05]) k.box(u - 0.015, 0.05, v - 0.015, u + 0.015, H - 0.35, v + 0.015, '#1f1f1f', 'small');
    k.box(-W / 2 + 0.03, 0.15, 0.04, W / 2 - 0.03, 0.17, D - 0.04, '#2c2c2c', 'small');
    k.box(-W / 2, H - 0.35, 0, W / 2, H - 0.2, D, '#222');
    k.blob(0, H - 0.2, D / 2, W / 2, 0.2, D / 2 - 0.02, '#1a1a1a', 'solid');
    k.hcyl(-W / 2 + 0.03, -W / 2 + 0.06, 0.05, 0.08, 0.05, '#111', 'small', 10);
    k.hcyl(W / 2 - 0.06, W / 2 - 0.03, 0.05, 0.08, 0.05, '#111', 'small', 10);
    k.box(-0.15, H - 0.13, D, 0.15, H - 0.11, D + 0.03, PAL.chrome, 'small');
  },
  car(k) { carParts(k); },
  coffee_machine(k) {
    const y = UP.coffee_machine, W = k.W, D = k.D, H = k.H;
    k.box(-W / 2, y, 0, W / 2, y + 0.05, D, '#2a2a2c', 'small');
    k.box(-W / 2, y + 0.05, 0, W / 2, y + H, D * 0.6, '#2d2d2f', 'small');
    k.box(-W / 2, y + H - 0.1, D * 0.6, W / 2, y + H, D, '#2d2d2f', 'small');
    k.box(-W / 2 + 0.03, y + H - 0.02, 0.02, W / 2 - 0.03, y + H + 0.003, D * 0.55, '#b9bdc0', 'small');
    k.cyl(0, D * 0.8, 0.035, y + H - 0.14, y + H - 0.1, PAL.chrome, 'small', 10);
    k.cyl(0, D * 0.8, 0.03, y + 0.05, y + 0.13, '#f1ede4', 'small', 10);
  },
  microwave(k) {
    const y = UP.microwave, W = k.W, D = k.D, H = k.H;
    k.box(-W / 2, y, 0, W / 2, y + H, D, '#e9e9e6', 'small');
    k.box(-W / 2 + 0.03, y + 0.04, D, -W / 2 + W * 0.7, y + H - 0.04, D + 0.006, '#3b4248', 'small');
    k.box(W / 2 - W * 0.22, y + 0.04, D, W / 2 - 0.03, y + H - 0.04, D + 0.006, '#cfcfcb', 'small');
  },
  treat_jar(k) {
    const y = UP.treat_jar, r = k.W / 2;
    k.cyl(0, k.D / 2, r, y, y + k.H, '#e8c48a', 'small', 12);
    k.cyl(0, k.D / 2, r * 1.05, y + k.H, y + k.H + 0.03, '#c0392b', 'small', 12);
  },
  light_switch(k) { k.box(-k.hw, UP.light_switch, 0, k.hw, UP.light_switch + k.H, k.D, '#f7f7f4', 'small'); },
  chime(k) {
    k.box(-k.hw, UP.chime, 0, k.hw, UP.chime + k.H, k.D, '#f2f2ee', 'small');
    k.dcyl(0, UP.chime + k.H / 2, k.D, k.D + 0.006, 0.015, '#c9c7bf', 'small', 10);
  },
  dog_bowl(k) {
    k.cyl(0, k.D / 2, k.hw * 0.78, 0, k.H, BOWL_BLUE, 'bowl', 16, k.hw);
  },
  loveseat(k) {
    const W = k.W, D = k.D, H = k.H, seat = 0.36, arm = 0.62, back = 0.08, rope = PAL.rope, dark = PAL.metalDark;
    for (const u of [-W / 2 + 0.06, W / 2 - 0.06]) {
      k.limb(u, 0, 0.1, u, seat - 0.04, 0.16, 0.014, dark, 'small', 5);
      k.limb(u, 0, D - 0.06, u, seat - 0.04, D - 0.14, 0.014, dark, 'small', 5);
    }
    k.box(-W / 2 + 0.03, seat - 0.06, 0.06, W / 2 - 0.03, seat - 0.02, D - 0.04, dark, 'small');
    k.box(-W / 2, seat - 0.05, D - 0.05, W / 2, seat, D, rope);
    k.box(-W / 2, H - 0.05, 0, W / 2, H, back, rope);
    for (let i = 0; i <= 12; i++) {
      const u = -W / 2 + 0.04 + (W - 0.08) * i / 12;
      k.limb(u, seat - 0.02, 0.06, u, H - 0.05, back / 2, 0.013, rope, 'small', 4);
    }
    for (const s of [-1, 1]) {
      const u = s * (W / 2 - 0.035);
      k.box(u - 0.035, arm - 0.04, 0, u + 0.035, arm, D - 0.06, rope);
      k.limb(u, arm - 0.02, D - 0.06, u, seat - 0.03, D - 0.02, 0.02, rope, 'small', 5);
      for (let j = 1; j <= 4; j++) k.limb(u, seat - 0.02, j * (D - 0.1) / 5, u, arm - 0.04, j * (D - 0.1) / 5, 0.012, rope, 'small', 4);
    }
    cushion(k, -W / 2 + 0.08, seat - 0.02, 0.1, W / 2 - 0.08, seat + 0.1, D - 0.04, PAL.cushionGrey);
    for (const s of [-1, 1]) {
      const u = s * (W / 4 - 0.02);
      k.blob(u, seat + 0.27, 0.19, W / 4 - 0.06, 0.2, 0.09, PAL.cushionGrey, 'solid');
      k.box(u - 0.004, seat + 0.12, 0.1, u + 0.004, seat + 0.42, 0.28, PAL.cushionSeam, 'small');
    }
  },
  round_chair(k) {
    const W = k.W, D = k.D, H = k.H, dark = PAL.metalDark, c = D / 2 + 0.03;
    for (const s of [-1, 1]) {
      k.box(s * (W / 2 - 0.12) - 0.015, 0, 0.12, s * (W / 2 - 0.12) + 0.015, 0.03, D - 0.08, dark, 'small');
      k.limb(s * (W / 2 - 0.12), 0.02, 0.18, s * (W / 2 - 0.2), 0.3, c - 0.12, 0.015, dark, 'small', 5);
      k.limb(s * (W / 2 - 0.12), 0.02, D - 0.14, s * (W / 2 - 0.2), 0.3, c + 0.12, 0.015, dark, 'small', 5);
    }
    k.blob(0, 0.34, c, W / 2 - 0.08, 0.08, D / 2 - 0.12, PAL.rattan, 'solid', 2);
    k.blob(0, 0.5, 0.2, W / 2 - 0.02, 0.32, 0.13, PAL.rattan, 'solid', 2);
    k.blob(0, 0.45, c + 0.02, W / 2 - 0.12, 0.1, D / 2 - 0.16, PAL.sage, 'solid', 2);
    k.blob(0, 0.58, 0.27, W / 2 - 0.07, 0.26, 0.1, PAL.sage, 'solid', 2);
    for (const [y, v, n] of [[0.53, c - 0.05, 3], [0.53, c + 0.15, 3], [0.66, 0.35, 4], [0.76, 0.33, 3]]) {
      for (let i = 0; i < n; i++) k.blob(((i + 0.5) / n - 0.5) * (W - 0.4), y, v, 0.025, 0.012, 0.025, PAL.sageTuft, 'small', 0);
    }
  },
  a_frame_shelf(k) {
    const W = k.W, D = k.D, H = k.H, wood = PAL.aFrame, r = 0.016;
    for (const u of [-W / 2 + r, W / 2 - r]) {
      k.limb(u, 0, r, u, H, D / 2, r, wood, 'solid', 5);
      k.limb(u, 0, D - r, u, H, D / 2, r, wood, 'solid', 5);
    }
    for (const [y, n] of [[0.22, 0], [0.55, 1], [0.86, 2]]) {
      const half = (D / 2 - r) * (1 - y / H);
      k.box(-W / 2, y - 0.018, D / 2 - half, W / 2, y, D / 2 + half, wood);
      if (n === 0) k.cyl(0.03, D / 2, 0.05, y, y + 0.09, '#b4643c', 'small', 10);
      if (n === 1) { k.cyl(-0.06, D / 2, 0.035, y, y + 0.06, PAL.pot, 'small', 8); k.blob(-0.06, y + 0.09, D / 2, 0.04, 0.04, 0.04, PAL.plantLeaf2, 'small', 0); }
      if (n === 2) {
        k.cyl(0.06, D / 2, 0.03, y, y + 0.05, PAL.pot, 'small', 8); k.blob(0.06, y + 0.08, D / 2, 0.035, 0.035, 0.035, PAL.plantLeaf, 'small', 0);
        k.box(-0.1, y, D / 2 - 0.01, -0.0, y + 0.13, D / 2 + 0.01, '#f2efe6', 'small');
      }
    }
  },
  ...OUTDOOR,
};

function shoePair(k, u, v, a, c) {
  for (const s of [-1, 1]) {
    const cu = u + Math.cos(a) * 0.055 * s, cv = v + Math.sin(a) * 0.055 * s, du = -Math.sin(a) * 0.12, dv = Math.cos(a) * 0.12;
    k.limb(cu - du, 0.04, cv - dv, cu + du, 0.04, cv + dv, 0.04, c, 'top', 5);
  }
}

function shoes(k, u0, u1, y, D, colours) {
  let i = 0;
  for (let u = u0; u + 0.18 <= u1; u += 0.2, i++) {
    const c = colours[i % colours.length];
    for (const s of [0, 0.095]) {
      k.box(u + s, y, D - 0.27, u + s + 0.085, y + 0.07, D - 0.02, c, 'small');
      k.box(u + s - HAIR, y, D - 0.27 - HAIR, u + s + 0.085 + HAIR, y + 0.015, D - 0.02 + HAIR, '#f0eee8', 'small');
    }
  }
}

const LINER = '#f3f7f8', SHELF = '#c9dde2', FOOD = [
  [0, -0.27, 0.2, 0.14, 0.2, 0.14, '#f7f7f2'], [0, -0.27, 0.2, 0.08, 0.25, 0.08, '#3f7fc4'], [0, -0.09, 0.22, 0.1, 0.24, 0.1, '#f0932b'], [0, 0.08, 0.26, 0.17, 0.1, 0.2, '#7bbf6a'], [0, 0.26, 0.24, 0.13, 0.17, 0.13, '#c0392b'],
  [1, -0.24, 0.3, 0.24, 0.07, 0.17, '#d9c7a4'], [1, 0.02, 0.28, 0.18, 0.1, 0.18, '#f5c542'], [1, 0.26, 0.3, 0.17, 0.12, 0.22, '#8fc3e6'], [1, 0.26, 0.3, 0.18, 0.02, 0.23, '#2f6fa8', 0.12],
  [2, -0.2, 0.32, 0.3, 0.02, 0.22, '#ffffff'], [2, -0.28, 0.32, 0.05, 0.05, 0.17, '#c8553d', 0.02], [2, -0.2, 0.32, 0.05, 0.05, 0.17, '#b94a35', 0.02], [2, -0.12, 0.32, 0.05, 0.05, 0.17, '#c8553d', 0.02], [2, 0.18, 0.3, 0.28, 0.16, 0.24, '#5d8f4a'], [2, 0.12, 0.28, 0.1, 0.08, 0.1, '#8cc063', 0.16],
  [3, -0.2, 0.36, 0.34, 0.17, 0.3, '#e8f1f3'], [3, -0.26, 0.38, 0.08, 0.05, 0.12, '#e67e22', 0.17], [3, -0.14, 0.38, 0.09, 0.05, 0.12, '#d35454', 0.17], [3, 0.2, 0.36, 0.34, 0.17, 0.3, '#e8f1f3'], [3, 0.2, 0.38, 0.2, 0.06, 0.16, '#6aa84f', 0.17],
];
const SHELVES = [1.3, 0.95, 0.6, 0.14];
function fridgeInside(k) {
  const hw = k.W / 2, D = k.D - 0.036, H = k.H, T = 0.045, body = PAL.fridge, in0 = -hw + T, in1 = hw - T;
  k.box(-hw, 0.02, 0, hw, H, T, body).box(-hw, 0.02, T, in0, H, D, body).box(in1, 0.02, T, hw, H, D, body).box(in0, H - T, T, in1, H, D, body).box(in0, 0.02, T, in1, 0.1, D, body);
  k.box(-hw + 0.02, 0, 0.02, hw - 0.02, 0.02, D - 0.06, '#4a4c4e', 'small');
  const i = 0.012;
  k.box(in0, 0.1, T, in1, H - T, T + i, LINER, 'small').box(in0, 0.1, T + i, in0 + i, H - T, D - 0.01, LINER, 'small').box(in1 - i, 0.1, T + i, in1, H - T, D - 0.01, LINER, 'small').box(in0 + i, H - T - i, T + i, in1 - i, H - T, D - 0.01, '#ffffff', 'small').box(in0 + i, 0.1, T + i, in1 - i, 0.1 + i, D - 0.01, LINER, 'small');
  for (const y of SHELVES.slice(0, 3)) k.box(in0 + i, y - 0.018, T + i, in1 - i, y, D - 0.1, SHELF, 'small');
  for (const [s, u, v, w, h, d, c, up = 0] of FOOD) { const y = SHELVES[s] + up + 0.002; k.box(u - w / 2, y, v - d / 2 + 0.06, u + w / 2, y + h, v + d / 2 + 0.06, c, 'small'); }
}
export const FRIDGE_FRONT = 5 * 36;
function fridgeFront(k) {
  const hw = k.W / 2, D = k.D, H = k.H, g = 0.004;
  k.box(-hw, 0.03, D - 0.034, -g, H - 0.01, D - 0.02, PAL.fridge, 'small').box(g, 0.03, D - 0.034, hw, H - 0.01, D - 0.02, PAL.fridge, 'small').box(-g, 0.03, D - 0.03, g, H - 0.01, D - 0.024, '#7f8487', 'small');
  for (const s of [-1, 1]) k.box(s * 0.05 - 0.01, H * 0.45, D - 0.022, s * 0.05 + 0.01, H * 0.85, D + 0.025, PAL.chrome, 'small');
}
export function fridgeLeaf(t, side, thick, add) {
  const w = t.d / 2 - 0.004, y0 = 0.03, y1 = t.h - 0.01, bx = (xa, ya, a, xb, yb, b, c) => add(box(xa, ya, side < 0 ? a : -b, xb, yb, side < 0 ? b : -a), c);
  bx(-thick, y0, 0, 0, y1, w, PAL.fridge);
  bx(-thick - 0.028, t.h * 0.45, w - 0.06, -thick, t.h * 0.85, w - 0.04, PAL.chrome);
  bx(0, y0 + 0.05, 0.03, 0.012, y1 - 0.05, w - 0.03, LINER);
  for (const [y, list] of [[1.15, [['#f7f7f2', 0.2], ['#5a8f3c', 0.24], ['#c0392b', 0.17]]], [0.62, [['#2c3e50', 0.26], ['#f5c542', 0.18], ['#8e5a2b', 0.22]]]]) {
    bx(0.012, y - 0.02, 0.04, 0.1, y + 0.05, w - 0.04, SHELF);
    list.forEach(([c, h], j) => bx(0.026, y + 0.05, 0.065 + j * 0.105, 0.09, y + h, 0.135 + j * 0.105, c));
  }
}

function fridgeParts(k, body, seam) {
  const W = k.W, D = k.D, H = k.H;
  k.box(-W / 2, 0.02, 0, W / 2, H, D - 0.02, body);
  k.box(-W / 2 + 0.02, 0, 0.02, W / 2 - 0.02, 0.02, D - 0.06, '#4a4c4e', 'small');
  const split = W > 0.7;
  if (split) {
    k.box(-0.004, 0.03, D - 0.02, 0.004, H - 0.01, D - 0.005, seam, 'small');
    for (const s of [-1, 1]) k.box(s * 0.05 - 0.01, H * 0.45, D - 0.005, s * 0.05 + 0.01, H * 0.85, D + 0.025, PAL.chrome, 'small');
  } else {
    k.box(-W / 2, H * 0.62 - 0.004, D - 0.02, W / 2, H * 0.62 + 0.004, D - 0.005, seam, 'small');
    k.box(W / 2 - 0.06, H * 0.66, D - 0.005, W / 2 - 0.04, H * 0.86, D + 0.025, PAL.chrome, 'small');
    k.box(W / 2 - 0.06, H * 0.4, D - 0.005, W / 2 - 0.04, H * 0.58, D + 0.025, PAL.chrome, 'small');
  }
}

function washerParts(k, layer = 'solid') {
  const W = k.W, D = k.D, H = k.H, sm = layer === 'solid' ? 'small' : layer;
  k.box(-W / 2, 0.02, 0, W / 2, H, D - 0.01, PAL.washer, layer);
  k.box(-W / 2 + 0.02, 0, 0.02, W / 2 - 0.02, 0.02, D - 0.05, '#bdbdbb', sm);
  k.box(-W / 2 + 0.01, H - 0.13, D - 0.01, W / 2 - 0.01, H - 0.02, D, '#e9e9e7', sm);
  k.dcyl(W / 2 - 0.12, H - 0.075, D, D + 0.02, 0.03, '#c9cbcc', sm, 12);
  k.box(-W / 2 + 0.06, H - 0.1, D, -W / 2 + 0.26, H - 0.05, D + 0.004, '#3a3d40', sm);
  const cy = (H - 0.15) / 2 + 0.06, r = Math.min(W * 0.36, cy - 0.05);
  k.dcyl(0, cy, D - 0.01, D + 0.012, r, '#d6d8d9', sm, 22);
  k.dcyl(0, cy, D + 0.012, D + 0.02, r * 0.74, '#4d5257', sm, 22);
  k.ring(0, cy, D + 0.016, r * 0.85, 0.018, '#b9bcbd', sm);
}

export function washerShape(t) {
  const parts = [];
  const k = kitFor({ ...t, x: 0, z: 0 }, (g, c) => parts.push([g, c]));
  washerParts(k, 'solid');
  return parts;
}

function carParts(k) {
  const W = k.W, L = k.D, body = PAL.silverCar;
  const r = 0.31, wy = r, ww = 0.2;
  k.box(-W / 2 + 0.02, 0.22, 0.12, W / 2 - 0.02, 0.72, L - 0.08, body);
  k.box(-W / 2 + 0.06, 0.32, L - 0.08, W / 2 - 0.06, 0.66, L, body);
  k.box(-W / 2 + 0.06, 0.3, 0, W / 2 - 0.06, 0.74, 0.12, body);
  k.box(-W / 2 + 0.05, 0.72, L - 1.05, W / 2 - 0.05, 0.78, L - 0.1, body);
  const c0 = 0.45, c1 = L - 1.15;
  k.box(-W / 2 + 0.14, 0.72, c0, W / 2 - 0.14, 1.28, c1, PAL.carGlass);
  k.box(-W / 2 + 0.2, 1.28, c0 + 0.45, W / 2 - 0.2, k.H, c1 - 0.5, body);
  for (let i = 0; i < 3; i++) {
    const y = 0.72 + i * 0.19;
    k.box(-W / 2 + 0.16, y, c1, W / 2 - 0.16, y + 0.19, c1 + 0.45 - i * 0.15, PAL.carGlass, 'small');
    k.box(-W / 2 + 0.16, y, c0 - 0.3 + i * 0.1, W / 2 - 0.16, y + 0.19, c0, PAL.carGlass, 'small');
  }
  for (const s of [-1, 1]) k.box(s * (W / 2 - 0.135) - 0.006, 0.76, c0 + 0.5, s * (W / 2 - 0.135) + 0.006, 1.22, c1 - 0.5, '#8f959a', 'small');
  for (const v of [0.85, L - 0.95]) for (const s of [-1, 1]) {
    k.hcyl(s * (W / 2 - ww / 2 - 0.02 + HAIR) - ww / 2, s * (W / 2 - ww / 2 - 0.02 + HAIR) + ww / 2, wy, v, r, PAL.tyre, 'solid', 14);
    k.hcyl(s * (W / 2 - 0.02) - 0.01, s * (W / 2 - 0.02) + 0.01, wy, v, r * 0.6, '#9a9fa3', 'small', 12);
  }
  for (const s of [-1, 1]) {
    k.box(s * (W / 2 - 0.25) - 0.17, 0.58, L - 0.005, s * (W / 2 - 0.25) + 0.17, 0.65, L + 0.005, '#e9eef0', 'small');
    k.box(s * (W / 2 - 0.2) - 0.14 + HAIR, 0.6, -0.005, s * (W / 2 - 0.2) + 0.14 - HAIR, 0.7, 0.005, '#b3261e', 'small');
    k.box(s * (W / 2) - 0.03, 0.95, c1 - 0.2, s * (W / 2) + 0.03, 1.02, c1 - 0.08, body, 'small');
  }
  k.box(-0.25, 0.4, -0.005, 0.25, 0.52, 0.005, '#f2f2ef', 'small');
  k.box(-0.25, 0.4, L - 0.005, 0.25, 0.5, L + 0.005, '#f2f2ef', 'small');
  k.box(-W / 2, 0.22, 0.1, W / 2, 0.3, L - 0.05, '#2d3033', 'small');
}
