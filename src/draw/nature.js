import * as THREE from 'three';
import { TUNE } from '../tune.js?v=49f6089';
import { dateRand } from '../parkwalk.js?v=49f6089';
import { Batch, box, blob } from './batch.js?v=49f6089';
import { LOOKS } from './surprises.js?v=49f6089';

const TAU = Math.PI * 2;
const BEE = { body: '#f2c230', band: '#2a2420', wing: '#e8f2f8' };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
const AT = { x: 0, y: 0, z: 0, a: 0, w: 1 };

export function beeGeometry() {
  const b = new Batch();
  b.add(blob(0, 0, 0, 0.022, 0.02, 0.034, 1), BEE.body);
  b.add(box(-0.0215, -0.012, -0.004, 0.0215, 0.012, 0.006), BEE.band).add(box(-0.018, -0.01, -0.024, 0.018, 0.01, -0.016), BEE.band);
  b.add(blob(0, 0.003, 0.036, 0.014, 0.014, 0.014, 0), BEE.band);
  for (const s of [-1, 1]) b.add(box(s * 0.006, 0.019, -0.012, s * 0.042, 0.022, 0.014), BEE.wing);
  return b.geometry();
}

const span = ([a, b], r) => a + (b - a) * r();
const whole = ([a, b], r) => a + Math.floor(r() * (b - a + 1));

function insects(date) {
  const N = TUNE.nature, r = dateRand(date, 'nature'), out = [];
  const nb = whole(N.count.butterflies, r), B = N.butterfly, E = N.bee, O = N.moths;
  for (let i = 0; i < nb; i++) {
    const f = N.flowers[Math.floor(r() * (i ? N.flowers.length : Math.min(3, N.flowers.length)))];
    out.push({ kind: 'butterfly', x: f[0], z: f[1], y: span(B.up, r), r: span(B.r, r), spin: span(B.spin, r) * (r() < 0.5 ? -1 : 1), ph: r() * TAU,
      colour: B.colours[Math.floor(r() * B.colours.length)] });
  }
  for (let s = 0; s < Math.min(N.bees, N.flowers.length); s++) {
    const f = N.flowers[s], n = whole(N.count.bees, r);
    for (let i = 0; i < n; i++) out.push({ kind: 'bee', x: f[0], z: f[1], y: span(E.up, r), r: span(E.r, r), spin: span(E.spin, r) * (r() < 0.5 ? -1 : 1), ph: r() * TAU, colour: BEE.body });
  }
  for (let i = 0; i < O.n; i++) {
    out.push({ kind: 'moth', x: O.at[0], z: O.at[2], y: O.at[1], r: span(O.r, r), spin: span(O.spin, r) * (i % 2 ? -1 : 1), ph: r() * TAU, colour: '#ffffff', k: i / O.n });
  }
  return out;
}

export function makeNature(group, game) {
  const list = insects(game.date || 0);
  const inst = (geo, n, name) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), Math.max(1, n));
    m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    group.add(m);
    return m;
  };
  const nw = list.filter(q => q.kind !== 'bee').length, nbee = list.length - nw;
  const nv = { list, wings: inst(LOOKS.moth(), nw, 'natureWings'), bees: inst(beeGeometry(), nbee, 'natureBees'),
    shown: { butterflies: 0, bees: 0, moths: 0 } };
  let w = 0, b = 0;
  const c = new THREE.Color();
  for (const q of list) {
    const mesh = q.kind === 'bee' ? nv.bees : nv.wings;
    q.slot = q.kind === 'bee' ? b++ : w++;
    mesh.setColorAt(q.slot, c.set(q.colour));
    mesh.setMatrixAt(q.slot, NONE);
  }
  for (const m of [nv.wings, nv.bees]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  nv.wings.userData.n = w; nv.bees.userData.n = b;
  return nv;
}

