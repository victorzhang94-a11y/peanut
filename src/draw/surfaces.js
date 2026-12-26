import * as THREE from 'three';
import { box, flat } from './batch.js?v=0da81a3';
import { PAL } from './palette.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';
import { WALL_H } from './doormesh.js?v=0da81a3';

export const FLOOR_SIZE = { tiles: 0.6, boards: 0.18, bath: 0.6 };
const SURFACE = { '#eeeeea': 'tiles', '#cbb79b': 'boards', '#dcdcd6': 'bath' };
const REPEAT = { tiles: 1.2, boards: 1.44, bath: 1.2 };
const PX = 256;

export function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function tileCanvas(g, base, grout, tiles, rand, gloss) {
  const n = tiles, s = PX / n;
  g.fillStyle = grout; g.fillRect(0, 0, PX, PX);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const c = new THREE.Color(base).offsetHSL(0, 0, (rand() - 0.5) * 0.025);
    g.fillStyle = '#' + c.getHexString();
    g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
    if (gloss) {
      const grd = g.createLinearGradient(i * s, j * s, (i + 1) * s, (j + 1) * s);
      grd.addColorStop(0, 'rgba(255,255,255,0.10)'); grd.addColorStop(0.5, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.03)');
      g.fillStyle = grd; g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2);
    }
  }
}

function boardCanvas(g, rand) {
  const n = Math.round(REPEAT.boards / FLOOR_SIZE.boards), w = PX / n;
  for (let i = 0; i < n; i++) {
    const cut = rand() * PX;
    for (const [y0, y1] of [[0, cut], [cut, PX]]) {
      const c = new THREE.Color(PAL.board).offsetHSL((rand() - 0.5) * 0.01, 0, (rand() - 0.5) * 0.06);
      g.fillStyle = '#' + c.getHexString();
      g.fillRect(i * w, y0, w, y1 - y0);
      g.strokeStyle = 'rgba(80,70,60,0.10)';
      for (let k = 0; k < 4; k++) {
        const x = i * w + 2 + rand() * (w - 4);
        g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + 2, y0 + (y1 - y0) / 3, x - 2, y0 + 2 * (y1 - y0) / 3, x + 1, y1); g.stroke();
      }
    }
    g.fillStyle = PAL.boardDark; g.fillRect(i * w, cut - 0.5, w, 1);
    g.fillStyle = 'rgba(60,55,50,0.35)'; g.fillRect(i * w, 0, 1, PX);
  }
}

