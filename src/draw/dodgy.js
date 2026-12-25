import * as THREE from 'three';
import { Batch, box } from './batch.js?v=49f6089';
import { DODGY_LOOKS, CRATE } from './dodgylooks.js?v=49f6089';
import { makeLane, syncLane } from './dodgylane.js?v=49f6089';
import { PLACES, dodge } from '../dodgyhouse.js?v=49f6089';
import { clothes, puffing, SOCKS } from '../dodgydrama.js?v=49f6089';
import { dealAt, FIX_AT, hatOn, snagsOn, spannerOn } from '../dodgydeal.js?v=49f6089';
import { bossOn, yardClosed, yardFree } from '../boss.js?v=49f6089';
import { BOSS } from '../bosswords.js?v=49f6089';
import { FAR } from '../farstreet.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), E = new THREE.Euler();
const show = (m, on) => { if (m && m.visible !== on) m.visible = on; return on; };
const WEAR = ['#d8a531', '#5a5f66', '#e8e4d8', '#3f6fae', '#a8402f', '#e8e4d8', '#4f7a5a'];
const PROP = { police: 'hat', car: 'spanner', party: 'snags' };

const GATE = { x: FAR.fences.find(f => f.kind === 'gate').rect[0] + 0.02, z: PLACES.yard[3], wide: TUNE.farStreet.gate[1] - TUNE.farStreet.gate[0] - 0.02, h: 1.1 };
function gateGeometry() {
  const b = new Batch();
  for (let s = 0.02, k = 0; s < GATE.wide - 0.05; s += 0.17, k++) b.add(box(-s - 0.13, 0.08, -0.014, -s, GATE.h - 0.05 * (k % 3), 0.014), ['#7d8f6a', '#8a9a76', '#74855f'][k % 3]);
  for (const y of [0.25, 0.8]) b.add(box(-GATE.wide, y, -0.05, 0, y + 0.08, -0.014), '#6a5a45');
  return b.geometry();
}
function shutUp(parent) {
  const b = new Batch(), x = -GATE.wide + 0.02;
  b.add(box(x - 0.16, 0.5, 0.03, x + 0.26, 0.55, 0.07), '#8f979b').add(box(x - 0.1, 0.28, 0.07, x + 0.12, 0.5, 0.15), '#e0b12f').add(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI).translate(x + 0.01, 0.5, 0.11), '#c9cdd1').add(box(x - 0.005, 0.34, 0.15, x + 0.025, 0.42, 0.155), '#2b2622');
  const lock = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })), c = document.createElement('canvas'); c.width = 256; c.height = 144; lock.name = 'dodgy:lock';
  const p = c.getContext('2d'); p.fillStyle = '#d9c69a'; p.fillRect(0, 0, 256, 144); p.fillStyle = '#bfa878'; for (const y of [46, 95]) p.fillRect(0, y, 256, 3);
  p.fillStyle = '#b3261e'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.translate(128, 74); p.rotate(-0.06);
  let size = 78; do { size -= 4; p.font = `900 ${size}px "Marker Felt", "Comic Sans MS", "PingFang SC", sans-serif`; } while (size > 24 && p.measureText(BOSS.sign).width > 226);
  p.fillText(BOSS.sign, 0, 0); p.fillRect(-90, size * 0.5, 176, 6);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.65), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); sign.name = 'dodgy:sign'; sign.position.set(-GATE.wide * 0.42, 1.02, 0.02); sign.rotation.x = -0.95;
  parent.add(lock, sign);
  return { lock, sign };
}
function bitsGeometry(D) {
  const b = new Batch(), [fx, fz] = FIX_AT[D.fix], put = (geo, x, z, a, c, y = 0) => b.add(geo.rotateY(a).translate(x, y, z), c);
  put(box(-0.5, 0.002, -0.62, 0.5, 0.012, 0.62), fx + 0.02, fz, 0.06, '#7d8a94');
  const cyl = (r, h, n = 10) => new THREE.CylinderGeometry(r, r, h, n);
  put(cyl(0.05, 0.03).translate(0, 0.027, 0), fx + 0.3, fz - 0.42, 0, '#c9cdd1'); put(cyl(0.03, 0.05).translate(0, 0.037, 0), fx + 0.36, fz + 0.18, 0, '#b4732c');
  put(box(-0.13, 0.012, -0.03, 0.13, 0.05, 0.03), fx - 0.2, fz + 0.42, 0.7, '#3a3c3e'); put(box(-0.03, 0.012, -0.09, 0.03, 0.03, 0.09), fx + 0.12, fz + 0.45, -0.4, '#a8402f');
  put(new THREE.TorusGeometry(0.1, 0.012, 5, 14).rotateX(Math.PI / 2).translate(0, 0.024, 0), fx - 0.26, fz - 0.38, 0, '#26282b');
  for (let i = 0; i < 7; i++) put(box(-0.012, 0.012, -0.012, 0.012, 0.03, 0.012), fx - 0.32 + 0.1 * i, fz - 0.16 + 0.05 * (i % 3), i, '#8f979b');
  put(box(-0.16, 0, -0.1, 0.16, 0.15, 0.1), fx + 0.62, fz + 0.4, 0.3, '#c8402f'); put(box(-0.12, 0.15, -0.012, 0.12, 0.2, 0.012), fx + 0.62, fz + 0.4, 0.3, '#2b2d31');
  return b.geometry();
}
function barGeometry(red) {
  const [len, wide] = TUNE.cars.size, w = wide / 2, x = -0.45, b = new Batch();
  b.add(box(x - 0.09, 1.45, -0.42, x + 0.09, 1.49, 0.42), '#2b2d31').add(box(x - 0.08, 1.49, -0.4, x + 0.08, 1.58, -0.04), red ? '#ff4a3a' : '#7a2620').add(box(x - 0.08, 1.49, 0.04, x + 0.08, 1.58, 0.4), red ? '#27407a' : '#4f8dff');
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (const r of [0, 1]) b.add(box(-len / 2 + 0.3 + i * 0.29, 0.5 + r * 0.09, s * (w + 0.004) - 0.004, -len / 2 + 0.58 + i * 0.29, 0.585 + r * 0.09, s * (w + 0.004) + 0.004), (i + r) % 2 ? '#2e55b0' : '#f4f4f0');
  return b.geometry();
}
function clothGeometry() {
  const b = new Batch();
  return b.add(box(-0.19, 0, -0.26, 0.19, 0.016, 0.26), '#ffffff').add(box(-0.36, 0.001, -0.25, -0.18, 0.015, -0.07).rotateY(0.25), '#ffffff').add(box(0.18, 0.001, -0.25, 0.36, 0.015, -0.07).rotateY(-0.25), '#ffffff').geometry();
}

