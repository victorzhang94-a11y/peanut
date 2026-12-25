import * as THREE from 'three';
import { Batch, box } from './batch.js?v=49f6089';
import { makeFader } from './fade.js?v=49f6089';
import { cratePose } from '../crate.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';
import { smoothstep } from '../ease.js?v=49f6089';
import { doorwayDepth, doorways } from '../doorways.js?v=49f6089';
import { roomSet } from '../wallrooms.js?v=49f6089';
import { PAL } from './palette.js?v=49f6089';
import { grained, GRAIN } from './grain.js?v=49f6089';

export const WALL_H = 2.4, DOOR_H = 2.1, GARAGE_H = 2.3, GATE_H = 1.4;
const SWING = Math.PI / 2 * 0.95, WALL = PAL.wall, FRAME = '#c4c8ca', CRATE_H = 0.8;
const FLAP_RIM = 0.03;
const HAIR = 0.003;

const along = d => (d.o === 'h' ? [1, 0] : [0, 1]);
const pointAt = (d, s) => (d.o === 'h' ? [s, d.c] : [d.c, s]);
const intoRoom = d => (d.o === 'h' ? [0, d.side === 'back' ? -1 : 1] : [d.side === 'right' ? -1 : 1, 0]);
const facing = u => Math.atan2(-u[1], u[0]);

function material(f, opts, base = 1) {
  const m = new THREE.MeshLambertMaterial(opts);
  m.userData.base = base;
  if (base < 1) Object.assign(m, { transparent: true, depthWrite: false, opacity: base });
  f.materials.push(m);
  return m;
}

const FRONT_DOOR = '#f6b51e';
const LEAF_PAINT = new Set([PAL.trim, FRONT_DOOR, '#e9e8e4']);
function leaf(w, front) {
  const b = new Batch(), x1 = w - 0.02;
  b.grainOf = c => (LEAF_PAINT.has(c) ? GRAIN.PAINTED + 2 : 0);
  b.add(box(0, 0, -0.02, x1, DOOR_H - 0.01, 0.02), front ? FRONT_DOOR : PAL.trim);
  if (front) {
    b.add(box(0.29, 0.5, -0.024, x1 - 0.27, DOOR_H - 0.3, 0.024), PAL.frosted);
    for (const s of [-1, 1]) b.add(box(0.27, 0.48, s * 0.022 - 0.004, x1 - 0.25, DOOR_H - 0.28, s * 0.022 + 0.004), '#e9e8e4');
  }
  for (const s of [-1, 1]) {
    b.add(box(x1 - 0.09, 0.97, s * 0.02 - 0.004, x1 - 0.05, 1.07, s * 0.02 + 0.004), PAL.handle);
    b.add(box(x1 - 0.2 - HAIR, 1.0, s * 0.05 - 0.008, x1 - 0.06, 1.03, s * 0.05 + 0.008), PAL.handle);
    b.add(box(x1 - 0.08, 1.0, Math.min(s * (0.02 + HAIR), s * 0.05), x1 - 0.06, 1.03, Math.max(s * (0.02 + HAIR), s * 0.05)), PAL.handle);
  }
  return b.geometry();
}

function hinged(d, f) {
  const obj = new THREE.Group(), mat = grained(material(f, { vertexColors: true })), u = along(d), s = intoRoom(d), len = d.b - d.a;
  const leaves = len > 1.1 ? [[d.a, 1, len / 2], [d.b, -1, len / 2]] : [[d.a, 1, len]];
  const pivots = leaves.map(([at, dir, w]) => {
    const p = new THREE.Group(), [hx, hz] = pointAt(d, at), ux = u[0] * dir, uz = u[1] * dir;
    p.position.set(hx, 0, hz);
    p.add(new THREE.Mesh(leaf(w, d.id === 'entry-front'), mat));
    obj.add(p);
    return { p, base: Math.atan2(-uz, ux), sign: uz * s[0] - ux * s[1] };
  });
  obj.userData.pose = t => { for (const q of pivots) q.p.rotation.y = q.base + q.sign * t * SWING; };
  return obj;
}

