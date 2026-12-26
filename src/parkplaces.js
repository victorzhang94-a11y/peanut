import { clockHours } from './day.js?v=dc17f8a';
import { locked } from './checkpoint.js?v=dc17f8a';
import { inRect, los } from './geom.js?v=dc17f8a';
import { FAMILY, COURT_KID, TAP } from './parkwords.js?v=dc17f8a';
import { sayable } from './withher.js?v=dc17f8a';
import { courtBallDay } from './parkwalk.js?v=dc17f8a';
import { startCourtBall } from './parktriggers.js?v=dc17f8a';
import { kidFetch } from './people.js?v=dc17f8a';
import { setOff } from './peanut/social.js?v=dc17f8a';
import { go } from './peanut/core.js?v=dc17f8a';
import { drinkAt, tapDry } from './peanut/wants.js?v=dc17f8a';
import { dropCarry } from './peanut/outing.js?v=dc17f8a';
import { fxSlot } from './react.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const CRUMB_OUT = 0.2;
const CRUMBS = 6;
const BEG_OFF = 1;

const inHours = (game, P) => { const h = game.day ? clockHours(game.day) : -Infinity; return h >= P.hours[0] && h < P.hours[1]; };

export function createPicnic(game) {
  game.picnic = { in: inHours(game, TUNE.parkwalk.picnic), sandwich: 'table', crumbs: [], crumbT: NaN, begSaid: 0, raided: false, owe: null,
    cloth: 'table', lunch: null };
  game.courtBall = null;
  return game.picnic;
}

export function stepPicnic(game, dt) {
  const P = game.picnic, B = TUNE.parkwalk.picnic;
  if (!P || !game.day) return;
  const now = inHours(game, B);
  if (now !== P.in) {
    P.in = now;
    game.events.push(now ? 'picnic:in' : 'picnic:out');
    if (!now) { P.crumbs.length = 0; P.crumbT = NaN; }
  }
  if (P.owe != null && !(game.msg.left > 0)) { const i = P.owe; familySays(game, i); P.owe = THEN[i] ?? null; }
  crumbs(game, P, B, dt);
}

function crumbs(game, P, B, dt) {
  const d = game.dog, o = game.owner, w = game.walk, gap = tableGap(game, d.x, d.z);
  if (gap > B.beg + BEG_OFF) P.begSaid = 0;
  if (d.player) gulp(game, P, d);
  if (!game.agendaOn || !P.in || !w || locked(game) || !(gap <= B.beg)) { P.crumbT = NaN; return; }
  if (!Number.isFinite(P.crumbT)) P.crumbT = every(B, w.rand);
  if ((P.crumbT -= dt) > 1e-9) return;
  P.crumbT = every(B, w.rand);
  const [x, z] = tableEdge(game, d.x, d.z, CRUMB_OUT), c = { x, z };
  P.crumbs.push(c);
  if (P.crumbs.length > CRUMBS) P.crumbs.shift();
  game.events.push('picnic:crumb');
  if (!(P.begSaid & 2)) { P.begSaid |= 2; familySays(game, 1); }
  if (d.state === 'beg' && !d.target && (!d.onLead || Math.hypot(x - o.x, z - o.z) <= TUNE.leadLength)) d.target = c;
}
function gulp(game, P, d) {
  const reach = TUNE.asPeanut.walk.crumbReach + 1e-9;
  for (let i = P.crumbs.length - 1; i >= 0; i--) {
    const c = P.crumbs[i];
    if (Math.hypot(c.x - d.x, c.z - d.z) > reach) continue;
    P.crumbs.splice(i, 1);
    if (d.target === c) d.target = null;
    game.events.push('picnic:gulp');
  }
}
const every = (B, rand) => B.crumbEvery[0] + rand() * (B.crumbEvery[1] - B.crumbEvery[0]);

export function tableGap(game, x, z) {
  const t = game.lay.shelter.table;
  return Math.hypot(Math.max(t[0] - x, 0, x - t[2]), Math.max(t[1] - z, 0, z - t[3]));
}

export function tableEdge(game, x, z, m = 0, out = [0, 0]) {
  const t = game.lay.shelter.table, ex = Math.min(t[2], Math.max(t[0], x)), ez = Math.min(t[3], Math.max(t[1], z));
  const g = Math.hypot(x - ex, z - ez), k = g > 1e-6 ? Math.min(m, g) / g : 0;
  out[0] = ex + (x - ex) * k; out[1] = ez + (z - ez) * k;
  return out;
}

