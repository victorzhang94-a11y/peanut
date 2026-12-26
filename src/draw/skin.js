import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/GLTFLoader.js?v=dc17f8a';
import { popped } from './pop.js?v=dc17f8a';

const PREFIX = /^Bip001-/;
const FILES = new Map();

const IMAGES = parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'peanuts_day_images' }; };

export function loadRig(url) {
  const key = String(url);
  let file = FILES.get(key);
  if (!file) {
    file = fetch(key).then(r => { if (!r.ok) throw new Error(`${key}: ${r.status}`); return r.arrayBuffer(); });
    file.catch(() => FILES.delete(key));
    FILES.set(key, file);
  }
  return file.then(buf => new Promise((done, fail) => {
    new GLTFLoader().register(IMAGES).parse(buf, key.slice(0, key.lastIndexOf('/') + 1), g => {
      const bones = new Map();
      g.scene.traverse(o => { if (o.isBone) bones.set(o.name.replace(PREFIX, ''), o); });
      done({ scene: g.scene, bones, clips: g.animations });
    }, fail);
  }));
}

export function restOf(root) {
  const rest = new Map();
  root.traverse(o => { if (!o.isMesh) rest.set(o, { p: o.position.clone(), q: o.quaternion.clone() }); });
  return rest;
}

function poseAt(scene, clip, t) {
  for (const track of clip.tracks) {
    const dot = track.name.lastIndexOf('.'), node = scene.getObjectByName(track.name.slice(0, dot));
    const prop = node && node[track.name.slice(dot + 1)];
    if (prop && prop.fromArray) prop.fromArray(track.createInterpolant().evaluate(t));
  }
}

const jointAt = (model, path) => path.split('.').reduce((o, k) => o && o[k], model);

function turnTo(o, top, out, rest) {
  out.identity();
  for (; o && o !== top; o = o.parent) out.premultiply(rest && rest.has(o) ? rest.get(o).q : o.quaternion);
  return out;
}
const _s = new THREE.Vector3(1, 1, 1);
function placeTo(o, top, out, rest) {
  const m = _m2;
  out.identity();
  for (; o && o !== top; o = o.parent) {
    const r = rest && rest.has(o) ? rest.get(o) : null;
    out.premultiply(m.compose(r ? r.p : o.position, r ? r.q : o.quaternion, r ? _s : o.scale));
  }
  return out;
}
const _m2 = new THREE.Matrix4();

function mirror(bones, [left, right]) {
  for (const [name, l] of bones) {
    const r = name.startsWith(left) && bones.get(right + name.slice(left.length));
    if (!r) continue;
    r.quaternion.set(-l.quaternion.x, -l.quaternion.y, l.quaternion.z, l.quaternion.w);
    r.position.set(l.position.x, l.position.y, -l.position.z);
  }
}

