import { inRect, los } from './geom.js?v=e8f617c';
import { screenAt, groundAt, inSafe } from './cammath.js?v=e8f617c';
import { bondK } from './bond.js?v=e8f617c';
import { locked } from './checkpoint.js?v=e8f617c';
import { go, next } from './peanut/core.js?v=e8f617c';
import { setOff } from './peanut/social.js?v=e8f617c';
import { breakOff } from './peanut/walk.js?v=e8f617c';
import { createPerson, addPerson, dropPerson, wayOut, offAlong, RUNNER, WHO } from './people.js?v=e8f617c';
import { createParkDog, addParkDog, dropParkDog } from './parkdogs.js?v=e8f617c';
import { startCall, endCall } from './calls.js?v=e8f617c';
import { cue, fxSlot, keep } from './react.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

const BOTH = ['park', 'street'], PARK = ['park'];
export const TRIGGERS = {
  bigDog: { what: 'a big bouncy dog on the path', sound: 'rumble', where: BOTH },
  offLeadDog: { what: 'an off-lead dog on the lawn', sound: 'rumble', where: PARK },
  magpies: { what: 'magpies landing on the grass', sound: 'keen', where: BOTH },
  cat: { what: 'a cat up on a hedge or a fence', sound: 'rumble', where: BOTH },
  kids: { what: 'the kids squealing at the playground', sound: 'keen', where: PARK },
  scraps: { what: 'scraps by a bin', sound: 'keen', where: BOTH },
  jogger: { what: 'a jogger going past', sound: 'rumble', where: BOTH },
  courtBall: { what: "the court's basketball rolling loose", sound: 'keen', where: PARK },
};
export const KINDS = ['bigDog', 'offLeadDog', 'magpies', 'cat', 'kids', 'scraps', 'jogger'];
for (const k of Object.keys(TRIGGERS)) Object.defineProperty(TRIGGERS[k], 'pull', { get: () => TUNE.park.pull[k], enumerable: true });

const STREET = new Set(['footpath', 'verge', 'street']);
const READY = new Set(['follow', 'roam', 'plant', 'sniff', 'eat', 'lookback', 'lean', 'greet', 'beg', 'shade']);
const GOING = new Set(['rush', 'lunge', 'jump']);
const CLEAR = 0.5;
const INSET = 1;
const MAGPIE_LAWN = 0.3;
const LEVELS = () => TUNE.dogs.levels;
const OUT = [], ORDER = [];

export function createParkTriggers(game) {
  const old = game.park;
  if (old) for (const item of old.came) leave(game, item);
  game.park = {
    on: null, t: NaN, kinds: old ? old.kinds : KINDS.slice(), came: [], last: null, n: old ? old.n : 0, rand: old ? old.rand : null, longWarn: false,
    cat: { on: false, x: 0, y: 0, z: 0, a: 0, phase: '', t: 0 },
  };
  if (game.dog) { game.dog.lockOn = null; game.dog.rushAt = null; }
  return game.park;
}

export function bringAlong(game, kind) {
  const P = game.park || createParkTriggers(game);
  return TRIGGERS[kind] ? make(game, P, kind, streamOf(game, P)) : null;
}

export function drawGap(game, u) {
  const E = TUNE.park, W = TUNE.walkEnergy, d = game.dog;
  const e = W.boost > 1 ? Math.min(1, Math.max(0, ((d.energy || 1) - 1) / (W.boost - 1))) : 0;
  const soon = Math.min(E.soon.most, E.soon.energy * e + E.soon.zoom * Math.min(100, Math.max(0, d.zoom || 0)) / 100);
  return E.every[0] + (E.every[1] - E.every[0]) * Math.min(1, Math.max(0, u)) * (1 - soon);
}

export function startTrigger(game, kind) {
  const P = game.park || createParkTriggers(game), d = game.dog;
  if (!TRIGGERS[kind] || d.frenzy || d.state === 'sleep' || d.player || game.asPeanut) return null;
  if (P.on) end(game, P, P.on);
  const tr = make(game, P, kind, streamOf(game, P));
  if (tr) begin(game, P, tr);
  return tr;
}

