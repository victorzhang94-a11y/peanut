import * as THREE from 'three';
import { followJoints } from './skin.js?v=f075809';
import { popped } from './pop.js?v=f075809';

const BLUE = '#35607a', DEEP = '#2b5069', CREAM = '#d8cfa8';
const MID = -0.015;
const SKIRT = [[0.53, -0.315, -0.5], [0.53, -0.285, -0.3], [0.53, -0.25, -0.15], [0.53, -0.21, 0], [0.53, -0.165, 0], [0.52, -0.12, 0], [0.52, -0.08, 0], [0.51, -0.045, 0]];
const BODICE = [[0.51, -0.05, 0], [0.5, -0.01, 0], [0.49, 0.035, 0.03], [0.485, 0.08, 0.08], [0.485, 0.125, 0.2], [0.495, 0.17, 0.42], [0.51, 0.21, 0.65], [0.522, 0.242, 0.82], [0.533, 0.266, 0.935]];
const N = 14;
const EASE = 0.013, FLARE = 0.012;
const HEM = [0.405, 0.385, 0.41];
const LEGS = [-0.1, -0.2];
const TRIM = 0.014, ROLL = 0.0125;
const SLEEVE = [0.44, 0.415, 0.385, 0.355, 0.325, 0.3], CUFF = 0.028;
const TRUNK = /^(Pelvis|Spine\d?|[LR]-(Clavicle|UpperArm|Thigh)|Neck)$/, ARM = { L: /^L-(UpperArm|Forearm|Clavicle)$/, R: /^R-(UpperArm|Forearm|Clavicle)$/ };

