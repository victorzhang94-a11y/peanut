import * as THREE from 'three';
import { makePerson, posePerson } from './person.js?v=0da81a3';
import { makeStars, poseStars } from './people.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

export const GOON_PIECES = 5;
const TAU = Math.PI * 2, sm = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), show = (m, on) => { if (m && m.visible !== on) m.visible = on; return on; };
const _m = new THREE.Matrix4(), _i = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _w = new THREE.Vector3();
const LAM = new THREE.MeshLambertMaterial({ vertexColors: true });
const FEET = 6, SLIP = 1.12;

const keep = (bv, m, name) => { m.name = 'boss:' + name; m.visible = false; bv.group.add(m); bv.all.push(m); return m; };
export function goonPiece(bv, i) {
  const V = bv.goons || (bv.goons = { models: [], who: [], marks: [], t: 0 });
  if (i < 3) {
    const m = makePerson('goon' + (i + 1));
    m.root.rotation.order = 'YXZ'; m.root.visible = false; m.stars = makeStars(); m.root.add(m.stars); m.dizzy = 0; bv.group.add(m.root); V.models[i] = m;
    V.who[i] = { id: 'dodgy:goon' + i, kind: 'walker', look: 'goon' + (i + 1), x: 0, z: 0, vx: 0, vz: 0, heading: 0, pose: 'stand', seated: false, cue: null, spot: null, goal: null };
    const u = {}; for (const k of Object.keys(bv.uniforms)) { const v = bv.uniforms[k].value; u[k] = { value: v && v.clone ? v.clone() : v }; }
    const mat = bv.mark.material.clone(); mat.uniforms = u; const q = keep(bv, new THREE.Mesh(bv.laneGeo, mat), 'gomark' + i); q.frustumCulled = false; q.renderOrder = 2; V.marks[i] = { m: q, u };
  } else if (i === 3) {
    V.slips = keep(bv, new THREE.InstancedMesh(bv.shape('slipper'), LAM, FEET + 10), 'slippers'); V.slips.frustumCulled = false; V.slips.castShadow = true; V.slips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    V.bin = keep(bv, new THREE.Mesh(bv.shape('bin'), LAM), 'bin'); V.bin.castShadow = true;
  } else {
    V.fly = keep(bv, new THREE.Mesh(bv.shape('thong'), LAM), 'fly'); V.fly.castShadow = true;
    const F = TUNE.boss.goons.fan, arcs = [0.55, 0.77, 1].map(r => new THREE.RingGeometry(r - 0.09, r, 20, 1, Math.PI / 2 - F, 2 * F)), pos = [], idx = [];
    for (const a of arcs) { const n = pos.length / 3, p = a.attributes.position; for (let k = 0; k < p.count; k++) pos.push(p.getX(k), 0, p.getY(k)); for (let k = 0; k < a.index.count; k++) idx.push(a.index.getX(k) + n); a.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    V.arcs = keep(bv, new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })), 'bark'); V.arcs.frustumCulled = false; V.arcs.renderOrder = 4;
  }
}

