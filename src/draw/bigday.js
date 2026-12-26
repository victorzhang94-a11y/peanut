import * as THREE from 'three';
import { Batch, box, blob } from './batch.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';

export function boxGeometry() {
  const [w, h, d] = TUNE.daily.bigLook.box, b = new Batch();
  b.add(box(-w / 2, 0, -d / 2, w / 2, h, d / 2), '#b98d5a');
  b.add(box(-w / 2, h, -0.006, w / 2, h + 0.004, 0.006), '#8f6a3d');
  b.add(box(-0.06, h, -d / 2, 0.06, h + 0.005, d / 2), '#e3cb94');
  b.add(box(-0.13, h * 0.3, d / 2, 0.13, h * 0.62, d / 2 + 0.004), '#f2efe6');
  b.add(box(-0.1, h * 0.36, d / 2 + 0.004, 0.1, h * 0.4, d / 2 + 0.006), '#2b2b2b');
  b.add(box(-0.1, h * 0.46, d / 2 + 0.004, 0.04, h * 0.5, d / 2 + 0.006), '#8d8a84');
  return b.geometry();
}

export function ratGeometry() {
  const b = new Batch(), R = TUNE.daily.bigLook.rat;
  b.add(blob(0, 0.075, 0, 0.065, 0.058, 0.125, 1), R.fur);
  b.add(blob(0, 0.1, -0.005, 0.045, 0.03, 0.1, 1), R.belly);
  b.add(blob(0, 0.085, 0.135, 0.042, 0.04, 0.06, 1), R.fur);
  b.add(blob(0, 0.078, 0.2, 0.016, 0.016, 0.016, 0), R.ears);
  for (const s of [-1, 1]) {
    b.add(blob(s * 0.036, 0.125, 0.115, 0.03, 0.03, 0.01, 0), R.ears);
    b.add(blob(s * 0.02, 0.105, 0.17, 0.008, 0.008, 0.008, 0), '#151515');
    b.add(blob(s * 0.04, 0.012, 0.06, 0.018, 0.012, 0.03, 0), R.belly);
    b.add(blob(s * 0.045, 0.012, -0.06, 0.018, 0.012, 0.03, 0), R.belly);
  }
  b.add(new THREE.CylinderGeometry(0.008, 0.016, 0.3, 5).rotateX(Math.PI / 2).translate(0, 0.045, -0.27), R.tail);
  return b.geometry();
}

const material = () => new THREE.MeshLambertMaterial({ vertexColors: true });

export function makeBigDay(group, view, game) {
  const D = game.daily;
  if (!D) return null;
  const P = game.asPeanut;
  const make = (geo, name) => {
    const m = new THREE.Mesh(geo, material());
    m.name = name; m.visible = false; m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  return { P, view,
    box: D.event === 'parcel' ? make(boxGeometry(), 'bigBox') : null,
    rat: D.event === 'rat' ? make(ratGeometry(), 'rat') : null,
    item: P && P.chaos ? P.chaos.items.find(q => q.id === 'box') : null,
    ratOn: false, rx: 0, rz: 0, heading: Math.PI / 2 };
}

const angleTo = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

export function syncBigDay(bd, game, dt, t) {
  const B = bd && game.asPeanut && game.asPeanut.bigDay;
  if (!B) return;
  const L = TUNE.daily.bigLook;
  if (bd.box) {
    const b = B.box, show = (b.state === 'step' || b.state === 'moved') && !b.carried && !(bd.item && game.asPeanut.carry === bd.item);
    if (bd.box.visible !== show) bd.box.visible = show;
    if (show) { bd.box.position.set(b.x, 0, b.z); bd.box.rotation.y = L.turn; }
  }
  if (bd.rat) {
    const r = B.rat, show = !!r && (r.phase === 'fence' || r.phase === 'down' || r.phase === 'run'), m = bd.rat;
    if (m.visible !== show) m.visible = show;
    if (!show) { bd.ratOn = false; return; }
    const R = L.rat;
    if (!bd.ratOn) { bd.ratOn = true; bd.rx = r.x; bd.rz = r.z; bd.heading = r.phase === 'fence' ? Math.PI / 2 : Math.PI; }
    else {
      const k = 1 - Math.exp(-R.ease * dt), dx = (r.x - bd.rx) * k, dz = (r.z - bd.rz) * k;
      bd.rx += dx; bd.rz += dz;
      if (dt > 0 && Math.hypot(dx, dz) / dt > 0.05) bd.heading = angleTo(bd.heading, Math.atan2(dx, dz), 1 - Math.exp(-R.turn * dt));
    }
    const bob = r.phase === 'run' ? R.bob * Math.abs(Math.sin(t * R.bobHz)) : 0;
    m.position.set(bd.rx, r.y + bob, bd.rz);
    m.rotation.y = bd.heading;
    m.scale.setScalar(R.size);
  }
}
