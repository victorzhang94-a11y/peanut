import { inRect, los, slideOn } from './geom.js?v=49f6089';
import { sceneryLayout } from './scenery.js?v=49f6089';
import { toiletAt, indoorsAt, going } from './peanut/needs.js?v=49f6089';
import { go, next } from './peanut/core.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';
import { binsOut, binPose } from './daily.js?v=49f6089';
import { overlay } from './lang.js?v=49f6089';
import { words } from './withher.js?v=49f6089';
import * as ZH from './zh/poo.js?v=49f6089';

export const CHEEKY = new Set(['rug', 'indoors', 'sand', 'footpath', 'road', 'verge', 'play']);
const RUG = [8.75, 6.75, 9.66, 8.3];
const ADULT = new Set(['walker', 'parent']);
const NOSE = new Set(['roam', 'follow', 'come']);
const GAME_S = (TUNE.day.end - TUNE.day.start) * 3600 / TUNE.day.length;
const SNIFFING = new Set(['roam', 'follow', 'come']);
export const CROWD_EN = { oi: 'Oi, pick that up!', follow: "Bag her poo and they'll leave you be." };
export const CROWD = overlay(CROWD_EN, ZH.CROWD);
words('CROWD', CROWD_EN, CROWD);
const OI = CROWD.oi, FOLLOW = CROWD.follow;
const LAYS = new WeakMap();
const layOf = w => { let l = LAYS.get(w); if (!l) { l = sceneryLayout(w); LAYS.set(w, l); } return l; };
const box = t => [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];
const gap = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));

export function createPoo(game) {
  const T = TUNE.poo, w = game.world, lay = layOf(w), wb = w.things.find(t => t.kind === 'wheelie_bins');
  const bins = lay.bins.map(b => ({ id: b.id, kind: 'park', x: b.x, z: b.z, rect: b.rect, lid: -1 }));
  if (wb) bins.push({ id: 'wheelie', kind: 'wheelie', x: wb.x, z: wb.z, rect: box(wb), lid: -1 });
  const poos = [], wees = [], goals = [];
  for (let i = 0; i < T.most; i++) poos.push({ on: false, x: 0, z: 0, place: '', t: 0, k: i, bagging: false, hers: true, fly: 0, x0: 0, z0: 0, burst: false, ck: 0, job: null, sniffed: false, told: false, acc: false, found: false });
  for (let i = 0; i < T.wees; i++) wees.push({ on: false, x: 0, z: 0, t: 0, a: 0, acc: false, found: false });
  for (let i = 0; i < T.crowdMost; i++) goals.push({ x: 0, z: 0, speed: 0, stop: 0, face: [0, 0], crowd: true });
  return { poos, pn: 0, wees, wn: 0, bins, bags: 0, bagT: 0, bagOf: null, lastBin: null, held: [], binned: [], last: null, lieT: 0, sniff: null, offer: null, offerAt: -Infinity, carryT: 0, buzzT: 0, noseT: 0,
    crowd: { on: null, stage: 0, t: 0, members: [], n: 0, goals, mutT: 0, nodT: 0 } };
}

const placeOf = (game, x, z) => (z >= game.fence ? 'home' : inRect(x, z, game.street.park) ? 'park' : 'street');

export function landed(game, kind) {
  const P = game.poo, d = game.dog, T = TUNE.poo;
  if (!P) return;
  let bx = d.x - Math.sin(d.heading) * T.back, bz = d.z - Math.cos(d.heading) * T.back;
  const G = game.personGrid;
  const gi = G ? Math.floor((bx - G.x0) / G.cell) : -1, gj = G ? Math.floor((bz - G.z0) / G.cell) : -1;
  if (gi >= 0 && gj >= 0 && gi < G.w && gj < G.h && G.blocked[gj * G.w + gi]) { bx = d.x; bz = d.z; }
  const s = game.day ? game.day.stats : null;
  if (kind === 'weed') {
    const q = P.wees[P.wn++ % P.wees.length];
    q.on = true; q.x = d.x - Math.sin(d.heading) * 0.2; q.z = d.z - Math.cos(d.heading) * 0.2; q.t = 0; q.a = d.heading;
    q.acc = false; q.found = false;
    if (s) s.wees = (s.wees || 0) + 1;
    return;
  }
  const q = slot(game, P);
  q.on = true; q.x = bx; q.z = bz; q.t = 0; q.bagging = false; q.place = placeOf(game, bx, bz);
  q.ck = game.day ? game.day.t : 0;
  P.last = q;
  if (s) s.poos = (s.poos || 0) + 1;
  cue(d, 'kick');
  game.events.push('kickback');
  if (q.place === 'home') game.events.push('poo:home');
}

