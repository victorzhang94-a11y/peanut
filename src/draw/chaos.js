import * as THREE from 'three';
import { Batch } from './batch.js?v=49f6089';
import { potGeometry, toyGeometry } from './nextdoor.js?v=49f6089';
import { boxGeometry } from './bigday.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';
import { birdWalk, walkBlend } from '../birdwalk.js?v=49f6089';
import { PAL } from './palette.js?v=49f6089';
import { hangWashing } from './world.js?v=49f6089';
import { COURT } from '../peanutchaos.js?v=49f6089';
import { DODGY_LOOKS } from './dodgylooks.js?v=49f6089';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const SEAT = 0.5, TABLE = 0.56;
const mats = new Map();
const mat = (c, extra) => {
  const k = c + (extra ? JSON.stringify(extra) : '');
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, ...extra }));
  return mats.get(k);
};
const flatMat = c => mat(c, { transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
const box = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const ball = (r, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const disc = (r, c, x, z, sx = 1, sz = 1) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 10).rotateX(-Math.PI / 2), flatMat(c));
  m.position.set(x, 0.012, z); m.scale.set(sx, 1, sz); return m;
};

const COURT_BALL = [0.12, '#e07a2c'];
const nextdoorLook = (geo, drop) => {
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })), g = new THREE.Group();
  m.position.y = -drop; m.castShadow = true; g.add(m);
  return g;
};
const bigBoxLook = () => {
  const L = TUNE.daily.bigLook, m = new THREE.Mesh(boxGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true })), g = new THREE.Group();
  m.position.set(0, -L.mouthDrop - L.box[1] / 2, L.mouthFwd); m.castShadow = true; g.add(m);
  return g;
};
const NEXTDOOR = new Set(['potEast', 'potSmall', 'fenceToy', 'box']);

