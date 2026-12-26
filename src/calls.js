import { clockHours } from './day.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { cue, fxSlot } from './react.js?v=0da81a3';
import { sceneryLayout } from './scenery.js?v=0da81a3';
import { startPostie, stepPostie, startCourier, stepCourier } from './visitor.js?v=0da81a3';
import { createMail, stepMail, outFront, mailLine } from './postmail.js?v=0da81a3';
import { kidsArrive, kidsPlay, gardenerOut, dropPerson } from './people.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/calls.js?v=0da81a3';

export const CALLS = {
  postie: { what: 'the postie, on their motorbike', where: 'our letterbox', sound: 'putter' },
  parcel: { what: 'a courier with a parcel to sign for', where: 'the front door', sound: 'doorbell' },
  cat: { what: "a neighbour's cat", where: 'the back fence', sound: 'meow' },
  magpies: { what: 'magpies', where: 'the front lawn', sound: 'warble' },
  sprinklers: { what: 'the sprinklers', where: 'the park', sound: 'sprinkler' },
  kids: { what: 'kids arriving after school', where: 'the playground', sound: 'whoop' },
  gardener: { what: 'the neighbour gardening', where: 'next door, over the east fence', sound: 'clippers' },
};
const KINDS = Object.keys(CALLS);
const EPS = 1e-6;
const perHour = () => TUNE.day.length / (TUNE.day.end - TUNE.day.start);

const CAT = { from: 0.6, sit: [1.2, 5.6], foot: 0.4 };
const TOP = () => TUNE.fence.h + TUNE.fence.cap;
const LAWN = [0.85, 0.5, 0.5, 0.6];
const HEDGE = [0.1, 0.7, 9.3, 17.3, 1.25];
const NONE = [];
const OUR_SIDE = 0.35;

const SPOTS = new WeakMap();
export function callSpots(world) {
  let s = SPOTS.get(world);
  if (s) return s;
  const fence = world.fences.find(f => f[2] - f[0] > 5 && f[1] > 16 && f[1] < 17), r = world.rooms;
  const east = world.fences.find(f => f[3] - f[1] > 5 && f[0] > 15), fx = (east[0] + east[2]) / 2;
  const front = world.doors.find(d => d.id === 'entry-front'), fy = r.front_yard;
  s = {
    fence: { z: (fence[1] + fence[3]) / 2, x0: fence[0], x1: fence[2] },
    lawn: [(front.a + front.b) / 2 + LAWN[0], fy[1] + LAWN[1], fy[2] - LAWN[2], fy[3] - LAWN[3]],
    heads: sceneryLayout(world).sprinklers,
    hedge: { x0: fx + HEDGE[0], x1: fx + HEDGE[1], z0: HEDGE[2], z1: HEDGE[3], stand: fx + HEDGE[4], fence: fx },
  };
  SPOTS.set(world, s);
  return s;
}

export function createCalls(game) {
  const old = game.calls;
  if (old) for (const k of KINDS) gone(game, old.list[k]);
  const C = TUNE.calls, S = callSpots(game.world), hour = game.day ? clockHours(game.day) : TUNE.day.start;
  const pool = (n, make) => { const a = []; for (let i = 0; i < n; i++) a.push(make()); return a; };
  const calls = {
    on: game.callsOn !== false, list: {}, stats: { parcel: null }, post: false, missed: false, parcel: null, scooter: null,
    heads: S.heads.map(([x, z]) => ({ x, z, wet: 0, a: 0 })),
    prints: pool(C.prints, () => ({ on: false, x: 0, z: 0, a: 0, t: 0 })), feathers: pool(C.feathers * 4, () => ({ on: false, x: 0, z: 0, a: 0, k: 0 })),
    n: { prints: 0, feathers: 0 }, catPrints: [], hedge: { ...S.hedge, done: 0 }, spots: S,
    mail: game.parkChaosOn ? createMail() : null,
  };
  for (const k of KINDS) {
    calls.list[k] = { kind: k, on: false, t: 0, slots: slotsOf(k, hour, game.parkChaosOn), i: 0, next: Infinity, x: NaN, z: NaN, px: NaN, pz: NaN,
      heard: false, loud: true, restT: 0, p: null, phase: '', lawn: null, who: null };
  }
  game.calls = calls;
  if (game.day) game.day.stats.calls = calls.stats;
  return calls;
}

