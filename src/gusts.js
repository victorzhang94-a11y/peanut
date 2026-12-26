import { dateRand } from './parkwalk.js?v=f075809';
import { indoorsAt } from './peanut/needs.js?v=f075809';
import { moodAt } from './lightmood.js?v=f075809';
import { clockHours } from './day.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

const smooth = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
export const WAY = (() => { const [x, z] = TUNE.daily.sway.dir, l = Math.hypot(x, z); return [x / l, z / l]; })();
const along = (x, z) => x * WAY[0] + z * WAY[1], across = (x, z) => z * WAY[0] - x * WAY[1];
export const bendAt = c => { let b = 0; for (const [m, f, o] of TUNE.gusts.bend) b += m * Math.sin(c * f + o); return b; };

export function gustBand(d) {
  const T = TUNE.gusts;
  return d <= 0 ? 0 : smooth(d / T.rise) * (1 - smooth((d - T.rise) / T.fall));
}
export function gustLean(d) {
  const T = TUNE.gusts, [over, up] = T.over, s = (d - over - up * 0.7) / T.settle;
  return (d <= 0 ? 0 : smooth(d / over) * (1 - smooth((d - over) / up))) - (s > 0 && s < 1 ? T.back * Math.sin(s * Math.PI * 3) * (1 - s) * (1 - s) : 0);
}
export const gustAt = (G, x, z) => (G && G.on ? G.k * gustBand(G.front - along(x, z) - bendAt(across(x, z))) : 0);
export const leanAt = (G, x, z) => (G && G.on ? G.k * gustLean(G.front - along(x, z) - bendAt(across(x, z))) : 0);
export function gustHeard(G, x, z) {
  if (!G || !G.on) return 0;
  const T = TUNE.gusts, d = G.front - along(x, z);
  return G.k * smooth(1 + d / T.hear) * (1 - smooth((d - T.rise) / (T.fall + T.hear)));
}

export function createGusts(game) {
  if (!game.parkChaosOn || !game.daily) return null;
  const T = TUNE.gusts, r = dateRand(game.date, 'gusts');
  return { on: false, k: 0, front: 0, end: 0, t: 0, wait: T.first[0] + r() * (T.first[1] - T.first[0]), n: 0, sock: false, rand: r, mood: {},
    leaves: Array.from({ length: T.leaves.n }, () => ({ x: 0, z: 0, y: 0, spin: 0, s: 0, x0: 0, z0: 0, len: 0, for: 0, t: -1, at: 0 })) };
}

function start(game, k, at = null) {
  const G = game.gusts, T = TUNE.gusts, o = game.owner, me = along(o.x, o.z), a = at ? along(at.x, at.z) : me - T.from;
  Object.assign(G, { on: true, k, t: 0, front: a, end: Math.max(me, a) + T.from + T.over[0] + T.over[1] + T.settle });
  G.n++;
  const L = T.leaves, r = G.rand, c = across(o.x, o.z);
  for (const l of G.leaves) {
    const s = me + L.along[0] + r() * (L.along[1] - L.along[0]), q = c + (r() * 2 - 1) * L.across;
    l.x0 = l.x = s * WAY[0] - q * WAY[1]; l.z0 = l.z = s * WAY[1] + q * WAY[0];
    l.len = L.len[0] + r() * (L.len[1] - L.len[0]); l.for = L.for[0] + r() * (L.for[1] - L.for[0]); l.at = s + bendAt(q) + r() * T.rise;
    l.spin = r() * 6.28; l.s = 0; l.y = 0;
    l.t = indoorsAt(game, l.x0, l.z0) || indoorsAt(game, l.x0 + WAY[0] * l.len, l.z0 + WAY[1] * l.len) || s > G.end - T.settle - T.over[1] ? -2 : -1;
  }
}

export function stepGusts(game, dt) {
  const G = game.gusts, T = TUNE.gusts;
  if (!G) return;
  const d = game.daily, hour = game.day ? clockHours(game.day) : TUNE.day.start, W = T.wind[d.wind] || T.wind.breeze;
  const calm = Math.min(1, moodAt(hour, d.air, G.mood).sway), late = hour >= T.until;
  if (d.gusted && !G.sock) {
    G.sock = true;
    const a = game.world.things.find(t => t.id === 'clothes_airer');
    if (a && hour < TUNE.daily.gust.at + TUNE.daily.gust.len) start(game, T.sock, a);
  }
  G.wait -= dt * calm * calm;
  if (late) { G.on = false; G.k = 0; } else if (!G.on && G.wait <= 0) {
    start(game, (W.k[0] + G.rand() * (W.k[1] - W.k[0])) * calm);
    G.wait = W.every[0] + G.rand() * (W.every[1] - W.every[0]);
  }
  if (G.on) {
    G.t += dt; G.front += T.speed * dt;
    if (G.front > G.end) { G.on = false; G.k = 0; }
  }
  leaves(G, dt);
  blownOn(game, game.owner); blownOn(game, game.dog);
}
function blownOn(game, who) { who.breeze = game.gusts.on && !indoorsAt(game, who.x, who.z) ? gustAt(game.gusts, who.x, who.z) : 0; }

function leaves(G, dt) {
  const L = TUNE.gusts.leaves;
  for (const l of G.leaves) {
    if (l.t === -2) continue;
    if (l.t < 0) { if (!G.on || G.front < l.at) continue; l.t = 0; }
    l.t += dt;
    const u = Math.min(1, l.t / l.for), e = 1 - (1 - u) * (1 - u), lie = l.t - l.for - L.lie;
    l.x = l.x0 + WAY[0] * l.len * e; l.z = l.z0 + WAY[1] * l.len * e;
    l.y = L.up * 4 * u * (1 - u) * (0.75 + 0.25 * Math.sin(l.t * 9 + l.spin));
    if (u < 1) l.spin += L.spin * dt * (1 - 0.6 * u);
    l.s = lie > 0 ? Math.max(0, 1 - lie / 0.6) : Math.min(1, l.t / 0.15);
    if (lie > 0.6) l.t = -2;
  }
}

export function gustHook(game, spec) {
  const G = game.gusts;
  if (!G || spec === null || spec === undefined) return;
  if (spec === 'none') { Object.assign(G, { on: false, k: 0, wait: 1e9 }); return; }
  const [d, k] = String(spec).split(':').map(Number), o = game.owner;
  if (!Number.isFinite(d)) return;
  start(game, Number.isFinite(k) ? k : TUNE.gusts.wind.breeze.k[1]);
  const to = along(o.x, o.z) + d, dt = 1 / 60;
  while (G.on && G.front < to) stepGusts(game, dt);
}
