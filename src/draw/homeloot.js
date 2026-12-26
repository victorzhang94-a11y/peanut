import * as THREE from 'three';
import { box, blob, post } from './batch.js?v=dc17f8a';
import { LOOT } from '../homeloot.js?v=dc17f8a';

const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n), rod = (a, c, r, n = 6) => { const v = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), len = v.length(); return cyl(r, r, len, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2); };
const lay = (g, x, y, z, rx = 0, rz = 0) => g.rotateX(rx).rotateZ(rz).translate(x, y, z);
const SHAPES = {
  cone: () => [[box(-0.22, 0, -0.22, 0.22, 0.045, 0.22), '#e8661f'], [cyl(0.045, 0.17, 0.58, 14).translate(0, 0.33, 0), '#ff7a1f'], [cyl(0.088, 0.118, 0.12, 14).translate(0, 0.36, 0), '#f6f3ec'], [box(0.1, 0.05, 0.1, 0.2, 0.052, 0.2), '#7a4a2a']],
  shoe: () => [[box(-0.075, 0, -0.2, 0.075, 0.045, 0.2), '#f6f3ec'], [box(-0.068, 0.045, -0.19, 0.068, 0.2, -0.02), '#d8322a'], [box(-0.066, 0.045, -0.02, 0.066, 0.11, 0.18), '#d8322a'], [box(-0.03, 0.11, 0, 0.03, 0.125, 0.12), '#f6f3ec'], [blob(0.07, 0.13, -0.1, 0.012, 0.035, 0.035, 1), '#f6f3ec']],
  glove: () => [[box(-0.09, 0, -0.12, 0.09, 0.05, 0.05), '#4f9d5a'], ...[-0.066, -0.022, 0.022, 0.066].map((x, i) => [box(x - 0.018, 0.004, 0.04, x + 0.018, 0.044, 0.15 + 0.02 * (i === 1 || i === 2)), '#f2c230']), [box(0.08, 0.004, -0.06, 0.15, 0.04, -0.02).rotateY(-0.4), '#f2c230'], [box(-0.095, 0, -0.17, 0.095, 0.055, -0.12), '#e8e2d0']],
  gnome: () => [[cyl(0.15, 0.16, 0.1, 9).translate(0, 0.05, 0), '#3f6fae'], [blob(0, 0.13, 0.085, 0.12, 0.13, 0.09, 1), '#f3f1ea'], [blob(0, 0.22, 0, 0.12, 0.11, 0.115, 1), '#e6b48f'], [blob(0, 0.215, 0.12, 0.03, 0.03, 0.03, 1), '#d98f70'], ...[-1, 1].map(q => [blob(q * 0.045, 0.255, 0.1, 0.016, 0.02, 0.012, 0), '#1c1c1e']), [cyl(0.002, 0.14, 0.4, 12).rotateZ(-0.12).translate(0.02, 0.47, -0.01), '#d23a2a'], [cyl(0.145, 0.145, 0.03, 12).translate(0, 0.29, 0), '#b52f22']],
  letterbox: () => [[lay(post(0, 0, 0.035, 0, 0.95, 8), 0, 0.04, -0.4, 1.35), '#8b7355'], [lay(box(-0.2, -0.14, -0.13, 0.2, 0.14, 0.13), 0, 0.27, 0.62, 1.35), '#3f8fb0'], [lay(box(-0.22, 0.14, -0.15, 0.22, 0.17, 0.15), 0, 0.27, 0.62, 1.35), '#2f6f8a'], [box(-0.12, 0.4, 0.52, 0.12, 0.405, 0.56), '#1c2326'], [box(0.1, 0, 0.75, 0.3, 0.012, 0.9).rotateY(0.3), '#f6f3ec'], [blob(0, 0.03, -0.42, 0.12, 0.05, 0.12, 0), '#7a5a3a']],
  trophy: () => [[box(-0.1, 0, -0.1, 0.1, 0.09, 0.1), '#5a3b26'], [cyl(0.03, 0.055, 0.12, 10).translate(0, 0.15, 0), '#e2b33c'], [cyl(0.135, 0.06, 0.2, 14).translate(0, 0.3, 0), '#f0c24a'], [cyl(0.12, 0.12, 0.01, 14).translate(0, 0.401, 0), '#8a6420'], ...[-1, 1].map(s => [new THREE.TorusGeometry(0.06, 0.015, 6, 12).translate(s * 0.15, 0.31, 0), '#e2b33c'])],
  slipper: () => [[box(-0.07, 0, -0.19, 0.07, 0.03, 0.19), '#3f5f9f'], [blob(0, 0.05, 0.09, 0.085, 0.07, 0.12, 1), '#5b8fd0'], [blob(0, 0.12, 0.13, 0.045, 0.04, 0.045, 1), '#f6f3ec'], [box(-0.055, 0.03, -0.17, 0.055, 0.042, 0.02), '#f0dfc8']],
  flamingo: () => [[rod([-0.05, 0, 0], [-0.03, 0.55, 0], 0.012), '#8d979c'], [rod([0.06, 0, 0.03], [0.03, 0.55, 0], 0.012), '#8d979c'], [blob(0, 0.68, 0, 0.12, 0.15, 0.24, 1), '#f07aa8'], [rod([0, 0.74, 0.18], [0, 1.02, 0.3], 0.035), '#f07aa8'], [blob(0, 1.06, 0.31, 0.055, 0.055, 0.075, 1), '#f07aa8'], [new THREE.ConeGeometry(0.03, 0.12, 6).rotateX(2.1).translate(0, 1.02, 0.41), '#2b2622'], [new THREE.ConeGeometry(0.08, 0.2, 5).rotateX(-1.9).translate(0, 0.72, -0.27), '#e0659a']],
  pan: () => [[lay(cyl(0.2, 0.17, 0.055, 18), 0, 0.03, 0), '#2f3338'], [cyl(0.175, 0.175, 0.01, 18).translate(0, 0.058, 0), '#4a5057'], [box(-0.025, 0.03, 0.18, 0.025, 0.06, 0.52), '#8a4a2a'], [blob(0.03, 0.068, 0, 0.09, 0.012, 0.075, 1), '#f6f3ec'], [blob(0.03, 0.08, 0, 0.035, 0.022, 0.035, 1), '#f2b21b']],
  skateboard: () => [[box(-0.12, 0.09, -0.36, 0.12, 0.115, 0.36), '#ff5a7a'], [lay(box(-0.12, 0, 0, 0.12, 0.025, 0.12), 0, 0.09, 0.35, -0.45), '#ff5a7a'], [lay(box(-0.12, 0, -0.12, 0.12, 0.025, 0), 0, 0.09, -0.35, 0.45), '#ff5a7a'], [box(-0.03, 0.115, -0.34, 0.03, 0.118, 0.34), '#ffd23f'], ...[[-0.1, -0.22], [0.1, -0.22], [-0.1, 0.22], [0.1, 0.22]].map(([x, z]) => [cyl(0.045, 0.045, 0.04, 10).rotateZ(Math.PI / 2).translate(x, 0.045, z), '#f6f3ec'])],
  bone: () => [[box(-0.3, 0, -0.22, 0.3, 0.05, 0.22), '#8a2f3f'], [box(-0.27, 0.05, -0.19, 0.27, 0.1, 0.19), '#b5475a'], [rod([-0.17, 0.17, 0], [0.17, 0.17, 0], 0.05, 10), '#f2c230'], ...[-0.2, 0.2].flatMap(x => [-0.055, 0.055].map(z => [blob(x, 0.17, z, 0.075, 0.07, 0.07, 1), '#f2c230']))],
};

