
export const OPEN = 0.7;
const BAR = 0.006;
const DOORWAY = 0.5;
const pivot = (c, angle) => (angle >= 0 ? [-c.w / 2, -c.d / 2] : [c.w / 2, 0]);
const LOCAL = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

export function cratePose(world, angle, out) {
  const c = world.crate, a = Number.isFinite(angle) ? angle : 0, [px, pz] = pivot(c, a);
  const cs = Math.cos(a), sn = Math.sin(a), wx = c.x + px, wz = c.z + pz;
  const q = out || { x: 0, z: 0, angle: 0, corners: LOCAL.map(() => [0, 0]), rect: [0, 0, 0, 0], hw: c.w / 2, hd: c.d / 2 };
  const turn = (lx, lz, p) => { const dx = lx - px, dz = lz - pz; p[0] = wx + dx * cs - dz * sn; p[1] = wz + dx * sn + dz * cs; return p; };
  const mid = turn(0, 0, [0, 0]);
  q.x = mid[0]; q.z = mid[1]; q.angle = a;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < 4; i++) {
    const p = turn(LOCAL[i][0] * c.w / 2, LOCAL[i][1] * c.d / 2, q.corners[i]);
    x0 = Math.min(x0, p[0]); z0 = Math.min(z0, p[1]); x1 = Math.max(x1, p[0]); z1 = Math.max(z1, p[1]);
  }
  q.rect[0] = x0; q.rect[1] = z0; q.rect[2] = x1; q.rect[3] = z1;
  return q;
}

export function cratePoint(world, angle, u, v, out) {
  const c = world.crate, a = Number.isFinite(angle) ? angle : 0, [px, pz] = pivot(c, a), p = out || [0, 0];
  const cs = Math.cos(a), sn = Math.sin(a), dx = u - px, dz = v - pz;
  p[0] = c.x + px + dx * cs - dz * sn; p[1] = c.z + pz + dx * sn + dz * cs;
  return p;
}

export function crateParts(pose, out) {
  const parts = out || { sides: [[0, 0, 0, 0], [0, 0, 0, 0]], ends: [[0, 0, 0, 0], [0, 0, 0, 0]] };
  for (let i = 0; i < 4; i++) {
    const [ax, az] = pose.corners[i], [bx, bz] = pose.corners[(i + 1) % 4], r = (i % 2 ? parts.ends : parts.sides)[i >> 1];
    const ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez) || 1, nx = -ez / len, nz = ex / len;
    const sign = (pose.x - ax) * nx + (pose.z - az) * nz > 0 ? 1 : -1, ix = nx * sign * BAR, iz = nz * sign * BAR;
    r[0] = Math.min(ax, bx, ax + ix, bx + ix); r[1] = Math.min(az, bz, az + iz, bz + iz);
    r[2] = Math.max(ax, bx, ax + ix, bx + ix); r[3] = Math.max(az, bz, az + iz, bz + iz);
  }
  return parts;
}

export function crateHas(pose, x, z, grow = 0) {
  const a = pose.angle, cs = Math.cos(a), sn = Math.sin(a), dx = x - pose.x, dz = z - pose.z;
  const u = dx * cs + dz * sn, v = -dx * sn + dz * cs;
  return Math.abs(u) <= pose.hw + Math.max(DOORWAY, grow) && Math.abs(v) <= pose.hd + grow;
}