function floorTexture(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = PX;
  const g = c.getContext('2d'), rand = rng(kind.length * 7919 + 13);
  if (kind === 'boards') boardCanvas(g, rand);
  else if (kind === 'tiles') tileCanvas(g, PAL.tile, PAL.grout, REPEAT.tiles / FLOOR_SIZE.tiles, rand, true);
  else tileCanvas(g, PAL.bathTile, PAL.bathGrout, REPEAT.bath / FLOOR_SIZE.bath, rand, false);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function floorMeshes(data) {
  const by = { tiles: [], boards: [], bath: [] }, done = new Set();
  for (const f of data.floors) {
    const kind = f.kind === 'room' && SURFACE[f.colour];
    if (!kind) continue;
    by[kind].push(f);
    done.add(f);
  }
  const meshes = [];
  for (const kind of Object.keys(by)) {
    if (!by[kind].length) continue;
    const S = REPEAT[kind], pos = [], uv = [];
    for (const f of by[kind]) {
      const x0 = f.x, z0 = f.z, x1 = f.x + f.w, z1 = f.z + f.d;
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, 0, z); uv.push(x / S, z / S); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
    const map = typeof document === 'undefined' ? null : floorTexture(kind);
    const mat = kind === 'tiles' ? new THREE.MeshPhongMaterial({ map, shininess: 70, specular: '#3a3a3a', side: THREE.DoubleSide })
      : new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
    const m = new THREE.Mesh(g, mat);
    m.name = 'floor:' + kind;
    m.receiveShadow = true;
    meshes.push(m);
  }
  return { meshes, done };
}

const SKIRT_H = 0.077, SKIRT_T = 0.009;
export function skirting(b, data, wallAt) {
  for (const r of data.walls) {
    const f = wallAt((r[0] + r[2]) / 2, (r[1] + r[3]) / 2);
    b.fading.add(box(r[0] - SKIRT_T, 0, r[1] - SKIRT_T, r[2] + SKIRT_T, SKIRT_H, r[3] + SKIRT_T), PAL.skirting, f);
  }
}

export function wallGapCaps(walls, { maxGap, minOverlap }) {
  const caps = [];
  for (let i = 0; i < walls.length; i++) for (let j = i + 1; j < walls.length; j++) {
    const a = walls[i], b = walls[j], alongZ = a[3] - a[1] > a[2] - a[0];
    if (alongZ !== b[3] - b[1] > b[2] - b[0]) continue;
    const u = alongZ ? 0 : 1, v = 1 - u;
    const [n, f] = a[u] + a[u + 2] <= b[u] + b[u + 2] ? [a, b] : [b, a];
    const gap = f[u] - n[u + 2], s0 = Math.max(a[v], b[v]), s1 = Math.min(a[v + 2], b[v + 2]);
    if (!(gap > 1e-6 && gap <= maxGap + 1e-9 && s1 - s0 >= minOverlap - 1e-9)) continue;
    const c0 = (n[u] + n[u + 2]) / 2, c1 = (f[u] + f[u + 2]) / 2, y = Math.min(a[4], b[4]);
    caps.push(alongZ ? { x0: c0, z0: s0, x1: c1, z1: s1, y } : { x0: s0, z0: c0, x1: s1, z1: c1, y });
  }
  return caps;
}

export function gapCaps(b, data, wallAt) {
  const L = TUNE.look, walls = data.walls.map(r => [r[0], r[1], r[2], r[3], WALL_H]);
  return wallGapCaps(walls, { maxGap: L.gapMax, minOverlap: L.gapOverlap }).map(c => {
    const wall = wallAt((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2), W = TUNE.walls;
    b.fading.add(box(c.x0, c.y - L.gapCap, c.z0, c.x1, c.y, c.z1), PAL.wall, wall);
    const fader = b.fading.parts[b.fading.parts.length - 1].fader;
    if (wall && wall.cap) b.fading.add(flat([c.x0, c.z0, c.x1, c.z1], W.waist - W.lid), W.lidColour, wall.cap);
    b.ground.add(flat([c.x0, c.z0, c.x1, c.z1], 0), PAL.wall);
    return { ...c, fader };
  });
}

const HEAD = 2.2;
const F = 0.05, PROUD = 0.012, HALF = 0.04;
const HAIR = 0.003;
const DRESSING = { bed1: ['curtain', PAL.curtainTeal, 'front'], office: ['curtain', PAL.sheer], bed2: ['blind', PAL.blind] };
const FROSTED = new Set(['bath']);

export function windowLine(data, w) {
  const r = data.rooms[w.place];
  if (!r) return null;
  const side = w.side, h = side === 'front' || side === 'back';
  const c = { front: r[1], back: r[3], left: r[0], right: r[2] }[side], s0 = (h ? r[0] : r[1]) + w.at;
  return { o: h ? 'h' : 'v', c, s0, s1: s0 + w.width, into: side === 'front' || side === 'left' ? 1 : -1 };
}

export function windows(b, data, wallAt) {
  const seen = new Set();
  const W = data.windows || [];
  for (let wi = 0; wi < W.length; wi++) {
    const w = W[wi], L = windowLine(data, w);
    if (!L) continue;
    const key = `${L.o}${Math.round(L.c * 10)}:${Math.round(L.s0 * 20)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const y0 = w.sill, y1 = w.head ?? HEAD, mid = (L.s0 + L.s1) / 2;
    const f = wallAt(L.o === 'h' ? mid : L.c, L.o === 'h' ? L.c : mid);
    const piece = (s0, s1, ya, yb, d0, d1, colour, base = 1) => {
      const a = L.c + L.into * d0, z = L.c + L.into * d1, lo = Math.min(a, z), hi = Math.max(a, z);
      b.fading.add(L.o === 'h' ? box(s0, ya, lo, s1, yb, hi) : box(lo, ya, s0, hi, yb, s1), colour, f, base);
    };
    const frame = y0 < 0.05 ? PAL.alu : PAL.frame, glass = FROSTED.has(w.place) ? PAL.frosted : PAL.glass;
    piece(L.s0 + HAIR, L.s1 - HAIR, y0 > 0 ? y0 - HAIR : y0, y1 + HAIR, -HALF - 0.004, HALF + 0.004, glass);
    const T = HALF + PROUD, a = L.s0 - F + HAIR, z = L.s1 + F - HAIR;
    piece(a, L.s0 + HAIR, y0, y1 + F, -T, T, frame);
    piece(L.s1 - HAIR, z, y0, y1 + F, -T, T, frame);
    piece(a, z, y1, y1 + F, -T, T, frame);
    if (y0 > 0) piece(a, z, Math.max(0, y0 - F), y0, -T, T, frame);
    const panes = Math.max(1, Math.ceil((L.s1 - L.s0) / 0.95));
    if (w.side === 'front' && ['bed1', 'office'].includes(w.place)) (b.front || (b.front = [])).push({ x0: L.s0, x1: L.s1, y0, y1, z: L.c - T - 0.012, panes, f });
    for (let i = 1; i < panes; i++) { const s = L.s0 + (L.s1 - L.s0) * i / panes; piece(s - 0.02, s + 0.02, y0, y1, -T + 0.005, T - 0.005, frame); }
    if (y1 - y0 > 1.3) piece(L.s0 - F / 2, L.s1 + F / 2, y1 - 0.45, y1 - 0.42, -T + 0.005, T - 0.005, frame);
    if (y0 > 0.3) piece(L.s0 - F, L.s1 + F, y0 - 0.025 + HAIR, y0 + HAIR, HALF, HALF + 0.09, PAL.trim);
    const dress = DRESSING[w.place];
    if (!dress || (dress[2] && dress[2] !== w.side)) continue;
    const [how, colour] = dress;
    if (how === 'blind') {
      piece(L.s0, L.s1, y1 - 0.08, y1 + 0.02, HALF + 0.02, HALF + 0.09, PAL.trim);
      piece(L.s0 + 0.02, L.s1 - 0.02, y1 - 0.08 - (y1 - y0) * 0.4, y1 - 0.08, HALF + 0.05, HALF + 0.058, colour);
      continue;
    }
    const top = Math.min(2.38, y1 + 0.14), pw = Math.min(0.5, (L.s1 - L.s0) * 0.3);
    piece(L.s0 - 0.15, L.s1 + 0.15, top - 0.02, top, HALF + 0.1, HALF + 0.12, PAL.charcoal);
    [[L.s0 - 0.12, L.s0 - 0.12 + pw], [L.s1 + 0.12 - pw, L.s1 + 0.12]].forEach(([a, z], j) => {
      const n = 4, from = b.fading.count;
      for (let i = 0; i < n; i++) {
        const s0 = a + (z - a) * i / n, s1 = a + (z - a) * (i + 1) / n, d = i % 2 ? 0.03 : 0;
        piece(s0, s1, 0.02, top - 0.02, HALF + 0.06 + d, HALF + 0.11 + d, colour, colour === PAL.sheer ? 0.85 : 1);
      }
      if (b.touchRuns) b.touchRuns[`curtain:${wi}:${j}`] = { batch: 'fading', from, to: b.fading.count };
    });
  }
}
