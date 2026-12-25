import * as THREE from 'three';
import { box, blob, strip } from './batch.js?v=49f6089';
import { kitFor } from './furniture.js?v=49f6089';
import { PAL } from './palette.js?v=49f6089';

export function drawYard(b, data, wallAt) {
  const small = (g, c) => b.props.add(g, c);
  const kit = (x, z, w, d, h, rot = 0) => kitFor({ id: 'yard', x, z, w, d, h, rot }, (g, c, layer) => (layer === 'solid' ? b.stuff : b.props).add(g, c));
  const door = data.doors.find(d => d.id === 'entry-front');

  if (door) {
    const x = (door.a + door.b) / 2, z = door.c - 0.32;
    small(box(x - 0.42, 0, z - 0.24, x + 0.42, 0.018, z + 0.24), PAL.coir);
    small(box(x - 0.4, 0.018, z - 0.22, x + 0.4, 0.02, z - 0.2), '#8e6c3f');
    const k = kit(x, z, 0.84, 0.48, 0.1);
    for (const [u, v, a, c] of [[-0.22, 0.3, 0.2, '#f2f0ea'], [0.12, 0.2, -0.5, '#2a2b2e'], [0.3, 0.38, 0.9, '#d9d2c6']]) pair(k, u, v, a, c);
    for (const [u, v, a, c] of [[-0.05, 0.08, 1.4, '#e8a4b8'], [0.5, 0.05, -1.1, '#5b8fc7']]) thongs(k, u, v, a, c);
    const py = door.a - 0.42, pz = door.c - 0.28, pk = kit(py, pz, 0.42, 0.42, 1.6);
    pk.box(-0.19, 0, 0.02, 0.19, 0.75, 0.4, '#bdbcb4');
    for (let y = 0.07; y < 0.72; y += 0.085) pk.box(-0.2, y, 0.01, 0.2, y + 0.03, 0.41, '#cfcec7', 'small');
    pk.cyl(0, 0.21, 0.045, 0.75, 1.15, '#7d6f5c', 'solid', 6);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.24 + 0.08 * (i % 2); pk.limb(0, 1.12, 0.21, Math.cos(a) * r, 1.3 + 0.25 * (i % 3) / 2, 0.21 + Math.sin(a) * r, 0.022, PAL.yucca, 'small', 3, 0.004); }
    const ck = kit(door.b + 0.35, door.c - 0.25, 0.4, 0.4, 1.9);
    ck.cyl(0, 0.2, 0.17, 0, 0.32, '#8e9192', 'solid', 12, 0.19);
    ck.cyl(0, 0.2, 0.07, 0.3, 1.85, PAL.cactus, 'solid', 8, 0.055);
    for (const [s, y0, y1] of [[1, 0.8, 1.45], [-1, 1.0, 1.65], [1, 1.3, 1.75]]) {
      ck.limb(0, y0, 0.2, s * 0.13, y0 + 0.08, 0.2, 0.045, PAL.cactus, 'solid', 6);
      ck.cyl(s * 0.13, 0.2, 0.045, y0 + 0.05, y1, PAL.cactus, 'solid', 6, 0.038);
    }
  }
  line(b, [[-0.6, -2.6], [0.4, -1.6], [1.6, -2.2], [2.6, -1.2], [3.4, -0.9], [4.2, -1.8], [4.85, -2.5]], 0.018, PAL.dripLine, 0.006);
  line(b, [[6.1, -0.2], [6.9, -1.0], [7.8, -1.6], [8.5, -1.9], [9.2, -1.4], [9.6, -0.9]], 0.018, PAL.dripLine, 0.006);
  line(b, [[9.6, -1.1], [8.9, -0.6], [7.6, -0.2], [6.6, -0.7], [6.0, -1.0]], 0.022, PAL.hose, 0.01);
  for (const [x, z, r] of [[5.6, -1.05, 0.28], [5.5, -1.15, 0.22], [5.7, -0.95, 0.18]]) small(new THREE.TorusGeometry(r, 0.013, 4, 22).rotateX(-Math.PI / 2).scale(1, 1, 0.7).translate(x, 0.018, z), PAL.hose);

  const yk = kit(0.45, 16.45, 0.5, 0.5, 1.3);
  yk.cyl(0, 0.25, 0.2, 0, 0.42, '#8f9293', 'solid', 14, 0.23);
  yk.cyl(0, 0.25, 0.04, 0.42, 0.85, '#7d6f5c', 'small', 6);
  for (let i = 0; i < 10; i++) { const a = i * 2.5, r = 0.2 + 0.07 * (i % 2); yk.limb(0, 0.83, 0.25, Math.cos(a) * r, 1.0 + 0.25 * (i % 3) / 2, 0.25 + Math.sin(a) * r, 0.02, PAL.yucca, 'small', 3, 0.004); }
  const jk = kit(3.25, 13.85, 0.4, 0.4, 0.6);
  jk.cyl(0, 0.2, 0.16, 0, 0.34, '#8f9293', 'solid', 14, 0.19);
  jk.blob(0, 0.44, 0.2, 0.2, 0.13, 0.2, '#6b4d3c', 'small', 1);

  for (const r of data.walls) {
    const face = brickFace(data, r);
    if (!face) continue;
    const f = wallAt((r[0] + r[2]) / 2, (r[1] + r[3]) / 2), { o, c, s0, s1, out } = face, T = 0.006;
    const panel = (a0, a1, y0, y1, d0, d1, colour) => {
      const p = c + out * d0, q = c + out * d1;
      b.fading.add(o === 'h' ? box(a0, y0, Math.min(p, q), a1, y1, Math.max(p, q)) : box(Math.min(p, q), y0, a0, Math.max(p, q), y1, a1), colour, f);
    };
    panel(s0, s1, 0.08, 2.4, 0, T, PAL.brick);
    for (let y = 0.17, i = 0; y < 2.36; y += 0.086, i++) panel(s0, s1, y, y + 0.012, T, T + 0.002, i % 4 ? PAL.mortar : '#b9a78f');
  }
}

