import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';

const Y = 0.03, FAR = 90;
const OFFSET = [-1, -4];

export function drawHaze(group, bounds, side = null, home = null) {
  const H = TUNE.haze, [x0, x1] = bounds.x, [z0, z1] = bounds.z, c = new THREE.Color(H.colour);
  const rings = [[0, 0], [H.depth, H.alpha[0]], [FAR, H.alpha[1]]];
  const pos = [], col = [], idx = [];
  for (const [g, a] of rings) {
    const s = side ? side[0] : 0, O = home;
    for (const [x, z] of O ? [[x0 - g - s, z0 - g], [x1 + g, z0 - g], [x1 + g, O.from], [x1 + g + O.out, O.from + 1], [x1 + g + O.out, O.back + g], [x0 - g - O.out, O.back + g], [x0 - g - O.out, O.from + 1], [x0 - g - s, O.from]] : [[x0 - g - (side ? side[0] : 0), z0 - g], [x1 + g, z0 - g], [x1 + g, z1 + g], [x0 - g, z1 + g], ...(side ? [[x0 - g, side[2]], [x0 - g - side[0], side[1]]] : [])]) {
      pos.push(x, Y, z); col.push(c.r, c.g, c.b, a);
    }
  }
  const n = home ? 8 : side ? 6 : 4;
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) {
    const a = r * n + k, b = r * n + (k + 1) % n, A = a + n, B = b + n;
    idx.push(a, A, b, b, A, B);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true, fog: false, polygonOffset: true, polygonOffsetFactor: OFFSET[0], polygonOffsetUnits: OFFSET[1] }));
  m.name = 'haze';
  m.renderOrder = 1;
  group.add(m);
  return m;
}
