import * as THREE from 'three';
import { TUNE } from '../tune.js?v=f075809';
import { Batch, box, blob, post } from './batch.js?v=f075809';
import { bikeGeometry } from './ownerc.js?v=f075809';
import { LOOKS as SURPRISE } from './surprises.js?v=f075809';
import { birdWalk } from '../birdwalk.js?v=f075809';
import { pramOf, bikeOf, hoseOf, bucketOf } from '../lifehour.js?v=f075809';
import { farHose } from '../farlife.js?v=f075809';

const PRAM = { body: '#2c3e5c', hood: '#22314a', tyre: '#1c1c1e', bar: '#c9cdd1' };
const SCOOT = { deck: '#2aa198', tyre: '#222222', stem: '#c9cdd1', bars: '#1c1c1e' };
const POSSUM = { coat: '#8b8680', belly: '#d9d2c4', dark: '#3a3633', eye: '#fff7c2', nose: '#e2a6a6' };
const DUCK = { body: '#8a6a4c', head: '#4e3a2a', wing: '#9c9184', bill: '#2a2420' };
const BIRD = { body: '#8a6f52', belly: '#d8c7a6', beak: '#3a3026' };
const DROPS = 10, ARC = 0.5, HAND = 0.95;
const BOB = { a: 0.02, hz: 2.2 };
const SCURRY = 3;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const WALK = { dx: 0, dz: 0, y: 0, a: 0, peck: 0 };

function pramGeometry() {
  const b = new Batch();
  b.add(box(-0.22, 0.3, -0.28, 0.22, 0.6, 0.3), PRAM.body);
  b.add(blob(0, 0.6, -0.12, 0.23, 0.22, 0.2, 1), PRAM.hood);
  b.add(post(-0.2, -0.42, 0.012, 0.3, 0.95), PRAM.bar).add(post(0.2, -0.42, 0.012, 0.3, 0.95), PRAM.bar);
  b.add(box(-0.22, 0.93, -0.45, 0.22, 0.97, -0.41), PRAM.bar);
  for (const [x, z] of [[-0.21, -0.22], [0.21, -0.22], [-0.21, 0.24], [0.21, 0.24]]) b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14).rotateZ(Math.PI / 2).translate(x, 0.11, z), PRAM.tyre);
  return b.geometry();
}
function scooterGeometry() {
  const b = new Batch();
  b.add(box(-0.07, 0.05, -0.28, 0.07, 0.08, 0.3), SCOOT.deck);
  for (const z of [-0.27, 0.3]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10).rotateZ(Math.PI / 2).translate(0, 0.05, z), SCOOT.tyre);
  b.add(post(0, 0.33, 0.015, 0.06, 0.84), SCOOT.stem);
  b.add(box(-0.2, 0.83, 0.31, 0.2, 0.86, 0.35), SCOOT.bars);
  return b.geometry().translate(0, 0, 0.12);
}
function possumGeometry() {
  const b = new Batch();
  b.add(blob(0, 0.13, 0, 0.1, 0.09, 0.17, 1), POSSUM.coat).add(blob(0, 0.1, 0.02, 0.07, 0.06, 0.12, 1), POSSUM.belly);
  b.add(blob(0, 0.2, 0.18, 0.065, 0.06, 0.07, 1), POSSUM.coat).add(blob(0, 0.19, 0.25, 0.025, 0.022, 0.03, 0), POSSUM.nose);
  for (const s of [-1, 1]) {
    b.add(blob(s * 0.05, 0.26, 0.16, 0.025, 0.035, 0.012, 0), POSSUM.coat);
    b.add(blob(s * 0.032, 0.215, 0.235, 0.016, 0.016, 0.012, 0), POSSUM.eye);
  }
  b.add(new THREE.CylinderGeometry(0.02, 0.035, 0.32, 6).rotateX(Math.PI / 2 - 0.5).translate(0, 0.08, -0.3), POSSUM.dark);
  return b.geometry();
}
function duckGeometry() {
  const b = new Batch();
  b.add(blob(0, 0.16, 0, 0.1, 0.09, 0.17, 1), DUCK.body).add(blob(0, 0.19, -0.02, 0.105, 0.05, 0.13, 1), DUCK.wing);
  b.add(post(0, 0.14, 0.03, 0.2, 0.3, 6), DUCK.head).add(blob(0, 0.33, 0.16, 0.05, 0.05, 0.06, 1), DUCK.head);
  b.add(box(-0.015, 0.31, 0.2, 0.015, 0.33, 0.25), DUCK.bill).add(box(-0.03, 0.17, -0.22, 0.03, 0.2, -0.15), DUCK.head);
  b.add(post(-0.035, 0, 0.008, 0, 0.09, 4), DUCK.bill).add(post(0.035, 0, 0.008, 0, 0.09, 4), DUCK.bill);
  return b.geometry();
}
function birdGeometry() {
  const b = new Batch();
  b.add(blob(0, 0.05, 0, 0.035, 0.035, 0.055, 1), BIRD.body).add(blob(0, 0.04, 0.01, 0.028, 0.025, 0.04, 0), BIRD.belly);
  b.add(blob(0, 0.095, 0.04, 0.026, 0.026, 0.026, 1), BIRD.body).add(box(-0.006, 0.09, 0.063, 0.006, 0.1, 0.08), BIRD.beak);
  b.add(box(-0.012, 0.04, -0.1, 0.012, 0.05, -0.04), BIRD.body);
  return b.geometry();
}

