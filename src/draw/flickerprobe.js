import * as THREE from 'three';
import { createRig, aim } from './rig.js?v=e8f617c';
import { followSun } from './world.js?v=e8f617c';
import { updateFade } from './fade.js?v=e8f617c';
import { createWarm, renderWarm } from './warm.js?v=e8f617c';
import { groundAt } from '../cammath.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';

const NUDGE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const SETTLE = 10;

export function probeFlicker(renderer, view, spots, opts = {}) {
  const F = TUNE.flicker, P = TUNE.cam.phone, scene = opts.scene || view.group.parent, indoors = opts.indoors || (() => false);
  const room = opts.room || (() => null);
  const w = Math.max(1, Math.round(P[0] * F.scale)), h = Math.max(1, Math.round(P[1] * F.scale));
  const camera = new THREE.PerspectiveCamera(TUNE.cam.fov, P[0] / P[1], TUNE.cam.near, TUNE.cam.far);
  const out = new THREE.WebGLRenderTarget(w, h), warm = createWarm(renderer, { x: w, y: h });
  const px = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)], mask = new Uint8Array(w * h);
  const all = { jumps: 0, clusters: [], spots: [] }, clock = performance.now, still = clock.call(performance);
  performance.now = () => still;
  try {
    for (const s of spots) {
      const rig = createRig(view, camera, s.x, s.z, s.yaw);
      aim(rig);
      updateFade(view, rig.eye, [[s.x, s.z]], indoors(s.x, s.z), SETTLE, room(s.x, s.z));
      mask.fill(0);
      for (let i = -1; i < F.renders; i++) {
        const [dx, dz] = NUDGE[(i + NUDGE.length) % NUDGE.length];
        rig.x = s.x + dx * F.nudge; rig.z = s.z + dz * F.nudge;
        aim(rig);
        followSun(view, rig.x, rig.z);
        renderWarm(warm, renderer, scene, camera, out);
        if (i < 0) continue;
        const now = px[i % 2], before = px[(i + 1) % 2];
        renderer.readRenderTargetPixels(out, 0, 0, w, h, now);
        if (i > 0) { jumped(now, before, mask, w, h, F.jump); jumped(before, now, mask, w, h, F.jump); }
      }
      let jumps = 0;
      for (let i = 0; i < mask.length; i++) jumps += mask[i];
      const clusters = gather(mask, w, h, s);
      all.jumps += jumps;
      all.clusters.push(...clusters);
      all.spots.push({ x: s.x, z: s.z, yaw: s.yaw, jumps, clusters });
    }
  } finally {
    delete performance.now;
    if (performance.now !== clock) performance.now = clock;
    out.dispose();
    warm.target.dispose(); warm.mat.dispose();
    for (const m of warm.post.children) m.geometry.dispose();
  }
  all.clusters.sort((a, b) => b.px - a.px);
  return all;
}

function jumped(now, before, mask, w, h, jump) {
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const p = r * w + c;
    if (mask[p]) continue;
    for (let k = 0; k < 3; k++) {
      let lo = 255, hi = 0;
      for (let y = Math.max(0, r - 1); y <= Math.min(h - 1, r + 1); y++) for (let x = Math.max(0, c - 1); x <= Math.min(w - 1, c + 1); x++) {
        const v = before[(y * w + x) * 4 + k];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const v = now[p * 4 + k];
      if (v < lo - jump || v > hi + jump) { mask[p] = 1; break; }
    }
  }
}

function gather(mask, w, h, s) {
  const C = TUNE.flicker.cell, cw = Math.ceil(w / C), ch = Math.ceil(h / C), n = new Int32Array(cw * ch);
  const sx = new Float64Array(cw * ch), sy = new Float64Array(cw * ch);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (!mask[r * w + c]) continue;
    const k = Math.floor((h - 1 - r) / C) * cw + Math.floor(c / C);
    n[k]++; sx[k] += c + 0.5; sy[k] += h - 1 - r + 0.5;
  }
  const seen = new Uint8Array(cw * ch), out = [], at = [0, 0], kx = TUNE.cam.phone[0] / w, ky = TUNE.cam.phone[1] / h, view = { x: s.x, z: s.z, yaw: s.yaw };
  for (let k0 = 0; k0 < n.length; k0++) {
    if (!n[k0] || seen[k0]) continue;
    let px = 0, mx = 0, my = 0;
    const stack = [k0];
    seen[k0] = 1;
    while (stack.length) {
      const k = stack.pop(), cx = k % cw, cy = (k - cx) / cw;
      px += n[k]; mx += sx[k]; my += sy[k];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, y = cy + dy, j = y * cw + x;
        if (x >= 0 && y >= 0 && x < cw && y < ch && n[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
    }
    const g = groundAt(view, mx / px * kx, my / px * ky, at);
    out.push({ x: g ? round(g[0]) : null, z: g ? round(g[1]) : null, px });
  }
  return out.sort((a, b) => b.px - a.px);
}

const round = v => Math.round(v * 10) / 10;
