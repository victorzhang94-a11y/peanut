import * as THREE from 'three';
import { skyAt } from '../light.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';
import { sceneryLayout } from '../scenery.js?v=f075809';
import { Batch, box } from './batch.js?v=f075809';
import { LAMP } from './park.js?v=f075809';
import { moodK } from '../parkwalk.js?v=f075809';
import { streetLights } from '../catwrap.js?v=f075809';
import { HOUSE_LAMP, HOUSE_SUN, sunShare, lampRooms } from './houselamp.js?v=f075809';
import { syncFarGlow } from './farstreet.js?v=f075809';
import { syncBackdrop } from './farbackdrop.js?v=f075809';

const WARM = '#ffb35c';
const UNLIT = ['garage'];
const HEAD_OFF = '#8d8d86', HEAD_ON = '#ffe3a3', STREET_POOL = 0.32, POOL_R = 3.4, PARK_POOL_R = 3;
const POLE_H = 4.4, ARM = 1.5;
const DIM_RATE = 4;

const hex3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const _c = new THREE.Color(), HAZE = new THREE.Color(TUNE.haze.colour), OFF = new THREE.Color(HEAD_OFF), ON = new THREE.Color(HEAD_ON);
const srgb = (c, [r, g, b]) => c.setRGB(r, g, b, THREE.SRGBColorSpace);

export function pool(radius, colour, segs = 32, at = [[0, 0]]) {
  const c = new THREE.Color(colour), pos = [], col = [], idx = [];
  for (const [x, z] of at) {
    const o = pos.length / 3;
    pos.push(x, 0, z); col.push(c.r, c.g, c.b, 1);
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * Math.PI * 2;
      pos.push(x + Math.cos(a) * radius, 0, z + Math.sin(a) * radius); col.push(c.r, c.g, c.b, 0);
      if (i) idx.push(o, o + i, o + i + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

export function drawSky(scene, view, data) {
  const group = view.group, sky = { house: [], heads: [], pools: [], poles: [], tuck: 1, glow: 0, dim: 1 };
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };
  lampRooms(data, UNLIT);
  for (const id of data.indoor || []) {
    const r = data.rooms[id];
    if (!r || UNLIT.includes(id)) continue;
    const [x0, z0, x1, z1] = r, w = x1 - x0, d = z1 - z0;
    const g = clipToSquare(pool(Math.SQRT1_2, WARM, 24));
    g.attributes.color.array.forEach((v, i, a) => { if (i % 4 === 3) a[i] = 0.35 + 0.65 * v; });
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, ...add, opacity: 0 }));
    m.scale.set(w, 1, d);
    m.position.set((x0 + x1) / 2, 0.035, (z0 + z1) / 2);
    m.renderOrder = 2; m.visible = false; m.name = 'houseLight:' + id;
    group.add(m);
    sky.house.push(m);
  }
  const poleMat = new THREE.MeshLambertMaterial({ color: '#6f716e' });
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, POLE_H, 8), armGeo = new THREE.BoxGeometry(0.07, 0.07, ARM);
  const headGeo = new THREE.BoxGeometry(0.22, 0.1, 0.5), poolGeo = pool(POOL_R, HEAD_ON);
  for (const [x, zp] of streetLights(data)) {
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, POLE_H / 2, zp);
    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(x, POLE_H - 0.1, zp - ARM / 2);
    const head = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial({ color: HEAD_OFF }));
    head.position.set(x, POLE_H - 0.18, zp - ARM + 0.15);
    const lit = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ vertexColors: true, ...add, opacity: 0 }));
    lit.position.set(x, 0.03, zp - ARM);
    lit.renderOrder = 2; lit.visible = false;
    for (const m of [pole, arm]) { m.castShadow = true; m.receiveShadow = true; }
    group.add(pole, arm, head, lit);
    sky.poles.push(pole); sky.heads.push(head); sky.pools.push(lit);
  }
  const lights = data.street && data.street.park ? sceneryLayout(data).lights : [];
  if (lights.length) {
    const lb = new Batch(), h = LAMP.w / 2;
    for (const [x, z] of lights) lb.add(box(x - h, LAMP.y0, z - h, x + h, LAMP.y1, z + h), HEAD_ON);
    sky.parkLamps = new THREE.Mesh(lb.geometry(), new THREE.MeshBasicMaterial({ color: HEAD_OFF }));
    sky.parkPools = new THREE.Mesh(pool(PARK_POOL_R, HEAD_ON, 24, lights), new THREE.MeshBasicMaterial({ vertexColors: true, ...add, opacity: 0 }));
    sky.parkPools.position.y = 0.03;
    sky.parkPools.renderOrder = 2; sky.parkPools.visible = false;
    group.add(sky.parkLamps, sky.parkPools);
  }
  return sky;
}

function clipToSquare(g) {
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], z = p[i + 2], m = Math.max(Math.abs(x), Math.abs(z));
    if (m > 0.5) { p[i] = x / m * 0.5; p[i + 2] = z / m * 0.5; }
  }
  g.attributes.position.needsUpdate = true;
  return g;
}

