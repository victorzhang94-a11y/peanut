import * as THREE from 'three';
import { TUNE } from '../tune.js?v=49f6089';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export function makePuffs(group) {
  const P = TUNE.feel.puffs, n = P.pool;
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: P.opacity, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), mat, n);
  mesh.name = 'puffs'; mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false;
  for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); mesh.setColorAt(i, _c.set('#ffffff')); }
  group.add(mesh);
  const tints = {};
  for (const k in P.tint) tints[k] = new THREE.Color(P.tint[k]);
  const list = [];
  for (let i = 0; i < n; i++) list.push({ on: false, pop: false, t: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0 });
  return { mesh, list, next: 0, tints, seed: 0x5eed };
}

function r01(pf) {
  pf.seed = (pf.seed * 1664525 + 1013904223) >>> 0;
  return pf.seed / 4294967296;
}
function take(pf) {
  const i = pf.next;
  pf.next = (pf.next + 1) % pf.list.length;
  return i;
}

export function spawnPuffs(pf, fs, at) {
  const P = TUNE.feel.puffs, O = TUNE.feel.pop;
  for (let c = 0; c < fs.n; c++) {
    const cue = fs.cues[c];
    if (Math.hypot(cue.x - at.x, cue.z - at.z) > P.far) continue;
    const tint = pf.tints[cue.tint] || pf.tints.floor, pop = cue.kind === 'pop', n = pop ? O.n : P.n;
    for (let k = 0; k < n; k++) {
      const i = take(pf), q = pf.list[i];
      q.on = true; q.pop = pop; q.t = 0;
      if (pop) {
        const a = (k + r01(pf) * 0.6) / n * Math.PI * 2, s = O.speed * (0.7 + 0.5 * r01(pf));
        Object.assign(q, { life: O.life, x: cue.x, y: 0.45, z: cue.z, vx: Math.sin(a) * s, vy: O.up * (0.7 + 0.6 * r01(pf)), vz: Math.cos(a) * s, size: O.size });
      } else {
        const back = cue.dir + Math.PI + (r01(pf) - 0.5) * 1.4, sp = P.spread * r01(pf), d = P.drift * (0.6 + 0.6 * r01(pf));
        Object.assign(q, { life: P.life * (0.8 + 0.4 * r01(pf)), x: cue.x + Math.sin(back) * sp, y: 0.05, z: cue.z + Math.cos(back) * sp,
          vx: Math.sin(back) * d, vy: P.rise, vz: Math.cos(back) * d, size: P.size[0] + (P.size[1] - P.size[0]) * 0.3 * r01(pf) });
      }
      pf.mesh.setColorAt(i, tint);
    }
    pf.mesh.instanceColor.needsUpdate = true;
  }
}

export function syncPuffs(pf, dt) {
  const P = TUNE.feel.puffs, mesh = pf.mesh, list = pf.list;
  let top = 0;
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    if (!q.on) continue;
    q.t += dt;
    if (q.t >= q.life) { q.on = false; mesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    const k = q.t / q.life;
    let s;
    if (q.pop) {
      q.vy -= 9.8 * 0.5 * dt;
      s = q.size * (1 - k * k);
    } else {
      const slow = Math.exp(-3 * dt);
      q.vx *= slow; q.vz *= slow;
      s = (q.size + (P.size[1] - q.size) * Math.sqrt(k)) * (1 - k * k * k);
    }
    q.x += q.vx * dt; q.y = Math.max(0.02, q.y + q.vy * dt); q.z += q.vz * dt;
    _p.set(q.x, q.y, q.z); _s.set(s, s * 0.8, s);
    mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    top = i + 1;
  }
  mesh.count = top;
  mesh.visible = top > 0;
  mesh.instanceMatrix.needsUpdate = true;
}
