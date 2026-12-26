import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';
import { stashAt } from '../peanutschemes.js?v=0da81a3';
import { ITEMS, potUp, potPlace } from '../ownerday.js?v=0da81a3';
import { makeLook, MOUTH } from './chaos.js?v=0da81a3';
import { potGeometry } from './nextdoor.js?v=0da81a3';
import { potTable } from '../worlddata.js?v=0da81a3';

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);
const POT_MID = 0.2, TIP_MID = 0.24;
const SOIL_ANGLE = 2.399963;
const C = new THREE.Color(), PATCH = new THREE.CylinderGeometry(0.5, 0.5, 1, 14);

class Bld {
  constructor() { this.pos = []; this.nrm = []; this.col = []; this.n = 0; }
  add(geo, m, colour) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, nr = g.attributes.normal, cl = colour ? C.set(colour) : null, own = g.attributes.color;
    N.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(V.x, V.y, V.z);
      V.fromBufferAttribute(nr, i).applyMatrix3(N).normalize(); this.nrm.push(V.x, V.y, V.z);
      if (cl) this.col.push(cl.r, cl.g, cl.b); else this.col.push(own.getX(i), own.getY(i), own.getZ(i));
    }
    this.n += p.count;
  }
  addLook(what, m) {
    const g = makeLook(what);
    g.updateMatrixWorld(true);
    g.traverse(o => { if (o.isMesh) this.add(o.geometry, M0.multiplyMatrices(m, o.matrixWorld), o.material.color.getHex()); });
  }
}
const M0 = new THREE.Matrix4();

function floorOf(what) {
  const g = makeLook(what);
  let lo = Infinity;
  g.updateMatrixWorld(true);
  g.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    lo = Math.min(lo, b.min.y);
  });
  return -lo;
}

export function makeOwnerDay(group, view, game) {
  if (!game.ownerDay) return null;
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'ownerDay'; mesh.visible = false; mesh.castShadow = true; mesh.receiveShadow = true;
  group.add(mesh);
  const up = {};
  for (const k of ITEMS) up[k] = floorOf(k);
  return { group, mesh, up, at: stashAt(game.world), kHeld: -1, kStash: -1, kSock: NaN, kPot: -1, kSoil: -1, held: '', start: 0, base: null, nbase: null, count: 0, n: 0, shows: false, tailN: 0 };
}

const heldOf = d => (d.holds ? ITEMS.indexOf(d.holds) + 1 : 0);

export function syncOwnerDay(ov, game, pea) {
  if (!ov) return;
  const OD = game.ownerDay, d = game.dog, show = !game.asPeanut && !!OD;
  if (!show) {
    ov.shows = false; ov.kHeld = -1;
    if (ov.n) drop(ov);
    if (ov.mesh.visible && !ov.tailN) ov.mesh.visible = false;
    return;
  }
  const held = heldOf(d), items = OD.stash.items, sock = OD.sock, pot = OD.pot, tipped = !potUp(game), moved = pot.state === 'moved';
  const kPot = tipped ? 1 : moved ? 2 : 0;
  let stash = 0;
  for (let i = 0; i < items.length; i++) stash = stash * 4 + 1 + ITEMS.indexOf(items[i]);
  const lying = sock.state === 'lying' ? 1 : 0, sockAt = lying ? sock.x + sock.z * 1000 : 0, soil = tipped ? pot.soil.length : 0;
  let rebuilt = false;
  if (held !== ov.kHeld || stash !== ov.kStash || sockAt !== ov.kSock || kPot !== ov.kPot || soil !== ov.kSoil) {
    ov.kHeld = held; ov.kStash = stash; ov.kSock = sockAt; ov.kPot = kPot; ov.kSoil = soil;
    rebuild(ov, game, held, lying, tipped, moved);
    rebuilt = true;
  }
  if (ov.held) toMouth(ov, pea, !rebuilt);
}

