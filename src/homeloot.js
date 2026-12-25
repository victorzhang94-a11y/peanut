import { TUNE } from './tune.js?v=49f6089';
import { readFinds } from './finds.js?v=49f6089';

export const SEEN = 'peanutsDay.loot';
export const LOOT = [
  { id: 'cone', x: 6.55, z: -1.45, a: 0.3 }, { id: 'shoe', x: 4.35, z: 0.75, a: 0.9 }, { id: 'glove', x: 2.2, z: -0.95, a: -0.6 },
  { id: 'gnome', x: 7.4, z: -0.6, a: 2.8 }, { id: 'letterbox', x: 0.95, z: -1.1, a: 0.5 }, { id: 'trophy', x: 6.75, z: 0.42, a: 3.0 }, { id: 'slipper', x: 4.42, z: -1.9, a: 2.2 },
  { id: 'flamingo', x: 1.75, z: 0.75, a: 0.7 }, { id: 'pan', x: 0.3, z: 0.35, a: 0.6 }, { id: 'skateboard', x: 8.55, z: -0.3, a: 1.1 }, { id: 'bone', x: 7.8, z: -1.65, a: 0 },
];
export function lootCount(n) {
  const T = TUNE.homeStreet.loot;
  let k = T.start;
  for (const at of T.at) if (n >= at) k++;
  return Math.min(LOOT.length, k);
}
const seenOf = store => { try { const v = Number(store && store.getItem(SEEN)); return Number.isInteger(v) && v > 0 ? v : TUNE.homeStreet.loot.start; } catch { return TUNE.homeStreet.loot.start; } };
export function createLoot(store) {
  const n = lootCount(readFinds(store).got.length);
  return { n, fresh: n > seenOf(store), t: -1 };
}
export function stepLoot(L, game, store, dt) {
  const T = TUNE.homeStreet.loot;
  if (L.t >= 0) { L.t += dt; if (L.t > T.glint) L.t = -1; return; }
  if (!L.fresh || !game.day || game.fading) return;
  const b = game.asPeanut ? game.dog : game.owner, [x0, z0, x1, z1] = T.near;
  if (b.x < x0 || b.x > x1 || b.z < z0 || b.z > z1) { L.out = L.out || b.z < z0; return; }
  if (!L.out) return;
  L.fresh = false; L.t = 0;
  try { if (store) store.setItem(SEEN, String(L.n)); } catch {  }
}
