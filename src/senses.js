import { herNose } from './discoveries.js?v=49f6089';
import { stashAt } from './peanutschemes.js?v=49f6089';
import { toyBuried, digSpot } from './gardenbed.js?v=49f6089';
import { findPath, smooth } from './nav.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { HER } from './sensewords.js?v=49f6089';
import { take, takeToy, drop } from './peanutchaos.js?v=49f6089';
import { grabMail } from './postmail.js?v=49f6089';
import { scareCat } from './calls.js?v=49f6089';
import { go } from './peanut/core.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

export const TRAIL_KINDS = ['cat', 'postie', 'jogger', 'pram', 'scooters', 'cyclist', 'stash', 'buried', 'toy', 'find'];
const PASSERS = ['jogger', 'pram', 'scooters', 'cyclist'];
const DUG = new Set(['buried', 'toy']);
const NAPS = new Set(['snooze', 'sleep', 'nap']);
const DOORBELL = new Set(['calls:ring', 'call:parcel', 'visitor:came', 'nextParcel:left', 'nextParcel:collected']);
export const EAR_ICONS = { postie: '🏍️', doorbell: '🔔', treats: '🦴', cat: '🐈', possum: '🐾' };
const RGB = { cat: [1, 0.6, 0.22], walk: [0.5, 0.78, 1], hers: [1, 0.84, 0.3], find: [0.45, 1, 0.68] };
const groupOf = kind => (kind === 'cat' ? 'cat' : kind === 'find' ? 'find' : DUG.has(kind) || kind === 'stash' ? 'hers' : 'walk');

export function createSenses(game) {
  if (!game.parkChaosOn) return null;
  const n = TUNE.senses.glints;
  return {
    k: 0, t: 0, crumbs: new Map(), trails: [], found: new Set(), refreshT: 0,
    scent: { pts: [], on: new Array(n).fill(true), rgb: new Float32Array(n * 3), showT: 0, size: TUNE.senses.size },
    ear: { kind: '', icon: '', x: 0, z: 0, t: 0 }, coolT: 0, was: { postie: false, cat: false, possum: false },
  };
}

export const sniffing = game => !!(game.asPeanut && game.asPeanut.senses && game.asPeanut.senses.k > 0);

function canSniff(game, P) {
  const d = game.dog;
  return !P.ended && !!game.day && !game.day.ended && !game.fading && !d.frenzy && !NAPS.has(d.state) && !(P.brain && P.brain.wriggle) &&
    !d.carried && P.buttons.context !== 'pSniff';
}

export function stepSenses(game, P, dt, held = false) {
  const S = P && P.senses;
  if (!S) return;
  const T = TUNE.senses, d = game.dog, B = P.buttons;
  S.t += dt;
  crumbs(game, S, T);
  const can = canSniff(game, P), on = can && !!held;
  B.sniff = can; B.sniffing = on;
  const was = S.k;
  S.k = on ? Math.min(1, S.k + dt / T.in) : Math.max(0, S.k - dt / T.out);
  d.nose = S.k;
  if (on && was === 0) S.refreshT = 0;
  if (on && (S.refreshT -= dt) <= 0) { S.refreshT = T.refresh; S.trails = trailsNow(game, P, S, T); lay(S, T); }
  S.scent.showT = on ? 1 : 0;
  if (on && S.k >= T.findAt) finds(game, P, S, T);
  ears(game, P, S, T, dt);
}


function crumbs(game, S, T) {
  const L = game.calls && game.calls.list, life = game.life;
  if (L) {
    mover(S, T, 'cat', 'cat', L.cat, L.cat && L.cat.on);
    const p = L.postie;
    mover(S, T, 'postie', 'postie', p && (p.p || p), !!p && p.on);
  }
  if (life && life.passes) for (const k of PASSERS) { const on = life.passes[k] ? life.passes[k].on : []; for (const q of on) mover(S, T, q.id, k, q, true); }
  for (const [id, m] of S.crumbs) if (S.t - m.last > T.fade) S.crumbs.delete(id);
  while (S.crumbs.size > T.keep) { let old = null; for (const [id, m] of S.crumbs) if (!old || m.n < S.crumbs.get(old).n) old = id; S.crumbs.delete(old); }
}
let made = 0;
function mover(S, T, id, kind, at, on) {
  let m = S.crumbs.get(id);
  if (!on) { if (m) m.live = false; return; }
  if (!at || !Number.isFinite(at.x) || !Number.isFinite(at.z)) return;
  if (m && !m.live && (id === 'cat' || id === 'postie')) { S.crumbs.delete(id); S.found.delete(id); m = null; }
  if (!m) { m = { kind, pts: [], last: S.t, n: made++, live: true }; S.crumbs.set(id, m); }
  const q = m.pts[m.pts.length - 1];
  if (!q || Math.hypot(at.x - q[0], at.z - q[1]) >= T.crumb) {
    m.pts.push([at.x, at.z]); m.last = S.t;
    if (m.pts.length > T.crumbs) m.pts.shift();
  }
}