export function syncSky(sky, view, scene, hour, tucked, dt, shade = 0, weather = null, cut = false, indoors = false, nose = 0, mood = null, lift = 0) {
  const s = skyAt(hour, weather), sniff = 1 - TUNE.senses.dim * Math.min(1, Math.max(0, nose));
  if (mood) moodSky(sky, s, mood, indoors, dt);
  sky.s = s;
  sky.dim += ((cut && indoors ? TUNE.ownerDay.power.dim : 1) - sky.dim) * Math.min(1, Math.max(0, dt) * DIM_RATE);
  view.sunDir = s.sun;
  srgb(view.sun.color, s.sunColour); view.sun.intensity = s.sunPower * (1 - shade) * sky.dim * sniff;
  HOUSE_SUN.k = sunShare(s);
  if (view.hemi) { srgb(view.hemi.color, s.sky); srgb(view.hemi.groundColor, s.ground); view.hemi.intensity = s.hemiPower * sky.dim * sniff; }
  if (scene.background && scene.background.isColor) srgb(scene.background, s.background);
  if (scene.fog) {
    srgb(scene.fog.color, s.haze);
    const F = TUNE.haze.fog, M = TUNE.parkwalk.morning.fog, k = moodK(hour, 'morning');
    scene.fog.near = F[0] + (M[0] - F[0]) * k; scene.fog.far = F[1] + (M[1] - F[1]) * k;
    if (mood) moodFog(sky, scene.fog, mood, lift);
  }
  if (view.haze) {
    srgb(_c, s.haze);
    view.haze.material.color.setRGB(_c.r / HAZE.r, _c.g / HAZE.g, _c.b / HAZE.b);
  }
  const k = Math.min(1, dt / Math.max(0.05, TUNE.day.lightsDown));
  sky.tuck += ((tucked ? TUNE.light.tucked : 1) - sky.tuck) * Math.min(1, k * 3);
  const glow = cut ? 0 : s.glow * sky.tuck;
  for (const m of sky.house) { m.visible = glow > 0.002; m.material.opacity = glow * TUNE.light.sheet; }
  HOUSE_LAMP.k = glow > 0.002 ? glow * sniff : 0;
  for (let i = 0; i < sky.heads.length; i++) {
    sky.heads[i].material.color.copy(OFF).lerp(ON, s.street);
    sky.pools[i].visible = s.street > 0.002;
    sky.pools[i].material.opacity = s.street * STREET_POOL;
  }
  syncBackdrop(view, s, view.far && view.far.at, indoors);
  syncFarGlow(view, s.street);
  if (sky.parkLamps) {
    sky.parkLamps.material.color.copy(OFF).lerp(ON, s.street);
    sky.parkPools.visible = s.street > 0.002;
    sky.parkPools.material.opacity = s.street * STREET_POOL;
  }
}

const mixTo = (c, to, k) => { c[0] += (to[0] - c[0]) * k; c[1] += (to[1] - c[1]) * k; c[2] += (to[2] - c[2]) * k; };
const TINT = new Map(), tintOf = h => { if (!TINT.has(h)) TINT.set(h, hex3(h)); return TINT.get(h); };
function moodSky(sky, s, m, indoors, dt) {
  const L = TUNE.lightMood;
  const cool = tintOf(L.cool.tint), gold = tintOf(L.gold.tint);
  const c = L.cool.mix * m.cool;
  if (c > 0) for (const k of ['sky', 'background', 'haze']) mixTo(s[k], cool, c);
  if (m.fog > 0) { mixTo(s.haze, tintOf(L.fog.tint), m.fog); mixTo(s.background, tintOf(L.fog.tint), m.fog); }
  s.sunPower *= 1 - (1 - L.fog.sun) * m.fog;
  s.sunPower *= 1 + (L.crisp.sun - 1) * m.crisp;
  if (m.golden > 0) {
    mixTo(s.sunColour, gold, Math.min(1, (L.gold.mix + (m.still > 0 ? L.gold.air * m.still : 0)) * m.golden));
    const u = s.sun;
    u[1] *= 1 - L.gold.flat * m.golden;
    const n = Math.hypot(u[0], u[1], u[2]);
    u[0] /= n; u[1] /= n; u[2] /= n;
  }
  const to = indoors ? L.indoorMist : 1;
  sky.mist = sky.mist === undefined ? to : sky.mist + (to - sky.mist) * Math.min(1, Math.max(0, dt) * DIM_RATE);
}
function moodFog(sky, fog, m, lift) {
  const L = TUNE.lightMood, k = sky.mist ?? 1, mist = m.mist * k, f = m.fog * k, out = 1 + (L.crisp.fog - 1) * m.crisp;
  fog.near *= out; fog.far *= out;
  fog.near += (L.mist[0] - fog.near) * mist; fog.far += (L.mist[1] - fog.far) * mist;
  const up = Math.min(1, Math.max(0, lift));
  fog.near += (L.fog.at[0] + L.fog.up[0] * up - fog.near) * f; fog.far += (L.fog.at[1] + L.fog.up[1] * up - fog.far) * f;
}
