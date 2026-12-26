import * as THREE from 'three';
import { TUNE } from '../tune.js?v=dc17f8a';
import { Batch } from './batch.js?v=dc17f8a';
import { handAt } from './person.js?v=dc17f8a';
import { lunchPlace } from '../cook.js?v=dc17f8a';

const LINKS = 5;
const NAMES = ['sausages', 'pad', 'mug', 'mugThem', 'phone', 'phoneYou', 'light', 'book', 'bookYou'];
const AWAY = -50;
const M = new THREE.Matrix4(), N = new THREE.Matrix3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const H0 = new THREE.Vector3(), H1 = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const LOOK_DOWN = 1.1;
const SOFT = 0.35;

export function makeHomeLife(group, view, game, ov = null) {
  if (!game.ownerDay) return null;
  let mesh = ov && ov.mesh;
  if (!mesh) {
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.name = 'homeLife'; mesh.visible = false; mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
  }
  mesh.frustumCulled = false;
  const slots = {}, names = game.handsOnOn ? [...NAMES, 'lunch'] : NAMES;
  for (const n of names) slots[n] = { start: 0, count: 0, on: false, base: null, nbase: null };
  return { group, mesh, ov, slots, names, start: 0, key: -1, smudge: false, stage: 'cold', base: () => (ov ? ov.n : 0), lift: makeLift(group) };
}

const ON_TOP = 7;
function makeLift(group) {
  const L = TUNE.ownerDay.look, b = new Batch();
  slotShape(b, 'mug', L, L.home);
  const m = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false }));
  m.name = 'coffeeLift'; m.visible = false; m.renderOrder = ON_TOP; m.frustumCulled = false;
  group.add(m);
  return m;
}
const lifting = game => !!game.cup && game.cup.state === 'held' && game.cup.t < TUNE.ownerDay.coffee.lift;
function yourMug(hl, game, you) {
  handAt(you, 1, H0);
  const up = lifting(game);
  hl.lift.visible = up;
  if (up) { hl.lift.position.set(H0.x, H0.y + 0.02, H0.z); hl.lift.rotation.set(0, you.root.rotation.y, 0); away(hl, hl.slots.mug); return false; }
  put(hl, hl.slots.mug, H0.x, H0.y + 0.02, H0.z, you.root.rotation.y, 1);
  return true;
}

function staticKey(game) {
  const C = game.ownerDay && game.ownerDay.cook, on = C && C.on, sm = smudged(game) ? 16 : 0;
  if (game.asPeanut || !on) return sm;
  const bit = on.bit ? 4 + on.bit.x * 0.001 + on.bit.z * 0.000001 : 0;
  if (game.handsOnOn) return sm + 32 * (LUNCH.indexOf(on.phase) + 1) + bit;
  return sm + (on.phase === 'cook' ? 1 : 0) + (on.phase === 'eat' ? 2 : 0) + bit;
}
const LUNCH = ['toBench', 'chop', 'toStove', 'cook', 'toTable', 'eat'];
const CARRIED = new Set(['toBench', 'toStove', 'toTable']);
const smudged = game => !!(game.grubby && game.grubby.couch);