function slider(d, f) {
  const obj = new THREE.Group(), u = along(d), s = intoRoom(d), len = d.b - d.a, [ax, az] = pointAt(d, d.a);
  const home = [ax - s[0] * 0.06, az - s[1] * 0.06];
  obj.rotation.y = facing(u);
  obj.add(new THREE.Mesh(box(0.03, 0.03, -0.006, len - 0.03, DOOR_H - 0.03, 0.006), material(f, { color: '#a9d3e6' }, 0.35)));
  const fr = new Batch(), t = 0.045;
  fr.add(box(0, 0, -0.025, len, t, 0.025), FRAME).add(box(0, DOOR_H - t, -0.025, len, DOOR_H, 0.025), FRAME)
    .add(box(0, 0, -0.025, t, DOOR_H, 0.025), FRAME).add(box(len - t, 0, -0.025, len, DOOR_H, 0.025), FRAME);
  if (d.flap) {
    const fx = (d.o === 'h' ? d.flap[0] : d.flap[1]) - d.a, hw = d.flap[2] / 2;
    fr.add(box(fx - hw - FLAP_RIM, t, -0.02, fx + hw + FLAP_RIM, 0.52, 0.02), FRAME)
      .add(box(fx - hw, t + 0.02, -0.03, fx + hw, 0.48, 0.03), '#5d6266');
  }
  obj.add(new THREE.Mesh(fr.geometry(), material(f, { vertexColors: true })));
  if (d.flap) obj.userData.cover = flapCover(d, t);
  if (obj.userData.cover) obj.add(obj.userData.cover);
  obj.userData.pose = k => obj.position.set(home[0] + u[0] * k * len * 0.9, 0, home[1] + u[1] * k * len * 0.9);
  return obj;
}