export function familySays(game, i) {
  if (!sayable(game, FAMILY[i])) return;
  game.msg.text = FAMILY[i];
  game.msg.left = TUNE.game.msgSeconds;
}


const OUR_LUNCH = 4, HER_NAME = 5;
const THEN = { [OUR_LUNCH]: HER_NAME };
const GOLD = 0.618034, TURN = 2.39996;
export function clothPulled(game, x, z) {
  const P = game.picnic, W = TUNE.asPeanut.uproar.wreck, fell = !P.lunch;
  P.cloth = 'pulled';
  if (fell) {
    const [lx, lz] = P.lunch = tableEdge(game, x, z, W.lunchOut);
    if (P.sandwich === 'table') P.sandwich = 'ground';
    for (let i = 0; game.fx && i < W.lunchCrumbs; i++) {
      const s = fxSlot(game.fx, 'crumbs'), a = i * TURN, r = W.crumbR[0] + (W.crumbR[1] - W.crumbR[0]) * ((i * GOLD) % 1);
      s.on = true; s.t = 0; s.k = i % 3; s.x = lx + Math.sin(a) * r; s.z = lz + Math.cos(a) * r;
    }
  }
  const first = fell ? OUR_LUNCH : HER_NAME;
  familySays(game, first);
  P.owe = THEN[first] ?? null;
}


const CAN = new Set(['follow', 'roam', 'plant', 'sniff', 'eat', 'lookback', 'greet', 'beg']);
const ROLL = 2;
const MIN_ROLL = 2;
const NOSE_AT = 0.3;
const NOSED = [1, 2];
const PICK = 0.6;
const STILL_V = 0.3;
const BACK = 0.5;
const FETCH_FOR = 40;

export function courtAbout(game, dt) {
  if (courtDue(game)) courtLoose(game);
  const b = game.courtBall;
  if (b && b.state !== 'gone') ballAbout(game, b, dt);
}

const courtMid = game => { const r = game.lay.court.rect; return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; };
const inPark = (game, q) => !!game.street && inRect(q.x, q.z, game.street.park);
const parkKid = (game, k) => k.kind === 'kid' && !!k.grown && !k.leaving && !k.gone && inPark(game, k);

function courtDue(game) {
  const d = game.dog, w = game.walk, K = TUNE.parkwalk.court;
  if (!game.hoursOn || !w || w.courtDone || !game.day || game.day.ended || d.player || game.asPeanut || locked(game) || game.fading) return false;
  if (!courtBallDay(game.date) || !(w.parkT >= K.after - 1e-9)) return false;
  const h = clockHours(game.day);
  if (!(h >= K.hours[0] && h < K.hours[1])) return false;
  if ((game.park && game.park.on) || game.match || d.frenzy || d.peaceT > 0 || (game.ladder && game.ladder.chase) || game.bench) return false;
  if (!CAN.has(d.state) || !inPark(game, d)) return false;
  const [cx, cz] = courtMid(game);
  return Math.hypot(d.x - cx, d.z - cz) <= K.near && game.cast.some(k => parkKid(game, k));
}

function courtLoose(game) {
  const d = game.dog, K = TUNE.parkwalk.court, [cx, cz] = courtMid(game), dx = d.x - cx, dz = d.z - cz, l = Math.hypot(dx, dz);
  const run = l - K.short;
  if (run < MIN_ROLL) return;
  const ux = dx / l, uz = dz / l;
  if (!los(cx, cz, cx + ux * run, cz + uz * run, game.solidRects || [])) return;
  const v = Math.sqrt(2 * ROLL * run);
  game.walk.courtDone = true;
  const b = game.courtBall = { x: cx, z: cz, vx: ux * v, vz: uz * v, state: 'loose', kid: null, t: 0, went: false, nosed: false,
    from: null, fetchT: 0 };
  game.events.push('court:loose');
  if (d.onLead) startCourtBall(game);
  else { setOff(d, game, b); b.went = true; }
}

