import { inRect } from './geom.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { errand, onErrand, atErrand, jobSpots, YARD } from './jobs.js?v=dc17f8a';
import { sendable, openNear } from './ownerday.js?v=dc17f8a';
import { go, next } from './peanut/core.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const EPS = 1e-6;
const NOSE = 0.45;
const DIGS = new Set(['dug', 'buried', 'wrecked']);

export function createGarden(game) {
  if (!game.parkChaosOn) return null;
  return { wetTill: null, dugTill: null, toy: 'home', loose: 0, on: false, digT: 0, tryT: 0, his: 'due', mud: 0, seenN: -1, gone: 0 };
}

const hour = game => (game.day ? clockHours(game.day) : TUNE.day.start);
export const gardenWet = game => { const G = game.garden; return !!G && G.wetTill != null && hour(game) < G.wetTill - EPS; };
export const toyBuried = game => !!game.garden && game.garden.toy === 'buried';

export function wetBed(game) {
  const G = game.garden;
  if (!G) return;
  G.wetTill = hour(game) < TUNE.garden.wetTill - EPS ? TUNE.garden.wetTill : TUNE.day.end;
  game.events.push('garden:wet');
}

const DIG_AT = new WeakMap();
export function digSpot(world) {
  let s = DIG_AT.get(world);
  if (s) return s;
  const r = world.rooms.garden_bed, p = [2, 3].map(i => world.things.find(t => t.id === 'garden_plant_' + i));
  const z = p[0] && p[1] ? (p[0].z + p[1].z) / 2 : (r[1] + r[3]) / 2, x = (r[0] + r[2]) / 2;
  s = { at: [x, z], look: [r[2], z] };
  DIG_AT.set(world, s);
  return s;
}
export function WATER(world) {
  const s = jobSpots(world).find(q => q.id === 'bed2') || jobSpots(world).find(q => q.kind === 'water');
  return { at: s.at, look: s.look };
}

const inYard = (game, x, z) => { for (const id of YARD) { const r = game.world.rooms[id]; if (r && inRect(x, z, r)) return true; } return false; };

export function stepGarden(game, dt, from = 0) {
  const G = game.garden;
  if (!G || !game.day) return;
  const ev = game.events, n = ev.length, d = game.dog;
  let dug = false, elsewhere = false;
  for (let i = from; i < n; i++) {
    if (ev[i] === 'job:done:water') wetBed(game);
    else if (d.player && DIGS.has(ev[i])) { if (inBed(game)) dug = true; else if (ev[i] !== 'wrecked') elsewhere = true; }
  }
  if (d.player) { herSide(game, G, dt, dug, elsewhere); return; }
  trap(game, G, dt);
}

function trap(game, G, dt) {
  const d = game.dog, o = game.owner, T = TUNE.garden, ev = game.events;
  if (game.day.ended) { if (onErrand(d, 'garden')) go(d, next(d), game); G.on = false; return; }
  if (G.on) {
    if (!onErrand(d, 'garden')) { G.on = false; G.digT = 0; return; }
    if (!atErrand(d, 'garden')) return;
    if (G.digT === 0) ev.push('garden:dig');
    if (!d.cue || d.cue.kind !== 'dig') cue(d, 'dig', TUNE.react.cues.dig); else d.cue.t = 0;
    if ((G.digT += dt) >= T.digFor - EPS) { G.on = false; G.digT = 0; dugIn(game, G); go(d, next(d), game); }
    return;
  }
  if (!gardenWet(game) || G.dugTill === G.wetTill) { G.loose = 0; return; }
  const out = sendable(game) && inYard(game, d.x, d.z) && Math.hypot(d.x - o.x, d.z - o.z) > T.watch + EPS;
  G.loose = out ? G.loose + dt : 0;
  if (G.loose < T.leave - EPS || (G.tryT -= dt) > 0) return;
  G.tryT = T.retry;
  const s = digSpot(game.world);
  if (errand(game, 'wanderIn', openNear(game, s.at), s.look, T.digFor * 2, 'garden')) { G.on = true; G.digT = 0; }
}

function dugIn(game, G) {
  const ev = game.events;
  G.dugTill = G.wetTill; G.loose = 0;
  muddy(game);
  if (G.toy === 'home') { G.toy = 'buried'; ev.push('garden:buried'); }
  else { G.toy = 'home'; ev.push('garden:found'); }
  ev.push('garden:dug');
}
function muddy(game) {
  const g = game.grubby;
  if (!g || g.on) return;
  Object.assign(g, { on: true, washT: 0, rubT: 0, shake: null });
  game.events.push('grubby:on');
}

