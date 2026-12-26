import * as THREE from 'three';
import { TUNE } from '../tune.js?v=dc17f8a';
import { backDoor } from '../peanut/backdoor.js?v=dc17f8a';
import { leanTo, smooth } from './leanin.js?v=dc17f8a';

const UP = 0.035;
const WARM = [1, 0.86, 0.58];

export function makeDoorLight(view, game) {
  const d = backDoor(game);
  if (!d) return null;
  const L = TUNE.backDoor.light, v = d.o === 'v', a = v ? d.rect[1] : d.rect[0], len = (v ? d.rect[3] : d.rect[2]) - a;
  const into = v ? (d.side === 'right' ? -1 : 1) : (d.side === 'back' ? -1 : 1);
  const rows = [[-L.out, 0], [0, 1], [L.in * 0.45, 0.6], [L.in, 0]], cols = [[-0.12, 0], [0.08, 1], [0.92, 1], [1.12, 0]];
  const pos = [], col = [], idx = [];
  for (const [s, r] of rows) for (const [u, c] of cols) {
    const w = 1 + L.spread / len * Math.max(0, s) / L.in, along = 0.5 + (u - 0.5) * w;
    pos.push(v ? into * s : along * len, 0, v ? along * len : into * s);
    for (const q of WARM) col.push(q * r * c);
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const n = i * 4 + j; idx.push(n, n + 1, n + 4, n + 1, n + 5, n + 4); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, fog: false }));
  mesh.name = 'doorLight'; mesh.visible = false; mesh.renderOrder = 2;
  mesh.position.set(v ? d.cx : a, UP, v ? a : d.cz);
  view.group.add(mesh);
  return { mesh, door: d, v, k: 0, into, camT: Infinity, was: false };
}

export function syncDoorLight(dl, view, dt) {
  if (!dl) return;
  const L = TUNE.backDoor.light, d = dl.door, obj = view.doorMeshes.get(d.id), t = obj && obj.userData.posed !== undefined ? obj.userData.posed : d.t;
  const up = d.forHer && d.open;
  dl.k = up ? Math.min(1, Math.max(dl.k, t)) : dt > 0 ? Math.max(0, dl.k - dt / L.fade) : 0;
  dl.mesh.visible = dl.k > 0.01;
  if (!dl.mesh.visible) return;
  dl.mesh.material.opacity = L.k * dl.k;
  if (up) dl.mesh.scale[dl.v ? 'z' : 'x'] = Math.max(0.02, t);
}

const _eye = new THREE.Vector3(), _at = new THREE.Vector3();
const spot = (d, v, into, [s, u, y], out) => (v ? out.set(d.cx + into * s, y, d.cz + u) : out.set(d.cx + u, y, d.cz + into * s));

export function doorCam(dl, rig, dt) {
  if (!dl) return;
  const d = dl.door, C = TUNE.backDoor.cam, on = d.forHer && d.open, obj = rig.view.doorMeshes && rig.view.doorMeshes.get(d.id), F = obj && obj.userData.fader;
  if (on && !dl.was && dt > 0) dl.camT = 0;
  dl.was = on;
  const T = dl.camT += dt, k = T < C.lean ? smooth(T / C.lean) : T < C.stay ? 1 : smooth(Math.max(0, 1 - (T - C.stay) / C.back));
  if (F) F.held = k > 0;
  if (k > 0) leanTo(rig, k, spot(d, dl.v, dl.into, C.eye, _eye), spot(d, dl.v, dl.into, C.at, _at));
}
