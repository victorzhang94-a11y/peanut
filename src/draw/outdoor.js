import * as THREE from 'three';
import { PAL } from './palette.js?v=dc17f8a';
import { cushion } from './shapes.js?v=dc17f8a';

export const WATER_Y = -0.045;
export const OUTDOOR_UP = { chlorinator: 0.45, meter_box: 0.35, clothesline: 1.5, letterbox: 0.2 };

const TAU = Math.PI * 2;
const HAIR = 0.003;
function around(n, phase = 0) {
  const out = [];
  for (let i = 0; i < n; i++) out.push([phase + TAU * i / n + 0.35 * Math.sin(i * 7.3 + phase * 3), i]);
  return out;
}

function agave(k, u, v, R, H, layer = 'solid') {
  for (const [a, i] of around(9, 0.2)) {
    k.limb(u, 0.04, v, u + Math.cos(a) * R * 0.95, H * 0.45, v + Math.sin(a) * R * 0.95, 0.05, i % 2 ? PAL.agave : PAL.agaveDark, layer, 4, 0.008);
  }
  for (const [a, i] of around(6, 0.7)) {
    k.limb(u, 0.05, v, u + Math.cos(a) * R * 0.45, H, v + Math.sin(a) * R * 0.45, 0.045, i % 2 ? PAL.agaveDark : PAL.agave, layer, 4, 0.006);
  }
}

function yucca(k, u, v, y0, R, H) {
  const top = y0 + (H - y0) * 0.55;
  k.cyl(u, v, 0.06, y0, top, '#7d6f5c', 'solid', 7, 0.05);
  for (const [a] of around(8, 0.4)) k.limb(u, top - 0.02, v, u + Math.cos(a) * R * 0.45, top - (H - y0) * 0.3, v + Math.sin(a) * R * 0.45, 0.03, PAL.yuccaDry, 'small', 3, 0.006);
  for (const [a, i] of around(11, 0.1)) {
    const r = R * (i % 2 ? 0.95 : 0.6), y = i % 2 ? top + (H - top) * 0.55 : H;
    k.limb(u, top, v, u + Math.cos(a) * r, y, v + Math.sin(a) * r, 0.025, PAL.yucca, 'solid', 3, 0.004);
  }
}