export function syncHomeLife(hl, game, pea, you, them) {
  if (!hl) return;
  if (!game.ownerDay) {
    const cup = !!you && game.owner.hands === 'coffee';
    if ((game.grubby || cup || game.ownLife) && staticKey(game) !== hl.key) { hl.key = staticKey(game); rebuild(hl, game); }
    const held = cup && yourMug(hl, game, you);
    if (!cup) { away(hl, hl.slots.mug); hl.lift.visible = false; }
    const hp = game.helper && game.helper.p, sl = hl.slots;
    let life = false;
    if (them && hp && hp.mug && game.ownLife) { handAt(them, 1, H0); put(hl, sl.mugThem, H0.x, H0.y + 0.02, H0.z, them.root.rotation.y, 1); life = true; } else away(hl, sl.mugThem);
    const call = them && hp ? cueWeight(hp.cue, 'phone') : 0;
    if (call > 0) { handAt(them, 0, H0); put(hl, sl.phone, H0.x, H0.y, H0.z, them.root.rotation.y, call); life = true; } else away(hl, sl.phone);
    const mine = you ? cueWeight(game.owner.cue, 'checkPhone') || cueWeight(game.owner.cue, 'phone') : 0;
    if (mine > 0) { handAt(you, 0, H0); put(hl, sl.phoneYou, H0.x, H0.y + 0.02, H0.z, you.root.rotation.y, mine, LOOK_DOWN); life = true; } else away(hl, sl.phoneYou);
    if (books(hl, game, you, them)) life = true;
    hl.mesh.visible = (!!game.grubby && hl.start > 0) || held || life || !!(hl.ov && hl.ov.shows);
    return;
  }
  const key = staticKey(game);
  const rebuilt = key !== hl.key;
  if (rebuilt) { hl.key = key; rebuild(hl, game); }
  const L = TUNE.ownerDay.look, OD = game.ownerDay, o = game.owner, h = game.helper, hp = h && h.p, live = !game.asPeanut, sl = hl.slots;
  const H = OD.house, J = game.jobs, P = OD.partner;
  let any = hl.start > 0;

  if (live && pea && H && H.kind === 'fridge' && H.sausages && H.onSausages) { atMouth(hl, sl.sausages, pea); any = true; } else away(hl, sl.sausages);

  if (live && you && o.gaming) { handAt(you, 0, H0); handAt(you, 1, H1); put(hl, sl.pad, (H0.x + H1.x) / 2, (H0.y + H1.y) / 2, (H0.z + H1.z) / 2, you.root.rotation.y, 1); any = true; } else away(hl, sl.pad);

  const theirs = live && them && hp && hp.mug, made = live && you && o.hands === 'coffee';
  if (made || (theirs && you && J && J.chair && P && P.coffee && h.key === 'deck')) { if (yourMug(hl, game, you)) any = true; } else { away(hl, sl.mug); hl.lift.visible = false; }
  if (theirs) { handAt(them, 1, H0); put(hl, sl.mugThem, H0.x, H0.y + 0.02, H0.z, them.root.rotation.y, 1); any = true; } else away(hl, sl.mugThem);

  const film = live && them && hp ? cueWeight(hp.cue, 'film') : 0;
  const scroll = live && them && hp && !(film > 0) ? cueWeight(hp.cue, 'checkPhone') : 0;
  if (film > 0) { handAt(them, 0, H0); handAt(them, 1, H1); put(hl, sl.phone, (H0.x + H1.x) / 2, (H0.y + H1.y) / 2, (H0.z + H1.z) / 2, them.root.rotation.y, film); any = true; }
  else if (scroll > 0) { handAt(them, 0, H0); put(hl, sl.phone, H0.x, H0.y + 0.02, H0.z, them.root.rotation.y, scroll, LOOK_DOWN); any = true; }
  else if (live && them && hp && game.ownLife && cueWeight(hp.cue, 'phone') > 0) { handAt(them, 0, H0); put(hl, sl.phone, H0.x, H0.y, H0.z, them.root.rotation.y, cueWeight(hp.cue, 'phone')); any = true; }
  else away(hl, sl.phone);
  const check = live && you ? cueWeight(o.cue, 'checkPhone') : 0;
  if (check > 0) { handAt(you, 0, H0); put(hl, sl.phoneYou, H0.x, H0.y + 0.02, H0.z, you.root.rotation.y, check, LOOK_DOWN); any = true; } else away(hl, sl.phoneYou);
  if (live && books(hl, game, you, them)) any = true; else if (!live) { away(hl, sl.book); away(hl, sl.bookYou); }

  if (sl.lunch) {
    const on = OD.cook && OD.cook.on, P = live && on && CARRIED.has(on.phase) ? lunchPlace(game) : null;
    if (P) { put(hl, sl.lunch, P.x, P.y, P.z, o.heading || 0, 1); any = true; } else away(hl, sl.lunch);
  }

  const v = game.vac;
  if (live && v && v.stuck && Math.floor(game.time / L.blink) % 2 === 0) { put(hl, sl.light, v.x, 0.09 + L.light * L.home / 2, v.z - 0.1, 0, 1); any = true; } else away(hl, sl.light);

  hl.mesh.visible = any || !!(hl.ov && hl.ov.shows);
  if (rebuilt) { const a = hl.mesh.geometry.attributes; a.position.clearUpdateRanges(); a.normal.clearUpdateRanges(); }
}

