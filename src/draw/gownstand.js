import * as THREE from 'three';
import { Batch } from './batch.js?v=e8f617c';
import { roundBox } from './parts.js?v=e8f617c';
import { gownWon } from '../gown.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';

const BLUE = '#35607a', DEEP = '#2b5069', CREAM = '#d8cfa8', WOOD = '#8a623f';
const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);

function hung(b, x, y, k) {
  const put = (g, c) => b.add(g.scale(k, k, k).translate(x, y, -0.09 * k), c), box = (w, h, d, bx, by, bz, r = 0.03) => roundBox(w, h, d, r).translate(bx, by, bz);
  put(box(0.3, 0.2, 0.15, 0, -0.13, 0, 0.06), BLUE);
  put(box(0.37, 0.62, 0.17, 0, -0.45, 0, 0.05), BLUE);
  put(box(0.41, 0.36, 0.2, 0, -0.86, 0, 0.05), BLUE);
  put(box(0.415, 0.026, 0.206, 0, -1.03, 0, 0.008), CREAM);
  for (const s of [-1, 1]) {
    put(box(0.105, 0.56, 0.12, 0, -0.28, 0, 0.04).rotateZ(s * 0.13).translate(s * 0.165, -0.1, 0), DEEP);
    put(box(0.116, 0.04, 0.13, 0, -0.52, 0, 0.012).rotateZ(s * 0.13).translate(s * 0.165, -0.1, 0), CREAM);
    put(box(0.036, 0.5, 0.02, 0, -0.3, -0.092, 0.008).rotateZ(-s * 0.11).translate(s * 0.036, 0, 0), CREAM);
    put(box(0.026, 0.3 + s * 0.03, 0.02, s * 0.03, -0.72, -0.108, 0.008), CREAM);
  }
  put(box(0.39, 0.045, 0.19, 0, -0.56, 0, 0.018), CREAM);
}
function shape(his, hers) {
  const b = new Batch();
  b.add(cyl(0.15, 0.165, 0.03, 20).translate(0, 0.015, 0), WOOD).add(cyl(0.021, 0.025, 1.66, 10).translate(0, 0.84, 0), WOOD).add(new THREE.SphereGeometry(0.034, 12, 8).translate(0, 1.68, 0), WOOD);
  for (const y of [1.55, 0.66]) b.add(cyl(0.011, 0.014, 0.13, 8).rotateX(Math.PI / 2 - 0.3).translate(0, y, -0.06), WOOD).add(new THREE.SphereGeometry(0.018, 8, 6).translate(0, y + 0.02, -0.122), WOOD);
  if (his) hung(b, 0, 1.6, 1);
  if (hers) hung(b, 0.27, 0.69, 0.5);
  if (hers) b.add(cyl(0.011, 0.011, 0.27, 8).rotateZ(Math.PI / 2).translate(0.135, 0.69, -0.02), WOOD);
  return b.geometry();
}

export function makeGownStand(group) { return { group, mesh: null, shapes: [null, null, null, null], n: -1 }; }
export function syncGownStand(S, game, indoors, x, z) {
  const T = TUNE.gown, on = !!indoors && gownWon(game) && Math.hypot(x - T.at[0], z - T.at[1]) < T.show;
  if (!on) { if (S.mesh && S.mesh.visible) S.mesh.visible = false; return; }
  const n = (!game.owner.gown || game.owner.inBed ? 1 : 0) + (game.dog.gown ? 0 : 2);
  if (!S.shapes[n]) S.shapes[n] = shape(n & 1, n & 2);
  if (!S.mesh) {
    S.mesh = new THREE.Mesh(S.shapes[n], new THREE.MeshLambertMaterial({ vertexColors: true }));
    S.mesh.name = 'gownStand'; S.mesh.castShadow = true; S.mesh.position.set(T.at[0], 0, T.at[1]);
    S.group.add(S.mesh);
  }
  if (S.n !== n) { S.n = n; S.mesh.geometry = S.shapes[n]; }
  S.mesh.visible = true;
}
