import { TUNE } from './tune.js?v=0da81a3';
import { toiletAt } from './peanut/needs.js?v=0da81a3';

const DIGS = new Set(['sand', 'garden', 'pot']);
const NOSE = 0.45;
const pool = (n, make) => { const a = []; for (let i = 0; i < n; i++) a.push(make()); return a; };
const R = () => TUNE.react;

export function createFx() {
  const T = R(), K = T.keep;
  return {
    bits: pool(T.bits * K.bits, () => ({ on: false, x: 0, z: 0, vx: 0, vz: 0, a: 0, va: 0, k: 0, peg: false, what: '' })),
    fluff: pool(T.fluff * K.fluff, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rest: false })),
    grains: pool(T.grains, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, soil: false, fleck: false, grass: false, leaf: false })),
    piles: pool(T.piles * K.piles, () => ({ on: false, x: 0, z: 0, h: 0, soil: false, leaf: false })),
    pits: pool(T.pits * K.pits, () => ({ on: false, x: 0, z: 0, d: 0, soil: false })),
    flats: pool(T.flats, () => ({ on: false, x: 0, z: 0, a: 0, t: 0 })),
    crumbs: pool(T.crumbs, () => ({ on: false, x: 0, z: 0, t: 0, k: 0 })),
    scuffs: pool(T.scuffs, () => ({ on: false, x: 0, z: 0, a: 0 })),
    wets: pool(T.wets, () => ({ on: false, x: 0, z: 0, a: 0, r: 0, t: 0, lie: false })),
    drops: pool(T.drops, () => ({ on: false, x: 0, z: 0, a: 0, t: 0, what: '', from: null, kept: false })),
    n: { bits: 0, fluff: 0, grains: 0, piles: 0, pits: 0, flats: 0, crumbs: 0, scuffs: 0, wets: 0, drops: 0 },
    bin: { t: -1, x: 0, z: 0, dir: 0, roll: 0 }, whip: { t: -1 }, fly: { t: -1, x0: 0, z0: 0, x1: 0, z1: 0 },
    digT: 0, scrabT: 0, at: null,
  };
}

function slot(fx, name) { const p = fx[name], s = p[fx.n[name] % p.length]; fx.n[name]++; return s; }
export const fxSlot = slot;

export function keepIn(pool, x, z) {
  let best = pool[0], bd = Infinity;
  for (let i = 0; i < pool.length; i++) {
    const s = pool[i];
    if (!s.on) return s;
    const q = (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z);
    if (q < bd) { bd = q; best = s; }
  }
  return best;
}
export const keep = (fx, name, x, z) => keepIn(fx[name], x, z);

const CRUMB_NOSE = 0.4;
const PAWS = [0.1, 0.12];
export function crumbsAt(game, d) {
  if (!game.fx) return;
  for (let i = 0; i < 3; i++) {
    const s = slot(game.fx, 'crumbs');
    s.on = true; s.t = 0; s.k = i;
    s.x = d.x + Math.sin(d.heading) * CRUMB_NOSE + (i - 1) * 0.05; s.z = d.z + Math.cos(d.heading) * CRUMB_NOSE + ((i * 2) % 3 - 1) * 0.04;
  }
}
export function scuffsAt(game, d) {
  if (!game.fx) return;
  for (let i = 0; i < 2; i++) {
    const s = slot(game.fx, 'scuffs'), side = i ? 1 : -1;
    s.on = true; s.a = d.heading; s.x = d.x + side * PAWS[0]; s.z = d.z + PAWS[1];
  }
}
export const TOYS = new Set(['ball', 'stick']);
const GATE = new WeakMap();
export function gateZ(game) {
  let z = GATE.get(game);
  if (z === undefined) { const g = game.doors.find(q => q.kind === 'gate'); z = g ? g.cz : -Infinity; GATE.set(game, z); }
  return z;
}

export function cue(body, kind, dur) {
  if (!body) return;
  const c = body.cue || (body.cue = { kind: '', t: 0, dur: 0, how: '', lx: 0, lz: 0 });
  c.kind = kind; c.t = 0; c.dur = dur ?? (R().cues[kind] || 1); c.how = '';
}