function ballAbout(game, b, dt) {
  const d = game.dog;
  b.t += dt;
  if (!game.day || clockHours(game.day) >= TUNE.parkwalk.court.hours[1] || !inPark(game, d)) return away(game, b);
  if (b.state === 'kid') return carried(game, b);
  roll(game, b, dt);
  nose(game, b);
  if ((b.fetchT += dt) > FETCH_FOR) return away(game, b);
  fetch(game, b);
}

function roll(game, b, dt) {
  const v = Math.hypot(b.vx, b.vz);
  if (!(v > 0)) return;
  const v1 = Math.max(0, v - ROLL * dt), m = (v + v1) / 2 * dt, ux = b.vx / v, uz = b.vz / v, x = b.x + ux * m, z = b.z + uz * m;
  if (!inRect(x, z, game.street.park) || !los(b.x, b.z, x, z, game.solidRects || [])) { b.vx = b.vz = 0; return; }
  b.x = x; b.z = z;
  b.vx = ux * v1; b.vz = uz * v1;
}

function nose(game, b) {
  const d = game.dog, r = Math.hypot(b.x - d.x, b.z - d.z), at = TUNE.park.goReach + NOSE_AT;
  if (d.rushAt === b) b.went = true;
  else if (r > at) b.went = false;
  if (!b.went || b.state !== 'loose' || r > at) return;
  b.went = false; b.nosed = true; b.state = 'nosed';
  const ux = r > 1e-6 ? (b.x - d.x) / r : Math.sin(d.heading || 0), uz = r > 1e-6 ? (b.z - d.z) / r : Math.cos(d.heading || 0);
  let m = NOSED[0] + (game.walk ? game.walk.rand() : 0.5) * (NOSED[1] - NOSED[0]);
  while (m > 0 && !(inRect(b.x + ux * m, b.z + uz * m, game.street.park) && los(b.x, b.z, b.x + ux * m, b.z + uz * m, game.solidRects || []))) m -= 0.25;
  const v = Math.sqrt(2 * ROLL * Math.max(0, m));
  b.vx = ux * v; b.vz = uz * v;
  game.events.push('court:nosed');
}

function fetch(game, b) {
  let k = b.kid;
  if (k && (!game.cast.includes(k) || k.leaving || !(k.goal && k.goal.ball))) k = b.kid = null;
  if (!k) {
    let bd = Infinity;
    for (const q of game.cast) {
      if (!parkKid(game, q) || q.phase !== 'play' || q.downT > 0 || q.stunT > 0 || (q.goal && q.goal.ball)) continue;
      const r = Math.hypot(q.x - b.x, q.z - b.z);
      if (r < bd) { bd = r; k = q; }
    }
    if (!k) return;
    b.kid = k; b.from = [k.x, k.z];
  }
  kidFetch(k, b.x, b.z);
  if (Math.hypot(k.x - b.x, k.z - b.z) > PICK || Math.hypot(b.vx, b.vz) > STILL_V) return;
  b.state = 'kid'; b.vx = b.vz = 0;
  kidFetch(k, b.from[0], b.from[1], true);
  game.msg.text = COURT_KID[b.nosed && sayable(game, COURT_KID[1], k) ? 1 : 0];
  game.msg.left = TUNE.game.msgSeconds;
  game.events.push('court:back');
}

function carried(game, b) {
  const k = b.kid;
  if (!k || !game.cast.includes(k) || !(k.goal && k.goal.ball && k.goal.back)) return away(game, b);
  b.x = k.x; b.z = k.z;
  if (Math.hypot(k.x - k.goal.x, k.z - k.goal.z) <= BACK) away(game, b);
}

function away(game, b) {
  const k = b.kid, d = game.dog;
  if (k && k.goal && k.goal.ball) k.goal = null;
  if (d.rushAt === b) d.rushAt = null;
  b.state = 'gone'; b.kid = null; b.vx = b.vz = 0; b.went = false;
}


const LAP_END = 1;
const LOOPS = new WeakMap(), ON = { s: 0, g: 0 };
function loopsOf(lay) {
  let L = LOOPS.get(lay);
  if (!L) {
    L = lay.loops.map(pts => {
      const at = [0];
      for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { pts, at, len: at[at.length - 1] };
    });
    LOOPS.set(lay, L);
  }
  return L;
}
function onLoop(l, x, z) {
  const p = l.pts;
  ON.g = Infinity; ON.s = 0;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], vx = p[i][0] - ax, vz = p[i][1] - az, l2 = vx * vx + vz * vz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2)) : 0, g = Math.hypot(ax + vx * t - x, az + vz * t - z);
    if (g < ON.g) { ON.g = g; ON.s = l.at[i - 1] + t * (l.at[i] - l.at[i - 1]); }
  }
  return ON;
}