function slotsOf(kind, hour, front = false) {
  const C = TUNE.calls, h = perHour(), out = [];
  const drawn = (from, to) => { if (to < hour - EPS) return; from = Math.max(from, hour); out.push({ from, to: Math.max(from, to), at: NaN }); };
  const fixed = at => { if (at >= hour - EPS) out.push({ from: at, to: at, at }); };
  const span = (from, until) => { if (hour < until - EPS) fixed(Math.max(from, hour)); };
  switch (kind) {
    case 'postie':
      if (!front) { fixed(C.postie); break; }
      if (C.mail.out[1] >= hour - EPS) out.push({ from: Math.max(C.mail.out[0], hour), to: C.mail.out[1], at: NaN, out: true });
      break;
    case 'parcel': drawn(C.parcel[0], C.parcel[1] - C.parcelWalk); break;
    case 'cat': for (const w of C.cat) drawn(w[0], w[1] - C.catStay / h); break;
    case 'magpies': for (const w of C.magpies) drawn(w[0], w[1] - C.magpieStay / h); break;
    case 'sprinklers': for (const at of C.sprinklers) fixed(at); break;
    case 'kids': span(C.kids, TUNE.day.end); break;
    case 'gardener': span(C.gardener[0], C.gardener[1]); break;
  }
  return out;
}

export function endCall(game, kind) {
  const c = game.calls && game.calls.list[kind];
  if (c && c.on) end(game, c);
}

export function startCall(game, kind, lawn = null) {
  const c = game.calls && game.calls.list[kind];
  if (c && !c.on) { c.lawn = lawn; begin(game, c); }
  return c;
}

const OUT = [];
export function stepCalls(game, dt) {
  const calls = game.calls, out = OUT, ev = game.events, n0 = ev.length, d = game.dog;
  out.length = 0;
  if (d && d.call) { d.call[0] = 0; d.call[1] = 0; }
  if (!calls || !game.day || game.day.ended) return out;
  const hour = clockHours(game.day), rand = game.rand || Math.random;
  if (calls.on) for (let i = 0; i < KINDS.length; i++) schedule(game, calls.list[KINDS[i]], hour, rand);
  for (let i = 0; i < KINDS.length; i++) {
    const c = calls.list[KINDS[i]];
    if (!c.on) continue;
    c.t += dt;
    if (c.restT > 0) c.restT -= dt;
    STEP[c.kind](game, c, dt, hour, c.rand || rand);
  }
  sprinklersAfter(game, calls, dt);
  if (calls.mail) stepMail(game, calls, dt, hour);
  marks(calls, dt);
  notice(game, calls, dt);
  for (let i = n0; i < ev.length; i++) out.push(ev[i]);
  return out;
}

export function skipCalls(game, hour) {
  const calls = game.calls;
  if (!calls) return;
  for (const k of KINDS) {
    const c = calls.list[k];
    if (c.on) end(game, c);
    c.slots = slotsOf(k, hour, game.parkChaosOn); c.i = 0; c.next = Infinity;
  }
}

function schedule(game, c, hour, rand) {
  const s = c.slots[c.i];
  if (!s) { c.next = Infinity; return; }
  if (s.out) {
    if (!(s.at >= 0) && hour >= s.from - EPS && (hour >= s.to - EPS || outFront(game, game.dog))) s.at = hour;
  } else if (!(s.at >= 0) && hour >= s.from - EPS) s.at = s.from + rand() * (s.to - s.from);
  c.next = s.at >= 0 ? s.at : s.out && hour >= s.from - EPS ? s.to : s.from;
  if (!(s.at >= 0) || hour < s.at - EPS) return;
  c.i++;
  if (!c.on) { c.lawn = null; begin(game, c); }
}

