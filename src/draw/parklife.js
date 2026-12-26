import * as THREE from 'three';
import { Batch, box, flat } from './batch.js?v=dc17f8a';
import { drawnBy } from './parts.js?v=dc17f8a';
import { popped } from './pop.js?v=dc17f8a';
import { FIND_BALL, FIND_STICK, stickLen } from './finds.js?v=dc17f8a';
import { HAND2, lastMatchKind, keepHold } from './things.js?v=dc17f8a';
import { grassAt } from '../grassmarks.js?v=dc17f8a';
import { makePerson, posePerson } from './person.js?v=dc17f8a';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js?v=dc17f8a';
import { moodK } from '../parkwalk.js?v=dc17f8a';
import { tapBowl } from '../parkplaces.js?v=dc17f8a';
import { clockHours } from '../day.js?v=dc17f8a';
import { crowdBall } from '../morningpark.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const SEAT = 0.45, TABLE_TOP = 0.77;
const FAMILY = [['picnicMum', 0.28, 0], ['picnicDad', 0.72, 0], ['picnicKid', 0.5, 1]];
const CRUMBS = 6, CRUMB = 0.022;
const COLOURS = { cloth: ['#d9534f', '#f4efe6'], plate: '#f7f7f2', bottle: '#5fa8d3', cap: '#2d5f8a', apple: '#c0392b',
  chips: '#e6b93a', bread: '#e7c98d', filling: '#7fb24a', crumb: '#dcbc80' };
const DRAG = { along: 5, across: 3, bunch: 0.25, drop: 0.35, y: 0.01 };
const STICKS = 16;
const HOLD_NEAR = 1;
const BALL = { r: 0.12, colour: '#ec8a35', seam: '#3a2418', held: 0.62, ahead: 0.2 };
const SPLASH = { n: 12, r: 0.016, out: [0.09, 0.26], up: 0.3, hz: 2.2, colour: '#bfe3f2' };
const DEW = { y: 0.002, sheet: '#eef6f2', n: 170, size: 0.09, up: 0.03, hz: [0.6, 1.8], ROW: 0.3, STEP: 0.1, EDGE: 0.14, GLINT: 32 };
const PRIZE_STICK = 0.5;
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(),
  _s = new THREE.Vector3(), _M = new THREE.Matrix4(), _Z = new THREE.Vector3(0, 0, 1), _Y = new THREE.Vector3(0, 1, 0);
const empty = () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3));
const hash = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

