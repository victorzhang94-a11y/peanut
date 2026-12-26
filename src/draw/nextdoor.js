import * as THREE from 'three';
import { Batch, post, blob, box } from './batch.js?v=0da81a3';
import { neighbourLayout } from '../neighbours.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qz = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);
const C = new THREE.Color();
const POT_MID = 0.2;

export function potGeometry() {
  const b = new Batch();
  b.add(post(0, 0, 0.17, 0, 0.4, 8, 0.24), '#b0643f').add(blob(0, 0.62, 0, 0.3, 0.26, 0.3, 1), '#4b7d3b');
  b.add(post(0, 0, 0.245, 0.37, 0.403, 8, 0.245), '#9d5636');
  return b.geometry();
}

export function toyGeometry(kind) {
  const b = new Batch();
  if (kind === 'squeaky') {
    b.add(blob(0, 0.07, 0, 0.075, 0.065, 0.09, 1), '#f2c53a').add(blob(0, 0.13, 0.07, 0.05, 0.045, 0.05, 1), '#f2c53a')
      .add(box(-0.02, 0.12, 0.105, 0.02, 0.138, 0.15), '#e8863a').add(blob(-0.025, 0.145, 0.095, 0.01, 0.01, 0.01, 0), '#1d1d1f').add(blob(0.025, 0.145, 0.095, 0.01, 0.01, 0.01, 0), '#1d1d1f');
  } else if (kind === 'dogball') {
    b.add(new THREE.SphereGeometry(0.065, 12, 9).translate(0, 0.065, 0), '#3b82d6').add(new THREE.CylinderGeometry(0.0665, 0.0665, 0.022, 14).translate(0, 0.065, 0), '#f4f1e6');
  } else {
    b.add(new THREE.TorusGeometry(0.085, 0.03, 8, 16).rotateX(Math.PI / 2).translate(0, 0.03, 0), '#e8643a');
    b.add(new THREE.TorusGeometry(0.085, 0.0315, 8, 5, 0.9).rotateX(Math.PI / 2).translate(0, 0.03, 0), '#f4f1e6');
  }
  return b.geometry();
}

const material = () => new THREE.MeshLambertMaterial({ vertexColors: true });

export function makeNextDoor(group, view, game) {
  const pots = new THREE.InstancedMesh(potGeometry(), material(), 2);
  pots.name = 'yardPots'; pots.count = 0; pots.visible = false; pots.castShadow = true; pots.receiveShadow = true;
  group.add(pots);
  const toys = {}, kind = game.daily && game.daily.fenceToy;
  if (kind) {
    const m = new THREE.Mesh(toyGeometry(kind), material());
    m.name = 'fenceToy'; m.visible = false; m.castShadow = true;
    group.add(m); toys[kind] = m;
  }
  const n = TUNE.daily.bits.max, L = TUNE.daily.yardLook;
  const bits = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 9), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n);
  bits.name = 'bits'; bits.count = 0; bits.visible = false; bits.receiveShadow = true;
  for (let i = 0; i < n; i++) bits.setColorAt(i, C.set(L.soilCols[i % L.soilCols.length]));
  group.add(bits);
  const np = neighbourLayout(game.world).pots.length;
  return { view, pots, toys, bits, kind, lay: neighbourLayout(game.world), refs: null, pk: new Float64Array(np * 3).fill(NaN), bitsK: NaN, soilN: 0 };
}

function refsOf(nd, game) {
  const C = game.asPeanut && game.asPeanut.chaos;
  if (!C) return null;
  if (!nd.refs) {
    nd.refs = { fenceToy: C.items.find(q => q.id === 'fenceToy') || null };
    for (const p of nd.lay.pots) nd.refs[p.id] = C.items.find(q => q.id === p.id) || null;
  }
  return nd.refs;
}

function bitsKey(soil, conf) {
  let k = (soil ? soil.length : 0) * 1009 + (conf ? conf.length : 0) * 31;
  if (soil) for (let i = 0; i < soil.length; i++) k += soil[i].x * (i + 1.3) + soil[i].z * (i + 2.9);
  if (conf) for (let i = 0; i < conf.length; i++) k += conf[i].x * (i + 3.7) + conf[i].z * (i + 5.3);
  return k;
}

