import { slide } from './geom.js?v=dc17f8a';
import { go, next } from './peanut/core.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { CAT } from './catwords.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const LIGHTS = [-14, 1.5, 19, 33];
const IN = 0.25;
const TAU = Math.PI * 2, EPS = 1e-6;
const FROM = new Set(['follow', 'plant', 'lookback', 'sniff', 'stare']);
const wrapPi = a => a - TAU * Math.floor((a + Math.PI) / TAU);

export function streetLights(world) {
  const P = world.street && world.street.footpath, z = P ? P[3] - IN : -3.7;
  return LIGHTS.map(x => [x, z]);
}

const T = () => TUNE.wishCat.wrap;

export function tryWrap(game, W, at) {
  const d = game.dog, o = game.owner, R = T();
  if (!game.parkChaosOn || game.catWrap || game.asPeanut || !W || W.wrapped === W.outing || !at) return false;
  if (!d.onLead || d.loose || d.frenzy || d.player || game.fading || game.match || (game.park && game.park.on) || !FROM.has(d.state)) return false;
  if (d.state === 'stare' && d.stateT < R.after - EPS) return false;
  let pole = null, best = R.near + EPS;
  for (const p of streetLights(game.world)) { const r = Math.hypot(d.x - p[0], d.z - p[1]); if (r <= best) { best = r; pole = p; } }
  if (!pole) return false;
  const [px, pz] = pole, a0 = Math.atan2(d.z - pz, d.x - px), ac = Math.atan2(at[2] - pz, at[0] - px);
  let sweep = wrapPi(ac - a0);
  if (Math.abs(sweep) < R.minSweep) sweep += (Math.sign(sweep) || 1) * Math.PI;
  game.catWrap = { pole: [px, pz], cat: [at[0], at[2]], dir: Math.sign(sweep), sweep, a0, r0: Math.max(R.hold, best),
    ro: Math.hypot(o.x - px, o.z - pz), n: 1, turn: 0, a: Math.atan2(o.z - pz, o.x - px), ha: a0 + sweep, phase: 'whip', t: 0 };
  W.wrapped = W.outing;
  d.lockOn = { x: at[0], z: at[2], pull: TUNE.park.pull.cat };
  if (d.state !== 'stare') go(d, 'stare', game);
  cue(o, 'stumble');
  game.events.push('wrap:pole');
  line(game, CAT.wrapped);
  return true;
}

function line(game, text) { const m = game.msg; if (!m) return; m.text = text; m.left = TUNE.game.msgSeconds * 2; m.key = null; m.keyed = null; }

function put(b, x, z, rects) {
  const [nx, nz] = slide(b.x, b.z, x - b.x, z - b.z, TUNE.body.r, rects || []);
  b.x = nx; b.z = nz;
}

export function wrapHold(game, dt) {
  const w = game.catWrap;
  if (!w) return;
  const d = game.dog, o = game.owner, R = T();
  if (!game.parkChaosOn || !d.onLead || d.loose || d.frenzy || game.fading || !game.ownerDay || game.asPeanut || (game.day && game.day.ended)) { endWrap(game); return; }
  const [px, pz] = w.pole, rects = game.solidRects;
  const a = Math.atan2(o.z - pz, o.x - px), da = wrapPi(a - w.a);
  w.a = a;
  if (w.phase === 'whip') {
    w.t += dt;
    const k = Math.min(1, w.t / R.whip), e = 1 - (1 - k) * (1 - k);
    const ha = w.a0 + w.sweep * e, hr = w.r0 + (R.hold - w.r0) * e;
    put(d, px + Math.cos(ha) * hr, pz + Math.sin(ha) * hr, rects);
    const lim = Math.max(R.reach, Math.min(w.ro + (R.reach - w.ro) * e, TUNE.leadLength - 0.1 - hr));
    keepYou(o, px, pz, lim, R.inner, rects);
    if (k >= 1) { w.phase = 'on'; w.turn = 0; w.ha = wrapPi(Math.atan2(o.z - pz, o.x - px) + Math.PI); w.a = Math.atan2(o.z - pz, o.x - px); }
  } else {
    w.turn += da * w.dir;
    if (w.turn <= -TAU + EPS) {
      w.n--; w.turn += TAU;
      if (w.n <= 0) { free(game); return; }
    } else if (w.turn >= TAU - EPS) {
      if (w.n < R.max) { w.n++; w.turn -= TAU; game.events.push('wrap:twice'); line(game, CAT.twice); }
      else w.turn = TAU - EPS;
    }
    keepYou(o, px, pz, R.reach, R.inner, rects);
    const want = Math.atan2(o.z - pz, o.x - px) + Math.PI;
    w.ha += wrapPi(want - w.ha) * Math.min(1, R.follow * dt);
    put(d, px + Math.cos(w.ha) * R.hold, pz + Math.sin(w.ha) * R.hold, rects);
  }
  d.vx = 0; d.vz = 0;
  if (d.state === 'stare') d.stateT = 0;
}

function keepYou(o, px, pz, lim, inner, rects) {
  const x = o.x - px, z = o.z - pz, r = Math.hypot(x, z);
  if (r > lim) put(o, px + x / r * lim, pz + z / r * lim, rects);
  else if (r < inner) { const ux = r > EPS ? x / r : 1, uz = r > EPS ? z / r : 0; put(o, px + ux * inner, pz + uz * inner, rects); }
}

function free(game) {
  const d = game.dog;
  game.catWrap = null;
  game.events.push('wrap:free');
  line(game, CAT.free);
  if (d.state === 'stare') go(d, next(d), game);
}

export function endWrap(game) {
  if (!game.catWrap) return;
  game.catWrap = null;
  const d = game.dog;
  if (d && d.state === 'stare') go(d, next(d), game);
}

export function wrapAt(game) {
  const w = game.catWrap;
  if (!w || w.phase !== 'on') return null;
  return { x: w.pole[0], z: w.pole[1], n: w.n, way: -w.dir, ox: game.owner.x, oz: game.owner.z };
}

const VIA = { x: 0, y: 0, z: 0 };
export function wrapVia(game) {
  const w = game.catWrap;
  if (!w) return null;
  VIA.x = w.pole[0]; VIA.y = T().look.viaY; VIA.z = w.pole[1];
  return VIA;
}

export function wrapHook(game, W, at, twice) {
  if (!tryWrap(game, W, at)) return;
  const w = game.catWrap;
  w.t = T().whip;
  if (twice) w.n = 2;
  game.msg.text = twice ? CAT.twice : CAT.wrapped;
}