export function startCourtBall(game) {
  const P = game.park || createParkTriggers(game), d = game.dog, b = game.courtBall;
  if (!b || b.state !== 'loose' || !d.onLead || P.on || d.frenzy || d.state === 'sleep' || d.player || game.asPeanut) return null;
  const tr = make(game, P, 'courtBall', null);
  if (tr) begin(game, P, tr);
  return tr;
}

export function stepTriggers(game, dt, from = 0) {
  const P = game.park, out = OUT, d = game.dog, ev = game.events, n0 = ev.length;
  out.length = 0;
  if (!P || !(dt > 0) || game.asPeanut || d.player || locked(game)) return out;
  age(game, P, dt);
  if (P.on) during(game, P, P.on, dt, from);
  if (game.triggersOn && game.day && !game.day.ended) clock(game, P, dt);
  for (let i = n0; i < ev.length; i++) out.push(ev[i]);
  return out;
}


function rateHere(game) {
  const d = game.dog, st = game.street, room = game.room;
  if (!d.onLead || d.frenzy || d.peaceT > 0) return 0;
  const inPark = inRect(d.x, d.z, st.park);
  const r = room === 'park' && inPark ? 1 : STREET.has(room) && !inPark ? 1 / TUNE.park.street : 0;
  if (!r) return 0;
  const K = TUNE.park.rateK;
  return r * Math.min(K[1], Math.max(K[0], bondK(game, 'kickoff')));
}

function clock(game, P, dt) {
  const r = rateHere(game);
  if (!(r > 0)) return;
  const rand = streamOf(game, P);
  if (!Number.isFinite(P.t)) P.t = drawGap(game, rand());
  P.t -= dt * r;
  if (P.t > 1e-9 || P.on || !READY.has(game.dog.state)) return;
  const tr = arrive(game, P, rand);
  if (!tr) { P.t = TUNE.park.retry; return; }
  P.t = Math.max(P.t, -dt * r) + drawGap(game, rand());
}

function arrive(game, P, rand) {
  const here = where(game);
  ORDER.length = 0;
  for (const k of P.kinds) if (TRIGGERS[k].where.includes(here)) ORDER.push(k);
  for (let i = ORDER.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const s = ORDER[i]; ORDER[i] = ORDER[j]; ORDER[j] = s; }
  for (const k of ORDER) {
    const tr = make(game, P, k, rand);
    if (tr) { begin(game, P, tr); return tr; }
  }
  return null;
}
const where = game => (inRect(game.dog.x, game.dog.z, game.street.park) ? 'park' : 'street');

function streamOf(game, P) {
  if (P.rand) return P.rand;
  if (game.rand === Math.random || !game.rand) return (P.rand = Math.random);
  let s = Math.floor(game.rand() * 4294967296) | 0;
  P.rand = () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return P.rand;
}


function make(game, P, kind, rand) {
  const got = MAKE[kind](game, P, rand);
  if (!got) return null;
  const tr = { kind, pull: TRIGGERS[kind].pull, target: got.target, x: got.target.x, z: got.target.z, phase: 'lock', t: 0, away: 0,
    item: null, window: TUNE.park.window };
  if (game.parkChaosOn && game.view && Number.isFinite(got.target.x) && !inView(game, got.target.x, 0, got.target.z)) tr.come = TUNE.cam.offstage.exitFor;
  if (got.people || got.dogs) { tr.item = { people: got.people || [], dogs: got.dogs || [], t: 0, of: tr }; P.came.push(tr.item); }
  return tr;
}

