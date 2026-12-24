import * as THREE from 'three';
import { Batch, box } from './batch.js?v=e8f617c';
import { screenPoint } from './characters.js?v=e8f617c';
import { oncoming } from '../cars.js?v=e8f617c';
import { ease } from '../ease.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';

const GLASS = '#26313a', TYRE = '#1b1c1e', RIM = '#8d9195', LAMP = '#f3ecc8', GRILLE = '#2a2b2d';
export const CAR_LOOK = { GLASS, TYRE, RIM, LAMP, GRILLE };
const OFF = new THREE.Color('#5a1612'), ON = new THREE.Color('#ff3b2a');
const LIGHT_RATE = 14;
const R = 0.33, W = 0.22;

const SHAPES = new Map();
const PAINT = new THREE.MeshLambertMaterial({ vertexColors: true });
let LIGHTS = null;

function shape(colour) {
  let g = SHAPES.get(colour);
  if (g) return g;
  const [len, wide] = TUNE.cars.size, x = len / 2, z = wide / 2, b = new Batch();
  b.add(box(-x, 0.28, -z, x, 0.78, z), colour)
    .add(box(-x + 0.2, 0.78, -z + 0.06, x - 1.0, 0.86, z - 0.06), colour)
    .add(box(-x + 0.35, 0.86, -z + 0.12, x - 1.25, 1.38, z - 0.12), GLASS)
    .add(box(-x + 0.4, 1.38, -z + 0.16, x - 1.3, 1.45, z - 0.16), colour)
    .add(box(x - 0.02, 0.4, -z + 0.25, x + 0.01, 0.6, z - 0.25), GRILLE)
    .add(box(x - 0.03, 0.58, -z + 0.12, x + 0.02, 0.7, -z + 0.42), LAMP)
    .add(box(x - 0.03, 0.58, z - 0.42, x + 0.02, 0.7, z - 0.12), LAMP);
  for (const wx of [x - 0.85, -x + 0.8]) for (const wz of [-z + W / 2 - 0.02, z - W / 2 + 0.02]) {
    b.add(new THREE.CylinderGeometry(R, R, W, 14).rotateX(Math.PI / 2).translate(wx, R, wz), TYRE)
      .add(new THREE.CylinderGeometry(R * 0.55, R * 0.55, W + 0.02, 10).rotateX(Math.PI / 2).translate(wx, R, wz), RIM);
  }
  g = b.geometry();
  SHAPES.set(colour, g);
  return g;
}

function lights() {
  if (LIGHTS) return LIGHTS;
  const x = TUNE.cars.size[0] / 2, z = TUNE.cars.size[1] / 2, b = new Batch();
  b.add(box(-x - 0.02, 0.58, -z + 0.1, -x + 0.02, 0.72, -z + 0.45), '#ffffff')
    .add(box(-x - 0.02, 0.58, z - 0.45, -x + 0.02, 0.72, z - 0.1), '#ffffff')
    .add(box(-x - 0.02, 0.78, -z + 0.12, -x + 0.14, 0.8, z - 0.12), '#ffffff');
  LIGHTS = b.geometry();
  return LIGHTS;
}

export function makeCar(colour = 0) {
  const root = new THREE.Group(), body = new THREE.Mesh(shape(TUNE.cars.colours[colour]), PAINT);
  body.castShadow = true; body.receiveShadow = true;
  const lamp = new THREE.Mesh(lights(), new THREE.MeshBasicMaterial({ color: OFF.clone() }));
  root.add(body, lamp);
  root.name = 'car';
  root.userData.tag = 'thin';
  root.visible = false;
  return { root, body, lamp, id: -1, light: 0 };
}

export function syncCars(view, traffic, dt) {
  if (!traffic) return;
  const models = view.cars || (view.cars = []), cars = traffic.cars;
  while (models.length < cars.length) { const m = makeCar(); view.group.add(m.root); models.push(m); }
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i], m = models[i];
    if (!c.on) { m.root.visible = false; continue; }
    if (m.id !== c.id) {
      m.id = c.id;
      m.body.geometry = shape(TUNE.cars.colours[c.colour]);
      m.light = c.braking ? 1 : 0;
      m.root.visible = true;
    } else m.light = ease(m.light, c.braking ? 1 : 0, LIGHT_RATE, dt);
    m.lamp.material.color.copy(OFF).lerp(ON, m.light);
    m.root.position.set(c.x, 0, c.z);
    m.root.rotation.y = c.dir > 0 ? 0 : Math.PI;
  }
}

