import * as THREE from 'three';
import { TUNE } from '../tune.js?v=f075809';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler();
const C = new THREE.Color();
const PUDDLES = Object.values(TUNE.shower.puddles.n).reduce((a, b) => a + b, 0);
const WET = new THREE.Color('#3d4a52');
const RIM = new THREE.Color(TUNE.shower.look.rim[1]), SHEEN = new THREE.Color(TUNE.shower.look.sheen[1]);
const SKY = new THREE.Color(), GLINT = new THREE.Color(), E_UP = new THREE.Vector3(0, 1, 0);
const RUBBISH = ['#f4f1e6', '#e7c94a', '#9aa0a6', '#7a5b3a', '#c94b3a', '#5f9e5a', '#f4f1e6'];
const SAND = '#e2c98f', SOIL = '#5a3e28', GRASS = '#6f9a3c';
const LEAVES = ['#b8863f', '#9aa24c', '#7d5a30'], LEAF_PILE = '#9c7a3e', LEAF_FLAT = [1.7, 0.3, 1.2], PEG = 0.4;
const WHAT = { sock: { c: ['#f4f1e6', '#7d8fb3', '#d9534f'], s: [1.4, 1.6, 0.8] }, paper: { c: ['#fbfbf8'], s: [1.6, 0.3, 1.9] },
  biscuit: { c: ['#b9783a'], s: [0.6, 1.8, 0.5] } };
const lambert = (c, extra) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const decal = (c, opacity) => lambert(c, { transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

function inst(group, geo, mat, n, shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.count = 0; m.frustumCulled = false; m.castShadow = shadow;
  group.add(m);
  return m;
}

export function makeReact(group, game, bin = null) {
  const fx = game.fx, root = new THREE.Group();
  root.name = 'react';
  group.add(root);
  const r = {
    root,
    bits: inst(root, new THREE.BoxGeometry(0.16, 0.03, 0.12), lambert('#ffffff'), fx.bits.length, true),
    fluff: inst(root, new THREE.IcosahedronGeometry(0.06, 0), lambert('#fbfbf8'), fx.fluff.length, true),
    grains: inst(root, new THREE.BoxGeometry(0.04, 0.04, 0.04), lambert('#ffffff'), fx.grains.length),
    piles: inst(root, new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), lambert('#ffffff'), fx.piles.length),
    pits: inst(root, new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), decal('#2e2418', 0.85), fx.pits.length),
    flats: inst(root, new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), decal('#b9cf74', 0.8), fx.flats.length),
    crumbs: inst(root, new THREE.BoxGeometry(0.025, 0.015, 0.02), lambert('#b9783a'), fx.crumbs.length),
    scuffs: inst(root, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), decal('#6b5a45', 0.55), fx.scuffs.length),
    wets: inst(root, new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), decal('#ffffff', 0.3), (fx.wets || []).length + (2 + TUNE.lightPlay.puddles.glint.layers.length) * PUDDLES),
    bin, own: false, binAt: null,
  };
  const n = (fx.drops || []).length;
  r.cups = inst(root, new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10).rotateZ(Math.PI / 2), lambert('#ffffff'), n, true);
  r.spills = inst(root, new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), decal('#ffffff', 0.75), n);
  for (let i = 0; i < n; i++) { r.cups.setColorAt(i, C.set(CUP)); r.spills.setColorAt(i, C.set(COFFEE)); }
  r.phones = inst(root, new THREE.BoxGeometry(0.075, 0.012, 0.15), lambert('#23262c'), n, true);
  r.discs = inst(root, new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), lambert('#ff7f2a'), n, true);
  r.inst = [r.bits, r.fluff, r.grains, r.piles, r.pits, r.flats, r.crumbs, r.scuffs, r.wets, r.cups, r.spills, r.phones, r.discs];
  for (let i = 0; i < r.wets.instanceMatrix.count; i++) r.wets.setColorAt(i, WET);
  for (let i = 0; i < fx.bits.length; i++) r.bits.setColorAt(i, C.set(RUBBISH[i % RUBBISH.length]));
  for (let i = 0; i < fx.grains.length; i++) r.grains.setColorAt(i, C.set(SAND));
  for (let i = 0; i < fx.piles.length; i++) r.piles.setColorAt(i, C.set(SAND));
  if (!r.bin) {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.6, 0.32), lambert('#232426'));
    body.position.y = 0.3; g.add(body); g.visible = false;
    root.add(g); r.bin = g; r.own = true;
  }
  r.binHome = { x: r.bin.position.x, z: r.bin.position.z };
  r.inner = r.bin.children.length === 1 && r.bin.children[0].isGroup ? r.bin.children[0] : null;
  return r;
}