function brickFace(data, r) {
  const yard = data.rooms.rear_yard, side = data.rooms.side_path, pad = data.rooms.pool_pad, path = data.rooms.pool_path;
  const h = r[2] - r[0] > r[3] - r[1];
  if (h) {
    const z = r[3];
    for (const area of [yard, pad]) if (area && Math.abs(area[1] - z) < 0.2 && r[2] > area[0] && r[0] < area[2]) return { o: 'h', c: z, s0: Math.max(r[0], area[0]), s1: Math.min(r[2], area[2]), out: 1 };
    return null;
  }
  if (side && Math.abs(r[0] - side[2] - 0.16) < 0.05 && r[1] > 10) return { o: 'v', c: r[0], s0: r[1], s1: r[3], out: -1 };
  if (path && Math.abs(r[2] - path[0] - (-0.16)) < 0.05 && r[1] > 10) return { o: 'v', c: r[2], s0: r[1], s1: r[3], out: 1 };
  return null;
}

function line(b, pts, w, colour, y) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = 4;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, bow = (t) => Math.sin(t * Math.PI) * 0.12 * (i % 2 ? 1 : -1);
      const p = (t) => [ax + (bx - ax) * t - (bz - az) * bow(t) / 2, az + (bz - az) * t + (bx - ax) * bow(t) / 2];
      const [x0, z0] = p(t0), [x1, z1] = p(t1);
      b.props.add(strip(x0, z0, x1, z1, w, y), colour);
    }
  }
}

function pair(k, u, v, a, c) {
  for (const s of [-1, 1]) {
    const cu = u + Math.cos(a) * 0.055 * s, cv = v + Math.sin(a) * 0.055 * s, du = -Math.sin(a) * 0.12, dv = Math.cos(a) * 0.12;
    k.limb(cu - du, 0.05, cv - dv, cu + du, 0.05, cv + dv, 0.04, c, 'small', 5);
  }
}
function thongs(k, u, v, a, c) {
  for (const s of [-1, 1]) {
    const cu = u + Math.cos(a) * 0.06 * s, cv = v + Math.sin(a) * 0.06 * s, du = -Math.sin(a) * 0.12, dv = Math.cos(a) * 0.12;
    k.limb(cu - du, 0.012, cv - dv, cu + du, 0.012, cv + dv, 0.022, c, 'small', 4);
  }
}