export function stepFx(game, dt, from = 0) {
  const fx = game.fx;
  if (!fx) return;
  const ev = game.events, d = game.dog, o = game.owner, T = R(), n = ev.length;
  for (let i = from; i < n; i++) {
    const e = ev[i];
    if (e === 'wreck:bin') tip(game, fx, d);
    else if (e === 'wreck:parkbin') spillBin(game, fx, d);
    else if (e === 'burst') burst(fx, d, T);
    else if (e === 'rolled') { flat(fx, d); cue(d, 'roll'); }
    else if (e === 'pat') { cue(d, 'lean'); cue(o, 'crouch', TUNE.pat.seconds); }
    else if (e === 'belly') { cue(d, 'belly'); cue(o, 'crouch', T.bellyFor); }
    else if (e === 'munch' && !d.player) treat(game, fx, d, ev, from, n);
    else if (e === 'treat:coming' || e === 'treat:lying' || e === 'treat:ignored') cue(o, 'toss');
    else if (e === 'ripped') { fx.whip.t = 0; cue(o, 'stumble', game.asPeanut ? TUNE.asPeanut.ripStun : undefined); cue(d, 'spin'); ev.push('snap', 'oi'); }
    else if (e.length > 6 && e.startsWith('crash:')) crash(game, fx, d, e);
    else if (e === 'poo') cue(d, 'circle');
    else if (e === 'kickback') kickBack(game, fx, d, T);
    else if (e === 'drink') { splash(fx, d, T); cue(d, 'lick'); }
    else if (e === 'sink:splash') splashRound(fx, d, T);
    else if (e === 'use:water') cue(o, 'crouch', TUNE.things.seconds.water);
    else if (e === 'frenzy:block') cue(o, 'block');
    else if (e === 'lick' || e === 'sigh' || e === 'grumpy' || e === 'yawn') cue(d, e);
    else if (e === 'cooled') { const s = slot(fx, 'wets'); Object.assign(s, { on: true, x: d.x, z: d.z, a: d.heading, r: 1, t: 0, lie: true }); }
  }
  dig(game, fx, d, dt, T);
  move(game, fx, dt, T);
  if (fx.bin.t >= 0) fx.bin.t += dt;
  if (fx.whip.t >= 0 && (fx.whip.t += dt) > T.whip) fx.whip.t = -1;
  if (fx.fly.t >= 0 && (fx.fly.t += dt) > T.fly) fx.fly.t = -1;
  age(d, dt); age(o, dt);
  if (d.cue && d.cue.kind === 'treat') { d.cue.lx = o.x; d.cue.lz = o.z; }
  const cast = game.cast;
  for (let i = 0; i < cast.length; i++) age(cast[i], dt);
}
function age(b, dt) { const c = b && b.cue; if (c && c.kind && (c.t += dt) >= c.dur) c.kind = ''; }

function tip(game, fx, d) {
  const C = game.asPeanut && game.asPeanut.chaos, w = C && C.wrecks.find(q => q.id === 'bin');
  if (!w || fx.bin.t >= 0) return;
  const T = R(), b = fx.bin, dir = Math.atan2(d.x - w.x, d.z - w.z);
  const rects = game.solidRects || [], left = dir + Math.PI / 2, free = a => !solid(rects, w.x + Math.sin(a) * 0.75, w.z + Math.cos(a) * 0.75);
  b.t = 0; b.x = w.x; b.z = w.z; b.dir = free(left) ? left : dir - Math.PI / 2; b.roll = T.binRoll;
  for (let i = 0; i < T.bits; i++) {
    const s = keep(fx, 'bits', w.x + Math.sin(dir) * 0.25, w.z + Math.cos(dir) * 0.25), a = dir + (i / (T.bits - 1) - 0.5) * 1.6, v = T.bitSpeed[0] + (T.bitSpeed[1] - T.bitSpeed[0]) * ((i * 7) % T.bits) / T.bits;
    s.on = true; s.peg = false; s.what = ''; s.x = w.x + Math.sin(dir) * 0.25; s.z = w.z + Math.cos(dir) * 0.25;
    s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; s.a = i * 1.3; s.va = (i % 2 ? 1 : -1) * 6; s.k = i;
  }
  cue(d, 'binJump');
  d.vx = Math.sin(dir) * 2.4; d.vz = Math.cos(dir) * 2.4;
  game.events.push('clatter');
}