export function bindRig(model, rig, MAP) {
  const root = model.root, rest = model.rest, scene = rig.scene;
  if (rig.clips.length && MAP.rest !== undefined) poseAt(scene, rig.clips[0], MAP.rest);
  if (MAP.mirror) mirror(rig.bones, MAP.mirror);
  if (MAP.scale) scene.scale.multiplyScalar(MAP.scale);

  const joints = new Map();
  const chains = MAP.chains.map(([path, ...links]) => {
    const j = jointAt(model, path);
    if (!j || !j.isObject3D) throw new Error(`bindRig: no joint ${path}`);
    if (!joints.has(j)) joints.set(j, { j, q0: turnTo(j, root, new THREE.Quaternion(), rest), q: new THREE.Quaternion() });
    let c = 0;
    const bones = links.map(([name, share]) => {
      const b = rig.bones.get(name);
      if (!b) throw new Error(`bindRig: no bone ${name}`);
      return { b, c: (c += share), q0: turnTo(b, root, new THREE.Quaternion()) };
    });
    return { j, bones };
  });
  const mapped = new Set(joints.keys());
  for (const ch of chains) {
    let p = ch.j.parent;
    while (p && p !== root && !mapped.has(p)) p = p.parent;
    ch.J = joints.get(ch.j); ch.P = p && p !== root ? joints.get(p) : null;
  }
  const pins = (MAP.pins || []).map(([path, name, at, turn]) => {
    const o = jointAt(model, path), b = rig.bones.get(name), old = model.skin && model.skin.pins.find(p => p.o === o);
    if (!o || !o.isObject3D) throw new Error(`bindRig: nothing to pin at ${path}`);
    if (!b) throw new Error(`bindRig: no bone ${name}`);
    const q = turn ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)) : old ? old.q
      : rest && rest.has(o) ? turnTo(o, root, new THREE.Quaternion(), rest) : new THREE.Quaternion();
    const want = new THREE.Matrix4().compose(new THREE.Vector3(...at), q, _s);
    const local = placeTo(b, root, new THREE.Matrix4()).invert().multiply(want);
    return { o, b, q, q0: b.quaternion.clone(), local };
  });
  const ch0 = chains.find(ch => ch.bones.some(e => e.b === rig.bones.get(MAP.move)));
  const mover = ch0 && rig.bones.get(MAP.move), end = ch0 && ch0.bones[ch0.bones.length - 1].b;
  const at = o => new THREE.Vector3().setFromMatrixPosition(placeTo(o, root, new THREE.Matrix4()));
  const skin = {
    scene, chains, joints: [...joints.values()], pins,
    move: mover && {
      b: mover, chain: ch0, end, p0: at(mover), e0: at(end),
      j0: placeTo(ch0.j, root, new THREE.Matrix4(), rest).invert(),
      up: placeTo(mover.parent, root, new THREE.Matrix4()).invert(),
    },
  };
  const was = model.skin;
  model.skin = skin;
  try { followJoints(model); } catch (e) { model.skin = was; throw e; }
  if (was) was.scene.removeFromParent();
  for (const b of model.boxes || []) b.visible = false;
  scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; o.material = lambert(o.material); } });
  for (const p of pins) {
    p.b.add(p.o);
    p.local.decompose(p.o.position, p.o.quaternion, p.o.scale);
  }
  root.add(scene);
}

function lambert(m) {
  const l = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, side: m.side, normalMap: m.normalMap,
    transparent: m.transparent, alphaTest: m.alphaTest, vertexColors: m.vertexColors, opacity: m.opacity });
  if (m.normalScale) l.normalScale.copy(m.normalScale);
  m.dispose();
  return popped(l, true);
}

const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _w = new THREE.Quaternion(), _a = new THREE.Vector3();
const _m = new THREE.Matrix4(), _T = new THREE.Matrix4(), _h = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3();
const ONE = new THREE.Quaternion();

function turnChain(ch, root) {
  const dP = ch.P ? ch.P.q : ONE;
  const d = _q.copy(dP).invert().multiply(ch.J.q);
  if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
  const angle = 2 * Math.acos(Math.min(1, d.w)), s = Math.sqrt(Math.max(0, 1 - d.w * d.w));
  if (s > 1e-6) _a.set(d.x / s, d.y / s, d.z / s); else _a.set(1, 0, 0);
  for (const e of ch.bones) {
    const want = _w.setFromAxisAngle(_a, angle * e.c).premultiply(dP).multiply(e.q0);
    e.b.quaternion.copy(turnTo(e.b.parent, root, _p).invert().multiply(want));
  }
}

function carry(mv, root) {
  const T = placeTo(mv.chain.j, root, _T).multiply(mv.j0);
  _h.copy(mv.p0).applyMatrix4(T);
  mv.b.position.copy(_h).applyMatrix4(mv.up);
  const want = _e.copy(mv.e0).applyMatrix4(T).sub(_h).normalize();
  const now = _f.setFromMatrixPosition(placeTo(mv.end, root, _m)).sub(_h).normalize();
  const fix = _w.setFromUnitVectors(now, want).multiply(turnTo(mv.b, root, _q));
  mv.b.quaternion.copy(turnTo(mv.b.parent, root, _p).invert().multiply(fix));
}

export function followJoints(model) {
  const k = model.skin;
  if (!k) return;
  const root = model.root;
  for (const J of k.joints) {
    turnTo(J.j, root, J.q);
    J.q.multiply(_q.copy(J.q0).invert());
  }
  for (const ch of k.chains) {
    turnChain(ch, root);
    if (k.move && ch === k.move.chain) carry(k.move, root);
  }
}
