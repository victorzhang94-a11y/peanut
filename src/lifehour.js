import { TUNE } from './tune.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { createPerson, addPerson, dropPerson, placePeople } from './people.js?v=0da81a3';
import { neighbourLayout } from './neighbours.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { overlay } from './lang.js?v=0da81a3';
import { sayable, words, once } from './withher.js?v=0da81a3';
import * as ZH from './zh/lifehour.js?v=0da81a3';

export const LIFE_WORDS_EN = {
  pram: "Oh, hello! Gentle, gentle. That's the baby.",
  wave: 'Is that Peanut? Come here, gorgeous!',
};
export const LIFE_WORDS = overlay(LIFE_WORDS_EN, ZH.LIFE_WORDS);
words('LIFE_WORDS', LIFE_WORDS_EN, LIFE_WORDS);
export const lifeLine = (game, key) => LIFE_WORDS[key];

const EPS = 1e-6, NONE = [];
const KINDS = ['jogger', 'pram', 'scooters', 'cyclist'];
const STEP_OUT = 0.35;
const CAR_SIDE = 1.2;
const WASH_AT = [1.25, -1.3];
const BUCKET = [0.15, -0.55];
const BED_IN = 0.6;
const MEET = 0.25;


function footLine(world) {
  const f = world.street.footpath, mid = (f[1] + f[3]) / 2;
  let x0 = f[0], x1 = f[2];
  for (const e of world.street.edges || []) {
    const r = e.rect;
    if (e.kind !== 'hedge' || r[1] > mid || r[3] < mid) continue;
    if (r[2] <= (f[0] + f[2]) / 2) x0 = Math.max(x0, r[2]); else x1 = Math.min(x1, r[0]);
  }
  return { x0: x0 + 0.5, x1: x1 - 0.5, z: mid + TUNE.life.lane };
}

function doorOf(lay, side) {
  const h = side === 'east' ? lay.east.house : lay.west.small.house, g = side === 'east' ? lay.bedGaps.east[0][0] : lay.bedGaps.west[0][0];
  return [(g[0] + g[1]) / 2, h[1] - STEP_OUT];
}
function carOf(lay, side) {
  const at = side === 'east' ? lay.east.car.at : lay.west.car.at, house = side === 'east' ? lay.east.house : lay.west.small.house;
  const s = Math.sign((house[0] + house[2]) / 2 - at[0]) || 1;
  return { x: at[0], z: at[1], side: [at[0] + s * CAR_SIDE, at[1]], s };
}

function createLife(game) {
  const lay = neighbourLayout(game.world), date = game.date, L = TUNE.life;
  const passes = {};
  for (const k of KINDS) passes[k] = { win: -1, next: Infinity, n: 0, on: [] };
  const bed = lay.beds.west[0];
  const nb = {
    east: { side: 'east', p: null, job: '', door: doorOf(lay, 'east'), car: carOf(lay, 'east'), was: null, left: false, home: false, done: {} },
    carport: { side: 'carport', p: null, job: '', door: doorOf(lay, 'carport'), car: carOf(lay, 'carport'), was: null, left: false, home: false, done: {},
      beds: [[bed[0] + 0.9, bed[1] - BED_IN], [bed[2] - 0.9, bed[1] - BED_IN]], bedZ: bed[1] + 0.3 },
    wash: dateRand(date, 'life:wash')() < L.nb.washOdds, waved: false, wave: null,
  };
  const wall = lay.east.wall.rect, P = L.possum;
  return {
    t: 0, at: [0, 0], passes, pram: null, nb, lay,
    foot: footLine(game.world),
    possum: { state: 'due', x: (wall[0] + wall[2]) / 2, y: lay.east.wall.h, z: wall[1] + P.along, t: 0, barks: 0, barkT: 0, heard: false },
    ducks: { on: false, at: 0, state: 'graze', t: 0, restT: 0, list: Array.from({ length: L.ducks.n }, (_, i) => ({ x: 0, z: 0, i })) },
    lizard: { state: 'due', x: TUNE.daily.surprises.spots.lizard[0], z: TUNE.daily.surprises.spots.lizard[1], t: 0, ax: 0, az: 0, seen: false },
    birds: { on: false, backT: 0, z: lay.west.slats.z, y: lay.west.slats.h },
    taichi: { on: false, people: [], t: 0 },
  };
}