const MAKE = {
  bigDog(game, P, rand) {
    const L = LEVELS(), q = seenDog(game, x => x.onLead && (L[x.level] || 0) >= L.barker);
    if (q) return { target: q };
    const line = passing(game, rand);
    if (!line) return null;
    offAlong(game, line);
    const w = addPerson(game, walker(game, P, 'dogWalker', WHO.dogWalker, line));
    const dog = addParkDog(game, createParkDog({ id: 'bigdog' + (++P.n), name: WHO.bigDog, owner: w, level: 'bouncy', coat: 'grey', size: 1.2 }));
    behind(game, w, dog, line[0]);
    dog.keepOff = TUNE.park.dogClear;
    return { target: dog, people: [w], dogs: [dog] };
  },
  offLeadDog(game, P, rand) {
    const q = seenDog(game, x => !x.onLead && !x.fence);
    if (q) return { target: q };
    if (P.came.some(item => item.dogs.some(x => !x.onLead))) return null;
    const s = spot(game, rand), d = game.dog;
    if (!s) return null;
    const dx = s[0] - d.x, dz = s[1] - d.z, l = Math.hypot(dx, dz) || 1;
    let ox = s[0], oz = s[1];
    for (let k = TUNE.park.roam.r + 1; k >= 1; k -= 1) {
      const x = s[0] + dx / l * k, z = s[1] + dz / l * k;
      if (open(game, x, z, true)) { ox = x; oz = z; break; }
    }
    const o = createPerson({ id: 'dogowner' + (++P.n), name: WHO.dogOwner, kind: 'walker', look: 'dogOwner', x: ox, z: oz,
      spot: { x: ox, z: oz, face: [s[0], s[1]] } });
    o.heading = Math.atan2(s[0] - ox, s[1] - oz);
    addPerson(game, o);
    const dog = addParkDog(game, createParkDog({ id: 'offlead' + P.n, name: WHO.offLead, owner: o, level: 'bouncy', coat: 'white', size: 1.05, onLead: false }));
    dog.x = s[0]; dog.z = s[1]; dog.roamX = s[0]; dog.roamZ = s[1];
    dog.roamT = TUNE.park.window;
    dog.keepOff = TUNE.park.dogClear;
    return { target: dog, people: [o], dogs: [dog] };
  },
  magpies(game, P, rand) {
    const c = game.calls && game.calls.list.magpies;
    if (!c) return null;
    if (c.on && c.phase !== 'fly' && seen(game, c)) return { target: c };
    if (c.on && (!c.lawn || inView(game, c.x, 0, c.z))) return null;
    const R = MAGPIE_LAWN, s = where(game) === 'park' ? spot(game, rand, NaN, R) : verge(game, rand, R);
    if (!s) return null;
    endCall(game, 'magpies');
    startCall(game, 'magpies', [s[0] - R, s[1] - R, s[0] + R, s[1] + R]);
    return c.on ? { target: c } : null;
  },
  cat(game, P) {
    const c = game.calls && game.calls.list.cat;
    if (c && c.on && c.phase !== 'hiss' && seen(game, c, TUNE.fence.h)) return { target: c };
    return ledge(game, P) ? { target: P.cat } : null;
  },
  kids(game) {
    const d = game.dog, cast = game.cast;
    let best = null, bd = Infinity;
    for (const p of cast) {
      if (p.kind !== 'kid' || p.downT > 0 || p.leaveT > 0 || !seen(game, p)) continue;
      const r = Math.hypot(p.x - d.x, p.z - d.z);
      if (r < bd) { bd = r; best = p; }
    }
    return best ? { target: best } : null;
  },
  scraps(game) {
    const bins = game.poo ? game.poo.bins : [], d = game.dog, fx = game.fx;
    let best = null, bd = Infinity;
    const half = TUNE.poo.binSize / 2, S = TUNE.park.scraps, out = half + S.out;
    for (const b of bins) {
      const r = Math.hypot(b.x - d.x, b.z - d.z);
      const sx = b.x + (d.x - b.x) / r * out, sz = b.z + (d.z - b.z) / r * out;
      if (r < bd && r > 1e-6 && seen(game, b) && inView(game, sx, 0, sz) && Math.hypot(sx - d.x, sz - d.z) >= TUNE.park.near) { bd = r; best = b; }
    }
    if (!best || !fx) return null;
    const ux = (d.x - best.x) / bd, uz = (d.z - best.z) / bd;
    const x = best.x + ux * out, z = best.z + uz * out;
    for (let i = 0; i < S.n; i++) {
      const k = i - (S.n - 1) / 2, sx = x - uz * k * S.spread, sz = z + ux * k * S.spread, s = keep(fx, 'bits', sx, sz);
      Object.assign(s, { on: true, x: sx, z: sz, vx: 0, vz: 0, a: i * 1.3, va: 0, k: i });
    }
    return { target: { x, z, scraps: true } };
  },
  courtBall(game) {
    const b = game.courtBall;
    return b && b.state === 'loose' ? { target: b } : null;
  },
  jogger(game, P, rand) {
    const d = game.dog;
    for (const p of game.cast) {
      if (p.look === 'jogger' && p.id !== RUNNER && !(p.downT > 0) && !(p.leaveT > 0) && seen(game, p)) return { target: p };
    }
    const line = passing(game, rand);
    if (!line) return null;
    offAlong(game, line);
    const p = addPerson(game, walker(game, P, 'jogger', WHO.jogger, line));
    p.speed = TUNE.park.jog;
    p.heading = Math.atan2(d.x - p.x, d.z - p.z);
    return { target: p, people: [p] };
  },
};

