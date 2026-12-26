import { TUNE } from './tune.js?v=dc17f8a';
import { FAR, lapAt } from './farstreet.js?v=dc17f8a';
import { FAR_WORDS } from './farwords.js?v=dc17f8a';
import { alone, sayable, once, fresh } from './withher.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { easeAngle } from './ease.js?v=dc17f8a';
import { said } from './quiet.js?v=dc17f8a';
import { inRect } from './geom.js?v=dc17f8a';
import { createFarCar, stepFarCar } from './farcar.js?v=dc17f8a';

const EPS = 1e-9, T = () => TUNE.farStreet, P = () => TUNE.farStreet.people;
const inHours = (h, r) => h >= r[0] - EPS && h < r[1] - EPS;
const hourOf = game => (game.day ? clockHours(game.day) : TUNE.day.start);
const any = (h, list) => list.some(r => inHours(h, r));

const WATCH = { x: 21.9, z: -63.5, face: [22.7, -64.6] }, TWO = { x: 12.9, z: -60, face: [12.2, -57] };
const END = [-16.6, -57.7], LOOK = { x: -12.9, z: -59, face: [-12, -66] };

export function farPeople(game, createPerson) {
  const X = P(), z = (FAR.foot[1] + FAR.foot[3]) / 2, x0 = FAR.foot[0] + 1.3, x1 = FAR.foot[2] - 1.2;
  const mk = def => { const p = createPerson({ kind: 'passer', ...def }); p.apart = true; p.carry = null; return p; };
  const stand = (id, look, at, dress) => { const p = mk({ id, kind: 'neighbour', look, x: at.x, z: at.z, spot: { x: at.x, z: at.z, face: at.face } }); p.pause = true; p.dress = dress; p.heading = Math.atan2(at.face[0] - at.x, at.face[1] - at.z); return p; };
  const stroll = (id, look, dress, from, to, lane) => { const p = mk({ id, look, x: from, z: z + lane, path: [[from, z + lane], [to, z + lane]] }); p.speed = X.strollSpeed; p.dress = dress; p.heading = to > from ? Math.PI / 2 : -Math.PI / 2; return p; };
  const watch = stand('far:watch', 'minder', WATCH, { top: '#c9783f' }), two = stand('far:two', 'parent', TWO, { top: '#6d8a9c' });
  const tradie = mk({ id: 'far:tradie', look: 'tradie', x: END[0], z: END[1] }), A = stroll('far:walkA', 'walker1', { top: '#8a5a3c' }, x1, x0, 0.2), B = stroll('far:walkB', 'parent2', { top: '#d9b23c' }, x0, x1, -0.2);
  tradie.pause = true;
  watch.due = g => inHours(hourOf(g), X.watch);
  two.due = () => false;
  tradie.due = g => any(hourOf(g), X.tradie) && !(g.far.job.phase === 'off' && g.far.t < g.far.job.next);
  A.due = g => inHours(hourOf(g), X.walkA);
  B.due = g => inHours(hourOf(g), X.walkB);
  const r = dateRand(game.date, 'far:lot'), H = T().lot.hours;
  game.far = { t: 0, quietT: 0, last: new Map(), n: {}, met: new Set(), hoseT: 0, hosing: false, idleT: 0, idle: 0, job: { phase: 'due', t: 0, next: 0, i: 0 }, bath: false,
    lotAt: H[0] + r() * (H[1] - H[0]), lotI: Math.floor(r() * FAR_WORDS.lot.length), lot: false, car: createFarCar(game), watch, two, tradie, walkers: [A, B] };
  return [watch, two, tradie, A, B];
}

const WHO = { b: null, d: Infinity };
function nearest(game, p) {
  const o = game.owner, d = game.dog, a = Math.hypot(o.x - p.x, o.z - p.z), b = Math.hypot(d.x - p.x, d.z - p.z);
  WHO.b = b < a ? d : o; WHO.d = Math.min(a, b);
  return WHO;
}
function say(game, F, p, key, i = null, from = P().say) {
  if (!game.chatter || said(game) || game.asking || game.fading || !game.cast.includes(p) || F.quietT > 0) return false;
  if (F.t - (F.last.get(p) ?? -Infinity) < P().again && i === null || nearest(game, p).d > from) return false;
  const list = FAR_WORDS[key], n = F.n[key] || 0, from0 = i ?? (Math.floor(dateRand(game.date, 'far:' + key)() * list.length) + n) % list.length;
  let k = from0;
  if (i === null) for (let j = 0; j < list.length && !fresh(game, list[k]); j++) k = (from0 + j + 1) % list.length;
  if (!once(game, list[k])) return false;
  F.n[key] = n + 1; F.last.set(p, F.t); F.quietT = P().rest;
  game.talk = { who: p.id, role: 'far', text: list[k], t: TUNE.talk.for, p };
  game.events.push('talk:far');
  return true;
}
const turn = (p, x, z, dt) => { p.heading = easeAngle(p.heading, Math.atan2(x - p.x, z - p.z), TUNE.people.turn, dt); };

export function stepFar(game, dt) {
  const F = game.far;
  if (!F || !game.day || game.day.ended) return;
  F.t += dt; F.quietT -= dt;
  watch(game, F, dt); two(game, F, dt); tradie(game, F, dt);
  for (const p of F.walkers) if (game.cast.includes(p) && !F.met.has(p) && say(game, F, p, 'walk', 0, 4)) F.met.add(p);
  bath(game, F);
  stepFarCar(game, dt);
}