const inHours = (h, hours) => h >= hours[0] - EPS && h < hours[1] - EPS;
const windowOf = (h, list) => { for (let i = 0; i < list.length; i++) if (inHours(h, list[i])) return i; return -1; };
const far = (a, x, z, r) => Math.hypot(a.x - x, a.z - z) >= r - EPS;
const unseen = (game, x, z, r = TUNE.life.unseen) => far(game.owner, x, z, r) && far(game.dog, x, z, r);
const sees = (game, a, x, z) => los(a.x, a.z, x, z, game.sightRects || NONE);
function from(L, x, z) { L.at[0] = x; L.at[1] = z; }
function say(game, p, key) {
  if (!game.chatter || (game.talk && game.talk.role !== 'funny' && game.cast.includes(game.talk.p)) || !sayable(game, LIFE_WORDS[key], p) || !once(game, LIFE_WORDS[key])) return;
  game.talk = { who: p.id, role: 'life', text: LIFE_WORDS[key], t: TUNE.talk.for, p };
  game.events.push('talk:life');
}

export function stepLife(game, dt) {
  if (!game.parkChaosOn || !game.hoursOn || !game.day || !game.dog || !game.owner) return;
  const L = game.life || (game.life = createLife(game)), hour = clockHours(game.day), d = game.dog;
  L.t += dt;
  const pull = d.lifePull || (d.lifePull = [0, 0]);
  pull[0] = 0; pull[1] = 0;
  if (game.day.ended) return;
  passers(game, L, hour, dt);
  pram(game, L, dt);
  neighbours(game, L, hour, dt);
  possum(game, L, hour, dt);
  ducks(game, L, hour, dt);
  lizard(game, L, hour, dt);
  birds(game, L, hour, dt);
  taichi(game, L, hour, dt);
}

function drawHer(game, x, z, speed) {
  const d = game.dog, pull = d.lifePull;
  if (d.player || d.frenzy || d.state === 'sleep' || !sees(game, d, x, z)) return;
  const g = Math.hypot(x - d.x, z - d.z);
  if (g < 0.3) return;
  const have = Math.hypot(pull[0], pull[1]);
  if (have > 0 && have >= speed) return;
  pull[0] = (x - d.x) / g * speed; pull[1] = (z - d.z) / g * speed;
}


function passers(game, L, hour, dt) {
  const T = TUNE.life;
  for (const kind of KINDS) {
    const K = T.passers[kind], S = L.passes[kind];
    for (const p of S.on.slice()) {
      const end = p.line && p.line[p.line.length - 1];
      if (!game.cast.includes(p)) S.on.splice(S.on.indexOf(p), 1);
      else if (!end || Math.hypot(end[0] - p.x, end[1] - p.z) <= T.end + EPS || p.dir < 0) { dropPerson(game, p); S.on.splice(S.on.indexOf(p), 1); }
    }
    if (L.pram && !S.on.includes(L.pram.p) && kind === 'pram') L.pram = null;
    const w = windowOf(hour, K.hours);
    if (w !== S.win) {
      S.win = w;
      if (w >= 0) {
        const F = T.first, r = dateRand(game.date, `life:${kind}:${w}`)();
        S.next = L.t + K.every * (F[0] + (F[1] - F[0]) * r);
      } else S.next = Infinity;
    }
    if (w < 0 || L.t < S.next - EPS || S.on.length) continue;
    S.next = startPass(game, L, kind, K, S) ? L.t + K.every : L.t + T.wait;
  }
}
const outNow = L => KINDS.reduce((n, k) => n + (L.passes[k].on.length ? 1 : 0), 0);

