import * as THREE from 'three';
import { PAL } from './palette.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';
import { fliesOf, flied, crowdPoo } from '../poo.js?v=f075809';
import { handAt } from './person.js?v=f075809';
import { smoothstep } from '../ease.js?v=f075809';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const C = new THREE.Color(), DAMP = new THREE.Color('#8f8a3e'), DRY = new THREE.Color('#b8b07a');
const BAGS = 3;
const POO = 1.3 * TUNE.poo.see.size;
const HAND_Y = 0.75;
const FLY = 0.035;
const B = new THREE.Vector3();
const CAM = new THREE.Vector3();
const SEE = TUNE.poo.see;
const lambert = (c, extra) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const std = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });

function pooShape() {
  const pts = [[0, 0], [0.07, 0.004], [0.08, 0.02], [0.072, 0.034], [0.06, 0.04], [0.064, 0.05], [0.05, 0.064], [0.04, 0.068],
    [0.043, 0.078], [0.03, 0.092], [0.016, 0.1], [0.012, 0.112], [0, 0.118]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 14);
}

export function makePoo(group, game, view) {
  const P = game.poo, root = new THREE.Group();
  root.name = 'poo';
  group.add(root);
  const inst = (geo, mat, n, shadow) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = shadow; root.add(m); return m; };
  const r = {
    root,
    poos: inst(pooShape(), new THREE.MeshStandardMaterial({ color: '#4a2c17', roughness: 0.45 }), P.poos.length, true),
    wees: inst(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), lambert('#ffffff', { transparent: true, opacity: 0.5, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2 }), P.wees.length, false),
    bins: [], wheelie: null, bag: null, swing: 0, was: { x: 0, z: 0 },
    torn: inst(new THREE.CircleGeometry(0.11, 9).rotateX(-Math.PI / 2), lambert('#3448b8', { polygonOffset: true, polygonOffsetFactor: -3 }),
      P.poos.length, false),
    flies: inst(new THREE.SphereGeometry(FLY, 5, 3), new THREE.MeshBasicMaterial({ color: '#141414' }),
      TUNE.poo.hand.fliesMost + TUNE.poo.most * TUNE.poo.lying.flies, false),
    rings: inst(new THREE.RingGeometry(SEE.ring[0], SEE.ring[1], 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: SEE.ringColour,
      transparent: true, opacity: SEE.ringOpacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), P.poos.length, false),
    mark: new THREE.Mesh(arrowShape(), new THREE.MeshBasicMaterial({ color: SEE.markColour })),
    view: view || null,
  };
  r.mark.name = 'pooMark'; r.mark.visible = false; r.mark.frustumCulled = false;
  root.add(r.mark);
  for (const b of P.bins) {
    if (b.kind === 'park') r.bins.push(parkBin(root, b));
    else r.bins.push(view && view.wheelie ? wheelieLid(view.wheelie) : null);
  }
  r.bag = bags();
  return r;
}

function arrowShape() {
  const [w, h] = SEE.markSize, shaft = w * 0.36, head = h * 0.5, s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(w / 2, head); s.lineTo(shaft / 2, head); s.lineTo(shaft / 2, h);
  s.lineTo(-shaft / 2, h); s.lineTo(-shaft / 2, head); s.lineTo(-w / 2, head); s.lineTo(0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015);
}

function parkBin(root, b) {
  const g = new THREE.Group(), s = TUNE.poo.binSize, H = TUNE.poo.binH, timber = std('#8a6440'), dark = std('#2b2f2c');
  g.position.set(b.x, 0, b.z);
  const base = new THREE.Mesh(new THREE.BoxGeometry(s, 0.08, s), dark);
  base.position.y = 0.04; g.add(base);
  const slats = 5;
  for (let side = 0; side < 4; side++) for (let i = 0; i < slats; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s / slats - 0.02, H - 0.14, 0.035), timber), a = side * Math.PI / 2;
    const u = -s / 2 + (i + 0.5) * s / slats;
    m.position.set(Math.cos(a) * u + Math.sin(a) * (s / 2 - 0.018), 0.08 + (H - 0.14) / 2, -Math.sin(a) * u + Math.cos(a) * (s / 2 - 0.018));
    m.rotation.y = a; m.castShadow = true; g.add(m);
  }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(s + 0.03, 0.05, s + 0.03), dark);
  rim.position.y = H - 0.08; g.add(rim);
  const hinge = new THREE.Group();
  hinge.position.set(-s / 2, H - 0.05, 0);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(s + 0.02, 0.05, s + 0.02), std('#2f5a3a'));
  lid.position.set(s / 2, 0.025, 0); lid.castShadow = true; hinge.add(lid);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), lambert('#f2efe6'));
  sign.position.set(s / 2 + 0.002, H * 0.6, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
  const dog = new THREE.Mesh(new THREE.CircleGeometry(0.06, 10), lambert('#2f5a3a'));
  dog.position.set(s / 2 + 0.004, H * 0.6, 0); dog.rotation.y = Math.PI / 2; g.add(dog);
  g.add(hinge);
  root.add(g);
  return { pivot: hinge, axis: new THREE.Vector3(0, 0, 1), sign: 1, group: g, id: b.id, over: false };
}

