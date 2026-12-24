import { TUNE } from './tune.js?v=e8f617c';
import { DODGY } from './dodgywords.js?v=e8f617c';
import { PLACES, inYard, inLane, laneBound, who, say, put, out, dazed } from './dodgyhouse.js?v=e8f617c';
import { cue } from './react.js?v=e8f617c';
import { findPath } from './nav.js?v=e8f617c';
import { startBoss, yardClosed, yardFree } from './boss.js?v=e8f617c';
import { laneHolds } from './dodgylane.js?v=e8f617c';

const PASS = () => true, OUT = [PLACES.gate[0], PLACES.yard[3] + 0.6];
export const createYard = () => ({ n: 0, t: 0, outT: 0, gapT: 0, gateT: 0, waitT: 0, curtainT: 0, shooT: 0, peaceT: 0, doorT: 0, over: false, path: null, owe: null });
export function calm(Y) { Object.assign(Y, { n: 0, t: 0, outT: 0, gapT: 0, gateT: 0, waitT: 0, shooT: 0, over: false, path: null, owe: null }); }
export const atGate = b => !inYard(b) && Math.hypot(b.x - PLACES.gate[0], b.z - PLACES.yard[3]) < TUNE.dodgy.yard.gate[0];

function warn(game, D, Y) {
  const T = TUNE.dodgy.yard, P = game.asPeanut, lead = !!P && game.dog.onLead;
  if (Y.n >= 3 || (P && Y.n === 2 && !lead)) {
    if (!lead) tooFar(game, D);
    return;
  }
  Y.n++; Y.gapT = T.gap;
  game.events.push('dodgy:warn');
  if (Y.n === 1) { Y.curtainT = T.curtain; return; }
  Y.owe = P && !lead ? DODGY.oi : DODGY.warn[Y.n - 2];
}

function tooFar(game, D) {
  if (!game.bossOff) return startBoss(game, D);
  shooOff(game, D);
  return true;
}
function shooOff(game, D) {
  const Y = D.yard;
  Y.over = true; Y.shooT = TUNE.dodgy.yard.shoo; Y.path = null;
  Y.owe = DODGY.warn[2];
  game.events.push('dodgy:shoo');
}

export function stepYard(game, D, dt) {
  const Y = D.yard, T = TUNE.dodgy.yard, b = who(game), p = D.bloke, here = inYard(b);
  if (Y.curtainT > 0) Y.curtainT -= dt;
  if (Y.gapT > 0) Y.gapT -= dt;
  if (Y.peaceT > 0) { Y.peaceT -= dt; return; }
  if (yardClosed(game) || yardFree(game)) { if (Y.n || Y.t) calm(Y); return; }
  if (Y.owe) {
    if (!p.out) out(game, D, p);
    if (say(game, D, p, Y.owe, { from: 40, over: true })) { cue(p, Y.n >= 3 ? 'point' : 'hips', 2); if (Y.n >= 3) Object.assign(p.cue, { how: 'at', lx: b.x, lz: b.z }); Y.owe = null; }
  }
  if (Y.doorT > 0) { if ((Y.doorT -= dt) <= 0) { Y.doorT = 0; if (!tooFar(game, D)) Y.doorT = 0.1; } return; }
  if (Y.shooT > 0) {
    Y.shooT -= dt;
    if (!here || Y.shooT <= 0) { calm(Y); Y.peaceT = T.peace; }
    return;
  }
  if (!here) {
    if (atGate(b)) {
      Y.gateT += dt;
      if (!Y.n && Y.gateT >= T.gate[1]) warn(game, D, Y);
      if (Y.n === 1) { Y.outT = 0; return; }
    } else Y.gateT = 0;
    if ((Y.n || Y.t) && (Y.outT += dt) >= T.settle[game.asPeanut && Y.n > 1 ? 1 : 0]) calm(Y);
    return;
  }
  Y.outT = 0;
  if (game.asPeanut) return;
  if (Y.owe && dazed(p) && Y.waitT < T.breath) { Y.waitT += dt; return; }
  if (Y.n < 2 || !(laneBound(b, PLACES.lane) || laneBound(b, OUT))) Y.t += dt;
  if (Y.t >= T.at[Y.n]) warn(game, D, Y);
}

export function crossed(game, D, why) {
  const Y = D.yard;
  if (!game.asPeanut || yardClosed(game) || yardFree(game) || Y.doorT > 0 || Y.shooT > 0 || Y.peaceT > 0 || Y.gapT > 0) return;
  Y.outT = 0;
  game.events.push('dodgy:' + why);
  if (!Y.n) warn(game, D, Y);
  warn(game, D, Y);
}

export function yardHas(game, D) {
  const Y = D.yard, p = D.bloke, b = who(game), S = PLACES.step, G = D.guard, T = TUNE.dodgy.yard;
  if (Y.n < 2 && !(Y.doorT > 0) && !(Y.shooT > 0)) return false;
  G.face[0] = b.x; G.face[1] = b.z;
  if (Y.shooT > 0) {
    if (!p.out) out(game, D, p);
    const k = Math.hypot(b.x - p.x, b.z - p.z) || 1, near = k <= 1.5;
    G.x = near ? p.x : b.x + (p.x - b.x) / k * 1.3; G.z = near ? p.z : b.z + (p.z - b.z) / k * 1.3; G.speed = TUNE.dodgy.walk * 1.5; put(p, G);
  } else if (Y.doorT > 0 || (Y.n >= 3 && !game.asPeanut)) { if (!Y.owe) { D.inside.speed = Y.doorT > 0 ? T.run : T.stomp; put(p, D.inside); } }
  else { if (!p.out) out(game, D, p); G.x = S.x; G.z = S.z; G.speed = T.stomp; put(p, G); }
  return true;
}

const WAY = [0, 0];
export function shooed(game) {
  const D = game.dodgy, Y = D && D.yard;
  if (Y && laneHolds(game)) return laneHolds(game);
  if (!Y || !(Y.shooT > 0)) return null;
  const b = who(game), to = [PLACES.gate[0], PLACES.gate[1] + 0.75];
  if (!Y.path) { const w = findPath(game.asPeanut ? game.grid : game.personGrid, [b.x, b.z], to, PASS); Y.path = w && w.length ? w.map(q => [q[0], q[1]]) : [to]; Y.leg = 0; }
  while (Y.leg < Y.path.length - 1 && Math.hypot(Y.path[Y.leg][0] - b.x, Y.path[Y.leg][1] - b.z) < 0.35) Y.leg++;
  const q = Y.path[Y.leg], k = Math.hypot(q[0] - b.x, q[1] - b.z) || 1, s = TUNE.dodgy.yard.pace;
  WAY[0] = (q[0] - b.x) / k * s; WAY[1] = (q[1] - b.z) / k * s;
  return WAY;
}
