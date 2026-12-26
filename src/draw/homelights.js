import * as THREE from 'three';
import { LOOT } from '../homeloot.js?v=0da81a3';
import { SKYLIGHT } from './hisroof.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

export function makeHomeLights(roof = null, xmas = null, panes = []) {
  const pos = [], col = [], runs = [], c = new THREE.Color();
  const tri = (p, k) => p.forEach((q, i) => { pos.push(...q); col.push(c.r * k[i], c.g * k[i], c.b * k[i]); });
  const quad = (p, k) => { tri([p[0], p[1], p[2]], [k[0], k[1], k[2]]); tri([p[0], p[2], p[3]], [k[0], k[2], k[3]]); };
  const run = (kind, colour, draw, i = 0) => { c.set(colour); const from = col.length; draw(); runs.push({ kind, i, from, to: col.length, k: -1 }); };
  run('sky', '#ffc766', () => {
    const S = SKYLIGHT, x0 = S.x - S.w / 2, x1 = S.x + S.w / 2, z0 = S.z - S.d / 2, z1 = S.z + S.d / 2, y = S.y + 0.024, g = 0.75;
    quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0.8, 0.8, 0.8, 0.8]);
    const o = [[x0 - g, y, z0 - g], [x1 + g, y, z0 - g], [x1 + g, y, z1 + g], [x0 - g, y, z1 + g]], n = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([o[i], o[j], n[j], n[i]], [0, 0, 0.34, 0.34]); }
  });
  panes.forEach((p, i) => run('window', TUNE.homeStreet.windows.colour, () => {
    const w = (p.x1 - p.x0) / p.panes, g = 0.03, W = TUNE.homeStreet.windows;
    for (let j = 0; j < p.panes; j++) { const a = p.x0 + w * j + g, b = p.x0 + w * (j + 1) - g; quad([[a, p.y0 + g, p.z], [b, p.y0 + g, p.z], [b, p.y1 - g, p.z], [a, p.y1 - g, p.z]], [W.low, W.low, W.high, W.high]); }
  }, i));
  run('glint', '#fff2b8', () => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, u = [Math.cos(a), Math.sin(a)], w = [-u[1] * 0.07, u[0] * 0.07], at = (x, y) => [x, y * 0.72, y * 0.69]; tri([at(-w[0], -w[1]), at(u[0] * 0.75, u[1] * 0.75), at(w[0], w[1])], [1, 0.1, 1]); } for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, e = (i + 1) / 6 * Math.PI, at = (q, r) => [Math.cos(q) * r, Math.sin(q) * r * 0.72, Math.sin(q) * r * 0.69]; tri([[0, 0, 0], at(a, 0.42), at(e, 0.42)], [0.8, 0, 0]); } });
  const lots = new Map(); for (const q of xmas ? xmas.bulbs : []) { const k = q.kind + q.g; if (!lots.has(k)) lots.set(k, []); lots.get(k).push(q); }
  for (const list of lots.values()) run(list[0].kind, '#ffffff', () => { for (const q of list) { const r = q.kind === 'nose' ? 0.34 : 0.19; c.set(q.c); for (let i = 0; i < 6; i++) { const a = i / 3 * Math.PI, e = (i + 1) / 3 * Math.PI, at = v => [q.x + Math.cos(v) * r, q.y + Math.sin(v) * r * 0.72, q.z - 0.09 + Math.sin(v) * r * 0.69]; tri([[q.x, q.y, q.z - 0.09], at(a), at(e)], [0.95, 0, 0]); } } }, list[0].g);
  if (xmas && xmas.full) run('wash', '#ffffff', () => ['#ff5a4a', '#ffc23a', '#4fd07a', '#5a9cff', '#ff8a2a'].forEach((k, i) => { c.set(k); const x = 21.4 + i * 2.25; for (let j = 0; j < 12; j++) { const a = j / 6 * Math.PI, e = (j + 1) / 6 * Math.PI; tri([[x, 0.03 + i * 0.002, 0.2], [x + Math.cos(a) * 1.9, 0.03 + i * 0.002, 0.2 + Math.sin(a) * 1.5], [x + Math.cos(e) * 1.9, 0.03 + i * 0.002, 0.2 + Math.sin(e) * 1.5]], [0.26, 0, 0]); } }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col.map(() => 0), 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(16, 2, 1), 22);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  mesh.name = 'home:lights'; mesh.visible = false; mesh.matrixAutoUpdate = false;
  return { mesh, runs, was: Float32Array.from(col), shape: Float32Array.from(pos), at: -1, roof, xmas, panes };
}
function light(V, q, k) {
  if (Math.abs(k - q.k) < 0.02 && !(k === 0 && q.k !== 0)) return false;
  q.k = k; const a = V.mesh.geometry.attributes.color.array;
  for (let i = q.from; i < q.to; i++) a[i] = V.was[i] * k;
  return true;
}
function bulb(V, q, t, dark) {
  const X = TUNE.homeStreet.xmas, on = (X.bulb[0] + (X.bulb[1] - X.bulb[0]) * dark) * (q.kind === 'twinkle' ? V.xmas.tree : V.xmas.f).opacity;
  if (q.kind === 'chase') return on * (Math.floor(t / X.chase) % 4 === q.i ? 1 : Math.floor(t / X.chase + 3) % 4 === q.i ? 0.45 : X.off);
  if (q.kind === 'twinkle') { const u = Math.sin(t * (1.9 + q.i * 0.37) + q.i * 2.1); return on * (u > 0.1 ? 1 : X.off); }
  if (q.kind === 'nose') return on * (0.6 + 0.4 * Math.round(0.5 + 0.5 * Math.sin(t * 3)));
  if (q.kind === 'wash') return Math.max(0, dark - 0.1) * (Math.floor(t / X.chase / 2) % 2 ? 1 : 0.85);
  return Math.max(0, dark - 0.2) * (q.i === 2 ? (Math.sin(t * 9) * Math.sin(t * 2.3) > -0.1 ? 0.8 : 0.1) : 0.9);
}
function moveGlint(V, q, n) {
  const p = LOOT[n - 1], P = V.mesh.geometry.attributes.position;
  for (let i = q.from; i < q.to; i += 3) { P.array[i] = V.shape[i] + p.x; P.array[i + 1] = V.shape[i + 1] + 0.42; P.array[i + 2] = V.shape[i + 2] + p.z; }
  P.needsUpdate = true; V.at = n;
}
export function syncHomeLights(V, game, L, t, { dark, lamp = 0, indoors, near }) {
  let any = false, wrote = false;
  if (!indoors && near) for (let i = 0; i < V.runs.length; i++) {
    const q = V.runs[i]; let k = 0;
    if (q.kind === 'sky') k = Math.max(0, Math.min(1, (dark - 0.15) / 0.5)) * (V.roof ? V.roof.opacity : 1);
    else if (q.kind === 'window') { const f = V.panes[q.i].f; k = lamp * (f ? f.opacity : 1); }
    else if (q.kind === 'glint' && L.t >= 0) { if (V.at !== L.n) moveGlint(V, q, L.n); const u = L.t / TUNE.homeStreet.loot.glint; k = Math.sin(Math.PI * Math.min(1, u)) * (0.75 + 0.25 * Math.sin(t * 17)); }
    else if (q.kind !== 'glint' && V.xmas) k = bulb(V, q, t, dark);
    any = any || k > 0; wrote = light(V, q, k) || wrote;
  }
  if (V.mesh.visible !== any) V.mesh.visible = any;
  if (wrote) V.mesh.geometry.attributes.color.needsUpdate = true;
}
