import { note, youThink, openNear, sendable, ownerDayHooks, potPlace } from './ownerday.js?v=49f6089';
import { errand, onErrand, atErrand, addJob, jobDone } from './jobs.js?v=49f6089';
import { atHigh, islandTop, parcelHook } from './nextparcel.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { go, next } from './peanut/core.js?v=49f6089';
import { putLeadOn } from './peanut.js?v=49f6089';
import { stashAt } from './peanutschemes.js?v=49f6089';
import { locked } from './checkpoint.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { los } from './geom.js?v=49f6089';
import { FOILED } from './ownerwords.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const EPS = 1e-6;
const TAG = 'foiled';
const TRY = { parcel: ['binJump', ''], bins: ['stare', 'lost'], stash: ['stare', 'lost'], gate: ['stare', 'lost'], pot: ['dig', ''] };
const ABLE = new Set(['roam', 'follow', 'loose']);
const HOOK = { you: [1, 0.6], kitchen: 1.5 };

const AT = new WeakMap();
const fresh = () => ({ seeT: 0, tryT: 0, tag: null, bolted: false, outWas: null, shut: false, lx: 0, lz: 0, gate: undefined, by: null });
const side = F => { let s = AT.get(F); if (!s) AT.set(F, s = fresh()); return s; };
const T = () => TUNE.ownerDay.foiled;
const tryFor = what => (what === 'parcel' ? T().jump : what === 'pot' ? T().dig : T().sniff);
const gateOf = game => (game.doors || []).find(q => q.id === 'gate') || null;
const foiledOf = game => (game.ownerDay && game.ownerDay.foiled) || null;

export function createFoiled(game) {
  const F = { done: new Set(), due: null, phase: 'idle', t: 0, stashFound: false };
  AT.set(F, fresh());
  return F;
}

function earned(game, F, what) {
  const OD = game.ownerDay;
  switch (what) {
    case 'parcel': return atHigh(game);
    case 'bins': return jobDone(game, 'binsIn') && !OD.bins.tipped;
    case 'stash': return F.stashFound && OD.stash.items.length === 0;
    case 'gate': { const s = side(F); return !!OD.out && OD.out.state === 'spent' && s.shut && !s.bolted; }
    case 'pot': return !!OD.pot && OD.pot.state === 'moved';
  }
  return false;
}
const open = (game, F, what) => !F.done.has(what) && earned(game, F, what);

export function stepFoiled(game, dt, from) {
  const F = foiledOf(game);
  if (!F || game.asPeanut) return;
  const s = side(F), d = game.dog, OD = game.ownerDay;
  const O = OD.out;
  if (O) {
    if (O.state === 'bolted') s.bolted = true;
    if (s.outWas === 'open' && O.state === 'spent') s.shut = true;
    s.outWas = O.state;
  }
  if (!game.day || game.day.ended || d.player) { if (F.due) drop(game, F, s); return; }
  if (F.due) { play(game, F, s, dt); return; }
  if (locked(game)) return;
  s.tryT -= dt;
  const top = open(game, F, 'parcel') ? islandTop(game.world) : null;
  if (top && sendable(game) && sees(game, top.x, top.z, T().see)) s.seeT += dt; else s.seeT = 0;
  if (able(d) && byKerb(d) && open(game, F, 'bins')) {
    start(game, F, s, 'bins', null);
    play(game, F, s, dt);
    return;
  }
  if (s.tryT > 0) return;
  if (top && s.seeT >= T().after - EPS) { send(game, F, s, 'parcel', besideIsland(game), [top.x, top.z]); return; }
  if (!open(game, F, 'gate') || !sendable(game)) return;
  if (s.gate === undefined) s.gate = gateOf(game);
  const gate = s.gate;
  if (!gate || gate.open || d.z <= gate.cz) return;
  const by = s.by || (s.by = openNear(game, [gate.cx, gate.cz + T().by]));
  if (sees(game, by[0], by[1], TUNE.peanut.exitReach)) send(game, F, s, 'gate', by, [gate.cx, gate.cz]);
}

