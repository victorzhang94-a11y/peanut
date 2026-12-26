import * as THREE from 'three';
import { TUNE } from '../tune.js?v=0da81a3';

const COAT = '#3b3836', DARK = '#262423', EYES = '#c8d24a';
const FLICK = 3.2, FLICK_A = 0.45;

const mat = c => new THREE.MeshLambertMaterial({ color: c });
const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; return m; };

export function makeParkCat(group) {
  const cat = new THREE.Group(), tail = new THREE.Group(), body = new THREE.Group();
  cat.name = 'parkCat';
  body.add(box(0.13, 0.13, 0.3, COAT, 0, 0.1, 0), box(0.14, 0.13, 0.13, COAT, 0, 0.21, 0.15),
    box(0.035, 0.06, 0.02, DARK, -0.04, 0.3, 0.15), box(0.035, 0.06, 0.02, DARK, 0.04, 0.3, 0.15),
    box(0.03, 0.015, 0.01, EYES, -0.03, 0.23, 0.22), box(0.03, 0.015, 0.01, EYES, 0.03, 0.23, 0.22));
  tail.add(box(0.035, 0.035, 0.27, DARK, 0, 0, -0.13));
  tail.position.set(0, 0.15, -0.15);
  body.add(tail);
  cat.add(body);
  cat.visible = false;
  group.add(cat);
  return { cat, body, tail };
}

export function syncParkCat(d, game, t) {
  const c = game.park && game.park.cat;
  d.cat.visible = !!c && c.on;
  if (!d.cat.visible) return;
  const off = c.phase === 'off', k = off ? Math.min(1, c.t / TUNE.park.catDrop) : 0;
  d.cat.position.set(c.x - Math.sin(c.a) * 0.35 * k, c.y - 1.1 * k * k, c.z - Math.cos(c.a) * 0.35 * k);
  d.cat.rotation.y = c.a;
  d.body.scale.set(1, off ? 1.3 : 1, off ? 0.85 : 1);
  d.tail.rotation.x = off ? -1.1 : 0.35;
  d.tail.rotation.y = off ? 0 : FLICK_A * Math.sin(t * FLICK);
}