export function addLoot(batch) {
  const BIG = { glove: 1.35, slipper: 1.25, shoe: 1.15, trophy: 1.3 };
  return LOOT.map(({ id }) => { const start = batch.count, k = BIG[id] || 1; for (const [g, c] of SHAPES[id]()) batch.add(g.scale(k, k, k), c); return { start, n: batch.count - start }; });
}
export function lootOf(mesh, parts) {
  const P = mesh.geometry.attributes.position, N = mesh.geometry.attributes.normal, lv = { mesh, n: -1, pieces: parts.map(({ start, n }, i) => ({ start, n, at: LOOT[i], pos: P.array.slice(start * 3, (start + n) * 3), nrm: N.array.slice(start * 3, (start + n) * 3) })) };
  showLoot(lv, 0);
  return lv;
}
export function showLoot(lv, n) {
  if (!lv || lv.n === n) return;
  const P = lv.mesh.geometry.attributes.position, N = lv.mesh.geometry.attributes.normal;
  lv.pieces.forEach((p, i) => {
    const c = Math.cos(p.at.a), s = Math.sin(p.at.a), o = p.start * 3;
    for (let j = 0; j < p.pos.length; j += 3) {
      if (i >= n) { P.array[o + j] = 0; P.array[o + j + 1] = -1; P.array[o + j + 2] = 0; continue; }
      P.array[o + j] = p.at.x + p.pos[j] * c + p.pos[j + 2] * s; P.array[o + j + 1] = p.pos[j + 1] + 0.012; P.array[o + j + 2] = p.at.z - p.pos[j] * s + p.pos[j + 2] * c;
      N.array[o + j] = p.nrm[j] * c + p.nrm[j + 2] * s; N.array[o + j + 2] = -p.nrm[j] * s + p.nrm[j + 2] * c;
    }
    P.addUpdateRange(o, p.n * 3); N.addUpdateRange(o, p.n * 3);
  });
  P.needsUpdate = N.needsUpdate = true; lv.n = n;
}