function pose(M, g, t, C, k) {
  const A = M.arms, F = M.fores, L = M.legs, K = M.shins, j = t + g.i * 1.7, w = Math.sin(j * 9);
  const arms = (x0, x1, z0, z1, e = 0) => { A[0].rotation.x = x0; A[1].rotation.x = x1; A[0].rotation.z = z0; A[1].rotation.z = z1; F[0].rotation.x = F[1].rotation.x = e; };
  const squat = e => { M.hips.position.y -= 0.36 * M.hip * e; for (let i = 0; i < 2; i++) { L[i].rotation.x -= 1.05 * e; K[i].rotation.x += 1.9 * e; } M.lean.rotation.x += 0.25 * e; };
  if (C) { arms(-2.5 + 0.4 * w, -2.5 - 0.4 * w, 0.3, -0.3, -0.5); M.root.position.y += 0.07 * Math.abs(w); return; }
  switch (g.st) {
    case 'idle': arms(-2.2 + 0.7 * Math.max(0, w), -0.4, 0.25, -0.5, -0.9); M.root.position.y += 0.04 * Math.abs(Math.sin(j * 9)); break;
    case 'set': arms(0.35, 0.35, 1, -1, -1.8); break;
    case 'boss': arms(-0.15, -0.15, 0.1, -0.1, -0.05); M.head.rotation.z = 0.3; M.lean.rotation.x -= 0.12; break;
    case 'ready': case 'wind': { const e = Math.min(1, k * 3); arms(0.9 * e, 0.9 * e, 0.4, -0.4, -1.1); M.lean.rotation.x += 0.42 * e; L[1].rotation.x -= 0.7 * Math.max(0, Math.sin(t * 15)); K[1].rotation.x += 0.9 * Math.max(0, Math.sin(t * 15)); break; }
    case 'run': arms(-2.5 + 0.55 * Math.sin(j * 19), -2.5 - 0.55 * Math.sin(j * 19), 0.45, -0.45, -0.4); M.lean.rotation.x += 0.24; M.root.position.y += 0.07 * Math.abs(Math.sin(j * 15)); break;
    case 'skid': case 'back': arms(-1.4 + 1.6 * Math.sin(j * 15), -1.4 + 1.6 * Math.cos(j * 15), 1, -1, -0.2); if (g.st === 'skid') M.lean.rotation.x -= 0.35; break;
    case 'fetch': arms(-0.8 + w, -0.8 - w, 0.2, -0.2, -1.4); break;
    case 'creep': squat(0.95); arms(-1.25, -1.25, 0.05, -0.05, -0.35); M.head.rotation.x -= 0.1; break;
    case 'peep': arms(-1.15, -1.15, 0.1, -0.1, -0.75); M.root.position.y += 0.12; M.head.rotation.y = 0.45 * Math.sin(t * 7); break;
    case 'spin': arms(-0.4, -0.4, 1.5, -1.5, -0.05); M.root.position.y += 0.35 * Math.sin(Math.PI * Math.min(1, g.t / 0.5)); M.lean.rotation.x -= 0.2; break;
    case 'home': arms(-2.7 + 0.35 * w, -2.7 - 0.35 * w, 0.35, -0.35, -0.3); M.root.position.y += 0.1 * Math.abs(Math.sin(j * 8)); break;
    default:
  }
}

