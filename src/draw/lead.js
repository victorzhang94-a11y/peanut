import * as THREE from 'three';
import { ease, smoothstep } from '../ease.js?v=dc17f8a';
import { drawnBy } from './parts.js?v=dc17f8a';
import { aiSide } from '../tugmatch.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const SEG = 20, RAD = 6, R = 0.02;
const SAG = 8, TINT = 10;
const SWING = 0.6;
const FLOOR = 0.04;
const SLACK = new THREE.Color('#f5a524'), TIGHT = new THREE.Color('#ff6a00'), DRAGGED = new THREE.Color('#ff3b30');

export function ropeWobble(m) {
  const W = TUNE.tug.wobble, s = aiSide(m);
  return W[0] + W[1] * s.warn + (s.surge.yank > 0 ? W[2] : 0);
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), C = new THREE.Vector3(),
  P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

function makeLead(view) {
  const n = (SEG + 1) * RAD, geo = new THREE.BufferGeometry(), index = [];
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j, b = i * RAD + (j + 1) % RAD;
      index.push(a, b, a + RAD, b, b + RAD, a + RAD);
    }
  }
  geo.setIndex(index);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: SLACK, side: THREE.DoubleSide }));
  mesh.name = 'lead';
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.ring = RAD;
  mesh.userData.middle = SEG / 2;
  view.group.add(mesh);
  return (view.lead = { mesh, off: new THREE.Vector3(), mid: new THREE.Vector3(), attach: 0, clip: 0, fresh: true, ph: 0,
    onA: null, onB: null, offA: new THREE.Vector3(), offB: new THREE.Vector3(), lastA: new THREE.Vector3(), lastB: new THREE.Vector3() });
}

function anchor(view, obj, out) {
  return view.group.worldToLocal(obj.getWorldPosition(out));
}

