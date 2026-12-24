import * as THREE from 'three';
import { TUNE } from '../tune.js?v=e8f617c';
import { guardRing } from '../peanutguard.js?v=e8f617c';
import { tellBand, setBand, TELL_ORANGE, TELL_GREEN, TELL_OPACITY } from './dog.js?v=e8f617c';

const Y = 0.016;
const RING = { r: 0, green: false };

export function makeGuard(group) {
  const mesh = new THREE.Mesh(tellBand(), new THREE.MeshBasicMaterial({ color: TELL_ORANGE, transparent: true, opacity: TELL_OPACITY,
    depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
  mesh.name = 'guard';
  mesh.renderOrder = 2;
  mesh.visible = false;
  mesh.frustumCulled = false;
  group.add(mesh);
  return { mesh, r: -1 };
}

export function syncGuard(g, game) {
  const ring = game.asPeanut ? guardRing(game, RING) : null, m = g.mesh;
  if (!!ring !== m.visible) m.visible = !!ring;
  if (!ring) return;
  m.position.set(game.owner.x, Y, game.owner.z);
  if (ring.r !== g.r) { setBand(m.geometry, ring.r, TUNE.frenzy.band); g.r = ring.r; }
  m.material.color.copy(ring.green ? TELL_GREEN : TELL_ORANGE);
}
