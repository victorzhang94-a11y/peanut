import * as THREE from 'three';
import { spring } from '../ease.js?v=f075809';
import { stickToWorld, swingYaw, steadyFor, LOOK_Y, camAim, camPull, lift, lookAt, camAt } from '../cammath.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';

const _eye = new THREE.Vector3(), _at = new THREE.Vector3();

export function createRig(view, camera, x, z, yaw) {
  view.group.updateWorldMatrix(true, false);
  return { view, camera, x, z, yaw, far: 1, areas: null, look: null, lift: 0, close: 0, aim: { x, z }, eye: { x: 0, z: 0 }, pose: { eye: { x: 0, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } },
    latch: yaw, held: false, movingFor: 0, steady: { for: 0, dir: null }, swing: yaw, v: { x: 0, z: 0, yaw: 0, far: 0, close: 0 }, room: { room: null, out: 0 } };
}

export function aim(rig) {
  const g = rig.view.group, s = Math.sin(rig.yaw), c = Math.cos(rig.yaw), { eye, target } = rig.pose;
  const k = rig.far || 1;
  rig.look = lookAt(rig.areas, rig.z);
  rig.lift = rig.look ? lift(rig.areas, rig.x, rig.z, rig.yaw) * (1 - rig.close) : 0;
  const K = camAt(rig.lift, rig.look);
  rig.eye.x = rig.x - s * K.back * k; rig.eye.z = rig.z + c * K.back * k;
  eye.x = rig.eye.x; eye.y = K.up * k; eye.z = rig.eye.z;
  target.x = rig.x + s * K.ahead; target.y = LOOK_Y; target.z = rig.z - c * K.ahead;
  rig.camera.position.copy(g.localToWorld(_eye.set(eye.x, eye.y, eye.z)));
  rig.camera.lookAt(g.localToWorld(_at.set(target.x, target.y, target.z)));
}

export function readStick(rig, stick, out) {
  const on = Math.hypot(stick.x, stick.y) > TUNE.cam.dead;
  if (on && !rig.held) rig.latch = rig.yaw;
  rig.held = on;
  if (!on) { out.x = 0; out.z = 0; return out; }
  return stickToWorld(stick.x, stick.y, rig.latch, out);
}

export function followRig(rig, fx, fz, move, dt) {
  const moving = Math.hypot(move.x, move.z) > TUNE.cam.dead, S = TUNE.cam.spring;
  rig.movingFor = steadyFor(rig.steady, moving ? move : null, dt);
  rig.swing = swingYaw(rig.swing, moving ? move : null, rig.movingFor, dt);
  spring(rig, rig.v, 'yaw', rig.yaw + Math.atan2(Math.sin(rig.swing - rig.yaw), Math.cos(rig.swing - rig.yaw)), S.turn, dt);
  const w = 2 * TUNE.cam.follow;
  spring(rig, rig.v, 'x', fx, w, dt); spring(rig, rig.v, 'z', fz, w, dt);
  aim(rig);
}

export function stepCam(rig, game, asPeanut, level, move, dt) {
  rig.areas = game.world.areas || null;
  spring(rig, rig.v, 'close', closeUp(game) ? 1 : 0, TUNE.homeStreet.look.close, dt);
  camAim(game, asPeanut, rig.aim);
  const lap = asPeanut ? lapOf(game.dog) : null;
  if (lap) { rig.aim.x = lap.x; rig.aim.z = lap.z; }
  spring(rig, rig.v, 'far', lap ? TUNE.asPeanut.wants.lapCam : asPeanut ? camPull(level) : 1, 2 * TUNE.cam.pull.ease, dt);
  followRig(rig, rig.aim.x, rig.aim.z, move, dt);
}

const LAP = { x: 0, z: 0 };
export function lapOf(dog) {
  const th = dog.thing;
  if (!dog.player || dog.state !== 'lap' || !th || !th.at) return null;
  LAP.x = th.lapX; LAP.z = th.lapZ;
  return LAP;
}

const closeUp = game => !!(game.dog.frenzy || game.match || game.bump || (game.boss && game.boss.on));

export function cutCam(rig, game, asPeanut) {
  camAim(game, asPeanut, rig.aim);
  rig.x = rig.aim.x; rig.z = rig.aim.z; rig.v.x = rig.v.z = 0;
  rig.room.out = Infinity;
}