const PLY = '#bf9a66', PLY_EDGE = '#9c7848', SCREW = '#5a5550';
function flapCover(d, t) {
  const fx = (d.o === 'h' ? d.flap[0] : d.flap[1]) - d.a, hw = d.flap[2] / 2 + FLAP_RIM + 0.02, b = new Batch(), y0 = t, y1 = 0.58;
  b.add(box(fx - hw, y0, -0.05, fx + hw, y1, 0.05), PLY_EDGE);
  for (const s of [-1, 1]) {
    b.add(box(fx - hw + 0.02, y0 + 0.02, s * 0.05 - 0.004, fx + hw - 0.02, y1 - 0.02, s * 0.05 + 0.004), PLY);
    for (const [sx, sy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      const x = fx + sx * (hw - 0.05), y = sy ? y1 - 0.05 : y0 + 0.05;
      b.add(box(x - 0.012, y - 0.012, s * 0.056 - 0.004, x + 0.012, y + 0.012, s * 0.056 + 0.004), SCREW);
    }
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), mesh = new THREE.Mesh(b.geometry(), mat);
  mat.userData.solid = true;
  mesh.receiveShadow = true;
  mesh.name = 'flapCover';
  mesh.visible = false;
  return mesh;
}

function garage(d, f) {
  const obj = new THREE.Group(), len = d.b - d.a, [cx, cz] = pointAt(d, (d.a + d.b) / 2), b = new Batch();
  obj.position.set(cx, GARAGE_H, cz);
  obj.rotation.y = facing(along(d));
  b.add(box(-len / 2, -GARAGE_H, -0.03, len / 2, 0, 0.03), PAL.garageDoor);
  for (let k = 1; k < 20; k++) {
    const y = -GARAGE_H * k / 20, seam = k % 5 === 0, h = seam ? 0.012 : 0.004;
    b.add(box(-len / 2 + 0.03, y - h, -0.036, len / 2 - 0.03, y + h, 0.036), seam ? PAL.garageGroove : '#30333a');
  }
  obj.add(new THREE.Mesh(b.geometry(), material(f, { vertexColors: true })));
  obj.userData.pose = t => { obj.scale.y = 1 - 0.9 * t; };
  return obj;
}

function gate(d, f) {
  const obj = new THREE.Group(), u = along(d), s = intoRoom(d), len = d.b - d.a - 0.02, [hx, hz] = pointAt(d, d.a);
  const b = new Batch(), t = 0.05, y0 = 0.06, G = PAL.steel;
  obj.position.set(hx, 0, hz);
  b.add(box(0, y0, -0.03, t, GATE_H, 0.03), G).add(box(len - t, y0, -0.03, len, GATE_H, 0.03), G)
    .add(box(0, y0, -0.03, len, y0 + t, 0.03), G).add(box(0, GATE_H - t, -0.03, len, GATE_H, 0.03), G);
  for (let y = y0 + t + 0.025; y + 0.09 < GATE_H - t; y += 0.115) b.add(box(t, y, -0.015, len - t, y + 0.09, 0.015), PAL.jarrah);
  for (const s of [-1, 1]) b.add(box(len - 0.17, 1.0, s * 0.03 - 0.008, len - 0.06, 1.025, s * 0.03 + 0.008), '#1d1e20');
  obj.add(new THREE.Mesh(b.geometry(), material(f, { vertexColors: true })));
  const base = facing(u), sign = u[1] * s[0] - u[0] * s[1];
  obj.userData.pose = k => { obj.rotation.y = base + sign * k * SWING; };
  return obj;
}

const DOOR_W = 0.5, DOOR_SWING = Math.PI / 2 * 0.97;
function crate(world) {
  const c = world.crate, b = new Batch(), x0 = -c.w / 2, x1 = c.w / 2, z0 = -c.d / 2, z1 = c.d / 2, e = 0.012, W = '#2b2d2f';
  const bar = 0.006, hinge = z1 - 0.03;
  b.add(box(x0, 0, z0, x1, 0.05, z1), '#4b4743');
  for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) b.add(box(px - e, 0, pz - e, px + e, CRATE_H, pz + e), W);
  for (const y of [0.05, CRATE_H - 2 * e]) {
    b.add(box(x0, y, z0 - e, x1, y + 2 * e, z0 + e), W).add(box(x0, y, z1 - e, x1, y + 2 * e, z1 + e), W)
      .add(box(x0 - e, y, z0, x0 + e, y + 2 * e, z1), W).add(box(x1 - e, y, z0, x1 + e, y + 2 * e, z1), W);
  }
  for (let x = x0 + 0.09; x < x1 - 0.04; x += 0.09) {
    for (const z of [z0, z1]) b.add(box(x - bar, 0.05, z - bar, x + bar, CRATE_H, z + bar), W);
    b.add(box(x - bar, CRATE_H - bar, z0, x + bar, CRATE_H + bar, z1), W);
  }
  for (let z = z0 + 0.06; z < hinge - DOOR_W - 0.02; z += 0.06) for (const x of [x0, x1]) b.add(box(x - bar, 0.05, z - bar, x + bar, CRATE_H, z + bar), W);
  const mesh = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  const obj = new THREE.Group();
  obj.add(mesh);
  const d = new Batch(), y0 = 0.07, y1 = CRATE_H - 0.05, f = 0.01;
  d.add(box(-f, y0, -DOOR_W, f, y0 + 2 * f, 0), '#3a3c3f').add(box(-f, y1 - 2 * f, -DOOR_W, f, y1, 0), '#3a3c3f')
    .add(box(-f, y0, -DOOR_W, f, y1, -DOOR_W + 2 * f), '#3a3c3f').add(box(-f, y0, -2 * f, f, y1, 0), '#3a3c3f');
  for (let z = -0.07; z > -DOOR_W + 0.03; z -= 0.07) d.add(box(-bar, y0, z - bar, bar, y1, z + bar), '#3a3c3f');
  const doorGeo = d.geometry(), doorMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const doors = [[x0, -1], [x1, 1]].map(([x, sign]) => {
    const p = new THREE.Group();
    p.position.set(x, 0, hinge);
    const m = new THREE.Mesh(doorGeo, doorMat);
    m.castShadow = true;
    p.add(m);
    obj.add(p);
    return { p, sign };
  });
  obj.userData.doors = doors.map(k => k.p);
  const q = cratePose(world, 0);
  obj.userData.pose = (t, door) => {
    cratePose(world, (door && door.angle) || 0, q);
    obj.position.set(q.x, 0, q.z);
    obj.rotation.y = -q.angle;
    for (const k of doors) k.p.rotation.y = k.sign * t * DOOR_SWING;
  };
  return obj;
}

function casing(walls, data, d, fr) {
  const slide = d.kind === 'slider';
  const size = slide ? TUNE.doorways.sliderCase : TUNE.doorways.doorCase;
  jambs(walls, d, fr, doorwayDepth(data, d), size, true);
  if (slide) {
    const [t0, t1] = doorwayDepth(data, d), T0 = t0 - size.proud + HAIR, T1 = t1 + size.proud - HAIR;
    walls.add(d.o === 'h' ? box(d.a, 0, T0, d.b, 0.015, T1) : box(T0, 0, d.a, T1, 0.015, d.b), FRAME, fr.low);
  }
}
export function jambs(walls, d, faders, [t0, t1], { w, proud }, head = false) {
  const colour = TUNE.doorways.frame, T0 = t0 - proud, T1 = t1 + proud, waist = TUNE.walls.waist, { low = null, high = null } = faders || {};
  const piece = (s0, s1, y0, y1, g) => walls.add(d.o === 'h' ? box(s0, y0, T0, s1, y1, T1) : box(T0, y0, s0, T1, y1, s1), colour, g);
  for (const [s0, s1] of [[d.a - w, d.a + HAIR], [d.b - HAIR, d.b + w]]) {
    piece(s0, s1, 0, waist, low);
    piece(s0, s1, waist, DOOR_H + w, high);
  }
  if (head) piece(d.a - w, d.b + w, DOOR_H, DOOR_H + w, high);
}