function behind(game, w, dog, s) {
  const d = game.dog, dx = s[0] - d.x, dz = s[1] - d.z, l = Math.hypot(dx, dz) || 1, x = s[0] + dx / l * TUNE.park.behind, z = s[1] + dz / l * TUNE.park.behind;
  dog.x = s[0]; dog.z = s[1];
  if (open(game, x, z, where(game) === 'park')) { w.x = x; w.z = z; }
}
function walker(game, P, look, name, line) {
  return createPerson({ id: look + (++P.n), name, kind: 'walker', look, x: line[0][0], z: line[0][1], path: line });
}

function seen(game, q, y = 0) {
  const d = game.dog;
  const r = Math.hypot(q.x - d.x, q.z - d.z);
  return Number.isFinite(q.x) && r <= TUNE.park.see && r >= TUNE.park.near && los(d.x, d.z, q.x, q.z, game.sightRects || []) &&
    inView(game, q.x, q.y ?? y, q.z);
}
function seenDog(game, ok) {
  const d = game.dog;
  let best = null, bd = Infinity;
  for (const q of game.parkDogs || []) {
    if (!ok(q) || q.leaveT > 0 || !seen(game, q)) continue;
    const r = Math.hypot(q.x - d.x, q.z - d.z);
    if (r < bd) { bd = r; best = q; }
  }
  return best;
}

const VIEW = { x: 0, z: 0, yaw: 0 }, AT = [0, 0], G = [0, 0];
function viewOf(game) {
  const v = game.view;
  if (v && Number.isFinite(v.x) && Number.isFinite(v.z)) return v;
  const o = game.owner, d = game.dog, both = d.onLead && Math.hypot(d.x - o.x, d.z - o.z) < TUNE.cam.together;
  VIEW.x = both ? (o.x + d.x) / 2 : o.x; VIEW.z = both ? (o.z + d.z) / 2 : o.z; VIEW.yaw = v && Number.isFinite(v.yaw) ? v.yaw : 0;
  return VIEW;
}
function inView(game, x, y, z) {
  const p = screenAt(viewOf(game), x, y, z, AT);
  return inSafe(p[0], p[1]);
}
export const onScreen = (game, x, y, z) => screenAt(viewOf(game), x, y, z, [0, 0]);

function spot(game, rand, line = NaN, m = 0) {
  const E = TUNE.park, S = TUNE.cam.safe, d = game.dog, park = where(game) === 'park', view = viewOf(game);
  let best = null, bs = Infinity;
  for (let i = 0; i < E.tries; i++) {
    const g = groundAt(view, S[0] + rand() * (S[2] - S[0]), S[1] + rand() * (S[3] - S[1]), G);
    if (!g) continue;
    const x = g[0], z = Number.isFinite(line) ? line : g[1], r = Math.hypot(x - d.x, z - d.z);
    if (r < E.near + m || !open(game, x, z, park) || !inView(game, x, 0, z)) continue;
    if (m > 0 && !(inView(game, x - m, 0, z - m) && inView(game, x + m, 0, z - m) && inView(game, x - m, 0, z + m) && inView(game, x + m, 0, z + m))) continue;
    const off = r < E.at[0] ? E.at[0] - r : r > E.at[1] ? r - E.at[1] : 0;
    if (off < bs) { bs = off; best = [x, z]; if (!off) break; }
  }
  return best;
}
const footpath = game => { const fp = game.street.footpath; return (fp[1] + fp[3]) / 2; };
const verge = (game, rand, m) => spot(game, rand, (game.street.road[3] + game.street.footpath[1]) / 2, m);
function open(game, x, z, park) {
  const st = game.street, p = st.park, road = st.road;
  if (park ? !(x > p[0] + INSET && x < p[2] - INSET && z > p[1] + INSET && z < p[3] - INSET) : !(x > road[0] + INSET && x < road[2] - INSET)) return false;
  const rects = game.solidRects || [];
  for (const q of rects) if (x > q[0] - CLEAR && x < q[2] + CLEAR && z > q[1] - CLEAR && z < q[3] + CLEAR) return false;
  const d = game.dog;
  return los(d.x, d.z, x, z, game.sightRects || []);
}
function passing(game, rand) {
  const park = where(game) === 'park', s = park ? spot(game, rand) : spot(game, rand, footpath(game)), d = game.dog;
  if (!s) return null;
  const dx = d.x - s[0], dz = d.z - s[1], l = Math.hypot(dx, dz) || 1;
  if (!park) return onward(game, [s, [d.x + dx, s[1]]], false);
  const side = rand() < 0.5 ? -1 : 1, bx = d.x + dz / l * TUNE.park.pass * side, bz = d.z - dx / l * TUNE.park.pass * side;
  const fx = 2 * bx - s[0], fz = 2 * bz - s[1];
  return onward(game, [s, open(game, fx, fz, true) ? [fx, fz] : [bx, bz]], true);
}
function onward(game, line, park) {
  const [a, b] = line, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  for (let k = TUNE.park.see; k >= 2; k -= 2) {
    const x = b[0] + dx / l * k, z = b[1] + dz / l * k;
    if (park ? open(game, x, z, true) : x > game.street.road[0] + INSET && x < game.street.road[2] - INSET) { line.push([x, z]); break; }
  }
  return line;
}

