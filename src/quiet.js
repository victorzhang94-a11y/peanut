import { acting } from './doing.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { textLine } from './texts.js?v=dc17f8a';
import { herWords } from './peanutvoice.js?v=dc17f8a';
import { KINDS_MINE } from './ownervoice.js?v=dc17f8a';
import { QUIET as MINE, QUIET_ALONE } from './ownerwords.js?v=dc17f8a';
import { QUIET as HERS } from './peanutwords.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';
import { alone, sayable, fresh, once } from './withher.js?v=dc17f8a';

const EPS = 1e-6;

export const NOISY = {
  exact: new Set(['frenzy', 'bite', 'bolted', 'escaped', 'accident', 'chase', 'caught:big', 'visitor:came', 'text:in', 'nailed', 'horn', 'closeCall',
    'nearMiss', 'retry', 'skip', 'lieDown', 'gotUp', 'hi', 'my:twist', 'my:thought', 'my:need', 'thought', 'quiet:thought',
    'calls:post', 'calls:ring', 'calls:signed', 'calls:wave', 'calls:yelp', 'calls:hiss', 'calls:bark',
    'wrecked', 'took', 'grabbed', 'stole', 'stash', 'ripped', 'getaway', 'bigBark']),
  prefix: ['work:', 'foiled:', 'moment:', 'big:', 'crash:', 'jumped:', 'lunged:', 'mood:', 'partner:', 'ask:', 'pen:', 'accident:', 'wreck:'],
};
export const DESK = 'work:act:';
const DOZY = ['asleep', 'grass'];
let mine = null;
export const mineNoisy = () => mine || (mine = new Set(Object.keys(KINDS_MINE).filter(k => !DOZY.includes(k)).map(k => KINDS_MINE[k])));

export function noisy(events, her = false) {
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (her && e.startsWith(DESK)) continue;
    if (NOISY.exact.has(e) || mineNoisy().has(e)) return true;
    for (let j = 0; j < NOISY.prefix.length; j++) if (e.startsWith(NOISY.prefix[j])) return true;
  }
  return false;
}

export const createQuiet = game => (game.quietOn && game.daily ? { since: 0, wait: 0, n: 0, last: -1, covered: false } : null);

export function quietIndex(date, n, len, last) {
  const i = Math.min(len - 1, Math.floor(dateRand(date, 'quiet:' + n)() * len));
  return i === last && len > 1 ? (i + 1) % len : i;
}

function talking(t) {
  if (!t) return false;
  if (Array.isArray(t)) return t.length > 0;
  return t.text !== '';
}

export const said = game => !!game.thought || textLine(game) !== '' || talking(game.talk) || !!game.hit || game.msg.left > 0 ||
  (!!game.work && game.work.lineT > 0) || acting(game);

function away(game, Q) {
  const o = game.owner;
  return Q.covered || !!game.fading || !!game.match || (!game.asPeanut && (o.inBed || o.couch === 'lie'));
}

export function stepQuiet(game, dt) {
  const Q = game.lull;
  if (!Q || !game.day || game.day.ended || (game.asPeanut && game.asPeanut.ended)) return;
  const s = Math.min(Math.max(dt, 0), TUNE.game.maxFrame), T = TUNE.quiet;
  if (Q.wait > 0) Q.wait = Math.max(0, Q.wait - s);
  const her = !!game.asPeanut;
  if (away(game, Q) || said(game) || game.asking || noisy(game.events, her)) { Q.since = 0; return; }
  Q.since += s;
  if (Q.since < (her ? T.herAfter : T.after) - EPS || Q.wait > EPS) return;
  const lines = her ? HERS : alone(game) ? QUIET_ALONE : MINE;
  if (!her && !lines.some(l => sayable(game, l))) return;
  let i = quietIndex(game.date, Q.n, lines.length, Q.last);
  if (!fresh(game, lines[i])) i = lines.findIndex(l => fresh(game, l));
  if (i < 0) return;
  once(game, lines[i]);
  game.thought = her ? { text: herWords(lines[i], game.who), t: TUNE.asPeanut.thoughts.for, pop: true, quiet: true }
    : { text: lines[i], t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you', quiet: true };
  game.events.push('quiet:thought');
  Q.n++; Q.last = i; Q.since = 0; Q.wait = T.gap;
}