export function lapAbout(game, dt) {
  const w = game.walk, d = game.dog, L = TUNE.parkwalk.lap;
  if (!w) return;
  if (!game.agendaOn || d.player || d.frenzy || game.asPeanut || !game.day || game.day.ended || locked(game) || (game.ladder && game.ladder.chase) ||
    !game.lay || !game.lay.loops || !inPark(game, d)) { w.lap = null; return; }
  const loops = loopsOf(game.lay);
  let li = -1, s = 0, g = Infinity;
  for (let i = 0; i < loops.length; i++) { const at = onLoop(loops[i], d.x, d.z); if (at.g < g) { g = at.g; s = at.s; li = i; } }
  if (!(g <= L.off)) { w.lap = null; return; }
  const len = loops[li].len, end = s <= LAP_END ? 0 : s >= len - LAP_END ? 1 : -1;
  let lap = w.lap;
  if (!lap || lap.loop !== li) lap = w.lap = { loop: li, s0: s, t: 0 };
  else lap.t += dt;
  if (end < 0) return;
  const from = lap.s0 <= LAP_END ? 0 : lap.s0 >= len - LAP_END ? 1 : -1;
  const pace = lap.t > 0 ? Math.abs(s - lap.s0) / lap.t : 0;
  if (from >= 0 && from !== end && pace >= L.pace - 1e-9 && pace <= 2 * TUNE.dogMax) ran(game, d, L);
  lap.s0 = s; lap.t = 0;
}

function ran(game, d, L) {
  game.events.push('lap:done');
  if (game.day) game.day.stats.laps = (game.day.stats.laps || 0) + 1;
  d.zoom = Math.max(0, (d.zoom || 0) - L.calm);
  d.energy = 1;
  if (d.walkT >= 0) d.walkT = Math.max(d.walkT, TUNE.walkEnergy.fade);
  d.thirst = (d.thirst || 0) + L.thirst;
}


const TAPS = new Set(['follow', 'roam']);
const TAP_OFF = 1.5;
const BOWL_OFF = 0.28;
const BOWLS = new WeakMap();

export function tapBowl(lay) {
  const t = lay && lay.tap;
  if (!t) return null;
  let b = BOWLS.get(t);
  if (!b) {
    const ax = t.x - t.stand[0], az = t.z - t.stand[1], l = Math.hypot(ax, az) || 1;
    b = [t.x - az / l * BOWL_OFF, t.z + ax / l * BOWL_OFF];
    BOWLS.set(t, b);
  }
  return b;
}

export function tapWater(game, ev = game.events) {
  const d = game.dog, w = game.walk, b = tapBowl(game.lay), T = TUNE.parkwalk.tap;
  if (!w || !b) return false;
  const r = Math.hypot(d.x - b[0], d.z - b[1]);
  if (r > T.reach + TAP_OFF) w.tapped = false;
  if (!game.agendaOn || r > T.reach || d.player || d.frenzy || d.loose || !TAPS.has(d.state)) return false;
  const q = (game.parkDogs || []).find(x => x.atTap);
  if (q && d.zoom >= TUNE.parkwalk.calmBelow) return false;
  if (q && !w.hogged) hog(game, w, ev);
  else if (w.tapped) return false;
  w.tapped = true;
  dropCarry(game, d.x, d.z);
  if (d.thirst >= TUNE.wants.thirstAt || tapDry(game)) { drinkAt(d, game, b[0], b[1]); return true; }
  go(d, 'splash', game);
  ev.push('tap:splash');
  return true;
}

function hog(game, w, ev) {
  w.hogged = true;
  const n = w.hogs = (w.hogs || 0) + 1;
  const line = TAP[(n - 1) % TAP.length];
  if (sayable(game, line)) { game.msg.text = line; game.msg.left = TUNE.game.msgSeconds; }
  ev.push('tap:hog');
}