export function makeLife(group, game) {
  const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  const make = (geo, name) => {
    const m = new THREE.Mesh(geo, lam());
    m.name = name; m.visible = false; m.castShadow = false; m.receiveShadow = false;
    group.add(m);
    return m;
  };
  const inst = (geo, n, name, mat = lam()) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false;
    group.add(m);
    return m;
  };
  const T = TUNE.life;
  const dl = {
    pram: make(pramGeometry(), 'lifePram'), bike: make(bikeGeometry(), 'lifeBike'), bucket: null, possum: make(possumGeometry(), 'lifePossum'),
    lizard: make(SURPRISE.lizard(), 'lifeLizard'), birds: inst(birdGeometry(), T.birds.at.length, 'lifeBirds'),
    scooters: inst(scooterGeometry(), 2, 'lifeScooters'), ducks: inst(duckGeometry(), T.ducks.n, 'lifeDucks'),
    spray: inst(new THREE.SphereGeometry(0.035, 6, 4), DROPS, 'lifeSpray', new THREE.MeshLambertMaterial({ color: '#e4f4ff', emissive: '#6f8fa6', transparent: true, opacity: 0.85 })),
  };
  const bk = new Batch();
  bk.add(post(0, 0, 0.13, 0, 0.26, 12, 0.15), '#3d7fd0').add(blob(0, 0.27, 0, 0.13, 0.05, 0.13, 1), '#f4f6f8');
  dl.bucket = make(bk.geometry(), 'lifeBucket');
  dl.meshes = [dl.pram, dl.bike, dl.bucket, dl.possum, dl.lizard, dl.birds, dl.scooters, dl.ducks, dl.spray];
  dl.birdOn = false; dl.birdT = 0; dl.birdAway = 1;
  return dl;
}

const show = (m, on) => { if (m.visible !== on) m.visible = on; return on; };