function sees(game, x, z, m) {
  const d = game.dog;
  return Math.hypot(d.x - x, d.z - z) <= m + EPS && los(d.x, d.z, x, z, game.sightRects || []);
}
function byKerb(d) {
  const K = TUNE.daily.bins.kerb, m = T().binNear + EPS;
  for (let i = 0; i < K.length; i++) if (Math.hypot(d.x - K[i][0], d.z - K[i][1]) <= m) return true;
  return false;
}
const able = d => !d.player && !d.frenzy && !d.want && !d.holds && ABLE.has(d.state);

function besideIsland(game) {
  const i = game.world.things.find(q => q.id === 'island'), d = game.dog;
  const x = Math.min(i.x + i.w / 2, Math.max(i.x - i.w / 2, d.x)), z = i.z + T().side * (i.d / 2 + T().out);
  return openNear(game, [x, z]);
}

function send(game, F, s, what, at, look) {
  s.tryT = TUNE.ownerDay.stash.retry;
  if (!errand(game, 'wanderIn', at, look, tryFor(what) + T().look, TAG)) return;
  F.due = what; F.phase = 'go'; F.t = 0;
  s.tag = TAG; s.seeT = 0;
}

function start(game, F, s, what, tag) {
  const d = game.dog;
  F.due = what; F.phase = 'try'; F.t = 0;
  s.tag = tag;
  if (tag) { s.lx = d.thing.lx; s.lz = d.thing.lz; } else {
    const K = TUNE.daily.bins.kerb, k = Math.hypot(d.x - K[0][0], d.z - K[0][1]) <= Math.hypot(d.x - K[1][0], d.z - K[1][1]) ? K[0] : K[1];
    s.lx = k[0]; s.lz = k[1];
  }
  hold(d, TRY[what][0], tryFor(what), 0, s.lx, s.lz, TRY[what][1]);
  const sniff = TRY[what][0] === 'stare';
  game.events.push(sniff ? 'foiled:sniff' : 'foiled:try');
}

const holding = (game, s) => (s.tag ? onErrand(game.dog, s.tag) : able(game.dog));

function play(game, F, s, dt) {
  const d = game.dog, what = F.due;
  if (!holding(game, s)) { if (F.phase === 'look') finish(game, F, s); else drop(game, F, s); return; }
  if (F.phase === 'go') {
    if (!atErrand(d, s.tag)) return;
    start(game, F, s, what, s.tag);
  }
  if (s.tag) d.thing.left = Math.max(d.thing.left, tryFor(what) + T().look);
  if (F.phase === 'try') {
    hold(d, TRY[what][0], tryFor(what), F.t, s.lx, s.lz, TRY[what][1]);
    if ((F.t += dt) < tryFor(what) - EPS) return;
    F.phase = 'look'; F.t = 0;
    F.done.add(what);
    game.events.push('foiled:look');
    note(game, 'foiled', { what });
  }
  const o = game.owner;
  hold(d, 'stare', T().look, F.t, o.x, o.z, 'foiled');
  if (s.tag) { d.thing.lx = o.x; d.thing.lz = o.z; }
  if ((F.t += dt) >= T().look - EPS) finish(game, F, s);
}

function hold(d, kind, dur, t, lx, lz, how) {
  if (!d.cue || d.cue.kind !== kind) cue(d, kind, dur);
  const c = d.cue;
  c.dur = dur; c.t = t; c.lx = lx; c.lz = lz; c.how = how;
}

function finish(game, F, s) {
  const what = F.due;
  herself(game, F, s);
  youThink(game, FOILED[what], 'foiled:' + what);
}

function drop(game, F, s) {
  herself(game, F, s);
  s.seeT = 0;
}

function herself(game, F, s) {
  const d = game.dog, c = d.cue, what = F.due;
  if (s.tag === TAG && onErrand(d, TAG)) go(d, next(d), game);
  const mine = c && what && ((c.kind === TRY[what][0] && c.how === TRY[what][1]) || (c.kind === 'stare' && (c.how === 'lost' || c.how === 'foiled')));
  if (mine) { c.kind = ''; c.how = ''; }
  F.due = null; F.phase = 'idle'; F.t = 0;
  s.tag = null;
}