export function syncReact(r, game, t, dt, lit = null) {
  const fx = game.fx;
  const b = fx.bin;
  if (b.t >= 0) {
    if (r.own && !r.bin.visible) { r.bin.visible = true; r.bin.position.set(b.x, 0, b.z); r.binHome = { x: b.x, z: b.z }; }
    const k = Math.min(1, b.t / 0.42), a = Math.PI / 2 * (1 - Math.pow(1 - k, 3)) + (b.t > 0.42 ? 0.12 * Math.exp(-7 * (b.t - 0.42)) * Math.sin((b.t - 0.42) * 22) : 0);
    const roll = b.roll * Math.min(1, Math.max(0, (b.t - 0.3) / 0.6)) ** 0.6;
    r.bin.rotation.set(0, 0, 0);
    E.set(a, b.dir, 0, 'YXZ');
    r.bin.quaternion.setFromEuler(E);
    r.bin.position.set(r.binHome.x + Math.sin(b.dir) * (roll + 0.16 * Math.sin(a)), 0.16 * Math.sin(a), r.binHome.z + Math.cos(b.dir) * (roll + 0.16 * Math.sin(a)));
    r.tipped = true;
  } else if (r.tipped) {
    r.tipped = false;
    r.bin.quaternion.identity(); r.bin.position.set(r.binHome.x, 0, r.binHome.z);
    if (r.own) r.bin.visible = false;
  }
  let n = 0;
  for (const s of fx.bits) {
    if (!s.on) continue;
    const w = s.what ? WHAT[s.what] : null;
    Q.setFromAxisAngle(V.set(0, 1, 0), s.a); if (w) S.set(w.s[0], w.s[1], w.s[2]); else if (s.peg) S.set(PEG, 1.3, PEG); else S.set(1, 1, 1); V.set(s.x, 0.014, s.z);
    r.bits.setColorAt(n, C.set(w ? w.c[s.k % w.c.length] : RUBBISH[n % RUBBISH.length]));
    r.bits.setMatrixAt(n++, M.compose(V, Q, S));
  }
  done(r.bits, n, true);
  n = 0;
  Q.identity();
  for (const s of fx.fluff) {
    if (!s.on) continue;
    const k = s.rest ? 1 : 0.8 + 0.2 * Math.sin(t * 9 + n);
    S.set(k * 1.1, s.rest ? 0.6 : k, k); V.set(s.x, s.y, s.z);
    r.fluff.setMatrixAt(n++, M.compose(V, Q, S));
  }
  done(r.fluff, n);
  n = 0;
  for (let i = 0; i < fx.grains.length; i++) {
    const s = fx.grains[i];
    if (!s.on) continue;
    if (s.leaf) S.set(LEAF_FLAT[0], LEAF_FLAT[1], LEAF_FLAT[2]); else S.set(1, 1, 1);
    V.set(s.x, s.y, s.z);
    r.grains.setColorAt(n, C.set(s.leaf ? LEAVES[i % LEAVES.length] : s.soil ? SOIL : s.grass ? GRASS : SAND));
    r.grains.setMatrixAt(n++, M.compose(V, Q, S));
  }
  done(r.grains, n, true);
  n = 0;
  for (const s of fx.piles) {
    if (!s.on) continue;
    const rad = 0.12 + s.h * 1.6;
    S.set(rad, Math.max(0.005, s.h), rad); V.set(s.x, 0, s.z);
    r.piles.setColorAt(n, C.set(s.leaf ? LEAF_PILE : s.soil ? SOIL : SAND));
    r.piles.setMatrixAt(n++, M.compose(V, Q, S));
  }
  done(r.piles, n, true);
  n = 0;
  for (const s of fx.pits) {
    if (!s.on) continue;
    const rad = 0.1 + s.d * 1.2;
    S.set(rad, 1, rad * 0.85); V.set(s.x, 0.013, s.z);
    r.pits.setMatrixAt(n++, M.compose(V, Q, S));
  }
  done(r.pits, n);
  n = 0;
  for (const s of fx.flats) {
    if (!s.on) continue;
    const grow = Math.min(1, s.t / 0.35), pop = grow < 1 ? 1 + 0.25 * Math.sin(grow * Math.PI) : 1, fade = Math.min(1, Math.max(0, (TUNE.react.flatFor - s.t) / 12));
    Q.setFromAxisAngle(V.set(0, 1, 0), s.a); S.set(0.5 * pop * fade, 1, 0.95 * pop * fade); V.set(s.x, 0.011, s.z);
    r.flats.setMatrixAt(n++, M.compose(V, Q, S));
  }
  Q.identity();
  done(r.flats, n);
  n = 0;
  for (const s of fx.crumbs) {
    if (!s.on) continue;
    S.set(1, 1, 1); V.set(s.x, 0.008, s.z);
    r.crumbs.setMatrixAt(n++, M.compose(V, Q, S));
  }
  done(r.crumbs, n);
  n = 0;
  for (const s of fx.scuffs) {
    if (!s.on) continue;
    Q.setFromAxisAngle(V.set(0, 1, 0), s.a); S.set(0.07, 1, 0.42); V.set(s.x, 0.012, s.z);
    r.scuffs.setMatrixAt(n++, M.compose(V, Q, S));
  }
  Q.identity();
  done(r.scuffs, n);
  n = 0;
  for (const s of fx.wets || []) {
    if (!s.on) continue;
    const grow = Math.min(1, s.t / 0.25), fade = Math.min(1, Math.max(0, (TUNE.react.wetFor - s.t) / 20));
    Q.setFromAxisAngle(V.set(0, 1, 0), s.a);
    if (s.lie) S.set(0.2 * fade, 1, 0.42 * fade); else S.set(0.06 * s.r * 1.6 * grow * fade, 1, 0.05 * s.r * 1.6 * grow * fade);
    V.set(s.x, 0.009, s.z);
    r.wets.setColorAt(n, WET);
    r.wets.setMatrixAt(n++, M.compose(V, Q, S));
  }
  const pud = game.shower ? game.shower.puddles : null, L = TUNE.shower.look, PL = TUNE.lightPlay.puddles, G = PL.glint;
  const sheen = lit ? SKY.setRGB(lit.sky[0], lit.sky[1], lit.sky[2], THREE.SRGBColorSpace).multiplyScalar(PL.sky) : SHEEN;
  const sun = lit && lit.k > G.min && lit.sun[1] > 0.05 ? lit.sun : null;
  if (sun) GLINT.setRGB(lit.colour[0], lit.colour[1], lit.colour[2], THREE.SRGBColorSpace).multiplyScalar(G.gain);
  const far = sun ? lit.eye.y / sun[1] : 0, mx = sun ? lit.eye.x + far * sun[0] : 0, mz = sun ? lit.eye.z + far * sun[2] : 0;
  for (let i = 0; pud && i < pud.length && i < PUDDLES; i++) {
    const q = pud[i];
    if (!(q.k > 0)) continue;
    Q.setFromAxisAngle(V.set(0, 1, 0), i * 1.3);
    for (let j = 0; j < 2; j++) {
      const k = j ? L.sheen[0] : L.rim[0];
      S.set(q.r * q.k * L.stretch * k, 1, q.r * q.k * k);
      V.set(q.x, j ? 0.0085 : 0.008, q.z);
      r.wets.setColorAt(n, j ? sheen : RIM);
      r.wets.setMatrixAt(n++, M.compose(V, Q, S));
    }
    if (!sun) continue;
    const dx = mx - q.x, dz = mz - q.z, d = Math.hypot(dx, dz) || 1, rr = q.r * q.k;
    const g = Math.min(1, Math.max(0, 1 - (d - rr) / G.fall)), sz = G.size * rr * (0.55 + 0.45 * g) * (1 + G.twinkle * Math.sin(t * G.hz + i * 1.9));
    V.set(q.x + dx / d * rr * G.at, 0.009, q.z + dz / d * rr * G.at);
    Q.setFromAxisAngle(E_UP, Math.atan2(dx, dz));
    for (let j = 0; j < G.layers.length; j++) {
      S.set(sz * G.layers[j], 1, sz * G.layers[j] * G.long);
      r.wets.setColorAt(n, GLINT);
      r.wets.setMatrixAt(n++, M.compose(V, Q, S));
    }
  }
  Q.identity();
  done(r.wets, n, true);
  drops(r, fx, game.frisbee);
}