export function drawParkLife(view, lay) {
  const group = view.group, s = lay && lay.shelter;
  const named = (m, name) => { m.name = name; group.add(m); return m; };
  const pl = { group, lay, roll: { x: NaN, z: NaN }, crowdRoll: { x: NaN, z: NaN } };

  pl.family = named(new THREE.Mesh(s ? family(s) : empty(), popped(new THREE.MeshLambertMaterial({ vertexColors: true }))), 'picnicFamily');
  pl.family.castShadow = false;
  pl.family.visible = false;

  const lb = new Batch();
  for (let i = 0; i < CRUMBS; i++) lb.add(new THREE.BoxGeometry(CRUMB, CRUMB * 0.6, CRUMB).rotateY(i * 1.3), COLOURS.crumb);
  pl.crumbEnd = lb.count;
  if (s) cloth(lb, s.table);
  pl.clothEnd = lb.count;
  if (s) lunch(lb, s.table);
  pl.sandwichAt = lb.count;
  if (s) sandwich(lb, s.table);
  const lg = lb.geometry();
  lg.attributes.position.setUsage(THREE.DynamicDrawUsage);
  pl.crumbRest = lg.attributes.position.array.slice(0, pl.crumbEnd * 3);
  pl.lunchRest = lg.attributes.position.array.slice(pl.crumbEnd * 3);
  pl.mid = s ? [(s.table[0] + s.table[2]) / 2, (s.table[1] + s.table[3]) / 2] : [0, 0];
  pl.sandAt = s ? sandwichAt(s.table) : [0, 0];
  Object.assign(pl, { fell: false, clothOn: true, sw: 'table', lx: NaN, lz: NaN });
  pl.lunch = named(new THREE.Mesh(lg, new THREE.MeshLambertMaterial({ vertexColors: true })), 'picnicLunch');
  pl.lunch.visible = false;
  pl.lunch.frustumCulled = false;

  pl.cloth = named(new THREE.Mesh(dragGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), 'picnicCloth');
  pl.cloth.visible = false;
  pl.cloth.frustumCulled = false;
  pl.drag = { grid: new Float32Array((DRAG.along + 1) * (DRAG.across + 1) * 3), x: [], z: [], at: [] };

  const sb = new Batch();
  sb.add(box(-FIND_STICK.w / 2, 0, -0.5, FIND_STICK.w / 2, FIND_STICK.h, 0.5), FIND_STICK.wood)
    .add(new THREE.BoxGeometry(0.018, 0.018, 0.2).rotateY(0.6).translate(0.05, 0.012, 0.12), FIND_STICK.twig);
  pl.sticks = named(new THREE.InstancedMesh(sb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), STICKS), 'parkSticks');
  pl.sticks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pl.sticks.count = 0;
  pl.sticks.visible = false;
  pl.sticks.castShadow = true;
  pl.sticks.frustumCulled = false;

  const cb = new Batch();
  cb.add(new THREE.SphereGeometry(BALL.r, 14, 10), BALL.colour)
    .add(new THREE.TorusGeometry(BALL.r * 1.01, 0.004, 4, 24).rotateX(Math.PI / 2), BALL.seam)
    .add(new THREE.TorusGeometry(BALL.r * 1.01, 0.004, 4, 24), BALL.seam)
    .add(new THREE.TorusGeometry(BALL.r * 1.01, 0.004, 4, 24).rotateY(Math.PI / 2), BALL.seam);
  pl.courtBall = named(new THREE.Mesh(cb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })), 'courtBall');
  pl.courtBall.castShadow = true;
  pl.courtBall.visible = false;
  pl.crowdBall = named(pl.courtBall.clone(), 'crowdBall');

  const db = new Batch();
  for (let i = 0; i < SPLASH.n; i++) db.add(new THREE.IcosahedronGeometry(SPLASH.r, 0), SPLASH.colour);
  const dg = db.geometry();
  dg.attributes.position.setUsage(THREE.DynamicDrawUsage);
  pl.dropRest = dg.attributes.position.array.slice();
  pl.dropN = db.parts[0].n;
  pl.splash = named(new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })), 'tapSplash');
  pl.splash.visible = false;
  pl.splash.frustumCulled = false;
  pl.bowl = tapBowl(lay);

  const park = (lay && (lay.dew || lay.park)) || [0, 0, 0, 0], lawn = (x, z) => !!lay && !!lay.park && grassAt(lay, x, z, DEW.EDGE);
  pl.dew = named(new THREE.Mesh(lawnSheet(park, lawn), new THREE.MeshBasicMaterial({ color: DEW.sheet, transparent: true, opacity: 0,
    depthWrite: false })), 'dew');
  pl.dew.renderOrder = 1;
  pl.dew.visible = false;
  const pos = [], phase = [];
  for (let i = 0, k = 0; pos.length < DEW.n * 3 && k < DEW.n * 8; k++) {
    const x = park[0] + (park[2] - park[0]) * hash(k, 1), z = park[1] + (park[3] - park[1]) * hash(k, 2);
    if (!lawn(x, z)) continue;
    pos.push(x, DEW.up, z);
    phase.push(hash(k, 3) * 2 * Math.PI, DEW.hz[0] + (DEW.hz[1] - DEW.hz[0]) * hash(k, 4));
    i++;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length), 3).setUsage(THREE.DynamicDrawUsage));
  pl.sparkPhase = phase;
  pl.sparkles = named(new THREE.Points(pg, new THREE.PointsMaterial({ size: DEW.size, map: glint(), vertexColors: true, transparent: true,
    opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })), 'dewSparkles');
  pl.sparkles.visible = false;
  return pl;
}