function slot(game, P) {
  const q = P.poos[P.pn++ % P.poos.length];
  if (q.on && P.crowd.on === q) release(game, null);
  if (P.bagOf === q) { P.bagT = 0; P.bagOf = null; }
  q.fly = 0; q.burst = false; q.job = null; q.sniffed = false; q.told = false; q.ck = game.day ? game.day.t : 0;
  q.acc = false; q.found = false;
  if (P.sniff && P.sniff.q === q) P.sniff = null;
  return q;
}

export function pooHere(game) {
  const o = game.owner, P = game.poo;
  if (!P || !free(o)) return null;
  let best = null, bd = TUNE.poo.reach;
  for (const q of P.poos) {
    if (!q.on || q.bagging || q.fly > 0) continue;
    const r = Math.hypot(q.x - o.x, q.z - o.z);
    if (r <= bd) { bd = r; best = q; }
  }
  return best;
}
export function binHere(game) {
  const o = game.owner, P = game.poo;
  if (!P || P.bags <= 0 || !free(o)) return null;
  for (const b of P.bins) if (gap(b.rect, o.x, o.z) <= TUNE.poo.binReach && los(o.x, o.z, b.x, b.z, game.leadRects || [])) return b;
  return null;
}
const free = o => !o.inBed && !o.couch && !o.swimming && !(o.dizzy > 0);

export function pooOffer(game) {
  const P = game.poo;
  if (!P) return null;
  if (P.bagT > 0) { P.offer = null; return null; }
  const now = pooHere(game) ? 'pickUp' : binHere(game) ? 'binIt' : null;
  if (now) { P.offer = now; P.offerAt = game.time; return now; }
  return P.offer && game.time - P.offerAt < TUNE.poo.hold - 1e-9 && free(game.owner) ? P.offer : null;
}

export function pickUp(game) {
  const P = game.poo, o = game.owner, q = P && P.bagT <= 0 ? pooHere(game) : null;
  if (!q) return false;
  P.bagT = TUNE.poo.bagFor; P.bagOf = q; q.bagging = true;
  o.vx = 0; o.vz = 0; o.heading = Math.atan2(q.x - o.x, q.z - o.z);
  cue(o, 'bag', TUNE.poo.bagFor);
  game.events.push('pickUp');
  return true;
}

export function binIt(game) {
  const P = game.poo, b = P && P.bagT <= 0 ? binHere(game) : null;
  if (!b) return false;
  const s = game.day ? game.day.stats : null;
  if (s) s.binned = (s.binned || 0) + P.bags;
  P.binned.length = 0;
  for (let i = 0; i < P.held.length; i++) if (P.held[i]) P.binned.push(P.held[i]);
  P.held.length = 0;
  P.bags = 0; b.lid = 0; P.lastBin = b;
  if (P.binned.length) game.events.push('poo:binned');
  cue(game.owner, 'drop');
  game.events.push('binned');
  return true;
}

function wheelieNow(game, P) {
  if (!game.daily) return;
  const b = P.bins.find(q => q.kind === 'wheelie');
  if (!b) return;
  if (binsOut(game)) {
    const k = binPose(game, 0, KERB), h = TUNE.daily.binSize / 2;
    b.x = k.x; b.z = k.z; b.rect = [k.x - h, k.z - h, k.x + h, k.z + h]; b.out = true;
  } else if (b.out) {
    const wb = game.world.things.find(t => t.kind === 'wheelie_bins');
    b.x = wb.x; b.z = wb.z; b.rect = box(wb); b.out = false;
  }
}
const KERB = { x: 0, z: 0, heading: 0, tipped: false };

