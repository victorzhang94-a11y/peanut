import * as THREE from 'three';
import { TUNE } from '../tune.js?v=f075809';
import { Batch, box, blob } from './batch.js?v=f075809';
import { boxGeometry } from './bigday.js?v=f075809';
import { drawnBy } from './parts.js?v=f075809';
import { handAt, BIKE as AT } from './person.js?v=f075809';
import { riderOf, streetCat } from '../walkday.js?v=f075809';
import { lostAt } from '../lostthings.js?v=f075809';
import { powerOut } from '../powercut.js?v=f075809';
import { nextBox, parcelHeld } from '../nextparcel.js?v=f075809';

const BIKE = { frame: '#1f9e9a', tyre: '#1c1c1e', rim: '#b9bec4', saddle: '#18191b', bar: '#2b2d31' };
const CAT = { coat: '#d98a3a', dark: '#b8692a', white: '#f3eee4', eyes: '#b8d24a', nose: '#e59a9a' };
const KEYS = { ring: '#c7ccd1', key: '#d4ad45', key2: '#b9bec4' };
const KEYS_UP = { ring: '#ffffff', key: '#ffffff', key2: '#eef2f6', tag: '#e02f2f' };
const SHADES = { lens: '#1b1d22', frame: '#6b3f22' };
const PARCEL = { body: '#8a5a34', tape: '#3d8fe0', seam: '#5e3c20', inside: '#b0835a' };
const CONE = '#fff1c4';
const FLICK = 3.2, FLICK_A = 0.45;
const DROP = { back: 0.35, down: 1.1 };
const WOBBLE = { a: 0.06, hz: 9 };
const HOLD = 0.02;
const LYING = 0.15;

const M = new THREE.Matrix4(), V = new THREE.Vector3(), H0 = new THREE.Vector3(), H1 = new THREE.Vector3(), C = new THREE.Color();

