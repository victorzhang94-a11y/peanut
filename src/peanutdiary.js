import { clockHours } from './day.js?v=e8f617c';
import { dateRand } from './parkwalk.js?v=e8f617c';
import { DIARY, FILLERS, fillWho } from './peanutwords.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';
import { lang } from './lang.js?v=e8f617c';
import * as G from './zh/grammar.js?v=e8f617c';

const BIGS = new Set(['kid', 'visitor', 'slipped', 'ripped', 'beat', 'dodged', 'chase', 'pockets', 'picnic', 'pen', 'bench', 'parcel', 'rat', 'secret', 'lead']);
const CAUGHT = new Set(['gotAway', 'caughtOut', 'stared', 'accident']);
const SEEN_BY = new Set(['caught:big', 'caught:stare']);

const rankOf = kind => BIGS.has(kind) || kind.startsWith('chain:') ? 3 : CAUGHT.has(kind) ? 2 : kind.startsWith('chase:') || kind === 'fence:chase' || kind === 'fence:together' ? 0 : 1;
const crimeRank = kind => TUNE.asPeanut.crime.order.indexOf(kind);

export function createDiary(game) {
  return { notes: [], kinds: new Set(), crime: null, fill: { wake: game.day ? { at: clockHours(game.day), seq: 0 } : null, breakfast: null, walk: null, bed: null } };
}

function kindOf(e, P) {
  if (e.startsWith('big:')) return e.slice(4);
  switch (e) {
    case 'caught:gaveUp': return 'gotAway';
    case 'caught:got': case 'caught:took': return 'caughtOut';
    case 'caught:stare': return 'stared';
    case 'accident:wee': case 'accident:poo': return 'accident';
    case 'stole': return P.carry && P.carry.what ? 'steal:' + P.carry.what : null;
    case 'burst': return 'wreck:cushion';
    case 'stash': case 'fence:chase': case 'fence:together': case 'fence:give': return e;
    case 'tug:leg': return 'nipped';
  }
  if (e.startsWith('wreck:') || e.startsWith('chase:') || e.startsWith('chain:')) return e;
  if (e.startsWith('chased:')) return 'chase:' + e.slice(7);
  return null;
}

export function noteDiary(game, P) {
  const D = P.diary;
  if (!D || !game.day) return;
  const T = TUNE.asPeanut.diary, at = clockHours(game.day), t = game.time, F = D.fill;
  if (!F.breakfast && (game.dog.state === 'breakfast' || game.dog.state === 'puzzle') && game.meal.which !== 'dinner') F.breakfast = { at, seq: D.notes.length };
  if (!F.walk && P.now === 'walk') F.walk = { at, seq: D.notes.length };
  if (!F.bed && game.day.ended) F.bed = { at, seq: Infinity };
  const n = P.ev.length, fence = game.events.includes('fence:chase');
  for (let i = 0; i <= n; i++) {
    const e = i < n ? P.ev[i] : fence ? 'fence:chase' : null;
    if (!e) continue;
    const kind = kindOf(e, P);
    if (!kind || D.kinds.has(kind)) continue;
    D.kinds.add(kind);
    const note = { at, kind, seen: false, t, found: false };
    if (kind === 'accident') {
      const a = P.accidents && P.accidents.last;
      note.what = a ? a.kind : e.slice(9); note.spot = a ? a.spot : null; note.seen = !!(a && a.seen);
    }
    D.notes.push(note);
    const r = crimeRank(kind);
    if (r >= 0 && (!D.crime || r < crimeRank(D.crime.kind))) {
      const d = game.dog, o = game.owner;
      D.crime = { kind, at,
        her: { x: d.x, z: d.z, heading: d.heading, state: d.state, carry: P.carry ? P.carry.what || null : null },
        him: { x: o.x, z: o.z, heading: o.heading, cue: o.cue ? o.cue.kind : null } };
    }
  }
  if (P.ev.includes('accident:found') || P.ev.includes('caught:accident')) {
    for (const q of D.notes) if (q.kind === 'accident') q.found = true;
  }
  if (P.ev.some(e => SEEN_BY.has(e))) {
    for (const q of D.notes) if (!CAUGHT.has(q.kind) && t - q.t <= T.seenIn + 1e-9) q.seen = true;
  }
}

export function clockLine(hours) {
  let h = Math.floor(hours + 1e-9), m = Math.floor((hours - h) * 60 + 1e-6);
  if (lang() === 'zh') return G.diaryClock(h, m);
  h = h > 12 ? h - 12 : h;
  return h + ':' + String(m).padStart(2, '0') + '.';
}

const textOf = (game, note) => { const t = pickOf(game, note); return t === null ? null : fillWho(t, game.who); };
function pickOf(game, note) {
  let v = DIARY[note.kind];
  if (!v) return null;
  if (note.kind === 'accident') v = v[note.what];
  if (!v) return null;
  const pick = v[Math.floor(dateRand(game.date, 'diary:' + note.kind)() * v.length)];
  if (typeof pick === 'string') return pick;
  if (note.kind === 'accident') {
    if (note.seen) return note.what === 'wee' && note.spot !== 'rug' && pick.seenFloor ? pick.seenFloor : pick.seen;
    return note.found || !pick.lost ? pick.unseen : pick.lost;
  }
  return note.seen ? pick.seen : pick.unseen;
}

export function diaryLines(game) {
  const P = game.asPeanut, D = P && P.diary;
  if (!D) return [];
  const T = TUNE.asPeanut.diary;
  const cand = [];
  D.notes.forEach((q, i) => { const text = textOf(game, q); if (text) cand.push({ at: q.at, seq: i, rank: rankOf(q.kind), text }); });
  const top = cand.map((c, i) => ({ c, i })).sort((a, b) => b.c.rank - a.c.rank || a.i - b.i).slice(0, T.max).map(x => x.c);
  const F = D.fill;
  const bed = F.bed || (game.day ? { at: clockHours(game.day), seq: Infinity } : null);
  const eat = F.breakfast || (bed && T.breakfastAt <= bed.at ? { at: T.breakfastAt, seq: 0 } : null);
  const walk = F.walk || (bed && T.walkAt <= bed.at ? { at: T.walkAt, seq: 0 } : null);
  for (const [k, f] of [['wake', F.wake], ['breakfast', eat], ['walk', walk], ['bed', bed]]) {
    if (top.length >= T.min) break;
    if (f) top.push({ at: f.at, seq: f.seq - 0.5, rank: 0, text: FILLERS[k] });
  }
  top.sort((a, b) => a.at - b.at || a.seq - b.seq);
  return top.map(c => ({ at: clockLine(c.at), text: c.text }));
}