function books(hl, game, you, them) {
  const hp = game.helper && game.helper.p, sl = hl.slots, tip = TUNE.ownLife.look.tip;
  let any = false;
  const theirs = them && hp && game.ownLife ? cueWeight(hp.cue, 'read') : 0;
  if (theirs > 0) { handAt(them, 0, H0); handAt(them, 1, H1); put(hl, sl.book, (H0.x + H1.x) / 2, (H0.y + H1.y) / 2 + 0.03, (H0.z + H1.z) / 2, them.root.rotation.y, theirs, tip); any = true; } else away(hl, sl.book);
  const yours = you && game.ownLife ? cueWeight(game.owner.cue, 'read') : 0;
  if (yours > 0) { handAt(you, 0, H0); handAt(you, 1, H1); put(hl, sl.bookYou, (H0.x + H1.x) / 2, (H0.y + H1.y) / 2 + 0.03, (H0.z + H1.z) / 2, you.root.rotation.y, yours, tip); any = true; } else away(hl, sl.bookYou);
  return any;
}

function cueWeight(c, kind) {
  if (!c || c.kind !== kind || !(c.t < c.dur)) return 0;
  return Math.max(1e-3, Math.min(1, c.t / SOFT) * Math.min(1, (c.dur - c.t) / SOFT + 1e-4));
}

function rebuild(hl, game) {
  const L = TUNE.ownerDay.look, k = L.home, on = game.ownerDay && game.ownerDay.cook && game.ownerDay.cook.on, b = new Batch();
  hl.smudge = smudged(game);
  if (hl.smudge) smudge(b, game);
  const P = !game.asPeanut && on && game.handsOnOn ? lunchPlace(game) : null;
  hl.stage = P ? P.stage : 'cold';
  if (!game.asPeanut && on) {
    const oven = game.world.things.find(t => t.id === 'oven');
    if (game.handsOnOn) { if (P && !CARRIED.has(on.phase)) lunchDown(b, P, on.phase, L); }
    else {
      if (oven && on.phase === 'cook') pan(b, oven, L);
      if (oven && on.phase === 'eat') plate(b, oven, L);
    }
    if (on.bit) bit(b, on.bit, L, k);
  }
  hl.start = b.count;
  const ranges = [];
  for (const n of hl.names) { const from = b.count; slotShape(b, n, L, k, hl.stage); ranges.push([from, b.count - from]); }
  const g = b.geometry(), at = hl.base(), old = hl.mesh.geometry.attributes;
  if (at > 0) {
    for (const name of ['position', 'normal', 'color']) {
      const mine = g.attributes[name].array, a = new Float32Array(at * 3 + mine.length);
      a.set(old[name].array.subarray(0, at * 3)); a.set(mine, at * 3);
      g.setAttribute(name, new THREE.BufferAttribute(a, 3));
    }
  }
  const pos = g.attributes.position, nrm = g.attributes.normal;
  pos.setUsage(THREE.DynamicDrawUsage); nrm.setUsage(THREE.DynamicDrawUsage);
  hl.names.forEach((n, i) => {
    const s = hl.slots[n], [from, count] = ranges[i];
    s.start = from; s.count = count; s.on = true;
    s.base = pos.array.slice((at + from) * 3, (at + from + count) * 3); s.nbase = nrm.array.slice((at + from) * 3, (at + from + count) * 3);
  });
  hl.mesh.geometry.dispose();
  hl.mesh.geometry = g;
  if (hl.ov) hl.ov.tailN = b.count;
  for (const n of hl.names) away(hl, hl.slots[n]);
  pos.clearUpdateRanges(); nrm.clearUpdateRanges();
}

function mark(a, from, count) {
  a.addUpdateRange(from * a.itemSize, count * a.itemSize);
  a.needsUpdate = true;
}

function away(hl, s) {
  if (!s.on) return;
  s.on = false;
  const p = hl.mesh.geometry.attributes.position, at = hl.base() + s.start;
  for (let i = at; i < at + s.count; i++) p.setXYZ(i, 0, AWAY, 0);
  mark(p, at, s.count);
}

