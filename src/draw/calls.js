import * as THREE from 'three';
import { ease } from '../ease.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';
import { birdWalk, walkReach, walkBlend } from '../birdwalk.js?v=e8f617c';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const COL = new THREE.Color(), E = new THREE.Euler();
const mats = new Map();
const mat = (c, extra) => {
  const k = c + (extra ? JSON.stringify(extra) : '');
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, ...extra }));
  return mats.get(k);
};
const decal = (c, opacity) => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
const box = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const ball = (r, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
const wheel = (r, c, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.07, 14).rotateZ(Math.PI / 2), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };
function inst(group, geo, material, n, shadow = false) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, n));
  m.count = 0; m.frustumCulled = false; m.castShadow = shadow;
  group.add(m);
  return m;
}
const done = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; };

const DROPS = 12, JETS = 2, ARC = 0.9;
const SHAGGY = 2.3, TRIMMED = 1.95;
const HEDGE_N = 16;
const CLIPS = 3;
const LETTERBOX_TOP = 0.5;
const LETTERS = ['#ffffff', '#9ec8f0', '#ffffff', '#f4a9b8'], TORN = 0.55, FLUTTER = 9;
const FEATHER = [0.13, 0.035];

const WALK = { dx: 0, dz: 0, y: 0, a: 0, peck: 0 };
const FLOOD_AT = [[0.9, 0.5], [-0.8, 0.7], [0.15, -1.0]], FLOOD_FROM = 9, FLOOD_UP = 5;