function trailsNow(game, P, S, T) {
  const d = game.dog, out = [];
  for (const [id, m] of S.crumbs) {
    if (S.found.has(id) || m.pts.length < 2) continue;
    let near = Infinity;
    for (const q of m.pts) near = Math.min(near, Math.hypot(q[0] - d.x, q[1] - d.z));
    if (near <= T.range) out.push({ id, kind: m.kind, end: m.pts[m.pts.length - 1], pts: m.pts.slice(), mover: true, near });
  }
  const still = [];
  const stash = P.schemes && P.schemes.stash;
  if (stash && stash.length) still.push(['stash', 'stash', stashAt(game.world)]);
  const items = P.chaos && P.chaos.items ? P.chaos.items : [];
  for (let i = 0; i < items.length; i++) if (items[i].state === 'buried') still.push(['buried:' + i, 'buried', [items[i].x, items[i].z]]);
  if (toyBuried(game)) still.push(['toy', 'toy', digSpot(game.world).at]);
  if (game.discover) for (const f of game.discover.list) if (f.state === 'lying') still.push(['find:' + f.kind, 'find', [f.x, f.z]]);
  for (const [id, kind, end] of still) {
    if (S.found.has(id)) continue;
    const near = Math.hypot(end[0] - d.x, end[1] - d.z);
    if (near <= T.range) out.push({ id, kind, end, pts: null, mover: false, near });
  }
  out.sort((a, b) => a.near - b.near);
  out.length = Math.min(out.length, T.most);
  for (const tr of out) if (!tr.mover) tr.pts = wayTo(game, tr.end, T);
  return out;
}
function wayTo(game, end, T) {
  const d = game.dog, from = [d.x, d.z];
  const path = game.grid ? findPath(game.grid, from, end) : null;
  const way = path && path.length >= 2 ? smooth(path, game.solidRects || game.world.walls || []) : [from, end];
  way[way.length - 1] = [end[0], end[1]];
  return cut(way, T.skip);
}
function cut(pts, k) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > k) { const u = k / l; return [[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ...pts.slice(i)]; }
    k -= l;
  }
  return [pts[pts.length - 1]];
}

function lay(S, T) {
  const sc = S.scent, n = sc.on.length, list = S.trails, share = list.length ? Math.min(T.per, Math.floor(n / list.length)) : 0;
  sc.pts.length = 0;
  for (const tr of list) {
    const len = lengthOf(tr.pts), m = Math.max(1, Math.min(share, Math.floor(len / T.gap) + 1)), rgb = RGB[groupOf(tr.kind)];
    for (let j = 0; j < m; j++) {
      const at = along(tr.pts, m === 1 ? len : len * j / (m - 1)), i = sc.pts.length;
      sc.pts.push(at);
      sc.rgb[3 * i] = rgb[0]; sc.rgb[3 * i + 1] = rgb[1]; sc.rgb[3 * i + 2] = rgb[2];
    }
  }
}
function lengthOf(pts) { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; }
function along(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= l || i === pts.length - 1) { const u = l > 0 ? Math.min(1, s / l) : 1; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
    s -= l;
  }
  return [pts[0][0], pts[0][1]];
}

function finds(game, P, S, T) {
  const d = game.dog, [nx, nz] = herNose(d);
  for (let i = 0; i < S.trails.length; i++) {
    const tr = S.trails[i];
    if (tr.kind === 'find') {
      const f = game.discover && game.discover.list.find(q => 'find:' + q.kind === tr.id);
      if (!f || f.state !== 'lying') { S.trails.splice(i, 1); lay(S, T); return; }
      continue;
    }
    const ends = tr.mover ? tr.pts.slice(-T.ends) : [tr.end];
    if (!ends.some(q => Math.hypot(q[0] - nx, q[1] - nz) <= T.reach)) continue;
    S.found.add(tr.id);
    S.trails.splice(i, 1); lay(S, T);
    const c = d.cue, busy = !!c && !!c.kind && c.t < c.dur;
    if (!busy) {
      if (DUG.has(tr.kind)) cue(d, 'dig', T.digFor);
      else { cue(d, 'stare', T.sniffFor); d.cue.how = 'lost'; d.cue.lx = tr.end[0]; d.cue.lz = tr.end[1]; }
    }
    P.ev.push('sniff:find');
    if (prize(game, P, tr)) P.ev.push('sniff:got');
    if (!game.thought) { game.thought = { text: HER[tr.kind], t: TUNE.asPeanut.thoughts.for, pop: true }; P.ev.push('thought'); }
    return;
  }
}