export function stepPoo(game, dt) {
  const P = game.poo, T = TUNE.poo;
  if (!P) return;
  for (const q of P.poos) if (q.on) q.t += dt;
  for (const q of P.wees) if (q.on && !q.acc && (q.t += dt) > T.weeDry) q.on = false;
  for (const b of P.bins) if (b.lid >= 0 && (b.lid += dt) > T.lidFor) b.lid = -1;
  wheelieNow(game, P);
  if (P.bagT > 0) {
    game.owner.vx = 0; game.owner.vz = 0;
    if ((P.bagT -= dt) <= 1e-9) bagged(game, P);
  }
  hand(game, P, dt);
  lying(game, P, dt);
  if (!game.asPeanut) crowd(game, P, dt);
}


export function flied(game, q) {
  return !game.asPeanut && game.pace === 'cozy' && q.on && q.place === 'home' && !q.bagging && !(q.fly > 0) && !!game.day && (game.day.t - q.ck) * GAME_S >= TUNE.poo.lying.fliesAt - 1e-6;
}
function lying(game, P, dt) {
  const L = TUNE.poo.lying, o = game.owner, d = game.dog, ev = game.events;
  let hear = false, sniff = null;
  for (const q of P.poos) {
    if (!flied(game, q)) continue;
    if (Math.hypot(q.x - o.x, q.z - o.z) <= L.buzzNear) hear = true;
    if (!q.sniffed && !sniff && Math.hypot(q.x - d.x, q.z - d.z) <= L.sniffNear) sniff = q;
  }
  if (!hear) P.lieT = 0;
  else if ((P.lieT -= dt) <= 1e-9) { P.lieT = TUNE.poo.hand.buzzEvery; ev.push('poo:buzz'); }
  const S = P.sniff;
  if (S) {
    S.t += dt;
    if (S.stage === 0 && S.t >= L.sniffFor) { S.stage = 1; cue(d, 'bump', L.jerkFor); }
    else if (S.stage === 1 && S.t >= L.sniffFor + L.jerkFor) { P.sniff = null; if (d.state === S.state) go(d, next(d), game); }
    return;
  }
  if (sniff && !d.player && SNIFFING.has(d.state) && d.state !== 'come') {
    sniff.sniffed = true;
    P.sniff = { q: sniff, t: 0, stage: 0, state: d.state };
    cue(d, 'nose', L.sniffFor);
    d.cue.lx = sniff.x; d.cue.lz = sniff.z;
    ev.push('poo:sniff');
  }
}

function bagged(game, P) {
  const q = P.bagOf, s = game.day ? game.day.stats : null;
  P.bagT = 0; P.bagOf = null;
  if (!q) return;
  q.on = false; q.bagging = false;
  P.bags++;
  P.held.length = Math.min(P.held.length, P.bags - 1);
  while (P.held.length < P.bags - 1) P.held.push(null);
  P.held.push(q.job);
  if (s) s.bagged = (s.bagged || 0) + 1;
  game.events.push('bagged');
  if (!q.job && game.jobs && game.pace === 'cozy' && !game.asPeanut) game.events.push('job:done:poo');
  if (P.crowd.on === q) nod(game, P.crowd);
}

export function tally(game) {
  const P = game.poo, s = game.day && game.day.stats;
  if (!P || !s) return;
  let left = 0, home = 0;
  for (const q of P.poos) if (q.on) { if (q.place === 'home') home++; else left++; }
  s.pooLeft = left; s.pooHome = home;
}


export function bagsHeld(game) { return game && game.poo ? game.poo.bags : 0; }

export function fliesOf(game) {
  const P = game.poo, H = TUNE.poo.hand;
  if (!P || P.bags <= 0 || P.carryT < H.fliesAfter - 1e-9) return 0;
  return Math.min(H.fliesMost, P.bags * (1 + Math.floor((P.carryT - H.fliesAfter) / H.fliesEvery + 1e-9)));
}