const SPILL = 0.6, SPILL_R = 0.26, MELT_R = 0.085, CONE = [1.1, 0.7], MOUTH = 0.09;
const CUP = '#f4f1ea', COFFEE = '#5a3a1e', WAFER = '#d9a35b', MELT = '#f3a6c0';
function drops(r, fx, F) {
  let c = 0, sp = 0, ph = 0, di = 0;
  for (const s of fx.drops || []) {
    if (!s.on) continue;
    Q.setFromAxisAngle(V.set(0, 1, 0), s.a);
    if (s.what === 'coffee' || s.what === 'icecream') {
      const ice = s.what === 'icecream';
      if (ice) { S.set(CONE[0], CONE[1], CONE[1]); V.set(s.x, 0.04 * CONE[1], s.z); } else { S.set(1, 1, 1); V.set(s.x, 0.04, s.z); }
      r.cups.setColorAt(c, C.set(ice ? WAFER : CUP));
      r.cups.setMatrixAt(c++, M.compose(V, Q, S));
      const k = (ice ? MELT_R : SPILL_R) * Math.min(1, (s.t || 0) / SPILL + 0.2);
      if (ice) { S.set(k, 1, k * 0.85); V.set(s.x - Math.cos(s.a) * MOUTH, 0.007, s.z + Math.sin(s.a) * MOUTH); }
      else { S.set(k, 1, k * 0.7); V.set(s.x + Math.sin(s.a) * 0.12, 0.007, s.z + Math.cos(s.a) * 0.12); }
      r.spills.setColorAt(sp, C.set(ice ? MELT : COFFEE));
      r.spills.setMatrixAt(sp++, M.compose(V, Q, S));
    } else if (s.what === 'phone') {
      S.set(1, 1, 1); V.set(s.x, 0.008, s.z);
      r.phones.setMatrixAt(ph++, M.compose(V, Q, S));
    } else {
      S.set(1, 1, 1); V.set(s.x, 0.012, s.z);
      r.discs.setMatrixAt(di++, M.compose(V, Q, S));
    }
  }
  if (F && F.state === 'air' && di < r.discs.instanceMatrix.count) {
    Q.identity(); S.set(1, 1, 1); V.set(F.x, F.y, F.z);
    r.discs.setMatrixAt(di++, M.compose(V, Q, S));
  }
  Q.identity();
  done(r.cups, c, true); done(r.spills, sp, true); done(r.phones, ph); done(r.discs, di);
}
function done(m, n, colours = false) {
  m.count = n;
  if (n) { m.instanceMatrix.needsUpdate = true; if (colours && m.instanceColor) m.instanceColor.needsUpdate = true; }
}