function inBed(game) {
  const d = game.dog, h = d.heading || 0;
  return inRect(d.x + Math.sin(h) * NOSE, d.z + Math.cos(h) * NOSE, game.world.rooms.garden_bed) || inRect(d.x, d.z, game.world.rooms.garden_bed);
}

function herSide(game, G, dt, dug, elsewhere) {
  const P = game.asPeanut, T = TUNE.garden;
  if (!P) return;
  const b = P.brain;
  if (G.his === 'on' && b && !(b.task && b.task.id === 'garden') && !(b.next && b.next.id === 'garden')) G.his = 'due';
  if (G.his === 'watered') { G.his = 'done'; wetBed(game); }
  if (G.seenN < 0) G.seenN = P.printsN;
  if (elsewhere) G.mud = 0;
  if (dug && gardenWet(game)) {
    P.sandy = Math.max(P.sandy, T.prints);
    G.mud = T.prints;
    muddy(game);
    game.events.push('garden:mud');
  }
  for (; G.seenN < P.printsN; G.seenN++) {
    const q = P.prints[G.seenN % P.prints.length];
    q.mud = G.mud > 0; q.gone = false; q.t = 0;
    if (q.mud) G.mud--;
  }
  for (const q of P.prints) if (q.mud && !q.gone && (q.t += dt) >= T.printsFor - EPS) { q.gone = true; G.gone++; }
}

export function waterDue(game) {
  const G = game.garden, h = hour(game);
  return !!G && !!game.asPeanut && G.his === 'due' && h >= TUNE.garden.waterAt - EPS && h < TUNE.garden.wetTill - EPS;
}
export function startWater(game) {
  const o = game.owner, s = WATER(game.world);
  o.heading = Math.atan2(s.look[0] - o.x, s.look[1] - o.z);
  cue(o, 'hose', TUNE.garden.waterFor);
}
export function wateredByHim(game) {
  const G = game.garden;
  if (G && G.his !== 'done') G.his = 'watered';
}

const put = (b, x, z, h) => Object.assign(b, { x, z, vx: 0, vz: 0, path: null, target: null, heading: h });
export function gardenHook(game, spec) {
  const G = game.garden;
  if (!G || !spec) return;
  const d = game.dog, o = game.owner, s = digSpot(game.world), w = WATER(game.world);
  G.wetTill = TUNE.day.end;
  if (spec === 'wet') { put(o, s.at[0] - 2.2, s.at[1] + 0.4, Math.PI / 2); return; }
  if (spec === 'water' && game.asPeanut) {
    put(o, w.at[0], w.at[1], 0); Object.assign(o, { inBed: false, couch: false });
    G.wetTill = null; G.his = 'due';
    if (game.asPeanut.meal) game.asPeanut.meal.done = true;
    game.day.walks = game.day.stats.walks = Math.max(1, game.day.walks || 0);
    put(d, w.at[0] + 0.3, w.at[1] - 1.4, 0);
    return;
  }
  if (spec === 'dig' || spec === 'muddy') {
    Object.assign(d, { onLead: false, loose: false, frenzy: false, want: null, zoom: 0 });
    if (game.leadAt === 'dog') game.leadAt = 'hook';
    put(d, s.at[0], s.at[1], Math.PI / 2);
    put(o, s.at[0] - 0.8, s.at[1] - 2.2, 0); Object.assign(o, { inBed: false, couch: false });
    if (spec === 'dig') { if (!d.player) go(d, 'roam', game); cue(d, 'dig', 60); return; }
    G.dugTill = G.wetTill;
    G.toy = 'buried';
    muddy(game);
    put(d, s.at[0] - 0.65, s.at[1] - 0.4, Math.PI);
    return;
  }
  if (spec === 'prints' && game.asPeanut) {
    if (game.asPeanut.meal) game.asPeanut.meal.done = true;
    const P = game.asPeanut, from = [12.4, 7.6], to = [7.2, 7.3], k = Math.min(TUNE.garden.prints, P.prints.length);
    for (let i = 0; i < k; i++) {
      const f = i / Math.max(1, k - 1), q = P.prints[i];
      Object.assign(q, { x: from[0] + (to[0] - from[0]) * f, z: from[1] + (to[1] - from[1]) * f, a: Math.atan2(to[0] - from[0], to[1] - from[1]), mud: true, gone: false, t: 0 });
    }
    P.printsN = k; G.seenN = k;
    muddy(game);
    put(d, to[0] - 0.9, to[1], -Math.PI / 2);
  }
}