function skinOf(sk, root) {
  root.updateMatrixWorld(true); sk.skeleton.update();
  const inv = root.matrixWorld.clone().invert(), g = sk.geometry, n = g.attributes.position.count, v = new THREE.Vector3(), P = new Float32Array(n * 3), bone = [];
  const I = g.attributes.skinIndex, W = g.attributes.skinWeight;
  for (let i = 0; i < n; i++) {
    sk.getVertexPosition(i, v); v.applyMatrix4(sk.matrixWorld).applyMatrix4(inv); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z;
    let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > w) { w = W.getComponent(i, k); b = I.getComponent(i, k); }
    bone.push(sk.skeleton.bones[b].name.replace('Bip001-', ''));
  }
  return { P, bone, n, idx: Array.from(g.index.array), I, W, inv };
}
const some = (S, re) => { const out = []; for (let t = 0; t < S.idx.length; t += 3) if (re.test(S.bone[S.idx[t]]) || re.test(S.bone[S.idx[t + 1]]) || re.test(S.bone[S.idx[t + 2]])) out.push(S.idx[t], S.idx[t + 1], S.idx[t + 2]); return out; };
const _r = new THREE.Ray(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _h = new THREE.Vector3();
function reach(S, tris, o, d, most) {
  _r.origin.copy(o); _r.direction.copy(d); let far = 0; const P = S.P;
  for (let t = 0; t < tris.length; t += 3) {
    const a = 3 * tris[t], b = 3 * tris[t + 1], c = 3 * tris[t + 2];
    if (_r.intersectTriangle(_a.fromArray(P, a), _b.fromArray(P, b), _c.fromArray(P, c), false, _h)) { const l = _h.distanceTo(o); if (l > far && l <= most) far = l; }
  }
  return far;
}
const lerp = (a, b, t) => a + (b - a) * t;

export function cut(sk, root) {
  const S = skinOf(sk, root), trunk = some(S, TRUNK), pos = [], col = [], tris = [], c = new THREE.Color();
  const point = (p, colour) => { c.set(colour); pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const sheet = (rows, colour, closed = false) => {
    const at = rows.map(r => r.map(p => point(p, colour))), m = rows[0].length;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < m + (closed ? 1 : 0); j++) { const a = at[i][j], b = at[i][(j + 1) % m], d = at[i + 1][j], e = at[i + 1][(j + 1) % m]; tris.push(a, d, b, b, d, e); }
  };
  const O = new THREE.Vector3(), dir = new THREE.Vector3();
  const ring = ([y, z, tilt], n, all, x = MID, flat = false) => {
    O.set(x, y, z); const rs = [], ds = [], P = S.P, ny = flat ? 1 : Math.sin(tilt), nz = flat ? 0 : Math.cos(tilt), list = [];
    for (let t = 0; t < all.length; t += 3) {
      let lo = 1, hi = -1; for (let k = 0; k < 3; k++) { const q = 3 * all[t + k], d = (P[q + 1] - y) * ny + (P[q + 2] - z) * nz; lo = Math.min(lo, d); hi = Math.max(hi, d); }
      if (lo <= 1e-6 && hi >= -1e-6) list.push(all[t], all[t + 1], all[t + 2]);
    }
    for (let j = 0; j < n; j++) {
      const a = j / n * Math.PI * 2; if (flat) dir.set(Math.sin(a), 0, Math.cos(a)); else dir.set(Math.sin(a), Math.cos(a) * Math.cos(tilt), -Math.cos(a) * Math.sin(tilt));
      ds.push(dir.clone()); rs.push(reach(S, list, O, dir, 0.2));
    }
    for (let k = 0; k < 3; k++) { const was = rs.slice(); for (let j = 0; j < n; j++) rs[j] = Math.max(was[j], (was[(j + n - 1) % n] + was[(j + 1) % n]) / 2); }
    return { o: O.clone(), ds, rs };
  };
  const out = (R, j, more) => R.o.clone().addScaledVector(R.ds[j], R.rs[j] + more);
  const even = rows => { const was = rows.map(r => r.rs.slice()); for (let i = 1; i + 1 < rows.length; i++) for (let j = 0; j < rows[i].rs.length; j++) rows[i].rs[j] = Math.max(was[i][j] * 0.6 + (was[i - 1][j] + was[i + 1][j]) * 0.2, was[i][j] - 0.004); };

  const M = N * 2, bod = BODICE.map(r => ring(r, M, trunk)); even(bod);
  sheet(bod.map(R => R.ds.map((_, j) => out(R, j, EASE))), BLUE, true);
  const tube = (path, r, colour, closed, seg = 7) => {
    sheet((closed ? [...path, path[0]] : path).map(({ p, u, v, k = 1 }) => { const row = []; for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2; row.push(p.clone().addScaledVector(u, Math.cos(a) * r * k).addScaledVector(v, Math.sin(a) * r * k)); } return row; }), colour, true);
  };
  const around = (R, more, squash = 1) => R.ds.map((d, j) => ({ p: out(R, j, more), u: d, v: new THREE.Vector3().crossVectors(d, new THREE.Vector3(1, 0, 0).cross(R.ds[0])).cross(d).normalize().multiplyScalar(squash) }));
  const neck = bod[bod.length - 1], axis = new THREE.Vector3(1, 0, 0).cross(neck.ds[0]).normalize();
  tube(neck.ds.map((d, j) => ({ p: out(neck, j, EASE * 0.6), u: d, v: axis.clone().multiplyScalar(1.5) })), ROLL, CREAM, true);
  const front = Math.round(M / 2);
  sheet(bod.slice().reverse().map((R, i) => { const row = []; for (const q of [-0.55, 0.55]) { const s = front + 0.9 - i * 0.12 + q, j = Math.floor(s), f = s - j, p = out(R, j % M, EASE + 0.004).lerp(out(R, (j + 1) % M, EASE + 0.004), f); row.push(p); } return row; }), CREAM);

  const sk0 = SKIRT.map(r => ring(r, M, trunk)); even(sk0);
  const skirt = sk0.map((R, i) => {
    const t = i / (SKIRT.length - 1), hem = t < 0.5 ? lerp(HEM[0], HEM[1], t * 2) : lerp(HEM[1], HEM[2], t * 2 - 1), sides = [];
    for (const side of [1, -1]) {
      const line = [out(R, 0, EASE)]; let wide = 0;
      for (let j = 1; j <= N; j++) { const p = out(R, side > 0 ? j : M - j, EASE), w = Math.abs(p.x - MID); if (w < wide || p.y < hem) break; wide = w; line.push(p); }
      const last = line[line.length - 1], end = last.clone(); end.y = Math.min(hem, last.y - 0.02); end.x += side * FLARE; line.push(end);
      const L = [0]; for (let k = 1; k < line.length; k++) L.push(L[k - 1] + line[k].distanceTo(line[k - 1]));
      const row = []; for (let j = 0; j <= N; j++) { const s = L[L.length - 1] * j / N; let k = 1; while (k < L.length - 1 && L[k] < s) k++; row.push(line[k - 1].clone().lerp(line[k], (s - L[k - 1]) / Math.max(1e-6, L[k] - L[k - 1]))); }
      sides.push(row);
    }
    return [...sides[1].slice(1).reverse(), ...sides[0]];
  });
  const edge = (a, b) => { const d = b.clone().sub(a); return a.clone().addScaledVector(d, Math.min(1, TRIM / d.length())); };
  const last = skirt[0].length - 1, tail = skirt[0], in1 = tail.map((p, j) => edge(p, skirt[1][j]));
  sheet([tail, in1], CREAM); skirt[0] = in1;
  for (const [j, k] of [[0, 1], [last, last - 1]]) { const hem = skirt.map(r => r[j]); skirt.forEach(r => { r[j] = edge(r[j], r[k]); }); sheet(skirt.map((r, i) => [hem[i], r[j]]), CREAM); }
  sheet(skirt, BLUE);

  for (const side of ['L', 'R']) {
    const arm = some(S, ARM[side]), low = arm.filter(i => S.P[3 * i + 1] > 0.27 && S.P[3 * i + 1] < 0.36);
    const mid = k => { let a = 1e9, b = -1e9; for (const i of low) { a = Math.min(a, S.P[3 * i + k]); b = Math.max(b, S.P[3 * i + k]); } return (a + b) / 2; };
    const cx = mid(0), cz = mid(2), rows = SLEEVE.map(y => ring([y, cz, 0], 16, arm, cx, true));
    const most = Math.max(...rows[rows.length - 2].rs);
    for (const R of rows) for (let j = 0; j < 16; j++) R.rs[j] = Math.min(Math.max(R.rs[j], most * 0.7), most * 1.35);
    even(rows);
    for (let j = 0; j < 16; j++) rows[0].rs[j] = most * 0.55;
    sheet(rows.map((R, i) => R.ds.map((_, j) => out(R, j, EASE + i * 0.0015))), BLUE, true);
    const end = rows[rows.length - 1], over = EASE + 0.012, down = new THREE.Vector3(0, -1, 0);
    sheet([[0, 0], [0.002, 0.004], [CUFF, 0.003], [CUFF + 0.002, -0.004], [CUFF, -0.012]].map(([dy, more]) => end.ds.map((_, j) => out(end, j, over + more).addScaledVector(down, dy - CUFF / 2))), CREAM, true);
  }

  const waist = ring([0.51, -0.052, 0], M, trunk), X = new THREE.Vector3(0, 0, 1);
  tube(waist.ds.map((d, j) => ({ p: out(waist, j, EASE + 0.006), u: d, v: X.clone().multiplyScalar(1.35) })), 0.0095, CREAM, true);
  const knot = out(waist, 0, EASE + 0.016), way = (a, b, c2) => new THREE.Vector3(a, b, c2);
  const along = (pts, r) => tube(pts.map((p, i) => { const f = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), u = way(0, 1, 0).addScaledVector(f, -f.y).normalize(); return { p, u, v: new THREE.Vector3().crossVectors(f, u), k: i === 0 || i === pts.length - 1 ? 0.6 : 1 }; }), r, CREAM, false, 6);
  for (const s of [1, -1]) {
    const loop = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, r = 0.052 * Math.sin(a / 2); loop.push(knot.clone().add(way(s * (r * 1.05), 0.004 + 0.012 * Math.sin(a / 2) - 0.35 * r, 0.6 * r * Math.sin(a)))); }
    along(loop, 0.0075);
    const tail = []; for (let i = 0; i <= 6; i++) { const t = i / 6, j = Math.round(s > 0 ? t * 4 : (M - t * 4) % M) % M, on = out(waist, j, EASE + 0.013); on.z -= 0.012 + t * 0.055; on.y += 0.004; tail.push(on); }
    along(tail, 0.0065);
  }
  along([knot.clone().add(way(0, 0.004, -0.013)), knot.clone().add(way(0, 0.008, 0)), knot.clone().add(way(0, 0.004, 0.013))], 0.014);

  const n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), near = new Map(), use = []; for (let i = 0; i < S.n; i++) if (TRUNK.test(S.bone[i]) || /Forearm/.test(S.bone[i])) use.push(i);
  const bones = sk.skeleton.bones, thigh = bones.map(b => /Thigh/.test(b.name)), mats = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(S.inv, b.matrixWorld).multiply(sk.skeleton.boneInverses[i])), bind = sk.bindMatrix.clone().invert();
  const K = 10, bd = new Float32Array(K), bi = new Int32Array(K), nor = new Float32Array(n * 3), mix = new THREE.Matrix4(), v = new THREE.Vector3(), w3 = new THREE.Matrix3(), nv = new THREE.Vector3();
  const flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); flat.setIndex(tris); flat.computeVertexNormals();
  for (let i = 0; i < n; i++) {
    const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2]; bd.fill(1e9);
    for (const q of use) { const d = (S.P[3 * q] - x) ** 2 + (S.P[3 * q + 1] - y) ** 2 + (S.P[3 * q + 2] - z) ** 2; if (d >= bd[K - 1]) continue; let k = K - 1; while (k > 0 && bd[k - 1] > d) { bd[k] = bd[k - 1]; bi[k] = bi[k - 1]; k--; } bd[k] = d; bi[k] = q; }
    near.clear();
    const swing = Math.max(0, Math.min(1, (LEGS[0] - z) / (LEGS[0] - LEGS[1])));
    for (let k = 0; k < K; k++) { const w = 1 / (bd[k] + 4e-4); for (let e = 0; e < 4; e++) { const b = S.I.getComponent(bi[k], e), q = S.W.getComponent(bi[k], e) * w * (thigh[b] ? swing : 1); if (q > 0) near.set(b, (near.get(b) || 0) + q); } }
    const top = [...near].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((s, q) => s + q[1], 0);
    mix.elements.fill(0);
    top.forEach(([b, w], k) => { si[4 * i + k] = b; sw[4 * i + k] = w / sum; const e = mats[b].elements; for (let q = 0; q < 16; q++) mix.elements[q] += e[q] * w / sum; });
    mix.invert(); v.set(x, y, z).applyMatrix4(mix).applyMatrix4(bind); pos[3 * i] = v.x; pos[3 * i + 1] = v.y; pos[3 * i + 2] = v.z;
    nv.fromBufferAttribute(flat.attributes.normal, i).applyMatrix3(w3.setFromMatrix4(mix)).applyMatrix3(w3.setFromMatrix4(bind)).normalize(); nv.toArray(nor, 3 * i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(tris);

  const hid = new Uint8Array(S.n), nk = neck.o.clone().addScaledVector(axis, -0.02);
  for (let i = 0; i < S.n; i++) {
    const x = S.P[3 * i], y = S.P[3 * i + 1], z = S.P[3 * i + 2], b = S.bone[i]; if (!TRUNK.test(b)) continue;
    if ((x - nk.x) * axis.x + (y - nk.y) * axis.y + (z - nk.z) * axis.z > 0) continue;
    if (z > -0.03) hid[i] = /UpperArm/.test(b) ? (y > 0.32 ? 1 : 0) : 1;
    else if (/Thigh/.test(b)) hid[i] = Math.abs(x - MID) > 0.07 && y > 0.425 && z > -0.28 ? 1 : 0;
    else if (z > -0.24) hid[i] = y > (Math.abs(x - MID) > 0.05 ? 0.45 : 0.5) ? 1 : 0;
  }
  const kept = []; for (let t = 0; t < S.idx.length; t += 3) if (!(hid[S.idx[t]] && hid[S.idx[t + 1]] && hid[S.idx[t + 2]])) kept.push(S.idx[t], S.idx[t + 1], S.idx[t + 2]);
  return { geometry: g, under: new THREE.BufferAttribute(new (S.n > 65535 ? Uint32Array : Uint16Array)(kept), 1) };
}

