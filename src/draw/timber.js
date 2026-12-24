import * as THREE from 'three';
import { rng } from './surfaces.js?v=e8f617c';

export const BOARD = 0.15;
const GAP = 0.018;
const FOOT = 0.16;
export const PALING_SHADES = ['#a3815b', '#957452', '#ab8a63', '#8c6c4b'];
const FOOT_SHADE = '#6f5539';

function face(r, side, a0, a1, y0, y1) {
  const g = new THREE.PlaneGeometry(a1 - a0, y1 - y0), k = r.c + side * r.half, m = (a0 + a1) / 2, y = (y0 + y1) / 2;
  if (r.along) return (side > 0 ? g : g.rotateY(Math.PI)).translate(m, y, k);
  return g.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2).translate(k, y, m);
}

export function palingBoards(stuff, runs) {
  const from = stuff.parts.length, rand = rng(4099);
  for (const r of runs) {
    const n = Math.max(1, Math.round((r.s1 - r.s0) / BOARD)), w = (r.s1 - r.s0) / n, foot = r.y0 + FOOT;
    for (let i = 0; i < n; i++) {
      const a0 = r.s0 + i * w + GAP / 2, a1 = r.s0 + (i + 1) * w - GAP / 2, shade = PALING_SHADES[Math.floor(rand() * PALING_SHADES.length)];
      const top = r.y1 - (i % 2 ? 0 : 0.03);
      for (const side of [-1, 1]) {
        stuff.add(face(r, side, a0, a1, foot, top), shade);
        stuff.add(face(r, side, a0, a1, r.y0, foot), FOOT_SHADE);
      }
    }
  }
  return [from, stuff.parts.length];
}
