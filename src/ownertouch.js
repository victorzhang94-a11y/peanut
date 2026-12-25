import { TUNE } from './tune.js?v=49f6089';
import { burst } from './touch.js?v=49f6089';
import { react } from './peanut.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { handsFull } from './feeding.js?v=49f6089';
import { lunchBusy } from './cook.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { openNear } from './ownerday.js?v=49f6089';
import { benchFree } from './offers.js?v=49f6089';
import { openCell } from './route.js?v=49f6089';
import { los } from './geom.js?v=49f6089';
import { powerOut } from './powercut.js?v=49f6089';

export const OT_KEYS = new Set(['otCurtainShut', 'otCurtainOpen', 'otFluff', 'otBed', 'otLampOn', 'otLampOff', 'otSwing', 'otLeaves']);
const FLUFF = ['entry_beanbag', 'bed2_beanbag', 'study_sofa', 'couch_chaise', 'outdoor_lounge', 'loveseat'];
const OT = () => TUNE.ownerTouch;

const BY = new WeakMap();
function spot(g, id) {
  const S = g.touch;
  if (!S) return null;
  let m = BY.get(S);
  if (!m) { m = new Map(S.spots.map(s => [s.id, s])); BY.set(S, m); }
  return m.get(id) || null;
}

export function windowsOf(game) {
  const out = [];
  if (!game.touch) return out;
  for (const s of game.touch.spots) {
    const m = /^curtain:(\d+):0$/.exec(s.id);
    if (m && spot(game, `curtain:${m[1]}:1`)) out.push({ i: +m[1], ids: [s.id, `curtain:${m[1]}:1`] });
  }
  return out;
}

const alongX = s => s.rect[2] - s.rect[0] >= s.rect[3] - s.rect[1];
export function curtainStretch(s, p) {
  const x = alongX(s), lo = x ? s.rect[0] : s.rect[1], hi = x ? s.rect[2] : s.rect[3], plo = x ? p.rect[0] : p.rect[1], phi = x ? p.rect[2] : p.rect[3];
  const first = lo < plo, edge = first ? lo : hi, mid = first ? (hi + plo) / 2 : (phi + lo) / 2;
  return { ax: x ? 0 : 2, edge, k: Math.abs(mid - edge) / Math.max(1e-3, hi - lo) };
}

export function sunSpot(game, i) {
  const a = spot(game, `curtain:${i}:0`), b = spot(game, `curtain:${i}:1`);
  if (!a || !b) return null;
  const x = alongX(a), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, w = game.world;
  const room = (w.indoor || []).map(id => w.rooms[id]).find(r => r && mx >= r[0] - 0.3 && mx <= r[2] + 0.3 && mz >= r[1] - 0.3 && mz <= r[3] + 0.3);
  const cx = room ? (room[0] + room[2]) / 2 : mx, cz = room ? (room[1] + room[3]) / 2 : mz;
  const p = x ? [mx, mz + Math.sign(cz - mz || 1) * OT().sunIn] : [mx + Math.sign(cx - mx || 1) * OT().sunIn, mz];
  return openNear(game, p);
}

const free = g => !!g.touch && benchFree(g) && !handsFull(g) && !lunchBusy(g) && !g.owner.carrying;

