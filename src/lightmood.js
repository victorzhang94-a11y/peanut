import { TUNE } from './tune.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';

export const AIRS = ['hot', 'windy', 'fog', 'golden'];
const LM = () => TUNE.lightMood;
const smooth = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const span = (h, [a, b, c, d]) => (h <= a || h >= d ? 0 : h < b ? smooth((h - a) / (b - a)) : h <= c ? 1 : smooth((d - h) / (d - c)));
function line(keys, h) {
  if (h <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (h <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return va + (vb - va) * (h - a) / (b - a); }
  return keys[keys.length - 1][1];
}

export function airFor(date, { twist, sky, wind } = {}) {
  if (twist === 'hot') return 'hot';
  if (wind === 'windy') return 'windy';
  const A = LM().air, r = dateRand(date, 'air')();
  if (r < A.fog) return 'fog';
  if (r < A.fog + A.golden) return sky === 'grey' ? null : 'golden';
  return null;
}

export function moodAt(hour, air, out = {}) {
  const L = LM(), h = hour;
  out.cool = span(h, L.morning); out.mist = out.cool;
  out.crisp = span(h, L.midday);
  out.golden = Math.max(span(h, L.golden), air === 'golden' ? span(h, L.still.golden) : 0);
  out.fog = air === 'fog' ? span(h, L.fog.hours) : 0;
  out.still = air === 'golden' ? span(h, L.still.hours) : 0;
  out.sway = (air === 'windy' ? L.windy : 1) * (1 - (1 - L.still.sway) * out.still);
  out.shimmer = air === 'hot' ? span(h, L.shimmer.hours) : 0;
  return out;
}

export function musicMood(hour, air, out = {}) {
  const M = LM().music, g = air === 'golden' ? span(hour, LM().still.golden) : 0;
  out.k = line(M.level, hour);
  out.hz = line(M.hz, hour) * (1 - (1 - M.golden) * g);
  return out;
}

export function stepLightMood(game, dt = 0) {
  const S = game.touch;
  if (!S || !game.day) return;
  if (!S.duskLamps && clockHours(game.day) >= LM().lamps.on) {
    S.duskLamps = true;
    for (const s of S.spots) if (s.kind === 'lamp' && s.lit !== 1) { if (s.litK === undefined) s.litK = 0; s.lit = 1; }
  }
  if (game.asPeanut && dt > 0) {
    const b = dt / TUNE.ownerTouch.glowFor;
    for (const s of S.spots) if (s.lit !== undefined) s.litK = s.lit > s.litK ? Math.min(s.lit, s.litK + b) : Math.max(s.lit, s.litK - b);
  }
}

export function airHook(game, name) {
  if (!game.daily || !name) return;
  if (name === 'none') game.daily.air = null;
  else if (name === 'fog' || name === 'golden') game.daily.air = name;
}
