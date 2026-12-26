import { note, openNear, youThink, youIdle } from './ownerday.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { LOST } from './ownerwords.js?v=f075809';
import { CONTEXT } from './context.js?v=f075809';
import { cue } from './react.js?v=f075809';
import { go, next } from './peanut/core.js?v=f075809';
import { openCell } from './route.js?v=f075809';
import { findPath } from './nav.js?v=f075809';
import { crateHas } from './crate.js?v=f075809';
import { inRect } from './geom.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

const EPS = 1e-6;
const PEN = 'laundry';
const TRIES = 16;
const VIEW = { clear: [0.25, 1.0], wide: 0.3, step: 0.25, you: 1.2, her: [0.6, 0.35] };
const LOOKS = new Set(['roam', 'follow', 'ask', 'content', 'sit', 'plant', 'lookback', 'sniff', 'wait', 'watch']);

export function lostPick(date) {
  const r = dateRand(date, 'ownerLost');
  if (!(r() < TUNE.ownerDay.lost.days)) return null;
  return r() < 0.5 ? 'keys' : 'sunglasses';
}

const FLOORS = new WeakMap();
function floorRooms(world) {
  let list = FLOORS.get(world);
  if (!list) {
    list = [];
    for (const f of world.floors) if (f.kind === 'room' && f.place !== PEN && world.rooms[f.place] && !list.includes(f.place)) list.push(f.place);
    FLOORS.set(world, list);
  }
  return list;
}
function floorAt(game, x, z) {
  const list = floorRooms(game.world), rooms = game.world.rooms;
  for (let i = 0; i < list.length; i++) if (inRect(x, z, rooms[list[i]])) return list[i];
  return null;
}

const AT = new WeakMap();
const side = L => { let s = AT.get(L); if (!s) AT.set(L, s = fresh()); return s; };
const fresh = () => ({ room: null, hintT: 0, youIn: null, herIn: null, held: false, squintT: 0 });
const lostOf = game => (game.ownerDay && game.ownerDay.lost) || null;

export function createLost(game) {
  if (!game.ownerDayOn || !game.daily) return null;
  const kind = lostPick(game.date);
  if (!kind) return null;
  const L = { kind, state: 'hidden', rooms: new Set(), at: null };
  AT.set(L, fresh());
  CONTEXT.lostGet = LOST[kind].get;
  return L;
}

export const lostAsked = game => { const L = lostOf(game); return !!L && L.state === 'asked' && !game.asPeanut; };
export const lostBlocks = game => lostAsked(game) && lostOf(game).kind === 'keys';
export const lostLine = (game, which) => { const L = lostOf(game); return (L && LOST[L.kind] && LOST[L.kind][which]) || ''; };

const PUT = { sunglasses: { on: 'bed1_bedside', at: [-0.1, -0.03, 0.092], room: 'bed1' }, keys: { on: 'dining_table', at: [-0.76, -0.04, 0], room: 'dining' } };
const ON = { x: 0, z: 0, up: 0, room: '' };
function putOn(game, L) {
  const P = PUT[L.kind];
  if (!P || !game.parkChaosOn) return null;
  const T = game.world.things || [];
  for (let i = 0; i < T.length; i++) if (T[i].id === P.on) { ON.x = T[i].x + P.at[0]; ON.z = T[i].z + P.at[1]; ON.up = T[i].h + P.at[2]; ON.room = P.room; return ON; }
  return null;
}

const SPOT = { kind: '', x: 0, z: 0, up: 0 };
export function lostAt(game) {
  const L = lostOf(game);
  if (!L || L.state === 'found' || game.asPeanut) return null;
  const b = putOn(game, L);
  if (b) { SPOT.kind = L.kind; SPOT.x = b.x; SPOT.z = b.z; SPOT.up = b.up; return SPOT; }
  if (L.state !== 'asked' || !L.at) return null;
  SPOT.kind = L.kind; SPOT.x = L.at[0]; SPOT.z = L.at[1]; SPOT.up = 0;
  return SPOT;
}

export function stepLost(game, dt, from = 0) {
  const L = lostOf(game), d = game.dog;
  if (!L || game.asPeanut || d.player) return;
  CONTEXT.lostGet = LOST[L.kind].get;
  if (L.state === 'hidden') {
    const r = floorAt(game, d.x, d.z);
    if (r) L.rooms.add(r);
    if (!game.day || game.day.ended) return;
    for (let i = from; i < game.events.length; i++) if (game.events[i] === 'gotLead') { ask(game, L); break; }
    return;
  }
  if (L.state === 'asked') { hint(game, L, dt); squint(game, L, dt); }
}