const LEDGE = [0, -1, 1, -2, 2, -3, 3];
function ledge(game, P) {
  const d = game.dog, st = game.street, U = TUNE.park.catUp;
  let best = null, bd = Infinity;
  const consider = (x, z, y) => {
    const r = Math.hypot(x - d.x, z - d.z);
    if (r < bd && r <= TUNE.park.see && los(d.x, d.z, x, z, game.sightRects || []) && inView(game, x, y, z)) { bd = r; best = [x, z, y]; }
  };
  for (const e of st.edges || []) {
    if (e.kind === 'kerb' || e.kind === 'barrier') continue;
    const q = e.rect, along = q[2] - q[0] >= q[3] - q[1], y = e.kind === 'hedge' ? U.hedge : U.fence;
    for (const k of LEDGE) {
      const x = along ? Math.min(q[2] - 0.2, Math.max(q[0] + 0.2, d.x + k)) : (q[0] + q[2]) / 2;
      const z = along ? (q[1] + q[3]) / 2 : Math.min(q[3] - 0.2, Math.max(q[1] + 0.2, d.z + k));
      consider(x, z, y);
    }
  }
  for (const n of st.neighbours || []) for (const k of LEDGE) consider(Math.min(n[2] - 0.3, Math.max(n[0] + 0.3, d.x + k)), n[1], U.fence);
  if (!best) return false;
  Object.assign(P.cat, { on: true, x: best[0], z: best[1], y: best[2], a: Math.atan2(d.x - best[0], d.z - best[1]), phase: 'sit', t: 0 });
  return true;
}


function begin(game, P, tr) {
  const d = game.dog, ev = game.events;
  P.on = tr;
  tr.window = TUNE.park.window * (P.longWarn ? TUNE.parkwalk.warnK : 1);
  P.longWarn = false;
  breakOff(d, game);
  const q = d.lockOn || (d.lockOn = { x: 0, z: 0, pull: 0 });
  q.x = tr.x; q.z = tr.z; q.pull = tr.pull;
  go(d, 'lock', game);
  cue(d, 'lockOn');
  ev.push('trigger:' + tr.kind, 'lock', TRIGGERS[tr.kind].sound === 'rumble' ? 'park:rumble' : 'park:keen');
  if (tr.kind === 'kids') ev.push('park:squeal');
}

