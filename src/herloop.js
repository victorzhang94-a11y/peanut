import { TUNE } from './tune.js?v=0da81a3';
import { inRect, segHits } from './geom.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { atHome } from './peanut/player.js?v=0da81a3';
import { penShut } from './peanutschemes.js?v=0da81a3';
import { COURT } from './peanutchaos.js?v=0da81a3';
import { LOOP_ASKS, fillWho } from './peanutwords.js?v=0da81a3';
import { NAMES } from './helper.js?v=0da81a3';

const EPS = 1e-6;
export const LOOP_ICONS = { bin: '🗑️', cushion: '🛋️', tp: '🧻', doona: '🛏️', basket: '🧺', pot: '🪴', airer: '🧦', shoe: '👟', remote: '📺',
  parkbin: '🗑️', cloth: '🧺', ball: '⚽' };
const HOME_WRECKS = new Set(['bin', 'cushion', 'tp', 'doona', 'basket', 'pot', 'airer']);
const HOME_ITEMS = new Set(['shoe', 'remote']);
const NAPS = new Set(['snooze', 'sleep', 'nap']);

export function createLoop(game) {
  return game.daily ? { open: null, gap: 0, n: 0, skips: [], quietT: 0, out: { key: '', icon: '', at: [0, 0], button: null } } : null;
}
export function reachedAt(game, ax, az, bx, bz) {
  if (Math.hypot(bx - ax, bz - az) > TUNE.wants.mark.reach + EPS) return false;
  return clearOf(game.world.walls || [], ax, az, bx, bz) && clearOf(game.shut || [], ax, az, bx, bz);
}
function clearOf(R, ax, az, bx, bz) {
  for (let i = 0; i < R.length; i++) if (!inRect(bx, bz, R[i]) && segHits(ax, az, bx, bz, R[i])) return false;
  return true;
}
export function onLeadReach(game, x, z) {
  const d = game.dog, o = game.owner;
  return !d.onLead || !o || Math.hypot(x - o.x, z - o.z) <= TUNE.asPeanut.loop.leadReach + EPS;
}
export const loopOpen = L => !!L && !!L.open;

const inPark = (game, d) => !!game.street && !!game.street.park && inRect(d.x, d.z, game.street.park);
function homeFree(game, d) {
  return !d.onLead && !d.collar && !penShut(game) && atHome(game, d.x, d.z);
}
export function loopTargets(game) {
  const P = game.asPeanut, d = game.dog, out = [];
  if (!P || !P.chaos) return out;
  const C = P.chaos, empty = !P.carry && !d.carry;
  if (homeFree(game, d)) {
    for (const w of C.wrecks) {
      if (w.done || w.place || !HOME_WRECKS.has(w.what) || !atHome(game, w.x, w.z)) continue;
      if (w.what === 'airer') { const s = C.items.find(q => q.id === 'sock'); if (!s || s.state !== 'hidden') continue; }
      if (w.what === 'doona' && game.owner.inBed) continue;
      out.push({ id: w.what, it: w, x: w.x, z: w.z });
    }
    if (empty) for (const q of C.items) if (HOME_ITEMS.has(q.what) && q.state === 'home' && atHome(game, q.x, q.z)) out.push({ id: q.what, it: q, x: q.x, z: q.z });
  } else if (inPark(game, d)) {
    for (const w of C.wrecks) if (w.what === 'parkbin' && !w.done) out.push({ id: 'parkbin', it: w, x: w.x, z: w.z });
    if (empty && C.cloth && C.cloth.state === 'table') out.push({ id: 'cloth', it: C.cloth, x: C.cloth.x, z: C.cloth.z });
    const B = C.ball;
    if (empty && C.kids && B && !(P.carry && P.carry.from === COURT) && C.kids.some(k => game.cast.includes(k) && !k.leaving && !k.gone)) out.push({ id: 'ball', it: B, x: B.x, z: B.z });
    if (d.onLead) for (let i = out.length - 1; i >= 0; i--) if (!onLeadReach(game, out[i].x, out[i].z)) out.splice(i, 1);
  }
  return out;
}
function still(game, o) {
  const P = game.asPeanut, it = o.it;
  if (o.id === 'ball') return !(P.carry && P.carry.from === COURT);
  if (o.id === 'cloth') return it.state === 'table';
  if (o.id === 'airer') { const s = P.chaos.items.find(q => q.id === 'sock'); return !it.done && !!s && s.state === 'hidden'; }
  if (it.state !== undefined && HOME_ITEMS.has(o.id)) return it.state === 'home';
  return !it.done;
}
function canPick(game) {
  const P = game.asPeanut, d = game.dog, b = P.brain, C = P.chains, W = P.wants;
  return !d.collar && !penShut(game) && !NAPS.has(d.state) && !(b && (b.caught || b.wriggle)) && !(C && C.job) && !(W && W.up) && !game.fading;
}