const HAND = [0, 0];
function handAt(o) {
  const s = TUNE.poo.hand.side, h = o.heading || 0;
  HAND[0] = o.x + Math.cos(h) * s; HAND[1] = o.z - Math.sin(h) * s;
  return HAND;
}

const LAND = { x: 0, z: 0 };
export function burstBags(game, a) {
  const P = game.poo, o = game.owner, H = TUNE.poo.hand;
  if (!P || P.bags <= 0) return 0;
  const n = P.bags, dir = Number.isFinite(a) ? a : o.heading || 0, [hx, hz] = handAt(o);
  for (let i = 0; i < n; i++) {
    const q = slot(game, P), b = dir + (i - (n - 1) / 2) * H.spread, r = H.flyFar * (1 - 0.15 * (i % 2));
    LAND.x = hx; LAND.z = hz;
    slideOn(LAND, Math.sin(b) * r, Math.cos(b) * r, POO_R, game.solidRects || []);
    q.on = true; q.x = LAND.x; q.z = LAND.z; q.x0 = hx; q.z0 = hz; q.fly = H.flyFor; q.t = 0; q.bagging = false; q.burst = true;
    q.place = placeOf(game, q.x, q.z); q.job = P.held[i] || null;
    if (q.job) { q.job.poo = q; q.job.spot.at[0] = q.job.spot.look[0] = Math.round(q.x * 100) / 100; q.job.spot.at[1] = q.job.spot.look[1] = Math.round(q.z * 100) / 100; }
  }
  P.bags = 0; P.carryT = 0; P.held.length = 0;
  game.events.push('bag:burst');
  return n;
}
const POO_R = 0.1;

function hand(game, P, dt) {
  const H = TUNE.poo.hand, ev = game.events;
  for (const q of P.poos) if (q.on && q.fly > 0 && (q.fly -= dt) <= 1e-9) { q.fly = 0; splat(game, q); }
  if (P.bags <= 0) { P.carryT = 0; P.buzzT = 0; P.noseT = H.noseFirst; }
  else {
    P.carryT += dt;
    if (fliesOf(game) > 0 && (P.buzzT -= dt) <= 1e-9) { P.buzzT = H.buzzEvery; ev.push('bag:buzz'); }
    nose(game, P, dt);
  }
  smell(game, P);
}

function splat(game, q) {
  const H = TUNE.poo.hand, ev = game.events;
  ev.push('bag:splat');
  if (!game.owner.inBed) cue(game.owner, 'yuck');
  let groan = false;
  for (const p of game.cast) {
    if (p.downT > 0 || p.gone || Math.hypot(p.x - q.x, p.z - q.z) > H.groanNear) continue;
    cue(p, 'yuck');
    groan = true;
  }
  if (groan && !ev.includes('bag:groan')) ev.push('bag:groan');
}

function nose(game, P, dt) {
  const d = game.dog, o = game.owner, H = TUNE.poo.hand;
  if (d.player || !NOSE.has(d.state) || Math.hypot(d.x - o.x, d.z - o.z) > H.noseReach) return;
  if ((P.noseT -= dt) > 1e-9 || (d.cue && d.cue.kind)) return;
  P.noseT = H.noseEvery;
  const [hx, hz] = handAt(o);
  cue(d, 'nose');
  d.cue.lx = hx; d.cue.lz = hz;
  game.events.push('bag:nose');
}

const SMELL = { keep: 0, give: 0, chase: 0, ahead: 0, stick: 0 };
function smell(game, P) {
  const H = TUNE.poo.hand, T = TUNE.poo, o = game.owner, carrying = P.bags > 0, cast = game.cast, road = game.street.road;
  SMELL.keep = SMELL.give = H.smell; SMELL.chase = H.aside; SMELL.ahead = T.ahead; SMELL.stick = T.stick;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i], mine = !!(p.goal && p.goal.smell);
    if (!carrying || !ADULT.has(p.kind) || p.family || p.crowd || p.downT > 0 || p.leaving || p.gone || (p.goal && !mine) ||
      p.look === 'jogger' || inRect(p.x, p.z, road)) {
      if (mine) { p.goal = null; p.dodge = -1; }
      continue;
    }
    const r = Math.hypot(p.x - o.x, p.z - o.z);
    if (!mine && r >= H.smell) continue;
    if (mine && r > H.smell + H.room) { p.goal = null; p.dodge = -1; continue; }
    let g = p.smellGoal;
    if (!g) g = p.smellGoal = { smell: true, x: 0, z: 0, speed: 0, stop: 0, face: [0, 0] };
    if (!mine) { g.x = p.x; g.z = p.z; p.goal = g; p.dodge = -1; game.events.push('bag:waft'); }
    g.speed = H.aside; g.face[0] = o.x; g.face[1] = o.z;
    clear(game, p, g, SMELL, road);
    if (p.dodge < 0) { g.x = p.x; g.z = p.z; g.stop = 0; }
    hold(p, 'waft');
  }
}