function startPass(game, L, kind, K, S) {
  const T = TUNE.life;
  if (outNow(L) >= T.most) return false;
  let x0, x1, z;
  if (K.road) {
    const road = game.street.road;
    x0 = road[0]; x1 = road[2]; z = road[3] - TUNE.ownerDay.street.bike.lane;
  } else ({ x0, x1, z } = L.foot);
  const o = game.owner, a = unseen(game, x0, z), b = unseen(game, x1, z);
  if (!a && !b) return false;
  const west = a && (!b || Math.abs(o.x - x0) >= Math.abs(o.x - x1));
  const from = west ? x0 : x1, to = west ? x1 : x0, way = west ? 1 : -1, n = S.n++;
  const looks = K.looks || [K.look];
  for (let i = 0; i < looks.length; i++) {
    const sx = from + way * (looks.length - 1 - i) * (K.gap || 0), lz = z + (K.road ? 0 : i ? -2 * T.lane : 0);
    const p = createPerson({ id: `life:${kind}:${n}:${i}`, kind: 'passer', look: looks[i], x: sx, z: lz, path: [[sx, lz], [to, lz]] });
    p.apart = true;
    p.speed = K.speed; p.pace = K.speed;
    p.heading = way > 0 ? Math.PI / 2 : -Math.PI / 2;
    p.dress = { top: K.tops[(n + i) % K.tops.length] };
    p.carry = null;
    if (kind === 'cyclist') p.riding = 'bike';
    if (kind === 'scooters') p.riding = 'scooter';
    if (kind === 'pram') p.pushing = true;
    addPerson(game, p);
    S.on.push(p);
  }
  if (kind === 'pram') L.pram = { p: S.on[0], x: 0, z: 0, heading: 0, sniffed: false, stopT: 0 };
  return true;
}

export function bikeOf(game) {
  const L = game.life;
  return L && L.passes.cyclist.on.length ? L.passes.cyclist.on[0] : null;
}


const PRAM = { x: 0, z: 0, heading: 0 };
export function pramOf(game) {
  const L = game.life, R = L && L.pram;
  if (!R || !game.cast.includes(R.p)) return null;
  PRAM.x = R.x; PRAM.z = R.z; PRAM.heading = R.p.heading;
  return PRAM;
}
function pram(game, L, dt) {
  const R = L.pram, T = TUNE.life.pram, d = game.dog;
  if (!R) return;
  const p = R.p;
  R.x = p.x + Math.sin(p.heading) * T.ahead; R.z = p.z + Math.cos(p.heading) * T.ahead;
  if (R.stopT > 0) {
    R.stopT -= dt;
    p.pause = R.stopT > 0;
    if (!p.pause && p.cue) p.cue.t = p.cue.dur;
    return;
  }
  if (R.sniffed) return;
  const g = Math.hypot(d.x - R.x, d.z - R.z);
  if (g <= T.near + EPS) {
    R.sniffed = true; R.stopT = T.stop; p.pause = true;
    cue(p, 'aww', T.stop);
    cue(d, 'wiggle');
    say(game, p, 'pram');
    from(L, p.x, p.z); game.events.push('life:pram');
    return;
  }
  if (g <= T.see) drawHer(game, R.x, R.z, T.pull);
}


