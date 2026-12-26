import { TUNE } from './tune.js?v=dc17f8a';
import { react } from './peanut.js?v=dc17f8a';
import { YARD } from './jobs.js?v=dc17f8a';

const EPS = 1e-9;

function yardOf(game, x, z) {
  const P = game.places || [];
  for (let i = 0; i < P.length; i++) {
    const r = P[i][1];
    if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return YARD.has(P[i][0]) ? 'back' : P[i][0] === 'front_yard' ? 'front' : null;
  }
  return null;
}

export function stepHoseBite(game, dt) {
  const d = game.dog, on = game.on && game.on.hose;
  if (!game.parkChaosOn || game.asPeanut || !d || d.player) return;
  const B = game.hoseBite || (game.hoseBite = { t: 0, yipT: 0, turn: false, tugged: 0 }), H = TUNE.hoseBite, ev = game.events;
  if (on !== B.turn) { B.turn = on; B.tugged = 0; B.t = 0; }
  if (!on || !game.spray || !game.hoseThing) return;
  if (d.state === 'snap') {
    if (d.thing.at && !d.thing.strain && (B.yipT -= dt) <= EPS) { B.yipT = H.yipEvery; ev.push('hose:yip'); }
    return;
  }
  B.yipT = 0;
  if ((B.t -= dt) > EPS) return;
  B.t = H.every;
  const s = game.hoseThing.spots[on - 1], yard = s && yardOf(game, s.look[0], s.look[1]);
  if (!yard || yardOf(game, d.x, d.z) !== yard) return;
  const th = d.thing;
  th.id = 'hose'; th.wind = TUNE.things.hoseWind; th.lx = s.look[0]; th.lz = s.look[1]; th.ball = null;
  react(d, game, 'snap');
}

export function hoseLead(game) {
  const d = game.dog, B = game.hoseBite;
  if (!game.parkChaosOn || !B || !d.onLead || d.player || d.state !== 'snap' || !d.thing.strain) return null;
  if (!(d.thing.lungeT > 0) || B.tugged >= TUNE.hoseBite.lead.tugMax - EPS) return 'hold';
  return 'tug';
}

export function hoseTugged(game, m) {
  if (game.hoseBite) game.hoseBite.tugged += m;
}