const AX = new THREE.Vector3(), FOOT = new THREE.Vector3();
function tipBin(r, b) {
  const g = r.group;
  if (!b || !b.tipped) {
    if (r.over) { r.over = false; g.quaternion.identity(); g.position.set(b ? b.x : g.position.x, 0, b ? b.z : g.position.z); }
    return;
  }
  r.over = true;
  const K = TUNE.asPeanut.uproar.wreck, F = K.tipFor, B = K.bounce, u = b.t - F;
  const k = Math.min(1, b.t / F), s = TUNE.poo.binSize / 2, sx = Math.sin(b.dir), sz = Math.cos(b.dir);
  const a = Math.PI / 2 * (1 - Math.pow(1 - k, 3)) - (u > 0 ? B[0] * Math.exp(-B[1] * u) * Math.abs(Math.sin(u * B[2])) : 0);
  g.quaternion.setFromAxisAngle(AX.set(sz, 0, -sx), a);
  FOOT.set(-sx * s, 0, -sz * s).applyQuaternion(g.quaternion);
  g.position.set(b.x + sx * s + FOOT.x, FOOT.y, b.z + sz * s + FOOT.z);
}

function wheelieLid(wb) {
  if (wb.pivot) return { pivot: wb.pivot, axis: wb.axis, sign: 1 };
  const lid = wb.lid;
  lid.geometry.computeBoundingBox();
  const box = lid.geometry.boundingBox, c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  if (box.isEmpty()) return null;
  let back = new THREE.Vector3(0, 0, -1), best = Infinity;
  for (const [hx, hz] of wb.handles || []) {
    const dx = hx - c.x, dz = hz - c.z, r = Math.hypot(dx, dz);
    if (r < best) { best = r; back = Math.abs(dx) > Math.abs(dz) ? new THREE.Vector3(Math.sign(dx), 0, 0) : new THREE.Vector3(0, 0, Math.sign(dz)); }
  }
  const hinge = new THREE.Vector3(c.x + back.x * size.x / 2, box.max.y, c.z + back.z * size.z / 2);
  const pivot = new THREE.Group();
  pivot.position.copy(hinge);
  lid.parent.add(pivot);
  lid.removeFromParent(); lid.position.sub(hinge); pivot.add(lid);
  return { pivot, axis: back.clone().negate().cross(UP).normalize(), sign: 1 };
}

function bags() {
  const g = new THREE.Group(), mat = std('#3448b8'), knot = std('#26368f');
  g.name = 'bags';
  for (let i = 0; i < BAGS; i++) {
    const one = new THREE.Group(), body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 7), mat), tie = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 4), knot);
    body.scale.set(1, 1.25, 0.9); body.position.y = -0.1; tie.position.y = -0.02;
    const ears = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 5), knot);
    ears.position.y = 0.01;
    one.add(body, tie, ears);
    one.position.x = (i - (BAGS - 1) / 2) * 0.06; one.rotation.z = (i - 1) * 0.15; one.scale.setScalar(1.5);
    one.visible = false;
    g.add(one);
  }
  g.visible = false;
  return g;
}