function write(hl, s, m) {
  const g = hl.mesh.geometry, p = g.attributes.position, nr = g.attributes.normal, bp = s.base, bn = s.nbase;
  N.getNormalMatrix(m);
  const at = hl.base() + s.start;
  for (let i = 0; i < s.count; i++) {
    V.set(bp[i * 3], bp[i * 3 + 1], bp[i * 3 + 2]).applyMatrix4(m);
    p.setXYZ(at + i, V.x, V.y, V.z);
    V.set(bn[i * 3], bn[i * 3 + 1], bn[i * 3 + 2]).applyMatrix3(N).normalize();
    nr.setXYZ(at + i, V.x, V.y, V.z);
  }
  mark(p, at, s.count); mark(nr, at, s.count);
  s.on = true;
}
function put(hl, s, x, y, z, yaw, k, pitch = 0) {
  M.compose(V.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, 0)), S.setScalar(k));
  write(hl, s, M);
}
function atMouth(hl, s, pea) {
  hl.group.updateWorldMatrix(true, false);
  pea.mouth.updateWorldMatrix(true, false);
  M.copy(hl.group.matrixWorld).invert().multiply(pea.mouth.matrixWorld);
  write(hl, s, M);
}


const cyl = (r, rTop, h, seg = 14) => new THREE.CylinderGeometry(rTop, r, h, seg);
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const blob = (r, sx, sy, sz) => new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz);

