import { segGap } from './peanutchaos.js?v=0da81a3';
import { errand, onErrand, atErrand } from './jobs.js?v=0da81a3';
import { sendable } from './ownerday.js?v=0da81a3';
import { indoorsAt } from './peanut/needs.js?v=0da81a3';
import { couchFront } from './owner.js?v=0da81a3';
import { go } from './peanut/core.js?v=0da81a3';
import { openCell } from './route.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { DID } from './ownerwords.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const EPS = 1e-6;
const ENDS = new Set(['retry', 'skip', 'lieDown']);
const UP = new Set(['roam', 'follow', 'snap']);
const WAIT = new WeakMap();
const wait = (key, dt) => { const t = (WAIT.get(key) || 0) - dt; WAIT.set(key, t); return t > 0; };

export function createGrubby(game) {
  if (!game.handsOnOn || !game.daily) return null;
  return { on: false, washT: 0, rubT: 0, couch: false, did: false, shake: null };
}

export const grubbyOn = game => !!(game.grubby && game.grubby.on);

export function stepGrubby(game, dt, from = 0) {
  const G = game.grubby;
  if (!G) return;
  const ev = game.events, d = game.dog, P = game.asPeanut;
  let rolled = !!(P && P.ev && P.ev.includes('rolled'));
  for (let i = from; i < ev.length; i++) {
    if (ev[i] === 'rolled') rolled = true;
    else if (ENDS.has(ev[i])) G.shake = null;
  }
  if (rolled && !G.on) { Object.assign(G, { on: true, washT: 0, rubT: 0, shake: null }); ev.push('grubby:on'); }
  if (G.on && sprayed(game, d) && (G.washT += dt) >= TUNE.hands.hose.washFor - EPS) clean(game, G);
  if (d.player) return;
  shake(game, G, dt);
  rub(game, G, dt);
}

function sprayed(game, d) {
  const w = game.spray;
  return !!(game.on && game.on.hose && w) && segGap(w.x0, w.z0, w.x1, w.z1, d.x, d.z) <= TUNE.asPeanut.hoseReach + EPS;
}

function clean(game, G) {
  const H = TUNE.hands.hose, d = game.dog, o = game.owner, ev = game.events;
  Object.assign(G, { on: false, washT: 0, rubT: 0, did: true });
  ev.push('grubby:clean');
  if (d.player) {
    cue(d, 'shake');
    if (Math.hypot(d.x - o.x, d.z - o.z) <= H.shakeAt + EPS) cue(o, 'yuck');
    return;
  }
  G.shake = { phase: 'circle', t: 0, age: 0 };
  cue(d, 'circle', H.circleFor);
}

function shake(game, G, dt) {
  const S = G.shake;
  if (!S) return;
  const H = TUNE.hands.hose, d = game.dog, o = game.owner;
  if ((S.age = (S.age || 0) + dt) > H.shakeFor + EPS) { G.shake = null; return; }
  if (S.phase === 'circle') {
    if ((S.t += dt) >= H.circleFor - EPS) S.phase = 'go';
    return;
  }
  const up = !d.want && !d.holds && !d.frenzy && (UP.has(d.state) || onErrand(d, 'shake'));
  if (up && Math.hypot(d.x - o.x, d.z - o.z) <= H.shakeAt + EPS) {
    cue(d, 'shake');
    cue(o, 'yuck');
    game.events.push('grubby:shake');
    G.shake = null;
    return;
  }
  if (wait(S, dt) || onErrand(d, 'shake') || !(sendable(game) || d.state === 'snap')) return;
  if (!errand(game, 'wanderIn', toward(game, H.shakeAt / 2), [o.x, o.z], TUNE.react.cues.shake, 'shake')) WAIT.set(S, TUNE.hands.retry);
}

function rub(game, G, dt) {
  if (!G.on || G.couch) return;
  const d = game.dog, o = game.owner, H = TUNE.hands.hose;
  if (atErrand(d, 'rub')) {
    cue(d, 'roll');
    G.couch = true;
    game.events.push('grubby:couch');
    return;
  }
  const free = sendable(game);
  if (free && indoorsAt(game, d.x, d.z) && G.rubT < H.rubAfter) G.rubT = Math.min(H.rubAfter, G.rubT + dt);
  if (wait(G, dt) || G.rubT < H.rubAfter - EPS || !free || onErrand(d, 'rub') || !o.seat) return;
  const s = o.seat;
  if (!errand(game, 'wanderIn', couchFront(s), [s.x, s.z], TUNE.react.cues.roll, 'rub')) WAIT.set(G, TUNE.hands.retry);
}

const _to = [0, 0];
function toward(game, m) {
  const o = game.owner, d = game.dog, g = Math.hypot(d.x - o.x, d.z - o.z);
  if (g <= m) { _to[0] = d.x; _to[1] = d.z; return _to; }
  const a0 = Math.atan2(d.x - o.x, d.z - o.z);
  for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6, x = o.x + Math.sin(a) * m, z = o.z + Math.cos(a) * m;
    if (!game.grid || openCell(game.grid, x, z)) { _to[0] = x; _to[1] = z; return _to; }
  }
  _to[0] = d.x; _to[1] = d.z;
  return _to;
}

export function handsCard(game) {
  const G = game.grubby, did = [], notices = [];
  if (!G || game.asPeanut) return { did, notices };
  if (G.did && DID.hosed != null) did.push(DID.hosed);
  return { did, notices };
}

const SHOT = { ahead: 1.1, side: 0.75, back: 1.3 };
export function grubbyHook(game, spec) {
  const G = game.grubby;
  if (!G || !spec) return;
  if (spec !== 'on' && spec !== 'couch') return;
  G.on = true; G.washT = 0; G.shake = null;
  const d = game.dog, o = game.owner, h = o.heading || 0;
  Object.assign(d, { onLead: false, loose: false, frenzy: false, want: null, zoom: 0, vx: 0, vz: 0, path: null, target: null });
  if (game.leadAt === 'dog') game.leadAt = 'hook';
  go(d, 'roam', game);
  d.stateT = 0;
  if (spec === 'on') {
    const x = o.x + Math.sin(h) * SHOT.ahead + Math.cos(h) * SHOT.side, z = o.z + Math.cos(h) * SHOT.ahead - Math.sin(h) * SHOT.side;
    Object.assign(d, { x, z, heading: h + Math.PI / 2 });
    return;
  }
  G.couch = true;
  const s = o.seat, [fx, fz] = couchFront(s);
  Object.assign(d, { x: fx + SHOT.side, z: fz, heading: -Math.PI / 2 });
  Object.assign(o, { x: fx, z: fz - SHOT.back, vx: 0, vz: 0, inBed: false, couch: false, heading: 0 });
}