let CLOTH = null;
function make(model) {
  let sk = null; model.skin.scene.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; });
  const now = [...model.rest.keys()].map(o => [o, o.position.clone(), o.rotation.clone()]);
  for (const [o, r] of model.rest) { o.position.copy(r.p); o.quaternion.copy(r.q); }
  followJoints(model);
  const { geometry, under } = cut(sk, model.root);
  for (const [o, p, r] of now) { o.position.copy(p); o.rotation.copy(r); }
  followJoints(model);
  const m = new THREE.SkinnedMesh(geometry, CLOTH || (CLOTH = popped(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
  m.name = 'dogGown'; m.castShadow = true; m.frustumCulled = false;
  m.position.copy(sk.position); m.quaternion.copy(sk.quaternion); m.scale.copy(sk.scale);
  sk.parent.add(m); m.updateMatrixWorld(true); m.bind(sk.skeleton, sk.bindMatrix);
  return { mesh: m, skin: sk, whole: sk.geometry.index, under, of: model.skin };
}
export function readyGown(model) { if (model.skin && !(model.robe && model.robe.of === model.skin)) { model.robe = make(model); model.robe.mesh.visible = false; } }
export function robeDog(model, on) {
  let R = model.robe;
  if (on && model.skin && (!R || R.of !== model.skin)) R = model.robe = make(model);
  on = !!on && !!R && R.of === model.skin;
  if (!R || !!model.robed === on) return;
  model.robed = on;
  R.mesh.visible = on;
  R.skin.geometry.setIndex(on ? R.under : R.whole);
  const mud = model.dirt && model.dirt.children[0];
  if (mud) { mud.scale.set(on ? 1.2 : 1, 1, 1); mud.position.y = on ? EASE + 0.006 : 0; }
}