const LOOKS = {
  shoe: () => { const g = new THREE.Group(); g.add(box(0.27, 0.028, 0.085, '#f2f0ea', 0, -0.02), box(0.19, 0.06, 0.075, '#3f7fd6', 0.03, 0.02)); return g; },
  sock: () => { const g = new THREE.Group(); g.add(box(0.2, 0.03, 0.07, '#e85d75'), box(0.07, 0.03, 0.09, '#e85d75', 0.08, 0, 0.04)); return g; },
  cushion: () => { const g = new THREE.Group(); g.add(box(0.36, 0.11, 0.3, '#2f8f86')); return g; },
  remote: () => { const g = new THREE.Group(); g.add(box(0.18, 0.025, 0.05, '#1d1d1f'), box(0.03, 0.01, 0.03, '#e0453a', -0.05, 0.016)); return g; },
  ball: () => { const g = new THREE.Group(); g.add(ball(0.1, '#e8453c')); return g; },
  courtBall: () => { const g = new THREE.Group(); g.add(ball(...COURT_BALL)); return g; },
  parcel: () => { const g = new THREE.Group(); g.add(box(0.3, 0.2, 0.22, '#b98d5a')); return g; },
  box: bigBoxLook,
  tennis: () => { const g = new THREE.Group(); g.add(ball(0.05, '#d7e83a')); const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0505, 0.0035, 5, 14), mat('#f4f1e6')); seam.rotation.y = Math.PI / 2; g.add(seam); return g; },
  bone: () => {
    const g = new THREE.Group(), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), mat('#e6dcc2'));
    shaft.rotation.z = Math.PI / 2; shaft.castShadow = true; g.add(shaft);
    for (const x of [-0.1, 0.1]) for (const z of [-0.016, 0.016]) g.add(ball(0.03, '#e6dcc2', x, 0, z));
    return g;
  },
  glove: () => { const g = new THREE.Group(); g.add(box(0.1, 0.02, 0.11, '#d9772c', 0, 0, 0)); [-0.036, -0.012, 0.012, 0.036].forEach((x, i) => g.add(box(0.022, 0.018, 0.07 - (i === 0 || i === 3 ? 0.012 : 0), '#d9772c', x, 0, 0.085))); g.add(box(0.03, 0.018, 0.06, '#d9772c', 0.07, 0, 0.0)); g.add(box(0.1, 0.022, 0.03, '#6a6f73', 0, 0, -0.07)); return g; },
  oldball: () => { const g = new THREE.Group(); g.add(ball(0.05, '#9aa377')); g.add(ball(0.0505, '#7d8460', 0.012, 0.004, 0.01)); return g; },
  plant: () => nextdoorLook(potGeometry(), 0.2), squeaky: () => nextdoorLook(toyGeometry('squeaky'), 0.07),
  dogball: () => nextdoorLook(toyGeometry('dogball'), 0.065), ring: () => nextdoorLook(toyGeometry('ring'), 0.03),
  tp: () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 12), mat('#fbfbf7')); m.rotation.z = Math.PI / 2; m.castShadow = true; g.add(m); return g; },
  phone: () => { const g = new THREE.Group(); g.add(box(0.15, 0.012, 0.075, '#23262c'), box(0.13, 0.002, 0.06, '#5d8fd6', 0, 0.007)); return g; },
  coffee: () => {
    const g = new THREE.Group(), cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), mat('#f4f1ea')), lid = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 10), mat('#6b4a2e'));
    cup.rotation.z = Math.PI / 2; lid.rotation.z = Math.PI / 2; lid.position.x = 0.06; g.add(cup, lid); return g;
  },
  frisbee: () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), mat('#ff7f2a')); m.rotation.x = Math.PI / 2; g.add(m); return g; },
  icecream: () => {
    const g = new THREE.Group(), cone = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 10), mat('#d9a35b'));
    cone.rotation.z = Math.PI / 2; cone.position.x = -0.03; g.add(cone, ball(0.042, '#f3a6c0', 0.04)); return g;
  },
  ...Object.fromEntries(Object.entries(DODGY_LOOKS).map(([k, geo]) => [k, () => nextdoorLook(geo(), 0.04)])),
  food: () => {
    const g = new THREE.Group(), toast = flat(meal('toast', 0)), sandwich = flat(meal('sandwich', 0));
    g.add(toast, sandwich); g.userData.toast = toast; g.userData.sandwich = sandwich; return g;
  },
};
export const MOUTH = { shoe: 1, sock: 1, cushion: 0.75, remote: 1, ball: 0.9, courtBall: 0.75, parcel: 0.6, tp: 1, food: 1, plant: 0.5, squeaky: 1, dogball: 1, ring: 1, box: 1, tennis: 1, bone: 1, glove: 1, oldball: 1,
  phone: 1, coffee: 1, frisbee: 1, icecream: 1, mango: 1, oneShoe: 1, telly: 0.6, gnome: 0.7, fish: 0.7, part: 1, hat: 0.9, spanner: 1, snags: 1 };
export const makeLook = what => LOOKS[what]();
function flat(g) {
  if (g.children.length === 1 && !g.children[0].children.length) return g;
  const b = new Batch();
  g.updateMatrixWorld(true);
  g.traverse(m => { if (m.isMesh) b.add(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material.color); });
  const out = new THREE.Group();
  out.add(b.mesh());
  return out;
}
const PLATE_R = 0.11, PLATE_T = 0.012;
function meal(kind, y) {
  const g = new THREE.Group();
  if (kind === 'toast') {
    g.add(box(0.11, 0.014, 0.1, '#8a5a2b', 0, y + 0.007, 0), box(0.095, 0.016, 0.085, '#d9a55b', 0, y + 0.008, 0));
    return g;
  }
  g.add(box(0.12, 0.014, 0.1, '#e8cf9a', 0, y + 0.007, 0), box(0.125, 0.01, 0.105, '#6fae4a', 0, y + 0.019, 0),
    box(0.115, 0.008, 0.095, '#c9412f', 0, y + 0.028, 0), box(0.12, 0.014, 0.1, '#e8cf9a', 0, y + 0.039, 0));
  return g;
}
function plated(kind) {
  const b = new Batch();
  b.add(new THREE.CylinderGeometry(PLATE_R, PLATE_R * 0.85, PLATE_T, 18).translate(0, PLATE_T / 2, 0), '#f4f2ec');
  const plateN = b.count, g = meal(kind, PLATE_T);
  g.updateMatrixWorld(true);
  g.traverse(m => { if (m.isMesh) b.add(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material.color); });
  const m = b.mesh();
  m.receiveShadow = true; m.visible = false; m.userData.plateN = plateN;
  return m;
}
const HOME_Y = { cushion: SEAT + 0.06, remote: TABLE };
const LOW = { ball: 0.1, cushion: 0.06, parcel: 0.1, tennis: 0.05, oldball: 0.05 };
const TUCK = 0.5;

