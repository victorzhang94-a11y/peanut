import { TUNE } from './tune.js?v=49f6089';
import { FAR } from './farstreet.js?v=49f6089';
import { dateRand } from './parkwalk.js?v=49f6089';
import { seenAt } from './cammath.js?v=49f6089';

const C = () => TUNE.farStreet.car, STEP = 0.1, TAU = 2 * Math.PI;
const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };

let WAY = null;
function way() {
  if (WAY) return WAY;
  const T = C(), D = Math.PI / 180, end = 20;
  const KEY = [[T.from, T.in, 0], [end, T.in, 0], [23.5, -53.9, -70 * D], [23.4, -52.78, -124 * D, true], [18.6, -54, -180 * D], [12.4, T.out, -180 * D], [T.from, T.out, -180 * D]];
  const pts = [], stops = [];
  for (let k = 1; k < KEY.length; k++) {
    const [ax, az, ah] = KEY[k - 1], [bx, bz, bh, back] = KEY[k], d = Math.hypot(bx - ax, bz - az), g = back ? -1 : 1, n = Math.max(2, Math.ceil(d / STEP));
    for (let i = k === 1 ? 0 : 1; i <= n; i++) {
      const u = i / n, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = -2 * u3 + 3 * u2, h3 = u3 - u2, m = d * g;
      const x = h0 * ax + h1 * m * Math.cos(ah) + h2 * bx + h3 * m * Math.cos(bh), z = h0 * az + h1 * m * Math.sin(ah) + h2 * bz + h3 * m * Math.sin(bh);
      const k0 = 6 * u2 - 6 * u, k1 = 3 * u2 - 4 * u + 1, k3 = 3 * u2 - 2 * u, tx = k0 * (ax - bx) + m * (k1 * Math.cos(ah) + k3 * Math.cos(bh)), tz = k0 * (az - bz) + m * (k1 * Math.sin(ah) + k3 * Math.sin(bh));
      pts.push([x, z, Math.atan2(tz * g, tx * g), k >= 2 && k <= 5]);
    }
    stops.push(pts.length - 1);
  }
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const half = T.size[0] / 2, at = (x, from, to) => { let b = from; for (let i = from; i <= to; i++) if (Math.abs(pts[i][0] - x) < Math.abs(pts[b][0] - x)) b = i; return s[b]; }, last = pts.length - 1, B = FAR.boom;
  return (WAY = { pts, s, len: s[last], end: s[stops[0]], turns: [s[stops[1]], s[stops[2]]], gates: [[at(B[0] - half - 1.7, 0, stops[0]), at(B[2] + half + 0.5, 0, stops[0])], [at(B[2] + half + 1.7, stops[4], last), at(B[0] - half - 0.5, stops[4], last)]] });
}
const POSE = { x: 0, z: 0, h: 0, slow: false };
function pose(s, out = POSE) {
  const W = way(), S = W.s;
  let lo = 0, hi = S.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
  const a = W.pts[lo], b = W.pts[hi], u = Math.min(1, Math.max(0, (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo])));
  out.x = a[0] + (b[0] - a[0]) * u; out.z = a[1] + (b[1] - a[1]) * u; out.h = a[2] + wrap(b[2] - a[2]) * u; out.slow = a[3];
  return out;
}

const rand = (game, what, n) => dateRand(game.date, `far:car:${what}:${n}`)();
const pick = (r, [a, b]) => a + (b - a) * r;
export function createFarCar(game) {
  return { on: false, x: 0, z: 0, heading: 0, v: 0, braking: false, colour: 0, boom: 0, n: 0, next: pick(rand(game, 'next', 0), C().first), s: 0, stay: 0, turned: 0, hold: null, what: '' };
}
export function startFarCar(game, stay = rand(game, 'stay', game.far.car.n) < C().stayOdds) {
  const c = game.far.car, n = c.n++;
  Object.assign(c, { on: true, hold: null, what: '', s: 0, v: C().speed, turned: 0, stay: stay ? pick(rand(game, 'for', n), C().stay) : 0, colour: Math.floor(rand(game, 'colour', n) * TUNE.cars.colours.length), braking: false, next: pick(rand(game, 'next', n + 1), C().every) });
  set(c);
  return c;
}
const along = x => { const W = way(); let i = 0; while (i < W.pts.length - 1 && W.pts[i][0] < x) i++; return W.s[i]; };
export function callFarCar(game, x, what) {
  const c = game.far.car;
  if (c.on || !hidden(game, C().from, C().in)) return false;
  own(game, x, what);
  return true;
}
export function parkFarCar(game, x, what) {
  const c = own(game, x, what);
  Object.assign(c, { s: c.hold, v: 0 });
  set(c);
}
function own(game, x, what) {
  const c = game.far.car, { n, next } = c;
  return Object.assign(startFarCar(game, false), { hold: along(x), what, n, next, colour: what === 'police' ? 0 : 1 + Math.floor(rand(game, 'mate', Math.floor(game.far.t)) * (TUNE.cars.colours.length - 1)) });
}
export const carThere = c => c.on && c.hold !== null && c.v === 0 && c.s > c.hold - 0.15;
export function farCarHook(game, v) {
  const x = Number(v), W = way(), c = v !== null && v !== '' && Number.isFinite(x) && game.far && startFarCar(game, false), out = x > 100;
  if (!c) return;
  c.s = W.s[W.pts.findIndex((p, i) => (out ? W.s[i] > W.turns[1] && p[0] <= x - 100 : p[0] >= x))]; c.turned = out ? 2 : 0;
  set(c);
}
function set(c) { pose(c.s); c.x = POSE.x; c.z = POSE.z; c.heading = wrap(POSE.h); }

