import { dateRand } from './parkwalk.js?v=0da81a3';
import { THOUGHTS, ROUTINE, fillWho } from './peanutwords.js?v=0da81a3';
import { lang } from './lang.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { atDesk } from './work.js?v=0da81a3';
import { indoorsAt } from './peanut/needs.js?v=0da81a3';
import { tableSpot, dinnerDue, atMeal } from './peanut/home.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const EPS = 1e-6;
export const KINDS_HERS = {
  wee: ['wee'], poo: ['poo'], grass: ['grazed'], roll: ['rolled'], meeting: ['heard:meeting'], call: ['heard:call'],
  vacuum: ['chase:vacuum'], couch: ['wreck:couch', 'hop:couch', 'her:couch'], pool: ['splash:helper'], cat: ['chase:cat', 'calls:hiss'], dogFriend: ['agenda:friend'],
  dinner: ['her:dinner'],
};
const HERS_OF = {};
for (const k in KINDS_HERS) for (const e of KINDS_HERS[k]) HERS_OF[e] = k;
export const ROUTINE_KINDS = ['wake', 'meeting', 'nap', 'doorbell', 'dinner', 'couch', 'bed'];
const ONE_OFF = new Set(['meeting', 'dinner', 'couch']);

export function createVoice(game) {
  return game.daily ? { spent: new Set(), n: 0, shown: new Set(), done: new Set(), bell: null, was: { meeting: false, call: false, couch: false, dinner: false } } : null;
}

export function thoughtDue(date, kind) {
  const T = TUNE.asPeanut.thoughts, p = T.kinds && Object.hasOwn(T.kinds, kind) ? T.kinds[kind] : T.odds;
  return dateRand(date, 'thought:' + kind)() < p;
}

const SHE = { he: 'she', him: 'her', his: 'her' };
export function herWords(line, who) {
  if (lang() === 'zh') return fillWho(line, who);
  if (who !== 'emily') return line;
  return line.replace(/\b(he|him|his)\b/gi, w => { const s = SHE[w.toLowerCase()]; return w[0] === w[0].toUpperCase() ? s[0].toUpperCase() + s.slice(1) : s; });
}
const pick = (lines, salt, date) => lines[Math.min(lines.length - 1, Math.floor(dateRand(date, salt)() * lines.length))];
export const thoughtLine = (date, kind, who = 'victor') => herWords(pick(THOUGHTS[kind], 'thoughtLine:' + kind, date), who);
export function routineLine(date, kind, who = 'victor') {
  if (ONE_OFF.has(kind)) return thoughtLine(date, kind, who);
  return herWords(pick(ROUTINE[kind], 'routineLine:' + kind, date), who);
}

function hears(game, s) {
  const w = game.work, d = game.dog, o = game.owner;
  return !!w && w.now === s && !!w.joined && atDesk(game) && Math.hypot(d.x - o.x, d.z - o.z) <= TUNE.asPeanut.thoughts.hear + EPS;
}
const onCouch = game => { const d = game.dog; return d.state === 'lap' && !!d.thing && d.thing.id === 'couch' && !!d.thing.at && d.thing.who !== 'them' && game.owner.couch === 'sit'; };

function atDinner(game) {
  const d = game.dog, m = game.meal;
  if (!game.feed || !m || atMeal(d) || Math.hypot(d.x - m.sx, d.z - m.sz) > TUNE.asPeanut.bowlReach + EPS) return false;
  return dinnerDue(game) || (m.down && m.which === 'dinner' && m.left > 0);
}

function notice(game, P, V) {
  const W = V.was, meeting = hears(game, 'meeting'), call = hears(game, 'call'), couch = onCouch(game);
  if (meeting && !W.meeting) P.ev.push('heard:meeting');
  if (call && !W.call) P.ev.push('heard:call');
  if (couch && !W.couch) P.ev.push('her:couch');
  if (!W.dinner && atDinner(game)) { P.ev.push('her:dinner'); W.dinner = true; }
  W.meeting = meeting; W.call = call; W.couch = couch;
}