function rebuild(ov, game, held, lying, tipped, moved) {
  const L = TUNE.ownerDay.look, OD = game.ownerDay, b = new Bld(), T = potPlace(game), big = L.big;
  const place = (what, x, z, a, k) => {
    M.compose(V.set(x, L.patch / 2, z), Q.identity(), S.set(L.shade[0] * k, L.patch, L.shade[1] * k));
    b.add(PATCH, M, L.shadeCol);
    M.compose(V.set(x, ov.up[what] * k + L.patch, z), Q.setFromAxisAngle(UP, a), S.setScalar(k));
    b.addLook(what, M);
  };
  const items = OD.stash.items, apart = TUNE.asPeanut.stash.apart * L.stash;
  for (let i = 0; i < items.length; i++) place(items[i], ov.at[0] - i * apart, ov.at[1], i * L.turn, L.stash);
  if (lying) place('sock', OD.sock.x, OD.sock.z, 0.9, big);
  const sc = L.pot;
  if (moved) M.compose(V.set(potTable.x, potTable.h, potTable.z), Q.identity(), S.setScalar(sc));
  else if (tipped) {
    Q.setFromAxisAngle(RIGHT, L.tip);
    V.set(0, POT_MID * sc, 0).applyQuaternion(Q);
    M.compose(V.set(T.at[0] - V.x, TIP_MID * sc - V.y, T.at[1] - V.z), Q, S.setScalar(sc));
  } else M.compose(V.set(T.at[0], 0, T.at[1]), Q.identity(), S.setScalar(sc));
  b.add(potGeometry(), M);
  if (tipped) {
    const cols = TUNE.daily.yardLook.soilCols, bit = new THREE.BoxGeometry(1, 1, 1), soil = OD.pot.soil;
    for (let i = 0; i < soil.length; i++) {
      Q.setFromAxisAngle(UP, i * SOIL_ANGLE);
      M.compose(V.set(soil[i].x, L.thick / 2, soil[i].z), Q, S.set(L.soil[0] * big * (0.8 + 0.15 * (i % 3)), L.thick, L.soil[1] * big * (0.85 + 0.2 * (i % 2))));
      b.add(bit, M, cols[i % cols.length]);
    }
  }
  const nStatic = b.n;
  ov.held = held ? ITEMS[held - 1] : '';
  if (ov.held) { M.makeScale(MOUTH[ov.held] * L.mouth, MOUTH[ov.held] * L.mouth, MOUTH[ov.held] * L.mouth); b.addLook(ov.held, M); }
  commit(ov, b, nStatic);
}

function drop(ov) {
  ov.held = '';
  commit(ov, new Bld(), 0);
}

function commit(ov, b, nStatic) {
  const old = ov.mesh.geometry.attributes, tail = ov.tailN > 0 && old.position ? ov.tailN : 0, own = ov.n;
  const join = (ours, name) => { const a = new Float32Array(ours.length + tail * 3); a.set(ours); if (tail) a.set(old[name].array.subarray(own * 3, (own + tail) * 3), ours.length); return a; };
  const g = new THREE.BufferGeometry(), pos = join(b.pos, 'position'), nrm = join(b.nrm, 'normal');
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(join(b.col, 'color'), 3));
  ov.mesh.geometry.dispose();
  ov.mesh.geometry = g;
  ov.n = b.n; ov.tailN = tail;
  ov.start = nStatic; ov.count = b.n - nStatic;
  ov.base = ov.held ? pos.slice(nStatic * 3, b.n * 3) : null; ov.nbase = ov.held ? nrm.slice(nStatic * 3, b.n * 3) : null;
  ov.mesh.frustumCulled = !ov.held && !tail;
  if (!ov.held && !tail) g.computeBoundingSphere();
  ov.shows = b.n > 0;
  ov.mesh.visible = b.n > 0 || tail > 0;
  g.attributes.position.clearUpdateRanges(); g.attributes.normal.clearUpdateRanges();
}

function toMouth(ov, pea, ranged) {
  const mouth = pea.mouth, g = ov.mesh.geometry;
  ov.group.updateWorldMatrix(true, false);
  mouth.updateWorldMatrix(true, false);
  M.copy(ov.group.matrixWorld).invert().multiply(mouth.matrixWorld);
  N.getNormalMatrix(M);
  const pos = g.attributes.position, nrm = g.attributes.normal, bp = ov.base, bn = ov.nbase;
  for (let i = 0, n = ov.count; i < n; i++) {
    V.set(bp[i * 3], bp[i * 3 + 1], bp[i * 3 + 2]).applyMatrix4(M);
    pos.setXYZ(ov.start + i, V.x, V.y, V.z);
    V.set(bn[i * 3], bn[i * 3 + 1], bn[i * 3 + 2]).applyMatrix3(N).normalize();
    nrm.setXYZ(ov.start + i, V.x, V.y, V.z);
  }
  if (ranged) for (const a of [pos, nrm]) a.addUpdateRange(ov.start * 3, ov.count * 3);
  pos.needsUpdate = nrm.needsUpdate = true;
}