export function crowdPoo(game) {
  const C = game.poo && game.poo.crowd;
  return C && C.on && C.on.on && C.n > 0 && !(C.nodT > 0) ? C.on : null;
}

function crowd(game, P, dt) {
  const C = P.crowd, o = game.owner, T = TUNE.poo, ev = game.events;
  const away = o.z < game.fence && !!game.day && !game.day.ended && !game.fading && o.couch !== 'lie';
  if (C.nodT > 0) {
    for (let i = 0; i < C.n; i++) hold(C.members[i], 'nod');
    if ((C.nodT -= dt) <= 0) release(game, 'nod');
    return;
  }
  if (!C.on) {
    if (!away) return;
    let q = null;
    for (const p of P.poos) if (p.on && !p.bagging && !p.told && p.place !== 'home' && p.t >= T.grace && Math.hypot(p.x - o.x, p.z - o.z) >= T.leftAt &&
      (!q || p.t > q.t)) q = p;
    if (!q) return;
    const p = nearest(game, C, q.x, q.z);
    if (!p) return;
    C.on = q; C.stage = 1; C.t = 0; C.mutT = T.mutterEvery; q.told = true;
    join(C, p);
    cue(p, 'shout');
    ev.push('poo:oi');
    say(game, OI);
    return;
  }
  const q = C.on;
  if (!q.on || !C.n) { release(game, null); return; }
  if (!away) { release(game, null); ev.push('poo:gone'); return; }
  const p = C.members[0];
  if (p.downT > 0 || p.stunT > 0 || p.leaving || p.gone) { release(game, null); return; }
  C.t += dt;
  const g = C.goals[0], r = Math.hypot(p.x - o.x, p.z - o.z);
  g.speed = T.chase; g.face[0] = o.x; g.face[1] = o.z; g.x = o.x; g.z = o.z; g.stop = T.keep;
  p.goal = g;
  clear(game, p, g, T);
  p.leaveT = Math.max(p.leaveT, 1);
  if (C.stage === 1) {
    if (r <= T.keep + T.near + 1e-9) { C.stage = 2; C.t = 0; }
    else if (C.t >= T.comeFor) { release(game, 'shake'); return; }
  }
  if (C.stage === 2) {
    hold(p, 'point');
    p.cue.how = 'at'; p.cue.lx = q.x; p.cue.lz = q.z;
    if (C.t >= T.yellFor - 1e-9) {
      if (T.followOdds > 0 && game.rand() < T.followOdds) {
        C.stage = 3; C.t = 0; C.mutT = T.mutterEvery;
        ev.push('poo:follow');
        say(game, FOLLOW);
      } else { release(game, 'shake'); return; }
    }
  } else if (C.stage === 3) {
    hold(p, 'wag');
    if ((C.mutT -= dt) <= 0) { C.mutT = T.mutterEvery; ev.push('poo:mutter'); }
    if (C.t >= T.followFor - 1e-9) release(game, 'shake');
  }
}

