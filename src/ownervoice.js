import { dateRand } from './parkwalk.js?v=dc17f8a';
import { MINE, TWIST_THOUGHT } from './ownerwords.js?v=dc17f8a';
import { textLine } from './texts.js?v=dc17f8a';
import { said } from './quiet.js?v=dc17f8a';
import { HER } from './hermoments.js?v=dc17f8a';
import { surgedAt } from './bikesurge.js?v=dc17f8a';
import { NAMES } from './helper.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';
import { sayable } from './withher.js?v=dc17f8a';

const HERS = HER.owner;
const DAY = {
  wee: HERS.wee, poo: HERS.poo, grass: HERS.graze, roll: HERS.roll, dogFriend: 'greet', cat: 'street:cat', kid: 'ask:kid', passer: 'bike:bell',
  visitor: 'visitor:came', pool: 'splash:helper', couch: 'moment:couchCurl', power: 'power:off', parcel: HERS.parcelGo, asleep: HERS.nap,
  sulk: 'agenda:sulk', dizzy: HERS.dizzy,
};
export const KINDS_MINE = {
  shoeCall: 'stash:get', binTipped: 'bins:tipped', sock: 'sock:grab', potDug: 'pot:dug', sausages: 'fridge:sausages',
  lunchStole: 'cook:stole', vacuum: 'vac:stuck', yard: 'yard:in', trickClick: 'trick:click', nudge: 'game:nudge', ...DAY,
};
const KIND_OF = Object.fromEntries(Object.entries(KINDS_MINE).map(([k, e]) => [e, k]));

export const createMyVoice = game => (game.ownerDayOn && game.daily ? { spent: new Set(), n: 0 } : null);

export function myThoughtDue(date, kind) {
  const T = TUNE.ownerDay.thoughts, p = Object.hasOwn(T.kinds, kind) ? T.kinds[kind] : T.odds;
  return dateRand(date, 'myThought:' + kind)() < p;
}

export const overYou = game => !!game.thought && game.thought.who === 'you';

function kindOf(game, e) {
  const k = KIND_OF[e] || null;
  if (!k) return null;
  if (Object.hasOwn(DAY, k) && !game.herMomentsOn) return null;
  if (k === 'shoeCall') return game.dog.holds === 'shoe' && game.work && (game.work.now === 'meeting' || game.work.now === 'call') ? k : null;
  if (k === 'pool') return game.dog.state === 'hide' && game.dog.hidden ? k : null;
  if (k === 'passer') return surgedAt(game) ? k : null;
  if (k === 'lunchStole') return game.ownerDay && game.ownerDay.cook && game.ownerDay.cook.taken ? null : k;
  return k;
}

const QUEUED = new Set(['power']);
const queue = (game, kind) => game.ownerDay.thinks.push({ text: mineLine(game.date, kind, game.who), at: game.day ? clockHours(game.day) : 0 });

export function mineLine(date, kind, who = 'victor') {
  const l = MINE[kind];
  const line = Array.isArray(l) ? l[Math.min(l.length - 1, Math.floor(dateRand(date, 'myLine:' + kind)() * l.length))] : l;
  return line.replace('{Name}', NAMES[who === 'emily' ? 'victor' : 'emily']);
}

const show = (game, kind) => { game.thought = { text: mineLine(game.date, kind, game.who), t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you' }; game.events.push('my:thought'); };

function sayTwist(game, V) {
  const line = game.daily && TWIST_THOUGHT[game.daily.twist];
  const turn = !!game.parkChaosOn;
  if (turn && game.thought && game.thought.twist && (said(Object.create(game, { thought: { value: null } })) || game.asking)) game.thought = null;
  if (!line || game.owner.inBed || V.spent.has('twist')) return;
  if (turn) {
    if (V.upAt == null) V.upAt = game.time;
    if (game.time - V.upAt > TUNE.ownerDay.thoughts.twistLate + 1e-9) { V.spent.add('twist'); return; }
    if (said(game) || game.asking) return;
  } else if (game.thought || textLine(game)) return;
  V.spent.add('twist');
  game.thought = { text: line, t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you' };
  if (turn) { game.thought.quiet = true; game.thought.twist = true; }
  game.events.push('my:twist');
}

export function stepMyVoice(game, from) {
  const V = game.ownerDay && game.ownerDay.voice;
  if (!V || game.asPeanut) return;
  sayTwist(game, V);
  const T = TUNE.ownerDay.thoughts, n = game.events.length;
  for (let i = from; i < n; i++) {
    const kind = kindOf(game, game.events[i]);
    if (!kind || V.spent.has(kind) || !sayable(game, mineLine(game.date, kind, game.who))) continue;
    V.spent.add(kind);
    if (V.n >= T.max || !myThoughtDue(game.date, kind)) continue;
    if (QUEUED.has(kind)) { queue(game, kind); V.n++; continue; }
    if ((game.thought && !game.thought.quiet) || textLine(game)) continue;
    show(game, kind);
    V.n++;
  }
}

export function leaveMyVoice(game) {
  if (overYou(game)) game.thought = null;
}

export function voiceHook(game, kind) {
  if (Object.hasOwn(MINE, kind)) show(game, kind);
}