function lawnSheet(park, lawn) {
  const out = [];
  for (let z0 = park[1]; z0 < park[3] - 1e-6; z0 += DEW.ROW) {
    const z1 = Math.min(park[3], z0 + DEW.ROW), zm = (z0 + z1) / 2;
    let from = null;
    for (let x = park[0]; x <= park[2] + 1e-6; x += DEW.STEP) {
      const on = x < park[2] - 1e-6 && lawn(x + DEW.STEP / 2, zm);
      if (on && from === null) from = x;
      if (!on && from !== null) { out.push(flat([from, z0, x, z1], DEW.y)); from = null; }
    }
  }
  if (!out.length) return empty();
  const g = mergeGeometries(out);
  for (const q of out) q.dispose();
  return g;
}
export function glint() {
  const n = DEW.GLINT, a = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2), f = Math.max(0, 1 - r), v = Math.round(255 * f * f);
    a.set([v, v, v, v], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(a, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function family(s) {
  const T = s.table, tmp = new THREE.Group(), out = [];
  for (const [look, along, side] of FAMILY) {
    const seat = s.seats[side], x = T[0] + (T[2] - T[0]) * along, z = (seat[1] + seat[3]) / 2;
    const m = makePerson(look);
    tmp.add(m.root);
    posePerson(m, { x, z, heading: side === 0 ? 0 : Math.PI, pose: 'sit' }, 1 / 60);
    if (m.scale !== 1) m.root.position.y += SEAT * (1 - m.scale);
  }
  tmp.updateMatrixWorld(true);
  tmp.traverse(o => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, o.geometry.attributes[k].clone());
    out.push(g.applyMatrix4(o.matrixWorld));
  });
  return mergeGeometries(out);
}

function cloth(b, T) {
  const y = TABLE_TOP, cx = (T[0] + T[2]) / 2, cz = (T[1] + T[3]) / 2, w = 1.0, d = 0.6, n = [5, 3];
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) {
    const x0 = cx - w / 2 + w * i / n[0], z0 = cz - d / 2 + d * j / n[1];
    b.add(flat([x0, z0, x0 + w / n[0], z0 + d / n[1]], y + 0.003), COLOURS.cloth[(i + j) % 2]);
  }
}
function lunch(b, T) {
  const y = TABLE_TOP, cx = (T[0] + T[2]) / 2, cz = (T[1] + T[3]) / 2;
  for (const [x, z] of [[T[0] + 0.5, T[1] + 0.18], [T[0] + 1.3, T[1] + 0.18], [cx, T[3] - 0.18]]) {
    b.add(new THREE.CylinderGeometry(0.1, 0.085, 0.015, 14).translate(x, y + 0.012, z), COLOURS.plate);
  }
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 10).translate(cx + 0.18, y + 0.095, cz + 0.05), COLOURS.bottle)
    .add(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 8).translate(cx + 0.18, y + 0.2, cz + 0.05), COLOURS.cap)
    .add(new THREE.IcosahedronGeometry(0.04, 1).translate(cx - 0.3, y + 0.045, cz + 0.08), COLOURS.apple)
    .add(new THREE.BoxGeometry(0.14, 0.05, 0.1).rotateY(0.3).translate(cx + 0.45, y + 0.03, cz - 0.05), COLOURS.chips);
}
const sandwichAt = T => [(T[0] + T[2]) / 2 - 0.05, T[1] + 0.2];
function sandwich(b, T) {
  const [x, z] = sandwichAt(T), y = TABLE_TOP + 0.02;
  b.add(box(x - 0.055, y, z - 0.045, x + 0.055, y + 0.014, z + 0.045), COLOURS.bread)
    .add(box(x - 0.058, y + 0.014, z - 0.048, x + 0.058, y + 0.024, z + 0.048), COLOURS.filling)
    .add(box(x - 0.055, y + 0.024, z - 0.045, x + 0.055, y + 0.038, z + 0.045), COLOURS.bread);
}

export function syncParkLife(pl, game, dt, t) {
  const P = game.picnic, on = !!(P && P.in) && !!pl.lay && !!pl.lay.shelter;
  pl.family.visible = on;
  pl.lunch.visible = on;
  if (on) lunchNow(pl, P);
  dragged(pl, game, on);
  sticks(pl, game);
  courtBall(pl.courtBall, pl.roll, game.courtBall);
  courtBall(pl.crowdBall, pl.crowdRoll, crowdBall(game));
  splash(pl, game, t);
  dew(pl, game, t);
}

