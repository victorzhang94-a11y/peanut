import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';
import { bowlNext, stepNext } from '../jobs.js?v=0da81a3';
import { lunchNext } from '../cook.js?v=0da81a3';
import { foodNext } from '../feeding.js?v=0da81a3';
import { nextBox } from '../nextparcel.js?v=0da81a3';

const SEG = 40;
const OVER = 7;

export function makeWantMark(group) {
  return { ring: makeRing(group, 'wantRing') };
}

function makeRing(group, name) {
  const M = TUNE.wants.mark;
  const geo = new THREE.RingGeometry(1 - M.width / M.r / 2, 1 + M.width / M.r / 2, SEG, 2).rotateX(-Math.PI / 2);
  const P = geo.attributes.position, col = new Float32Array(P.count * 3), mid = new THREE.Color(M.colour), rim = new THREE.Color(M.rim);
  for (let i = 0; i < P.count; i++) (Math.abs(Math.hypot(P.getX(i), P.getZ(i)) - 1) < 1e-4 ? mid : rim).toArray(col, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: M.lo, depthWrite: false, depthTest: false,
    side: THREE.DoubleSide, fog: false });
  const ring = new THREE.Mesh(geo, mat);
  ring.name = name; ring.visible = false; ring.renderOrder = OVER; ring.frustumCulled = false;
  group.add(ring);
  return ring;
}

export function syncWantMark(m, game, t) {
  const M = TUNE.wants.mark, at = bowlNext(game) || foodNext(game) || stepNext(game) || lunchNext(game) || nextBoxRing(game), ring = m.ring;
  const k = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * M.hz), s = 1 + M.grow * k;
  ring.visible = !!at;
  if (!at) return;
  ring.position.set(at[0], M.y, at[1]);
  ring.scale.set(M.r * s, 1, M.r * s);
  ring.material.opacity = M.lo + (M.hi - M.lo) * k;
}

const BOX = [0, 0];
export function nextBoxRing(game) {
  const b = game.asPeanut ? null : nextBox(game);
  if (!b || !b.after) return null;
  BOX[0] = b.x; BOX[1] = b.z;
  return BOX;
}