function neighbourPerson(game, N) {
  const p = createPerson({ id: 'life:' + N.side, kind: 'neighbour', look: N.side === 'east' ? 'gardener' : 'walker2', x: N.door[0], z: N.door[1] + STEP_OUT });
  p.pause = true; p.apart = true;
  p.dress = N.side === 'east' ? null : { top: '#7a9e7e', legs: '#3b3b44' };
  p.carry = null;
  p.heading = Math.PI;
  game.cast.push(p);
  placePeople(game);
  N.p = p;
  return p;
}
function goneIn(game, N) {
  if (N.p && game.cast.includes(N.p)) dropPerson(game, N.p);
  N.p = null; N.job = ''; N.route = null;
}
function along(game, N, dt) {
  const p = N.p, r = N.route, sp = TUNE.life.nb.walk;
  if (!r || N.leg >= r.length) return true;
  const [x, z] = r[N.leg], dx = x - p.x, dz = z - p.z, g = Math.hypot(dx, dz), s = sp * dt;
  if (g > EPS) p.heading = Math.atan2(dx, dz);
  if (g <= s) { p.x = x; p.z = z; N.leg++; } else { p.x += dx / g * s; p.z += dz / g * s; }
  p.vx = g > EPS ? dx / g * sp : 0; p.vz = g > EPS ? dz / g * sp : 0; p.pose = 'walk';
  p.spot = null;
  return N.leg >= r.length;
}
function go(N, pts, then) { N.route = pts; N.leg = 0; N.then = then; }
function stand(N, x, z, fx, fz, pose = 'stand') {
  const p = N.p;
  p.x = x; p.z = z; p.vx = 0; p.vz = 0;
  p.spot = { x, z, pose, face: [fx, fz] };
  p.heading = Math.atan2(fx - x, fz - z);
  p.pose = pose;
}

function neighbours(game, L, hour, dt) {
  const B = L.nb, C = TUNE.neighbours.cars, T = TUNE.life.nb;
  for (const side of ['east', 'carport']) {
    const N = B[side], drive = game.drives && game.drives.list.find(q => q.id === side), car = C[side];
    if (!drive) continue;
    const was = N.was;
    N.was = drive.state;
    if (N.p && !game.cast.includes(N.p)) { N.p = null; N.job = ''; N.route = null; }
    if (N.p && N.route) {
      if (along(game, N, dt)) { N.route = null; const then = N.then; N.then = null; then(); }
      continue;
    }
    if (N.p) { job(game, L, N, hour, dt, drive); continue; }
    const home = drive.state === 'home';
    if (home && !N.done.left && hour >= car.leave - T.out - EPS && hour < car.leave + C.late) {
      N.done.left = true;
      neighbourPerson(game, N);
      go(N, toCar(N), () => goneIn(game, N));
      continue;
    }
    if (home && was === 'returning') {
      const p = neighbourPerson(game, N);
      p.x = N.car.side[0]; p.z = N.car.side[1];
      go(N, toCar(N).reverse().slice(1).concat([N.door.slice()]), () => goneIn(game, N));
      continue;
    }
    if (side === 'carport' && home && inHours(hour, T.water) && !N.done.water) { N.done.water = true; out(game, N, 'water'); continue; }
    if (side === 'east' && B.wash && home && inHours(hour, T.wash) && !N.done.wash) { N.done.wash = true; out(game, N, 'wash'); continue; }
    if (side === 'carport' && inHours(hour, T.cuppa) && !N.done.cuppa) { N.done.cuppa = true; out(game, N, 'cuppa'); continue; }
  }
}
function toCar(N) {
  const [dx, dz] = N.door, c = N.car;
  return [[c.side[0] + c.s * 0.1, dz], [c.side[0], c.side[1]]].map(q => q.slice()).filter((q, i) => i || Math.abs(q[0] - dx) > 0.2);
}
function out(game, N, what) {
  neighbourPerson(game, N);
  const T = TUNE.life.nb;
  if (what === 'water') {
    const [a] = N.beds;
    go(N, [[N.door[0], a[1]], a.slice()], () => { N.job = 'water'; N.bed = 0; stand(N, a[0], a[1], a[0], N.bedZ); N.cueT = 0; N.n = 0; });
  } else if (what === 'wash') {
    const c = N.car, at = [c.x + c.s * WASH_AT[0], c.z + WASH_AT[1]];
    go(N, toCar(N).slice(0, -1).concat([at]), () => { N.job = 'wash'; stand(N, at[0], at[1], c.x, at[1]); N.cueT = 0; });
  } else {
    N.job = 'cuppa';
    sitDown(N);
    N.cueT = T.sipEvery / 2;
  }
}
function sitDown(N) {
  const p = N.p, [x, z] = N.door;
  stand(N, x, z, x, z - 1, 'sit');
  p.onFloor = true; p.seated = true; p.carry = 'coffee';
}
function rise(N) { const p = N.p; p.onFloor = false; p.seated = false; p.spot = null; p.pose = 'stand'; }
function home(game, N) { go(N, [N.door.slice()], () => goneIn(game, N)); }

