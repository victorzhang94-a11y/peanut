import { snapshot, restore } from './checkpoint.js?v=49f6089';
import { jump } from './skip.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { resumeBoss } from './boss.js?v=49f6089';
import { recordOf, putRecord } from './dayrecord.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

export const KEY = 'peanutsDay.resume';
const V = 1;
const MINUTE = 1 / 60;

function plain(v) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (Array.isArray(v)) return v.map(plain);
  if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    const o = {};
    for (const k of Object.keys(v)) { const p = plain(v[k]); if (p !== undefined) o[k] = p; }
    return o;
  }
  return undefined;
}

export function saveOf(game, who, as, at = Date.now()) {
  const day = game.day;
  if (!game.parkChaosOn || !day || day.ended || (game.asPeanut && game.asPeanut.ended)) return null;
  const hour = clockHours(day);
  if (!(hour > TUNE.day.start + MINUTE) || hour >= TUNE.day.end - 1e-9) return null;
  return { v: V, at, date: game.date, who, as: as === 'peanut' ? 'peanut' : null, hour, snap: plain(snapshot(game)),
    stats: plain(day.stats), flags: plain(game.flags), visitor: game.visitorId, walks: day.walks, lastWalk: day.lastWalk ?? null,
    daily: game.daily ? { twist: game.daily.twist, sky: game.daily.sky, wind: game.daily.wind } : null, rec: plain(recordOf(game)) };
}

export function keep(store, save) {
  try { if (!store) return; if (save) store.setItem(KEY, JSON.stringify(save)); else store.removeItem(KEY); } catch {  }
}
const lately = (s, now) => now !== null && Number.isFinite(s.at) && Number.isInteger(s.date) && now >= s.at && now - s.at <= TUNE.resume.hours * 3.6e6;
export function drop(store) { try { if (store) store.removeItem(KEY); } catch {  } }

export function readSave(store, date, now = null) {
  try {
    const s = store && JSON.parse(store.getItem(KEY));
    if (!s || s.v !== V || !(s.date === date || lately(s, now)) || !Number.isFinite(s.hour) || !s.snap || !s.snap.owner || !s.snap.dog) return null;
    if (s.who !== 'victor' && s.who !== 'emily') return null;
    return s;
  } catch { return null; }
}

export const weatherOf = save => (save && save.daily && typeof save.daily.twist === 'string' ? { twist: save.daily.twist, sky: save.daily.sky, wind: save.daily.wind } : null);

function put(into, from) {
  for (const k of Object.keys(from || {})) {
    const a = into[k], b = from[k];
    if (Array.isArray(a) && Array.isArray(b)) into[k] = b;
    else if (a && typeof a === 'object' && !Array.isArray(a) && b && typeof b === 'object' && !Array.isArray(b) && Object.getPrototypeOf(a) === Object.prototype) put(a, b);
    else if (a === undefined || a === null || typeof a === typeof b) into[k] = b;
  }
}

function asItWas(game, save) {
  const s = game.day.stats, was = save.stats || {}, P = game.asPeanut, meals = save.rec.meals;
  if (was.skipped) s.skipped = was.skipped; else delete s.skipped;
  if (s.meals && was.meals) Object.assign(s.meals, was.meals);
  for (const k of ['fed', 'dinner']) if (save.flags && !save.flags[k]) delete game.flags[k];
  if (P && meals) { if (P.meal) P.meal.done = meals[0]; if (P.dinner) P.dinner.done = meals[1]; }
}

export function carryOn(game, save) {
  if (!game.parkChaosOn || !save || save.date !== game.date || !game.day) return false;
  if (typeof save.visitor === 'string') game.visitorId = save.visitor; else if (save.flags && save.flags.greeted) game.visitorId = null;
  jump(game, save.hour);
  restore(game, save.snap);
  put(game.day.stats, save.stats);
  put(game.flags, save.flags);
  if (save.rec) asItWas(game, save);
  if (Number.isFinite(save.walks)) game.day.walks = save.walks;
  if (save.lastWalk != null) game.day.lastWalk = save.lastWalk;
  putRecord(game, save.rec);
  const P = game.asPeanut;
  if (P) { P.context = null; P.mark = null; P.buttons.context = null; P.buttons.beside = null; }
  resumeBoss(game);
  game.events.push('carriedOn');
  return true;
}