export function makeChaos(group, mouth, P) {
  const C = P.chaos;
  const root = new THREE.Group();
  root.name = 'chaos';
  group.add(root);
  const held = {};
  for (const k of Object.keys(LOOKS)) {
    const g = k === 'food' ? LOOKS.food() : flat(LOOKS[k]());
    g.scale.setScalar(MOUTH[k]); g.visible = false;
    mouth.add(g); held[k] = g;
  }
  const items = C.items.filter(it => LOOKS[it.what] && it.what !== 'food').map(it => {
    if (NEXTDOOR.has(it.id)) return { it, g: null, state: '' };
    const g = flat(LOOKS[it.what]()); g.visible = false; root.add(g); return { it, g, state: '' };
  });
  const plate = { toast: plated('toast'), sandwich: plated('sandwich'), lift: NaN, plateN: 0 };
  plate.plateN = plate.toast.userData.plateN;
  root.add(plate.toast, plate.sandwich);
  const mess = {};
  const bin = C.wrecks.find(w => w.id === 'bin'), bits = new THREE.Group();
  const BITS = [['#f4f1e6', 0.12, 0.09], ['#e7c94a', 0.14, 0.05], ['#9aa0a6', 0.07, 0.07], ['#7a5b3a', 0.1, 0.06], ['#f4f1e6', 0.09, 0.12], ['#c94b3a', 0.06, 0.06]];
  BITS.forEach(([c, w, d], i) => { const a = i * 1.1 + 2.2, r = 0.35 + 0.12 * (i % 3); bits.add(box(w, 0.03, d, c, bin.x - 0.5 + Math.cos(a) * r * 0.6, 0.015, bin.z + Math.sin(a) * r)); });
  bits.add(box(0.36, 0.02, 0.3, '#2b2b2b', bin.x - 0.55, 0.01, bin.z + 0.05));
  mess.bin = bits;
  const airer = C.wrecks.find(w => w.id === 'airer'), wash = new THREE.Group();
  [[PAL.washWhite, 0.42, 0.3, -0.55, 0, 0.3], [PAL.washBlue, 0.38, 0.27, -0.02, -0.16, -0.25], [PAL.washYellow, 0.36, 0.26, 0.42, -0.04, 0.5]]
    .forEach(([c, w, d, dx, dz, a], i) => {
      const m = box(w, 0.02, d, c, airer.x + dx, 0.012 + i * 0.004, airer.z - 0.75 + dz);
      m.rotation.y = a; wash.add(m);
    });
  mess.airer = wash;
  for (const w of C.wrecks) {
    if (w.what !== 'pot') continue;
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; g.add(disc(0.16 + 0.04 * (i % 2), '#5a3e28', w.x + Math.cos(a) * 0.45, w.z + Math.sin(a) * 0.45, 1.3, 0.9)); }
    g.add(ball(0.12, '#4f8a3a', w.x + 0.5, 0.08, w.z - 0.3));
    mess[w.id] = g;
  }
  const at = id => C.wrecks.find(w => w.id === id);
  const water = at('water'), puddle = new THREE.Group();
  puddle.add(disc(0.55, '#7fb6d6', water.x + 0.2, water.z + 0.15, 1.4, 0.9), disc(0.22, '#8cc3e0', water.x - 0.45, water.z + 0.5));
  mess.water = puddle;
  const nuts = at('nuts'), nut = new THREE.Group();
  for (let i = 0; i < 9; i++) { const a = i * 2.39, r = 0.25 + 0.09 * i; nut.add(ball(0.035, i % 3 ? '#6e5135' : '#8a6a48', nuts.x + Math.cos(a) * r, 0.03, nuts.z + Math.sin(a) * r)); }
  mess.nuts = nut;
  const doona = at('doona'), bedR = doona.rect, flop = new THREE.Group();
  const dz = (bedR[1] + bedR[3]) / 2, dx = bedR[2] + 0.55;
  flop.add(box(0.85, 0.12, 1.6, '#e9eef2', dx, 0.06, dz), box(0.6, 0.1, 0.5, '#dfe6ec', dx + 0.15, 0.14, dz + 0.4));
  flop.children[0].rotation.y = 0.15; flop.children[1].rotation.y = -0.4;
  mess.doona = flop;
  const basket = at('basket'), wash2 = new THREE.Group();
  [['#f7f7f2', 0.35, 0.25], ['#3d4e6a', 0.3, 0.22], ['#d9668f', 0.2, 0.12], ['#a2a3a0', 0.28, 0.2]].forEach(([c, w, d], i) =>
    wash2.add(box(w, 0.025, d, c, basket.x + 0.45 + (i % 2) * 0.3, 0.013, basket.z - 0.35 + i * 0.25)));
  mess.basket = wash2;
  const fly = at('flyers'), bits2 = new THREE.Group();
  for (let i = 0; i < 8; i++) { const a = i * 1.9, r = 0.2 + 0.08 * i; bits2.add(box(0.09 + 0.03 * (i % 2), 0.004, 0.07, i % 3 ? '#f4f1e6' : '#e7c94a', fly.x + Math.cos(a) * r, 0.006, fly.z + 0.45 + Math.abs(Math.sin(a)) * r)); }
  mess.flyers = bits2;
  const couch = C.wrecks.find(w => w.id === 'couch'), paws = new THREE.Group();
  for (let i = 0; i < 6; i++) paws.add(disc(0.045, '#7a5b3a', couch.x - 0.8 + i * 0.3, couch.z + (i % 2 ? 0.08 : -0.1)));
  paws.children.forEach(p => { p.position.y = SEAT + 0.012; });
  mess.couch = paws;
  for (const k in mess) { mess[k].visible = false; root.add(mess[k]); }
  const W = TUNE.asPeanut.uproar.wreck, mud = C.mud ? disc(W.mudR, W.mudColour, C.mud.x, C.mud.z) : null;
  if (mud) { mud.position.y = 0.011; mud.visible = false; root.add(mud); }
  const stuff = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 7, 5), mat('#ffffff'), C.stuffing.length);
  stuff.count = 0; stuff.frustumCulled = false; root.add(stuff);
  const tp = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.006, 0.09), flatMat('#fbfbf7'), C.tp.pts.length);
  tp.count = 0; tp.frustumCulled = false; root.add(tp);
  const birds = C.birds.each.map(() => {
    const g = new THREE.Group(), wing = box(0.26, 0.02, 0.08, '#151515', 0, 0.09, 0);
    g.add(box(0.09, 0.08, 0.2, '#151515', 0, 0.07, 0), box(0.07, 0.04, 0.1, '#f4f4f4', 0, 0.06, -0.02), ball(0.045, '#151515', 0, 0.12, 0.1),
      box(0.05, 0.02, 0.14, '#151515', 0, 0.08, -0.15), wing);
    g.userData.wing = wing;
    root.add(g); return g;
  });
  const cat = new THREE.Group();
  cat.add(box(0.12, 0.12, 0.3, '#e08a3c', 0, 0.1, 0), ball(0.075, '#e08a3c', 0, 0.2, 0.17), box(0.03, 0.05, 0.02, '#e08a3c', -0.035, 0.27, 0.17),
    box(0.03, 0.05, 0.02, '#e08a3c', 0.035, 0.27, 0.17), box(0.03, 0.03, 0.25, '#c9742c', 0, 0.2, -0.24));
  cat.rotation.y = Math.PI / 2;
  root.add(cat);
  const court = ball(...COURT_BALL);
  root.add(court);
  const lizard = new THREE.Group();
  lizard.add(box(0.06, 0.03, 0.16, '#7a7046', 0, 0.015, 0), box(0.045, 0.025, 0.05, '#6c6440', 0, 0.015, 0.1), box(0.02, 0.015, 0.16, '#6c6440', 0, 0.01, -0.15));
  for (const [x, z] of [[-0.04, 0.05], [0.04, 0.05], [-0.04, -0.05], [0.04, -0.05]]) lizard.add(box(0.03, 0.01, 0.015, '#6c6440', x, 0.006, z));
  root.add(lizard);
  const props = group.getObjectByName('props'), washing = (props && props.userData.washing) || null;
  return { root, mouth: held, items, mess, mud, stuff, tp, birds, cat, court, lizard, liz: 0, carry: '', stuffN: -1, tpN: -1, done: {}, plate, meal: 'toast', washing };
}

