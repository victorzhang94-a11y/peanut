import { dateRand } from './parkwalk.js?v=49f6089';
import { note, youThink } from './ownerday.js?v=49f6089';
import { showHit } from './payoffs.js?v=49f6089';
import { firstGo } from './firsts.js?v=49f6089';
import { FIND } from './rewardwords.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { openCell } from './route.js?v=49f6089';
import { inRect } from './geom.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

export const FIND_KINDS = ['ball', 'frisbee', 'squeaky'];
const TRIES = 8;

export function findPick(date, lay, park, grid) {
  const R = TUNE.rewardWorld.find, rand = dateRand(date, 'parkFind');
  if (!(rand() < R.days)) return null;
  const kind = FIND_KINDS[Math.floor(rand() * FIND_KINDS.length) % FIND_KINDS.length];
  const inner = [park[0] + R.edge, park[1] + R.edge, park[2] - R.edge, park[3] - R.edge];
  const mx = (park[0] + park[2]) / 2, mz = (park[1] + park[3]) / 2;
  const hides = (kind === 'squeaky' ? (lay.shrubs || []).map(s => [s.x, s.z, s.r]) : (lay.trees || []).map(t => [t.x, t.z, t.trunk]))
    .filter(([x, z]) => inRect(x, z, park));
  if (!hides.length) return null;
  const start = Math.floor(rand() * hides.length) % hides.length;
  for (let k = 0; k < hides.length; k++) {
    const [hx, hz, hr] = hides[(start + k) % hides.length], a0 = Math.atan2(mx - hx, mz - hz), r = hr + R.out;
    for (let i = 0; i < TRIES; i++) {
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (2 * Math.PI / TRIES), x = hx + Math.sin(a) * r, z = hz + Math.cos(a) * r;
      if (inRect(x, z, inner) && (!grid || openCell(grid, x, z))) return { kind, x, z };
    }
  }
  return null;
}

export function createFind(game) {
  const p = game.street && game.street.park, pick = p && game.lay ? findPick(game.date, game.lay, p, game.grid) : null;
  return pick ? { ...pick, state: 'hidden' } : null;
}

export function stepFind(game, F) {
  const d = game.dog;
  if (!F || F.state === 'found') { if (d.findPull) d.findPull = null; return; }
  const o = game.owner, park = game.street.park, R = TUNE.rewardWorld.find, here = inRect(d.x, d.z, park) && inRect(o.x, o.z, park);
  const far = Math.hypot(d.x - F.x, d.z - F.z);
  if (F.state === 'hidden') {
    if (!here || d.frenzy || far > R.scent) return;
    F.state = 'scent';
    game.events.push('parkfind:scent');
    youThink(game, FIND.scent);
    sniffAt(d, F);
  }
  const b = game.parkBall;
  if (Math.hypot(o.x - F.x, o.z - F.z) <= R.reach && !(b && (b.state === 'mouth' || b.state === 'flying' || b.state === 'rolling'))) {
    found(game, F);
    return;
  }
  if (!inRect(d.x, d.z, park) || d.frenzy || far <= R.nose) { d.findPull = null; return; }
  const p = d.findPull || (d.findPull = [0, 0]);
  p[0] = (F.x - d.x) / far * R.pull; p[1] = (F.z - d.z) / far * R.pull;
}

function sniffAt(d, F) {
  cue(d, 'stare', TUNE.rewardWorld.find.sniff);
  d.cue.how = 'lost'; d.cue.lx = F.x; d.cue.lz = F.z;
}

function found(game, F) {
  F.state = 'found';
  game.dog.findPull = null;
  game.parkBall = { ...game.ball, x: F.x, z: F.z, y: 0, vx: 0, vz: 0, state: 'lying', px: null, pz: null, found: true, look: F.kind };
  game.events.push('parkfind:found');
  showHit(game, FIND.found, F.x, F.z);
  youThink(game, FIND[F.kind]);
  note(game, 'found', { what: F.kind });
  const W = game.ownerDay.world;
  if (W) firstGo(game, W.firsts, 'find');
}

export function leaveFind(game) {
  game.dog.findPull = null;
}

export function findHook(game, W, arg, done) {
  const p = game.street.park, R = TUNE.rewardWorld.find;
  let F = W.find;
  if (!F) {
    const t = game.lay.trees.find(q => inRect(q.x, q.z, p));
    if (!t) return;
    F = W.find = { kind: 'ball', x: t.x, z: t.z + t.trunk + R.out, state: 'hidden' };
  }
  if (FIND_KINDS.includes(arg)) F.kind = arg;
  const mx = (p[0] + p[2]) / 2, mz = (p[1] + p[3]) / 2, l = Math.hypot(mx - F.x, mz - F.z) || 1, ux = (mx - F.x) / l, uz = (mz - F.z) / l;
  const o = game.owner, d = game.dog;
  Object.assign(o, { x: F.x + ux * R.show, z: F.z + uz * R.show, vx: 0, vz: 0, heading: Math.atan2(-ux, -uz), inBed: false, couch: false });
  Object.assign(d, { x: F.x + ux * (R.show - 1) + uz * 0.6, z: F.z + uz * (R.show - 1) - ux * 0.6, vx: 0, vz: 0, heading: Math.atan2(-ux, -uz), path: null, target: null });
  F.state = 'scent';
  sniffAt(d, F);
  if (!done) return;
  Object.assign(o, { x: F.x + ux * R.reach * 0.6, z: F.z + uz * R.reach * 0.6 });
  found(game, F);
}