function ask(game, L) {
  place(game, L);
  L.state = 'asked';
  game.events.push('lost:need');
  youThink(game, LOST[L.kind].need, 'lost:need');
}

function place(game, L) {
  const b = putOn(game, L);
  if (b) { L.at = [b.x, b.z]; Object.assign(side(L), { room: b.room, hintT: 0 }); return true; }
  const s = side(L), list = floorRooms(game.world).filter(r => L.rooms.has(r)), rooms = game.world.rooms;
  const people = game.personGrid || game.grid, hall = openNear(game, mid(rooms.entry)), r = dateRand(game.date, 'lostSpot');
  const fits = (room, p) => floorAt(game, p[0], p[1]) === room && openCell(game.grid, p[0], p[1]) && openCell(people, p[0], p[1]) &&
    !(game.crate && crateHas(game.crate.pose, p[0], p[1], TUNE.body.r)) && !!findPath(people, hall, p);
  const set = (room, p) => { L.at = [p[0], p[1]]; s.room = room; s.hintT = 0; return true; };
  if (list.length) {
    for (let k = 0; k < TRIES; k++) {
      const room = list[Math.min(list.length - 1, Math.floor(r() * list.length))], q = rooms[room];
      const p = openNear(game, [q[0] + r() * (q[2] - q[0]), q[1] + r() * (q[3] - q[1])]);
      if (fits(room, p)) return set(room, p);
    }
    for (const room of list) { const p = openNear(game, mid(rooms[room])); if (fits(room, p)) return set(room, p); }
  }
  const p = openNear(game, game.hook);
  return set(floorAt(game, p[0], p[1]), p);
}
const mid = q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];

function hint(game, L, dt) {
  const s = side(L), H = TUNE.ownerDay.lost.hint, d = game.dog, o = game.owner, p = L.at, q = p && s.room && game.world.rooms[s.room];
  if (!q || !game.day || game.day.ended || game.fading || !inRect(o.x, o.z, q) || Math.hypot(d.x - p[0], d.z - p[1]) > H.see + EPS ||
    !LOOKS.has(d.state) || d.loose || d.frenzy) { s.hintT = 0; return; }
  if ((s.hintT += dt) < H.every - EPS) return;
  const c = d.cue;
  if (c && c.kind && c.t < c.dur && !looking(d, p)) return;
  s.hintT = 0;
  cue(d, 'stare', H.for);
  d.cue.lx = p[0]; d.cue.lz = p[1]; d.cue.how = 'lost';
}
function squint(game, L, dt) {
  const s = side(L), S = TUNE.ownerDay.lost.squint, o = game.owner;
  if (L.kind !== 'sunglasses' || !Number.isFinite(game.fence) || !(o.z < game.fence) || !game.day || game.day.ended || game.fading ||
    !youIdle(game) || o.posed || o.dizzy > 0) { s.squintT = 0; return; }
  if ((s.squintT += dt) < S.every - EPS) return;
  const c = o.cue;
  if (c && c.kind && c.t < c.dur) return;
  s.squintT = 0;
  cue(o, 'squint', S.for);
}
const looking = (d, p) => !!(d.cue && d.cue.kind === 'stare' && p && d.cue.lx === p[0] && d.cue.lz === p[1]);

const IN = 1e-3;
export function holdLost(game) {
  const L = lostOf(game), o = game.owner, d = game.dog, f = game.fence;
  if (!L || !Number.isFinite(f)) return;
  const s = side(L), on = lostBlocks(game) && d.onLead && !d.loose && !d.player && !game.fading;
  let held = false;
  if (on && s.youIn && o.z < f) { o.z = f + IN; if (o.vz < 0) o.vz = 0; held = true; }
  if (on && s.herIn && d.z < f) { d.z = f + IN; if (d.vz < 0) d.vz = 0; held = true; }
  s.youIn = o.z >= f; s.herIn = d.z >= f;
  if (held && !s.held) { game.events.push('lost:need'); youThink(game, LOST[L.kind].need, 'lost:need'); }
  s.held = held;
}