function job(game, L, N, hour, dt, drive) {
  const T = TUNE.life.nb, p = N.p;
  if (N.job === 'water') {
    if (!inHours(hour, T.water) || drive.state !== 'home') { N.job = ''; home(game, N); return; }
    if ((N.cueT -= dt) <= 0) {
      N.cueT = T.hose; N.n++;
      if (N.n % 3 === 0) { N.bed = 1 - N.bed; const b = N.beds[N.bed]; go(N, [b.slice()], () => { stand(N, b[0], b[1], b[0], N.bedZ); N.cueT = 0; }); return; }
      cue(p, 'hose', T.hose);
    }
    p.x = p.spot.x; p.z = p.spot.z;
  } else if (N.job === 'wash') {
    if (!inHours(hour, T.wash) || drive.state !== 'home') { N.job = ''; home(game, N); return; }
    if ((N.cueT -= dt) <= 0) { N.cueT = T.scrub; cue(p, 'mop', T.scrub); }
  } else if (N.job === 'cuppa') {
    if (!inHours(hour, T.cuppa)) { N.job = ''; rise(N); home(game, N); return; }
    wave(game, L, N, dt);
    if (N.job === 'cuppa' && (N.cueT -= dt) <= 0) { N.cueT = T.sipEvery; cue(p, 'sip', T.sip); }
  } else if (N.job === 'meet') meet(game, L, N, dt);
}

function wave(game, L, N) {
  const W = TUNE.life.wave, p = N.p, d = game.dog, B = L.nb;
  if (B.waved || !N.p || Math.hypot(d.x - p.x, d.z - p.z) > W.see || !sees(game, d, p.x, p.z)) return;
  B.waved = true;
  rise(N);
  cue(p, 'wave', 1.6);
  say(game, p, 'wave');
  from(L, p.x, p.z); game.events.push('life:wave');
  const lot = L.lay.west.lot, at = [N.door[0], lot[1] + MEET];
  N.job = 'going';
  go(N, [at], () => { N.job = 'meet'; N.waitT = W.wait; N.patT = 0; stand(N, at[0], at[1], at[0], at[1] - 1); });
}
function meet(game, L, N, dt) {
  const W = TUNE.life.wave, p = N.p, d = game.dog;
  if (N.patT > 0) {
    if ((N.patT -= dt) <= 0) back(N);
    return;
  }
  if (Math.hypot(d.x - p.x, d.z - p.z) <= W.near + EPS) {
    N.patT = W.pat;
    cue(p, 'ruffle', W.pat);
    cue(d, 'wiggle');
    from(L, p.x, p.z); game.events.push('life:pat');
    return;
  }
  p.heading = Math.atan2(d.x - p.x, d.z - p.z);
  if ((N.waitT -= dt) <= 0) { back(N); return; }
  drawHer(game, p.x, p.z, W.pull);
}
function back(N) {
  N.job = 'going';
  go(N, [N.door.slice()], () => { N.job = 'cuppa'; sitDown(N); N.cueT = TUNE.life.nb.sipEvery / 2; });
}

