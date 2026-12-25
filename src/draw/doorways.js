import { flat, disc, strip } from './batch.js?v=49f6089';
import { jambs } from './doormesh.js?v=49f6089';
import { doorways, doorwayDepth, inward, exitSpot } from '../doorways.js?v=49f6089';
import { RUGS } from './decor.js?v=49f6089';
import { STREET_TOP } from './street.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

const HAIR = 0.003;

const meets = (r, q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1];
const under = r => Math.max(0, ...Object.values(RUGS).filter(q => meets(r, q.r)).map(q => q.top));
const at = (d, s, t) => (d.o === 'h' ? [s, t] : [t, s]);

export function drawDoorways(b, data, frames) {
  const T = TUNE.doorways;
  for (const d of doorways(data)) {
    const [t0, t1] = doorwayDepth(data, d), [x0, z0] = at(d, d.a, t0 - T.over), [x1, z1] = at(d, d.b, t1 + T.over);
    const r = [x0, z0, x1, z1], st = data.street || {}, onStreet = [st.strip, st.footpath].some(q => q && meets(r, q)), rug = under(r);
    const y = Math.max(onStreet ? STREET_TOP : 0, rug ? rug + HAIR : 0) + T.lift;
    b.ground.add(flat(r, y), T.light);
    const ends = d.kind === 'opening' && d.b - d.a > T.longOpen;
    if (T.edge > 0) for (const k of [0, 1]) {
      const [s0, s1, u0, u1] = ends ? (k ? [d.b - T.edge, d.b, t0 - T.over, t1 + T.over] : [d.a, d.a + T.edge, t0 - T.over, t1 + T.over])
        : (k ? [d.a, d.b, t1 + T.over - T.edge, t1 + T.over] : [d.a, d.b, t0 - T.over, t0 - T.over + T.edge]);
      const [ex0, ez0] = at(d, s0, u0), [ex1, ez1] = at(d, s1, u1);
      b.ground.add(flat([ex0, ez0, ex1, ez1], y + HAIR), T.frame);
    }
    if (d.kind === 'opening') jambs(b.fading, d, frames(d), [t0, t1], T.doorCase, false);
  }
}

function exitMark(b, d, [x, z], up) {
  const T = TUNE.doorways, R = T.icon / 2, y = T.lift + under([x - R, z - R, x + R, z + R]);
  if (d.exit === 'sun') {
    b.ground.add(disc(x, z, R * T.disc, y, T.seg), T.sun);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      b.ground.add(strip(x + c * R * T.rays, z + s * R * T.rays, x + c * R, z + s * R, T.icon * T.ray, y), T.sun);
    }
    return;
  }
  const [ux, uz] = d.o === 'h' ? [0, up] : [up, 0], r = R * T.crown, mid = R - r;
  b.ground.add(strip(x - ux * R, z - uz * R, x + ux * mid, z + uz * mid, T.icon * T.stem, y), T.trunk);
  b.ground.add(disc(x + ux * mid, z + uz * mid, r, y + HAIR, T.seg), T.leaf);
}