function during(game, P, tr, dt, from) {
  const d = game.dog, E = TUNE.park;
  if (tr.come > 0 && tr.phase === 'lock' && !inView(game, tr.target.x, 0, tr.target.z)) tr.come -= dt;
  else { tr.come = 0; tr.t += dt; }
  if (Number.isFinite(tr.target.x)) { tr.x = tr.target.x; tr.z = tr.target.z; }
  if (tr.phase === 'lock') {
    if (d.lockOn) { d.lockOn.x = tr.x; d.lockOn.z = tr.z; }
    const how = handled(game, tr, dt, from);
    if (how) return caught(game, P, tr, how);
    if (gone(game, tr)) { d.lockOn = null; if (d.state === 'lock') go(d, next(d), game); return end(game, P, tr); }
    if (d.state !== 'lock') { d.lockOn = null; return end(game, P, tr); }
    if (tr.t >= tr.window - 1e-9) missed(game, P, tr);
    return;
  }
  reached(game, P, tr);
  if (!GOING.has(d.state) || tr.t > tr.window + E.goFor + E.goSlack) end(game, P, tr);
}

const HOW = { pull: 'pull', 'sit:yes': 'sit', 'treat:lure': 'lure' };
const CAUGHT = { pull: 'caught:pull', away: 'caught:away', lure: 'caught:lure', sit: 'caught:sit' };
function handled(game, tr, dt, from) {
  const ev = game.events, o = game.owner, E = TUNE.park;
  for (let i = from; i < ev.length; i++) { const how = HOW[ev[i]]; if (how) return how; }
  const dx = o.x - tr.x, dz = o.z - tr.z, l = Math.hypot(dx, dz) || 1;
  if (((o.vx || 0) * dx + (o.vz || 0) * dz) / l >= E.awayMin) tr.away += dt;
  return tr.away >= E.awayFor - 1e-9 ? 'away' : null;
}

function caught(game, P, tr, how) {
  const d = game.dog, o = game.owner, E = TUNE.park;
  game.events.push('caught', 'park:huff');
  if (game.ownerDay) game.events.push(CAUGHT[how]);
  cue(d, 'letGo', E.glance);
  d.cue.lx = o.x; d.cue.lz = o.z;
  d.zoom = Math.max(0, d.zoom - E.caughtCalm);
  d.lockOn = null;
  letGo(game, tr.target, E.letGo);
  if (tr.item) sendOn(game, tr.item);
  if (d.state === 'lock') go(d, next(d), game);
  end(game, P, tr);
}

function sendOn(game, item) {
  item.done = true;
  item.to = item.people.map(p => onwardTo(game, p));
  for (const q of item.dogs) if (!q.onLead) q.heel = true;
  keepOn(game, item);
}
function keepOn(game, item) {
  const E = TUNE.park;
  const d = game.dog, o = game.owner;
  item.people.forEach((p, i) => {
    p.leaveT = Math.max(p.leaveT || 0, E.letGo);
    p.pause = false;
    let to = item.to[i];
    if (to && Math.hypot(p.x - to[0], p.z - to[1]) < 0.5 && !away([p], o, d, E.see)) {
      to = item.to[i] = onwardTo(game, p);
      if (p.goal && p.goal.on) p.goal = null;
    }
    const g = p.goal;
    if (to && !(g && (g.on || g.aside || g.leaving || g.chase))) p.goal = { x: to[0], z: to[1], speed: p.speed || TUNE.people.walk, stop: 0, face: null, on: true };
  });
  for (const q of item.dogs) q.leaveT = Math.max(q.leaveT || 0, E.letGo);
}
const TURN = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.4, -2.4, 2.8, -2.8, Math.PI];
const KEEP = () => TUNE.park.dogClear + TUNE.dogs.lead + 2 * TUNE.park.aside.room;
function onwardTo(game, p) {
  const E = TUNE.park, d = game.dog, o = game.owner, far = E.see + E.onFar, st = game.street;
  if (where(game) !== 'park') {
    const s = Math.sign(p.x - d.x) || 1, x = Math.min(st.road[2] - INSET, Math.max(st.road[0] + INSET, p.x + s * far));
    return [x, footpath(game)];
  }
  const ln = p.line, lt = ln && ln.length > 1 ? ln[Math.min(ln.length - 1, Math.max(0, p.leg))] : null;
  const fx = lt ? lt[0] - p.x : p.x - d.x, fz = lt ? lt[1] - p.z : p.z - d.z;
  const a0 = Math.atan2(fx, fz), pk = st.park, keep = Math.min(KEEP(), Math.hypot(p.x - d.x, p.z - d.z)) - 1e-6;
  for (const t of TURN) {
    const ux = Math.sin(a0 + t), uz = Math.cos(a0 + t);
    for (let k = 1; k <= 3 * far; k++) {
      const x = p.x + ux * k, z = p.z + uz * k;
      if (!(x > pk[0] + INSET && x < pk[2] - INSET && z > pk[1] + INSET && z < pk[3] - INSET)) break;
      if (Math.hypot(x - d.x, z - d.z) < far || Math.hypot(x - o.x, z - o.z) < far || solidAt(game, x, z)) continue;
      if (segFrom(d.x, d.z, p.x, p.z, x, z) < keep) break;
      return [x, z];
    }
  }
  return wayOut(game, p.x, p.z);
}
function segFrom(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2)) : 0;
  return Math.hypot(ax + vx * t - px, az + vz * t - pz);
}
function solidAt(game, x, z) {
  for (const q of game.solidRects || []) if (x > q[0] - CLEAR && x < q[2] + CLEAR && z > q[1] - CLEAR && z < q[3] + CLEAR) return true;
  return false;
}