export function makeCalls(group, game) {
  const calls = game.calls, root = new THREE.Group();
  root.name = 'calls';
  group.add(root);
  const C = TUNE.calls, spots = calls.spots;
  const heads = calls.heads.map(h => {
    const head = box(0.1, 0.07, 0.1, '#3d4246', h.x, 0.035, h.z);
    const wet = new THREE.Mesh(new THREE.CircleGeometry(C.reach, 24).rotateX(-Math.PI / 2), decal('#2f5a22', 0));
    wet.position.set(h.x, 0.018, h.z); wet.visible = false; wet.receiveShadow = true;
    root.add(head, wet);
    return { head, wet };
  });
  const spray = inst(root, new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshLambertMaterial({ color: '#e4f4ff', emissive: '#6f8fa6', transparent: true, opacity: 0.9 }),
    calls.heads.length * JETS * DROPS * 2);
  const cat = new THREE.Group(), body = box(0.12, 0.12, 0.3, '#e08a3c', 0, 0.1, 0), tail = new THREE.Group();
  cat.add(body, ball(0.075, '#e08a3c', 0, 0.2, 0.17), box(0.03, 0.05, 0.02, '#e08a3c', -0.035, 0.27, 0.17), box(0.03, 0.05, 0.02, '#e08a3c', 0.035, 0.27, 0.17));
  tail.add(box(0.03, 0.03, 0.25, '#c9742c', 0, 0, -0.12));
  tail.position.set(0, 0.14, -0.15);
  cat.add(tail);
  cat.visible = false;
  root.add(cat);
  const catPrints = inst(root, new THREE.CircleGeometry(0.025, 8).rotateX(-Math.PI / 2), decal('#5a4636', 0.8), C.catPrints);
  const birds = [];
  for (let i = 0; i < C.magpieN; i++) {
    const g = new THREE.Group(), wing = box(0.26, 0.02, 0.08, '#151515', 0, 0.09, 0);
    g.add(box(0.09, 0.08, 0.2, '#151515', 0, 0.07, 0), box(0.07, 0.04, 0.1, '#f4f4f4', 0, 0.06, -0.02), ball(0.045, '#151515', 0, 0.12, 0.1),
      box(0.05, 0.02, 0.14, '#151515', 0, 0.08, -0.15), wing);
    g.userData.wing = wing; g.visible = false;
    root.add(g); birds.push(g);
  }
  const prints = inst(root, new THREE.PlaneGeometry(0.05, 0.06).rotateX(-Math.PI / 2), decal('#4d5a33', 0.75), calls.prints.length);
  const nMail = calls.mail ? calls.mail.letters.length : 0;
  const feathers = inst(root, new THREE.BoxGeometry(0.13, 0.006, 0.035), new THREE.MeshLambertMaterial({ color: '#ffffff' }), calls.feathers.length + nMail);
  for (let i = 0; i < calls.feathers.length; i++) feathers.setColorAt(i, COL.set(i % 3 ? '#151515' : '#f2f2f2'));
  for (let i = 0; i < nMail; i++) feathers.setColorAt(calls.feathers.length + i, COL.set(LETTERS[i % LETTERS.length]));
  const bike = new THREE.Group();
  bike.add(wheel(0.26, '#1c1c1e', 0, 0.26, 0.55), wheel(0.26, '#1c1c1e', 0, 0.26, -0.5), box(0.14, 0.2, 0.95, '#c8202a', 0, 0.48, 0),
    box(0.22, 0.08, 0.4, '#151515', 0, 0.62, -0.12), box(0.5, 0.04, 0.04, '#2b2b2b', 0, 0.92, 0.5), box(0.06, 0.4, 0.06, '#2b2b2b', 0, 0.72, 0.55),
    box(0.32, 0.18, 0.26, '#d8d2c2', 0, 0.62, 0.7), box(0.1, 0.24, 0.32, '#c8202a', 0.17, 0.5, -0.45), box(0.1, 0.24, 0.32, '#c8202a', -0.17, 0.5, -0.45));
  bike.visible = false;
  root.add(bike);
  const letter = game.world.things.find(t => t.id === 'letterbox'), front = game.doors.find(d => d.manual && d.exitTo === 'frontyard');
  const post = box(0.2, 0.12, 0.012, '#f6f3ea', letter.x + 0.04, LETTERBOX_TOP, letter.z);
  post.rotation.z = 0.12; post.visible = false;
  const card = box(0.1, 0.16, 0.01, '#f2c230', front.cx + 0.32, 1.05, front.cz - 0.05);
  card.visible = false;
  const parcel = box(0.34, 0.24, 0.26, '#b98d5a', 0, 0.12, 0);
  parcel.visible = false;
  root.add(post, card, parcel);
  const scooter = new THREE.Group();
  scooter.add(box(0.14, 0.03, 0.62, '#2aa198', 0, 0.06, 0), wheel(0.05, '#222', 0, 0.05, 0.28), wheel(0.05, '#222', 0, 0.05, -0.28));
  const stem = box(0.03, 0.03, 0.7, '#c9cdd1', 0.05, 0.05, 0.62);
  scooter.add(stem, box(0.36, 0.03, 0.03, '#1c1c1e', 0.05, 0.05, 0.96));
  scooter.visible = false;
  root.add(scooter);
  const H = calls.hedge, seg = (H.z1 - H.z0) / HEDGE_N, hs = new Float32Array(HEDGE_N).fill(SHAGGY);
  const hedge = inst(root, new THREE.BoxGeometry(H.x1 - H.x0, 1, seg * 1.02), mat('#3f6b2e'), HEDGE_N, true);
  for (let i = 0; i < HEDGE_N; i++) hedgeAt(hedge, i, H, seg, SHAGGY);
  done(hedge, HEDGE_N);
  const clips = inst(root, new THREE.BoxGeometry(0.06, 0.02, 0.04), mat('#5d8a3c'), HEDGE_N * CLIPS);
  return { root, heads, spray, cat, tail, catPrints, birds, prints, feathers, bike, post, card, parcel, scooter, hedge, clips, seg, H, hs,
    wetK: calls.heads.map(() => 0), shownClips: -1, nPrints: -1, nFeathers: -1, mailKey: '' };
}