export function drawLead(view, owner, dog, length, taut, dragged, dt, colour = null, on = dog.onLead, wobble = null, via = null) {
  const L = view.lead || makeLead(view), me = drawnBy.get(owner), her = drawnBy.get(dog), tug = wobble !== null;
  if (tug) taut = true;
  if (me) anchor(view, me.hand, A); else A.set(owner.x, owner.y ?? 0.8, owner.z);
  if (her) anchor(view, tug ? her.mouth : her.collar, B);
  else B.set(dog.x + Math.sin(dog.heading || 0) * 0.3, 0.6, dog.z + Math.cos(dog.heading || 0) * 0.3);
  L.clip = L.fresh ? (on ? 1 : 0) : on ? Math.min(1, L.clip + dt / TUNE.between.clip) : Math.max(0, L.clip - dt / TUNE.between.clip);
  L.attach = smoothstep(L.clip);
  const onA = me ? me.hand : owner, onB = her ? (tug ? her.mouth : her.collar) : dog, rate = TUNE.leadFeel.endEase;
  if (!L.fresh && L.attach > 0.002 && L.onA && L.onA !== onA) L.offA.subVectors(L.lastA, A);
  if (!L.fresh && L.attach > 0.002 && L.onB && L.onB !== onB) L.offB.subVectors(L.lastB, B);
  L.onA = onA; L.onB = onB;
  L.offA.set(ease(L.offA.x, 0, rate, dt), ease(L.offA.y, 0, rate, dt), ease(L.offA.z, 0, rate, dt));
  L.offB.set(ease(L.offB.x, 0, rate, dt), ease(L.offB.y, 0, rate, dt), ease(L.offB.z, 0, rate, dt));
  A.add(L.offA); B.add(L.offB);
  L.lastA.copy(A); L.lastB.copy(B);
  B.sub(A).multiplyScalar(L.attach).add(A);
  const show = L.attach > 0.002;
  L.mesh.visible = show;
  if (!show) { L.fresh = false; L.onA = L.onB = null; L.offA.set(0, 0, 0); L.offB.set(0, 0, 0); return; }

  const chord = A.distanceTo(B), slack = taut ? 0 : Math.max(0, length - Math.hypot(dog.x - owner.x, dog.z - owner.z));
  M.addVectors(A, B).multiplyScalar(0.5);
  const hang = Math.min(Math.sqrt(3 * Math.max(chord, 0.05) * slack * L.attach / 8), Math.max(0, M.y - FLOOR));
  const was = L.off.length();
  if (!L.fresh) L.off.addScaledVector(Q.subVectors(M, L.mid), -SWING * Math.min(1, hang / 0.3));
  L.mid.copy(M);
  const len = L.off.length(), cap = Math.max(hang, was);
  if (len > cap) L.off.multiplyScalar(cap / len);
  const k = L.fresh ? Infinity : dt;
  L.off.set(ease(L.off.x, 0, SAG, k), ease(L.off.y, -hang, SAG, k), ease(L.off.z, 0, SAG, k));
  C.copy(L.off).multiplyScalar(2).add(M);
  if (via && !tug) C.set(2 * via.x, 2 * via.y, 2 * via.z).sub(M);
  if (tug) {
    L.ph = (L.ph + 2 * Math.PI * TUNE.tug.wobbleHz * dt) % (2 * Math.PI);
    T.subVectors(B, A).cross(UP);
    if (T.lengthSq() > 1e-8) C.addScaledVector(T.normalize(), 2 * wobble * Math.sin(L.ph));
  }

  const pos = L.mesh.geometry.attributes.position, nrm = L.mesh.geometry.attributes.normal;
  for (let i = 0; i <= SEG; i++) {
    const s = i / SEG, u = 1 - s;
    P.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(C, 2 * u * s).addScaledVector(B, s * s);
    T.subVectors(C, A).multiplyScalar(2 * u).addScaledVector(Q.subVectors(B, C), 2 * s);
    if (T.lengthSq() < 1e-12) T.set(0, 0, 1);
    T.normalize();
    N.crossVectors(T, UP);
    if (N.lengthSq() < 1e-8) N.set(1, 0, 0);
    N.normalize();
    Q.crossVectors(N, T);
    for (let j = 0; j < RAD; j++) {
      const a = j / RAD * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a), v = i * RAD + j;
      const nx = N.x * cx + Q.x * cy, ny = N.y * cx + Q.y * cy, nz = N.z * cx + Q.z * cy;
      pos.setXYZ(v, P.x + nx * R, P.y + ny * R, P.z + nz * R);
      nrm.setXYZ(v, nx, ny, nz);
    }
  }
  pos.needsUpdate = nrm.needsUpdate = true;

  const col = L.mesh.material.color, to = colour || (dragged ? DRAGGED : taut ? TIGHT : SLACK);
  col.setRGB(ease(col.r, to.r, TINT, k), ease(col.g, to.g, TINT, k), ease(col.b, to.b, TINT, k));
  L.fresh = false;
}

export function drawGameLead(view, game, trail, dt, asPeanut, via = null) {
  const o = game.owner, d = game.dog, L = game.lead;
  if ((asPeanut && game.asPeanut.trailing) || (!asPeanut && game.trailing)) {
    const tx = trail.x - d.x, tz = trail.z - d.z, r = Math.hypot(tx, tz), far = TUNE.leadLength * 0.85;
    if (r > far) { trail.x = d.x + tx / r * far; trail.z = d.z + tz / r * far; }
    trail.y = ease(trail.y, 0.02, 6, dt);
    const w = game.fx.whip.t;
    if (w >= 0) {
      const k = w / TUNE.react.whip, s = Math.sin(k * Math.PI * 3) * (1 - k) * 0.7, ux = tx / (r || 1), uz = tz / (r || 1);
      trail.x += -uz * s * dt * 12; trail.z += ux * s * dt * 12; trail.y = Math.max(trail.y, 0.9 * (1 - k) + 0.15 * Math.abs(s));
    }
    drawLead(view, trail, d, TUNE.leadLength, false, false, dt, null, true);
  } else {
    trail.x = o.x; trail.z = o.z; trail.y = 0.8;
    const lm = game.match && game.match.kind === 'lead' ? game.match : null;
    drawLead(view, o, d, TUNE.leadLength, L.taut, L.dragged, dt, null, d.onLead, lm ? ropeWobble(lm) : null, via);
  }
}