export function drawGoons(bv, S, B, C, t, dt) {
  const V = bv.goons, G = B.goons, X = TUNE.boss.goons, on = !!V && G.st !== '' && (!C || C.name === 'lost');
  if (!V || !V.arcs) return;
  let n = 0, bin = null;
  if (on) _i.copy(bv.group.matrixWorld).invert();
  for (let i = 0; i < 3; i++) {
    const g = G.list[i], M = V.models[i], P = V.who[i], mark = V.marks[i], up = on && g.on;
    if (M.root.visible !== up) { M.root.visible = up; M.fresh = true; }
    const lane = up && !C && B.phase === 'goons' && (g.st === 'wind' || g.st === 'ready' || g.st === 'run');
    if (show(mark.m, lane)) {
      const U = mark.u, go = g.st === 'run', far = go ? Math.max(0.5, g.run - g.gone) : Math.min(9, Math.hypot(g.x - B.me.x, g.z - B.me.z) + X.past);
      U.kind.value = 0; U.lanes.value = 1; U.size.value.set(X.touch * 2, far); U.k.value = go ? 1 : sm(g.t / g.wait); U.fade.value = go ? 0.55 : Math.min(1, g.t * 7); U.t.value = t; U.flash.value = 0;
      mark.m.position.set(g.x, 0.035, g.z); mark.m.rotation.y = g.h; U.place.value.set(g.x, g.z, g.h);
    }
    if (!up) continue;
    P.x = g.x; P.z = g.z; P.vx = g.vx; P.vz = g.vz; P.heading = g.h;
    if (g.st === 'creep' || g.st === 'spin' || C) P.vx = P.vz = g.st === 'creep' ? P.vx : 0;
    posePerson(M, P, B.freeze > 0 && !C ? 1e-6 : dt);
    M.root.position.x = g.x; M.root.position.z = g.z; M.root.rotation.y = g.h;
    pose(M, g, t, C && g.st !== 'home' ? C : null, g.wait ? g.t / g.wait : 0);
    M.root.updateMatrixWorld(true);
    for (let k = 0; k < 2; k++) {
      if (g.lost && (k === 0 || S.side === 'peanut')) continue;
      _m.makeTranslation(0, -(M.hip - M.thigh) - 0.002, 0.045).premultiply(M.shins[k].matrixWorld).premultiply(_i); V.slips.setMatrixAt(n++, _m);
    }
    poseStars(M.stars, M, g.st === 'spin' ? 1 : 0, M.headY ?? 1.75, 0, dt);
    if (g.bin) bin = g;
  }
  if (on) for (const q of G.slips) if (q.on) V.slips.setMatrixAt(n++, _m.compose(_p.set(q.x, 0.005, q.z), _q.setFromEuler(_e.set(0, q.h, 0)), _s.setScalar(SLIP)));
  V.slips.count = n; if (show(V.slips, n > 0)) V.slips.instanceMatrix.needsUpdate = true;
  if (show(V.bin, !!bin)) { const w = bin.st === 'creep' ? Math.sin(t * 13) : 0; V.bin.position.set(bin.x + Math.sin(bin.h) * 0.52, 0.02 * Math.abs(w), bin.z + Math.cos(bin.h) * 0.52); V.bin.rotation.set(0, bin.h, 0.03 * w); }
  const F = G.shot, fly = on && !C && F.on, u = F.t / X.out;
  if (show(V.fly, fly)) { V.fly.position.set(F.x, 1 + 0.25 * Math.sin(Math.PI * Math.min(1, u)), F.z); V.fly.rotation.set(0.25, t * 30, 0.15); V.fly.scale.setScalar(1.8); }
  const K = G.bark, b = K.t / X.out, barks = on && !C && b < 1.5;
  if (show(V.arcs, barks)) { V.arcs.position.set(K.x, 0.55, K.z); V.arcs.rotation.y = K.h; V.arcs.scale.setScalar(0.3 + X.aim.far * Math.min(1, b)); V.arcs.material.opacity = 0.95 * Math.min(1, (1.5 - b) * 2); }
}

export function goonPoses(B, side, me, pea, t) {
  const G = B.goons, X = TUNE.boss.goons;
  if (B.phase !== 'goons' || B.down > 0 || B.dodge.t < TUNE.boss.dodge.secs) return;
  const s = G.throwT;
  if (side === 'peanut') { if (s < 0.3) { const e = Math.sin(Math.PI * Math.min(1, s / 0.3)); pea.root.rotation.x = -0.22 * e; pea.root.position.y += 0.13 * e; if (pea.head) pea.head.rotation.x -= 0.35 * e; } return; }
  const A = me.arms[1], F = me.fores[1];
  if (s < 0.22) { const e = sm(s / 0.12); A.rotation.x = -2.9 + 2 * e; A.rotation.z = 0.2 * (1 - e); F.rotation.x = -0.15; me.lean.rotation.x += 0.3 * Math.sin(Math.PI * Math.min(1, s / 0.22)); }
  else if (G.shot.on) { A.rotation.x = -1.5; F.rotation.x = -0.1; }
  else { A.rotation.x = -2.5; F.rotation.x = -0.7; }
}
export function hideGoons(bv) { const V = bv.goons; if (V) for (const m of V.models) if (m) m.root.visible = false; }