export function syncOne(m, c, dt) {
  m.root.visible = c.on;
  if (!c.on) return;
  if (m.id !== c.n) { m.id = c.n; m.body.geometry = shape(TUNE.cars.colours[c.colour]); m.light = 0; }
  m.light = ease(m.light, c.braking ? 1 : 0, LIGHT_RATE, dt);
  m.lamp.material.color.copy(OFF).lerp(ON, m.light);
  m.root.position.set(c.x, 0, c.z);
  m.root.rotation.y = -c.heading;
}

export function syncDrives(view, game, dt) {
  const list = game.drives && game.drives.list;
  if (!list) return;
  const models = view.drives || (view.drives = []);
  while (models.length < list.length) {
    const m = makeCar(), dr = list[models.length];
    m.body.geometry = shape(TUNE.cars.colours[dr.colour]);
    m.root.name = 'neighbour-car:' + dr.id;
    view.group.add(m.root); models.push(m);
  }
  for (let i = 0; i < list.length; i++) {
    const dr = list[i], m = models[i], shown = dr.state !== 'away' && !dr.car;
    if (!shown) { m.root.visible = false; continue; }
    const was = m.root.visible;
    m.light = was ? ease(m.light, dr.waiting ? 1 : 0, LIGHT_RATE, dt) : dr.waiting ? 1 : 0;
    m.lamp.material.color.copy(OFF).lerp(ON, m.light);
    m.root.visible = true;
    m.root.position.set(dr.x, 0, dr.z);
    m.root.rotation.y = -dr.heading;
  }
}

export function markerSlots() {
  const out = [];
  for (let i = 0; i < TUNE.cars.warn.most; i++) out.push({ on: false, car: null, ox: 0, oy: 0, dx: 0, dy: 0, near: 0, off: Infinity });
  return out;
}

const WARN = [], AT = { x: 0, y: 0, behind: false }, TO = { x: 0, y: 0, behind: false }, CAR = { x: 0, y: 0, behind: false };
const seen = p => !p.behind && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;

export function carMarkers(view, game, camera, slots, dt) {
  const list = oncoming(game, WARN), W = TUNE.cars.warn, half = TUNE.cars.size[0] / 2;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (!s.car) continue;
    let listed = false;
    for (let k = 0; k < list.length && !listed; k++) listed = list[k].car === s.car;
    if (!listed) { if (s.on) s.off = 0; s.on = false; s.car = null; }
  }
  for (let k = 0; k < list.length; k++) {
    const e = list[k], c = e.car;
    let s = null;
    for (let i = 0; i < slots.length && !s; i++) if (slots[i].car === c) s = slots[i];
    if (!s) {
      for (let i = 0; i < slots.length; i++) {
        const f = slots[i];
        if (!f.car && f.off >= W.fade && (!s || f.off > s.off)) s = f;
      }
    }
    if (!s) continue;
    s.car = c;
    screenPoint(view, c.x + c.dir * half, c.z, 0.7, camera, CAR);
    if (seen(CAR)) { if (s.on) s.off = 0; s.on = false; continue; }
    screenPoint(view, e.x, c.z, 0.5, camera, AT);
    screenPoint(view, e.x - c.dir, c.z, 0.5, camera, TO);
    if (seen(AT) && !TO.behind) { s.ox = AT.x; s.oy = AT.y; s.dx = TO.x - AT.x; s.dy = TO.y - AT.y; }
    else { s.ox = 0; s.oy = 0; s.dx = CAR.behind ? -CAR.x : CAR.x; s.dy = CAR.behind ? -CAR.y : CAR.y; }
    s.near = e.near;
    s.on = true;
  }
  for (let i = 0; i < slots.length; i++) if (!slots[i].on) slots[i].off += dt;
}
