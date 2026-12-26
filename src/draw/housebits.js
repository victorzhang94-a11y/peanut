import * as THREE from 'three';
import { triangles } from './batch.js?v=0da81a3';

export const vary = (x, k = 0) => { const v = Math.sin(x * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const front = (h, z = h[3]) => ({ x0: h[0], z0: z, x1: h[2], z1: z, out: [0, 1] });
export const pick = (list, k) => list[((k % list.length) + list.length) % list.length];

export function gable(x0, z0, x1, z1, y, h, along) {
  const m = along === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2, a = along === 'x' ? [x0, y + h, m] : [m, y + h, z0], b = along === 'x' ? [x1, y + h, m] : [m, y + h, z1];
  const c = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  const tris = along === 'x' ? [[c[0], c[1], b], [c[0], b, a], [c[3], c[2], b], [c[3], b, a], [c[0], c[3], a], [c[1], c[2], b]] : [[c[0], c[3], b], [c[0], b, a], [c[1], c[2], b], [c[1], b, a], [c[0], c[1], a], [c[3], c[2], b]];
  return triangles(tris, new THREE.Vector3((x0 + x1) / 2, y - 1, (z0 + z1) / 2));
}
export const sheet = (x0, x1, z0, y0, z1, y1, t = 0.07) => {
  const len = Math.hypot(z1 - z0, y1 - y0);
  return new THREE.BoxGeometry(x1 - x0, t, len).rotateX(Math.atan2(y1 - y0, -(z1 - z0)) * -1).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
};

export const grow = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m];
export const pane = (lit, at0, at1, y0, y1, z, k = 1) => lit.push([at0, y0, at1, y1, z + 0.09, k]);