export const OUTDOOR = {
  wheelie_bins(k) {
    const n = 3, slot = k.W / n, H = k.H;
    [PAL.lidRed, PAL.lidYellow, PAL.lidGreen].forEach((lid, i) => {
      const c = -k.hw + slot * (i + 0.5), hw = Math.min(0.29, slot / 2 - 0.05), v0 = 0.03, v1 = Math.min(k.D - 0.02, 0.74);
      k.box(c - hw + 0.035, 0.05, v0 + 0.05, c + hw - 0.035, 0.45, v1 - 0.03, PAL.binBody);
      k.box(c - hw + 0.01, 0.45, v0 + 0.01, c + hw - 0.01, H - 0.07, v1, PAL.binBody);
      k.box(c - hw, H - 0.08, v0, c + hw, H - 0.055, v1 + 0.01, '#283c2e', 'small');
      k.box(c - hw - 0.005, H - 0.055, v0 - 0.01, c + hw + 0.005, H - 0.01, v1 + 0.015, lid, 'small');
      k.box(c - hw + 0.03, H - 0.07, v1 + 0.005, c + hw - 0.03, H - 0.02, v1 + 0.025, lid, 'small');
      k.hcyl(c - hw + 0.04, c + hw - 0.04, H - 0.1, v0 - 0.005, 0.018, '#253629', 'small', 6);
      for (const s of [-1, 1]) k.hcyl(c + s * (hw - 0.06), c + s * (hw + 0.01), 0.1, v0 + 0.06, 0.1, PAL.binWheel, 'small', 10);
    });
  },
  letterbox(k) {
    const y0 = OUTDOOR_UP.letterbox, y1 = y0 + k.H, D = k.D;
    k.box(-k.hw, y0, 0, k.hw, y1, D - 0.012, PAL.render);
    k.box(-k.hw + 0.05, y0, D - 0.012, k.hw - 0.05, y1, D - 0.004, '#bfc3c4', 'small');
    k.box(-k.hw + 0.07, y0 + 0.02, D - 0.004, k.hw - 0.07, y1 - 0.02, D, '#cfd3d4', 'small');
    k.dcyl(0, y0 + 0.06, D, D + 0.012, 0.012, '#8f9496', 'small', 8);
  },
  tree(k) {
    const c = k.D / 2, R = Math.min(k.hw, k.D / 2), H = k.H;
    if (k.t.id.startsWith('frangipani')) {
      let i = 0;
      for (const [a] of around(5, k.t.x)) {
        const mx = Math.cos(a) * R * 0.35, mz = Math.sin(a) * R * 0.35, my = H * 0.62 + 0.06 * (i % 2);
        k.limb(0, 0.95, c, mx, my, c + mz, 0.05, PAL.frangiBark, 'canopy', 5, 0.035);
        for (const s of [-0.45, 0.45]) {
          const b = a + s, r = R * (0.62 + 0.18 * ((i + (s > 0)) % 2)), tx = Math.cos(b) * r, tz = Math.sin(b) * r;
          const ty = H - 0.25 - 0.18 * ((i * 3 + (s > 0)) % 3) / 2;
          k.limb(mx, my, c + mz, tx, ty, c + tz, 0.033, PAL.frangiBark, 'canopy', 5, 0.022);
          for (const [la, j] of around(5, b)) {
            k.limb(tx, ty, c + tz, tx + Math.cos(la) * 0.2, ty + 0.1 + 0.04 * (j % 2), c + tz + Math.sin(la) * 0.2, 0.045, j % 2 ? PAL.frangiLeaf : '#97b84e', 'canopy', 4, 0.02);
          }
          k.blob(tx, ty + 0.08, c + tz, 0.09, 0.05, 0.09, PAL.frangiLeaf, 'canopy', 0);
        }
        i++;
      }
      return;
    }
    k.blob(0, H * 0.62, c, R * 0.95, H * 0.36, R * 0.95, PAL.citrusLeaf, 'canopy', 1);
    k.blob(R * 0.25, H * 0.8, c - R * 0.2, R * 0.6, H * 0.2, R * 0.6, '#4f8a3f', 'canopy', 1);
    k.blob(-R * 0.3, H * 0.55, c + R * 0.25, R * 0.55, H * 0.22, R * 0.55, '#386530', 'canopy', 1);
    for (const [a, i] of around(5, 1.1)) k.blob(Math.cos(a) * R * 0.75, H * (0.5 + 0.08 * (i % 3)), c + Math.sin(a) * R * 0.75, 0.04, 0.04, 0.04, PAL.citrusFruit, 'canopy', 0);
  },
  trunk(k) {
    const c = k.D / 2, frangi = k.t.id.startsWith('frangipani');
    if (frangi) k.cyl(0, c, 0.085, 0, 1.0, PAL.frangiBark, 'solid', 8, 0.06);
    else k.cyl(0, c, 0.035, 0, Math.min(k.H, 0.6), '#6f5a44', 'solid', 6, 0.025);
  },
  plant(k) {
    const c = k.D / 2, R = Math.min(k.hw, k.D / 2) * 0.95;
    if (k.t.id === 'garden_plant_3') {
      yucca(k, 0, c, 0, R, k.H);
      return;
    }
    if (k.t.id === 'pad_plant_2') {
      k.cyl(0, c, R * 0.45, 0, 0.3, '#8e9192', 'solid', 12, R * 0.55);
      k.blob(0, 0.45, c, R * 0.75, 0.22, R * 0.75, PAL.jade, 'solid', 1);
      k.blob(R * 0.3, 0.55, c - R * 0.2, R * 0.45, 0.15, R * 0.45, '#5b8a47', 'small', 1);
      k.blob(-R * 0.3, 0.52, c + R * 0.25, R * 0.4, 0.15, R * 0.4, '#6d4a3a', 'small', 0);
      return;
    }
    agave(k, 0, c, R, k.H);
    k.blob(0, 0.05, c, R * 0.35, 0.045, R * 0.35, PAL.soil, 'small', 0);
  },
  planter(k) {
    const c = k.D / 2, top = Math.min(0.75, k.H * 0.5), hw = k.hw;
    k.box(-hw + 0.03, 0, 0.03, hw - 0.03, top, k.D - 0.03, '#b9b8b0');
    for (let y = 0.08; y < top - 0.03; y += 0.09) k.box(-hw + 0.02, y, 0.02, hw - 0.02, y + 0.035, k.D - 0.02, '#cbcac3', 'small');
    k.box(-hw + 0.05, top - 0.01, 0.05, hw - 0.05, top + HAIR, k.D - 0.05, PAL.soil, 'small');
    yucca(k, 0, c, top, hw + 0.03, k.H);
  },
  steps(k) {
    const tall = k.H > 0.25, n = tall ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const v0 = k.D * i / n, y = k.H * (n - i) / n;
      k.box(-k.hw, 0, v0, k.hw, y, k.D, tall ? '#e2dbcc' : PAL.concrete);
      k.box(-k.hw - HAIR, y - 0.012, v0 - HAIR, k.hw + HAIR, y + HAIR, v0 + 0.02, tall ? '#cfc6b4' : PAL.joint, 'small');
    }
  },

  dog_bed(k) {
    for (const s of [-1, 1]) {
      const u0 = s < 0 ? -k.hw + 0.02 : 0.03, u1 = s < 0 ? -0.03 : k.hw - 0.02, H = k.H;
      cushion(k, u0, 0, 0.03, u1, H * 0.8, k.D - 0.03, PAL.dogBedDark);
      k.blob((u0 + u1) / 2, H * 0.75, k.D / 2, (u1 - u0) / 2 - 0.06, H * 0.25, k.D / 2 - 0.1, '#47494c', 'small', 1);
      k.box(u0 + 0.04, H * 0.8, k.D / 2 - 0.004, u1 - 0.04, H * 0.8 + 0.006, k.D / 2 + 0.004, '#2c2e30', 'small');
    }
  },
  glass_fence(k) {
    const n = Math.max(1, Math.round(k.W / 1.2)), gap = 0.03, pw = (k.W - 2 * HAIR - gap * (n - 1)) / n, v0 = k.D / 2 - 0.006, v1 = k.D / 2 + 0.006;
    for (let i = 0; i < n; i++) {
      const u0 = -k.hw + HAIR + i * (pw + gap), u1 = u0 + pw;
      k.box(u0, 0.09, v0, u1, k.H - 0.01, v1, '#bfe6f5', 'clear');
      k.box(u0, k.H - 0.01, v0, u1, k.H, v1, PAL.glassEdge, 'clear');
      for (const u of [u0 + Math.min(0.2, pw / 4), u1 - Math.min(0.2, pw / 4)]) {
        k.box(u - 0.025, 0, k.D / 2 - 0.03, u + 0.025, 0.15, k.D / 2 + 0.03, PAL.spigot, 'small');
        k.box(u - 0.03, 0, k.D / 2 - 0.035, u + 0.03, 0.012, k.D / 2 + 0.035, '#aeb3b6', 'small');
      }
    }
  },
  outdoor_shower(k) {
    const c = k.D / 2, H = k.H, col = '#2b2c2e';
    k.box(-0.07, 0, c - 0.07, 0.07, 0.012, c + 0.07, '#8e9193', 'small');
    k.cyl(-0.06, c, 0.02, 0, H - 0.18, col, 'solid', 8);
    k.limb(-0.06, H - 0.18, c, -0.02, H - 0.04, c, 0.02, col, 'small', 6);
    k.limb(-0.02, H - 0.04, c, 0.08, H - 0.06, c, 0.018, col, 'small', 6);
    k.limb(0.08, H - 0.06, c, 0.1, H - 0.14, c, 0.016, col, 'small', 6);
    k.cyl(0.1, c, 0.055, H - 0.17, H - 0.14, col, 'small', 12);
    k.box(-0.085, 0.95, c - 0.02, -0.035, 1.05, c + 0.03, '#9aa0a3', 'small');
    k.hcyl(-0.035, 0.03, 1.02, c + 0.005, 0.01, '#9aa0a3', 'small', 6);
  },
  rolled_gate(k) {
    const r = Math.min(k.W, k.D) / 2, c = k.D / 2;
    k.cyl(0, c, r, 0.02, k.H - 0.03, '#8a8d8f', 'solid', 10);
    k.cyl(0, c, r * 1.05, k.H - 0.03, k.H, '#4e5153', 'small', 10);
    k.cyl(0, c, r * 1.05, 0, 0.02, '#4e5153', 'small', 10);
  },
  clothes_airer(k) {
    const c = k.D / 2, H = k.H, R = Math.min(k.hw, k.D / 2) - 0.04, al = '#cfd3d5';
    k.cyl(0, c, 0.018, 0, H - 0.05, al, 'solid', 6);
    for (const [a] of around(4, 0.4)) {
      k.limb(0, 0.45, c, Math.cos(a) * R * 0.75, 0, c + Math.sin(a) * R * 0.75, 0.012, al, 'small', 4);
      k.limb(0, H - 0.25, c, Math.cos(a) * R, H - 0.02, c + Math.sin(a) * R, 0.012, al, 'small', 4);
    }
    const arms = around(4, 0.4);
    for (const f of [0.45, 0.72, 1]) for (let i = 0; i < 4; i++) {
      const [a] = arms[i], [b] = arms[(i + 1) % 4], y = H - 0.25 + 0.23 * f;
      k.limb(Math.cos(a) * R * f, y, c + Math.sin(a) * R * f, Math.cos(b) * R * f, y, c + Math.sin(b) * R * f, 0.004, '#efe9da', 'small', 3);
    }
    const tips = arms.map(([a]) => [Math.cos(a) * R, c + Math.sin(a) * R]), top = H - 0.02 + 0.002;
    const sheet = (side, off, w, y0, y1, col) => {
      const [p, q] = [tips[side], tips[(side + 1) % 4]], du = q[0] - p[0], dv = q[1] - p[1], len = Math.hypot(du, dv);
      const mu = (p[0] + q[0]) / 2 + du / len * off, mv = (p[1] + q[1]) / 2 + dv / len * off;
      k.geo(new THREE.BoxGeometry(w, y1 - y0, 0.01).rotateY(Math.atan2(-dv, du)).translate(mu, (y0 + y1) / 2, mv), col, 'cloth');
    };
    const shirt = (side, w, h, col) => {
      sheet(side, 0, w, top - h, top, col);
      for (const s of [-1, 1]) sheet(side, s * (w / 2 + 0.045), 0.09, top - 0.14, top, col);
    };
    shirt(0, 0.32, 0.4, PAL.washWhite);
    shirt(2, 0.3, 0.38, PAL.washBlue);
    sheet(3, 0, 0.34, top - 0.5, top, PAL.washYellow);
  },

  pool(k) {
    const W = k.W, D = k.D, T = 0.03, y0 = WATER_Y - 0.01, y1 = -0.002;
    k.box(-W / 2, y0, 0, W / 2, y1, T, PAL.waterline, 'small').box(-W / 2, y0, D - T, W / 2, y1, D, PAL.waterline, 'small')
      .box(-W / 2, y0, T, -W / 2 + T, y1, D - T, PAL.waterline, 'small').box(W / 2 - T, y0, T, W / 2, y1, D - T, PAL.waterline, 'small');
    for (let u = -W / 2 + 0.2; u < W / 2 - 0.1; u += 0.3) for (const v of [T, D - T]) k.box(u, y0 + 0.012, v - 0.002, u + 0.1, y1 - 0.008, v + 0.002, '#7fb4c6', 'small');
    for (let v = 0.25; v < D - 0.1; v += 0.3) for (const u of [-W / 2 + T, W / 2 - T]) k.box(u - 0.002, y0 + 0.012, v, u + 0.002, y1 - 0.008, v + 0.1, '#7fb4c6', 'small');
  },
  pool_cover_roller(k) {
    const W = k.W, c = k.D / 2, y = 0.33;
    for (const s of [-1, 1]) {
      const u = s * (W / 2 - 0.06);
      k.limb(u, 0, c - 0.12, u, y, c, 0.018, '#d7dadb', 'small', 5).limb(u, 0, c + 0.12, u, y, c, 0.018, '#d7dadb', 'small', 5);
      k.box(u - 0.03, 0, c - 0.14, u + 0.03, 0.02, c + 0.14, '#b9bcbd', 'small');
    }
    k.hcyl(-W / 2 + 0.06, W / 2 - 0.06, y, c, 0.045, PAL.pipe, 'solid', 10);
    k.hcyl(-W / 2 + 0.25, W / 2 - 0.25, y, c, 0.1, PAL.coverBlue, 'solid', 14);
    k.hcyl(W / 2 - 0.05, W / 2 - 0.02, y, c, 0.14, '#9fa3a5', 'small', 14);
  },
  pool_pump(k) {
    const W = k.W, D = k.D, c = D / 2;
    k.box(-W / 2, 0, 0, W / 2, 0.02, D, PAL.concrete, 'small');
    k.hcyl(-0.02, W / 2 - 0.03, 0.14, c, 0.11, PAL.pumpBlack, 'solid', 12);
    k.hcyl(W / 2 - 0.05, W / 2 - 0.02, 0.14, c, 0.08, '#1d1e20', 'small', 10);
    k.box(-W / 2 + 0.04, 0.02, c - 0.11, -0.02, 0.24, c + 0.11, PAL.pumpBlack);
    k.cyl(-W / 2 + 0.13, c, 0.075, 0.24, 0.33, '#3a3d40', 'small', 12);
    k.cyl(-W / 2 + 0.13, c, 0.08, 0.33, k.H, '#8d9599', 'small', 12);
    k.limb(-W / 2 + 0.04, 0.12, c, -W / 2, 0.12, c, 0.032, PAL.pipe, 'small', 8);
    k.limb(-0.08, 0.24, c - 0.05, -0.08, k.H - 0.02 + HAIR, c - 0.05, 0.032, PAL.pipe, 'small', 8);
    k.limb(-0.08, k.H - 0.02, c - 0.05, -0.08, k.H - 0.02, 0.01, 0.032, PAL.pipe, 'small', 8);
  },
  cartridge_filter(k) {
    const c = k.D / 2, R = Math.min(k.hw, k.D / 2) - 0.03, H = k.H;
    k.cyl(0, c, R * 0.95, 0, 0.08, '#202224', 'small', 10, R * 0.8);
    k.cyl(0, c, R * 0.85, 0.08, H * 0.75, PAL.pumpBlack, 'solid', 14);
    k.cyl(0, c, R, H * 0.75, H * 0.82, '#1f2123', 'solid', 14);
    k.blob(0, H * 0.82, c, R * 0.85, 0.06, R * 0.85, '#323538', 'small', 1);
    for (const s of [-1, 1]) {
      k.limb(s * R * 0.25, H * 0.85, c - R * 0.4, s * R * 0.5, H - 0.02, c - R * 0.1, 0.02, '#2a2c2e', 'small', 5);
      k.limb(s * R * 0.5, H - 0.02, c - R * 0.1, s * R * 0.25, H * 0.85, c + R * 0.3, 0.02, '#2a2c2e', 'small', 5);
    }
    k.cyl(-R * 0.1, c + R * 0.1, 0.03, H * 0.88, H * 0.92, '#c9a24b', 'small', 8);
    k.box(-R * 0.45, H * 0.3, c + R * 0.84, R * 0.2, H * 0.6, c + R * 0.86, '#e9e7e0', 'small');
    k.limb(R * 0.8, 0.1, c, R * 0.8, H * 0.7, c, 0.03, PAL.pipe, 'small', 8);
  },
  chlorinator(k) {
    const y0 = OUTDOOR_UP.chlorinator, y1 = y0 + k.H, D = k.D;
    k.box(-0.04, 0, 0, 0.04, y1 - 0.05, 0.05, '#a7865f', 'small');
    k.box(-k.hw + 0.02, y0, 0.04, k.hw - 0.02, y1, D - 0.01, '#55595d');
    k.blob(0, y1 - 0.02, (0.04 + D) / 2, k.hw - 0.03, 0.04, (D - 0.05) / 2, '#5c6064', 'small', 1);
    k.box(-0.1, y0 + 0.25, D - 0.01, 0.1, y0 + 0.37, D, '#1b1d20', 'small');
    for (const u of [-0.06, 0, 0.06]) k.box(u - 0.018, y0 + 0.19, D - 0.01, u + 0.018, y0 + 0.22, D + 0.004, '#e46a2a', 'small');
  },
  hose_reel(k) {
    const c = k.D / 2, along = k.W <= k.D;
    const R = Math.min(along ? k.D / 2 : k.hw, k.H / 2) - 0.02, y = k.H - R - 0.02;
    if (along) {
      const a = -k.hw + 0.02, b = k.hw - 0.02;
      k.hcyl(a + 0.025, b - 0.025, y, c, R * 0.72, PAL.hose, 'solid', 14);
      for (const u of [a, b - 0.02]) k.hcyl(u, u + 0.02, y, c, R, '#8f9496', 'small', 14);
      for (const u of [a, b]) { k.limb(u, 0, c - R, u, y, c, 0.012, '#5f6466', 'small', 4); k.limb(u, 0, c + R, u, y, c, 0.012, '#5f6466', 'small', 4); }
    } else {
      const a = 0.02, b = k.D - 0.02;
      k.dcyl(0, y, a + 0.025, b - 0.025, R * 0.72, PAL.hose, 'solid', 14);
      for (const v of [a, b - 0.02]) k.dcyl(0, y, v, v + 0.02, R, '#8f9496', 'small', 14);
      for (const v of [a, b]) { k.limb(-R, 0, v, 0, y, v, 0.012, '#5f6466', 'small', 4); k.limb(R, 0, v, 0, y, v, 0.012, '#5f6466', 'small', 4); }
    }
    k.blob(0, 0.03, c, Math.min(k.hw, 0.15), 0.03, Math.min(k.D / 2, 0.15), PAL.hose, 'small', 0);
  },

  aircon(k) {
    const W = k.W, D = k.D, H = k.H, y0 = 0.1, top = Math.min(H, H - 0.0);
    for (const u of [-W / 2 + 0.12, W / 2 - 0.12]) k.box(u - 0.05, 0, 0.04, u + 0.05, y0, D - 0.02, '#6d7174', 'small');
    k.box(-W / 2, y0, 0, W / 2, top, D - 0.03, PAL.acWhite);
    k.dcyl(-W * 0.12, (y0 + top) / 2, D - 0.03, D - 0.012, Math.min(0.3, (top - y0) / 2 - 0.05), PAL.acGrille, 'small', 22);
    for (let i = -2; i <= 2; i++) k.box(-W * 0.12 - 0.29, (y0 + top) / 2 + i * 0.1 - 0.006, D - 0.012, -W * 0.12 + 0.29, (y0 + top) / 2 + i * 0.1 + 0.006, D - 0.004, '#8b8f92', 'small');
    k.box(W / 2 - 0.22, y0 + 0.08, D - 0.03, W / 2 - 0.05, top - 0.1, D - 0.02, '#dedcd5', 'small');
  },
  meter_box(k) {
    const y0 = OUTDOOR_UP.meter_box, D = k.D, W = k.W;
    k.box(-W / 2 + 0.05, y0 + 0.2, 0, -W / 2 + 0.25, y0 + k.H, D * 0.8, '#d8d0bb', 'small');
    k.box(-W / 2 + 0.33, y0 + 0.22, 0, -W / 2 + 0.47, y0 + k.H - 0.04, D * 0.7, '#8e979c', 'small');
    for (const u of [-W / 2 + 0.15, -W / 2 + 0.4]) k.box(u - 0.015, 0, 0, u + 0.015, y0 + 0.2, 0.03, '#ece9e0', 'small');
    k.box(W / 2 - 0.25, y0 + 0.02, 0, W / 2 - 0.2, y0 + 0.1, D * 0.6, '#9aa0a3', 'small');
    k.box(W / 2 - 0.27, y0 - 0.12, 0.01, W / 2 - 0.18, y0 + 0.02, D * 0.9, '#3b3e41', 'small');
    k.limb(W / 2 - 0.22, y0 - 0.12, D * 0.5, W / 2 - 0.22, 0, D * 0.6, 0.012, PAL.hose, 'small', 5);
  },
  clothesline(k) {
    const y = OUTDOOR_UP.clothesline + k.H, W = k.W, D = k.D, al = '#c9cdcf';
    for (const u of [-W / 2 + 0.03, W / 2 - 0.03]) {
      k.box(u - 0.03, y - 0.45, 0, u + 0.03, y - 0.3, 0.03, al, 'small');
      k.limb(u, y - 0.4, 0.03, u, y - 0.01, D - 0.03, 0.014, al, 'small', 4);
    }
    k.box(-W / 2, y - 0.03, D - 0.05, W / 2, y, D - 0.02, al, 'small');
    for (let i = 1; i <= 4; i++) { const v = 0.05 + (D - 0.12) * i / 5; k.box(-W / 2 + 0.03, y - 0.012, v - 0.003, W / 2 - 0.03, y - 0.006, v + 0.003, '#efe9da', 'small'); }
  },
};
