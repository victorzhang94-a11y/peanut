import { KEY as FINDS } from './finds.js?v=e8f617c';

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
export function openHer(store) { try { store.setItem(KEY, 'yes'); } catch {  } }