function prize(game, P, tr) {
  const d = game.dog, k = tr.kind;
  const mouth = it => { if (P.carry && P.carry !== it) drop(game, P); if (P.carry !== it) take(game, P, it); return true; };
  if (k === 'stash') {
    const S = P.schemes && P.schemes.stash, it = S && S.pop();
    return !!it && mouth(it);
  }
  if (k === 'buried') {
    const it = P.chaos && P.chaos.items[+tr.id.split(':')[1]];
    return !!it && it.state === 'buried' && mouth(it);
  }
  if (k === 'toy') {
    if (!game.garden || game.garden.toy !== 'buried') return false;
    game.garden.toy = 'home'; game.events.push('garden:found');
    if (P.carry !== P.chaos.toy) { if (P.carry) drop(game, P); takeToy(game, P); }
    return true;
  }
  if (k === 'postie') {
    const M = game.calls && game.calls.mail;
    if (!M || M.grabbed) return false;
    let l = M.letters.find(q => q.state === 'lying' || q.state === 'next');
    if (!l && !M.dropped) { M.dropped = true; l = M.letters[0]; Object.assign(l, { state: 'lying', x: tr.end[0], z: tr.end[1], k: 1 }); }
    if (!l) return false;
    grabMail(game, P, l);
    return true;
  }
  if (k === 'cat') {
    if (!scareCat(game)) { cue(d, 'rear'); game.events.push('calls:bark'); }
    return true;
  }
  if (PASSERS.includes(k)) { if (!d.frenzy) go(d, 'munch', game); return true; }
  return false;
}


function ears(game, P, S, T, dt) {
  const d = game.dog, E = S.ear;
  if (S.coolT > 0) S.coolT = Math.max(0, S.coolT - dt);
  if (E.t > 0) { E.t = Math.max(0, E.t - dt); follow(game, E); }
  if (d.perkT > 0) { d.perkT = Math.max(0, d.perkT - dt); if (d.perkAt && E.t > 0) { d.perkAt[0] = E.x; d.perkAt[1] = E.z; } }
  const L = game.calls && game.calls.list, pos = game.life && game.life.possum;
  const heard = [];
  const rise = (key, on, at) => { if (on && !S.was[key] && at) heard.push([key, at.x, at.z]); S.was[key] = !!on; };
  if (L) {
    const p = L.postie;
    rise('postie', !!p && p.on, p && (p.p || p));
    rise('cat', !!L.cat && L.cat.on, L.cat);
  }
  rise('possum', !!pos && pos.state === 'on', pos);
  const ev = game.events;
  for (let i = 0; i < ev.length; i++) {
    if (DOORBELL.has(ev[i])) { const f = frontDoor(game); if (f) heard.push(['doorbell', f[0], f[1]]); }
    else if (ev[i] === 'use:treats') { const t = game.world.things.find(q => q.id === 'treats'); if (t) heard.push(['treats', t.x, t.z]); }
  }
  if (!heard.length || S.coolT > 0 || d.frenzy || NAPS.has(d.state) || P.ended || !game.day || game.day.ended) return;
  for (const [kind, x, z] of heard) {
    if (!Number.isFinite(x) || Math.hypot(x - d.x, z - d.z) > T.hear[kind]) continue;
    Object.assign(E, { kind, icon: EAR_ICONS[kind], x, z, t: T.show });
    d.perkT = T.perk; d.perkAt = [x, z];
    S.coolT = T.cool;
    P.ev.push('ear:perk');
    return;
  }
}
function follow(game, E) {
  const L = game.calls && game.calls.list;
  let at = null;
  if (E.kind === 'postie' && L && L.postie.on) at = L.postie.p || L.postie;
  else if (E.kind === 'cat' && L && L.cat.on) at = L.cat;
  else if (E.kind === 'possum' && game.life && game.life.possum.state === 'on') at = game.life.possum;
  if (at && Number.isFinite(at.x)) { E.x = at.x; E.z = at.z; }
}
function frontDoor(game) {
  const f = game.doors && game.doors.find(q => q.manual && q.exitTo === 'frontyard');
  return f ? [f.cx, f.cz] : null;
}