export function hoseOf(game) {
  const N = game.life && game.life.nb.carport;
  if (!N || N.job !== 'water' || !N.p || N.route) return null;
  const p = N.p, s = TUNE.life.nb.spray;
  HOSE.x = p.x; HOSE.z = p.z; HOSE.tx = p.x + Math.sin(p.heading) * s; HOSE.tz = p.z + Math.cos(p.heading) * s;
  return HOSE;
}
const HOSE = { x: 0, z: 0, tx: 0, tz: 0 }, BUCK = { x: 0, z: 0 };
export function bucketOf(game) {
  const N = game.life && game.life.nb.east;
  if (!N || N.job !== 'wash' || !N.p) return null;
  const c = N.car;
  BUCK.x = c.x + c.s * (WASH_AT[0] + BUCKET[0]); BUCK.z = c.z + WASH_AT[1] + BUCKET[1];
  return BUCK;
}


function possum(game, L, hour, dt) {
  const T = TUNE.life.possum, P = L.possum, d = game.dog;
  if (P.state === 'due' && inHours(hour, T.hours)) P.state = 'on';
  if (P.state === 'on' && !inHours(hour, T.hours)) P.state = 'gone';
  if (P.state === 'off') { if ((P.t += dt) >= T.off) P.state = 'gone'; return; }
  if (P.state !== 'on') return;
  const near = Math.hypot(d.x - P.x, d.z - P.z) <= T.hear && sees(game, d, P.x - 0.3, P.z);
  if (!near) return;
  if (!P.heard) { P.heard = true; from(L, P.x, P.z); game.events.push('life:possum'); if (!d.player) P.barkT = 0.4; }
  if (d.player) {
    const ev = game.asPeanut && game.asPeanut.ev;
    if (ev && ev.includes('bigBark')) scurry(game, L, P);
    return;
  }
  if (d.frenzy || d.state === 'sleep') return;
  if ((P.barkT -= dt) <= 0) {
    P.barkT = T.barkEvery; P.barks++;
    cue(d, 'rear');
    from(L, d.x, d.z); game.events.push('life:bark');
    if (P.barks >= T.barks) scurry(game, L, P);
  }
}
function scurry(game, L, P) { P.state = 'off'; P.t = 0; from(L, P.x, P.z); game.events.push('life:possumOff'); }

function ducks(game, L, hour, dt) {
  const T = TUNE.life.ducks, D = L.ducks, d = game.dog;
  const on = windowOf(hour, T.hours) >= 0;
  if (on !== D.on) { D.on = on; D.state = 'graze'; D.t = 0; place(D, T); }
  if (!on) return;
  if (D.restT > 0) D.restT -= dt;
  if (D.state === 'fly') {
    if ((D.t += dt) >= T.fly) { D.state = 'graze'; D.t = 0; place(D, T); }
    return;
  }
  const [ax, az] = T.at[D.at];
  const g = Math.hypot(d.x - ax, d.z - az), v = Math.hypot(d.vx || 0, d.vz || 0);
  if (g <= T.flee + T.spread && (v >= T.fast || d.state === 'rush' || d.state === 'lunge')) {
    D.state = 'fly'; D.t = 0; D.from = D.at; D.at = 1 - D.at; D.restT = T.rest;
    from(L, ax, az); game.events.push('life:ducks');
    return;
  }
  if (g <= T.see && !(D.restT > 0)) drawHer(game, ax, az, T.pull);
}
function place(D, T) {
  const [ax, az] = T.at[D.at];
  for (const q of D.list) { const a = q.i / D.list.length * Math.PI * 2; q.x = ax + Math.cos(a) * T.spread; q.z = az + Math.sin(a) * T.spread; }
}