export function binUp(game) {
  const fx = game.fx, b = fx && fx.bin;
  if (!b || b.t < 0) return;
  const r = TUNE.asPeanut.chains.bin.sweep;
  for (const s of fx.bits) if (s.on && Math.hypot(s.x - b.x, s.z - b.z) <= r) s.on = false;
  b.t = -1;
}

function spillBin(game, fx, d) {
  const B = game.parkBins;
  let b = null, bd = Infinity;
  for (const id in B) { const q = B[id], r = Math.hypot(q.x - d.x, q.z - d.z); if (q.tipped && r < bd) { bd = r; b = q; } }
  if (!b) return;
  const K = TUNE.asPeanut.uproar.wreck, out = TUNE.poo.binSize / 2 + TUNE.poo.binH;
  const x = b.x + Math.sin(b.dir) * out, z = b.z + Math.cos(b.dir) * out;
  for (let i = 0; i < K.bits; i++) {
    const s = keep(fx, 'bits', x, z), a = b.dir + (i / (K.bits - 1) - 0.5) * K.fan, v = K.bitSpeed[0] + (K.bitSpeed[1] - K.bitSpeed[0]) * ((i * 5) % K.bits) / K.bits;
    s.on = true; s.peg = false; s.what = ''; s.x = x; s.z = z;
    s.vx = Math.sin(a) * v; s.vz = Math.cos(a) * v; s.a = i * 1.3; s.va = (i % 2 ? 1 : -1) * 6; s.k = i;
  }
  cue(d, 'binJump');
  game.events.push('clatter');
}

function burst(fx, d, T) {
  const x = d.x + Math.sin(d.heading) * NOSE, z = d.z + Math.cos(d.heading) * NOSE;
  for (let i = 0; i < T.fluff; i++) {
    const s = keep(fx, 'fluff', x, z), a = i * 2.39996, r = T.fluffSpread * (0.4 + 0.6 * ((i * 5) % 7) / 7);
    s.on = true; s.rest = false; s.x = x; s.y = 0.45; s.z = z;
    s.vx = Math.cos(a) * r; s.vz = Math.sin(a) * r; s.vy = T.fluffUp[0] + (T.fluffUp[1] - T.fluffUp[0]) * ((i * 3) % 5) / 5;
  }
  cue(d, 'shred');
}

function splash(fx, d, T) {
  const w = d.sip || { lx: d.x, lz: d.z }, toward = Math.atan2(d.x - w.lx, d.z - w.lz);
  for (let i = 0; i < T.splash; i++) {
    const s = slot(fx, 'wets'), a = toward + (i / Math.max(1, T.splash - 1) - 0.5) * 2.4, r = 0.16 + T.splashR * ((i * 3) % 5) / 5;
    Object.assign(s, { on: true, x: w.lx + Math.sin(a) * r, z: w.lz + Math.cos(a) * r, a: i * 1.7, r: 0.35 + 0.15 * (i % 3), t: 0, lie: false });
  }
}

function splashRound(fx, d, T) {
  for (let i = 0; i < T.splash; i++) {
    const s = slot(fx, 'wets'), a = d.heading + i / T.splash * 2 * Math.PI, r = 0.2 + T.splashR * ((i * 3) % 5) / 5;
    Object.assign(s, { on: true, x: d.x + Math.sin(a) * r, z: d.z + Math.cos(a) * r, a: i * 1.7, r: 0.35 + 0.15 * (i % 3), t: 0, lie: false });
  }
}

function flat(fx, d) { const s = slot(fx, 'flats'); s.on = true; s.x = d.x; s.z = d.z; s.a = d.heading; s.t = 0; }