export function foilAt(game, what, tag) {
  const F = foiledOf(game), d = game.dog;
  if (!F || game.asPeanut || !game.day || game.day.ended) return false;
  if (F.due) return F.due === what && side(F).tag === tag;
  if (!TRY[what] || !open(game, F, what) || !atErrand(d, tag)) return false;
  start(game, F, side(F), what, tag);
  return true;
}

export function leaveFoiled(game) {
  const F = foiledOf(game);
  if (!F) return;
  const s = side(F), d = game.dog;
  if (F.due && s.tag && s.tag !== TAG && onErrand(d, s.tag)) go(d, next(d), game);
  if (F.due) drop(game, F, s);
  s.seeT = 0; s.tryT = 0;
  const O = game.ownerDay.out;
  s.outWas = O ? O.state : null;
}


export function foiledHook(game, what) {
  const F = foiledOf(game), OD = game.ownerDay;
  if (!F || !TRY[what] || !game.day || game.asPeanut) return;
  const s = side(F), d = game.dog, o = game.owner;
  if (F.due) drop(game, F, s);
  F.done.delete(what);
  Object.assign(d, { vx: 0, vz: 0, path: null, target: null, loose: false, onLead: false, want: null, holds: null, frenzy: false });
  if (game.leadAt === 'dog') game.leadAt = 'hand';
  go(d, 'roam', game);
  let at = null, look = null, tag = TAG;
  if (what === 'parcel') {
    if (!atHigh(game)) parcelHook(game, 'high');
    const top = islandTop(game.world);
    Object.assign(d, { x: top.x, z: top.z + HOOK.kitchen });
    at = besideIsland(game); look = [top.x, top.z];
  } else if (what === 'gate') {
    const gate = gateOf(game);
    if (!gate) return;
    gate.open = false; gate.t = 0;
    if (!OD.out) OD.out = { state: 'spent' };
    OD.out.state = 'spent'; s.bolted = false; s.shut = true; s.outWas = 'spent';
    at = openNear(game, [gate.cx, gate.cz + T().by]); look = [gate.cx, gate.cz];
  } else if (what === 'stash') {
    OD.stash.items.length = 0; F.stashFound = true;
    ownerDayHooks(game, 'carry:remote');
    for (const r of OD.stash.runs) if (r.what === 'remote') r.at = clockHours(game.day);
    at = openNear(game, stashAt(game.world)); tag = 'stash:put';
  } else if (what === 'pot') {
    ownerDayHooks(game, 'pot:moved');
    if (OD.pot.state !== 'moved') return;
    const now = clockHours(game.day), P = potPlace(game);
    if (OD.picks.pot == null || OD.picks.pot > now) OD.picks.pot = now;
    at = openNear(game, P.stand); look = P.at; tag = 'pot';
  } else {
    for (const kind of ['binsOut', 'binsIn']) {
      if (jobDone(game, kind)) continue;
      const j = game.jobs && (game.jobs.list.find(q => q.kind === kind) || addJob(game, kind, kind === 'binsIn' ? OD.bins.kerb : OD.bins.row));
      if (j) { j.state = 'done'; j.progress = 1; }
    }
    OD.bins.tipped = false;
    const k = TUNE.daily.bins.kerb[0];
    at = openNear(game, [k[0], k[1] + T().binNear / 2]); tag = null;
  }
  Object.assign(d, { x: at[0], z: at[1] });
  const you = openNear(game, [at[0] + HOOK.you[0], at[1] + HOOK.you[1]]);
  Object.assign(o, { x: you[0], z: you[1], vx: 0, vz: 0, heading: Math.atan2(at[0] - you[0], at[1] - you[1]), inBed: false, couch: false, ground: false });
  if (tag === TAG && !errand(game, 'wanderIn', at, look, tryFor(what) + T().look, TAG)) return;
  if (tag === 'pot' && !errand(game, 'wanderIn', at, look, TUNE.ownerDay.pot.digFor * 2, 'pot')) return;
  if (tag) { d.thing.x = at[0]; d.thing.z = at[1]; d.thing.at = true; }
  if (what === 'bins' && putLeadOn(d, o)) { game.leadAt = 'dog'; go(d, 'follow', game); }
  start(game, F, s, what, tag);
  F.t = tryFor(what) / 2;
  hold(d, TRY[what][0], tryFor(what), F.t, s.lx, s.lz, TRY[what][1]);
}
