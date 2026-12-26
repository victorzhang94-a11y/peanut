import { dateRand } from './parkwalk.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { inRect } from './geom.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const EPS = 1e-9;
const smooth = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export function showerOf(date) {
  const S = TUNE.shower, r = dateRand(date, 'shower');
  if (r() >= S.days) return null;
  const at = S.window[0] + r() * (S.window[1] - S.window[0]), len = S.len[0] + r() * (S.len[1] - S.len[0]);
  return { at, len };
}

export function rainAt(s, hour) {
  if (!s || hour <= s.at || hour >= s.at + s.len) return 0;
  const ramp = Math.min(TUNE.shower.ramp, s.len / 2);
  return Math.min(smooth((hour - s.at) / ramp), smooth((s.at + s.len - hour) / ramp));
}

export function wetAt(s, hour) {
  if (!s || hour <= s.at) return 0;
  const S = TUNE.shower, end = s.at + s.len;
  if (hour <= end) return Math.min(1, (hour - s.at) / S.wetUp);
  return Math.min(1, s.len / S.wetUp) * Math.max(0, 1 - (hour - end) / S.dryFor);
}

const hourOf = game => (game.day ? clockHours(game.day) : TUNE.day.start);
export const rainK = game => (game.shower ? game.shower.rain : 0);
export const groundWet = game => (game.shower ? game.shower.wet : 0);
export const puddlesNow = game => (game.shower ? game.shower.puddles.filter(q => q.k > 0) : []);

export function createShower(game, forced = false) {
  const d = game.daily;
  if (!game.parkChaosOn || !d || !d.shower || (d.twist === 'hot' && !forced)) return null;
  return { at: d.shower.at, len: d.shower.len, rain: 0, wet: 0, on: false, done: false, paws: false, touched: null, puddles: puddleSpots(game) };
}

function puddleSpots(game) {
  const P = TUNE.shower.puddles, w = game.world, st = w.street, r = dateRand(game.date, 'puddles'), out = [];
  const fp = st.footpath, areas = {
    front_yard: w.rooms.front_yard, rear_yard: w.rooms.rear_yard, driveway: w.rooms.driveway,
    footpath: fp ? [P.footpath[0], fp[1], P.footpath[1], fp[3]] : null, park: P.park,
  };
  const solids = game.fixed || [];
  for (const name of Object.keys(P.n)) {
    const a = areas[name];
    if (!a) continue;
    for (let i = 0; i < P.n[name]; i++) {
      const rad = P.r[0] + r() * (P.r[1] - P.r[0]), m = rad + P.clear;
      for (let k = 0; k < P.tries; k++) {
        const x = a[0] + m + r() * Math.max(0, a[2] - a[0] - 2 * m), z = a[1] + m + r() * Math.max(0, a[3] - a[1] - 2 * m);
        if (solids.some(q => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m)) continue;
        if (out.some(q => Math.hypot(q.x - x, q.z - z) < q.r + rad + P.clear)) continue;
        out.push({ x, z, r: rad, k: 0 });
        break;
      }
    }
  }
  return out;
}

function covered(game, x, z) {
  for (let i = 0; i < game.places.length; i++) {
    const [id, r] = game.places[i];
    if (inRect(x, z, r)) return game.inside.has(id) || TUNE.shower.cover.includes(id);
  }
  return false;
}
const indoorsAt = (game, x, z) => {
  for (let i = 0; i < game.places.length; i++) if (inRect(x, z, game.places[i][1])) return game.inside.has(game.places[i][0]);
  return false;
};

export function stepShower(game, dt) {
  const S = game.shower;
  if (!S) return;
  const T = TUNE.shower, h = hourOf(game), s = S;
  S.rain = rainAt(s, h); S.wet = wetAt(s, h);
  if (S.rain > 0 && !S.on && !S.done) { S.on = true; game.events.push('rain:start'); }
  else if (S.rain <= 0 && S.on) { S.on = false; S.done = true; game.events.push('rain:stop'); }
  else if (S.rain <= 0 && !S.on && h >= s.at + s.len) S.done = true;
  const k = S.wet <= T.puddleAt ? 0 : Math.min(1, (S.wet - T.puddleAt) / (1 - T.puddleAt));
  for (let i = 0; i < S.puddles.length; i++) S.puddles[i].k = k;
  splashable(game, S, k > 0);
  const d = game.dog;
  if (!d || !game.day || game.day.ended) return;
  if (S.rain >= T.wetAt - EPS && !covered(game, d.x, d.z)) {
    if (!d.wet && game.asPeanut && game.asPeanut.chaos) game.asPeanut.chaos.wetCoat = TUNE.asPeanut.uproar.wreck.wetFor;
    d.wet = true; d.dryT = 0;
  }
  const inside = indoorsAt(game, d.x, d.z);
  if (!inside && S.wet >= T.muddyAt - EPS && !covered(game, d.x, d.z)) S.paws = true;
  else if (inside && S.paws) {
    S.paws = false;
    const P = game.asPeanut, G = game.garden;
    if (P && d.player && G) { P.sandy = Math.max(P.sandy, TUNE.garden.prints); G.mud = Math.max(G.mud, TUNE.garden.prints); }
  }
}

function splashable(game, S, out) {
  const list = game.touch && Array.isArray(game.touch.puddles) ? game.touch.puddles : null;
  if (!list || out === !!S.touched) return;
  if (out) S.touched = S.puddles.map(q => { const t = { x: q.x, z: q.z, r: q.r }; list.push(t); return t; });
  else { for (const t of S.touched) { const i = list.indexOf(t); if (i >= 0) list.splice(i, 1); } S.touched = null; }
}

export function showerHook(game, spec) {
  if (!spec || !game.daily) return;
  if (spec === 'none') { game.daily.shower = null; game.shower = null; return; }
  const h = hourOf(game), T = TUNE.shower;
  let s = game.daily.shower || { at: 13, len: (T.len[0] + T.len[1]) / 2 };
  if (spec === 'now') s = { at: h - T.wetUp - T.ramp, len: Math.max(s.len, 2 * (T.wetUp + T.ramp)) };
  else if (spec === 'after') s = { at: h - T.len[1] - 0.05, len: T.len[1] };
  game.daily.shower = s;
  game.shower = createShower(game, true);
  if (game.shower && spec !== 'on') stepShower(game, 0);
}
