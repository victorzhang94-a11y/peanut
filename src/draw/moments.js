import * as THREE from 'three';
import { COUCH_SEAT } from './furniture.js?v=dc17f8a';

const DENT = [0.3, 0.22];
const HAIRS = [[-0.12, 0.04, 0.4], [0.05, -0.07, 1.9], [0.14, 0.05, 0.9], [-0.03, 0.09, 2.6], [0.09, -0.01, 1.2]];

export function makeMoments(group, game) {
  const root = new THREE.Group();
  root.name = 'moments';
  root.visible = false;
  const hollow = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: '#2c2f33', transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  hollow.scale.set(DENT[0], 1, DENT[1]);
  hollow.position.y = COUCH_SEAT + 0.006;
  root.add(hollow);
  const hairGeo = new THREE.BoxGeometry(0.035, 0.004, 0.006), hairMat = new THREE.MeshLambertMaterial({ color: '#d9a466' });
  for (const [x, z, a] of HAIRS) {
    const h = new THREE.Mesh(hairGeo, hairMat);
    h.position.set(x, COUCH_SEAT + 0.01, z); h.rotation.y = a;
    root.add(h);
  }
  group.add(root);
  return { root, game };
}

export function syncMoments(d, game) {
  const dent = game.moments && game.moments.dent;
  d.root.visible = !!dent;
  if (dent) d.root.position.set(dent.x, 0, dent.z);
}