export function mouthLook(c, what, from = null) {
  const food = c.mouth.food, was = Object.values(c.mouth).map(g => [g, g.visible]), g = c.mouth[what], M = TUNE.asPeanut.crime.mouth;
  if (food) was.push([food.userData.toast, food.userData.toast.visible], [food.userData.sandwich, food.userData.sandwich.visible]);
  for (const [o] of was) o.visible = false;
  let back = null;
  if (g) {
    g.visible = true;
    if (what === 'food' && food) { food.userData.toast.visible = c.meal === 'toast'; food.userData.sandwich.visible = c.meal === 'sandwich'; }
    if (from) {
      const p0 = g.position.clone(), s0 = g.scale.clone();
      g.updateWorldMatrix(true, false);
      const at = g.getWorldPosition(new THREE.Vector3());
      at.addScaledVector(from.clone().sub(at).normalize(), M.out); at.y += M.lift;
      g.scale.multiplyScalar(M.scale); g.position.copy(g.parent.worldToLocal(at));
      back = () => { g.position.copy(p0); g.scale.copy(s0); };
    }
  }
  return () => { for (const [o, v] of was) o.visible = v; if (back) back(); };
}

function plateNow(c, game, P) {
  const S = P.schemes && P.schemes.food, pl = (P.brain && P.brain.plate) || (S && S.plate) || null, D = c.plate;
  if (pl) c.meal = pl.meal;
  const m = c.mouth.food;
  if (m) { m.userData.toast.visible = c.meal === 'toast'; m.userData.sandwich.visible = c.meal === 'sandwich'; }
  if (Number.isNaN(D.lift)) {
    const bench = game.world.things.find(q => q.id === 'bench_r');
    D.lift = TUNE.asPeanut.food.y - (bench ? bench.h : TUNE.asPeanut.food.y);
  }
  for (const k of ['toast', 'sandwich']) {
    const g = D[k], on = !!pl && pl.meal === k;
    if (g.visible !== on) g.visible = on;
    if (!on) continue;
    g.position.set(pl.x, TUNE.asPeanut.food.y - D.lift, pl.z);
    g.geometry.setDrawRange(0, pl.state === 'bench' ? Infinity : D.plateN);
  }
}