function lizard(game, L, hour, dt) {
  const T = TUNE.life.lizard, Z = L.lizard, d = game.dog;
  if (Z.state === 'due') {
    if (!inHours(hour, T.hours)) return;
    const hers = game.asPeanut && game.asPeanut.surprises;
    Z.state = hers && hers.some(s => s.kind === 'lizard') ? 'gone' : 'on';
    return;
  }
  if (Z.state === 'on' && !inHours(hour, T.hours)) { Z.state = 'gone'; return; }
  if (Z.state === 'dart') {
    Z.t += dt;
    const k = Math.min(1, Z.t / 0.4);
    Z.x = Z.ax + (Z.bx - Z.ax) * k; Z.z = Z.az + (Z.bz - Z.az) * k;
    if (k >= 1) Z.state = 'gone';
    return;
  }
  if (Z.state !== 'on') return;
  const g = Math.hypot(d.x - Z.x, d.z - Z.z);
  if (g <= T.see && !Z.seen && !d.player && !d.frenzy) { Z.seen = true; cue(d, 'stare'); if (d.cue) { d.cue.lx = Z.x; d.cue.lz = Z.z; } }
  if (g <= T.scare) {
    const ux = (Z.x - d.x) / (g || 1), uz = (Z.z - d.z) / (g || 1);
    Z.state = 'dart'; Z.t = 0; Z.ax = Z.x; Z.az = Z.z; Z.bx = Z.x + ux * T.dart; Z.bz = Z.z + uz * T.dart;
    from(L, Z.x, Z.z); game.events.push('life:lizard');
  }
}

function birds(game, L, hour, dt) {
  const T = TUNE.life.birds, B = L.birds, d = game.dog;
  const want = inHours(hour, T.hours);
  if (!want) { B.on = false; return; }
  if (B.backT > 0) { if ((B.backT -= dt) <= 0) B.on = true; return; }
  if (!B.on) { B.on = true; return; }
  for (const x of T.at) {
    if (Math.hypot(d.x - x, d.z - B.z) <= T.flee) {
      B.on = false; B.backT = T.back;
      from(L, x, B.z); game.events.push('life:birds');
      return;
    }
  }
}


function taichi(game, L, hour, dt) {
  const T = TUNE.life.taichi, C = L.taichi, want = inHours(hour, T.hours);
  const away = T.at.every(([x, z]) => unseen(game, x, z));
  if (want && !C.on && away && hour < T.hours[1] - 0.25) startTaichi(game, C);
  if (!C.on) return;
  for (const p of C.people.slice()) if (!game.cast.includes(p)) C.people.splice(C.people.indexOf(p), 1);
  if (!C.people.length) { C.on = false; return; }
  if (!want && away) {
    for (const p of C.people) dropPerson(game, p);
    C.people = []; C.on = false;
    return;
  }
  if ((C.t -= dt) <= 0) {
    C.t = T.move;
    for (const p of C.people) if (!(p.downT > 0) && !(p.stunT > 0)) cue(p, 'taichi', T.move);
  }
}
function startTaichi(game, C) {
  const T = TUNE.life.taichi;
  C.on = true;
  C.people = T.at.map(([x, z], i) => {
    const p = createPerson({ id: 'life:taichi:' + i, kind: 'passer', look: T.looks[i], x, z, spot: { x, z, face: [x + T.face[0], z + T.face[1]] } });
    p.apart = true; p.pause = true; p.still = true; p.carry = null;
    p.dress = { top: T.tops[i] };
    p.heading = Math.atan2(T.face[0], T.face[1]);
    addPerson(game, p);
    return p;
  });
  C.t = 0;
}

