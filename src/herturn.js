import { KEY as FINDS } from './finds.js?v=dc17f8a';

export const KEY = 'peanutsDay.herTurn';
const WHO = 'peanutsDay.who', AS_KEY = 'peanutsDay.as';

export function herTurn(store) {
  try {
    const v = store.getItem(KEY);
    if (v === 'yes' || v === 'no') return v === 'yes';
    const before = [WHO, AS_KEY, FINDS].some(k => store.getItem(k) !== null);
    store.setItem(KEY, before ? 'yes' : 'no');
    return store.getItem(KEY) !== 'no';
  } catch { return true; }
}
const DAYS = 'peanutsDay.mornings';
export function mornings(store) { try { return Math.max(0, Math.floor(Number(store.getItem(DAYS)) || 0)); } catch { return 0; } }
export function countMorning(store) { try { store.setItem(DAYS, String(mornings(store) + 1)); } catch {  } }
export function openHer(store) { try { store.setItem(KEY, 'yes'); } catch {  } }
