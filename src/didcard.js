import { DEFS, IDS } from './thingwords.js?v=dc17f8a';
import { CARD, FIRSTS } from './rewardwords.js?v=dc17f8a';
import { EXTRAS } from './firsts.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const ORDER = ['earned', 'foiled', 'trick', 'friend', 'found', 'fed', 'hands', 'fetch', 'heel', 'moments'];
const NEVER = [...new Set(['find', 'friends', 'lazy', 'tug', 'hose', 'ball', 'pool', 'vacuum', 'longWay', 'bench', 'doorbell', 'shower', ...IDS])];

const list = v => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);

export function didCard(game, given = {}) {
  const W = game.ownerDay && game.ownerDay.world;
  if (!W || game.asPeanut) return null;
  const log = game.ownerDay.log, C = TUNE.rewardWorld.card, lines = [];
  const foiled = log.filter(l => l.kind === 'foiled').length, friend = log.find(l => l.kind === 'friend'), found = log.find(l => l.kind === 'found');
  const own = {
    foiled: foiled === 1 ? CARD.foiledOnce : foiled > 1 ? CARD.foiled.replace('{n}', foiled) : '',
    friend: friend ? CARD.friend : '',
    found: found ? CARD.found[found.what] || '' : '',
  };
  for (const key of ORDER) for (const text of list(own[key] !== undefined ? own[key] : given[key])) lines.push({ text, rank: C.rank[key] || 0, i: lines.length });
  lines.sort((a, b) => b.rank - a.rank || a.i - b.i);
  return { did: lines.slice(0, C.did).map(l => l.text), left: leftLine(game) };
}

export function leftLine(game) {
  const W = game.ownerDay && game.ownerDay.world;
  if (!W) return '';
  const seen = W.firsts.seen, extras = EXTRAS.filter(k => k !== 'find' || W.find), of = IDS.length + extras.length;
  const n = [...seen].filter(k => IDS.includes(k) || extras.includes(k)).length;
  const never = NEVER.filter(k => (IDS.includes(k) || extras.includes(k)) && !seen.has(k)).slice(0, TUNE.rewardWorld.card.never)
    .map(k => (k === 'friends' ? CARD.friendHow : CARD.the.replace('{name}', DEFS[k] ? DEFS[k].name : FIRSTS.names[k])));
  const tried = n > 0 ? CARD.left.replace('{n}', n).replace('{of}', of) : '';
  const still = never.length ? CARD.never.replace('{list}', never.join(CARD.comma)) : '';
  return tried && still ? tried + CARD.dot + still : tried || still;
}