function treat(game, fx, d, ev, from, n) {
  let how = 'snuffle';
  for (let i = from; i < n; i++) if (ev[i] === 'snatched') how = 'catch';
  const T = R();
  for (let i = 0; i < 3; i++) {
    const s = slot(fx, 'crumbs');
    s.on = true; s.t = 0; s.k = i;
    s.x = d.x + Math.sin(d.heading) * (NOSE - 0.05) + (i - 1) * 0.05; s.z = d.z + Math.cos(d.heading) * (NOSE - 0.05) + ((i * 2) % 3 - 1) * 0.04;
  }
  cue(d, 'treat', TUNE.peanut.munch + T.lockFor);
  d.cue.how = how;
}

function crash(game, fx, d, e) {
  const o = game.owner, T = R(), id = e.slice(6);
  for (let i = 0; i < 2; i++) {
    const s = slot(fx, 'scuffs'), side = i ? 1 : -1, c = Math.cos(d.heading), sn = Math.sin(d.heading);
    s.on = true; s.a = d.heading; s.x = d.x - sn * 0.3 + c * 0.09 * side; s.z = d.z - c * 0.3 - sn * 0.09 * side;
  }
  cue(d, 'bounce');
  game.events.push('thump');
  if (id === 'you') { cue(o, 'windmill'); return; }
  const p = who(game, id);
  if (!p) return;
  if (p.kind === 'kid') cue(p, 'clap');
  else if (game.visit && p === game.visit.p) {
    cue(p, 'clutch');
    if (game.parcel) { const f = fx.fly; f.t = 0; f.x0 = p.x; f.z0 = p.z; f.x1 = game.parcel.x; f.z1 = game.parcel.z; }
  } else cue(p, 'fall');
}
function who(game, id) { const c = game.cast; for (let i = 0; i < c.length; i++) if (c[i].id === id) return c[i]; return null; }

function kickBack(game, fx, d, T) {
  const sand = inSand(game, d.x, d.z), soil = !sand && toiletAt(game, d.x, d.z);
  for (let i = 0; i < TUNE.poo.spray; i++) {
    const s = slot(fx, 'grains'), back = d.heading + Math.PI + ((i * 0.618) % 1 - 0.5) * 1.2;
    const v = T.grainSpeed[0] + (T.grainSpeed[1] - T.grainSpeed[0]) * ((i * 0.381) % 1) * 0.7;
    s.on = true; s.fleck = true; s.leaf = false; s.soil = soil; s.grass = !sand && !soil;
    s.x = d.x - Math.sin(d.heading) * 0.35; s.z = d.z - Math.cos(d.heading) * 0.35; s.y = 0.08;
    s.vx = Math.sin(back) * v; s.vz = Math.cos(back) * v; s.vy = T.grainUp[0] * (0.5 + 0.3 * ((i * 0.7548) % 1));
  }
}
function inSand(game, x, z) {
  const pg = game.street && game.street.playground;
  return !!pg && x >= pg[0] && x <= pg[2] && z >= pg[1] && z <= pg[3];
}