const WALK = { dx: 0, dz: 0, y: 0, a: 0, peck: 0 };

export function syncChaos(c, game, t) {
  const P = game.asPeanut, C = P.chaos, carry = P.carry ? (P.carry.from === COURT ? 'courtBall' : P.carry.what) : '';
  if (carry !== c.carry) {
    if (c.mouth[c.carry]) c.mouth[c.carry].visible = false;
    if (c.mouth[carry]) c.mouth[carry].visible = true;
    c.carry = carry;
  }
  for (let i = 0; i < c.items.length; i++) {
    const e = c.items[i], it = e.it, stashed = it.state === 'stashed';
    if (!e.g) {
      if (!stashed) continue;
      e.g = flat(LOOKS[it.what]()); e.g.visible = false; c.root.add(e.g);
    }
    const show = stashed || (!NEXTDOOR.has(it.id) && (it.state === 'lying' ? it.what !== 'parcel' : it.state === 'home' && (it.what === 'cushion' || it.what === 'remote' || it.what === 'ball')));
    if (e.g.visible !== show) e.g.visible = show;
    if (!show) continue;
    const home = it.state === 'home';
    e.g.position.set(it.x, home ? (it.y ?? HOME_Y[it.what] ?? 0.03) : (LOW[it.what] || 0.03), it.z + (home && it.what === 'cushion' ? 0.1 : 0));
    e.g.rotation.y = stashed ? i * TUCK : 0;
  }
  plateNow(c, game, P);
  if (c.mud && c.mud.visible !== C.mud.w.done) c.mud.visible = C.mud.w.done;
  for (const w of C.wrecks) {
    const m = c.mess[w.id];
    if (m && m.visible !== w.done) m.visible = w.done;
    if (w.id === 'airer' && c.washing) hangWashing(c.washing, !w.done);
  }
  if (C.stuffN !== c.stuffN) {
    c.stuffN = C.stuffN;
    const n = Math.min(C.stuffN, C.stuffing.length);
    Q.identity();
    for (let i = 0; i < n; i++) { const s = C.stuffing[i]; V.set(s.x, 0.06, s.z); S.set(1 + (i % 3) * 0.25, 0.7, 1); M.compose(V, Q, S); c.stuff.setMatrixAt(i, M); }
    c.stuff.count = n; c.stuff.instanceMatrix.needsUpdate = true;
  }
  const T = C.tp;
  if (T.n !== c.tpN) {
    c.tpN = T.n;
    const n = Math.min(T.n, T.pts.length);
    let k = 0;
    for (let i = 1; i < n; i++) {
      const a = T.pts[(T.n - n + i - 1) % T.pts.length], b = T.pts[(T.n - n + i) % T.pts.length];
      if (b.brk) continue;
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
      if (l < 1e-3 || l > 1.5) continue;
      Q.setFromAxisAngle(UP, Math.atan2(-dz, dx)); V.set((a.x + b.x) / 2, 0.01, (a.z + b.z) / 2); S.set(l + 0.02, 1, 1);
      M.compose(V, Q, S); c.tp.setMatrixAt(k++, M);
    }
    c.tp.count = k; c.tp.instanceMatrix.needsUpdate = true;
  }
  const B = C.birds, dt = c.birdT === undefined ? 0 : Math.min(0.1, t - c.birdT);
  c.birdT = t;
  for (let i = 0; i < c.birds.length; i++) {
    const g = c.birds[i], e = B.each[i];
    const wk = g.userData.wk = walkBlend(g.userData.wk === undefined ? (B.flying ? 0 : 1) : g.userData.wk, !B.flying, dt);
    const w = birdWalk(t, i, WALK);
    if (wk > 0) {
      g.position.set(B.x + e.dx + w.dx * wk, e.y + w.y * wk, B.z + e.dz + w.dz * wk);
    } else g.position.set(B.x + e.dx, e.y, B.z + e.dz);
    if (B.flying) { g.rotation.y = Math.atan2(B.tx - B.fx, B.tz - B.fz); g.rotation.x = 0; }
    else { g.rotation.y = WALK.a; g.rotation.x = TUNE.birds.walk.tilt * WALK.peck; }
    g.userData.wing.scale.x = B.flying ? 0.6 + 0.6 * Math.abs(Math.sin(t * 18 + i)) : 0.45;
  }
  c.cat.position.set(C.cat.x, C.cat.y, C.cat.up ? C.cat.z : C.cat.z + 0.6);
  c.court.position.set(C.ball.x, COURT_BALL[0] + (C.ball.y || 0), C.ball.z);
  if (c.court.visible !== (carry !== 'courtBall')) c.court.visible = carry !== 'courtBall';
  const L = C.lizard;
  c.liz = Math.max(0, Math.min(1, c.liz + (L.up ? 3 : -6) * (c.lizT === undefined ? 1 : t - c.lizT)));
  c.lizT = t;
  c.lizard.visible = c.liz > 0.01;
  c.lizard.scale.setScalar(Math.max(0.01, c.liz) * 1.6);
  c.lizard.position.set(L.x, 0, L.z);
  c.lizard.rotation.y = 0.6 + Math.sin(t * 0.3) * 0.2;
}