function lunchNow(pl, P) {
  const g = pl.lunch.geometry, pos = g.attributes.position, A = pos.array, R = pl.crumbRest, per = pl.crumbEnd / CRUMBS;
  const all = P.crumbs || [], n = Math.min(CRUMBS, all.length), first = n ? all[all.length - n] : null, last = n ? all[all.length - 1] : null;
  if (n !== pl.crumbN || first !== pl.crumbFirst || last !== pl.crumbLast) {
    pl.crumbN = n; pl.crumbFirst = first; pl.crumbLast = last;
    for (let i = 0; i < CRUMBS; i++) {
      const c = n ? all[all.length - n + Math.min(i, n - 1)] : null;
      for (let v = i * per * 3, end = (i + 1) * per * 3; v < end; v += 3) {
        A[v] = (c ? c.x : 0) + R[v]; A[v + 1] = CRUMB * 0.3 + R[v + 1]; A[v + 2] = (c ? c.z : 0) + R[v + 2];
      }
    }
    pos.needsUpdate = true;
  }
  const fell = !!P.lunch, on = P.cloth !== 'pulled', sw = P.sandwich, lx = fell ? P.lunch[0] : NaN, lz = fell ? P.lunch[1] : NaN;
  if (fell !== pl.fell || on !== pl.clothOn || sw !== pl.sw || (fell && (lx !== pl.lx || lz !== pl.lz))) {
    Object.assign(pl, { fell, clothOn: on, sw, lx, lz });
    laid(pl, A);
    pos.needsUpdate = true;
  }
  const start = n ? 0 : pl.crumbEnd, end = sw === 'table' || sw === 'ground' ? pos.count : pl.sandwichAt;
  g.setDrawRange(start, end - start);
}
function laid(pl, A) {
  const L = pl.lunchRest, o = pl.crumbEnd * 3, c = pl.clothEnd * 3, w = pl.sandwichAt * 3, [cx, cz] = pl.mid, [sx, sz] = pl.sandAt;
  for (let v = o; v < A.length; v += 3) {
    const i = v - o;
    let dx = 0, dy = 0, dz = 0;
    if (v < c) {
      if (!pl.clothOn) { A[v] = pl.fell ? pl.lx : cx; A[v + 1] = 0; A[v + 2] = pl.fell ? pl.lz : cz; continue; }
    } else if (v < w) { if (pl.fell) { dx = pl.lx - cx; dy = -TABLE_TOP; dz = pl.lz - cz; } }
    else if (pl.sw === 'ground') { dx = pl.lx - sx; dy = -TABLE_TOP; dz = pl.lz - sz; }
    A[v] = L[i] + dx; A[v + 1] = L[i + 1] + dy; A[v + 2] = L[i + 2] + dz;
  }
}

