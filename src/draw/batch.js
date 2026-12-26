import * as THREE from 'three';
import { swaying } from './wind.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';

const topOf = g => {
  const p = g.attributes.position.array;
  let y = -Infinity;
  for (let i = 1; i < p.length; i += 3) if (p[i] > y) y = p[i];
  return y;
};

export class Batch {
  constructor() { this.parts = []; this.count = 0; }

  add(geometry, colour, fader = null, base = 1, sway = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (fader && fader.high && topOf(g) > TUNE.walls.waist + TUNE.walls.sill) fader = fader.high;
    const n = g.attributes.position.count, grain = this.grainOf ? this.grainOf(colour, g) : 0;
    this.parts.push({ g, rgb: new THREE.Color(colour).toArray(), fader, base, sway, grain, start: this.count, n });
    this.count += n;
    return this;
  }

  tag(name, from = this.parts.length - 1) {
    for (let i = Math.max(0, from); i < this.parts.length; i++) this.parts[i].tag = name;
    return this;
  }

  grain(kind, from = this.parts.length - 1) {
    for (let i = Math.max(0, from); i < this.parts.length; i++) this.parts[i].grain = kind;
    return this;
  }

  append(other) {
    for (const p of other.parts) { this.parts.push({ ...p, start: this.count }); this.count += p.n; }
    return this;
  }

  get sways() { return this.parts.some(p => p.sway); }

  geometry(alpha = false) {
    const k = alpha ? 4 : 3;
    const pos = new Float32Array(this.count * 3), nrm = new Float32Array(this.count * 3), col = new Float32Array(this.count * k);
    for (const p of this.parts) {
      pos.set(p.g.attributes.position.array, p.start * 3);
      nrm.set(p.g.attributes.normal.array, p.start * 3);
      const own = p.g.attributes.aRgb && p.g.attributes.aRgb.array;
      for (let i = 0; i < p.n; i++) {
        const o = (p.start + i) * k, rgb = own || p.rgb, j = own ? i * 3 : 0;
        col[o] = rgb[j]; col[o + 1] = rgb[j + 1]; col[o + 2] = rgb[j + 2];
        if (alpha) col[o + 3] = 1;
      }
    }
    const g = new THREE.BufferGeometry();
    if (this.parts.some(p => p.grain)) {
      const gr = new Float32Array(this.count);
      for (const p of this.parts) if (p.grain) gr.fill(p.grain, p.start, p.start + p.n);
      g.setAttribute('aGrain', new THREE.BufferAttribute(gr, 1));
    }
    if (this.sways) {
      const sw = new Float32Array(this.count);
      for (const p of this.parts) if (p.sway) sw.fill(p.sway, p.start, p.start + p.n);
      g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, k));
    const tags = this.parts.filter(p => p.tag).map(p => [p.tag, p.start, p.start + p.n]);
    if (tags.length) g.userData.tags = tags;
    return g;
  }

  mesh({ cast = true, sway = 0 } = {}) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const m = new THREE.Mesh(this.geometry(), this.sways ? swaying(mat, sway) : mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  }
}

export const box = (x0, y0, z0, x1, y1, z1) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
export const rectBox = (r, y0, y1) => box(r[0], y0, r[1], r[2], y1, r[3]);
export function openBox(r, y0, y1, open) {
  const g = rectBox(r, y0, y1).toNonIndexed(), k = open === 'top' ? 2 : 3, out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name], n = a.itemSize, arr = a.array;
    out.setAttribute(name, new THREE.Float32BufferAttribute([...arr.slice(0, 6 * k * n), ...arr.slice(6 * (k + 1) * n)], n));
  }
  return out;
}
export const post = (x, z, r, y0, y1, seg = 8, rTop = r) =>
  new THREE.CylinderGeometry(rTop, r, y1 - y0, seg).translate(x, (y0 + y1) / 2, z);
export const blob = (x, y, z, rx, ry, rz, detail = 1) =>
  new THREE.IcosahedronGeometry(1, detail).scale(rx, ry, rz).translate(x, y, z);
export const flat = (r, y) =>
  new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1]).rotateX(-Math.PI / 2).translate((r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2);
export const disc = (x, z, r, y, seg = 18) => new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2).translate(x, y, z);
export function strip(ax, az, bx, bz, width, y) {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  return new THREE.PlaneGeometry(len, width).rotateX(-Math.PI / 2).rotateY(Math.atan2(-dz, dx))
    .translate((ax + bx) / 2, y, (az + bz) / 2);
}

export function triangles(tris, inside, twoSided = false) {
  const out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [p, q, r] of tris) {
    a.set(...p); b.set(...q); c.set(...r);
    n.subVectors(b, a).cross(c.clone().sub(a));
    const flip = inside && n.dot(a.clone().sub(inside)) < 0;
    out.push(...(flip ? [p, r, q] : [p, q, r]));
    if (twoSided) out.push(...(flip ? [p, q, r] : [p, r, q]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.flat(), 3));
  g.computeVertexNormals();
  return g;
}

export function hipRoof(x0, z0, x1, z1, y, h) {
  const w = x1 - x0, d = z1 - z0, along = w >= d, half = (along ? d : w) / 2;
  const r0 = along ? [x0 + half, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z0 + half];
  const r1 = along ? [x1 - half, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z1 - half];
  const c = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  const tris = along
    ? [[c[0], c[1], r1], [c[0], r1, r0], [c[2], c[3], r0], [c[2], r0, r1], [c[3], c[0], r0], [c[1], c[2], r1]]
    : [[c[1], c[2], r1], [c[1], r1, r0], [c[3], c[0], r0], [c[3], r0, r1], [c[0], c[1], r0], [c[2], c[3], r1]];
  return triangles(tris, new THREE.Vector3((x0 + x1) / 2, y - 1, (z0 + z1) / 2));
}
