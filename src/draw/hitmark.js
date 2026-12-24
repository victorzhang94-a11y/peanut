import * as THREE from 'three';
import { TUNE } from '../tune.js?v=e8f617c';

const SEG = 40;
const OVER = 7;

export function makeHitMark(group) {
  const M = TUNE.wants.mark, L = TUNE.ownerDay.hits.look;
  const geo = new THREE.RingGeometry(1 - M.width / M.r / 2, 1 + M.width / M.r / 2, SEG, 1).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: L.colour, transparent: true, opacity: L.opacity, depthWrite: false, depthTest: false,
    side: THREE.DoubleSide, fog: false });
  const ring = new THREE.Mesh(geo, mat);
  ring.name = 'hitRing'; ring.visible = false; ring.renderOrder = OVER; ring.frustumCulled = false;
  ring.castShadow = false; ring.receiveShadow = false;
  group.add(ring);
  return { ring };
}

export function syncHitMark(hm, game, t) {
  const h = game.hit, ring = hm.ring;
  ring.visible = !!h && !(game.day && game.day.ended);
  if (!ring.visible) return;
  const L = TUNE.ownerDay.hits.look, k = Math.min(1, Math.max(0, h.k)), e = 1 - (1 - k) * (1 - k);
  const r = L.r[0] + (L.r[1] - L.r[0]) * e;
  ring.position.set(h.x, TUNE.wants.mark.y, h.z);
  ring.scale.set(r, 1, r);
  ring.material.opacity = L.opacity * (1 - k);
}