function kindOf(game, e, P, mine) {
  if (mine) {
    if (e.startsWith('big:')) return e.slice(4);
    if (e === 'caught:big') return 'accused';
    if (e === 'accident:wee' || e === 'accident:poo') return 'accident';
    if (e === 'stole' && P.carry && P.carry.what === 'sock') return 'sock';
  }
  const k = game.herMomentsOn ? HERS_OF[e] : undefined;
  if (!k) return null;
  const d = game.dog, o = game.owner;
  if ((k === 'wee' || k === 'poo') && indoorsAt(game, d.x, d.z)) return null;
  if (k === 'poo' && (o.inBed || Math.hypot(d.x - o.x, d.z - o.z) > TUNE.asPeanut.thoughts.hear + EPS)) return null;
  if (k === 'pool') { const t = tableSpot(game.world); if (!t || Math.hypot(d.x - t.x, d.z - t.z) > TUNE.asPeanut.wants.hideReach + EPS) return null; }
  return k;
}

const show = (game, P, text) => { game.thought = { text, t: TUNE.asPeanut.thoughts.for, pop: true }; P.ev.push('thought'); };

function scan(game, P, V, list, mine) {
  const T = TUNE.asPeanut.thoughts, n = list.length;
  for (let i = 0; i < n; i++) {
    const kind = kindOf(game, list[i], P, mine);
    if (!kind || !THOUGHTS[kind] || V.spent.has(kind)) continue;
    V.spent.add(kind);
    if (V.n >= T.max || (game.thought && !game.thought.quiet) || !thoughtDue(game.date, kind)) continue;
    show(game, P, thoughtLine(game.date, kind, game.who));
    V.shown.add(kind);
    V.n++;
  }
}


function timeOf(kind) {
  const R = TUNE.asPeanut.routine;
  switch (kind) {
    case 'wake': return R.wake;
    case 'meeting': return TUNE.work.meeting[0];
    case 'nap': return R.nap;
    case 'doorbell': return TUNE.day.visitor;
    case 'dinner': return TUNE.feed.dinnerAt;
    case 'couch': return TUNE.day.couch;
    default: return R.bed;
  }
}
function jumped(game, t) {
  const S = game.day.stats && game.day.stats.skipped;
  if (!S) return false;
  for (let i = 0; i < S.length; i++) if (t >= S[i][0] - EPS && t < S[i][1] - EPS) return true;
  return false;
}
function due(game, P, V, kind, hour) {
  const R = TUNE.asPeanut.routine;
  switch (kind) {
    case 'wake': return game.owner.inBed;
    case 'meeting': return hears(game, 'meeting');
    case 'nap': return hour >= R.nap - EPS || P.ev.includes('her:nap');
    case 'doorbell': return V.bell !== null;
    case 'dinner': return atDinner(game);
    case 'couch': return onCouch(game) || P.ev.includes('wreck:couch') || P.ev.includes('hop:couch');
    default: return true;
  }
}

function routine(game, P, V) {
  const R = TUNE.asPeanut.routine, hour = clockHours(game.day);
  if (V.bell === null && !V.done.has('doorbell') && game.events.includes('visitor:came')) V.bell = hour;
  for (let i = 0; i < ROUTINE_KINDS.length; i++) {
    const kind = ROUTINE_KINDS[i], t = timeOf(kind);
    if (V.done.has(kind)) continue;
    if (ONE_OFF.has(kind) && V.shown.has(kind)) { V.done.add(kind); continue; }
    if (jumped(game, t)) { V.done.add(kind); continue; }
    const from = kind === 'nap' ? R.napFrom : kind === 'doorbell' ? (V.bell !== null ? V.bell : t) : t;
    if (hour < from - EPS) continue;
    if (hour >= from + (kind === 'nap' ? R.nap - R.napFrom : 0) + R.late - EPS) { V.done.add(kind); continue; }
    if (kind === 'wake' && !game.owner.inBed) { V.done.add(kind); continue; }
    if (kind === 'wake' && game.parkChaosOn) { V.done.add(kind); continue; }
    if (game.thought || !due(game, P, V, kind, hour)) continue;
    V.done.add(kind);
    if (ONE_OFF.has(kind)) { V.spent.add(kind); V.shown.add(kind); }
    show(game, P, routineLine(game.date, kind, game.who));
    return;
  }
}

export function stepVoice(game, P) {
  const V = P.voice;
  if (!V) return;
  const her = !!game.herMomentsOn;
  if (her) notice(game, P, V);
  scan(game, P, V, P.ev, true);
  if (!her) return;
  scan(game, P, V, game.events, false);
  if (game.day && !game.day.ended) routine(game, P, V);
}
