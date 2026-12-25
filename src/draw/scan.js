import * as THREE from 'three';
import { TUNE } from '../tune.js?v=49f6089';
import { eachFootprintCell, findVoids } from '../voids.js?v=49f6089';

const _m = new THREE.Matrix4(), _i = new THREE.Matrix4(), _v = new THREE.Vector3(), _c = new THREE.Color(), _ic = new THREE.Color();

export function sceneTriangles(root, { skip = null } = {}) {
  root.updateWorldMatrix(true, true);
  const out = [];
  const walk = (o, tag) => {
    if (!o.visible || o.userData.character || (skip && skip(o))) return;
    tag = o.userData.tag || tag;
    if (o.isMesh && !o.isSkinnedMesh) meshTriangles(o, out, tag);
    for (const c of o.children) walk(c, tag);
  };
  let p = root.parent, tag = null;
  while (p && !tag) { tag = p.userData.tag || null; p = p.parent; }
  walk(root, tag);
  return out;
}

function label(mesh) {
  if (mesh.name) return mesh.name;
  let p = mesh.parent;
  while (p && !p.name) p = p.parent;
  return `${p ? p.name : 'scene'}/${mesh.type}#${mesh.parent ? mesh.parent.children.indexOf(mesh) : 0}`;
}

function meshTriangles(mesh, out, meshTag) {
  const g = mesh.geometry, pos = g && g.attributes.position;
  if (!pos) return;
  const idx = g.index, col = g.attributes.color, n = idx ? idx.count : pos.count;
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const groups = Array.isArray(mesh.material) && g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
  const name = label(mesh), count = mesh.isInstancedMesh ? mesh.count : 1, tags = g.userData.tags || [];
  const tagAt = t => { for (const [tag, a, b] of tags) if (t >= a && t < b) return tag; return meshTag || null; };
  for (let k = 0; k < count; k++) {
    _m.copy(mesh.matrixWorld);
    if (mesh.isInstancedMesh) { mesh.getMatrixAt(k, _i); _m.multiply(_i); }
    const ic = mesh.isInstancedMesh && mesh.instanceColor ? (mesh.getColorAt(k, _ic), _ic) : null, flip = _m.determinant() < 0;
    for (const gr of groups) {
      const mat = mats[gr.materialIndex || 0];
      if (!mat || mat.visible === false || mat.colorWrite === false) continue;
      const vc = mat.vertexColors && col, key = mat.type + (mat.map ? ':' + (mat.map.name || mat.map.uuid) : '');
      const end = Math.min(n, gr.start + gr.count);
      for (let t = gr.start; t + 2 < end; t += 3) {
        const v = [0, 1, 2].map(j => (idx ? idx.getX(t + j) : t + j));
        let r = 0, gg = 0, bb = 0, alpha = 0;
        for (const i of v) {
          if (vc) { r += col.getX(i); gg += col.getY(i); bb += col.getZ(i); } else { r += 1; gg += 1; bb += 1; }
          alpha = Math.max(alpha, (vc && col.itemSize === 4 ? col.getW(i) : 1) * mat.opacity);
        }
        if ((mat.alphaTest > 0 && alpha < mat.alphaTest) || (mat.transparent && alpha <= 0)) continue;
        _c.setRGB(r / 3, gg / 3, bb / 3, THREE.LinearSRGBColorSpace);
        if (mat.color) _c.multiply(mat.color);
        if (ic) _c.multiply(ic);
        const p = v.map(i => _v.fromBufferAttribute(pos, i).applyMatrix4(_m).toArray());
        out.push({ a: p[0], b: flip ? p[2] : p[1], c: flip ? p[1] : p[2], mesh: name, colour: '#' + _c.getHexString(),
          side: mat.side, transparent: !!mat.transparent, depthWrite: mat.depthWrite !== false, offset: !!mat.polygonOffset, material: key,
          tag: tagAt(v[0]) });
      }
    }
  }
}

const OPEN = st => (st && st.footpath ? [[st.road[0], st.road[3], st.road[2], st.footpath[1]]] : []);

function opening(occ, w, h, k) {
  const sum = new Int32Array((w + 1) * (h + 1)), W = w + 1;
  const rect = (a, i0, j0, i1, j1) => a[j1 * W + i1] - a[j0 * W + i1] - a[j1 * W + i0] + a[j0 * W + i0];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) sum[(j + 1) * W + i + 1] = occ[j * w + i] + sum[j * W + i + 1] + sum[(j + 1) * W + i] - sum[j * W + i];
  const core = new Uint8Array(w * h);
  for (let j = 0; j + k <= h; j++) for (let i = 0; i + k <= w; i++) if (rect(sum, i, j, i + k, j + k) === k * k) core[j * w + i] = 1;
  const cs = new Int32Array((w + 1) * (h + 1));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cs[(j + 1) * W + i + 1] = core[j * w + i] + cs[j * W + i + 1] + cs[(j + 1) * W + i] - cs[j * W + i];
  const out = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const i0 = Math.max(0, i - k + 1), j0 = Math.max(0, j - k + 1);
    if (rect(cs, i0, j0, i + 1, j + 1) > 0) out[j * w + i] = 1;
  }
  return out;
}