function dig(game, fx, d, dt, T) {
  const w = d.state === 'wreck' && d.wrecking && d.wrecking.target;
  const digging = d.state === 'dig' || (!!w && DIGS.has(w.what));
  if (!digging) { fx.at = null; fx.digT = 0; return; }
  const soil = (!!w && w.what !== 'sand') || (d.state === 'dig' && !onSand(game, d));
  const nx = d.x + Math.sin(d.heading) * NOSE, nz = d.z + Math.cos(d.heading) * NOSE;
  let p = fx.at;
  if (!p || Math.hypot(p.x - nx, p.z - nz) > 0.4) {
    p = null;
    for (const q of fx.pits) if (q.on && Math.hypot(q.x - nx, q.z - nz) < 0.4) p = q;
    if (!p) {
      p = keep(fx, 'pits', nx, nz);
      if (!p.on) { p.on = true; p.x = nx; p.z = nz; p.d = 0; p.soil = soil; }
    }
    fx.at = p;
  }
  p.d = Math.min(T.pitMax, p.d + T.digRate * dt);
  if (!d.cue || d.cue.kind !== 'dig') cue(d, 'dig', 0.4); else d.cue.t = 0;
  fx.digT -= dt;
  while (fx.digT <= 0) {
    fx.digT += T.grainEvery;
    const s = slot(fx, 'grains'), k = fx.n.grains, back = d.heading + Math.PI + ((k * 0.618) % 1 - 0.5) * 1.1;
    const v = T.grainSpeed[0] + (T.grainSpeed[1] - T.grainSpeed[0]) * ((k * 0.381) % 1);
    s.on = true; s.soil = soil; s.fleck = false; s.grass = false; s.leaf = false; s.x = d.x - Math.sin(d.heading) * 0.3; s.z = d.z - Math.cos(d.heading) * 0.3; s.y = 0.12;
    s.vx = Math.sin(back) * v; s.vz = Math.cos(back) * v; s.vy = T.grainUp[0] + (T.grainUp[1] - T.grainUp[0]) * ((k * 0.7548) % 1);
  }
  if ((fx.scrabT -= dt) <= 0) { fx.scrabT = T.scrabbleEvery; game.events.push('scrabble'); }
}
function onSand(game, d) {
  const C = game.asPeanut && game.asPeanut.chaos;
  if (!C) return true;
  const y = C.yard, p = C.pit;
  return (!!y && d.x >= y[0] && d.x <= y[2] && d.z >= y[1] && d.z <= y[3]) || (!!p && d.x >= p[0] && d.x <= p[2] && d.z >= p[1] && d.z <= p[3]);
}

function move(game, fx, dt, T) {
  const rects = game.solidRects || [];
  for (const s of fx.bits) {
    if (!s.on) continue;
    const sp = Math.hypot(s.vx, s.vz);
    if (sp < 1e-3) { s.vx = 0; s.vz = 0; continue; }
    const k = Math.max(0, sp - T.bitDrag * dt) / sp;
    s.vx *= k; s.vz *= k;
    if (solid(rects, s.x + s.vx * dt, s.z + s.vz * dt)) { s.vx = 0; s.vz = 0; continue; }
    s.x += s.vx * dt; s.z += s.vz * dt; s.a += s.va * dt * k; s.va *= k;
  }
  for (const s of fx.fluff) {
    if (!s.on || s.rest) continue;
    s.vy = Math.max(-T.fluffFall, s.vy - T.gravity * 0.35 * dt);
    const k = Math.exp(-1.6 * dt);
    s.vx *= k; s.vz *= k;
    if (solid(rects, s.x + s.vx * dt, s.z + s.vz * dt)) { s.vx = 0; s.vz = 0; }
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (s.y <= 0.04) { s.y = 0.04; s.rest = true; }
  }
  for (const s of fx.grains) {
    if (!s.on) continue;
    if (s.leaf) { const k = Math.exp(-dt); s.vx *= k; s.vz *= k; s.vy -= T.gravity * TUNE.touch.leaves.fall * dt; }
    else s.vy -= T.gravity * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (s.y > 0) continue;
    s.on = false;
    if (s.fleck) continue;
    let p = null;
    for (const q of fx.piles) if (q.on && Math.hypot(q.x - s.x, q.z - s.z) < T.pileReach) p = q;
    if (!p) {
      p = keep(fx, 'piles', s.x, s.z);
      if (!p.on) { p.on = true; p.x = s.x; p.z = s.z; p.h = 0; p.soil = s.soil; p.leaf = false; }
    }
    p.h = Math.min(T.pileMax, p.h + T.pileGrow);
  }
  for (const s of fx.flats) if (s.on && (s.t += dt) > T.flatFor) s.on = false;
  for (const s of fx.crumbs) if (s.on && (s.t += dt) > T.crumbFor) s.on = false;
  for (const s of fx.wets) if (s.on && (s.t += dt) > T.wetFor) s.on = false;
  for (const s of fx.drops || []) if (s.on) s.t += dt;
}

function solid(rects, x, z) {
  for (let i = 0; i < rects.length; i++) { const q = rects[i]; if (x > q[0] - 0.03 && x < q[2] + 0.03 && z > q[1] - 0.03 && z < q[3] + 0.03) return true; }
  return false;
}