export function syncCalls(d, game, t, dt) {
  const calls = game.calls;
  if (!calls) return;
  const C = TUNE.calls, L = calls.list;
  let n = 0;
  for (let i = 0; i < calls.heads.length; i++) {
    const h = calls.heads[i], w = d.heads[i].wet;
    w.visible = h.wet > 0.01;
    w.material.opacity = 0.5 * h.wet;
    if (!L.sprinklers.on) continue;
    for (let j = 0; j < JETS; j++) {
      const a = h.a + j * Math.PI;
      for (let k = 1; k <= DROPS; k++) for (let f = 0; f < 2; f++) {
        const u = k / DROPS, r = C.reach * u * (0.96 + 0.04 * Math.sin(t * 9 + k)), b = a - u * 0.25 + (f - 0.5) * 0.12 * u;
        V.set(h.x + Math.sin(b) * r, 0.08 + 4 * ARC * u * (1 - u), h.z + Math.cos(b) * r);
        S.setScalar(1 - 0.45 * u);
        d.spray.setMatrixAt(n++, M.compose(V, Q.identity(), S));
      }
    }
  }
  done(d.spray, n);
  const cat = L.cat;
  d.cat.visible = cat.on && Number.isFinite(cat.x);
  if (d.cat.visible) {
    const sit = cat.phase === 'sit', arch = cat.phase === 'hiss';
    d.cat.position.set(cat.x, (cat.y || TUNE.fence.h + TUNE.fence.cap) - (sit ? 0.04 : 0), cat.z);
    d.cat.rotation.y = arch ? Math.PI : cat.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    d.cat.scale.set(1, arch ? 1.35 : sit ? 0.85 : 1, 1);
    d.tail.rotation.x = arch ? -1.1 : sit ? 0.5 : -0.3;
    d.tail.rotation.y = (sit ? 0.5 : 0.25) * Math.sin(t * (sit ? 2.2 : 5));
  }
  if (calls.catPrints.length !== d.nPrints) {
    d.nPrints = calls.catPrints.length;
    for (let i = 0; i < d.nPrints; i++) {
      const p = calls.catPrints[i];
      d.catPrints.setMatrixAt(i, M.compose(V.set(p.x, TUNE.fence.h + TUNE.fence.cap + 0.002, p.z + (i % 2 ? 0.01 : -0.01)), Q.identity(), S.setScalar(1)));
    }
    done(d.catPrints, d.nPrints);
  }
  const mag = L.magpies, flying = mag.phase === 'fly', her = game.asPeanut, flood = !mag.on && her && her.chaos ? her.chaos.flood : null;
  for (let i = 0; i < d.birds.length; i++) {
    const g = d.birds[i], b = mag.birds && mag.birds[i];
    g.visible = !!mag.on && !!b;
    if (!g.visible) { if (flood) floodBird(g, i, flood, game, t, dt); continue; }
    const air = flying || b.k >= 0;
    const wk = g.userData.wk = walkBlend(g.userData.wk === undefined ? (air ? 0 : 1) : g.userData.wk, !air, dt);
    const w = birdWalk(t, i, WALK);
    if (wk > 0) {
      const k = walkReach(game.solidRects, b.x, b.z) * wk;
      g.position.set(b.x + w.dx * k, b.y + w.y * wk, b.z + w.dz * k);
    } else g.position.set(b.x, b.y, b.z);
    if (air) { g.rotation.y = b.a + (flying ? 0 : 0.3 * Math.sin(t * 0.8 + i)); g.rotation.x = 0; }
    else { g.rotation.y = WALK.a; g.rotation.x = TUNE.birds.walk.tilt * WALK.peck; }
    g.userData.wing.scale.x = flying ? 0.6 + 0.6 * Math.abs(Math.sin(t * 18 + i)) : 0.45;
  }
  n = 0;
  for (const p of calls.prints) {
    if (!p.on) continue;
    const fade = Math.min(1, (C.printFor - p.t) / (C.printFor * 0.2));
    Q.setFromAxisAngle(UP, p.a);
    d.prints.setMatrixAt(n++, M.compose(V.set(p.x, 0.015, p.z), Q, S.set(fade, 1, fade)));
  }
  done(d.prints, n);
  const mail = calls.mail, mailKey = mail ? mailState(mail) : '';
  if (calls.n.feathers !== d.nFeathers || mailKey !== d.mailKey || (mail && mail.letters.some(l => l.k < 1))) {
    d.nFeathers = calls.n.feathers; d.mailKey = mailKey;
    n = 0;
    for (const f of calls.feathers) {
      if (!f.on) continue;
      Q.setFromAxisAngle(UP, f.a);
      d.feathers.setMatrixAt(n++, M.compose(V.set(f.x, 0.012, f.z), Q, S.setScalar(1)));
    }
    if (mail) {
      const base = calls.feathers.length, Mt = C.mail, sx = Mt.size[0] / FEATHER[0], sz = Mt.size[1] / FEATHER[1];
      for (; n < base; n++) d.feathers.setMatrixAt(n, M.compose(V.set(0, -1, 0), Q.identity(), S.setScalar(0)));
      for (const l of mail.letters) {
        const shown = l.state === 'lying' || l.state === 'next' || l.state === 'torn';
        if (!shown) { d.feathers.setMatrixAt(n++, M.compose(V.set(0, -1, 0), Q.identity(), S.setScalar(0))); continue; }
        const air = l.k < 1, y = air ? 0.02 + Mt.hop * Math.sin(Math.PI * l.k) : 0.012, k = l.state === 'torn' ? TORN : 1;
        const turn = l.a + (air ? FLUTTER * l.k * C.mail.blowFor : 0);
        Q.setFromEuler(E.set(air ? 0.5 * Math.sin(t * 11 + l.i) : l.state === 'torn' ? 0.25 : 0, turn, air ? 0.4 * Math.cos(t * 9 + l.i) : 0));
        d.feathers.setMatrixAt(n++, M.compose(V.set(l.x, y, l.z), Q, S.set(sx * k, 1, sz * k)));
      }
    }
    done(d.feathers, n);
    if (d.feathers.instanceColor) d.feathers.instanceColor.needsUpdate = true;
  }
  const pp = L.postie.on ? L.postie.p : null;
  d.bike.visible = !!pp && game.cast.includes(pp);
  if (d.bike.visible) {
    d.bike.position.set(pp.x, 0, pp.z); d.bike.rotation.y = pp.heading;
    const q = pp.cue, wob = q && q.kind === 'windmill' && q.t < q.dur;
    d.bike.rotation.z = wob ? 0.16 * Math.sin(q.t * 14) : 0;
  }
  d.post.visible = !!calls.post;
  d.card.visible = !!calls.missed;
  const P = game.asPeanut, inside = !!(P && P.bigDay && game.daily && game.daily.event === 'parcel');
  d.parcel.visible = !!calls.parcel && !inside;
  if (d.parcel.visible) d.parcel.position.set(calls.parcel.x, 0.12, calls.parcel.z);
  const sc = calls.scooter;
  d.scooter.visible = !!sc;
  if (sc) { d.scooter.position.set(sc.x, 0, sc.z); d.scooter.rotation.y = sc.a; }
  const H = calls.hedge, at = H.done * HEDGE_N;
  let moved = false;
  for (let i = 0; i < HEDGE_N; i++) {
    const want = i + 0.5 <= at ? TRIMMED : SHAGGY, h = d.hs[i];
    if (Math.abs(h - want) < 1e-4) continue;
    d.hs[i] = Math.abs(want - h) < 0.002 ? want : ease(h, want, 3, dt);
    hedgeAt(d.hedge, i, H, d.seg, d.hs[i]);
    moved = true;
  }
  if (moved) d.hedge.instanceMatrix.needsUpdate = true;
  const cut = Math.min(HEDGE_N, Math.floor(at + 0.5));
  if (cut !== d.shownClips) {
    d.shownClips = cut;
    n = 0;
    for (let i = 0; i < cut; i++) for (let k = 0; k < CLIPS; k++) {
      const z = H.z0 + d.seg * (i + (k + 0.5) / CLIPS), x = H.x1 + 0.12 + 0.18 * ((i * 7 + k * 3) % 5) / 5;
      Q.setFromAxisAngle(UP, i * 1.7 + k);
      d.clips.setMatrixAt(n++, M.compose(V.set(x, 0.012, z), Q, S.setScalar(1)));
    }
    done(d.clips, n);
  }
}