function pan(b, oven, L) {
  const [w, h] = L.pan, y = oven.h;
  b.add(cyl(w / 2 * 0.92, w / 2, h).translate(oven.x, y + h / 2, oven.z), '#c4cacf');
  b.add(cyl(w / 2 * 0.8, w / 2 * 0.8, 0.008).translate(oven.x, y + h + 0.004, oven.z), '#e09a3c');
  b.add(bx(0.035, 0.03, w * 0.6).translate(oven.x, y + h * 0.7, oven.z + w * 0.8), '#25272b');
}
function plate(b, oven, L) {
  const w = L.plate, y = oven.h;
  b.add(cyl(w / 2 * 0.85, w / 2, 0.018).translate(oven.x, y + 0.009, oven.z), '#f6f4ef');
  b.add(blob(w * 0.22, 1.2, 0.5, 1).translate(oven.x - w * 0.1, y + 0.03, oven.z), '#b5733c');
  b.add(blob(w * 0.14, 1, 0.55, 1).translate(oven.x + w * 0.18, y + 0.03, oven.z + w * 0.05), '#6fa152');
}
function lunchFood(b, stage, L, x, y, z, plateToo = true) {
  const F = TUNE.hands.look.lunch, w = L.plate * F.k, H = TUNE.hands.lunch.look, c = F.chunk;
  if (plateToo) b.add(cyl(w / 2 * 0.85, w / 2, 0.018).translate(x, y + 0.009, z), H.plate);
  const top = y + (plateToo ? 0.018 : 0);
  b.add(blob(w * F.rice, 1.1, 0.55, 1).translate(x - w * 0.16, top + 0.01, z), H.rice);
  if (stage === 'cold') b.add(blob(w * 0.22, 1.4, 0.5, 0.9).rotateY(0.4).translate(x + w * 0.12, top + 0.016, z), H.cold);
  else for (const [u, v] of F.bits) b.add(bx(c, c * 0.75, c).rotateY(u * 9 + v * 5).translate(x + u * w, top + c * 0.375, z + v * w), H[stage]);
}
function lunchDown(b, P, phase, L) {
  const H = TUNE.hands.lunch.look, F = TUNE.hands.look.lunch;
  if (phase === 'chop') {
    const [bw, bd] = F.board;
    b.add(bx(bw, 0.02, bd).translate(P.x, P.y + 0.01, P.z), H.board);
    lunchFood(b, P.stage, L, P.x, P.y + 0.02, P.z, false);
  } else if (phase === 'cook') {
    const [pw, ph] = L.pan;
    b.add(cyl(pw / 2 * 0.92, pw / 2, ph).translate(P.x, P.y + ph / 2, P.z), '#c4cacf');
    b.add(bx(0.035, 0.03, pw * 0.6).translate(P.x, P.y + ph * 0.7, P.z + pw * 0.8), '#25272b');
    lunchFood(b, P.stage, L, P.x, P.y + ph - 0.01, P.z, false);
  } else lunchFood(b, P.stage, L, P.x, P.y, P.z);
}
function bit(b, at, L, k) {
  const [w, h] = L.bit, a = 0.6;
  b.add(bx(w * k * 1.35, L.patch, w * k * 1.35).translate(at.x, L.patch / 2, at.z), L.shadeCol);
  b.add(bx(w * k, h * k, w * k).rotateY(a).translate(at.x, h * k / 2 + L.patch, at.z), '#d9a35a');
  b.add(bx(w * k * 0.6, h * k * 0.5, w * k * 0.6).rotateY(a + 0.5).translate(at.x, h * k * 1.15 + L.patch, at.z), '#b97f3b');
}
const SMEARS = { top: [[-0.12, 0.34, 0.06], [0.16, 0.22, 0.045]], front: [[-0.05, 0.4, 0.37, 0.07], [0.2, 0.18, 0.22, 0.12], [-0.22, 0.14, 0.2, 0.09]], seat: 0.45, proud: 0.006 };
function smudge(b, game) {
  const s = game.owner && game.owner.seat, col = TUNE.hands.hose.look.dirt, S = SMEARS;
  if (!s) return;
  const fz = s.z - s.d / 2;
  for (const [u, w, k] of S.top) b.add(blob(1, w / 2, S.proud, k).translate(s.x + u, S.seat + S.proud / 2, fz + k * 0.8), col);
  for (const [u, w, y, h] of S.front) b.add(blob(1, w / 2, h / 2, S.proud).translate(s.x + u, y, fz - S.proud), col);
}
function slotShape(b, name, L, k, stage = 'cold') {
  switch (name) {
    case 'lunch':
      lunchFood(b, stage, L, 0, 0, 0);
      break;
    case 'sausages': {
      const [len, th] = L.sausages, n = LINKS, step = len / n;
      for (let i = 0; i < n; i++) {
        const x = (-len / 2 + step * (i + 0.5)) * k, tie = x - step / 2 * k, sag = u => -(u * u) / (len * k) * 0.9;
        b.add(blob(1, step * 0.46 * k, th / 2 * k, th / 2 * k).translate(x, sag(x), 0), i % 2 ? '#b8553a' : '#c8623f');
        if (i) b.add(bx(step * 0.12 * k, th * 0.28 * k, th * 0.28 * k).translate(tie, sag(tie), 0), '#f1dcc0');
      }
      break;
    }
    case 'pad': {
      const [w, d] = L.pad;
      b.add(bx(w * k, d * 0.45 * k, d * k), '#2b2f3a');
      b.add(bx(w * 0.14 * k, d * 0.2 * k, d * 0.2 * k).translate(w * 0.28 * k, d * 0.3 * k, 0), '#e0453a');
      b.add(bx(w * 0.14 * k, d * 0.2 * k, d * 0.2 * k).translate(-w * 0.28 * k, d * 0.3 * k, 0), '#4a90d9');
      break;
    }
    case 'mug': case 'mugThem': {
      const [w, h] = L.mug, c = name === 'mug' ? '#3fa7a0' : '#e8873a';
      b.add(cyl(w / 2 * 0.9 * k, w / 2 * k, h * k, 10), c);
      b.add(bx(w * 0.3 * k, h * 0.5 * k, h * 0.2 * k).translate(w / 2 * k * 1.05, 0, 0), c);
      break;
    }
    case 'phone': case 'phoneYou': {
      const [w, h] = L.phone;
      b.add(bx(w * k, h * k, 0.012 * k), '#23262c');
      b.add(bx(w * 0.84 * k, h * 0.86 * k, 0.004 * k).translate(0, 0, -0.007 * k), '#9fd3ff');
      break;
    }
    case 'book': case 'bookYou': {
      const [w, d] = TUNE.ownLife.look.book, c = name === 'book' ? '#2f6f8f' : '#8f3f3a';
      b.add(bx(w * k, 0.01 * k, d * k), c);
      b.add(bx(w * 0.46 * k, 0.012 * k, d * 0.9 * k).rotateZ(0.08).translate(w * 0.24 * k, 0.008 * k, 0), '#f3eee2');
      b.add(bx(w * 0.46 * k, 0.012 * k, d * 0.9 * k).rotateZ(-0.08).translate(-w * 0.24 * k, 0.008 * k, 0), '#f6f1e6');
      break;
    }
    case 'light':
      b.add(bx(L.light * k, L.light * k, L.light * k), '#ff2a2a');
      break;
  }
}
