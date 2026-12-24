import * as THREE from 'three';

export const HOME_END = -6;
const SLACK = 1, CELL = 15;

export function leadRun(batch, end = HOME_END) {
  const cells = new Map(), one = new THREE.Box3(), mid = new THREE.Vector3();
  let n = 0;
  for (const p of batch.parts) {
    one.setFromBufferAttribute(p.g.attributes.position);
    if (one.min.z < end) break;
    one.getCenter(mid);
    const k = Math.floor(mid.x / CELL) + ',' + Math.floor(mid.z / CELL);
    if (cells.has(k)) cells.get(k).union(one); else cells.set(k, one.clone());
    n = p.start + p.n;
  }
  return { n, boxes: [...cells.values()].map(b => b.expandByScalar(SLACK)) };
}

const _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _b = new THREE.Box3();
function away(camera, mesh, boxes) {
  _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (let i = 0; i < boxes.length; i++) if (_f.intersectsBox(_b.copy(boxes[i]).applyMatrix4(mesh.matrixWorld))) return false;
  return true;
}

export function skipRun(mesh, { n, boxes }) {
  if (!n) return mesh;
  const was = { start: 0, count: Infinity, on: false };
  const before = camera => {
    if (!away(camera, mesh, boxes)) return;
    const r = mesh.geometry.drawRange;
    if (r.start >= n) return;
    was.start = r.start; was.count = r.count; was.on = true;
    r.count = Math.max(0, r.start + r.count - n); r.start = n;
  };
  const after = () => {
    if (!was.on) return;
    const r = mesh.geometry.drawRange;
    r.start = was.start; r.count = was.count; was.on = false;
  };
  mesh.onBeforeRender = (renderer, scene, camera) => before(camera);
  mesh.onAfterRender = after;
  mesh.onBeforeShadow = (renderer, object, camera, shadowCamera) => before(shadowCamera);
  mesh.onAfterShadow = after;
  return mesh;
}
