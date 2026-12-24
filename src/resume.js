import { snapshot, restore } from './checkpoint.js?v=e8f617c';
import { jump } from './skip.js?v=e8f617c';
import { clockHours } from './day.js?v=e8f617c';
import { resumeBoss } from './boss.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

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

export function saveOf(game, who, as) {
  const day = game.day;
  if (!game.parkChaosOn || !day || day.ended || (game.asPeanut && game.asPeanut.ended)) return null;
  const hour = clockHours(day);
  if (!(hour > TUNE.day.start + MINUTE) || hour >= TUNE.day.bedtime - 1e-9) return null;
  return { v: V, date: game.date, who, as: as === 'peanut' ? 'peanut' : null, hour, snap: plain(snapshot(game)),
    stats: plain(day.stats), flags: plain(game.flags), visitor: game.visitorId, walks: day.walks, lastWalk: day.lastWalk ?? null };
}

export function keep(store, save) {
  try { if (!store) return; if (save) store.setItem(KEY, JSON.stringify(save)); else store.removeItem(KEY); } catch {  }
}
export function drop(store) { try { if (store) store.removeItem(KEY); } catch {  } }

export function readSave(store, date) {
  try {
    const s = store && JSON.parse(store.getItem(KEY));
    if (!s || s.v !== V || s.date !== date || !Number.isFinite(s.hour) || !s.snap || !s.snap.owner || !s.snap.dog) return null;
    if (s.who !== 'victor' && s.who !== 'emily') return null;
    return s;
  } catch { return null; }
}

function put(into, from) {
  for (const k of Object.keys(from || {})) {
    const a = into[k], b = from[k];
    if (Array.isArray(a) && Array.isArray(b)) into[k] = b;
    else if (a && typeof a === 'object' && !Array.isArray(a) && b && typeof b === 'object' && !Array.isArray(b) && Object.getPrototypeOf(a) === Object.prototype) put(a, b);
    else if (a === undefined || a === null || typeof a === typeof b) into[k] = b;
  }
}

export function carryOn(game, save) {
  if (!game.parkChaosOn || !save || save.date !== game.date || !game.day) return false;
  if (typeof save.visitor === 'string') game.visitorId = save.visitor; else if (save.flags && save.flags.greeted) game.visitorId = null;
  jump(game, save.hour);
  restore(game, save.snap);
  put(game.day.stats, save.stats);
  put(game.flags, save.flags);
  if (Number.isFinite(save.walks)) game.day.walks = save.walks;
  if (save.lastWalk != null) game.day.lastWalk = save.lastWalk;
  resumeBoss(game);
  game.events.push('carriedOn');
  return true;
}