const LOOKS = 6;
const WAYS = 8;
const AT = [0, 0, 0];
function clear(game, p, g, T, off = null) {
  const o = game.owner, d = game.dog;
  if (nearestOf(p.x, p.z, o, d, 0)[2] >= T.keep && passes(p, 0, 0, o, d, T) >= T.give) { p.dodge = -1; return; }
  let best = -Infinity, way = -1;
  for (let k = 0; k < WAYS; k++) {
    const a = k * 2 * Math.PI / WAYS;
    if (off && inRect(p.x + Math.sin(a) * T.keep, p.z + Math.cos(a) * T.keep, off)) continue;
    const c = passes(p, Math.sin(a) * T.chase, Math.cos(a) * T.chase, o, d, T) + (k === p.dodge ? T.stick : 0);
    if (c > best + 1e-9) { best = c; way = k; }
  }
  if (way < 0) { p.dodge = -1; return; }
  const a = way * 2 * Math.PI / WAYS;
  if (way !== p.dodge) { p.path = null; if (p.nav) p.nav.repathT = 0; }
  p.dodge = way;
  g.x = p.x + Math.sin(a) * T.keep; g.z = p.z + Math.cos(a) * T.keep; g.stop = 0;
}
function passes(p, vx, vz, o, d, T) {
  let m = Infinity;
  for (let i = 0; i <= LOOKS; i++) {
    const t = T.ahead * i / LOOKS;
    m = Math.min(m, nearestOf(p.x + vx * t, p.z + vz * t, o, d, t)[2]);
  }
  return m;
}
function nearestOf(x, z, o, d, t) {
  const ax = o.x + (o.vx || 0) * t, az = o.z + (o.vz || 0) * t, hx = d.x + (d.vx || 0) * t, hz = d.z + (d.vz || 0) * t;
  if (d.onLead) {
    const sx = hx - ax, sz = hz - az, ss = sx * sx + sz * sz, k = ss > 1e-9 ? Math.min(1, Math.max(0, ((x - ax) * sx + (z - az) * sz) / ss)) : 0;
    AT[0] = ax + sx * k; AT[1] = az + sz * k;
  } else if (Math.hypot(x - ax, z - az) <= Math.hypot(x - hx, z - hz)) { AT[0] = ax; AT[1] = az; }
  else { AT[0] = hx; AT[1] = hz; }
  AT[2] = Math.hypot(x - AT[0], z - AT[1]);
  return AT;
}
function nearest(game, C, x, z) {
  let best = null, bd = Infinity;
  for (const p of game.cast) {
    if (!ADULT.has(p.kind) || p.family || p.downT > 0 || (p.goal && !p.goal.crowd) || C.members.includes(p) || walksDog(game, p)) continue;
    const r = Math.hypot(p.x - x, p.z - z);
    if (r < bd) { bd = r; best = p; }
  }
  return best;
}
function walksDog(game, p) { const ds = game.parkDogs || []; for (let i = 0; i < ds.length; i++) if (ds[i].owner === p) return true; return false; }
function join(C, p) { C.members[C.n++] = p; p.crowd = true; p.tellingOff = true; }

function hold(p, kind) {
  const c = p.cue;
  if (!c || c.kind !== kind || c.t > c.dur - 0.15) cue(p, kind);
}

function nod(game, C) {
  const o = game.owner;
  C.nodT = TUNE.poo.nodFor;
  for (let i = 0; i < C.n; i++) {
    const p = C.members[i], g = C.goals[i];
    g.x = p.x; g.z = p.z; g.stop = 0; g.face[0] = o.x; g.face[1] = o.z; p.goal = g;
    p.tellingOff = false;
    cue(p, 'nod');
  }
  game.events.push('poo:nod');
}

const TELLING = new Set(['shout', 'point', 'wag']);
function release(game, how) {
  const C = game.poo.crowd;
  for (let i = 0; i < C.n; i++) {
    const p = C.members[i];
    if (p.goal && p.goal.crowd) p.goal = null;
    p.crowd = false; p.tellingOff = false;
    if (how === 'shake') cue(p, 'shake', TUNE.poo.shakeFor);
    else if (how !== 'nod' && p.cue && TELLING.has(p.cue.kind)) p.cue.kind = '';
    C.members[i] = null;
  }
  C.members.length = 0; C.n = 0; C.on = null; C.stage = 0; C.t = 0; C.nodT = 0;
}

