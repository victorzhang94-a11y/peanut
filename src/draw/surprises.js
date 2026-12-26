import * as THREE from 'three';
import { Batch, box, blob, post } from './batch.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';
import { birdWalk } from '../birdwalk.js?v=dc17f8a';

export const LOOKS = {
  lizard: () => {
    const b = new Batch();
    b.add(box(-0.03, 0, -0.08, 0.03, 0.03, 0.08), '#7a7046').add(box(-0.0225, 0, 0.08, 0.0225, 0.025, 0.13), '#6c6440').add(box(-0.01, 0, -0.23, 0.01, 0.015, -0.08), '#6c6440');
    for (const [x, z] of [[-0.04, 0.05], [0.04, 0.05], [-0.04, -0.05], [0.04, -0.05]]) b.add(box(x - 0.015, 0, z - 0.0075, x + 0.015, 0.01, z + 0.0075), '#6c6440');
    return b.geometry();
  },
  magpies: () => {
    const parts = TUNE.daily.surprises.birds.map(() => {
      const b = new Batch(), k = 1.3;
      b.add(box(-0.045 * k, 0.05 * k, -0.1 * k, 0.045 * k, 0.12 * k, 0.1 * k), '#151515').add(box(-0.04 * k, 0.12 * k, -0.07 * k, 0.04 * k, 0.135 * k, 0.04 * k), '#f4f4f4')
        .add(blob(0, 0.14 * k, 0.1 * k, 0.045 * k, 0.045 * k, 0.045 * k, 1), '#151515').add(box(-0.008 * k, 0.135 * k, 0.14 * k, 0.008 * k, 0.15 * k, 0.19 * k), '#e8b04a')
        .add(box(-0.025 * k, 0.07 * k, -0.22 * k, 0.025 * k, 0.09 * k, -0.1 * k), '#151515')
        .add(post(-0.02 * k, 0, 0.006, 0, 0.05 * k, 4), '#3a3a3a').add(post(0.02 * k, 0, 0.006, 0, 0.05 * k, 4), '#3a3a3a');
      return b.geometry();
    });
    const total = parts.reduce((s, g) => s + g.attributes.position.count, 0), pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), col = new Float32Array(total * 3);
    const start = [], n = [];
    let at = 0;
    for (const g of parts) {
      start.push(at); n.push(g.attributes.position.count);
      pos.set(g.attributes.position.array, at * 3); nrm.set(g.attributes.normal.array, at * 3); col.set(g.attributes.color.array, at * 3);
      at += g.attributes.position.count;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.userData.birds = { base: pos, baseNormal: nrm, start, n };
    poseMagpies(g, 0);
    return g;
  },
  moth: () => {
    const b = new Batch(), M = TUNE.daily.surpriseLook.moth;
    const wing = (sx, k) => {
      const pts = [[0, 0.01], [0.05, 0.045], [0.11, 0.015], [0.1, -0.04], [0.04, -0.06], [0, -0.02]].map(([x, y]) => new THREE.Vector2(x * k * sx, y * k));
      if (sx < 0) pts.reverse();
      return new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2);
    };
    for (const s of [-1, 1]) {
      b.add(wing(s, 1).translate(0, 0, 0), M.edge);
      b.add(wing(s, 0.8).translate(s * 0.005, 0.002, 0), M.wing);
      b.add(new THREE.CylinderGeometry(0.002, 0.002, 0.07, 3).rotateX(Math.PI / 2).rotateY(s * 0.4).translate(s * 0.015, 0.004, 0.08), M.body);
    }
    b.add(blob(0, 0.006, 0, 0.014, 0.012, 0.05, 1), M.body);
    return b.geometry();
  },
  flyer: () => {
    const b = new Batch();
    b.add(box(-0.105, 0, -0.15, 0.105, 0.004, 0.15), '#f4f1e6').add(box(-0.105, 0.004, 0.08, 0.105, 0.0055, 0.15), '#e7c94a');
    for (let i = 0; i < 4; i++) b.add(box(-0.08, 0.004, -0.11 + i * 0.045, 0.06 - (i % 2) * 0.05, 0.0055, -0.1 + i * 0.045), '#8d8a84');
    return b.geometry();
  },
  ball: () => {
    const r = TUNE.daily.surpriseLook.ball, b = new Batch();
    b.add(new THREE.SphereGeometry(r, 10, 8).translate(0, r, 0), '#d7e83a').add(new THREE.TorusGeometry(r * 1.003, r * 0.07, 5, 14).rotateY(Math.PI / 2).translate(0, r, 0), '#f4f1e6');
    return b.geometry();
  },
  sprinkler: () => {
    const S = TUNE.daily.surprises, L = TUNE.daily.surpriseLook.sprinkler, b = new Batch();
    b.add(post(0, 0, 0.04, 0, 0.1, 8, 0.025), '#5f6b73');
    for (let i = 0; i < L.arcs; i++) {
      const a = i * Math.PI * 2 / L.arcs, dx = Math.sin(a), dz = Math.cos(a), y0 = 0.1, y1 = 0.02;
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, y0, 0), new THREE.Vector3(dx * S.spray / 2, (4 * L.peak - y0 - y1) / 2, dz * S.spray / 2), new THREE.Vector3(dx * S.spray, y1, dz * S.spray));
      b.add(new THREE.TubeGeometry(c, 10, 0.028, 5, false), '#b9e0f3');
      for (const k of [0.45, 0.72, 0.95]) b.add(blob(...c.getPoint(k).toArray(), 0.05, 0.05, 0.05, 0), '#d9f0fb');
    }
    return b.geometry();
  },
};

