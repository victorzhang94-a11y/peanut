import { TUNE } from './tune.js?v=dc17f8a';
import { pokeSpot } from './touch.js?v=dc17f8a';
import { surfaceAt } from './soundmap.js?v=dc17f8a';

export const SEEN = {
  'opened:': 'door', 'closed:': 'door', 'leftOpen:': 'door', 'call:postie': 'bed', 'call:sprinklers': 'bed', 'call:gardener': 'bed',
  'rain:start': 'bed', 'rain:stop': 'bed', 'vac:auto': 'bed',
  thought: 'words', 'my:': 'words', 'quiet:thought': 'words', 'talk:': 'words', 'lost:need': 'words', 'discover:spot': 'words',
  'work:': 'words', 'calls:back': 'words', 'stash:none': 'words', dayEnd: 'words', 'dinner:late': 'words',
  caught: 'drawn', 'caught:away': 'drawn', 'caught:stare': 'drawn',
  unsnagged: 'drawn',
  'lost:found': 'words',
  'boss:': 'drawn',
  'lane:': 'drawn',
  'gown:': 'drawn',
  'dodgy:': 'drawn',
  'her:': 'drawn', 'urge:': 'drawn', 'need:': 'drawn', 'spot:': 'drawn', 'lawn:fetch': 'drawn', 'partner:': 'drawn', 'picnic:': 'drawn',
  'heard:': 'words',
  snatched: 'drawn', whiff: 'drawn', 'postie:blown': 'drawn',
  fed: 'drawn', 'wriggle:lost': 'drawn',
  ignored: 'drawn',
  'habit:': 'drawn',
  'own:': 'drawn',
  'ear:perk': 'drawn',
  'ball:back': 'drawn', 'life:pat': 'drawn', 'tug:warn': 'drawn', 'want:': 'drawn', 'lost:found': 'words',
  answered: 'drawn',
  snuffled: 'drawn', 'yard:in': 'drawn', 'tug:stopped': 'drawn', 'tug:lead': 'drawn', 'tug:lost:': 'drawn', lock: 'drawn',
  'drive:': 'drawn', 'visitor:gone': 'drawn', 'accident:': 'drawn', bagged: 'drawn', poo: 'drawn', pooed: 'drawn', weed: 'drawn',
  'poo:home': 'drawn', bedUp: 'drawn', 'body:bow': 'drawn', 'chased:flyer': 'drawn', 'coffee:': 'drawn', 'mood:flapOpen': 'drawn',
  'surprise:moth': 'drawn', 'used:': 'drawn', 'tow:end': 'drawn', 'trigger:': 'drawn', escaped: 'drawn', 'grubby:on': 'drawn',
  'want:': 'drawn', 'tug:warn': 'drawn',
  'ball:back': 'drawn',
  rip: 'words', leadGrab: 'drawn', business: 'drawn', 'poo:sniff': 'drawn', unsnagged: 'drawn',
  sprint: 'puff', pull: 'tap', close: 'tap', 'use:ball': 'tap', 'use:tug': 'tap', 'treat:empty': 'tap',
  lieDown: 'day', skip: 'day', outing: 'day', walk: 'day', 'moment:bedtime': 'day', 'moment:couch': 'day', 'moment:end': 'day',
  'moment:pool': 'day', 'moment:visitor': 'day',
};
export const BUZZ = {
  'surge:caught': 'catch', 'bike:held': 'catch', 'park:huff': 'catch', 'sock:caught': 'catch', 'keep:caught': 'catch', 'caught:got': 'catch',
  'getaway:caught': 'catch', 'wriggle:on': 'catch', 'frisbee:caught': 'catch',
  'bumped:peanut': 'bump', closeCall: 'bump', stagger: 'bump', flat: 'bump', bowled: 'bump', 'crash:': 'bump', 'wrestle:slam': 'bump',
  'tow:stumble': 'bump',
  nailed: 'win', 'wriggle:free': 'win', strut: 'win', 'chain:take': 'win', 'react:take': 'win', wonPull: 'win', 'trick:click': 'win',
  'scent:found': 'win', 'secret:found': 'win',
};
export const POPS = {
  grabbed: 'her', 'grab:': 'her', 'stole:': 'her', 'pwreck:': 'her', 'find:': 'her', 'stick:pick': 'her', 'discover:carry': 'her',
  'food:up': 'you', 'food:filled': 'you', 'item:back': 'you', 'stash:get': 'you', 'stash:put': 'you', 'stash:found': 'you',
  pickUp: 'you', 'postie:pick': 'you', gotLead: 'you', 'sock:back': 'you',
};
export const HOPS = { 'hop:couch': 1, 'lap:up': 1, 'pen:hop': 1, 'pen:over': 1, 'pen:back': 1, 'bench:jump': 1, 'jumped:': 1, hopped: 1 };
export const LANDS = { 'hop:couch': 'her', 'lap:up': 'her', hopped: 'her', 'use:couch': 'you', 'bed:back': 'you', 'nap:start': 'you', 'game:start': 'you',
  'feet:on': 'her', flop: 'her' };