export function frameFaders(view, data, d) {
  if (!view.frames) view.frames = new Map();
  if (view.frames.has(d.id)) return view.frames.get(d.id);
  const way = doorways(data).find(q => q.id === d.id), rooms = roomSet(data, way ? way.rooms : []);
  const h = TUNE.body.door, rect = d.o === 'h' ? [d.a, d.c - h, d.b, d.c + h] : [d.c - h, d.a, d.c + h, d.b];
  const make = part => { const f = makeFader([rect], { part, rooms, top: WALL_H }); view.faders.push(f); return f; };
  const fr = { low: make('low'), high: make('high') };
  view.frames.set(d.id, fr);
  return fr;
}

function transom(walls, d, f) {
  const y0 = DOOR_H + 0.08, y1 = WALL_H - 0.06, piece = (s0, s1, ya, yb, t, colour) =>
    walls.add(d.o === 'h' ? box(s0, ya, d.c - t, s1, yb, d.c + t) : box(d.c - t, ya, s0, d.c + t, yb, s1), colour, f);
  const a0 = d.a + HAIR, b0 = d.b - HAIR;
  piece(a0 + 0.03, b0 - 0.03, y0, y1, 0.045, PAL.glass);
  for (const [a, b, ya, yb] of [[a0, b0, y0 - 0.03, y0], [a0, b0, y1, y1 + 0.03], [a0, a0 + 0.03, y0, y1], [b0 - 0.03, b0, y0, y1]]) piece(a, b, ya, yb, 0.055, PAL.frame);
}

export function drawDoors(view, data, walls) {
  for (const d of data.doors) {
    let obj;
    if (d.kind === 'crate') obj = crate(data);
    else {
      const h = TUNE.body.door, rect = d.o === 'h' ? [d.a, d.c - h, d.b, d.c + h] : [d.c - h, d.a, d.c + h, d.b];
      const f = makeFader([rect], { leaf: true });
      view.faders.push(f);
      obj = d.kind === 'slider' ? slider(d, f) : d.kind === 'garage' ? garage(d, f) : d.kind === 'gate' ? gate(d, f)
        : hinged(d, f);
      obj.userData.fader = f;
      if (d.kind !== 'gate') {
        const top = d.kind === 'garage' ? GARAGE_H : DOOR_H, fr = frameFaders(view, data, d);
        f.top = WALL_H;
        walls.add(d.o === 'h' ? box(d.a, top, d.c - 0.04, d.b, WALL_H, d.c + 0.04) : box(d.c - 0.04, top, d.a, d.c + 0.04, WALL_H, d.b), WALL, fr.high);
        if (d.kind !== 'garage') casing(walls, data, d, fr);
        if (d.id === 'entry-front') transom(walls, d, fr.high);
      }
    }
    obj.name = d.id;
    obj.userData.pose(0);
    view.doorMeshes.set(d.id, obj);
    view.group.add(obj);
  }
}

const STOP_AT = 0.8, BUMP = 0.045;
export const slid = k => (k < STOP_AT ? smoothstep(k / STOP_AT) : 1 - BUMP * Math.sin(Math.PI * (k - STOP_AT) / (1 - STOP_AT)));
export function syncDoors(view, doors, dog = null, dt = 0) {
  const shut = !!(dog && dog.flapShut);
  for (const d of doors) {
    const obj = view.doorMeshes.get(d.id), a = d.angle || 0, u = obj && obj.userData;
    let t = Math.min(Math.max(d.t, 0), 1);
    if (u && dt > 0) {
      const goal = d.open ? 1 : 0;
      if (u.goal === undefined) Object.assign(u, { goal, from: t, k: t === goal ? 1 : 0 });
      else if (u.goal !== goal) Object.assign(u, { goal, from: u.posed ?? t, k: 0 });
      const slow = d.forHer && goal === 1;
      u.k = Math.min(1, u.k + dt / (slow ? TUNE.backDoor.slide : TUNE.between.door));
      t = u.from + (goal - u.from) * (slow ? slid(u.k) : smoothstep(u.k));
    } else if (u) u.goal = undefined;
    if (obj && (u.posed !== t || u.angle !== a)) { u.pose(t, d); u.posed = t; u.angle = a; }
    if (u && u.cover && u.cover.visible !== shut) u.cover.visible = shut;
  }
}
