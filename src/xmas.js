import { TUNE } from './tune.js?v=e8f617c';
import { neighbourLayout } from './neighbours.js?v=e8f617c';

const T = () => TUNE.homeStreet.xmas;
export const xmasFull = date => { const d = (date || 0) % 10000; return d >= T().from || (d > 0 && d <= T().to); };
export function createXmas(game) {
  if (!game.parkChaosOn || !game.world.street) return null;
  const L = neighbourLayout(game.world).east, g = L && neighbourLayout(game.world).bedGaps.east[0][0];
  return { full: xmasFull(game.date), at: [(g[0] + g[1]) / 2, L.house[1]], ready: true };
}
export function stepXmas(game) {
  const X = game.xmas;
  if (!X || !X.full) return;
  const b = game.asPeanut ? game.dog : game.owner, R = T(), dx = Math.abs(b.x - X.at[0]), out = b.z < X.at[1] && b.z > R.park && !game.indoors;
  if (X.ready && out && dx < R.near) { X.ready = false; game.events.push('xmas:tune'); }
  else if (!X.ready && (dx > R.again || b.z < R.park - 6 || game.indoors)) X.ready = true;
}
