
export function inRect(x, z, r) {
  return x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];
}

export function segHits(ax, az, bx, bz, r) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  if (Math.abs(dx) < 1e-9) {
    if (ax < r[0] || ax > r[2]) return false;
  } else {
    let u = (r[0] - ax) / dx, v = (r[2] - ax) / dx;
    if (u > v) { const t = u; u = v; v = t; }
    if (u > t0) t0 = u;
    if (v < t1) t1 = v;
    if (t0 > t1) return false;
  }
  if (Math.abs(dz) < 1e-9) {
    if (az < r[1] || az > r[3]) return false;
  } else {
    let u = (r[1] - az) / dz, v = (r[3] - az) / dz;
    if (u > v) { const t = u; u = v; v = t; }
    if (u > t0) t0 = u;
    if (v < t1) t1 = v;
    if (t0 > t1) return false;
  }
  return true;
}

export function los(ax, az, bx, bz, rects) {
  for (let i = 0; i < rects.length; i++) if (segHits(ax, az, bx, bz, rects[i])) return false;
  return true;
}

export function collide(x, z, radius, rects) {
  const p = [x, z];
  pushOut(p, radius, rects);
  return p;
}

const STEP = 0.1, MAX_STEPS = 200;
export function slide(x, z, dx, dz, radius, rects) {
  const p = [x, z];
  slideIn(p, dx, dz, radius, rects);
  return p;
}
const ON = [0, 0];
export function slideOn(body, dx, dz, radius, rects) {
  ON[0] = body.x; ON[1] = body.z;
  slideIn(ON, dx, dz, radius, rects);
  body.x = ON[0]; body.z = ON[1];
}

function slideIn(p, dx, dz, radius, rects) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return;
  const len = Math.hypot(dx, dz), n = Math.max(1, Math.min(MAX_STEPS, Math.ceil(len / STEP)));
  if (len > n * STEP) { dx *= n * STEP / len; dz *= n * STEP / len; }
  for (let i = 0; i < n; i++) { p[0] += dx / n; p[1] += dz / n; pushOut(p, radius, rects); }
}

const RAD = Math.PI / 180;
export function glide(x, z, dx, dz, radius, rects, G) {
  const p = [x, z];
  slideIn(p, dx, dz, radius, rects);
  const len = Math.hypot(dx, dz);
  if (!(len > 1e-9)) return p;
  let nx = p[0] - (x + dx), nz = p[1] - (z + dz);
  const push = Math.hypot(nx, nz);
  if (push < 1e-6) return p;
  nx /= push; nz /= push;
  const into = dx * nx + dz * nz;
  if (into >= 0) return p;
  const tx = dx - into * nx, tz = dz - into * nz, tl = Math.hypot(tx, tz), sin = tl / len;
  const s0 = Math.sin(G.headOn * RAD), s1 = Math.sin(G.full * RAD);
  const want = len * Math.min(1, Math.max(0, (sin - s0) / (s1 - s0)));
  const moved = (p[0] - x) * tx / tl + (p[1] - z) * tz / tl;
  if (tl < 1e-9 || want <= moved + 1e-9) return p;
  slideIn(p, tx / tl * (want - moved), tz / tl * (want - moved), radius, rects);
  return p;
}

function pushOut(p, radius, rects) {
  let x = p[0], z = p[1];
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (x < r[0] - radius || x > r[2] + radius || z < r[1] - radius || z > r[3] + radius) continue;
      const cx = Math.min(Math.max(x, r[0]), r[2]);
      const cz = Math.min(Math.max(z, r[1]), r[3]);
      const dx = x - cx, dz = z - cz;
      const d = Math.hypot(dx, dz);
      if (d >= radius) continue;
      if (d < 1e-6) {
        const e0 = r[0] - radius - x, e1 = r[2] + radius - x, e2 = r[1] - radius - z, e3 = r[3] + radius - z;
        let ex = e0, ez = 0, m = Math.abs(e0);
        if (Math.abs(e1) < m) { ex = e1; m = Math.abs(e1); }
        if (Math.abs(e2) < m) { ex = 0; ez = e2; m = Math.abs(e2); }
        if (Math.abs(e3) < m) { ex = 0; ez = e3; }
        x += ex; z += ez;
      } else {
        x = cx + dx / d * radius; z = cz + dz / d * radius;
      }
    }
  }
  p[0] = x; p[1] = z;
}