function stream(rand) {
  if (rand === Math.random) return Math.random;
  let s = Math.floor(rand() * 4294967296) | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function begin(game, c) {
  const ev = game.events, calls = game.calls, rand = game.rand || Math.random;
  Object.assign(c, { on: true, t: 0, heard: false, loud: true, restT: 0, phase: '' });
  switch (c.kind) {
    case 'postie': startPostie(game, c); ev.push('call:postie'); break;
    case 'parcel': startCourier(game, c); break;
    case 'cat': catIn(game, c, rand); ev.push('call:cat'); break;
    case 'magpies': c.rand = stream(rand); magpiesIn(game, c, c.rand); ev.push('call:magpies'); break;
    case 'sprinklers': c.run = (c.run || 0) + 1; ev.push('call:sprinklers'); break;
    case 'kids': c.rand = stream(rand); c.kids = kidsArrive(game); c.phase = 'come'; ev.push('call:kids'); break;
    case 'gardener': {
      const H = calls.hedge;
      c.p = gardenerOut(game, H.stand, H.z0); c.waveT = 0;
      cue(c.p, 'clip', Infinity);
      ev.push('call:gardener');
      break;
    }
  }
}
function gone(game, c) {
  if (c && c.p && game.cast && game.cast.includes(c.p)) dropPerson(game, c.p);
  if (c && c.kids) for (const k of c.kids) if (game.cast.includes(k)) dropPerson(game, k);
  if (c && c.kids && c.kids.parent && game.cast.includes(c.kids.parent)) dropPerson(game, c.kids.parent);
}
function end(game, c) { gone(game, c); c.on = false; c.phase = ''; c.p = null; }

const STEP = {
  postie(game, c) {
    if (stepPostie(game, c)) return end(game, c);
    c.px = c.x; c.pz = c.z;
  },
  parcel(game, c, dt) {
    if (stepCourier(game, c, dt)) return end(game, c);
    c.px = c.x; c.pz = c.z;
  },
  cat: stepCat,
  magpies: stepMagpies,
  sprinklers(game, c) {
    if (c.t >= TUNE.calls.sprinklerFor - 1e-9) { c.on = false; return; }
    const d = game.dog, heads = game.calls.heads;
    let best = null, bd = Infinity;
    for (const h of heads) { const r = Math.hypot(h.x - d.x, h.z - d.z); if (r < bd) { bd = r; best = h; } }
    c.x = c.px = best.x; c.z = c.pz = best.z;
  },
  kids(game, c, dt, hour, rand) {
    if (kidsPlay(game, c.kids, dt, rand)) {
      const k = c.kids.find(q => q.phase === 'play') || c.kids[0];
      game.calls.scooter = { x: k.x + TUNE.calls.scooterAt[0], z: k.z + TUNE.calls.scooterAt[1], a: rand() * 2 * Math.PI };
      for (const q of c.kids) cue(q, 'clap');
    }
    const d = game.dog;
    let bd = Infinity;
    for (const k of c.kids) {
      if (!game.cast.includes(k)) continue;
      const r = Math.hypot(k.x - d.x, k.z - d.z);
      if (r < bd) { bd = r; c.x = c.px = k.x; c.z = c.pz = k.z; }
    }
  },
  gardener(game, c, dt, hour) {
    const C = TUNE.calls, H = game.calls.hedge, p = c.p;
    const cozy = game.pace === 'cozy', S = TUNE.cozy.stays.gardener;
    if (!p || (cozy ? c.t >= S - 1e-9 : hour >= C.gardener[1] - EPS)) return end(game, c);
    const k = Math.max(0, Math.min(1, cozy ? c.t / S : (hour - C.gardener[0]) / (C.gardener[1] - C.gardener[0])));
    H.done = Math.max(H.done, k);
    p.x = H.stand; p.z = H.z0 + (H.z1 - H.z0) * H.done;
    c.x = p.x; c.z = p.z; c.px = H.fence - OUR_SIDE; c.pz = p.z;
    const d = game.dog;
    if (c.waveT > 0) c.waveT -= dt;
    if (p.cue && p.cue.kind !== 'clip' && p.cue.kind) return;
    if (!p.cue || !p.cue.kind) cue(p, 'clip', Infinity);
    if (c.waveT <= 0 && d.x < H.fence && Math.hypot(p.x - d.x, p.z - d.z) <= C.waveAt) {
      c.waveT = C.waveEvery;
      cue(p, 'wave');
      game.events.push('calls:wave');
    }
  },
};


function catIn(game, c, rand) {
  const F = game.calls.spots.fence;
  Object.assign(c, { phase: 'walk', y: TOP(), along: -CAT.from, dir: 1, arch: 0, meowT: TUNE.calls.meowEvery,
    sit: CAT.sit[0] + rand() * (CAT.sit[1] - CAT.sit[0]), stride: 0, drop: 0 });
  catAt(c, F);
}
function catAt(c, F) {
  c.x = F.x0 + c.along; c.z = F.z + c.drop;
  c.px = c.x; c.pz = F.z - CAT.foot;
}
function stepCat(game, c, dt) {
  const C = TUNE.calls, F = game.calls.spots.fence, d = game.dog, ev = game.events;
  const walk = to => {
    const k = to - c.along, s = Math.sign(k) * Math.min(Math.abs(k), C.catWalk * dt);
    c.dir = Math.sign(k) || c.dir; c.along += s;
    if ((c.stride += Math.abs(s)) >= C.catStride && c.along > 0) {
      c.stride = 0;
      if (game.calls.catPrints.length < C.catPrints) game.calls.catPrints.push({ x: F.x0 + c.along, z: F.z });
    }
    return Math.abs(to - c.along) < 1e-3;
  };
  if (c.phase === 'walk' || c.phase === 'sit') {
    if ((c.meowT -= dt) <= 0) { c.meowT = C.meowEvery; ev.push('calls:meow'); }
    if (c.along > 0 && d.z < F.z && Math.hypot(d.x - c.px, d.z - c.pz) <= C.catScare && !d.frenzy) { scareCat(game); return; }
  }
  switch (c.phase) {
    case 'walk': if (walk(c.sit)) { c.phase = 'sit'; c.t = 0; } break;
    case 'sit': if (c.t >= C.catStay - 1e-9) c.phase = 'off'; break;
    case 'off': if (walk(-CAT.from)) return end(game, c); break;
    case 'hiss': {
      const k = Math.min(1, c.t / C.catLeap);
      c.drop = C.catDrop * k; c.y = TOP() * (1 - k * k);
      if (k >= 1) return end(game, c);
      break;
    }
  }
  catAt(c, F);
}
export function scareCat(game) {
  const c = game.calls && game.calls.list.cat, d = game.dog;
  if (!c || !c.on || (c.phase !== 'walk' && c.phase !== 'sit')) return false;
  c.phase = 'hiss'; c.t = 0; c.arch = 1;
  game.events.push('calls:hiss', 'calls:bark');
  cue(d, 'rear');
  scrabble(game, d);
  catAt(c, game.calls.spots.fence);
  return true;
}
function scrabble(game, d) {
  if (!game.fx) return;
  for (let i = 0; i < 2; i++) {
    const s = fxSlot(game.fx, 'scuffs'), side = i ? 1 : -1;
    s.on = true; s.a = d.heading; s.x = d.x + side * 0.1; s.z = d.z + 0.15;
  }
}


function magpiesIn(game, c, rand) {
  const L = c.lawn || game.calls.spots.lawn, C = TUNE.calls;
  c.birds = [];
  for (let i = 0; i < C.magpieN; i++) {
    const x = L[0] + rand() * (L[2] - L[0]), z = L[1] + rand() * (L[3] - L[1]);
    c.birds.push({ x, z, y: 0, a: rand() * 2 * Math.PI, hopT: rand() * C.hopEvery[1], k: -1, x0: x, z0: z, x1: x, z1: z, fx: 0, fz: 0 });
  }
  Object.assign(c, { phase: 'feed', warbleT: C.warbleEvery, flyT: 0 });
  flock(c);
}
function flock(c) {
  let x = 0, z = 0;
  for (const b of c.birds) { x += b.x; z += b.z; }
  c.x = c.px = x / c.birds.length; c.z = c.pz = z / c.birds.length;
}
function stepMagpies(game, c, dt, hour, rand) {
  const C = TUNE.calls, L = c.lawn || game.calls.spots.lawn, d = game.dog, ev = game.events;
  if (c.phase === 'fly') {
    c.flyT += dt;
    const k = Math.min(1, c.flyT / C.flyFor);
    for (const b of c.birds) { b.x = b.x0 + b.fx * C.flyAway * k; b.z = b.z0 + b.fz * C.flyAway * k; b.y = C.flyAway * 0.5 * k; }
    if (k >= 1) end(game, c);
    return;
  }
  const r = Math.hypot(d.x - c.x, d.z - c.z), fast = Math.hypot(d.vx || 0, d.vz || 0) >= C.scareSpeed;
  if (r <= C.magpieScare * 0.5 || (fast && r <= C.magpieScare)) return flyOff(game, c, d, true, rand);
  if (c.t >= C.magpieStay - 1e-9) return flyOff(game, c, d, false, rand);
  if ((c.warbleT -= dt) <= 0) { c.warbleT = C.warbleEvery; ev.push('calls:warble'); }
  for (const b of c.birds) {
    if (b.k >= 0) {
      b.k = Math.min(1, b.k + dt / C.hopFor);
      b.x = b.x0 + (b.x1 - b.x0) * b.k; b.z = b.z0 + (b.z1 - b.z0) * b.k; b.y = C.hopUp * Math.sin(Math.PI * b.k);
      if (b.k >= 1) { b.k = -1; b.y = 0; footprint(game.calls, b); }
      continue;
    }
    if ((b.hopT -= dt) > 0) continue;
    b.hopT = C.hopEvery[0] + rand() * (C.hopEvery[1] - C.hopEvery[0]);
    const a = rand() * 2 * Math.PI, s = C.hop * (C.hopShort + (1 - C.hopShort) * rand());
    const x = Math.min(L[2], Math.max(L[0], b.x + Math.sin(a) * s)), z = Math.min(L[3], Math.max(L[1], b.z + Math.cos(a) * s));
    if (inSolid(game.solidRects, x, z)) continue;
    b.x0 = b.x; b.z0 = b.z; b.x1 = x; b.z1 = z; b.k = 0; b.a = Math.atan2(x - b.x, z - b.z);
  }
  flock(c);
}
function flyOff(game, c, d, scared, rand) {
  const C = TUNE.calls;
  c.phase = 'fly'; c.flyT = 0;
  const away = Math.atan2(c.x - d.x, c.z - d.z);
  for (const b of c.birds) {
    const a = away + (rand() - 0.5) * C.scatter;
    b.x0 = b.x; b.z0 = b.z; b.fx = Math.sin(a); b.fz = Math.cos(a); b.a = a; b.k = -1;
  }
  if (!scared) return;
  game.events.push('calls:flap');
  const calls = game.calls;
  for (let i = 0; i < C.feathers; i++) {
    const f = calls.feathers[calls.n.feathers++ % calls.feathers.length], a = rand() * 2 * Math.PI, r = C.featherR[0] + rand() * (C.featherR[1] - C.featherR[0]);
    f.on = true; f.x = c.x + Math.sin(a) * r; f.z = c.z + Math.cos(a) * r; f.a = rand() * 2 * Math.PI; f.k = i;
  }
}
function footprint(calls, b) {
  const p = calls.prints[calls.n.prints++ % calls.prints.length];
  p.on = true; p.x = b.x; p.z = b.z; p.a = b.a; p.t = 0;
}
function inSolid(rects, x, z) {
  for (const q of rects || []) if (x > q[0] - 0.08 && x < q[2] + 0.08 && z > q[1] - 0.08 && z < q[3] + 0.08) return true;
  return false;
}


function sprinklersAfter(game, calls, dt) {
  const C = TUNE.calls, c = calls.list.sprinklers, on = c.on, d = game.dog;
  for (const h of calls.heads) {
    if (on) { h.wet = Math.min(1, h.wet + dt / C.wetUp); h.a += C.spin * dt; }
    else h.wet = Math.max(0, h.wet - dt / C.dryFor);
  }
  if (on && inSpray(calls.heads, d)) { d.wet = true; d.dryT = 0; }
  else if (d.wet && (d.dryT = (d.dryT || 0) + dt) >= C.shakeAfter - 1e-9) {
    d.wet = false;
    cue(d, 'shake');
    game.events.push('calls:shake');
    if (game.fx) for (let i = 0; i < C.shakeDrops; i++) {
      const s = fxSlot(game.fx, 'wets'), a = i * 2 * Math.PI / C.shakeDrops + d.heading, r = C.shakeRing[i % 2];
      s.on = true; s.x = d.x + Math.sin(a) * r; s.z = d.z + Math.cos(a) * r; s.a = i; s.r = C.dropR; s.t = 0; s.lie = false;
    }
  }
  if (!on) return;
  for (const p of game.cast) if (!p.family && !(p.downT > 0)) soak(game, c, p, p.kind === 'kid');
  soak(game, c, game.owner, false);
}
function inSpray(heads, b) {
  for (const h of heads) if (Math.hypot(h.x - b.x, h.z - b.z) <= TUNE.calls.reach) return true;
  return false;
}
function soak(game, c, p, kid) {
  if (p.soaked === c.run || !inSpray(game.calls.heads, p)) return;
  p.soaked = c.run;
  c.x = p.x; c.z = p.z;
  c.who = p;
  cue(p, kid ? 'clap' : 'clutch');
  game.events.push(kid ? 'calls:squeal' : 'calls:yelp');
}

function marks(calls, dt) {
  const C = TUNE.calls;
  for (const p of calls.prints) if (p.on && (p.t += dt) > C.printFor) p.on = false;
}


function notice(game, calls, dt) {
  const C = TUNE.calls, d = game.dog;
  if (!d) return;
  const call = d.call || (d.call = [0, 0]);
  if (d.heedT > 0) d.heedT = Math.max(0, d.heedT - dt);
  if (d.frenzy || d.state === 'sleep' || d.moment === 'lapCall') return;
  let best = null, bd = Infinity, look = null, ld = Infinity, fresh = false, huff = false;
  for (let i = 0; i < KINDS.length; i++) {
    const c = calls.list[KINDS[i]];
    if (!c.on || !Number.isFinite(c.x)) continue;
    const r = Math.hypot(c.x - d.x, c.z - d.z), heard = c.loud && r <= C.hear[c.kind];
    if (!heard && r > C.see) continue;
    const sight = los(d.x, d.z, c.x, c.z, game.sightRects || NONE);
    if (!heard && !sight) continue;
    if (!c.heard) {
      c.heard = true; fresh = true;
      if (!sight || c.kind === 'gardener') huff = true;
    }
    if (r < ld) { ld = r; look = c; }
    d.heedT = C.heed;
    if (!sight || c.restT > 0) continue;
    const g = Math.hypot(c.px - d.x, c.pz - d.z);
    if (g <= C.near) { c.restT = C.rest; continue; }
    if (g < bd) { bd = g; best = c; }
  }
  const q = d.cue, hinting = !!q && q.kind === 'stare' && q.how === 'lost' && q.t < q.dur, free = !hinting && (!q || !q.kind || q.kind === 'stare');
  if (fresh && free) cue(d, 'stare');
  if (look && !hinting && d.cue && d.cue.kind === 'stare') { d.cue.lx = look.x; d.cue.lz = look.z; }
  if (huff) game.events.push('calls:huff');
  if (!best || d.player) return;
  const k = C.pull[best.kind] / bd;
  call[0] = (best.px - d.x) * k; call[1] = (best.pz - d.z) * k;
}

export const CALLS_WORDS_EN = { back: 'The parcel went back' };
export const CALLS_WORDS = overlay(CALLS_WORDS_EN, ZH.CALLS_WORDS);
export function callsLine(stats) {
  const parcel = stats && stats.parcel === 'back' ? CALLS_WORDS.back : '', mail = mailLine(stats);
  return parcel && mail ? `${parcel} · ${mail}` : parcel || mail;
}
