import { TUNE } from './tune.js?v=49f6089';
import { lang, overlay } from './lang.js?v=49f6089';
import * as G from './zh/grammar.js?v=49f6089';
import { TWISTS } from './ownerwords.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { inRect } from './geom.js?v=49f6089';
import { go, next } from './peanut/core.js?v=49f6089';
import { CUES } from './peanut/tricks.js?v=49f6089';
import { bagsHeld } from './poo.js?v=49f6089';
import { ownerOn, ownerPicks, note, youFree } from './ownerday.js?v=49f6089';

export { CUES };
export const TRICKS_EN = { shake: 'shake', spin: 'spin', dead: 'play dead', five: 'high five' };
export const TRICKS = overlay(TRICKS_EN, G.TRICKS);

const UP = new Set(['roam', 'follow', 'sit']);
const EPS = 1e-9, her = [0, 0];

export function createTrick(game) {
  const T = TUNE.ownerDay.trick, atHer = g => { her[0] = g.dog.x; her[1] = g.dog.z; return her; };
  if (game.offers) game.offers.push(
    { key: 'practise', ownerDay: true, at: atHer, reach: T.near, sight: true, rank: T.rank, beside: true, when: g => canWork(g) && mode(g) === 'practise' },
    { key: 'showMe', ownerDay: true, at: atHer, reach: T.near, sight: true, rank: T.rank, beside: true, when: g => canWork(g) && mode(g) === 'show' });
  return { kind: ownerPicks(game.date).trick, tries: 0, clicked: false, shown: 0, fullT: 0 };
}

function inPark(game) {
  const park = game.street && game.street.park, o = game.owner, d = game.dog;
  return !!park && inRect(o.x, o.z, park) && inRect(d.x, d.z, park);
}

function canWork(game) {
  const OD = game.ownerDay, d = game.dog, o = game.owner;
  return ownerOn(game) && !!OD.trick && !!game.day && !game.day.ended && youFree(game) && bagsHeld(game) === 0 &&
    !d.player && !d.frenzy && !d.loose && !d.want && !d.holds && !(d.grumpyT > 0) && UP.has(d.state) && d.zoom < TUNE.ownerDay.trick.calm &&
    Math.hypot(d.x - o.x, d.z - o.z) <= TUNE.ownerDay.trick.near;
}

function mode(game) {
  const T = game.ownerDay.trick, K = TUNE.ownerDay.trick;
  if (T.clicked) return 'show';
  if (!(game.pouch > 0) || T.fullT > EPS) return null;
  return T.tries < K.home || inPark(game) ? 'practise' : null;
}

function start(game, kind, how, treat, click) {
  const d = game.dog;
  if (d.state === 'trick') go(d, next(d), game);
  d.trickDo = { kind, how, treat, click };
  go(d, 'trick', game);
  cue(game.owner, 'holdup', TUNE.ownerDay.trick.doFor);
}

export function practise(game) {
  if (!canWork(game) || mode(game) !== 'practise') return false;
  const OD = game.ownerDay, T = OD.trick, click = T.tries >= TUNE.ownerDay.trick.home;
  game.pouch -= 1;
  if (click) { T.clicked = true; note(game, 'trickClick', { trick: T.kind }); } else { T.tries++; note(game, 'trickTry', { trick: T.kind }); }
  game.events.push(click ? 'trick:click' : 'trick:try');
  start(game, T.kind, click ? 'clean' : T.tries > 1 ? 'closer' : 'try', true, click);
  return true;
}

export function showMe(game) {
  if (!canWork(game) || mode(game) !== 'show') return false;
  const T = game.ownerDay.trick;
  T.shown++;
  game.events.push('trick:show');
  start(game, T.kind, 'clean', false, false);
  return true;
}

export function showTo(game, x, z) {
  const OD = game.ownerDay, d = game.dog;
  if (!OD || !OD.trick || !d) return false;
  if (d.state === 'trick') go(d, next(d), game);
  d.trickDo = { kind: OD.trick.kind, how: 'clean', treat: false, click: false, face: { x, z } };
  go(d, 'trick', game);
  d.heading = Math.atan2(x - d.x, z - d.z);
  return true;
}

export function stepTrick(game, dt, from) {
  const OD = game.ownerDay, T = OD && OD.trick;
  if (!T) return;
  if (T.fullT > 0) T.fullT = Math.max(0, T.fullT - dt);
  for (let i = from; i < game.events.length; i++) if (game.events[i] === 'fed') T.fullT = TUNE.ownerDay.trick.fullFor;
  if (game.dog.state === 'trick' && (!game.day || game.day.ended)) leaveTrick(game);
}

export function leaveTrick(game) {
  const d = game.dog;
  if (d.state === 'trick') go(d, next(d), game);
  d.trickDo = null;
}

const zh = () => lang() === 'zh';
export const practiseLabel = game => game.ownerDay && game.ownerDay.trick ? (zh() ? G.practise(TRICKS[game.ownerDay.trick.kind]) : 'Practise: ' + TRICKS[game.ownerDay.trick.kind]) : null;
export function dayLine(game) {
  if (!game.daily) return null;
  return TWISTS[game.daily.twist];
}
export const showMeLabel = game => game.ownerDay && game.ownerDay.trick ? (zh() ? G.showMe(TRICKS[game.ownerDay.trick.kind]) : 'Show me: ' + TRICKS[game.ownerDay.trick.kind]) : null;

export function trickCard(game) {
  const T = game.ownerDay && game.ownerDay.trick;
  if (!T) return '';
  return !T.clicked ? '' : zh() ? G.learned(TRICKS[T.kind]) : 'Learned: ' + TRICKS[T.kind];
}

export function trickHook(game, how, kind) {
  if (!TRICKS[kind] || !game.dog || !game.owner) return;
  const d = game.dog, o = game.owner;
  Object.assign(d, { x: o.x + Math.sin(o.heading), z: o.z + Math.cos(o.heading), vx: 0, vz: 0, path: null, target: null, onLead: false, loose: false, frenzy: false, want: null, holds: null });
  start(game, kind, how, false, false);
  d.heading = o.heading + Math.PI;
}
