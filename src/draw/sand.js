import * as THREE from 'three';
import { TUNE } from '../tune.js?v=e8f617c';

const PAD = 0.035, TOE = 0.016, SIDE = 0.05, Y = 0.014;
const TOES = [[-0.03, 0.045], [0, 0.055], [0.03, 0.045]];
const HOLE = 0.2, MOUND = 0.16, DARK = new THREE.Color('#4a3520'), LIGHT = new THREE.Color('#b08a55');
const SAND = '#bf9f6b', WHITE = new THREE.Color('#ffffff');
let MUD = null;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export function makeSand(group, prints, holes) {
  const mat = c => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -2,
    depthWrite: false });
  const paws = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2), mat(SAND), prints * 4);
  const pits = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), mat('#ffffff'), holes * 2);
  for (let i = 0; i < holes; i++) { pits.setColorAt(i * 2, DARK); pits.setColorAt(i * 2 + 1, LIGHT); }
  paws.name = 'pawPrints'; pits.name = 'holes';
  paws.count = 0; pits.count = 0;
  paws.frustumCulled = pits.frustumCulled = false;
  group.add(paws, pits);
  return { paws, pits, n: -1, h: -1, max: prints, most: holes };
}

export function syncSand(sand, P, G = null) {
  const gone = G ? G.gone : 0;
  if (P.printsN !== sand.n || gone !== sand.g) {
    sand.n = P.printsN; sand.g = gone;
    const k = Math.min(P.printsN, sand.max), tint = !!sand.paws.instanceColor || P.prints.some(q => q.mud);
    for (let i = 0; i < k; i++) {
      const p = P.prints[i], side = (i % 2 ? 1 : -1) * SIDE, c = Math.cos(p.a), s = Math.sin(p.a), o = p.gone ? 0 : 1;
      const bx = p.x + c * side, bz = p.z - s * side;
      Q.setFromAxisAngle(UP, p.a);
      put(sand.paws, i * 4, bx, bz, PAD * o, PAD * 1.2 * o);
      for (let t = 0; t < 3; t++) {
        const [u, v] = TOES[t];
        put(sand.paws, i * 4 + 1 + t, bx + c * u + s * v, bz - s * u + c * v, TOE * o, TOE * o);
      }
      if (tint) for (let t = 0; t < 4; t++) sand.paws.setColorAt(i * 4 + t, p.mud ? mud() : WHITE);
    }
    sand.paws.count = k * 4;
    sand.paws.instanceMatrix.needsUpdate = true;
    if (sand.paws.instanceColor) sand.paws.instanceColor.needsUpdate = true;
  }
  if (P.holes.length !== sand.h) {
    sand.h = P.holes.length;
    const k = Math.min(sand.h, sand.most);
    Q.identity();
    for (let i = 0; i < k; i++) {
      const [x, z] = P.holes[i];
      put(sand.pits, i * 2, x, z, HOLE, HOLE * 0.8);
      put(sand.pits, i * 2 + 1, x + 0.24, z + 0.08, MOUND, MOUND * 0.7, 0.004);
    }
    sand.pits.count = k * 2;
    sand.pits.instanceMatrix.needsUpdate = true;
  }
}

function put(mesh, i, x, z, rx, rz, up = 0) {
  P.set(x, Y + up, z); S.set(rx, 1, rz);
  M.compose(P, Q, S);
  mesh.setMatrixAt(i, M);
}

function mud() {
  if (MUD) return MUD;
  const b = new THREE.Color(SAND);
  MUD = new THREE.Color(TUNE.garden.look.mud);
  MUD.setRGB(Math.min(1, MUD.r / b.r), Math.min(1, MUD.g / b.g), Math.min(1, MUD.b / b.b));
  return MUD;
}