export function syncLife(dl, game, t) {
  const L = game.life;
  if (!dl) return;
  if (!L) { for (const m of dl.meshes) show(m, false); return; }
  const T = TUNE.life;
  const pr = pramOf(game);
  if (show(dl.pram, !!pr)) { dl.pram.position.set(pr.x, 0, pr.z); dl.pram.rotation.y = pr.heading; }
  const r = bikeOf(game);
  if (show(dl.bike, !!r && game.cast.includes(r))) { dl.bike.position.set(r.x, 0, r.z); dl.bike.rotation.y = r.heading || 0; }
  let n = 0;
  for (const p of L.passes.scooters.on) {
    if (n >= 2 || !game.cast.includes(p)) continue;
    Q.setFromAxisAngle(UP, p.heading || 0);
    dl.scooters.setMatrixAt(n++, M.compose(V.set(p.x, 0, p.z), Q, S));
  }
  dl.scooters.count = n; dl.scooters.instanceMatrix.needsUpdate = true;
  show(dl.scooters, n > 0);
  const h = hoseOf(game) || farHose(game);
  if (show(dl.spray, !!h)) {
    for (let i = 0; i < DROPS; i++) {
      const k = ((i / DROPS) + t * 1.3) % 1, y = HAND * (1 - k) + ARC * 4 * k * (1 - k);
      Q.identity();
      dl.spray.setMatrixAt(i, M.compose(V.set(h.x + (h.tx - h.x) * (0.25 + 0.75 * k), y, h.z + (h.tz - h.z) * (0.25 + 0.75 * k)), Q, S));
    }
    dl.spray.count = DROPS; dl.spray.instanceMatrix.needsUpdate = true;
  }
  const bu = bucketOf(game);
  if (show(dl.bucket, !!bu)) dl.bucket.position.set(bu.x, 0, bu.z);
  const P = L.possum;
  if (show(dl.possum, P.state === 'on' || P.state === 'off')) {
    const k = P.state === 'off' ? Math.min(1, P.t / T.possum.off) : 0, d = game.dog;
    dl.possum.position.set(P.x, P.y, P.z + SCURRY * k);
    dl.possum.rotation.y = P.state === 'off' ? 0 : P.heard ? Math.atan2(d.x - P.x, d.z - P.z) : Math.PI;
  }
  const D = L.ducks;
  if (show(dl.ducks, D.on)) {
    const A = T.ducks;
    for (let i = 0; i < D.list.length; i++) {
      const q = D.list[i];
      let x = q.x, z = q.z, y = 0, a = 0;
      if (D.state === 'fly') {
        const k = Math.min(1, D.t / A.fly), [fx, fz] = A.at[D.from], [tx, tz] = A.at[D.at], ox = q.x - fx, oz = q.z - fz;
        x = fx + (tx - fx) * k + ox; z = fz + (tz - fz) * k + oz; y = A.up * Math.sin(Math.PI * k); a = Math.atan2(tx - fx, tz - fz);
      } else {
        birdWalk(t, i + 11, WALK);
        x += WALK.dx; z += WALK.dz; y = WALK.y; a = WALK.a;
      }
      Q.setFromAxisAngle(UP, a);
      dl.ducks.setMatrixAt(i, M.compose(V.set(x, y, z), Q, S));
    }
    dl.ducks.count = D.list.length; dl.ducks.instanceMatrix.needsUpdate = true;
  }
  const Z = L.lizard;
  if (show(dl.lizard, Z.state === 'on' || Z.state === 'dart')) {
    dl.lizard.position.set(Z.x, 0, Z.z);
    dl.lizard.scale.setScalar(TUNE.daily.surpriseLook.lizard);
    dl.lizard.rotation.y = Z.state === 'dart' ? Math.atan2(Z.bx - Z.ax, Z.bz - Z.az) : 0.6 + Math.sin(t * 0.3) * 0.2;
  }
  const B = L.birds, F = TUNE.nature.birds, d = game.dog;
  if (B.on !== dl.birdOn) {
    dl.birdOn = B.on; dl.birdT = t;
    if (!B.on) dl.birdAway = d && d.z > B.z ? -1 : 1;
  }
  const since = t - dl.birdT, flying = !B.on && B.backT > 0 && since < F.fly, landing = B.on && since < F.land;
  if (show(dl.birds, B.on || flying)) {
    for (let i = 0; i < T.birds.at.length; i++) {
      let x = T.birds.at[i], y = B.y, z = B.z, a = i % 2 ? 0.6 : -0.5;
      if (flying || landing) {
        const k = flying ? since / F.fly : 1 - since / F.land, e = k * k * (3 - 2 * k);
        y += F.up * e; z += dl.birdAway * F.away * e; x += 0.4 * e * (i - 1);
        a = dl.birdAway > 0 ? 0 : Math.PI;
        if (landing) a += Math.PI;
      } else {
        birdWalk(t, i + 21, WALK);
        x += WALK.dx * F.hop; y += WALK.y + BOB.a * Math.abs(Math.sin((t + i) * BOB.hz * Math.PI)); a = WALK.a;
      }
      Q.setFromAxisAngle(UP, a);
      dl.birds.setMatrixAt(i, M.compose(V.set(x, y, z), Q, S));
    }
    dl.birds.count = T.birds.at.length; dl.birds.instanceMatrix.needsUpdate = true;
  }
}