export function groundTops(tris, { cell = TUNE.voids.cell, bounds }) {
  const V = TUNE.voids, i0 = Math.floor(bounds.x[0] / cell), j0 = Math.floor(bounds.z[0] / cell);
  const w = Math.ceil(bounds.x[1] / cell) - i0, h = Math.ceil(bounds.z[1] / cell) - j0;
  const topY = new Float32Array(w * h).fill(-Infinity), filler = new Uint8Array(w * h).fill(1);
  const n = Math.max(1, Math.round(cell / V.fine)), f = cell / n, fw = w * n, fh = h * n, occ = new Uint8Array(fw * fh);
  const fi0 = i0 * n, fj0 = j0 * n;
  for (const t of tris) {
    if (!t.depthWrite) continue;
    const P = [t.a, t.b, t.c], xs = P.map(p => p[0]), zs = P.map(p => -p[2]), ys = P.map(p => p[1]);
    const top = Math.max(...ys);
    if (top > V.tall) {
      if (t.tag === 'thin') continue;
      const x0 = Math.min(...xs) / f, x1 = Math.max(...xs) / f, z0 = Math.min(...zs) / f, z1 = Math.max(...zs) / f;
      const a0 = Math.max(0, Math.floor(x0) - fi0), a1 = Math.min(fw - 1, Math.max(Math.floor(x0), Math.ceil(x1) - 1) - fi0);
      const b0 = Math.max(0, Math.floor(z0) - fj0), b1 = Math.min(fh - 1, Math.max(Math.floor(z0), Math.ceil(z1) - 1) - fj0);
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) occ[j * fw + i] = 1;
      continue;
    }
    if (top > V.ground) continue;
    const ux = t.b[0] - t.a[0], uy = t.b[1] - t.a[1], uz = t.b[2] - t.a[2], vx = t.c[0] - t.a[0], vy = t.c[1] - t.a[1], vz = t.c[2] - t.a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nn = Math.hypot(nx, ny, nz);
    if (!(nn > 0) || Math.abs(ny) < 0.99 * nn || (t.side === 0 && ny < 0) || (t.side === 1 && ny > 0)) continue;
    const y = (ys[0] + ys[1] + ys[2]) / 3, isFiller = t.tag === 'filler' ? 1 : 0;
    const a0 = Math.max(0, Math.ceil(Math.min(...xs) / cell - 0.5) - i0), a1 = Math.min(w - 1, Math.floor(Math.max(...xs) / cell - 0.5) - i0);
    const b0 = Math.max(0, Math.ceil(Math.min(...zs) / cell - 0.5) - j0), b1 = Math.min(h - 1, Math.floor(Math.max(...zs) / cell - 0.5) - j0);
    const d = (xs[1] - xs[0]) * (zs[2] - zs[0]) - (xs[2] - xs[0]) * (zs[1] - zs[0]);
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) {
      const k = j * w + i;
      if (y <= topY[k]) continue;
      const x = (i + i0 + 0.5) * cell, z = (j + j0 + 0.5) * cell;
      const s = ((xs[1] - x) * (zs[2] - z) - (xs[2] - x) * (zs[1] - z)) / d, u = ((xs[2] - x) * (zs[0] - z) - (xs[0] - x) * (zs[2] - z)) / d;
      if (s < -1e-9 || u < -1e-9 || s + u > 1 + 1e-9) continue;
      topY[k] = y; filler[k] = isFiller;
    }
  }
  const broad = opening(occ, fw, fh, Math.max(1, Math.round(V.broad / f)));
  const out = new Map();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let tall = false;
    for (let b = j * n; b < (j + 1) * n && !tall; b++) for (let a = i * n; a < (i + 1) * n; a++) if (broad[b * fw + a]) { tall = true; break; }
    out.set(`${i + i0},${j + j0}`, { top: filler[j * w + i] ? 'filler' : 'designed', tall });
  }
  return out;
}

export function voidSweep(game, scene, { extraViews = [] } = {}) {
  const V = TUNE.voids, H = TUNE.haze, cell = V.cell, B = game.world.bounds;
  const reach = H.depth * Math.min(1, V.hazeCut / H.alpha[0]);
  const bounds = { x: [B.x[0] - reach, B.x[1] + reach], z: [B.z[0] - reach, B.z[1] + reach] };
  const i0 = Math.ceil(bounds.x[0] / cell - 0.5), i1 = Math.floor(bounds.x[1] / cell - 0.5);
  const j0 = Math.ceil(bounds.z[0] / cell - 0.5), j1 = Math.floor(bounds.z[1] / cell - 0.5), w = i1 - i0 + 1;
  const seenAt = new Uint8Array(w * (j1 - j0 + 1));
  const mark = (i, j) => { if (i >= i0 && i <= i1 && j >= j0 && j <= j1) seenAt[(j - j0) * w + i - i0] = 1; };
  const views = [...extraViews], g = game.grid, pg = game.personGrid, n = Math.max(1, Math.round(V.step / g.cell));
  for (let j = Math.floor(n / 2); j < g.h; j += n) for (let i = Math.floor(n / 2); i < g.w; i += n) {
    if (g.blocked[j * g.w + i] && pg.blocked[j * pg.w + i]) continue;
    const x = g.x0 + (i + 0.5) * g.cell, z = g.z0 + (j + 0.5) * g.cell;
    for (let k = 0; k < 8; k++) views.push({ x, z, yaw: k * Math.PI / 4 });
  }
  for (const v of views) eachFootprintCell(v, cell, mark);
  const seen = new Set(), open = OPEN(game.world.street);
  seenAt.forEach((s, k) => {
    if (!s) return;
    const i = (k % w) + i0, j = Math.floor(k / w) + j0, x = (i + 0.5) * cell, z = (j + 0.5) * cell;
    if (!open.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3])) seen.add(`${i},${j}`);
  });
  const tops = groundTops(sceneTriangles(scene.getObjectByName('world') || scene),
    { cell, bounds: { x: [bounds.x[0] - V.near, bounds.x[1] + V.near], z: [bounds.z[0] - V.near, bounds.z[1] + V.near] } });
  return findVoids(seen, tops, { near: V.near, min: V.min, cell });
}
