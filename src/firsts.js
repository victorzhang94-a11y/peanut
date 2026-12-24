import { note } from './ownerday.js?v=e8f617c';
import { showHit } from './payoffs.js?v=e8f617c';
import { DEFS } from './thingwords.js?v=e8f617c';
import { FIRSTS } from './rewardwords.js?v=e8f617c';
import { cue } from './react.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

export const EXTRAS = ['find', 'friends', 'lazy', 'longWay', 'bench'];
const OWN_WORD = new Set(['find', 'friends']);

export function createFirsts() {
  return { seen: new Set(), triedN: 0 };
}

export function stepFirsts(game, F, from) {
  const tried = game.tried;
  if (tried && tried.size !== F.triedN) {
    if (tried.size > F.triedN) for (const id of tried) if (!F.seen.has(id)) firstGo(game, F, id);
    F.triedN = tried.size;
  }
  const ev = game.events;
  for (let i = from; i < ev.length; i++) {
    const e = ev[i];
    if (e === 'bench:sit') firstGo(game, F, game.bench && game.bench.lazy ? 'lazy' : 'bench');
    else if (e === 'friend:run') firstGo(game, F, 'longWay');
    else if (e === 'parkfind:found') firstGo(game, F, 'find');
    else if (e === 'friends') firstGo(game, F, 'friends');
  }
}

export function firstGo(game, F, key) {
  const name = DEFS[key] ? DEFS[key].name : FIRSTS.names[key];
  if (!name || F.seen.has(key)) return false;
  F.seen.add(key);
  note(game, 'first', { what: key });
  if (OWN_WORD.has(key)) return true;
  const o = game.owner, d = game.dog;
  if (!game.parkChaosOn) showHit(game, FIRSTS.go.replace('{name}', name), o.x, o.z);
  if (!d.player && !d.frenzy && d.state !== 'sleep' && Math.hypot(d.x - o.x, d.z - o.z) <= TUNE.rewardWorld.first.near) cue(d, 'wiggle');
  return true;
}
