import * as THREE from 'three';
import { spring, springRate } from '../ease.js?v=0da81a3';
import { segHits } from '../geom.js?v=0da81a3';
import { swaying, swayingShadow } from './wind.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

export const GHOST = TUNE.walls.ghost, SEE = TUNE.walls.see, FADE_RATE = 10, GROW = 0.3;
const SOLID = 0.999;

export function makeFader(rects, { indoors = true, leaf = false, base = 1, part = null, rooms = null, top } = {}) {
  const near = rects.map(r => [r[0] - GROW, r[1] - GROW, r[2] + GROW, r[3] + GROW]);
  const f = { rects, near, indoors, leaf, base, opacity: part === 'cap' || part === 'line' ? 0 : 1, vel: { opacity: 0 }, materials: [] };
  if (part) Object.assign(f, { part, rooms: rooms || new Set() });
  if (top !== undefined) f.top = top;
  return f;
}

export function fadingMeshes(batch, { shadows = true, sway = 0 } = {}) {
  const geo = batch.geometry(true), ghostGeo = new THREE.BufferGeometry();
  ghostGeo.setAttribute('position', geo.attributes.position);
  ghostGeo.setAttribute('normal', geo.attributes.normal);
  ghostGeo.setAttribute('color', geo.attributes.color.clone());
  if (geo.attributes.aSway) ghostGeo.setAttribute('aSway', geo.attributes.aSway);
  const fit = m => (geo.attributes.aSway ? swaying(m, sway) : m);
  const solid = new THREE.Mesh(geo, fit(new THREE.MeshLambertMaterial({ vertexColors: true, alphaTest: 0.5 })));
  const ghost = new THREE.Mesh(ghostGeo, fit(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true,
    depthWrite: false, alphaTest: 0.002 })));
  solid.castShadow = shadows;
  if (shadows && geo.attributes.aSway) swayingShadow(solid, sway);
  solid.receiveShadow = ghost.receiveShadow = true;
  const parts = batch.parts.map(({ start, n, fader, base }) => ({ start, n, fader, base }));
  const pos = geo.attributes.position;
  for (const p of parts) if (p.fader) for (let v = p.start; v < p.start + p.n; v++) p.fader.top = Math.max(p.fader.top ?? -Infinity, pos.getY(v));
  const fb = { solid, ghost, parts, last: new Float32Array(parts.length).fill(-1) };
  syncBatch(fb);
  return fb;
}

function syncBatch(fb) {
  const sa = fb.solid.geometry.attributes.color, ga = fb.ghost.geometry.attributes.color;
  let changed = false;
  for (let i = 0; i < fb.parts.length; i++) {
    const p = fb.parts[i], a = p.base * (p.fader ? p.fader.opacity : 1), was = fb.last[i];
    if (Math.abs(a - was) < 1e-4 && (a >= SOLID) === (was >= SOLID)) continue;
    fb.last[i] = a;
    const s = a >= SOLID ? 1 : 0, g = a >= SOLID ? 0 : a;
    for (let v = p.start; v < p.start + p.n; v++) { sa.array[v * 4 + 3] = s; ga.array[v * 4 + 3] = g; }
    changed = true;
  }
  if (changed) sa.needsUpdate = ga.needsUpdate = true;
}

function setOpacity(m, a) {
  m.opacity = a;
  const see = a < SOLID;
  if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.needsUpdate = true; }
}

const RATES = { ease: NaN, done: NaN, ghost: 0, slow: 0 };
export function updateFade(view, cam, targets, indoors, dt, room = null) {
  const sight = typeof cam.y === 'number', waist = indoors && room != null;
  const W = TUNE.walls, rates = RATES.ease === W.ease && RATES.done === W.done ? RATES
    : Object.assign(RATES, { ease: W.ease, done: W.done, ghost: springRate(-Math.log(1 - W.done) / FADE_RATE, W.done), slow: springRate(W.ease, W.done) });
  for (const f of view.faders) {
    const drop = waist && !!f.part && f.rooms.has(room);
    let to;
    if (f.part === 'cap' || f.part === 'line' || drop) {
      to = f.part === 'cap' ? (drop ? 1 : 0) : f.part === 'line' ? (indoors && !drop ? 1 : 0) : f.part === 'high' ? 0 : 1;
      f.hitFor = f.wayFor = 0;
    } else {
      const hit = targets.some(([x, z, y]) => f.near.some(r => (sight ? below(cam, x, y, z, r, f.top ?? Infinity) : segHits(cam.x, cam.z, x, z, r))));
      f.hitFor = hit ? (f.hitFor || 0) + dt : 0;
      f.wayFor = hit && (f.hitFor >= W.enter - 1e-9 || f.opacity < 0.5) ? W.hold : hit ? (f.wayFor || 0) : Math.max(0, (f.wayFor || 0) - dt);
      if (f.over) f.overFor = !sight && covered(f.over, targets) ? W.hold : Math.max(0, (f.overFor || 0) - dt);
      const inWay = f.wayFor > 0;
      to = f.held ? 1 : (indoors && f.indoors && !f.leaf) || f.overFor > 0 || (f.roof && inWay && !sight) ? GHOST :
         (indoors && f.indoors) || inWay ? SEE : 1;
    }
    const V = f.vel || (f.vel = { opacity: 0 });
    spring(f, V, 'opacity', to, waist && f.part ? rates.slow : rates.ghost, dt);
    if (f.opacity > 1 || f.opacity < 0) { f.opacity = f.opacity > 1 ? 1 : 0; V.opacity = 0; }
    for (const m of f.materials) setOpacity(m, f.opacity * (m.userData.base ?? 1));
  }
  for (const fb of view.fadeBatches) syncBatch(fb);
}

function covered(r, targets) {
  for (let i = 0; i < targets.length; i++) { const t = targets[i]; if (t[0] >= r[0] && t[0] <= r[2] && t[1] >= r[1] && t[1] <= r[3]) return true; }
  return false;
}

function below(cam, x, y, z, r, top) {
  let t0 = 0, t1 = 1;
  for (const [a, d, lo, hi] of [[cam.x, x - cam.x, r[0], r[2]], [cam.z, z - cam.z, r[1], r[3]]]) {
    if (Math.abs(d) < 1e-9) { if (a < lo || a > hi) return false; continue; }
    let u = (lo - a) / d, v = (hi - a) / d;
    if (u > v) { const w = u; u = v; v = w; }
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return Math.min(cam.y + (y - cam.y) * t0, cam.y + (y - cam.y) * t1) < top;
}

export function drawnOpacity(view, f) {
  for (const fb of view.fadeBatches) {
    const i = fb.parts.findIndex(p => p.fader === f);
    if (i < 0) continue;
    const p = fb.parts[i], o = p.start * 4 + 3;
    return Math.max(fb.solid.geometry.attributes.color.array[o], fb.ghost.geometry.attributes.color.array[o]) / p.base;
  }
  if (f.materials.length) return f.materials[0].opacity / (f.materials[0].userData.base ?? 1);
  return NaN;
}