export function loopHook(L) { if (L) { L.gap = 0; L.quietT = TUNE.asPeanut.loop.quiet; } }

export function stepLoopPick(L, game, dt, quiet = true) {
  if (!L || !game.parkChaosOn || !game.asPeanut || !game.daily || !game.day || game.day.ended || game.asPeanut.ended) return null;
  const T = TUNE.asPeanut.loop, P = game.asPeanut, d = game.dog;
  if (L.gap > 0) L.gap = Math.max(0, L.gap - dt);
  let o = L.open;
  if (o) {
    const by = reachedAt(game, d.x, d.z, o.at[0], o.at[1]);
    if (by) o.there = true;
    if (!still(game, o) || (d.onLead && !onLeadReach(game, o.at[0], o.at[1]))) { L.open = o = null; L.gap = T.gap; L.skips.length = 0; }
    else if ((o.t += dt) >= T.changeAfter - EPS || (o.there && !by)) { L.skips.push(o.it); if (L.skips.length > 2) L.skips.shift(); L.open = o = null; }
    else if (!quiet || !canPick(game)) return null;
  }
  if (!o) {
    L.quietT = quiet && canPick(game) ? (L.quietT || 0) + dt : 0;
    if (dt <= 0 || L.gap > 0 || L.quietT < T.quiet - EPS) return null;
    const near = loopTargets(game).filter(c => !L.skips.includes(c.it) && Math.hypot(c.x - d.x, c.z - d.z) <= T.near);
    if (!near.length) return null;
    near.sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z));
    const pool = near.slice(0, T.pickOf), c = pool[Math.floor(dateRand(game.date, 'loop:' + L.n)() * pool.length) % pool.length];
    L.n++;
    o = L.open = { id: c.id, it: c.it, at: [c.x, c.z], t: 0, there: false };
  }
  const out = L.out;
  out.key = 'loop:' + o.id; out.icon = LOOP_ICONS[o.id]; out.at[0] = o.at[0]; out.at[1] = o.at[1];
  out.button = P.buttons.context && P.chaosAt === o.it ? 'context' : null;
  return out;
}

export function askOf(key, who) {
  const i = key ? key.indexOf(':') : -1, T = i > 0 ? LOOP_ASKS[key.slice(0, i)] : null, line = T && T[key.slice(i + 1)];
  return line ? fillWho(line, who).replace(/\{Name\}/g, NAMES[who] || NAMES.victor) : null;
}
const BUBBLE = { key: '', icon: '', text: '' };
export function loopHeld(game) {
  const P = game.asPeanut, d = game.dog;
  if (!game.parkChaosOn || !P || !d) return false;
  return !!(P.brain && P.brain.wriggle) || !!(d.cue && d.cue.kind === 'strut' && d.cue.t < d.cue.dur) ||
    !!(P.wins && P.wins.thought && game.thought === P.wins.thought) ||
    !!(P.senses && P.senses.k > 0);
}
export function loopBubble(game, v, cv = null) {
  const P = game.asPeanut, d = game.dog;
  if (!game.parkChaosOn || !P || !game.daily || !game.day || game.day.ended || P.ended || game.fading) return null;
  if ((cv && cv.line) || d.wantTick > 0 || NAPS.has(d.state) || loopHeld(game)) return null;
  const key = v && v.key, icon = v && v.icon;
  const text = askOf(key, game.who);
  if (!text) return null;
  BUBBLE.key = key; BUBBLE.icon = icon || ''; BUBBLE.text = text;
  return BUBBLE;
}
