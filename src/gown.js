import { TUNE } from './tune.js?v=e8f617c';
import { GOWN } from './gownwords.js?v=e8f617c';
import { los, inRect } from './geom.js?v=e8f617c';
import { clear, say } from './funny.js?v=e8f617c';
import { cue } from './react.js?v=e8f617c';
import { hears, sayable } from './withher.js?v=e8f617c';
import { atHome } from './peanut/player.js?v=e8f617c';
import { handsFull } from './feeding.js?v=e8f617c';

export const KEY = 'peanutsDay.gown';
const T = () => TUNE.gown;
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const near = (b, at, m) => Math.hypot(b.x - at[0], b.z - at[1]) <= m;

export function readGown(store) {
  try { const s = JSON.parse(store.getItem(KEY)); return { you: !!s && s.you === true, her: !!s && s.her === true }; } catch { return { you: false, her: false }; }
}
export function keepGown(store, game) {
  try { if (store && game.gown) store.setItem(KEY, JSON.stringify({ you: game.gown.you, her: game.gown.her })); } catch {  }
}

export function createGown(game) {
  if (!game.parkChaosOn) return (game.gown = null);
  const was = game.gown;
  game.gown = { you: !!was && was.you, her: !!was && was.her, told: new Set(), restT: 0, wornT: 0, won: false };
  settleGown(game);
  return game.gown;
}
export const gownWon = game => !!game.gown && !!game.beatenBoss;
export function settleGown(game) {
  const G = game.gown;
  if (!G) return;
  G.won = gownWon(game);
  game.owner.gown = G.won && G.you; game.dog.gown = G.won && G.her;
  game.gownOn = game.asPeanut ? game.dog.gown : game.owner.gown;
}
export function wearGown(game, { you = false, her = false } = {}) {
  if (!game.gown) return;
  game.gown.you = !!you; game.gown.her = !!her;
  settleGown(game);
}


const free = game => { const o = game.owner; return !o.inBed && !o.couch && !o.swimming && !o.carrying && !o.posed && !game.use && !game.match && !game.fading && !game.doing && !handsFull(game); };
const herFree = game => { const d = game.dog; return !d.frenzy && !d.collar && !d.carried && d.state !== 'sleep' && d.state !== 'snooze'; };
export function gownOffers(game) {
  if (!game.gown) return;
  const at = g => (gownWon(g) ? T().stand : null), e = { at, reach: T().reach, sight: true, rank: T().rank };
  const yours = on => g => gownWon(g) && !g.asPeanut && !g.dog.player && g.gown.you === on && free(g);
  const hers = on => g => gownWon(g) && !g.asPeanut && !g.dog.player && g.gown.her === on && free(g) && herFree(g) && near(g.dog, T().stand, T().herNear);
  game.offers.push({ ...e, key: 'gownOn', when: yours(false) }, { ...e, key: 'gownOff', when: yours(true) },
    { ...e, key: 'gownHers', beside: true, when: hers(false) }, { ...e, key: 'gownHersOff', beside: true, when: hers(true) });
}
export function gownKey(game) {
  const d = game.dog;
  if (!gownWon(game) || d.state !== 'steer' || !herFree(game) || !near(d, T().stand, T().herReach)) return null;
  return game.gown.her ? 'pGownOff' : 'pGown';
}
export function changeGown(game, whose) {
  if (!gownWon(game)) return;
  const G = game.gown, on = G[whose] = !G[whose];
  settleGown(game);
  if (game.asPeanut) { game.dog.gesture = null; cue(game.dog, 'wiggle', 1.2); } else { cue(game.owner, whose === 'her' ? 'reach' : 'hips'); if (whose === 'her') cue(game.dog, 'wiggle', 1.2); }
  G.restT = 0; G.wornT = 0;
  (game.asPeanut ? game.asPeanut.ev : game.events).push(on ? 'gown:on' : 'gown:off');
}


export function showing(game, b) {
  if (!b.gown || b.inBed || b.swimming) return false;
  const p = b.posed;
  return !(p && (p.act === 'shower' || p.act === 'dress'));
}
const up = p => !!p && !p.inBed && p.couch !== 'lie' && !p.swimming && !(p.downT > 0) && !p.sitDown;
const PARK = new Set(['walker', 'parent', 'retiree', 'passer', 'jogger', 'runner']);
const sees = (game, p, b, m) => up(p) && apart(p, b) <= m && los(p.x, p.z, b.x, b.z, game.sightRects || game.world.walls);
const busy = p => p.pause || p.robbed || p.uproar || (p.cue && p.cue.kind && p.cue.t < p.cue.dur);

function tell(game, key, p, text) {
  const G = game.gown;
  if (G.told.has(key) || !p || !sayable(game, text, p)) return false;
  G.told.add(key); say(game, p, text);
  return true;
}

export function stepGown(game, dt) {
  const G = game.gown;
  if (!G || !game.beatenBoss || !game.day || game.day.ended || !(dt > 0) || (game.asPeanut && game.asPeanut.ended)) return;
  if (!G.won) settleGown(game);
  const o = game.owner, d = game.dog, P = game.asPeanut;
  if (!o.gown && !d.gown) return;
  G.wornT += dt;
  G.restT = clear(game) ? G.restT + dt : 0;
  if (!game.chatter || G.restT < T().rest) return;
  const mine = P ? d : o, first = showing(game, mine) ? mine : showing(game, P ? o : d) ? (P ? o : d) : null;
  if (!first) return;
  const who = first === d ? 'her' : 'you', me = P ? d : o;
  if (P && d.gown && !G.told.has('thought') && G.wornT > T().think) {
    G.told.add('thought'); game.thought = { text: GOWN.thought, t: TUNE.asPeanut.thoughts.for, pop: true }; game.events.push('thought'); return;
  }
  const h = game.helper;
  if (h && h.p && h.phase === 'up' && !h.trip && !h.swim && atHome(game, first.x, first.z) && atHome(game, h.p.x, h.p.z) && sees(game, h.p, first, T().home) && tell(game, 'partner', h.p, GOWN.partner[who])) return;
  for (let i = 0; i < game.cast.length; i++) {
    const p = game.cast[i];
    if (h && p === h.p) continue;
    if (p.id === 'dodgy:bloke') { if (sees(game, p, first, T().bloke) && hears(game, p) && tell(game, 'bloke', p, GOWN.bloke)) { cue(p, 'point'); return; } continue; }
    if (p.kind === 'neighbour') { if (!p.id.startsWith('far:') && sees(game, p, first, T().street) && tell(game, 'neighbour', p, GOWN.neighbour)) return; continue; }
    if (PARK.has(p.kind) && !p.id.startsWith('dodgy') && inRect(me.x, me.z, game.street.park) && !busy(p) && apart(p, me) <= T().park && sees(game, p, first, T().park) && tell(game, 'park', p, GOWN.park[who])) return;
  }
}

export function gownHook(game, what) {
  if (!what || !game.gown) return;
  game.beatenBoss = true;
  wearGown(game, { you: what === '1' || what === 'you', her: what === '1' || what === 'her' });
}