export function makeDodgy(group, game) {
  const D = game.dodgy;
  if (!D) return null;
  const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  const make = (geo, name, mat = lam(), shadow = false) => { const m = new THREE.Mesh(geo, mat); m.name = 'dodgy:' + name; m.visible = false; m.castShadow = shadow; m.receiveShadow = false; group.add(m); return m; };
  const inst = (geo, n, name, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.name = 'dodgy:' + name; m.count = 0; m.visible = false; m.frustumCulled = false; group.add(m); return m; };
  const dd = { gate: make(gateGeometry(), 'gate', lam(), true), gateK: 0, bits: make(bitsGeometry(D), 'bits', lam(), true), deal: null, kind: '', prop: null, thong: null, shut: null, clothes: null, bar: null, puffs: null, group, make, inst };
  dd.screen = make(new THREE.PlaneGeometry(0.38, 0.36).translate(-0.07, 0.28, 0.155), 'screen', new THREE.MeshBasicMaterial({ color: '#9fd0ff' }));
  const c = new Batch(), z = PLACES.window[1] + 0.13;
  c.add(box(-0.62, 0.95, z, 0.02, 2, z + 0.02), '#e3d6b6'); for (let i = 0; i < 5; i++) c.add(box(-0.58 + i * 0.13, 0.95, z + 0.018, -0.55 + i * 0.13, 2, z + 0.03), '#c9b98f');
  dd.curtain = make(c.geometry(), 'curtain');
  dd.lane = makeLane(make, D);
  return dd;
}
const LOOK = { mangoes: CRATE, shoe: DODGY_LOOKS.oneShoe, telly: DODGY_LOOKS.telly, gnome: DODGY_LOOKS.gnome, fish: DODGY_LOOKS.fish };

