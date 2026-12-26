import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';
import { Batch } from './batch.js?v=0da81a3';
import { catGeometry } from './ownerc.js?v=0da81a3';
import { wrapAt } from '../catwrap.js?v=0da81a3';
import { treeCat } from '../cattree.js?v=0da81a3';

const LEAD = '#f5a524';
const SEG = 24;
const DROP = { back: 0.35, down: 1.1 };
const ARCH = [1, 1.25, 0.85];

function coilGeometry() {
  const L = TUNE.wishCat.wrap.look, b = new Batch();
  for (let k = 0; k < 2; k++) b.add(new THREE.TorusGeometry(L.coilR, 0.022, 6, 18).rotateX(Math.PI / 2).translate(0, L.coilY + k * L.coilGap, 0), LEAD);
  const g = b.geometry();
  g.userData.one = b.parts[0].n;
  return g;
}

function arrowGeometry() {
  const L = TUNE.wishCat.wrap.look, r0 = L.arrowR - L.arrowW / 2, r1 = L.arrowR + L.arrowW / 2, y = 0.03, pos = [];
  const at = (a, r) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const end = L.arrowArc - L.head / L.arrowR;
  for (let i = 0; i < SEG; i++) {
    const a = end * i / SEG, b = end * (i + 1) / SEG;
    pos.push(...at(a, r0), ...at(b, r0), ...at(b, r1), ...at(a, r0), ...at(b, r1), ...at(a, r1));
  }
  const w = L.arrowW * 1.4;
  pos.push(...at(end, L.arrowR - w), ...at(L.arrowArc, L.arrowR), ...at(end, L.arrowR + w));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function makeCatWrap(group) {
  const L = TUNE.wishCat.wrap.look;
  const coils = new THREE.Mesh(coilGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const arrow = new THREE.Mesh(arrowGeometry(), new THREE.MeshBasicMaterial({ color: L.colour, transparent: true, opacity: L.opacity,
    depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  arrow.renderOrder = 2;
  const cat = new THREE.Mesh(catGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const cw = { coils, arrow, cat, catOff: 0 };
  [['catCoils', coils], ['catArrow', arrow], ['catTree', cat]].forEach(([name, m]) => { m.name = name; m.visible = false; m.castShadow = false; group.add(m); });
  cw.meshes = [coils, arrow, cat];
  return cw;
}

const show = (m, on) => { if (m.visible !== on) m.visible = on; return on; };

export function syncCatWrap(cw, game, dt, t) {
  if (!cw) return;
  const L = TUNE.wishCat.wrap.look;
  const w = !game.asPeanut ? wrapAt(game) : null;
  if (show(cw.coils, !!w)) {
    cw.coils.position.set(w.x, 0, w.z);
    cw.coils.geometry.setDrawRange(0, w.n > 1 ? Infinity : cw.coils.geometry.userData.one);
  }
  if (show(cw.arrow, !!w)) {
    const a = Math.atan2(w.oz - w.z, w.ox - w.x) + w.way * 0.25;
    cw.arrow.position.set(w.x, 0, w.z);
    cw.arrow.scale.set(1, 1, w.way);
    cw.arrow.rotation.y = -a;
    cw.arrow.material.opacity = L.opacity * (0.85 + 0.15 * Math.sin(t * L.pulse * Math.PI * 2));
  }
  const c = game.asPeanut ? treeCat(game) : null, d = game.dog, sit = TUNE.ownerDay.look.catSit;
  if (show(cw.cat, !!c)) {
    const off = c.state === 'off';
    cw.catOff = off ? cw.catOff + dt : 0;
    const k = off ? Math.min(1, cw.catOff / Math.max(1e-6, TUNE.wishCat.tree.drop)) : 0;
    const up = c.state === 'up', uz = up ? -0.18 : 0;
    cw.cat.position.set(c.x, c.y + sit - DROP.down * k * k, c.z + uz + DROP.back * k);
    cw.cat.rotation.y = c.state === 'run' && c.tree ? Math.atan2(c.tree.x - c.x, c.tree.z - c.z) : Math.atan2(d.x - cw.cat.position.x, d.z - cw.cat.position.z);
    const arched = up && c.hissed;
    cw.cat.scale.set(arched ? ARCH[0] : 1, arched ? ARCH[1] : 1, arched ? ARCH[2] : 1);
  } else cw.catOff = 0;
}
