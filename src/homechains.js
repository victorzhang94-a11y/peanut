import { los } from './geom.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

export const KINDS = ['bin', 'window', 'tp', 'shoe'];
const PRIZE = { bin: ['bench:jump'], window: ['bench:jump', 'hop:couch', 'wreck:couch', 'called:desk'], tp: ['box:drag'], shoe: ['tub:raid'] };
const STEP = new Set(['parcel', 'box']);
const HIDDEN = new Set(['stashed', 'buried']);

export function createChains(game) {
  if (!game.parkChaosOn || !game.daily || !game.asPeanut) return null;
  return { job: null, used: {}, landed: {}, n: 0, endT: -Infinity, tubOpen: false, raided: false };
}

export const blind = game => {
  const C = game.asPeanut && game.asPeanut.chains, j = C && C.job;
  return !!j && (j.leg === 'go' || j.leg === 'busy');
};

const inSight = (game, x, z) => {
  const o = game.owner;
  return Math.hypot(x - o.x, z - o.z) <= TUNE.asPeanut.seeFar + 1e-9 && los(o.x, o.z, x, z, game.sightRects);
};

const WIN = new WeakMap();
function windowAt(game) {
  let s = WIN.get(game.world);
  if (!s) {
    const w = game.world, r = w.rooms.bed1, q = (w.windows || []).find(v => v.place === 'bed1' && v.side === 'front');
    s = { x0: r[0] + (q ? q.at : 0), x1: q ? r[0] + q.at + q.width : r[2], wall: r[1] };
    WIN.set(game.world, s);
  }
  return s;
}
const toWindow = (s, x, z) => Math.hypot(Math.max(s.x0 - x, 0, x - s.x1), z - s.wall);

const binOf = P => P.chaos.wrecks.find(q => q.id === 'bin');
function trailSeen(game, P) {
  const T = P.chaos.tp;
  if (!(T.n > 0) || !P.chaos.wrecks.some(w => w.what === 'tp' && w.done)) return false;
  const n = Math.min(T.n, T.pts.length);
  for (let i = 0; i < n; i++) { const q = T.pts[(T.n - 1 - i) % T.pts.length]; if (inSight(game, q.x, q.z)) return true; }
  return false;
}

export function lureOf(game, P, b, free = false) {
  const C = P.chains, K = TUNE.asPeanut.chains, d = game.dog;
  if (!C) return null;
  if (!C.used.bin) {
    const w = binOf(P), f = game.fx && game.fx.bin;
    if (w && w.done && f && f.t >= 0 && inSight(game, w.x, w.z)) return 'bin';
  }
  if (!C.used.window && P.ev.includes('bigBark')) {
    const s = windowAt(game);
    if (d.z > s.wall && toWindow(s, d.x, d.z) <= K.window.reach + 1e-9) return 'window';
  }
  if (!C.used.tp && trailSeen(game, P)) return 'tp';
  if (!C.used.shoe && free && P.chaos.items.some(q => q.what === 'shoe' && HIDDEN.has(q.state))) return 'shoe';
  return null;
}

export function spotOf(game, kind, b, out) {
  const K = TUNE.asPeanut.chains, P = game.asPeanut;
  if (kind === 'bin') {
    const w = binOf(P), f = game.fx.bin;
    out.at[0] = w.x; out.at[1] = w.rect[3] + K.bin.stand; out.face[0] = f.x; out.face[1] = f.z;
  } else if (kind === 'window') {
    const s = windowAt(game), at = K.window.at;
    out.at[0] = at[0]; out.at[1] = at[1]; out.face[0] = at[0]; out.face[1] = s.wall - 2;
  } else if (kind === 'shoe') {
    huntStop(game, 0, out.at); out.face[0] = out.at[0]; out.face[1] = out.at[1];
  } else if (kind === 'tp') {
    const T = P.chaos.tp, n = T.pts.length, a = T.pts[(T.n - 1) % n], c = T.n > 1 ? T.pts[(T.n - 2) % n] : a;
    out.at[0] = a.x; out.at[1] = a.z; out.face[0] = c.x; out.face[1] = c.z;
  }
  return out;
}

export function huntStop(game, i, out) {
  const S = TUNE.asPeanut.chains.shoe, tub = game.world.biscuitTub;
  if (i === 0 && tub) { out[0] = tub.stand[0]; out[1] = tub.stand[1]; return out; }
  const q = S.stops[tub ? i - 1 : i];
  if (!q) return null;
  out[0] = q[0]; out[1] = q[1]; return out;
}
export const huntStops = game => TUNE.asPeanut.chains.shoe.stops.length + (game.world.biscuitTub ? 1 : 0);

export function chainContext(game, P) {
  const C = P.chains, d = game.dog, tub = game.world.biscuitTub;
  if (!C || !C.tubOpen || C.raided || !tub || P.carry || d.onLead) return null;
  return Math.hypot(d.x - tub.stand[0], d.z - tub.stand[1]) <= TUNE.asPeanut.chains.shoe.raidReach + 1e-9 ? 'pRaid' : null;
}
export function chainAct(game, P, key, go) {
  if (key !== 'pRaid' || !P.chains) return false;
  P.chains.raided = true;
  go(game.dog, 'munch', game);
  P.ev.push('tub:raid');
  return true;
}

export function stepChains(game, P) {
  const C = P.chains;
  if (!C) return;
  const j = C.job;
  if (j && j.leg === 'done') { C.endT = game.time; C.last = j.kind; C.job = null; }
  const kind = C.job ? C.job.kind : game.time - C.endT <= TUNE.asPeanut.chains.grace + 1e-9 ? C.last : null;
  if (!kind || C.landed[kind]) return;
  const ev = P.ev, want = PRIZE[kind];
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    const hit = want.includes(e) || (kind === 'tp' && e === 'grabbed' && P.carry && STEP.has(P.carry.what));
    if (!hit) continue;
    C.landed[kind] = true; C.n++;
    ev.push('chain:' + kind);
    return;
  }
}