function watch(game, F, dt) {
  const p = F.watch, X = P();
  F.hosing = false;
  if (!game.cast.includes(p)) return;
  const w = nearest(game, p);
  if (w.d <= X.near) {
    if (p.cue && p.cue.kind === 'hose') p.cue.kind = '';
    F.hoseT = 1.5;
    turn(p, w.b.x, w.b.z, dt);
    if (!F.alone && alone(game)) F.alone = say(game, F, p, 'alone', 0); else say(game, F, p, 'watch');
    return;
  }
  turn(p, WATCH.face[0], WATCH.face[1], dt);
  if ((F.hoseT -= dt) <= 0) { F.hoseT = X.hose; cue(p, 'hose', X.hose); }
  F.hosing = !!p.cue && p.cue.kind === 'hose';
}

const HOSE = { x: 0, z: 0, tx: 0, tz: 0 };
export function farHose(game) {
  const F = game.far;
  if (!F || !F.hosing || !game.cast.includes(F.watch)) return null;
  const p = F.watch;
  HOSE.x = p.x; HOSE.z = p.z; HOSE.tx = WATCH.face[0]; HOSE.tz = WATCH.face[1];
  return HOSE;
}

const IDLE = ['checkPhone', 'armsUp', 'fidget'];
function two(game, F, dt) {
  const p = F.two;
  if (!game.cast.includes(p)) return;
  const w = nearest(game, p), near = w.d <= P().near;
  if (!near) { F.met.delete(p); turn(p, TWO.face[0], TWO.face[1], dt); } else turn(p, w.b.x, w.b.z, dt);
  if (near && !F.met.has(p)) { F.met.add(p); cue(p, 'wave', 1.6); }
  if (near) say(game, F, p, 'two', hourOf(game) < 12 ? null : 1);
  if ((F.idleT -= dt) <= 0 && !near) { F.idleT = 11; cue(p, IDLE[F.idle++ % IDLE.length]); }
}

const SHAKES = ['hips', 'headShake', 'hips'];
function tradie(game, F, dt) {
  const p = F.tradie, J = F.job, X = P();
  if (!game.cast.includes(p)) {
    if (J.phase !== 'due' && F.t >= J.next) { J.phase = 'due'; p.x = END[0]; p.z = END[1]; p.goal = null; p.pause = true; }
    return;
  }
  const to = (x, z, face) => { p.pause = false; p.goal = { x, z, speed: TUNE.people.walk, stop: 0, face: face || null }; };
  if (J.phase === 'due') { J.phase = 'come'; to(LOOK.x, LOOK.z, LOOK.face); }
  if (J.phase === 'come' && Math.hypot(p.x - LOOK.x, p.z - LOOK.z) < 0.35) { J.phase = 'look'; J.t = 0; J.i = -1; J.told = false; p.goal = null; p.pause = true; }
  if (J.phase === 'look') {
    turn(p, LOOK.face[0], LOOK.face[1], dt);
    J.t += dt;
    const i = Math.floor(J.t / (X.look / SHAKES.length));
    if (i !== J.i && i < SHAKES.length) { J.i = i; cue(p, SHAKES[i], X.look / SHAKES.length); }
    if (!J.told && J.t > 1.5) J.told = say(game, F, p, 'tradie', 0);
    if (J.t >= X.look) { J.phase = 'go'; J.bye = false; to(...END); }
  }
  if (J.phase === 'go') {
    if (!J.bye) { if (F.quietT > 0 && J.told) F.quietT = Math.min(F.quietT, 0.4); J.bye = say(game, F, p, 'tradie', 1); }
    if (Math.hypot(p.x - END[0], p.z - END[1]) < 0.35) { J.phase = 'off'; J.next = F.t + X.every; p.goal = null; p.pause = true; cue(p, 'phone', X.every); }
  }
  if (J.phase === 'off' && F.t >= J.next) J.phase = 'due';
}

function bath(game, F) {
  const A = game.asPeanut, w = !F.bath && A && A.chaos && A.chaos.wrecks.find(q => q.id === 'farBath');
  if (!w || game.thought || !(w.done || (game.dog.drinking && lapAt(game.dog.x, game.dog.z)))) return;
  F.bath = true;
  game.thought = { text: FAR_WORDS.her.bath, t: T().thought };
}

const TELLS = new Set(['walker', 'parent', 'bench', 'retiree']);
export function farDay(game) {
  const F = game.far;
  if (F && F.car.on && Math.min(game.owner.z, game.dog.z) > T().look.z[0] + 6) F.car.on = false;
  if (!F || F.lot || !game.day || game.day.ended || !game.chatter || hourOf(game) < F.lotAt || game.indoors) return;
  if (said(game) || game.asking || game.fading) return;
  const me = game.asPeanut ? game.dog : game.owner, N = T().lot.near;
  if (!inRect(me.x, me.z, game.street.park)) return;
  let p = null, bd = N;
  for (let i = 0; i < game.cast.length; i++) {
    const c = game.cast[i], g = Math.hypot(c.x - me.x, c.z - me.z);
    if (!TELLS.has(c.kind) || g > bd || c.downT > 0 || c.stunT > 0 || c.leaving || c.robbed || c.riding || c.exit || c.look === 'jogger' || c.id.startsWith('far:')) continue;
    p = c; bd = g;
  }
  if (!p) return;
  F.lot = true;
  game.talk = { who: p.id, role: 'far', text: FAR_WORDS.lot[F.lotI], t: TUNE.talk.for, p };
  game.events.push('talk:far');
}
