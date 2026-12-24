import * as THREE from 'three';
import { glint } from './parklife.js?v=e8f617c';
import { ease } from '../ease.js?v=e8f617c';
import { TUNE } from '../tune.js?v=e8f617c';

const UP = 0.2, BOB = 0.04;
const WARM = [1, 0.93, 0.78];
const FADE = 4, GONE = 0.01;
const TWINKLE = [1.1, 2.3];

export function makeScent(group, n) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const S = TUNE.asPeanut.walk.scent;
  const points = new THREE.Points(g, new THREE.PointsMaterial({ size: S.size, map: glint(), vertexColors: true, transparent: true,
    opacity: S.alpha, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  points.name = 'scent';
  points.visible = false;
  points.frustumCulled = false;
  points.renderOrder = 2;
  group.add(points);
  return { points, k: new Float32Array(n), n };
}

export function scentOf(P) {
  if (P.senses && P.senses.k > 0) return P.senses.scent;
  const w = (P.walk && P.walk.scent) || null, h = P.secret || null;
  return h && (h.showT > 0 || !w) ? h : w;
}

export function syncScent(s, scent, dt, t) {
  const pts = scent ? scent.pts : null, P = s.points, pos = P.geometry.attributes.position, col = P.geometry.attributes.color;
  const n = pts ? Math.min(pts.length, s.n) : 0;
  let any = false;
  for (let i = 0; i < s.n; i++) {
    const lit = i < n && !!scent.on[i] && scent.showT > 0;
    s.k[i] = ease(s.k[i], lit ? 1 : 0, FADE, dt);
    if (s.k[i] < GONE && !lit) s.k[i] = 0;
    any = any || s.k[i] > 0;
  }
  P.visible = any;
  if (!any) return;
  const S = TUNE.asPeanut.walk.scent;
  P.material.size = (scent && scent.size) || S.size; P.material.opacity = S.alpha;
  const rgb = (scent && scent.rgb) || null;
  for (let i = 0; i < n; i++) {
    const hz = TWINKLE[0] + (TWINKLE[1] - TWINKLE[0]) * i / Math.max(1, n - 1), ph = i * 2.4;
    const tw = 0.5 + 0.5 * Math.sin(t * hz * 2 * Math.PI + ph), v = s.k[i] * (0.45 + 0.55 * tw);
    pos.setXYZ(i, pts[i][0], UP + BOB * Math.sin(t * 1.3 + ph), pts[i][1]);
    if (rgb) col.setXYZ(i, v * rgb[3 * i], v * rgb[3 * i + 1], v * rgb[3 * i + 2]);
    else col.setXYZ(i, v * WARM[0], v * WARM[1], v * WARM[2]);
  }
  P.geometry.setDrawRange(0, n);
  pos.needsUpdate = true; col.needsUpdate = true;
}