export function carBox(c, long = C().size[0] / 2, wide = C().size[1] / 2) {
  const k = Math.cos(c.heading), s = Math.sin(c.heading);
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [c.x + k * a * long - s * b * wide, c.z + s * a * long + k * b * wide]);
}
const hidden = (game, x, z) => {
  const v = game.view, o = game.owner, d = game.dog, far = Math.min(Math.hypot(o.x - x, o.z - z), Math.hypot(d.x - x, d.z - z));
  return far > 30 && (!v || !Number.isFinite(v.x) || ((v.aspect || 0) > 1 ? far > 44 : !seenAt(v, x, z)));
};
const about = game => Math.min(game.owner.z, game.dog.z) < TUNE.farStreet.look.z[1];

function blocked(game, P) {
  const T = C(), a = T.size[0] / 2 + 0.12, b = T.size[1] / 2 + 0.3, k = Math.cos(P.h), s = Math.sin(P.h), all = game.bodies;
  for (let i = 0; i < all.length; i++) {
    const q = all[i], dx = q.x - P.x, dz = q.z - P.z, r = q.r || TUNE.body.r;
    if (Math.abs(dx) < 4 && Math.abs(dz) < 4 && Math.abs(dx * k + dz * s) < a + r && Math.abs(-dx * s + dz * k) < b + r) return true;
  }
  return false;
}
function keepOut(game, c) {
  const T = C(), k = Math.cos(c.heading), s = Math.sin(c.heading), all = game.bodies;
  for (let i = 0; i < all.length; i++) {
    const q = all[i], r = q.r || TUNE.body.r, dx = q.x - c.x, dz = q.z - c.z, a = dx * k + dz * s, b = -dx * s + dz * k, A = T.size[0] / 2 + r, B = T.size[1] / 2 + r;
    if (Math.abs(a) >= A || Math.abs(b) >= B || q.inBed) continue;
    const pa = A - Math.abs(a), pb = B - Math.abs(b), na = pa < pb ? Math.sign(a || 1) * A : a, nb = pa < pb ? b : Math.sign(b || 1) * B;
    q.x = c.x + k * na - s * nb; q.z = c.z + s * na + k * nb;
  }
}

export function stepFarCar(game, dt) {
  const c = game.far.car, T = C(), W = way();
  if (!c.on) {
    c.boom = Math.max(0, c.boom - dt / T.boom.for);
    if (!about(game) || (c.next -= dt) > 0) return;
    if (!hidden(game, T.from, T.in)) return;
    startFarCar(game);
    return;
  }
  c.next -= dt;
  const g = W.gates.find(q => c.s >= q[0] - 6 && c.s < q[1]), B = FAR.boom, bx = (B[0] + B[2]) / 2, bz = (B[1] + B[3]) / 2;
  const clear = !game.bodies.some(q => Math.abs(q.x - bx) < T.boom.clear && Math.abs(q.z - bz) < (B[3] - B[1]) / 2 + 1), under = !!g && c.s > g[0] + 0.05;
  c.boom = Math.min(1, Math.max(0, c.boom + (g && (clear || under) ? dt : -dt) / T.boom.for));
  let room = Infinity, stop = false;
  const till = s => { if (s - c.s < room) room = Math.max(0, s - c.s); };
  if (c.stay > 0) till(W.end);
  if (c.hold !== null) till(c.hold);
  for (let i = c.turned; i < W.turns.length; i++) { till(W.turns[i]); break; }
  if (g && c.boom < 1 && !under) till(g[0]);
  till(W.len);
  const look = c.v * c.v / (2 * T.brake) + T.gap + 0.4;
  for (let d = 0; d <= look; d += 0.25) if (blocked(game, pose(Math.min(W.len, c.s + d)))) { room = Math.min(room, Math.max(0, d - T.gap)); stop = true; break; }
  const top = pose(c.s).slow || (c.s > W.end - 3 && c.s < W.end) ? T.turn : T.speed, want = Math.min(top, Math.sqrt(2 * T.brake * Math.max(0, room - 0.02)));
  const was = c.v;
  c.v = want < c.v ? Math.max(want, c.v - 2 * T.brake * dt) : Math.min(want, c.v + T.accel * dt);
  let go = Math.min(c.v * dt, room);
  if (go > 0 && blocked(game, pose(c.s + go))) go = 0;
  if (go < 1e-5) { go = 0; c.v = 0; }
  c.s += go;
  c.braking = c.v < was - 1e-6 || c.v === 0;
  set(c);
  if (c.v === 0 && !stop) {
    if (c.stay > 0 && c.s > W.end - 0.1) c.stay -= dt;
    else if (c.turned < W.turns.length && c.s > W.turns[c.turned] - 0.1) { c.turned++; c.s = Math.max(c.s, W.turns[c.turned - 1]); }
  }
  keepOut(game, c);
  if (c.s >= W.len - 0.1 && hidden(game, c.x, c.z)) { c.on = false; c.v = 0; }
}