const AHEAD = { jogger: 4, pram: 3, scooters: 3, cyclist: 7 };
export function lifeHook(game, what) {
  if (!what || !game.parkChaosOn || !game.day) return;
  stepLife(game, 0);
  const L = game.life, o = game.owner, d = game.dog;
  if (!L) return;
  const put = (b, x, z, h) => Object.assign(b, { x, z, vx: 0, vz: 0, path: null, target: null, ...(h === undefined ? {} : { heading: h }) });
  const facing = (x, z, ux, uz, back, her = 1) => {
    put(o, x + ux * back, z + uz * back, Math.atan2(-ux, -uz));
    put(d, x + ux * (back - her) + uz * 0.3, z + uz * (back - her) - ux * 0.3);
  };
  if (Object.hasOwn(AHEAD, what)) {
    const K = TUNE.life.passers[what], S = L.passes[what], road = K.road;
    const z = road ? game.street.road[3] + 0.8 : L.foot.z + 0.5, x = L.foot.x0 + 30;
    put(o, x, z); put(d, x, z + 0.4);
    if (!startPass(game, L, what, K, S)) return;
    const lead = S.on[0], way = Math.sign(lead.line[1][0] - lead.line[0][0]);
    for (const p of S.on) p.x = x - way * (AHEAD[what] + Math.abs(p.x - lead.x));
    o.heading = Math.atan2(-way, 0);
    if (what === 'pram') pram(game, L, 0);
    return;
  }
  const N = what === 'work' || what === 'home' || what === 'wash' ? L.nb.east : L.nb.carport;
  if (['work', 'home', 'water', 'wash', 'cuppa', 'wave'].includes(what)) {
    if (N.p) goneIn(game, N);
    if (what === 'work') {
      neighbourPerson(game, N); go(N, toCar(N), () => goneIn(game, N)); N.done.left = true; N.p.x = N.door[0] - 1.5; along(game, N, 0);
      return facing(N.p.x - 0.8, N.p.z, 0, -1, 3.6);
    }
    if (what === 'home') {
      neighbourPerson(game, N); N.p.x = N.car.side[0]; N.p.z = N.car.side[1] - 3; go(N, toCar(N).reverse().slice(1).concat([N.door.slice()]), () => goneIn(game, N));
      return facing(N.p.x, N.p.z - 1, 0, -1, 3.4);
    }
    if (what === 'wash') {
      L.nb.wash = true; N.done.wash = true; out(game, N, 'wash'); N.route = null;
      const c = N.car, at = [c.x + c.s * WASH_AT[0], c.z + WASH_AT[1]];
      N.job = 'wash'; stand(N, at[0], at[1], c.x, at[1]); N.cueT = 0;
      return facing(at[0] - 0.5, at[1], 0, -1, 3.8);
    }
    if (what === 'water') {
      N.done.water = true; out(game, N, 'water'); N.route = null;
      const a = N.beds[0]; N.job = 'water'; N.bed = 0; stand(N, a[0], a[1], a[0], N.bedZ); N.cueT = 0; N.n = 0;
      return facing(a[0], a[1], 0, -1, 3.6);
    }
    N.done.cuppa = true; out(game, N, 'cuppa');
    if (what === 'wave') {
      L.nb.waved = true; rise(N);
      const at = [N.door[0], L.lay.west.lot[1] + MEET];
      N.job = 'meet'; N.waitT = 1e9; N.patT = 0;
      facing(at[0], at[1], 0, -1, 2.6, 1.1);
      stand(N, at[0], at[1], d.x, d.z);
      return;
    }
    L.nb.waved = true;
    return facing(N.door[0], N.door[1], 0, -1, 3.6);
  }
  if (what === 'possum') { const P = L.possum; P.state = 'on'; return facing(P.x, P.z, -0.99, 0.12, 2.6, 1.0); }
  if (what === 'lizard') { const Z = L.lizard; Z.state = 'on'; return facing(Z.x, Z.z, 0, -1, 3.2, 0.7); }
  if (what === 'birds') { L.birds.on = true; L.birds.backT = 0; return facing(TUNE.life.birds.at[1], L.birds.z, 0, -1, 2.7, -0.2); }
  if (what === 'ducks') {
    const D = L.ducks; D.on = true; D.state = 'graze'; place(D, TUNE.life.ducks);
    const [x, z] = TUNE.life.ducks.at[D.at];
    return facing(x, z, 0, 1, 4.6, 0.8);
  }
  if (what === 'taichi') { const [x, z] = TUNE.life.taichi.at[1]; if (!L.taichi.on) startTaichi(game, L.taichi); facing(x, z, 0, 1, 4.2); }
}