export function syncNextDoor(nd, game, dt, t) {
  const on = !!game.nextDoor, L = TUNE.daily.yardLook, refs = refsOf(nd, game), pots = nd.lay.pots;
  let dirty = false;
  for (let i = 0; i < pots.length; i++) {
    const p = pots[i], it = refs ? refs[p.id] : null;
    let code = 1, x = p.x, z = p.z;
    if (!on) code = 0;
    else if (it) {
      if (it.state === 'home') { x = it.x; z = it.z; } else if (it.state === 'lying') { code = 2; x = it.x; z = it.z; } else code = 0;
    }
    if (nd.pk[i * 3] !== code || nd.pk[i * 3 + 1] !== x || nd.pk[i * 3 + 2] !== z) { dirty = true; nd.pk[i * 3] = code; nd.pk[i * 3 + 1] = x; nd.pk[i * 3 + 2] = z; }
  }
  if (dirty) {
    let n = 0;
    for (let i = 0; i < pots.length; i++) {
      const code = nd.pk[i * 3];
      if (!code) continue;
      const sc = L.pot[pots[i].id], x = nd.pk[i * 3 + 1], z = nd.pk[i * 3 + 2];
      if (code === 2) {
        Q.setFromAxisAngle(UP, n * 2.1 + 0.6).multiply(Qz.setFromAxisAngle(FWD, L.lie));
        V.set(0, POT_MID * sc, 0).applyQuaternion(Q);
        M.compose(V.set(x - V.x, 0.24 * sc - V.y, z - V.z), Q, S.set(sc, sc, sc));
      } else M.compose(V.set(x, 0, z), Q.identity(), S.set(sc, sc, sc));
      nd.pots.setMatrixAt(n++, M);
    }
    nd.pots.count = n;
    nd.pots.instanceMatrix.needsUpdate = true;
    if (n) nd.pots.computeBoundingSphere();
  }
  let show = nd.pots.count > 0;
  if (show && game.asPeanut) {
    let best = Infinity;
    for (let i = 0; i < pots.length; i++) if (nd.pk[i * 3]) best = Math.min(best, Math.hypot(nd.pk[i * 3 + 1] - game.dog.x, nd.pk[i * 3 + 2] - game.dog.z));
    show = best <= L.potsNear;
  }
  if (nd.pots.visible !== show) nd.pots.visible = show;
  const toy = nd.toys[nd.kind];
  if (toy) {
    const T = on ? game.nextDoor.toy : null, it = refs ? refs.fenceToy : null;
    let at = null;
    if (T) {
      if (it && it.state === 'lying') at = it;
      else if ((!it || it.state === 'hidden') && (T.state === 'his' || T.state === 'over')) at = T;
    }
    if (toy.visible !== !!at) toy.visible = !!at;
    if (at) toy.position.set(at.x, 0, at.z);
  }
  const soil = on ? game.nextDoor.soil : null, conf = game.asPeanut && game.asPeanut.bigDay ? game.asPeanut.bigDay.confetti : null;
  const m = nd.bits, max = m.instanceMatrix.count, sn = soil ? Math.min(soil.length, max) : 0, cn = conf ? Math.min(conf.length, max - sn) : 0, key = bitsKey(soil, conf);
  nd.soilN = sn;
  if (key !== nd.bitsK) {
    nd.bitsK = key;
    const T = TUNE.daily.bigLook;
    for (let i = 0; i < sn; i++) {
      Q.setFromAxisAngle(UP, i * 2.3);
      M.compose(V.set(soil[i].x, L.thick / 2, soil[i].z), Q, S.set(L.soil[0] * (0.8 + 0.15 * (i % 3)), L.thick, L.soil[1] * (0.85 + 0.2 * (i % 2))));
      m.setMatrixAt(i, M);
      m.setColorAt(i, C.set(L.soilCols[i % L.soilCols.length]));
    }
    for (let i = 0; i < cn; i++) {
      Q.setFromAxisAngle(UP, conf[i].a + i * 0.9);
      M.compose(V.set(conf[i].x, T.confettiThick / 2, conf[i].z), Q, S.set(T.confetti[0] * (0.7 + 0.15 * (i % 4)), T.confettiThick, T.confetti[1] * (0.8 + 0.12 * (i % 3))));
      m.setMatrixAt(sn + i, M);
      m.setColorAt(sn + i, C.set(T.confettiCols[i % T.confettiCols.length]));
    }
    m.count = sn + cn; m.visible = sn + cn > 0;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    if (sn + cn) m.computeBoundingSphere();
  }
}
