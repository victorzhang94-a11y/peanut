import * as THREE from 'three';

export { makeDog, poseDog, dressDog, mouthFull } from './dog.js?v=e8f617c';
export { followJoints } from './skin.js?v=e8f617c';
export { makePerson, poseOwner } from './person.js?v=e8f617c';
export { drawLead } from './lead.js?v=e8f617c';

const _p = new THREE.Vector3();

export function screenPoint(view, x, z, y = 0.5, camera = view.camera, out = { x: 0, y: 0, behind: false }) {
  view.group.updateWorldMatrix(true, false);
  camera.updateMatrixWorld();
  view.group.localToWorld(_p.set(x, y, z)).applyMatrix4(camera.matrixWorldInverse);
  out.behind = _p.z > 0;
  _p.applyMatrix4(camera.projectionMatrix);
  out.x = _p.x; out.y = _p.y;
  return out;
}