export function pickUpLost(game) {
  const L = lostOf(game), o = game.owner;
  if (!L || L.state !== 'asked' || !L.at || game.asPeanut) return false;
  if (Math.hypot(o.x - L.at[0], o.z - L.at[1]) > TUNE.ownerDay.lost.reach + EPS) return false;
  L.state = 'found';
  side(L).hintT = 0;
  if (looking(game.dog, L.at)) game.dog.cue.kind = '';
  cue(o, 'crouch');
  game.events.push('lost:found');
  youThink(game, LOST[L.kind].found, 'lost:found');
  note(game, 'lost', { thing: L.kind });
  return true;
}

export function leaveLost(game) {
  const L = lostOf(game);
  if (!L) return;
  const s = side(L);
  s.hintT = 0; s.youIn = s.herIn = null; s.held = false; s.squintT = 0;
  if (looking(game.dog, L.at)) game.dog.cue.kind = '';
}


export function lostHook(game, arg) {
  const OD = game.ownerDay;
  if (!OD) return;
  const kind = Object.hasOwn(LOST, arg) ? arg : (OD.lost && OD.lost.kind) || 'keys';
  let L = OD.lost;
  if (!L) { L = OD.lost = { kind, state: 'hidden', rooms: new Set(), at: null }; AT.set(L, fresh()); }
  L.kind = kind;
  CONTEXT.lostGet = LOST[kind].get;
  const d = game.dog, o = game.owner, sd = side(L);
  sd.youIn = sd.herIn = null;
  if (L.state !== 'asked') {
    L.rooms.clear(); L.rooms.add('living');
    place(game, L);
    L.state = 'asked';
    if (!putOn(game, L)) seen(game, L);
  }
  if (Number.isFinite(game.fence) && o.z < game.fence) return;
  const p = L.at, room = floorAt(game, p[0], p[1]), open = q => floorAt(game, q[0], q[1]) === room && openCell(game.grid, q[0], q[1]);
  const past = [p[0], p[1] + VIEW.you], mine = open(past) ? past : by(game, p, room, 1.2);
  const beside = [-1, 1].map(k => [p[0] + k * VIEW.her[0], p[1] + VIEW.her[1]]).find(q => open(q) && Math.hypot(q[0] - mine[0], q[1] - mine[1]) > 0.6);
  const hers = beside || by(game, p, room, 0.6, mine);
  Object.assign(o, { x: mine[0], z: mine[1], vx: 0, vz: 0, heading: Math.atan2(p[0] - mine[0], p[1] - mine[1]), inBed: false, couch: false, ground: false });
  Object.assign(d, { x: hers[0], z: hers[1], vx: 0, vz: 0, heading: Math.atan2(p[0] - hers[0], p[1] - hers[1]), path: null, target: null, loose: false, want: null, holds: null });
  go(d, 'sit', game);
  cue(d, 'stare', TUNE.ownerDay.lost.hint.for);
  d.cue.lx = p[0]; d.cue.lz = p[1]; d.cue.how = 'lost';
}
function seen(game, L) {
  const p = L.at, room = floorAt(game, p[0], p[1]), people = game.personGrid || game.grid;
  const ok = (x, z) => floorAt(game, x, z) === room && openCell(game.grid, x, z) && openCell(people, x, z) && openCell(game.grid, x, z + VIEW.you);
  const clear = (x, z) => {
    for (let d = VIEW.clear[0]; d <= VIEW.clear[1] + 1e-9; d += VIEW.step) {
      for (const w of [-VIEW.wide, 0, VIEW.wide]) if (!openCell(game.grid, x + w, z - d) && floorAt(game, x + w, z - d)) return false;
    }
    return true;
  };
  if (!room || (ok(p[0], p[1]) && clear(p[0], p[1]))) return;
  const R = game.world.rooms[room];
  let best = null, far = Infinity;
  for (let x = R[0] + VIEW.step / 2; x < R[2]; x += VIEW.step) for (let z = R[1] + VIEW.step / 2; z < R[3]; z += VIEW.step) {
    const k = Math.hypot(x - p[0], z - p[1]);
    if (k < far && ok(x, z) && clear(x, z)) { best = [x, z]; far = k; }
  }
  if (best) L.at = best;
}

function by(game, p, room, r, not = null) {
  for (const k of [r, r * 0.6, r * 1.5]) for (let i = 0; i < 16; i++) {
    const q = openNear(game, [p[0] + Math.cos(i * Math.PI / 8) * k, p[1] + Math.sin(i * Math.PI / 8) * k]);
    if (floorAt(game, q[0], q[1]) === room && openCell(game.grid, q[0], q[1]) && Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.3 &&
      !(not && Math.hypot(q[0] - not[0], q[1] - not[1]) < 0.6)) return q;
  }
  return openNear(game, p);
}