function letGo(game, q, s) {
  if (q.kind === 'dog') {
    q.leaveT = Math.max(q.leaveT || 0, s);
    if (q.owner) q.owner.leaveT = Math.max(q.owner.leaveT || 0, s);
  } else if (Object.hasOwn(q, 'pose')) q.leaveT = Math.max(q.leaveT || 0, s);
  else if (q.restT !== undefined && game.calls && q === game.calls.list[q.kind]) q.restT = Math.max(q.restT, s);
}

function missed(game, P, tr) {
  game.events.push('missed');
  P.last = { kind: tr.kind, pull: tr.pull, at: game.time, target: tr.target };
  tr.phase = 'go';
  setOff(game.dog, game, tr.target);
}

function reached(game, P, tr) {
  const d = game.dog, E = TUNE.park, r = Math.hypot(tr.x - d.x, tr.z - d.z);
  if (tr.target.scraps && !tr.target.eaten && r <= E.gulpReach) {
    tr.target.eaten = true;
    for (const s of game.fx.bits) if (s.on && Math.hypot(s.x - tr.x, s.z - tr.z) < 0.5) s.on = false;
    game.events.push('park:gulp');
  } else if (tr.target === P.cat && P.cat.phase === 'sit' && r <= E.catScare) {
    P.cat.phase = 'off'; P.cat.t = 0;
    game.events.push('park:hiss');
  }
}

function gone(game, tr) {
  const q = tr.target;
  if (q === game.courtBall) return q.state !== 'loose' && q.state !== 'nosed';
  if (q.kind === 'dog') return !(game.parkDogs || []).includes(q);
  if (Object.hasOwn(q, 'pose')) return !game.cast.includes(q);
  if (q === game.park.cat) return !q.on;
  if (q.scraps) return !!q.eaten;
  return !q.on || q.phase === 'fly';
}

function end(game, P, tr) {
  if (P.on === tr) P.on = null;
}

function age(game, P, dt) {
  const E = TUNE.park, o = game.owner, d = game.dog, cat = P.cat;
  for (let i = P.came.length - 1; i >= 0; i--) {
    const item = P.came[i];
    item.t += dt;
    if (P.on && P.on.item === item) continue;
    if (item.done) keepOn(game, item);
    if (passed(item)) { leave(game, item); P.came.splice(i, 1); continue; }
    if (item.t < E.stay && !item.done) continue;
    if (away(item.people, o, d, E.see) && away(item.dogs, o, d, E.see) || item.t >= 2 * E.stay) { leave(game, item); P.came.splice(i, 1); }
  }
  if (cat.on) {
    cat.t += dt;
    if (cat.phase === 'sit' && cat.t >= E.stay && !(P.on && P.on.target === cat)) { cat.phase = 'off'; cat.t = 0; }
    if (cat.phase === 'off' && cat.t >= E.catDrop) cat.on = false;
  }
}
const passed = item => item.people.some(p => p.line && p.dir < 0);
const away = (list, o, d, r) => list.every(q => Math.hypot(q.x - o.x, q.z - o.z) > r && Math.hypot(q.x - d.x, q.z - d.z) > r);
function leave(game, item) {
  for (const q of item.dogs) dropParkDog(game, q);
  for (const p of item.people) if (game.cast.includes(p)) dropPerson(game, p);
}
