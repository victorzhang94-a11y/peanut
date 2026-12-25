import { note } from './ownerday.js?v=49f6089';
import { HITS } from './ownerwords.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const EPS = 1e-6;

export function createHits(game) {
  game.hit = null;
  return { last: {} };
}

export function hit(game, key, x, z) {
  const word = HITS[key];
  return !!word && showHit(game, word, x, z, key === 'blocked');
}

export function showHit(game, word, x, z, gapFree = false) {
  const OD = game.ownerDay;
  if (!OD || !OD.hits || game.asPeanut || !word) return false;
  const H = TUNE.ownerDay.hits, last = OD.hits.last[word];
  if (!gapFree && last !== undefined && game.time - last < H.gap - EPS) return false;
  OD.hits.last[word] = game.time;
  const h = game.hit || (game.hit = { word: '', x: 0, z: 0, t: 0, k: 0 });
  h.word = word; h.x = x; h.z = z; h.t = H.for; h.k = 0;
  game.events.push('nailed');
  note(game, 'hit', { word });
  return true;
}

export function stepHits(game, dt, from) {
  const OD = game.ownerDay;
  if (!OD || !OD.hits) return;
  const h = game.hit, H = TUNE.ownerDay.hits;
  if (h) {
    h.t -= dt;
    h.k = Math.min(1, Math.max(0, 1 - h.t / H.for));
    if (h.t <= EPS) game.hit = null;
  }
  if (game.day && game.day.ended) { game.hit = null; return; }
  earn(game, from);
}

export function lateHits(game, from) {
  const OD = game.ownerDay;
  if (!OD || !OD.hits || (game.day && game.day.ended)) return;
  earn(game, from);
}

function earn(game, from) {
  const ev = game.events, n = ev.length, d = game.dog, o = game.owner, H = TUNE.ownerDay.hits;
  for (let i = from; i < n; i++) {
    const e = ev[i];
    switch (e) {
      case 'blocked': hit(game, 'blocked', d.x, d.z); break;
      case 'surge:caught': if (d.surgeAge <= H.heldWithin + EPS) hit(game, 'held', d.x, d.z); break;
      case 'bike:held': case 'caught:pull': hit(game, 'held', d.x, d.z); break;
      case 'caught:away': hit(game, 'turned', d.x, d.z); break;
      case 'caught:lure': hit(game, 'lured', d.x, d.z); break;
      case 'caught:sit': hit(game, 'sat', d.x, d.z); break;
      case 'thrown': { const b = thrown(game); if (b && b.k >= H.longK - EPS) hit(game, 'long', b.ax, b.az); break; }
      case 'ball:back': if (game.ownerDay.fetch && game.ownerDay.fetch.last >= H.goodFetch) hit(game, 'fetch', d.x, d.z); break;
      case 'tug:won:toy': case 'tug:won:stick': case 'tug:won:lead': hit(game, 'yours', o.x, o.z); break;
      case 'trick:click': hit(game, 'gotIt', d.x, d.z); break;
      case 'okay': if (game.feed && game.feed.sat >= H.goodWait - EPS) hit(game, 'goodWait', d.x, d.z); break;
    }
  }
}
function thrown(game) {
  const a = game.ball, b = game.parkBall, fa = !!a && a.state === 'flying', fb = !!b && b.state === 'flying';
  return fa && fb ? (b.t < a.t ? b : a) : fa ? a : fb ? b : null;
}

export function leaveHits(game) {
  game.hit = null;
}

export function hitHook(game, key) {
  if (!HITS[key]) return;
  hit(game, key, game.dog.x, game.dog.z);
}