function dragGeometry() {
  const n = DRAG.along * DRAG.across * 6, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const a = new THREE.Color(COLOURS.cloth[0]), b = new THREE.Color(COLOURS.cloth[1]);
  for (let j = 0, v = 0; j < DRAG.along; j++) for (let i = 0; i < DRAG.across; i++) {
    const c = (i + j) % 2 ? b : a;
    for (let k = 0; k < 6; k++, v++) { nor[v * 3 + 1] = 1; col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const QUAD = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]];
function dragged(pl, game, on) {
  const m = pl.cloth, P = game.asPeanut, it = P && P.chaos && P.chaos.cloth, D = pl.drag, W = TUNE.asPeanut.uproar.wreck;
  const show = on && !!it && (it.state === 'carried' || it.state === 'lying');
  if (m.visible !== show) m.visible = show;
  if (!show) return;
  const her = it.state === 'carried' ? drawnBy.get(game.dog) : null;
  if (her) local(pl.group, her.nose, _a); else _a.set(it.x, DRAG.y, it.z);
  const N = it.pts.length, k = Math.min(it.n, N);
  D.x[0] = _a.x; D.z[0] = _a.z; D.at[0] = 0;
  let n = 1;
  for (let j = 1; j <= k; j++, n++) {
    const q = it.pts[(it.n - j) % N];
    D.x[n] = q.x; D.z[n] = q.z; D.at[n] = D.at[n - 1] + Math.hypot(q.x - D.x[n - 1], q.z - D.z[n - 1]);
  }
  const G = D.grid, len = W.clothLen, lift = her ? Math.max(0, _a.y - DRAG.y) : 0;
  for (let j = 0, seg = 1; j <= DRAG.along; j++) {
    const s = len * j / DRAG.along;
    while (seg < n - 1 && D.at[seg] < s) seg++;
    let ux = 0, uz = -1, x = D.x[0], z = D.z[0];
    if (n > 1) {
      const a = seg - 1, l = Math.max(1e-6, D.at[seg] - D.at[a]);
      ux = (D.x[seg] - D.x[a]) / l; uz = (D.z[seg] - D.z[a]) / l;
      const f = Math.max(0, s - D.at[a]);
      x = D.x[a] + ux * f; z = D.z[a] + uz * f;
    }
    const down = Math.min(1, s / DRAG.drop), y = DRAG.y + lift * (1 - down), w = W.clothW * (her ? DRAG.bunch + (1 - DRAG.bunch) * down : 1);
    for (let i = 0; i <= DRAG.across; i++) {
      const c = (i / DRAG.across - 0.5) * w, g = (j * (DRAG.across + 1) + i) * 3;
      G[g] = x + uz * c; G[g + 1] = y; G[g + 2] = z - ux * c;
    }
  }
  const pos = m.geometry.attributes.position, A = pos.array;
  for (let j = 0, v = 0; j < DRAG.along; j++) for (let i = 0; i < DRAG.across; i++) {
    for (const [dj, di] of QUAD) {
      const g = ((j + dj) * (DRAG.across + 1) + i + di) * 3;
      A[v++] = G[g]; A[v++] = G[g + 1]; A[v++] = G[g + 2];
    }
  }
  pos.needsUpdate = true;
}

function local(group, obj, v, at = null) {
  if (at) obj.localToWorld(v.copy(at)); else obj.getWorldPosition(v);
  return group.worldToLocal(v);
}
function stickAt(m, i, x, y, z, heading, len) {
  _M.compose(_v.set(x, y, z), _q.setFromAxisAngle(_Y, heading), _s.set(1, 1, len));
  m.setMatrixAt(i, _M);
}
function stickBetween(m, i, a, b, len) {
  _d.subVectors(b, a);
  const l = _d.length();
  _q.setFromUnitVectors(_Z, l > 1e-6 ? _d.divideScalar(l) : _Z);
  _M.compose(_v.addVectors(a, b).multiplyScalar(0.5), _q, _s.set(1, 1, len));
  m.setMatrixAt(i, _M);
}
function sticks(pl, game) {
  const m = pl.sticks, w = game.walk, list = w && w.sticks, o = game.owner, me = drawnBy.get(o), her = drawnBy.get(game.dog);
  const match = game.match, last = lastMatchKind(game);
  let held = null;
  const keep = keepHold(game);
  if (list && me && !keep && last === 'stick' && o.cue && o.cue.kind === 'hold' && o.cue.t < o.cue.dur) {
    let best = HOLD_NEAR;
    for (const k of list) { const g = Math.hypot(k.x - o.x, k.z - o.z); if (k.at === 'ground' && g < best) { best = g; held = k; } }
  }
  let n = 0;
  for (let i = 0; list && i < list.length && n < STICKS - 1; i++) {
    const k = list[i];
    if (k.at === 'hand' && me) held = k;
    else if (k.at !== 'ground') continue;
    if (k === held) {
      local(pl.group, me.hand, _a);
      local(pl.group, me.fores[0], _b, _v.set(0, -HAND2, 0.02));
      stickBetween(m, n++, _a, _b, k.len);
    } else stickAt(m, n++, k.x, 0, k.z, k.heading, k.len);
  }
  if (match && match.kind === 'stick' && me && her) {
    local(pl.group, me.hand, _a);
    local(pl.group, her.nose, _b);
    stickBetween(m, n++, _a, _b, Math.max(stickLen(w, game.dog), _a.distanceTo(_b)));
  }
  m.count = n;
  m.visible = n > 0;
  m.instanceMatrix.needsUpdate = true;
}

function courtBall(m, r, b) {
  m.visible = !!b && b.state !== 'gone';
  if (!m.visible) { r.x = NaN; return; }
  if (b.state === 'kid' && b.kid) {
    const k = b.kid, h = k.heading || 0;
    m.position.set(k.x + Math.sin(h) * BALL.ahead, BALL.held, k.z + Math.cos(h) * BALL.ahead);
    r.x = NaN;
    return;
  }
  const dx = b.x - r.x, dz = b.z - r.z, go = Math.hypot(dx, dz);
  if (go > 1e-6 && go < 2) m.quaternion.premultiply(_q.setFromAxisAngle(_v.set(dz / go, 0, -dx / go), go / BALL.r));
  r.x = b.x; r.z = b.z;
  m.position.set(b.x, BALL.r + (b.y || 0), b.z);
}

function splash(pl, game, t) {
  const m = pl.splash, b = pl.bowl;
  m.visible = !!b && game.dog.state === 'splash';
  if (!m.visible) return;
  const A = m.geometry.attributes.position.array, R = pl.dropRest, per = pl.dropN, y0 = 0.08, u = (t * SPLASH.hz) % 1;
  for (let i = 0; i < SPLASH.n; i++) {
    const a = (i + 0.5 * (i % 2)) * 2 * Math.PI / SPLASH.n, far = i % 2 ? 1 : 0.65;
    const out = (SPLASH.out[0] + (SPLASH.out[1] - SPLASH.out[0]) * u) * far, x = b[0] + Math.cos(a) * out, z = b[1] + Math.sin(a) * out;
    const y = y0 + SPLASH.up * far * 4 * u * (1 - u);
    for (let v = i * per * 3, end = (i + 1) * per * 3; v < end; v += 3) { A[v] = x + R[v]; A[v + 1] = y + R[v + 1]; A[v + 2] = z + R[v + 2]; }
  }
  m.geometry.attributes.position.needsUpdate = true;
}

function dew(pl, game, t) {
  const k = game.day ? moodK(clockHours(game.day), 'morning') : 0, D = TUNE.parkwalk.morning.dew;
  pl.dew.visible = k > 0;
  pl.sparkles.visible = k > 0;
  pl.dew.material.opacity = D[0] * k;
  pl.sparkles.material.opacity = D[1] * k;
  if (!(k > 0)) return;
  const C = pl.sparkles.geometry.attributes.color, a = C.array, ph = pl.sparkPhase;
  for (let i = 0, n = C.count; i < n; i++) {
    const s = 0.5 + 0.5 * Math.sin(t * ph[i * 2 + 1] * 2 * Math.PI + ph[i * 2]), v = s * s * s * s;
    a[i * 3] = v; a[i * 3 + 1] = v; a[i * 3 + 2] = v;
  }
  C.needsUpdate = true;
}


export function drawPrizes(view) {
  const mesh = new THREE.Mesh(empty(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'prizes';
  mesh.visible = false;
  mesh.castShadow = true;
  view.group.add(mesh);
  return { mesh, was: [] };
}

export function syncPrizes(pv, game) {
  const list = game.prizes || [], was = pv.was;
  let same = list.length === was.length;
  for (let i = 0; same && i < list.length; i++) same = list[i].kind === was[i].kind && list[i].x === was[i].x && list[i].z === was[i].z;
  if (same) return;
  pv.was = list.map(p => ({ kind: p.kind, x: p.x, z: p.z }));
  pv.mesh.visible = list.length > 0;
  if (!list.length) return;
  const b = new Batch();
  list.forEach((p, i) => {
    if (p.kind === 'ball') { b.add(new THREE.SphereGeometry(FIND_BALL.r, 10, 8).translate(p.x, 0.012 + FIND_BALL.r, p.z), FIND_BALL.colour); return; }
    const a = 0.4 + i * 1.1, S = FIND_STICK;
    b.add(new THREE.BoxGeometry(PRIZE_STICK, S.h, S.w).rotateY(a).translate(p.x, 0.012 + S.h / 2, p.z), S.wood)
      .add(new THREE.BoxGeometry(0.1, 0.018, 0.018).rotateY(a + 0.6).translate(p.x + Math.cos(a) * 0.08, 0.012 + 0.009, p.z - Math.sin(a) * 0.08), S.twig);
  });
  pv.mesh.geometry.dispose();
  pv.mesh.geometry = b.geometry();
}
