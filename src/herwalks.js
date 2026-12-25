import { TUNE } from './tune.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';

const EPS = 1e-6;
const visiting = game => { const v = game.visit; return !!v && v.phase !== 'away' && v.phase !== 'gone' && v.phase !== 'done'; };

export function walkOpen(game, b) {
  const P = game.asPeanut, day = game.day;
  if (!game.parkChaosOn || !P || !P.chaos || !P.chaos.lead || !b || b.phase !== 'home' || !day || day.ended) return false;
  return clockHours(day) < TUNE.asPeanut.bedtime - EPS && !day.moments.couch && !visiting(game);
}

export function walkAnswer(game, b) {
  if (!walkOpen(game, b)) return null;
  const H = TUNE.asPeanut.herWalks, h = clockHours(game.day);
  if ((b.herWalks || 0) >= H.most || h >= H.until - EPS) return 'enough';
  if (h - (Number.isFinite(b.backAt) ? b.backAt : -Infinity) < H.rest - EPS) return 'rest';
  return game.work && game.work.now ? 'after' : 'go';
}

export function leadShows(game) {
  const P = game.asPeanut, day = game.day;
  if (!game.parkChaosOn || !P || !P.brain || !day || !(day.walks > 0)) return true;
  return !(walkAnswer(game, P.brain) === 'enough' || clockHours(day) >= TUNE.asPeanut.herWalks.until - EPS);
}

export function hintDue(game, b) {
  const a = walkAnswer(game, b), h = game.day ? clockHours(game.day) : 0, H = TUNE.asPeanut.herWalks, W = game.asPeanut && game.asPeanut.wins;
  if (W && !(W.calm >= H.idle - EPS)) return false;
  return (a === 'go' || a === 'after') && H.hint.some(w => h >= w[0] - EPS && h < w[1]);
}