function butterfly(q, t, d, out) {
  const B = TUNE.nature.butterfly, a = q.ph + q.spin * t, s = q.spin < 0 ? -1 : 1;
  out.x = q.x + q.r * (Math.cos(a) + 0.35 * Math.sin(2.3 * a + q.ph));
  out.z = q.z + q.r * 0.7 * (Math.sin(a) + 0.35 * Math.cos(1.7 * a));
  out.y = q.y + B.bob * Math.sin(3.1 * a + q.ph);
  out.a = Math.atan2(s * q.r * (-Math.sin(a) + 0.805 * Math.cos(2.3 * a + q.ph)), s * q.r * 0.7 * (Math.cos(a) - 0.595 * Math.sin(1.7 * a)));
  out.w = 0.3 + 0.7 * Math.abs(Math.sin(Math.PI * B.flap * t + q.ph));
  if (d) {
    const dx = out.x - d.x, dz = out.z - d.z, dd = Math.hypot(dx, dz);
    if (dd < B.shy) {
      const k = 1 - dd / B.shy, push = 0.4 * k / Math.max(dd, 0.05);
      out.y += B.lift * k; out.x += dx * push; out.z += dz * push;
    }
  }
}
function bee(q, t, out) {
  const E = TUNE.nature.bee, a = q.ph + q.spin * t, s = q.spin < 0 ? -1 : 1;
  out.x = q.x + q.r * Math.cos(a) + E.zig * Math.sin(TAU * E.zigHz * t + q.ph);
  out.z = q.z + q.r * 0.8 * Math.sin(a);
  out.y = q.y + 0.05 * Math.sin(5 * a);
  out.a = Math.atan2(-s * Math.sin(a), s * 0.8 * Math.cos(a));
  out.w = 1;
}
function moth(q, t, out) {
  const O = TUNE.nature.moths, a = q.ph + q.spin * t, s = q.spin < 0 ? -1 : 1;
  out.x = q.x + q.r * Math.cos(a);
  out.z = q.z + q.r * 0.6 * Math.sin(a);
  out.y = q.y + O.bob * Math.sin(2 * a + q.ph);
  out.a = Math.atan2(-s * Math.sin(a), s * 0.6 * Math.cos(a));
  out.w = 0.3 + 0.7 * Math.abs(Math.sin(Math.PI * O.flap * t + q.ph));
}

export function syncNature(nv, game, hour, t, cx, cz) {
  if (!nv) return;
  const N = TUNE.nature, g = TUNE.light.glow, rain = game.shower ? game.shower.rain || 0 : 0;
  const day = hour >= N.day[0] && hour < N.day[1] && rain <= N.rain;
  const dusk = Math.min(1, Math.max(0, (hour - g[0]) / (g[1] - g[0])));
  const sh = nv.shown;
  sh.butterflies = 0; sh.bees = 0; sh.moths = 0;
  for (let i = 0; i < nv.list.length; i++) {
    const q = nv.list[i], isBee = q.kind === 'bee', isMoth = q.kind === 'moth', mesh = isBee ? nv.bees : nv.wings;
    const on = (isMoth ? dusk > q.k : day) && Math.hypot(q.x - cx, q.z - cz) <= N.near;
    if (!on) { mesh.setMatrixAt(q.slot, NONE); continue; }
    if (isMoth) moth(q, t, AT); else if (isBee) bee(q, t, AT); else butterfly(q, t, game.dog, AT);
    const size = isMoth ? N.moths.size : isBee ? N.bee.size : N.butterfly.size;
    Q.setFromAxisAngle(UP, AT.a);
    mesh.setMatrixAt(q.slot, M.compose(V.set(AT.x, AT.y, AT.z), Q, S.set(size * AT.w, size, size)));
    if (isMoth) sh.moths++; else if (isBee) sh.bees++; else sh.butterflies++;
  }
  const wings = sh.butterflies + sh.moths;
  nv.wings.visible = wings > 0; nv.wings.count = wings > 0 ? nv.wings.userData.n : 0; nv.wings.instanceMatrix.needsUpdate = true;
  nv.bees.visible = sh.bees > 0; nv.bees.count = sh.bees > 0 ? nv.bees.userData.n : 0; nv.bees.instanceMatrix.needsUpdate = true;
}