const thongGeometry = () => new Batch().add(box(-0.065, 0, -0.15, 0.065, 0.028, 0.16), '#2fae7a').add(box(-0.05, 0.03, 0.0, 0.05, 0.045, 0.025).rotateY(0.3), '#f4d03f').add(box(-0.012, 0.02, 0.02, 0.012, 0.05, 0.07), '#f4d03f').geometry();
const GATE_OPEN = -1.9;
const seesGate = game => Math.min(game.owner.z, game.dog.z, game.view && Number.isFinite(game.view.z) ? game.view.z : 99) < -30;

export function syncDodgy(dd, game, t) {
  const D = game.dodgy;
  if (!dd || !D) return;
  const f = dodge(game), on = D.awake, s = f.s, playing = on && !!D.scene && !f.over;
  show(dd.bits, on);
  const hers = !!game.flags.boss && game.flags.boss.thong === 'hers' && !(game.boss && (game.boss.on || game.boss.keepT > 0)), bed = game.world.things.find(q => q.kind === 'dog_bed');
  if (hers && !dd.thong) dd.thong = dd.make(thongGeometry(), 'thong', undefined, true);
  if (show(dd.thong, hers && !!bed)) { dd.thong.position.set(bed.x + 0.12, 0.13, bed.z - 0.1); dd.thong.rotation.y = 0.7; }
  syncLane(dd.lane, game, t, seesGate(game));
  const F = game.boss, C = bossOn(game) && F.B ? (F.scene ? F.scene.gate : 1) : yardClosed(game) ? (D.all.some(p => p !== D.bloke && p.out && Math.abs(p.x - 3.2) < 1.3 && Math.abs(p.z - GATE.z) < 1.3) ? 0 : 1) : 0;
  if (show(dd.gate, seesGate(game))) { dd.gateK += Math.max(-0.09, Math.min(0.2, C - dd.gateK)); dd.gate.position.set(GATE.x, 0, GATE.z); dd.gate.rotation.y = Math.PI / 2 * (1 - dd.gateK) * GATE_OPEN; }
  const locked = bossOn(game) ? !!F.scene && F.scene.name === 'lost' && F.scene.lock : yardClosed(game);
  if (locked && !dd.shut) dd.shut = shutUp(dd.gate);
  if (dd.shut) { show(dd.shut.lock, locked); show(dd.shut.sign, locked); }
  const a = dealAt(game), seen = !!a && (a.home || on);
  if (seen && !dd.deal) dd.deal = dd.make(LOOK[D.deal](), 'deal', undefined, true);
  if (show(dd.deal, seen)) {
    const sing = a.on && a.kind === 'fish' ? 0.12 * Math.sin(t * 17) : 0;
    dd.deal.position.set(a.x, 0, a.z);
    dd.deal.rotation.set(0, a.home && a.kind === 'gnome' ? Math.atan2(game.owner.x - a.x, game.owner.z - a.z) : 0.12, sing);
  }
  if (show(dd.screen, seen && a.on && a.kind === 'telly')) { dd.screen.position.copy(dd.deal.position); dd.screen.rotation.copy(dd.deal.rotation); dd.screen.material.color.setHSL(0.56 + 0.05 * Math.sin(t * 2.3), 0.6, 0.72 + 0.1 * Math.sin(t * 9) * Math.sin(t * 3.1)); }
  const list = playing && D.kind === 'couple' ? clothes(s) : null;
  if (list && list.length && !dd.clothes) dd.clothes = dd.inst(clothGeometry(), WEAR.length, 'clothes', lamb());
  if (show(dd.clothes, !!list && list.length > 0)) {
    let n = 0;
    for (const c of list) {
      const sock = SOCKS.indexOf(c.i), it = sock >= 0 && game.asPeanut && D.items ? D.items[sock ? 'sock2' : 'sock'] : null;
      if (it && it.state !== 'home' && it.state !== 'hidden') continue;
      const up = c.y > 0.06 ? 1 : 0;
      Q.setFromEuler(E.set(up * 1.1 * Math.sin(c.a * 2), c.a, up * 0.8 * Math.cos(c.a)));
      if (sock >= 0) S.set(0.26, 1, 0.55); else S.set(1, 1, 1);
      dd.clothes.setMatrixAt(n, M.compose(V.set(c.x, c.y, c.z), Q, S));
      dd.clothes.setColorAt(n++, COL.set(sock >= 0 ? (sock ? '#e85d75' : '#f1f1ec') : WEAR[c.i]));
    }
    S.set(1, 1, 1);
    dd.clothes.count = n; dd.clothes.instanceMatrix.needsUpdate = true; if (dd.clothes.instanceColor) dd.clothes.instanceColor.needsUpdate = true;
  }
  const what = PROP[D.kind], out = playing && !!what && (what === 'hat' ? hatOn(s) : what === 'spanner' ? spannerOn(s) : snagsOn(s)), it = game.asPeanut && D.items ? D.items[what] : null;
  const lies = out && (!it || it.state === 'home');
  if (lies && !dd.prop) { dd.prop = dd.make(DODGY_LOOKS[what](), 'prop'); dd.prop.position.set(...(what === 'hat' ? [PLACES.box[0], 1.3, PLACES.box[1]] : what === 'spanner' ? [1.15, 0.02, -54.1] : [5.4, 0.735, -61.05])); }
  show(dd.prop, lies);
  const k = D.yard.curtainT / TUNE.dodgy.yard.curtain;
  if (show(dd.curtain, on && k > 0)) dd.curtain.position.x = 0.62 - 0.45 * Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
  const c = game.far && game.far.car, cop = !!c && c.on && c.what === 'police';
  if (cop && !dd.bar) { dd.bars = [barGeometry(true), barGeometry(false)]; dd.bar = dd.make(dd.bars[0], 'bar', new THREE.MeshBasicMaterial({ vertexColors: true })); }
  if (show(dd.bar, cop)) { dd.bar.geometry = dd.bars[Math.floor(t * 2.6) % 2]; dd.bar.position.set(c.x, 0, c.z); dd.bar.rotation.y = -c.heading; }
  const puff = playing && puffing(game);
  if (puff && !dd.puffs) dd.puffs = dd.inst(new THREE.IcosahedronGeometry(0.13, 1), 5, 'puffs', new THREE.MeshLambertMaterial({ color: '#d8d8d4', transparent: true, opacity: 0.55, depthWrite: false }));
  if (show(dd.puffs, puff)) {
    for (let i = 0; i < 5; i++) { const u = (t * 0.55 + i / 5) % 1, r = 0.6 + 1.5 * u; dd.puffs.setMatrixAt(i, M.compose(V.set(c.x + 1.35 + 0.18 * Math.sin(i * 2.1 + u * 3), 0.9 + 1.2 * u, c.z + 0.2 * Math.cos(i * 1.7)), Q.identity(), S.set(r * (1 - u * u), r * (1 - u * u), r * (1 - u * u)))); }
    S.set(1, 1, 1);
    dd.puffs.count = 5; dd.puffs.instanceMatrix.needsUpdate = true;
  }
}
const COL = new THREE.Color(), lamb = () => new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
