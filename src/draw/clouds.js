import * as THREE from 'three';
import { ease } from '../ease.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

const R = 3.5, STRETCH = 1.5;
const SHADE = 0.35;
const Y = 0.045;
const OUT_RATE = 3;
const SEGS = 40;

const gap = rand => { const [a, b] = TUNE.cozy.clouds.every; return a + (b - a) * rand(); };

export function createClouds(rand = Math.random) {
  return { rand, wait: gap(rand), t: -1, k: 0, x: 0, z: 0, x0: 0, v: TUNE.cozy.clouds.speed };
}

export function stepClouds(c, dt, hour, x, z, wind = 0) {
  const C = TUNE.cozy.clouds;
  if (c.t < 0) {
    c.k = 0;
    if (hour < TUNE.day.start || hour >= C.until) return c;
    c.wait -= dt;
    if (c.wait > 0) return c;
    c.t = -c.wait;
    c.v = C.speed + Math.max(0, wind || 0) * TUNE.nature.cloudWind;
    c.x0 = x - c.v * C.for / 2; c.z = z;
  } else c.t += dt;
  if (c.t >= C.for) { c.t = -1; c.k = 0; c.wait = gap(c.rand); return c; }
  const s = Math.sin(Math.PI * c.t / C.for);
  c.k = s * s;
  c.x = c.x0 + c.v * c.t;
  return c;
}

export function passCloud(c, x, z) {
  const C = TUNE.cozy.clouds;
  c.t = C.for / 2; c.k = 1; c.v = C.speed;
  c.x0 = x - C.speed * C.for / 2; c.x = x; c.z = z;
}

export function makeClouds(group, rand) {
  const c = createClouds(rand), pos = [0, 0, 0], col = [0, 0, 0, 1], idx = [];
  for (let i = 0; i < SEGS; i++) {
    const a = i / SEGS * Math.PI * 2, r = R * (1 + 0.16 * Math.sin(3 * a + 0.7) + 0.09 * Math.sin(5 * a + 2.1));
    const ux = Math.cos(a) * STRETCH, uz = Math.sin(a);
    pos.push(ux * r * 0.5, 0, uz * r * 0.5, ux * r, 0, uz * r);
    col.push(0, 0, 0, 0.85, 0, 0, 0, 0);
    const p = 1 + i * 2, q = 1 + ((i + 1) % SEGS) * 2;
    idx.push(0, p, q, p, p + 1, q + 1, p, q + 1, q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#000000', vertexColors: true, transparent: true, opacity: 0,
    depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }));
  mesh.name = 'cloudShadow'; mesh.visible = false; mesh.renderOrder = 1; mesh.position.y = Y;
  group.add(mesh);
  return Object.assign(c, { mesh, out: 1 });
}

export function cloudShade(c) {
  return c.k * (c.out ?? 1) * TUNE.cozy.clouds.dim;
}

export function syncClouds(c, dt, hour, x, z, outdoors, wind = 0) {
  stepClouds(c, dt, hour, x, z, wind);
  c.out = ease(c.out, outdoors ? 1 : 0, OUT_RATE, dt);
  const a = SHADE * c.k * c.out;
  c.mesh.visible = a > 0.003;
  c.mesh.material.opacity = a;
  c.mesh.position.x = c.x; c.mesh.position.z = c.z;
}
