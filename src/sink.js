import { TUNE } from './tune.js?v=49f6089';
import { stoveOut } from './stove.js?v=49f6089';

const K = () => TUNE.things.sink;
const EPS = 1e-9;
const JUMP = 1;

export function resetFlood(game) {
  const k = game.world && game.world.kitchenSink;
  if (!k) { game.flood = null; return; }
  const prints = [];
  for (let i = 0; i < K().prints; i++) prints.push({ on: false, x: 0, z: 0, a: 0, side: 1, t: 0 });
  const d = game.dog;
  game.flood = { on: false, onT: 0, r: 0, dryT: 0, x: k.flood[0], z: k.flood[1], over: false, wet: 0, inIt: false, gone: 0, side: 1,
    lx: d ? d.x : 0, lz: d ? d.z : 0, prints };
}

export function tapOn(game) {
  const F = game.flood;
  if (!F) return;
  F.on = true; F.onT = 0; F.over = false;
  game.events.push('sink:on');
}

export function tapOff(game) {
  const F = game.flood;
  if (!F || !F.on) return false;
  F.on = false; F.dryT = 0;
  game.events.push('sink:off');
  return true;
}

export function tapsOff(game) {
  tapOff(game);
  stoveOut(game);
}

export const inFlood = (F, x, z) => !!F && F.r > 0 && Math.hypot(x - F.x, (z - F.z) / K().squash) <= F.r + EPS;

export function clearFlood(game) {
  const F = game.flood;
  if (!F) return;
  F.r = 0; F.dryT = 0;
}

export function stepFlood(game, dt) {
  const F = game.flood, S = K();
  if (!F) return;
  if (F.on) {
    F.onT += dt;
    if (F.onT >= S.overflowAfter - EPS) {
      if (!F.over) { F.over = true; game.events.push('sink:overflow'); }
      F.r = Math.min(S.max, F.r + S.grow * dt);
    }
  } else if (F.r > 0 && !mopComing(game)) {
    F.dryT += dt;
    F.r = Math.max(0, F.r - S.max / S.dryFor * dt);
  }
  paws(game, F, S, dt);
}
const mopComing = game => { const J = game.jobs; return !!J && !!J.held && J.held === J.flood; };

function paws(game, F, S, dt) {
  for (const p of F.prints) if (p.on && (p.t += dt) >= S.printsFor - EPS) p.on = false;
  const d = game.dog;
  if (!d) return;
  const up = !!d.carried || !!d.perch;
  const dx = d.x - F.lx, dz = d.z - F.lz, moved = Math.hypot(dx, dz), inIt = !up && inFlood(F, d.x, d.z);
  F.lx = d.x; F.lz = d.z;
  if (inIt && !F.inIt) game.events.push('sink:splash');
  F.inIt = inIt;
  if (inIt) { F.wet = S.pawsFor; F.gone = 0; return; }
  if (F.wet <= 0) return;
  F.wet -= dt;
  if (up) { F.gone = 0; return; }
  if (moved > JUMP) { F.gone = 0; return; }
  if ((F.gone += moved) < S.printGap - EPS) return;
  F.gone = 0;
  const p = slot(F);
  Object.assign(p, { on: true, x: d.x, z: d.z, a: moved > EPS ? Math.atan2(dx, dz) : d.heading || 0, side: F.side, t: 0 });
  F.side = -F.side;
}
function slot(F) {
  let best = F.prints[0];
  for (const p of F.prints) { if (!p.on) return p; if (p.t > best.t) best = p; }
  return best;
}

export function sinkHook(game, arg) {
  const F = game.flood, S = K();
  if (!F) return;
  tapOn(game);
  if (arg !== 'flood' && arg !== 'prints') return;
  F.onT = S.overflowAfter; F.over = true; F.r = S.max;
  const d = game.dog, x = F.x + F.r * 0.6, z = F.z - 0.2;
  Object.assign(d, { x, z, vx: 0, vz: 0, path: null, target: null });
  F.lx = x; F.lz = z; F.inIt = true; F.wet = S.pawsFor;
  if (arg !== 'prints') return;
  const z2 = F.z - PRINTS_Z;
  d.x = F.lx = F.x - F.r * 0.5; d.z = F.lz = z2;
  for (let px = d.x; px >= F.x - F.r - PRINTS_OUT; px -= PRINTS_STEP) { d.x = px; paws(game, F, S, PRINTS_STEP / PRINTS_PACE); }
  d.heading = -Math.PI / 2;
}
const PRINTS_Z = 0.15, PRINTS_STEP = 0.05, PRINTS_PACE = 1, PRINTS_OUT = 2;
