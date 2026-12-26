import { roomAt } from './game.js?v=f075809';
import { ownerPicks } from './ownerday.js?v=f075809';
import { clockHours } from './day.js?v=f075809';
import { TEXTS, FROM, MISSED, VAC_AT, NOT_HOT_AT } from './ownerwords.js?v=f075809';
import { named } from './lang.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { OTHER, NAMES } from './helper.js?v=f075809';
import { startOf } from './work.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';
import { sayable } from './withher.js?v=f075809';
import { acting } from './doing.js?v=f075809';

const EPS = 1e-6;
export const ICON = { delivery: '📦 ', app: '📱 ', partner: '💬 ', meeting: '💼 ', call: '💼 ' };
const SESSIONS = ['meeting', 'call'];

export const partnerLines = who => [...TEXTS.partner, ...FROM[OTHER[who] || 'emily']];
const pool = (game, kind) => (kind === 'partner' ? partnerLines(game.who) : MISSED[kind] || TEXTS[kind]);
const coldAt = who => ((OTHER[who] || 'emily') === NOT_HOT_AT.from ? TEXTS.partner.length + NOT_HOT_AT.i : -1);

export const missedPick = (date, s) => Math.min(MISSED[s].length - 1, Math.floor(dateRand(date, 'missed:' + s)() * MISSED[s].length));

export function createTexts(game) {
  if (!game.ownerDayOn || !game.daily) return null;
  return { due: picks(game), who: game.who, showing: null, missed: {} };
}

function picks(game) {
  const due = ownerPicks(game.date, game.who).texts.map(t => ({ at: t.at, kind: t.kind, i: t.i, state: 'due' }));
  const lines = partnerLines(game.who), cold = coldAt(game.who);
  if (game.daily.twist === 'hot' && cold >= 0) for (const e of due) if (e.kind === 'partner' && e.i === cold) {
    const used = new Set(due.filter(x => x.kind === 'partner').map(x => x.i));
    e.i = lines.findIndex((_, i) => i !== cold && !used.has(i));
  }
  const vac = new Set([VAC_AT.sock, VAC_AT.dog]);
  if (game.handsOnOn) for (const e of due) if (e.kind === 'app' && vac.has(e.i)) {
    const used = new Set(due.filter(x => x.kind === 'app').map(x => x.i));
    e.i = TEXTS.app.findIndex((_, i) => !vac.has(i) && !used.has(i));
  }
  return due;
}

function follow(game, T) {
  if (T.who === game.who) return;
  const fresh = picks(game);
  fresh.forEach((e, k) => { const o = T.due[k]; if (o && o.kind === e.kind && o.state !== 'due') e.state = o.state; });
  T.due = [...fresh, ...T.due.filter(e => SESSIONS.includes(e.kind) || e.kind === 'say')];
  T.who = game.who;
}

export function lineOf(game, kind, i) {
  const line = (pool(game, kind) || [])[i];
  if (typeof line !== 'string') return '';
  if (kind !== 'partner') return ICON[kind] + line;
  const name = game.helper ? game.helper.p.name : NAMES[OTHER[game.who] || 'emily'];
  return ICON.partner + named(name, line);
}

export function partnerOk(game) {
  const h = game.helper;
  return !!h && roomAt(game, h.p.x, h.p.z) !== game.room;
}

function show(game, T, entry) {
  const line = entry.kind === 'say' ? entry.line || '' : lineOf(game, entry.kind, entry.i);
  if (!line) { entry.state = 'dropped'; return; }
  entry.state = 'shown';
  T.showing = { line, t: TUNE.ownerDay.texts.for, said: entry.kind === 'partner' ? (pool(game, 'partner') || [])[entry.i] || '' : '' };
  game.events.push('text:in');
}

export function partnerSaid(game) {
  return textLine(game) && game.helper ? game.ownerDay.texts.showing.said : '';
}

const busy = game => game.msg.left > 0 || !!game.match;
const cardUp = game => !!game.parkChaosOn && !!game.work && (!!game.work.phone || !!(game.use && game.use.working) ||
  (!!game.work.play && game.work.play.src === 'phone'));

export function stepTexts(game, dt) {
  const T = game.ownerDay && game.ownerDay.texts;
  if (!T || game.asPeanut) return;
  const X = TUNE.ownerDay.texts;
  if (T.showing && ((T.showing.t -= cardUp(game) ? 0 : dt) <= EPS || (game.day && game.day.ended) || (busy(game) && !cardUp(game)))) T.showing = null;
  follow(game, T);
  if (!game.day || game.day.ended) return;
  const hour = clockHours(game.day);
  missedWork(game, T, X);
  for (const e of T.due) {
    if (e.state !== 'due') continue;
    if (hour >= e.at + X.late - EPS || (e.kind === 'partner' && !game.helper)) { e.state = 'dropped'; continue; }
    if (hour < e.at - EPS || T.showing || game.thought || busy(game) || acting(game)) continue;
    if (e.kind === 'partner' && (!partnerOk(game) || !sayable(game, pool(game, 'partner')[e.i] || ''))) continue;
    show(game, T, e);
  }
}

function missedWork(game, T, X) {
  const w = game.work;
  if (!w || !w.over) return;
  for (const s of SESSIONS) {
    if (T.missed[s] || !w.over[s] || !w.stats[s] || !(w.stats[s + 'Late'] >= Math.round(TUNE.work[s][1] * 60))) continue;
    T.missed[s] = true;
    T.due.push({ at: startOf(game, s) + TUNE.work[s][1] + X.missedAfter / 60, kind: s, i: missedPick(game.date, s), state: 'due' });
  }
}

export function sayText(game, line) {
  const T = game.ownerDay && game.ownerDay.texts;
  if (!T || !line || game.asPeanut) return false;
  T.due.push({ at: game.day ? clockHours(game.day) : 0, kind: 'say', line, state: 'due' });
  return true;
}

export function leaveTexts(game) {
  const T = game.ownerDay && game.ownerDay.texts;
  if (T) T.showing = null;
}

export const textLine = game => game.ownerDay && game.ownerDay.texts && game.ownerDay.texts.showing && !game.asPeanut && !busy(game) && !cardUp(game) ? game.ownerDay.texts.showing.line : '';

export function textHook(game, kind) {
  const T = game.ownerDay && game.ownerDay.texts;
  if (!T || !(Object.hasOwn(TEXTS, kind) || Object.hasOwn(MISSED, kind))) return;
  follow(game, T);
  let e = T.due.find(x => x.kind === kind && x.state === 'due');
  if (!e) {
    const used = new Set(T.due.filter(x => x.kind === kind).map(x => x.i)), cold = kind === 'partner' ? coldAt(game.who) : -1, free = pool(game, kind).findIndex((l, i) => !used.has(i) && !(game.daily.twist === 'hot' && i === cold));
    T.due.push(e = { at: game.day ? clockHours(game.day) : 0, kind, i: free < 0 ? 0 : free, state: 'due' });
  }
  show(game, T, e);
}