export function syncPoo(r, game, you, t, dt) {
  const P = game.poo, T = TUNE.poo;
  let n = 0, torn = 0, rings = 0;
  const H = T.hand;
  for (const q of P.poos) {
    if (!q.on) continue;
    const shrink = q.bagging && P.bagOf === q ? Math.max(0, P.bagT / T.bagFor) : 1;
    if (q.fly > 0) {
      const u = 1 - q.fly / H.flyFor;
      V.set(q.x0 + (q.x - q.x0) * u, HAND_Y * (1 - u) + 4 * H.flyHigh * u * (1 - u), q.z0 + (q.z - q.z0) * u);
      Q.setFromAxisAngle(UP, q.k * 2.1 + u * 9); S.setScalar(POO);
    } else {
      const k = q.burst ? Math.min(1, q.t / 0.2) : Math.min(1, q.t / 0.25);
      const pop = q.burst ? 1 : k < 1 ? 1 - Math.pow(1 - k, 3) + 0.25 * Math.sin(k * Math.PI) : 1;
      Q.setFromAxisAngle(UP, q.k * 2.1);
      if (q.burst) {
        const ts = Math.max(0.05, shrink);
        r.torn.setMatrixAt(torn++, M.compose(V.set(q.x + 0.03, 0.006, q.z - 0.02), Q, S.set(ts, 1, ts)));
      }
      V.set(q.x, 0.008, q.z); S.setScalar(Math.max(0.05, shrink) * (q.burst ? 1 : pop));
      r.rings.setMatrixAt(rings++, M.compose(V, Q, S));
      V.set(q.x, 0, q.z);
      if (q.burst && k < 1) S.set(1 + 0.5 * (1 - k), 1 - 0.55 * (1 - k), 1 + 0.5 * (1 - k)).multiplyScalar(POO);
      else S.setScalar(POO * pop * Math.max(0.05, shrink));
    }
    r.poos.setMatrixAt(n++, M.compose(V, Q, S));
  }
  done(r.poos, n);
  done(r.torn, torn);
  done(r.rings, rings);
  const told = crowdPoo(game);
  r.mark.visible = !!told;
  if (told) {
    r.mark.position.set(told.x, SEE.markUp + SEE.markBob * (0.5 + 0.5 * Math.sin(t * SEE.markHz * 2 * Math.PI)), told.z);
    const cam = r.view && r.view.camera;
    if (cam) { r.root.worldToLocal(cam.getWorldPosition(CAM)); r.mark.rotation.y = Math.atan2(CAM.x - told.x, CAM.z - told.z); }
  }
  n = 0;
  Q.identity();
  for (const q of P.wees) {
    if (!q.on) continue;
    const k = q.acc ? 0 : q.t / T.weeDry, grow = q.acc ? 1 : Math.min(1, q.t / 0.6), rad = (0.12 + 0.13 * grow) * (k > 0.6 ? 1 - (k - 0.6) / 0.4 * 0.7 : 1);
    S.set(rad, 1, rad * 0.8); V.set(q.x, 0.012, q.z);
    r.wees.setColorAt(n, C.copy(DAMP).lerp(DRY, Math.min(1, k)));
    r.wees.setMatrixAt(n++, M.compose(V, Q.setFromAxisAngle(UP, q.a), S));
  }
  done(r.wees, n, true);
  const PB = game.parkBins;
  for (let i = 0; i < P.bins.length; i++) {
    const lid = r.bins[i], b = P.bins[i];
    if (!lid) continue;
    if (PB && lid.group) tipBin(lid, PB[lid.id]);
    const k = b.lid >= 0 ? b.lid / T.lidFor : 1;
    const a = k < 0.35 ? 1.9 * Math.sin(Math.PI / 2 * k / 0.35) : k < 0.8 ? 1.9 * (1 - (k - 0.35) / 0.45) ** 2 : 0.18 * Math.sin((k - 0.8) / 0.2 * Math.PI) * (1 - k) * 5;
    lid.pivot.quaternion.setFromAxisAngle(lid.axis, lid.sign * Math.max(0, a));
  }
  const bag = r.bag;
  if (!r.bagK) r.bagK = bag.children.map((c, i) => (i < P.bags ? 1 : 0));
  let growing = false;
  for (let i = 0; i < BAGS; i++) {
    const to = i < P.bags ? 1 : 0;
    r.bagK[i] = dt > 0 ? (to > r.bagK[i] ? Math.min(to, r.bagK[i] + dt / TUNE.between.bag) : Math.max(to, r.bagK[i] - dt / TUNE.between.bag)) : to;
    if (r.bagK[i] > 0) growing = true;
  }
  const shown = growing && !!you;
  if (shown && bag.parent !== you.fores[0]) { bag.removeFromParent(); you.fores[0].add(bag); bag.position.set(0, -0.38, 0.03); r.was.x = game.owner.x; r.was.z = game.owner.z; }
  bag.visible = shown;
  let nf = 0;
  Q.identity(); S.setScalar(1);
  for (const q of P.poos) {
    if (!flied(game, q)) continue;
    for (let i = 0; i < T.lying.flies; i++) {
      const a = t * (3.2 + (i % 3) * 0.9) * (i % 2 ? 1 : -1) + i * 2.4 + q.k, rad = 0.12 + 0.05 * ((i * 7) % 3);
      V.set(q.x + Math.cos(a) * rad, 0.16 + 0.09 * Math.sin(t * 5 + i * 1.7), q.z + Math.sin(a) * rad);
      r.flies.setMatrixAt(nf++, M.compose(V, Q, S));
    }
  }
  if (!shown) { done(r.flies, nf); return; }
  for (let i = 0; i < BAGS; i++) { const c = bag.children[i]; c.visible = r.bagK[i] > 0; c.scale.setScalar(1.5 * smoothstep(r.bagK[i])); }
  const o = game.owner, sp = dt > 0 ? Math.min(3, Math.hypot(o.x - r.was.x, o.z - r.was.z) / dt) : 0;
  r.was.x = o.x; r.was.z = o.z;
  const want = 0.35 * Math.min(1, sp / TUNE.walk) * Math.sin(t * 7.5);
  r.swing += (want - r.swing) * Math.min(1, dt * 8);
  bag.rotation.x = r.swing + 0.25 * Math.max(0, Math.sin(t * 3)) * (sp < 0.2 ? 0.2 : 0);
  const f = fliesOf(game);
  if (f > 0) {
    r.root.worldToLocal(bag.getWorldPosition(B));
    Q.identity(); S.setScalar(1);
    for (let i = 0; i < f; i++) {
      const a = t * (3.2 + (i % 3) * 0.9) * (i % 2 ? 1 : -1) + i * 2.4, rad = 0.12 + 0.05 * ((i * 7) % 3);
      V.set(B.x + Math.cos(a) * rad, B.y - 0.05 + 0.09 * Math.sin(t * 5 + i * 1.7), B.z + Math.sin(a) * rad);
      r.flies.setMatrixAt(nf + i, M.compose(V, Q, S));
    }
  }
  done(r.flies, nf + f);
}
const WIPE_SEE = TUNE.poo.wipe, BOTTLE = WIPE_SEE.bottle.map(v => v * WIPE_SEE.big);
const TOWEL = [WIPE_SEE.towel[0] * WIPE_SEE.big, WIPE_SEE.towel[1], WIPE_SEE.towel[2] * WIPE_SEE.big];
const BOTTLE_COLOUR = '#a9d6ef', TOWEL_COLOUR = '#b8d0e8';
const TOWEL_Y = 0.006;
const H1 = new THREE.Vector3(), H2 = new THREE.Vector3();
export function makeWipe(group) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 2);
  mesh.name = 'wipe'; mesh.frustumCulled = false; mesh.visible = false; mesh.count = 0;
  mesh.setColorAt(0, C.set(BOTTLE_COLOUR)); mesh.setColorAt(1, C.set(TOWEL_COLOUR));
  group.add(mesh);
  return { mesh };
}
export function syncWipe(w, game, you) {
  const c = game.owner.cue, m = w.mesh, on = !!(c && c.kind === 'wipe' && you && you.wipe);
  m.visible = on; m.count = on ? 2 : 0;
  if (!on) return;
  handAt(you, you.wipe.far, H1); H2.set(you.wipe.tx, TOWEL_Y, you.wipe.tz);
  m.parent.updateWorldMatrix(true, false);
  const g = you.root.parent;
  if (g && g !== m.parent) { m.parent.worldToLocal(g.localToWorld(H1)); m.parent.worldToLocal(g.localToWorld(H2)); }
  Q.setFromAxisAngle(UP, you.root.rotation.y);
  m.setMatrixAt(0, M.compose(H1, Q, S.set(BOTTLE[0], BOTTLE[1], BOTTLE[2])));
  m.setMatrixAt(1, M.compose(H2, Q, S.set(TOWEL[0], TOWEL[1], TOWEL[2])));
  m.instanceMatrix.needsUpdate = true;
}

function done(m, n, colours = false) {
  m.count = n;
  if (n) { m.instanceMatrix.needsUpdate = true; if (colours && m.instanceColor) m.instanceColor.needsUpdate = true; }
}
