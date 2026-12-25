import { TUNE } from './tune.js?v=49f6089';
import { bitten } from './owner.js?v=49f6089';
import { hit } from './peanut/frenzy.js?v=49f6089';
import { go } from './peanut/core.js?v=49f6089';
import { los } from './geom.js?v=49f6089';
import { SAY } from './peanutwords.js?v=49f6089';

const RING = { r: 0, green: false };

export const createGuard = () => ({ t: 0, on: false, blocks: 0, nips: 0 });

export function leaveGuard(game, P) {
  const G = P.guard;
  G.t = 0; G.on = false; G.blocks = 0; G.nips = 0;
  game.dog.nip = false;
}

export function stepGuard(game, P, dt) {
  const G = P.guard, d = game.dog, o = game.owner, A = TUNE.asPeanut.guard;
  if (!game.daily || !d.frenzy) { leaveGuard(game, P); return; }
  const on = d.state !== 'growl' && !o.inBed && !o.couch && Math.hypot(d.x - o.x, d.z - o.z) <= A.near;
  if (!on) { G.on = false; G.t = 0; return; }
  G.on = true;
  G.t += dt;
  const round = A.close + A.rest;
  if (G.t >= round) G.t -= round;
}

export function guardRing(game, out = RING) {
  const P = game.asPeanut, G = P && P.guard, A = TUNE.asPeanut.guard;
  if (!game.daily || !G || !G.on || G.t >= A.close) return null;
  out.r = A.ring + (A.ringTo - A.ring) * (G.t / A.close);
  out.green = G.t >= A.close - A.window - 1e-9;
  return out;
}

export function guardBite(game, P) {
  const d = game.dog, o = game.owner, G = P.guard, A = TUNE.asPeanut, F = TUNE.frenzy;
  if (!game.daily || !d.frenzy || !los(d.x, d.z, o.x, o.z, game.leadRects)) return null;
  const ring = guardRing(game);
  if (ring && ring.green) {
    hit(d, o, game, F, F.blockCalm);
    G.blocks++;
    G.t = A.guard.close;
    P.ev.push('frenzy:block');
    if (G.blocks >= A.guard.blocks) d.zoom = Math.min(d.zoom, F.out);
    return 'block';
  }
  if (d.biteT > 1e-9 || d.blockT > 0) return null;
  d.grabbing = d.onLead ? 'lead' : 'leg'; d.nip = d.onLead;
  go(d, 'grab', game);
  d.bites = (d.bites || 0) + 1;
  d.biteT = F.playerBiteEvery;
  o.hopT = A.hop;
  game.msg.text = SAY.ow; game.msg.left = 2.5;
  bitten(o);
  P.ev.push('frenzy:nip', 'bite:ow');
  G.nips++;
  if (G.nips <= A.guard.nipMax) P.chaos.nips++;
  return 'nip';
}