const RANK = { catch: 1, bump: 2, win: 3 };

function lookup(T, e) {
  if (T[e] !== undefined) return T[e];
  let best = null;
  for (const k in T) if (k.endsWith(':') && e.startsWith(k) && (!best || k.length > best.length)) best = k;
  return best ? T[best] : null;
}
export const seenOf = e => lookup(SEEN, e) || null;
export const buzzOf = e => lookup(BUZZ, e) || null;

const CUES = 8;
export function createFeel() {
  const cues = [];
  for (let i = 0; i < CUES; i++) cues.push({ kind: '', x: 0, z: 0, dir: 0, tint: '' });
  return { cues, n: 0, buzz: null, t: 0, buzzAt: -Infinity, dustAt: -Infinity, was: { x: NaN, z: NaN, vx: 0, vz: 0, sp: 0, sprinting: false } };
}

function cue(fs, kind, x, z, dir, tint) {
  if (fs.n >= fs.cues.length) return;
  const c = fs.cues[fs.n++];
  c.kind = kind; c.x = x; c.z = z; c.dir = dir; c.tint = tint;
}

export function feelStep(fs, game, dt) {
  const P = TUNE.feel.puffs, d = game.dog, ev = game.events, w = fs.was;
  fs.n = 0; fs.buzz = null;
  if (!(dt > 0)) return fs;
  fs.t += dt;
  const vx = d.vx || 0, vz = d.vz || 0, sp = Math.hypot(vx, vz), moved = Math.hypot(d.x - w.x, d.z - w.z);
  const ok = Number.isFinite(moved) && moved <= TUNE.touch.jump * dt && d.state !== 'sleep' && !d.carried;
  let dust = false;
  if (ok) {
    if (w.sp >= P.skidFrom && (w.sp - sp) / dt >= P.skid) dust = true;
    if (sp >= P.turnFrom && w.sp >= P.turnFrom) {
      const turn = Math.abs(Math.atan2(w.vx * vz - w.vz * vx, w.vx * vx + w.vz * vz));
      if (turn / dt >= P.turn) dust = true;
    }
    if (d.sprinting && !w.sprinting) dust = true;
  }
  for (let i = 0; i < ev.length; i++) if (lookup(HOPS, ev[i])) dust = true;
  if (dust && fs.t - fs.dustAt >= P.cool) {
    fs.dustAt = fs.t;
    const dir = sp > 0.05 ? Math.atan2(vx, vz) : (d.heading || 0);
    cue(fs, 'dust', d.x, d.z, dir, surfaceAt(game, d.x, d.z));
  }
  w.x = d.x; w.z = d.z; w.vx = vx; w.vz = vz; w.sp = sp; w.sprinting = !!d.sprinting;
  let herPop = false, youPop = false, kind = null;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i], who = lookup(POPS, e), b = lookup(BUZZ, e);
    if (who === 'her' && !herPop) { herPop = true; cue(fs, 'pop', d.x, d.z, 0, 'pop'); }
    if (who === 'you' && !youPop) { youPop = true; cue(fs, 'pop', game.owner.x, game.owner.z, 0, 'pop'); }
    if (b && (!kind || RANK[b] > RANK[kind])) kind = b;
  }
  if (kind && fs.t - fs.buzzAt >= TUNE.feel.buzz.gap) { fs.buzzAt = fs.t; fs.buzz = TUNE.feel.buzz[kind]; }
  if (game.touch) lands(game, ev);
  return fs;
}

function lands(game, ev) {
  const L = TUNE.feel.land, n = ev.length;
  for (let i = 0; i < n; i++) {
    const who = lookup(LANDS, ev[i]);
    if (!who) continue;
    const b = who === 'her' ? game.dog : game.owner;
    let best = null, bd = L.reach;
    for (const s of game.touch.spots) {
      if (s.kind !== 'squash' || s.t >= 0) continue;
      const dx = Math.max(s.rect[0] - b.x, 0, b.x - s.rect[2]), dz = Math.max(s.rect[1] - b.z, 0, b.z - s.rect[3]), dd = Math.hypot(dx, dz);
      if (dd <= bd) { bd = dd; best = s; }
    }
    if (best) pokeSpot(game, best, L.k, b.heading || 0, who);
  }
}
