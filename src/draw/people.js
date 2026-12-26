import * as THREE from 'three';
import { ease } from '../ease.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';
import { makePerson, posePerson } from './person.js?v=f075809';
import { drawnBy } from './parts.js?v=f075809';
import { popCopy } from './pop.js?v=f075809';
import { discInHand } from './ballplay.js?v=f075809';
import { TOOL_PROPS } from './dodgylooks.js?v=f075809';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js?v=f075809';

const STARS = 5, RING = 0.22, SIZE = 0.08, SPIN = 3.2, RATE = 6;
const SHOWN = 0.02, GROW = 3;
const OVER = 0.05, LYING = 0.3;

const STAR_GEO = (() => {
  const parts = [];
  for (let n = 0; n < STARS; n++) {
    const shape = new THREE.Shape(), a = n / STARS * Math.PI * 2, size = SIZE;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? size * 0.45 : size, t = i / 10 * Math.PI * 2;
      if (i) shape.lineTo(Math.sin(t) * r, Math.cos(t) * r); else shape.moveTo(0, r);
    }
    parts.push(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(Math.sin(a) * RING, 0.05 + 0.03 * Math.sin(3 * a), Math.cos(a) * RING));
  }
  const pos = [];
  for (const g of parts) { const p = g.toNonIndexed().attributes.position.array; for (let i = 0; i < p.length; i++) pos.push(p[i]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
})();
const STAR_MAT = new THREE.MeshBasicMaterial({ color: '#ffd84a', side: THREE.DoubleSide });

export function makeStars() {
  const st = new THREE.Mesh(STAR_GEO, STAR_MAT);
  st.name = 'stars';
  st.visible = false;
  return st;
}
export function poseStars(st, model, dizzy, h, lie, dt) {
  model.dizzy = ease(model.dizzy || 0, dizzy || 0, RATE, dt);
  st.visible = model.dizzy > SHOWN;
  if (!st.visible) return;
  st.position.set(0, (h + OVER) * (1 - lie) + LYING * lie, -h * lie);
  st.rotation.y = (st.rotation.y + SPIN * dt) % (Math.PI * 2);
  st.scale.setScalar(Math.min(1, model.dizzy * GROW));
}

export function syncPeople(view, game, dt) {
  const all = view.people || (view.people = new Map()), cast = game.cast || [];
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    let model = all.get(p);
    if (!model) {
      model = makePerson(p.look, p.dress || null, p.dress ? Object.values(p.dress).join('') : '');
      model.stars = makeStars();
      model.root.add(model.stars);
      model.dizzy = 0;
      view.group.add(model.root);
      all.set(p, model);
    }
    posePerson(model, p, dt);
    poseStars(model.stars, model, p.dizzy, model.height, model.pose.lie, dt);
    if (p.carry || p.tool || model.prop) carried(model, p.carry || p.tool);
    if (model.prop && p.carry === 'frisbee') discInHand(model);
    if (model.prop && p.seated) upright(model);
    if (p.muddy || model.mud) mud(model, !!p.muddy, dt);
    drawnBy.set(p, model);
  }
  if (all.size > cast.length) {
    for (const [p, model] of all) {
      if (cast.includes(p)) continue;
      if (model.mud) model.mud.mat.dispose();
      model.root.removeFromParent();
      all.delete(p);
    }
  }
}

const MUD = new THREE.Color();
export function mud(model, on, dt, tint = TUNE.asPeanut.uproar.wreck.mudTint, share = TUNE.asPeanut.uproar.wreck.mudShare) {
  const W = TUNE.asPeanut.uproar.wreck;
  if (!model.mud) {
    const meshes = [model.hips, ...(model.legs || []), ...(model.shins || [])].map(j => j && j.children.find(o => o.isMesh)).filter(Boolean);
    if (!meshes.length) return;
    const base = meshes.map(m => m.material), mat = popCopy(base[0].clone(), base[0]);
    for (const m of meshes) m.material = mat;
    model.mud = { meshes, base, mat, colour: base[0].color.clone(), k: 0 };
  }
  const m = model.mud;
  m.k = ease(m.k, on ? 1 : 0, W.mudEase, dt);
  if (!on && m.k < 1e-3) {
    m.meshes.forEach((q, i) => { q.material = m.base[i]; });
    m.mat.dispose(); model.mud = null;
    return;
  }
  m.mat.color.copy(m.colour).lerp(MUD.set(tint), m.k * share);
}

const PROPS = {
  coffee: () => {
    const g = new THREE.Group(), cup = new THREE.Mesh(CUP, CUP_MAT), lid = new THREE.Mesh(LID, LID_MAT);
    lid.position.y = 0.06; g.add(cup, lid); return g;
  },
  phone: () => new THREE.Mesh(PHONE, PHONE_MAT),
  frisbee: () => { const m = new THREE.Mesh(DISC, DISC_MAT); m.rotation.z = Math.PI / 2; m.position.x = 0.06; return m; },
  icecream: () => new THREE.Mesh(ICE, ICE_MAT),
  ...TOOL_PROPS,
};
const CUP = new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), LID = new THREE.CylinderGeometry(0.043, 0.043, 0.014, 10);
const PHONE = new THREE.BoxGeometry(0.075, 0.15, 0.012), DISC = new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16);
const CUP_MAT = new THREE.MeshLambertMaterial({ color: '#f4f1ea' }), LID_MAT = new THREE.MeshLambertMaterial({ color: '#6b4a2e' });
const PHONE_MAT = new THREE.MeshLambertMaterial({ color: '#23262c' }), DISC_MAT = new THREE.MeshLambertMaterial({ color: '#ff7f2a' });
const ICE = (() => {
  const paint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, v = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v[i * 3] = k.r; v[i * 3 + 1] = k.g; v[i * 3 + 2] = k.b; }
    g.setAttribute('color', new THREE.BufferAttribute(v, 3)); return g; };
  return mergeGeometries([paint(new THREE.ConeGeometry(0.032, 0.1, 10).rotateX(Math.PI), '#d9a35b'),
    paint(new THREE.SphereGeometry(0.038, 10, 7).translate(0, 0.06, 0), '#f3a6c0')]);
})();
const ICE_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const IN_HAND = -0.07;
function carried(model, what) {
  if (model.propWhat === what) return;
  if (model.prop) model.prop.removeFromParent();
  model.prop = null; model.propWhat = what || null;
  if (!what || !PROPS[what] || !model.hand) return;
  model.prop = PROPS[what]();
  model.prop.position.y += IN_HAND;
  model.hand.add(model.prop);
}

const _up = new THREE.Quaternion();
function upright(model) {
  _up.identity();
  for (let o = model.hand; o && o !== model.root; o = o.parent) _up.premultiply(o.quaternion);
  model.prop.quaternion.copy(_up).invert();
}

const TOP = new THREE.Vector3();
export function poseOwnerStars(st, model, owner, dt) {
  const sat = owner.couch === 'lie' && !!owner.ground;
  if (!sat) { poseStars(st, model, owner.dizzy, model.height, model.pose.lie, dt); return; }
  model.root.updateMatrixWorld(true);
  model.root.worldToLocal(model.top.getWorldPosition(TOP));
  poseStars(st, model, Math.max(owner.dizzy || 0, owner.lieT || 0), TOP.y, 0, dt);
  st.position.x = TOP.x; st.position.z = TOP.z;
}
