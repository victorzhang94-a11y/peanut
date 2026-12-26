import * as THREE from 'three';
import { TUNE } from '../tune.js?v=f075809';

const _eye = new THREE.Vector3(), _at = new THREE.Vector3(), _day = new THREE.Vector3(), _dayAt = new THREE.Vector3();
export const smooth = k => k * k * (3 - 2 * k);

export function leanTo(rig, k, eye, at) {
  rig.view.leaning = true;
  const g = rig.view.group, P = rig.pose;
  g.localToWorld(_eye.copy(eye)); g.localToWorld(_at.copy(at));
  g.localToWorld(_day.copy(P.eye)); g.localToWorld(_dayAt.copy(P.target));
  rig.camera.position.lerpVectors(_day, _eye, k);
  rig.camera.lookAt(_at.lerpVectors(_dayAt, _at, k));
}

export function makeFridgeCam(data) {
  const f = data.things.find(t => t.id === 'fridge'), C = TUNE.things.fridgeCam;
  if (!f) return null;
  const spot = ([out, along, up]) => ({ x: f.x - f.w / 2 - out, y: up, z: f.z + along });
  return { k: 0, eye: spot(C.eye), at: spot(C.at) };
}
export function fridgeCam(fc, rig, game, dt) {
  if (!fc) return false;
  const C = TUNE.things.fridgeCam, on = !!game.parkChaosOn && !game.asPeanut && !!game.use && game.use.id === 'fridge';
  fc.k = Math.min(1, Math.max(0, fc.k + (on ? dt / C.lean : -dt / C.back)));
  if (fc.k > 0) leanTo(rig, smooth(fc.k), fc.eye, fc.at);
  return fc.k > 0.35;
}