export function ownerTouchOffers(game) {
  if (!game.touch) return;
  const near = [0, 0], Y = { t: NaN, v: false };
  const yields = g => {
    if (Y.t !== g.time) { Y.t = g.time; Y.v = g.offers.some(e => e.up && !e.otouch && !e.beside && e.reach !== Infinity && e.key !== 'leadOn'); }
    return Y.v;
  };
  const nearest = (g, r) => { const o = g.owner; near[0] = Math.min(r[2], Math.max(r[0], o.x)); near[1] = Math.min(r[3], Math.max(r[1], o.z)); return near; };
  const add = (key, ids, when, reach = OT().reach, extra = null) => game.offers.push({ key, reach, sight: true, get rank() { return yields(game) ? OT().rank : OT().over; }, otouch: { key, ids, ...extra },
    at: g => { const s = spot(g, ids[0]); if (!s) return null; const t = ids[1] && spot(g, ids[1]); return nearest(g, t ? span(s, t) : s.rect); },
    when: g => free(g) && when(g) });
  for (const w of windowsOf(game)) {
    const shut = g => { const s = spot(g, w.ids[0]); return !!s && s.shut === 1; };
    add('otCurtainShut', w.ids, g => !shut(g), OT().window, { win: w.i });
    add('otCurtainOpen', w.ids, shut, OT().window, { win: w.i });
  }
  for (const s of game.touch.spots) {
    const id = s.id, ids = [id], lit = g => { const q = spot(g, id); return !!q && q.lit === 1; };
    if (s.kind === 'lamp') { add('otLampOn', ids, g => !lit(g) && !powerOut(g)); add('otLampOff', ids, g => lit(g) && !powerOut(g)); }
    else if (FLUFF.includes(id)) add('otFluff', ids, () => true);
    else if (id === 'dog_bed') add('otBed', ids, () => true);
    else if (s.kind === 'swing') add('otSwing', ids, () => true);
    else if (s.kind === 'pile') add('otLeaves', ids, g => { const q = spot(g, id); return !!q && !q.gone; });
  }
}
const SPAN = [0, 0, 0, 0];
function span(a, b) {
  SPAN[0] = Math.min(a.rect[0], b.rect[0]); SPAN[1] = Math.min(a.rect[1], b.rect[1]);
  SPAN[2] = Math.max(a.rect[2], b.rect[2]); SPAN[3] = Math.max(a.rect[3], b.rect[3]);
  return SPAN;
}

function her(game, kind, id, x, z, lx, lz) {
  const d = game.dog;
  if (!d || d.player) return false;
  const th = d.thing, was = { id: th.id, wind: th.wind, x: th.x, z: th.z, lx: th.lx, lz: th.lz, ball: th.ball };
  Object.assign(th, { id, wind: 0, x, z, lx, lz, ball: null });
  if (react(d, game, kind)) return true;
  Object.assign(th, was);
  return false;
}

function poke(game, s, k, dir) {
  s.t = 0; s.k = k; s.dir = dir; s.cool = TUNE.touch.cool;
  game.touch.at[0] = s.x; game.touch.at[1] = s.z;
}

export function tapOwnerTouch(game, offer) {
  const ot = offer && offer.otouch;
  if (!ot || !game.touch) return;
  const s = spot(game, ot.ids[0]);
  if (!s) return;
  const o = game.owner, C = OT(), ev = game.events;
  const t = ot.ids[1] ? spot(game, ot.ids[1]) : null, mx = t ? (s.x + t.x) / 2 : s.x, mz = t ? (s.z + t.z) / 2 : s.z;
  const dir = Math.atan2(mx - o.x, mz - o.z);
  o.heading = dir;
  switch (ot.key) {
    case 'otCurtainShut': case 'otCurtainOpen': {
      const shut = ot.key === 'otCurtainShut' ? 1 : 0;
      for (const q of [s, t]) { q.shut = shut; if (q.shutK === undefined) q.shutK = 1 - shut; poke(game, q, C.curtainK, dir); }
      game.touch.at[0] = mx; game.touch.at[1] = mz;
      cue(o, 'toss');
      ev.push('otouch:curtain');
      const h = game.day ? clockHours(game.day) : C.sun[0];
      if (!shut && h >= C.sun[0] && h <= C.sun[1]) { const p = sunSpot(game, ot.win); if (p) her(game, 'wanderIn', 'otouch', p[0], p[1], mx, mz); }
      return;
    }
    case 'otLampOn': case 'otLampOff':
      s.lit = ot.key === 'otLampOn' ? 1 : 0;
      if (s.litK === undefined) s.litK = 1 - s.lit;
      poke(game, s, C.lampK, dir);
      cue(o, 'toss');
      ev.push('otouch:lamp');
      return;
    case 'otFluff': case 'otBed':
      poke(game, s, C.fluff, dir);
      cue(o, 'crouch', C.crouch);
      ev.push('otouch:fluff');
      if (ot.key === 'otBed') her(game, 'wanderIn', 'otouch', s.x, s.z, o.x, o.z);
      return;
    case 'otSwing':
      poke(game, s, C.push, dir);
      cue(o, 'toss');
      ev.push('otouch:swing');
      her(game, 'watch', 'otouch', game.dog.x, game.dog.z, s.x, s.z);
      return;
    case 'otLeaves':
      if (s.gone) return;
      poke(game, s, 1, dir);
      if (game.fx) burst(game, game.touch, s, dir);
      else s.gone = true;
      cue(o, 'toss');
      ev.push('otouch:leaves');
      her(game, 'comeSit', 'otouch', s.x, s.z, s.x, s.z);
      return;
    default:
  }
}