const WALK = { dx: 0, dz: 0, y: 0, a: 0, peck: 0 };
function poseMagpies(geo, t) {
  const U = geo.userData.birds, P = geo.attributes.position, N = geo.attributes.normal, offs = TUNE.daily.surprises.birds, tilt = TUNE.birds.walk.tilt;
  for (let i = 0; i < offs.length; i++) {
    const w = birdWalk(t, i, WALK), ca = Math.cos(w.a), sa = Math.sin(w.a), th = tilt * w.peck, ct = Math.cos(th), st = Math.sin(th);
    const ox = offs[i][0] + w.dx, oy = w.y, oz = offs[i][1] + w.dz;
    for (let v = U.start[i], e = v + U.n[i]; v < e; v++) {
      const o = v * 3;
      let x = U.base[o], y = U.base[o + 1], z = U.base[o + 2], y2 = y * ct - z * st, z2 = y * st + z * ct;
      P.array[o] = x * ca + z2 * sa + ox; P.array[o + 1] = y2 + oy; P.array[o + 2] = -x * sa + z2 * ca + oz;
      x = U.baseNormal[o]; y = U.baseNormal[o + 1]; z = U.baseNormal[o + 2]; y2 = y * ct - z * st; z2 = y * st + z * ct;
      N.array[o] = x * ca + z2 * sa; N.array[o + 1] = y2; N.array[o + 2] = -x * sa + z2 * ca;
    }
  }
  P.needsUpdate = true; N.needsUpdate = true;
}

export function makeSurprises(group, view, game) {
  const P = game.asPeanut, list = P && P.surprises;
  if (!list) return null;
  const meshes = {}, pairs = [], A = TUNE.daily.surpriseLook.sprinkler.alpha;
  for (const s of list) {
    if (meshes[s.kind] || !LOOKS[s.kind]) continue;
    const spray = s.kind === 'sprinkler';
    const m = new THREE.Mesh(LOOKS[s.kind](), new THREE.MeshLambertMaterial(spray ? { vertexColors: true, transparent: true, opacity: A, depthWrite: false } : { vertexColors: true }));
    m.name = 'surprise:' + s.kind; m.visible = false; m.castShadow = !spray && s.kind !== 'moth' && s.kind !== 'flyer'; m.receiveShadow = false;
    if (spray) m.renderOrder = 2;
    if (s.kind === 'magpies') m.frustumCulled = false;
    group.add(m);
    meshes[s.kind] = m; pairs.push([s, m]);
  }
  return { meshes, list: pairs };
}

export function syncSurprises(sv, game, dt, t) {
  if (!sv) return;
  const S = TUNE.daily.surprises, L = TUNE.daily.surpriseLook;
  for (let i = 0; i < sv.list.length; i++) {
    const s = sv.list[i][0], m = sv.list[i][1], on = s.state === 'on';
    if (m.visible !== on) m.visible = on;
    if (!on) continue;
    switch (s.kind) {
      case 'lizard': m.position.set(s.x, 0, s.z); m.scale.setScalar(L.lizard); m.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.2; break;
      case 'magpies': m.position.set(s.x, 0, s.z); poseMagpies(m.geometry, t); break;
      case 'moth':
        m.position.set(s.x, s.y, s.z); m.rotation.y = -s.t * S.moth.spin; m.scale.set(L.moth.size * (0.6 + 0.4 * Math.abs(Math.sin(t * L.moth.flap))), L.moth.size, L.moth.size);
        break;
      case 'sprinkler': m.position.set(s.x, 0, s.z); m.rotation.y = t * L.sprinkler.spin; break;
      case 'flyer': {
        const k = s.phase === 'flying' ? Math.min(1, s.t / S.flyFor) : 1, up = s.phase === 'flying' ? L.flyer.rise * Math.sin(Math.PI * k) : 0;
        m.position.set(s.x, up, s.z);
        m.rotation.set(up > 0 ? s.t * L.flyer.tumble[0] : 0, 0.4, up > 0 ? s.t * L.flyer.tumble[1] : 0);
        break;
      }
      case 'ball': m.position.set(s.x, s.y, s.z); m.rotation.x = s.t * 9; break;
    }
  }
}
