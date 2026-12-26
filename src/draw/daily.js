import * as THREE from 'three';
import { binPose, swept, placeOf } from '../daily.js?v=0da81a3';
import { binWhere } from '../wheelie.js?v=0da81a3';
import { poseBins } from './world.js?v=0da81a3';
import { placeStreetBins } from './streetbins.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler();
const C = new THREE.Color(), POSE = {};

export function makeDaily(group, view, game) {
  const L = TUNE.daily.look, B = TUNE.daily.bins;
  const spill = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), B.spill);
  spill.name = 'spill'; spill.count = 0; spill.visible = false; spill.receiveShadow = true;
  for (let i = 0; i < B.spill; i++) spill.setColorAt(i, C.set(L.spillCols[i % L.spillCols.length]));
  group.add(spill);
  const n = TUNE.daily.leaves.n + TUNE.gusts.leaves.n;
  const leaf = new THREE.CircleGeometry(0.5, 7).rotateX(-Math.PI / 2);
  const leaves = new THREE.InstancedMesh(leaf, new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), n);
  leaves.name = 'leaves'; leaves.count = 0; leaves.visible = false; leaves.frustumCulled = false;
  for (let i = 0; i < n; i++) leaves.setColorAt(i, C.set(L.leafCols[i % L.leafCols.length]));
  group.add(leaves);
  const bins = view.bins || [];
  const street = view.streetBins || null;
  placeStreetBins(street, game);
  return { view, bins, street, spill, leaves, shoes: view.shoes || [], spillN: -1, was: bins.map(() => ({})), lids: bins.map(() => new THREE.Quaternion()),
    roll: bins.map(() => ({ wheeled: false, t: Infinity, x: 0, z: 0, h: 0 })) };
}

export function syncDaily(dv, game, dt, t) {
  const d = game.daily, L = TUNE.daily.look;
  let moved = false;
  for (let i = 0; i < dv.bins.length; i++) {
    const q = dv.bins[i], p = rolled(dv, game, i, binPose(game, i, POSE), dt), w = dv.was[i];
    if (w.x === p.x && w.z === p.z && w.h === p.heading && w.tipped === p.tipped) continue;
    w.x = p.x; w.z = p.z; w.h = p.heading; w.tipped = p.tipped; moved = true;
    q.group.position.set(p.x, 0, p.z);
    q.group.rotation.y = p.heading - TUNE.daily.binHome;
    q.tip.rotation.x = p.tipped ? q.side * Math.PI / 2 : 0;
  }
  for (let i = 0; i < dv.bins.length; i++) {
    const q = dv.bins[i], open = dv.was[i].tipped ? L.lidOpen : 0;
    if (open !== 0 || q.lid.angle !== 0) {
      q.lid.angle = open;
      q.lid.pivot.quaternion.setFromAxisAngle(q.lid.axis, open);
    }
    const lq = dv.lids[i];
    if (!lq.equals(q.lid.pivot.quaternion)) { lq.copy(q.lid.pivot.quaternion); moved = true; }
  }
  if (moved) {
    poseBins(dv.view);
    for (const q of dv.bins) q.group.updateWorldMatrix(true, true);
  }
  const spill = d && !swept(game) ? d.spill : null, sn = spill ? spill.length : 0;
  if (sn !== dv.spillN) {
    dv.spillN = sn;
    const m = dv.spill, k = Math.min(sn, m.instanceMatrix.count);
    for (let i = 0; i < k; i++) {
      Q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, i * 2.3);
      S.set(L.spill[0] * (0.7 + 0.15 * (i % 3)), L.thick, L.spill[1] * (0.8 + 0.2 * (i % 2)));
      m.setMatrixAt(i, M.compose(V.set(spill[i].x, L.thick / 2, spill[i].z), Q, S));
    }
    m.count = k; m.visible = k > 0;
    m.instanceMatrix.needsUpdate = true;
    if (k) m.computeBoundingSphere();
  }
  const leaves = d ? d.leaves : null, ln = leaves ? leaves.length : 0, m = dv.leaves;
  const blown = game.gusts ? game.gusts.leaves : null;
  let gn = 0;
  for (let i = 0; blown && i < blown.length && gn + ln < m.instanceMatrix.count; i++) {
    const f = blown[i];
    if (!(f.s > 0)) continue;
    E.set(f.y > 0.02 ? 0.9 * Math.sin(f.spin * 1.3) : 0, f.spin, f.y > 0.02 ? 0.7 * Math.cos(f.spin) : 0);
    S.set(L.leaf[1] * f.s, 1, L.leaf[0] * f.s);
    m.setMatrixAt(ln + gn++, M.compose(V.set(f.x, 0.012 + f.y, f.z), Q.setFromEuler(E), S));
  }
  m.visible = ln + gn > 0;
  if (ln + gn) {
    const k = Math.min(ln, m.instanceMatrix.count);
    for (let i = 0; i < k; i++) {
      const f = leaves[i], ph = t * L.hop * f.k + i * 1.7;
      E.set(0.6 * Math.sin(ph), t * L.spin * f.k + i, 0.4 * Math.cos(ph * 0.7));
      S.set(L.leaf[1], 1, L.leaf[0]);
      m.setMatrixAt(i, M.compose(V.set(f.x, 0.01 + L.up * Math.abs(Math.sin(ph)), f.z), Q.setFromEuler(E), S));
    }
    m.count = k + gn;
    m.instanceMatrix.needsUpdate = true;
  }
  const items = game.asPeanut && game.asPeanut.chaos ? game.asPeanut.chaos.items : null, OD = !game.asPeanut ? game.ownerDay : null;
  if (OD && !dv.homes) dv.homes = [placeOf(game, 'shoeRack'), placeOf(game, 'shoeBench')];
  const gone = !!OD && (game.dog.holds === 'shoe' || OD.stash.items.includes('shoe'));
  for (const s of dv.shoes) {
    let on = false;
    if (OD) {
      const r = dv.homes[0], b = dv.homes[1];
      on = (Math.abs(b[0] - s.x) < 1e-6 && Math.abs(b[1] - s.z) < 1e-6) || (!gone && Math.abs(r[0] - s.x) < 1e-6 && Math.abs(r[1] - s.z) < 1e-6);
      s.fader.opacity = on ? 1 : 0;
      continue;
    }
    for (let i = 0; items && !on && i < items.length; i++) {
      const it = items[i];
      on = it.what === 'shoe' && it.state === 'home' && Math.abs(it.x - s.x) < 1e-6 && Math.abs(it.z - s.z) < 1e-6;
    }
    s.fader.opacity = on ? 1 : 0;
  }
}

function rolled(dv, game, i, p, dt) {
  const r = dv.roll[i], L = TUNE.hands.look, wheeled = binWhere(game, i) === 'wheeled';
  if (r.wheeled && !wheeled && Math.hypot(p.x - r.x, p.z - r.z) <= L.binTweenMax) { r.t = 0; r.fx = r.x; r.fz = r.z; r.fh = r.h; }
  if (wheeled) r.t = Infinity;
  r.wheeled = wheeled;
  if (r.t < L.binTween) {
    r.t += dt;
    const k = Math.min(1, r.t / L.binTween), e = k * k * (3 - 2 * k), dh = Math.atan2(Math.sin(p.heading - r.fh), Math.cos(p.heading - r.fh));
    p.x = r.fx + (p.x - r.fx) * e; p.z = r.fz + (p.z - r.fz) * e; p.heading = r.fh + dh * e;
  }
  r.x = p.x; r.z = p.z; r.h = p.heading;
  return p;
}