export function stepOwnerTouch(game, dt) {
  const S = game.touch;
  if (!S || !(dt > 0)) return;
  const C = OT(), a = dt / C.slide, b = dt / C.glowFor, out = powerOut(game);
  for (const s of S.spots) {
    if (s.shut !== undefined) s.shutK = s.shut > s.shutK ? Math.min(s.shut, s.shutK + a) : Math.max(s.shut, s.shutK - a);
    if (s.lit !== undefined) { const to = out ? 0 : s.lit; s.litK = to > s.litK ? Math.min(to, s.litK + b) : Math.max(to, s.litK - b); }
  }
}

export function ownerTouchHook(game, id, done, stay = false) {
  if (!game.touch || !id) return;
  const o = game.owner, win = /^curtain:(\d+)$/.exec(id);
  let x, z, s;
  if (win) {
    const p = sunSpot(game, +win[1]);
    s = spot(game, `curtain:${win[1]}:0`);
    if (!p || !s) return;
    [x, z] = p;
    if (done) for (const q of [s, spot(game, `curtain:${win[1]}:1`)]) { q.shut = 1; q.shutK = 1; }
  } else {
    s = spot(game, id);
    if (!s) return;
    const r = s.rect, g = game.grid, out = OT().hookOut, W = game.world, rects = W.walls;
    const room = (W.indoor || []).map(k => W.rooms[k]).find(q => q && s.x >= q[0] && s.x <= q[2] && s.z >= q[1] && s.z <= q[3]);
    const mid = room ? [(room[0] + room[2]) / 2, (room[1] + room[3]) / 2] : [s.x, s.z + 1];
    let best = null, bestD = Infinity;
    for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, px = s.x + Math.cos(a) * ((r[2] - r[0]) / 2 + out), pz = s.z + Math.sin(a) * ((r[3] - r[1]) / 2 + out);
      if (room && !(px >= room[0] && px <= room[2] && pz >= room[1] && pz <= room[3])) continue;
      if ((g && !openCell(g, px, pz)) || !los(px, pz, s.x, s.z, rects)) continue;
      const d = Math.hypot(px - mid[0], pz - mid[1]) + 2 * Math.abs(pz - s.z);
      if (d < bestD) { bestD = d; best = [px, pz]; }
    }
    [x, z] = best || openNear(game, [(r[0] + r[2]) / 2, r[3] + out]);
    if (done && s.kind === 'lamp') { s.lit = 1; s.litK = 1; }
  }
  if (stay) { o.heading = Math.atan2(s.x - o.x, s.z - o.z); return; }
  Object.assign(o, { x, z, vx: 0, vz: 0, path: null, target: null, heading: Math.atan2(s.x - x, s.z - z) });
  Object.assign(game.dog, { x: x + 0.7, z: z + 0.5, vx: 0, vz: 0, path: null, target: null });
}
