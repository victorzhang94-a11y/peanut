import * as THREE from 'three';
import { losing } from '../tugmatch.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const SIZE = [0.09, 0.3], LIFT = 0.013, JUMP = 0.5;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export function makeScuffs(group, n = TUNE.tug.scuffMost) {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  fade.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('fade', fade);
  const mat = new THREE.MeshBasicMaterial({ color: '#2e2318', transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true,
    polygonOffsetFactor: -2 });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float fade;\nvarying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;');
    sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = 'scuffs';
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  group.add(mesh);
  const list = [];
  for (let i = 0; i < n; i++) list.push({ on: false, x: 0, z: 0, a: 0, t: 0 });
  return { mesh, list, fade, next: 0, run: 0, who: null, wx: 0, wz: 0 };
}

export function addScuff(s, x, z, a) {
  const c = s.list[s.next];
  s.next = (s.next + 1) % s.list.length;
  c.on = true; c.x = x; c.z = z; c.a = a; c.t = 0;
}

export function syncScuffs(s, game, dt) {
  const m = game.match, side = m && m.from ? losing(m) : null, L = side === 'you' ? game.owner : side === 'her' ? game.dog : null;
  if (L && s.who === L) {
    const W = L === game.owner ? game.dog : game.owner, dx = L.x - s.wx, dz = L.z - s.wz, step = Math.hypot(dx, dz);
    if (step > 1e-6 && step < JUMP && dx * (W.x - s.wx) + dz * (W.z - s.wz) > 0) {
      s.run += step;
      const a = Math.atan2(dx, dz);
      while (s.run >= TUNE.tug.scuffEvery) { s.run -= TUNE.tug.scuffEvery; addScuff(s, L.x, L.z, a); }
    }
  } else s.run = 0;
  s.who = L;
  if (L) { s.wx = L.x; s.wz = L.z; }
  const fade = TUNE.tug.scuffFade, f = s.fade.array;
  let n = 0;
  for (let i = 0; i < s.list.length; i++) {
    const c = s.list[i];
    if (!c.on) continue;
    c.t += dt;
    if (c.t >= fade) { c.on = false; continue; }
    Q.setFromAxisAngle(UP, c.a); S.set(SIZE[0], 1, SIZE[1]); V.set(c.x, LIFT, c.z);
    s.mesh.setMatrixAt(n, M.compose(V, Q, S));
    f[n++] = 1 - c.t / fade;
  }
  s.mesh.count = n;
  s.mesh.visible = n > 0;
  if (n) { s.mesh.instanceMatrix.needsUpdate = true; s.fade.needsUpdate = true; }
}
