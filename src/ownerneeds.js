import { dateRand } from './parkwalk.js?v=49f6089';
import { NEEDS, NEEDS_EN, CHEW } from './ownerwords.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { textLine } from './texts.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { deskFor, startOf } from './work.js?v=49f6089';
import { lunchAt } from './cook.js?v=49f6089';
import { placeOf } from './daily.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';
import { sayable } from './withher.js?v=49f6089';

export const MOMENTS = ['coffee', 'walk', 'meeting', 'lunch', 'call', 'play', 'dinner'];
const EPS = 1e-6;

export const createNeeds = game => (game.ownerDayOn && game.daily ? { spent: new Set() } : null);

const OVEN = NEEDS_EN.dinner.findIndex(x => x.includes('by the oven'));

export const outWithHer = game => !!game.owner && Number.isFinite(game.fence) && game.owner.z < game.fence;

export function needLine(date, kind, game = null) {
  if (kind === 'meeting' && game && game.work && game.work.moved) return NEEDS.meetingPushed[0];
  if (kind === 'meeting' && game && outWithHer(game)) return NEEDS.meetingOut[0];
  const l = NEEDS[kind], i = Math.min(l.length - 1, Math.floor(dateRand(date, 'need:' + kind)() * l.length)), line = game && !sayable(game, l[i]) ? l.find(x => sayable(game, x)) || l[i] : l[i];
  if (kind !== 'dinner' || !game || !game.feed || i !== OVEN) return line;
  const c = TUNE.ownerDay.cook.at, d = game.dog;
  return Math.hypot(d.x - c[0], d.z - c[1]) <= TUNE.feed.ovenNear + EPS ? line : l.find((x, j) => j !== OVEN);
}

const thingAt = (game, id) => { const t = game.world.things.find(x => x.id === id); return t ? [t.x, t.z] : [game.owner.x, game.owner.z]; };

export function needPlace(game, kind) {
  switch (kind) {
    case 'coffee': return thingAt(game, 'coffee_machine');
    case 'walk': return [...game.world.leadHook];
    case 'meeting': { const d = deskFor(game.world, game.who); return [d.x, d.z]; }
    case 'lunch': if (game.handsOnOn) return [...lunchAt(game)];
    case 'dinner': return [...TUNE.ownerDay.cook.at];
    case 'call': return thingAt(game, 'treat_jar');
    case 'play': { const p = placeOf(game, 'toy'); return [p[0], p[1]]; }
    default: return null;
  }
}

const near = (game, at) => Math.hypot(game.owner.x - at[0], game.owner.z - at[1]) <= TUNE.wants.mark.reach + EPS;

function pointless(game, kind) {
  if (kind === 'walk') {
    const day = game.day;
    return !!(day && (day.out || (day.stats && day.stats.walks > 0))) || !!(game.dog && game.dog.onLead) || game.leadAt !== 'hook';
  }
  if (kind === 'lunch') return !!(game.ownerDay.cook && game.ownerDay.cook.done);
  if (kind === 'call' && game.ownerDay.needs && game.ownerDay.needs.chewed) return true;
  if (kind === 'meeting' || kind === 'call') { const w = game.work; return !!(w && w.now === kind && w.joined); }
  return false;
}

function show(game, kind, at) {
  game.thought = { text: needLine(game.date, kind, game), t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you', need: kind, at };
  game.events.push('my:need');
}

const atOf = (game, kind) => (kind === 'meeting' && game.work && game.work.moved ? startOf(game, kind) - TUNE.work.push.soon : TUNE.ownerDay.needs.at[kind]);
export function needOver(game, kind) {
  const N = game.day && TUNE.ownerDay.needs;
  return !N || clockHours(game.day) >= atOf(game, kind) + N.late - EPS || pointless(game, kind);
}

export const chewDue = game => {
  const N = game.ownerDay && game.ownerDay.needs;
  return !!N && !!game.parkChaosOn && !game.asPeanut && N.spent.has('call') && !needOver(game, 'call');
};

export function stepNeeds(game) {
  const N = game.ownerDay && game.ownerDay.needs;
  if (!N || game.asPeanut || !game.day || game.day.ended) return;
  if (N.jar) {
    N.jar = false;
    if (chewDue(game)) {
      N.chewed = true;
      cue(game.dog, 'chew', TUNE.ownerDay.needs.chewFor);
      game.thought = { text: CHEW.got, t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you' };
      game.events.push('my:thought');
    }
  }
  const th = game.thought;
  if (th && th.need && near(game, th.at)) { game.thought = null; game.events.push('my:need:there'); }
  const T = TUNE.ownerDay.needs, hour = clockHours(game.day);
  for (const kind of MOMENTS) {
    if (N.spent.has(kind) || hour < atOf(game, kind) - EPS || (kind === 'meeting' && game.work && game.work.moved && outWithHer(game))) continue;
    if (hour >= atOf(game, kind) + T.late - EPS || pointless(game, kind)) { N.spent.add(kind); continue; }
    if (game.owner.inBed || game.thought || textLine(game)) return;
    const at = needPlace(game, kind);
    N.spent.add(kind);
    if (near(game, at)) continue;
    show(game, kind, at);
    return;
  }
}

export function needHook(game, kind) {
  const N = game.ownerDay && game.ownerDay.needs;
  if (!N || !MOMENTS.includes(kind)) return;
  N.spent.add(kind);
  show(game, kind, needPlace(game, kind));
}