function rod(a, b, r, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  return new THREE.CylinderGeometry(r, r, len, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    .translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
}

export function bikeGeometry() {
  const b = new Batch(), R = 0.33, rear = [0, R, -0.42], front = [0, R, 0.66], head = [0, 0.8, 0.58], seat = [0, 0.86, -0.04], bb = AT.bb;
  for (const w of [rear, front]) {
    b.add(new THREE.TorusGeometry(R - 0.02, 0.028, 6, 22).rotateY(Math.PI / 2).translate(...w), BIKE.tyre);
    b.add(new THREE.TorusGeometry(R - 0.06, 0.008, 4, 18).rotateY(Math.PI / 2).translate(...w), BIKE.rim);
    b.add(rod([-0.03, w[1], w[2]], [0.03, w[1], w[2]], 0.02), BIKE.rim);
  }
  b.add(rod(seat, head, 0.022), BIKE.frame).add(rod(head, bb, 0.024), BIKE.frame).add(rod(bb, seat, 0.022), BIKE.frame);
  for (const s of [1, -1]) {
    b.add(rod([s * 0.04, bb[1], bb[2]], [s * 0.05, rear[1], rear[2]], 0.014), BIKE.frame);
    b.add(rod([s * 0.03, seat[1] - 0.04, seat[2]], [s * 0.05, rear[1], rear[2]], 0.013), BIKE.frame);
    b.add(rod([s * 0.035, head[1] - 0.05, head[2]], [s * 0.05, front[1], front[2]], 0.015), BIKE.frame);
  }
  b.add(box(-0.065, AT.saddle - 0.035, -0.17, 0.065, AT.saddle, 0.07), BIKE.saddle);
  b.add(rod(seat, [0, AT.saddle - 0.03, -0.04], 0.015), BIKE.bar);
  const [bx, by, bz] = AT.bars;
  b.add(rod(head, [0, by, bz], 0.018), BIKE.bar).add(rod([-bx - 0.03, by, bz], [bx + 0.03, by, bz], 0.016), BIKE.bar);
  b.add(rod([-0.09, bb[1], bb[2]], [0.09, bb[1], bb[2]], 0.025), BIKE.bar);
  return b.geometry();
}

export function catGeometry() {
  const b = new Batch(), mid = TUNE.ownerDay.look.catSit;
  b.add(blob(0, mid, -0.02, 0.15, 0.24, 0.17), CAT.coat);
  for (const s of [1, -1]) {
    b.add(blob(s * 0.1, 0.12, -0.06, 0.09, 0.12, 0.15), CAT.coat);
    b.add(box(s * 0.065 - 0.03, 0, 0.06, s * 0.065 + 0.03, 0.3, 0.12), CAT.coat);
    b.add(blob(s * 0.065, 0.025, 0.12, 0.035, 0.025, 0.05), CAT.white);
    b.add(new THREE.ConeGeometry(0.045, 0.1, 4).rotateY(Math.PI / 4).translate(s * 0.075, 0.82, 0.07), CAT.coat);
    b.add(blob(s * 0.045, 0.71, 0.18, 0.022, 0.014, 0.01, 0), CAT.eyes);
  }
  b.add(blob(0, 0.42, 0.1, 0.1, 0.16, 0.08), CAT.white);
  b.add(blob(0, 0.68, 0.07, 0.13, 0.12, 0.12), CAT.coat);
  b.add(blob(0, 0.64, 0.17, 0.055, 0.04, 0.04), CAT.white);
  b.add(blob(0, 0.67, 0.205, 0.014, 0.011, 0.01, 0), CAT.nose);
  for (const y of [0.5, 0.58]) b.add(box(-0.12, y, -0.12, 0.12, y + 0.025, 0.06), CAT.dark);
  const tail = b.count;
  b.add(box(-0.025, 0.03, -0.48, 0.025, 0.08, -0.14), CAT.coat).add(box(-0.027, 0.028, -0.55, 0.027, 0.082, -0.47), CAT.dark);
  const g = b.geometry();
  g.userData.tail = { start: tail, count: b.count - tail, base: g.attributes.position.array.slice(tail * 3), pivot: [0, -0.14] };
  return g.translate(0, -mid, 0);
}

function lostGeometry(kind, up = false) {
  const b = new Batch(), L = TUNE.ownerDay.look, y = up ? 0.001 : L.patch, big = up ? L.bigUp[kind] : L.big;
  if (!up) b.add(new THREE.CylinderGeometry(0.5, 0.5, L.patch, 14).scale(L.shade[0] + LYING * 0.4, 1, L.shade[1] + LYING * 0.4).translate(0, L.patch / 2, 0), L.shadeCol);
  if (kind === 'sunglasses') {
    for (const s of [1, -1]) {
      b.add(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 14).scale(1.1, 1, 0.85).translate(s * 0.034, y + 0.006, 0), SHADES.lens);
      b.add(box(s * 0.062 - 0.002, y, -0.004, s * 0.062 + 0.002, y + 0.008, 0.11), SHADES.frame);
    }
    b.add(box(-0.064, y + 0.006, -0.026, 0.064, y + 0.012, -0.018), SHADES.frame);
    b.add(box(-0.01, y + 0.006, -0.02, 0.01, y + 0.012, -0.008), SHADES.frame);
  } else {
    const K = up ? KEYS_UP : KEYS;
    b.add(new THREE.TorusGeometry(0.022, 0.004, 5, 16).rotateX(Math.PI / 2).translate(0, y + 0.004, 0), K.ring);
    if (up) b.add(box(-0.017, y, -0.082, 0.017, y + 0.008, -0.022), K.tag);
    for (const [a, c] of [[0.5, K.key], [-0.7, K.key2]]) {
      const sx = Math.sin(a), sz = Math.cos(a), hx = sx * 0.04, hz = sz * 0.04;
      b.add(new THREE.CylinderGeometry(0.014, 0.014, 0.005, 10).translate(hx, y + 0.004, hz), c);
      b.add(box(-0.006, y + 0.001, 0, 0.006, y + 0.006, 0.055).rotateY(a).translate(sx * 0.052, 0, sz * 0.052), c);
    }
  }
  return b.geometry().scale(big, big, big);
}

function parcelGeometry() {
  const k = TUNE.ownerDay.look.box, [w, h, d] = TUNE.daily.bigLook.box, src = boxGeometry().scale(k, k, k);
  const swap = [[C.set('#b98d5a').toArray(), PARCEL.body], [C.set('#e3cb94').toArray(), PARCEL.tape], [C.set('#8f6a3d').toArray(), PARCEL.seam]];
  const col = src.attributes.color.array, n = src.attributes.color.itemSize;
  for (let i = 0; i < col.length; i += n) {
    for (const [from, to] of swap) if (Math.abs(col[i] - from[0]) + Math.abs(col[i + 1] - from[1]) + Math.abs(col[i + 2] - from[2]) < 1e-4) { C.set(to).toArray(col, i); break; }
  }
  const X = w * k / 2, Y = h * k, Z = d * k / 2, s = 0.06 * k, lo = Y * 0.55;
  const t = new Batch().add(box(-X, Y, -s, X, Y + 0.006, s), PARCEL.tape)
    .add(box(-X - 0.004, lo, -s, -X, Y, s), PARCEL.tape).add(box(X, lo, -s, X + 0.004, Y, s), PARCEL.tape)
    .add(box(-s, lo, -Z - 0.004, s, Y, -Z), PARCEL.tape).add(box(-s, lo, Z, s, Y, Z + 0.004), PARCEL.tape).geometry();
  return join(src, t);
}
function join(a, b) {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const A = a.attributes[name], B = b.attributes[name], arr = new Float32Array(A.array.length + B.array.length);
    arr.set(A.array); arr.set(B.array, A.array.length);
    g.setAttribute(name, new THREE.BufferAttribute(arr, A.itemSize));
  }
  return g;
}