export function quitCrowd(game, p) {
  const C = game.poo && game.poo.crowd;
  if (!C || !p || !p.crowd) return;
  const i = C.members.indexOf(p);
  if (i >= 0 && i < C.n) { C.members.splice(i, 1); C.n--; }
  if (p.goal && p.goal.crowd) p.goal = null;
  p.crowd = false; p.tellingOff = false;
  if (p.cue && (TELLING.has(p.cue.kind) || p.cue.kind === 'nod')) p.cue.kind = '';
  if (C.n <= 0) release(game, null);
}

function say(game, text) { game.msg.text = text; game.msg.left = TUNE.game.msgSeconds; }


export function spotOf(game, x, z) {
  if (toiletAt(game, x, z)) return 'good';
  if (indoorsAt(game, x, z)) return inRect(x, z, RUG) ? 'rug' : 'indoors';
  const st = game.street, A = TUNE.asPeanut, road = st.road, lay = layOf(game.world), hx = game.world.bounds.houseX;
  if (inRect(x, z, st.playground)) return 'sand';
  const drive = game.world.rooms.driveway;
  if (st.footpath && inRect(x, z, st.footpath) && !(drive && inRect(x, z, drive))) return 'footpath';
  if (inRect(x, z, road)) return z - road[1] < A.roadEdge || road[3] - z < A.roadEdge ? 'road' : 'ok';
  const foot = st.footpath ? st.footpath[1] : game.fence;
  if (z > road[3] && z < foot && (x < hx[0] || x > hx[1])) return 'verge';
  if (inRect(x, z, st.park)) {
    const poles = lay.poles;
    let px0 = Infinity, pz0 = Infinity, px1 = -Infinity, pz1 = -Infinity;
    for (const [px, pz] of poles) { px0 = Math.min(px0, px); pz0 = Math.min(pz0, pz); px1 = Math.max(px1, px); pz1 = Math.max(pz1, pz); }
    if (gap([px0, pz0, px1, pz1], x, z) < A.byPlay) return 'play';
    for (const b of lay.benches) if (gap(b.rect, x, z) < A.byPlay) return 'play';
  }
  return 'ok';
}


export function pooHooks(game, params) {
  const P = game.poo, T = TUNE.poo, d = game.dog, o = game.owner;
  if (!P) return;
  const xs = (params.get('poo') || '').split(',').map(Number);
  for (let i = 0; i + 1 < xs.length; i += 2) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(xs[i + 1])) continue;
    const q = slot(game, P);
    q.on = true; q.x = xs[i]; q.z = xs[i + 1]; q.t = T.grace + 1; q.bagging = false; q.place = placeOf(game, q.x, q.z);
    q.ck = (game.day ? game.day.t : 0) - (Number(params.get('pooAge')) || 0);
  }
  const bags = Number(params.get('bags'));
  if (bags > 0) P.bags = Math.min(20, Math.floor(bags));
  const kind = params.get('squat');
  if (kind === 'poo' || kind === 'wee') { going(d, kind, game.events); go(d, 'squat', game); }
  const urge = params.get('urge');
  if ((urge === 'poo' || urge === 'wee') && game.asPeanut) { game.asPeanut.urge = urge; game.asPeanut.urgeT = 0; }
  const n = Math.min(T.crowdMost, Math.floor(Number(params.get('crowd')) || 0));
  if (n > 0 && !game.asPeanut) {
    const q = slot(game, P), a = o.heading || 0, C = P.crowd, back = 4;
    q.on = true; q.x = o.x - Math.sin(a) * back; q.z = o.z - Math.cos(a) * back; q.t = T.grace + 1; q.bagging = false; q.place = placeOf(game, q.x, q.z);
    const p = nearest(game, C, o.x, o.z);
    if (p) {
      C.on = q; C.stage = 2; C.t = 0; C.mutT = T.mutterEvery; q.told = true;
      p.x = o.x + Math.cos(a) * T.keep; p.z = o.z - Math.sin(a) * T.keep;
      p.vx = 0; p.vz = 0; p.heading = Math.atan2(o.x - p.x, o.z - p.z); p.path = null;
      join(C, p);
    }
  }
}
