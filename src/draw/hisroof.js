import * as THREE from 'three';
import { box, blob } from './batch.js?v=e8f617c';

export const PANELS = [[0, 0.75, 3.95, 4, 1], [2, 10.3, 3.95, 5, 2]];
const P = { w: 1.02, d: 1.62, gap: 0.05, tilt: 0.3 };
export const SKYLIGHT = { roof: 0, x: 2.45, z: 8.2, w: 1.6, d: 1.3, y: 2.9 };
const LOST = [['ball', 0, 5.35, 3.1], ['frisbee', 0, 2.1, 2.6], ['ball', 1, 7.1, 7.4], ['shoe', 1, 8.9, 1.55], ['ball', 2, 14.7, 2.6]];

export function hisRoof(b, data, faders, tops) {
  const R = (g, c, i, sway = 0) => b.roof.add(g, c, faders[i], 1, sway);
  for (const [i, x0, z0, n, rows] of PANELS) for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
    const x = x0 + k * (P.w + P.gap) + P.w / 2, z = z0 + r * 2.25, y = tops[i] + 0.36, at = g => g.rotateX(-P.tilt).translate(x, y, z);
    R(at(box(-P.w / 2, -0.02, -P.d / 2, P.w / 2, 0.012, P.d / 2)), '#c9d1d6', i); R(at(box(-P.w / 2 + 0.03, 0.012, -P.d / 2 + 0.03, P.w / 2 - 0.03, 0.022, P.d / 2 - 0.03)), k % 2 ? '#1f3f86' : '#234894', i);
    for (const u of [-0.17, 0.17]) R(at(box(u - 0.008, 0.022, -P.d / 2 + 0.03, u + 0.008, 0.026, P.d / 2 - 0.03)), '#8fb2dc', i);
    for (const v of [-0.4, 0, 0.4]) R(at(box(-P.w / 2 + 0.03, 0.022, v - 0.008, P.w / 2 - 0.03, 0.0255, v + 0.008)), '#8fb2dc', i);
    R(at(box(-P.w / 2 + 0.08, 0.022, -P.d / 2 + 0.2, -P.w / 2 + 0.15, 0.0265, P.d / 2 - 0.75)), '#4f78b8', i);
    for (const u of [-0.4, 0.4]) R(box(x + u - 0.02, tops[i], z + 0.62, x + u + 0.02, y + 0.17, z + 0.66), '#9aa3a8', i);
  }
  { const S = SKYLIGHT, i = S.roof, y = tops[i]; R(box(S.x - S.w / 2, y, S.z - S.d / 2, S.x + S.w / 2, S.y - 0.05, S.z + S.d / 2), '#e9e6de', i); R(box(S.x - S.w / 2 - 0.05, S.y - 0.05, S.z - S.d / 2 - 0.05, S.x + S.w / 2 + 0.05, S.y - 0.005, S.z + S.d / 2 + 0.05), '#3a4046', i);
    for (const s of [-1, 1]) R(box(S.x + s * S.w / 4 - S.w / 4 + 0.05, S.y - 0.005, S.z - S.d / 2 + 0.04, S.x + s * S.w / 4 + S.w / 4 - 0.05, S.y + 0.012, S.z + S.d / 2 - 0.04), '#8fd0ea', i);
    for (const s of [-1, 1]) R(box(-0.05, 0, -0.42, 0.05, 0.004, 0.42).rotateY(0.5).translate(S.x + s * S.w / 4 - 0.05, S.y + 0.013, S.z), '#d9f2fb', i); }
  for (const [what, i, x, z] of LOST) {
    const y = tops[i];
    if (what === 'ball') { R(blob(x, y + 0.12, z, 0.12, 0.12, 0.12, 2), '#cfe63a', i); R(new THREE.TorusGeometry(0.117, 0.012, 5, 18).rotateX(0.9).rotateZ(x).translate(x, y + 0.12, z), '#f6f7e6', i); }
    if (what === 'frisbee') { R(new THREE.CylinderGeometry(0.2, 0.23, 0.045, 20).rotateX(-0.12).translate(x, y + 0.04, z), '#ff6a2b', i); R(new THREE.TorusGeometry(0.13, 0.012, 5, 20).rotateX(Math.PI / 2 - 0.12).translate(x, y + 0.066, z), '#ffd23f', i); }
    if (what === 'shoe') { const at = g => g.rotateY(0.8).translate(x, y, z); R(at(box(-0.075, 0, -0.2, 0.075, 0.045, 0.2)), '#f6f3ec', i); R(at(box(-0.068, 0.045, -0.19, 0.068, 0.19, -0.02)), '#2b8f86', i); R(at(box(-0.066, 0.045, -0.02, 0.066, 0.11, 0.18)), '#2b8f86', i); R(at(box(-0.03, 0.11, 0, 0.03, 0.125, 0.12)), '#f6f3ec', i); }
  }
  { const i = 2, x = 14.75, y = tops[i] + 0.62, z = -0.02, at = g => g.rotateZ(0.42).rotateX(-0.35).translate(x, y, z), tri = (a, c, e, col, dz) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, dz, ...c, dz, ...e, dz, ...a, dz - 0.012, ...e, dz - 0.012, ...c, dz - 0.012], 3)); g.computeVertexNormals(); R(at(g), col, i); };
    const T = [0, 0.62], L = [-0.46, 0.12], D = [0, -0.72], Q = [0.46, 0.12], O = [0, 0.12];
    tri(L, O, T, '#ff4d5e', 0); tri(O, Q, T, '#ffd23f', 0); tri(D, O, L, '#2fb5c9', 0); tri(D, Q, O, '#ff8a2a', 0);
    R(at(box(-0.012, -0.72, 0.012, 0.012, 0.62, 0.03)), '#8a6a45', i); R(at(box(-0.46, 0.108, 0.012, 0.46, 0.132, 0.03)), '#8a6a45', i);
    let px = x + 0.33, py = y - 0.62; const COL = ['#ff4d5e', '#ffd23f', '#2fb5c9', '#ff8a2a', '#f6f3ec'];
    for (let k = 0; k < 9; k++) { const nx = px + 0.1 * Math.sin(k * 1.1), ny = py - 0.17; R(box(Math.min(px, nx) - 0.008, ny, z - 0.09, Math.max(px, nx) + 0.008, py, z - 0.076), '#f6f3ec', i, 0.2 + k * 0.32); if (k % 2 === 0) for (const s of [-1, 1]) R(new THREE.ConeGeometry(0.055, 0.1, 4).rotateZ(s * Math.PI / 2).translate(nx + s * 0.055, ny, z - 0.083), COL[k / 2 % 5], i, 0.2 + k * 0.32); px = nx; py = ny; } }
}