function coneGeometry() {
  const P = TUNE.ownerDay.power.cone, ROWS = 10, ACROSS = 4, from = 0.3, w0 = 0.14, x0 = -0.12, pos = [], col = [], idx = [], c = new THREE.Color(CONE);
  for (let i = 0; i <= ROWS; i++) {
    const u = i / ROWS, z = from + (P.len - from) * u, w = w0 + (P.wide - w0) * u, x = x0 * (1 - u);
    const along = Math.min(1, u / 0.2) * (1 - Math.pow(u, 3)) * (1.15 - 0.4 * u);
    for (let j = -ACROSS; j <= ACROSS; j++) {
      const v = j / ACROSS;
      pos.push(x + v * w / 2, 0.03, z); col.push(c.r, c.g, c.b, Math.max(0, along * (1 - v * v)));
      if (i && j > -ACROSS) {
        const a = (i - 1) * (2 * ACROSS + 1) + (j + ACROSS), q = i * (2 * ACROSS + 1) + (j + ACROSS);
        idx.push(a - 1, q - 1, a, a, q - 1, q);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

const THIN = 0.008;
const STUBS = [0.5, 0.2, 0.35, 0.12];
function shredGeometry() {
  const S = TUNE.ownerDay.look.shred, k = TUNE.ownerDay.look.box, [bw, bh, bd] = TUNE.daily.bigLook.box, b = new Batch();
  const X = bw * k / 2, Z = bd * k / 2, t = 0.012, frac = v => v - Math.floor(v);
  b.add(box(-X, 0, -Z, X, t, Z), PARCEL.inside);
  b.add(box(-X, 0, -Z, -X + t, bh * k * STUBS[0], Z), PARCEL.body).add(box(X - t, 0, -Z, X, bh * k * STUBS[1], Z), PARCEL.body)
    .add(box(-X, 0, -Z, X, bh * k * STUBS[2], -Z + t), PARCEL.body).add(box(-X, 0, Z - t, X, bh * k * STUBS[3], Z), PARCEL.body);
  b.add(box(-X, bh * k * STUBS[0], -0.06 * k, -X + t + 0.003, bh * k * STUBS[0] + 0.004, 0.06 * k), PARCEL.tape);
  for (let i = 0; i < S.n; i++) {
    const a = i * 2.39996, r = S.spread[0] + (S.spread[1] - S.spread[0]) * Math.sqrt((i + 0.5) / S.n);
    const L = S.size[0] * (0.55 + 0.45 * frac(i * 0.618034)), W = S.size[1] * (0.55 + 0.45 * frac(i * 0.381966 + 0.3));
    const tilt = i % S.tilt === 1, y = 0.002 + (i % 3) * 0.003 + (tilt ? Math.sin(S.lean) * W / 2 : 0);
    const place = g => g.rotateX(tilt ? S.lean : 0).rotateY(i * 1.7).translate(Math.sin(a) * r, y, Math.cos(a) * r);
    b.add(place(box(-L / 2, 0, -W / 2, L / 2, THIN, W / 2)), i % 4 === 2 ? PARCEL.inside : PARCEL.body);
    if (i % S.tape === 0) b.add(place(box(-0.05 * k, THIN, -W / 2, 0.05 * k, THIN + 0.004, W / 2)), PARCEL.tape);
  }
  const g = b.geometry();
  g.userData.bits = S.n;
  return g;
}

export function makeOwnerC(group, game) {
  if (!game.ownerDay) return null;
  const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  const make = (geo, name, mat = lam()) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.visible = false; m.castShadow = false; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const cat = make(catGeometry(), 'ocCat');
  const tail = cat.geometry.userData.tail;
  cat.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const lostGeo = { keys: lostGeometry('keys'), sunglasses: lostGeometry('sunglasses') }, lostUp = { keys: lostGeometry('keys', true), sunglasses: lostGeometry('sunglasses', true) };
  const cone = make(coneGeometry(), 'ocCone', new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: TUNE.ownerDay.look.coneOpacity,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  cone.receiveShadow = false; cone.renderOrder = 2;
  const oc = { bike: make(bikeGeometry(), 'ocBike'), cat, lost: make(lostGeo.keys, 'ocLost'), box: make(parcelGeometry(), 'ocBox'), cone,
    shred: make(shredGeometry(), 'ocShred'), lostGeo, lostUp, tail, catOn: false, catOff: 0, catYaw: 0 };
  oc.meshes = [oc.bike, oc.cat, oc.lost, oc.box, oc.cone, oc.shred];
  return oc;
}

const show = (m, on) => { if (m.visible !== on) m.visible = on; return on; };

export function syncOwnerC(oc, game, dt, t) {
  if (!oc) return;
  const live = !game.asPeanut && !!game.ownerDay, o = game.owner, d = game.dog, L = TUNE.ownerDay.look;
  const r = live ? riderOf(game) : null;
  if (show(oc.bike, !!r && !!game.cast && game.cast.includes(r))) { oc.bike.position.set(r.x, 0, r.z); oc.bike.rotation.y = r.heading || 0; }
  const c = live ? streetCat(game) : null;
  if (show(oc.cat, !!c)) {
    if (!oc.catOn) { oc.catOn = true; oc.catOff = 0; oc.catYaw = Math.atan2(d.x - c.x, d.z - c.z); }
    else if (c.phase === 'sit') oc.catYaw = Math.atan2(d.x - c.x, d.z - c.z);
    const off = c.phase === 'off';
    oc.catOff = off ? oc.catOff + dt : 0;
    const k = off ? Math.min(1, oc.catOff / Math.max(1e-6, TUNE.ownerDay.street.cat.drop)) : 0, way = Math.sign(c.z - d.z) || 1;
    oc.cat.position.set(c.x, c.y + L.catSit - DROP.down * k * k, c.z + way * DROP.back * k);
    oc.cat.rotation.y = oc.catYaw;
    oc.cat.scale.set(1, off ? 1.3 : 1, off ? 0.85 : 1);
    flick(oc, off ? 0 : FLICK_A * Math.sin(t * FLICK));
  } else oc.catOn = false;
  const q = live ? lostAt(game) : null;
  if (show(oc.lost, !!q)) {
    const G = q.up > 0 ? oc.lostUp : oc.lostGeo, g = G[q.kind] || G.keys;
    if (oc.lost.geometry !== g) oc.lost.geometry = g;
    oc.lost.position.set(q.x, q.up, q.z); oc.lost.rotation.y = q.up > 0 ? 0.25 : 0.6;
  }
  const b = live ? nextBox(game) : null;
  if (show(oc.shred, !!b && b.state === 'shredded')) { oc.shred.position.set(b.x, 0, b.z); oc.shred.rotation.y = TUNE.daily.bigLook.turn; }
  if (show(oc.box, !!b && b.state !== 'shredded')) {
    const me = drawnBy.get(o), turn = TUNE.daily.bigLook.turn;
    oc.box.rotation.set(0, turn, 0);
    if (b.state === 'held' && me) {
      handAt(me, 0, H0); handAt(me, 1, H1);
      oc.box.position.set((H0.x + H1.x) / 2, (H0.y + H1.y) / 2 - TUNE.daily.bigLook.box[1] * L.box / 2 - HOLD, (H0.z + H1.z) / 2);
      oc.box.rotation.y = me.root.rotation.y;
    } else oc.box.position.set(b.x, b.y, b.z);
    if (b.state === 'nosed') oc.box.rotation.z = WOBBLE.a * Math.sin(t * WOBBLE.hz * 2 * Math.PI);
  }
  const you = drawnBy.get(o);
  if (show(oc.cone, live && torchOn(game) && (!you || !you.pose || (you.pose.torch || 0) > 0.5))) {
    const me = you, root = me && me.root;
    oc.cone.position.set(root ? root.position.x : o.x, 0, root ? root.position.z : o.z);
    oc.cone.rotation.y = root ? root.rotation.y : o.heading || 0;
  }
}

function flick(oc, a) {
  const T = oc.tail, pos = oc.cat.geometry.attributes.position, b = T.base, cs = Math.cos(a), sn = Math.sin(a), [px, pz] = T.pivot, mid = TUNE.ownerDay.look.catSit;
  for (let i = 0; i < T.count; i++) {
    const x = b[i * 3] - px, z = b[i * 3 + 2] - pz;
    pos.setXYZ(T.start + i, px + x * cs + z * sn, b[i * 3 + 1] - mid, pz - x * sn + z * cs);
  }
  pos.clearUpdateRanges(); pos.addUpdateRange(T.start * 3, T.count * 3);
  pos.needsUpdate = true;
}

export function torchOn(game) {
  return !game.asPeanut && !!game.ownerDay && !!game.indoors && powerOut(game);
}

export function ownerHands(game, model) {
  if (!model) return;
  model.torch = torchOn(game);
  model.box = !game.asPeanut && !!game.ownerDay && parcelHeld(game);
}