function floodBird(g, i, f, game, t, dt) {
  const k = Math.min(1, f.t / TUNE.asPeanut.uproar.wreck.floodIn), e = 1 - (1 - k) * (1 - k), at = FLOOD_AT[i % FLOOD_AT.length], ox = at[0], oz = at[1];
  const a = Math.atan2(ox, oz), far = FLOOD_FROM * (1 - e), x = f.x + ox + Math.sin(a) * far, z = f.z + oz + Math.cos(a) * far, air = k < 1;
  g.visible = true;
  const wk = g.userData.wk = walkBlend(g.userData.wk === undefined ? (air ? 0 : 1) : g.userData.wk, !air, dt);
  const w = birdWalk(t, i + FLOOD_AT.length + 1, WALK);
  const r = wk > 0 ? walkReach(game.solidRects, x, z) * wk : 0;
  g.position.set(x + w.dx * r, FLOOD_UP * (1 - e) + w.y * wk, z + w.dz * r);
  if (air) { g.rotation.y = a + Math.PI; g.rotation.x = 0; }
  else { g.rotation.y = WALK.a; g.rotation.x = TUNE.birds.walk.tilt * WALK.peck; }
  g.userData.wing.scale.x = air ? 0.6 + 0.6 * Math.abs(Math.sin(t * 18 + i)) : 0.45;
}

function hedgeAt(m, i, H, seg, h) {
  m.setMatrixAt(i, M.compose(V.set((H.x0 + H.x1) / 2, h / 2, H.z0 + seg * (i + 0.5)), Q.identity(), S.set(1, h, 1)));
}

function mailState(mail) { let k = ''; for (const l of mail.letters) k += l.state + ','; return k; }
