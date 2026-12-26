import { dateRand } from './parkwalk.js?v=f075809';
import { sceneryLayout } from './scenery.js?v=f075809';
import { following } from './peanut/player.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

export const SECRETS = ['bone', 'glove', 'oldball'];
const r2 = v => Math.round(v * 100) / 100;
const sq = (x, z, r) => [x - r, z - r, x + r, z + r];

function worldSolids(world) {
  const box = t => [t.x - (t.rot % 180 ? t.d : t.w) / 2, t.z - (t.rot % 180 ? t.w : t.d) / 2, t.x + (t.rot % 180 ? t.d : t.w) / 2, t.z + (t.rot % 180 ? t.w : t.d) / 2];
  return [...world.walls, ...world.fences, ...world.things.filter(t => t.solid || t.kind === 'pool').map(box)];
}

function specFor(world, kind) {
  const S = TUNE.daily.secret, gate = world.doors.find(d => d.id === 'gate'), gx = (gate.a + gate.b) / 2;
  const foot = world.street.footpath, fz = (foot[1] + foot[3]) / 2, kerb = world.street.road[3], verge = world.rooms.verge;
  if (kind === 'bone') return { from: S.from.bone, area: world.rooms.garden_bed, street: false };
  if (kind === 'glove') return { from: [gx, fz], area: [gate.b, kerb, verge[2], foot[1]], street: true };
  if (kind === 'oldball') {
    const beds = sceneryLayout(world).vergeBeds, gap = b => Math.abs((b[0] + b[2]) / 2 - gx);
    const bed = beds.reduce((a, b) => (gap(b) < gap(a) ? b : a));
    return { from: [r2(bed[gx > bed[2] ? 2 : 0] + (gx > bed[2] ? 1 : -1) * S.len[1] / 2), r2(fz)], area: bed, street: true };
  }
  return null;
}

export function secretFor(date, world, kind, solids = null) {
  const S = TUNE.daily.secret, spec = specFor(world, kind);
  if (!spec) return null;
  const rand = dateRand(date, 'secretAt'), n = TUNE.asPeanut.walk.scent.glints, m = TUNE.body.r + S.clear;
  const lay = sceneryLayout(world), rects = [...(solids || worldSolids(world)), ...lay.trees.map(t => sq(t.x, t.z, t.trunk))];
  const kerb = world.street.road[3], top = world.street.footpath[3];
  const clear = ([x, z]) => (!spec.street || (z >= kerb + m && z <= top - m)) &&
    rects.every(q => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3])) >= m);
  const [fx, fz] = spec.from, a = spec.area;
  if (!clear(spec.from)) return null;
  for (let i = 0; i < S.tries; i++) {
    const ex = a[0] + rand() * (a[2] - a[0]), ez = a[1] + rand() * (a[3] - a[1]), side = rand() < 0.5 ? -1 : 1;
    const len = Math.hypot(ex - fx, ez - fz);
    if (len < S.len[0] || len > S.len[1]) continue;
    const h = 2 * S.bend * side, ang = Math.atan2(ex - fx, ez - fz), cx = (fx + ex) / 2 + Math.cos(ang) * h, cz = (fz + ez) / 2 - Math.sin(ang) * h;
    const pts = Array.from({ length: n }, (_, k) => {
      const t = (k + 1) / n, u = 1 - t;
      return [r2(u * u * fx + 2 * u * t * cx + t * t * ex), r2(u * u * fz + 2 * u * t * cz + t * t * ez)];
    });
    if (pts.every(clear)) return { kind, from: [fx, fz], x: pts[n - 1][0], z: pts[n - 1][1], pts, on: pts.map(() => false), showT: 0, found: false };
  }
  return null;
}

export function createSecret(game) {
  const k = game.daily && game.daily.secret;
  return k ? secretFor(game.date, game.world, k, game.solidRects) : null;
}

const itemOf = P => P.chaos && P.chaos.items.find(q => q.id === 'secret');
const hide = s => { s.showT = 0; s.on.fill(false); };

export function stepSecret(game, P, dt) {
  const s = P.secret, S = TUNE.daily.secret;
  if (!s || game.day.ended) return;
  const d = game.dog, it = itemOf(P);
  if (it && it.state === 'hidden') {
    const dig = s.kind === 'bone' && P.chaos.wrecks.find(q => q.id === 'garden');
    if (dig) {
      if (dig.done) { it.x = dig.x; it.z = dig.z; it.home[0] = dig.x; it.home[1] = dig.z; it.state = 'lying'; }
    } else if (!dig && s.kind !== 'bone' && Math.hypot(d.x - s.x, d.z - s.z) <= S.reach + 1e-9) {
      it.x = s.x; it.z = s.z; it.home[0] = s.x; it.home[1] = s.z; it.state = 'lying';
    }
  }
  if (s.found) return;
  if (it && P.carry === it && !following(d)) {
    s.found = true;
    hide(s);
    P.ev.push('secret:found');
    return;
  }
  if (s.showT <= 0) {
    if (Math.hypot(d.x - s.from[0], d.z - s.from[1]) <= S.near + 1e-9) { s.showT = S.show; s.on.fill(true); P.ev.push('secret:show'); }
    else return;
  }
  for (let i = 0; i < s.pts.length; i++) {
    if (s.on[i] && Math.hypot(s.pts[i][0] - d.x, s.pts[i][1] - d.z) <= S.eat + 1e-9) s.on[i] = false;
  }
  s.showT = Math.max(0, s.showT - dt);
  if (s.showT === 0) hide(s);
}

export function leaveSecret(game, P) {
  if (P && P.secret) hide(P.secret);
}
