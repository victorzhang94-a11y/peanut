import { dateRand } from './parkwalk.js?v=e8f617c';
import { TOILET } from './ownerwords.js?v=e8f617c';
import { textLine } from './texts.js?v=e8f617c';
import { onToilet as on, victorsMorning } from './helper.js?v=e8f617c';
import { sendable } from './ownerday.js?v=e8f617c';
import { go, next } from './peanut/core.js?v=e8f617c';
import { inRect } from './geom.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

export const onToilet = game => victorsMorning(game) && on(game);
const T = () => TUNE.toilet;
const EPS = 1e-9;
const FOURTH = 3;

const DOORS = new WeakMap();
function doorOf(world) {
  let D = DOORS.get(world);
  if (D) return D;
  const r = world.rooms.ens, b = world.rooms.bed1;
  const d = world.doors.find(q => !q.exterior && q.o === 'h' && q.a >= r[0] - EPS && q.b <= r[2] + EPS &&
    (Math.abs(q.c - r[1]) < 0.2 || Math.abs(q.c - r[3]) < 0.2) && inRect((q.a + q.b) / 2, q.c - 0.15 * Math.sign(r[1] + r[3] - 2 * q.c), b));
  const mid = d ? [(d.a + d.b) / 2, d.c] : [(r[0] + r[2]) / 2, r[1]];
  const out = d ? -Math.sign(r[1] + r[3] - 2 * d.c) : -1;
  DOORS.set(world, D = { mid, wait: [mid[0], mid[1] + out * T().sitOut] });
  return D;
}
export const doorway = world => doorOf(world).mid;
export const waitAt = world => doorOf(world).wait;
export const firstLine = date => Math.min(2, Math.floor(dateRand(date, 'toilet')() * 3));

export const createToilet = game => (game.ownerDayOn && game.daily ? { k: 0, last: -1, gapT: TUNE.toilet.gap, waitT: 0 } : null);
const toiletOf = game => (game.ownerDay && game.ownerDay.toilet) || null;

const looking = game => { const o = game.owner, R = game.world.rooms; return inRect(o.x, o.z, R.bed1) || inRect(o.x, o.z, R.ens); };
const ringing = game => { const w = game.work; return !!w && (!!w.phone || !!w.play || (!!w.now && !w.joined)); };
const waiting = d => d.state === 'toiletWait' && !!d.toiletSat;

export function stepToilet(game, dt) {
  const W = toiletOf(game);
  if (!W || game.asPeanut || !game.day || game.day.ended || !(dt > 0)) return;
  const X = T(), o = game.owner, d = game.dog;
  W.gapT += dt;
  if (!onToilet(game)) return;
  W.waitT += dt;
  if (W.waitT >= X.waitEvery - EPS && sendable(game) && !d.carried && !o.carrying) { W.waitT = 0; go(d, 'toiletWait', game); }
  if (W.gapT < X.gap - EPS || o.inBed || (game.thought && !game.thought.quiet) || textLine(game) || ringing(game) || !looking(game)) return;
  const mid = doorway(game.world), off = Math.hypot(o.x - mid[0], o.z - mid[1]);
  let i = -1;
  if (waiting(d) && off <= X.see + EPS && W.last !== FOURTH) i = FOURTH;
  else if (off <= X.near + EPS) i = (firstLine(game.date) + W.k++) % 3;
  if (i < 0) return;
  W.last = i; W.gapT = 0;
  game.thought = { text: TOILET[i], t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you', key: 'toilet:' + i };
  game.events.push('my:toilet');
}

export function leaveToilet(game) {
  const d = game.dog;
  if (toiletOf(game) && d.state === 'toiletWait') go(d, next(d), game);
}

export function toiletHook(game) {
  const W = toiletOf(game), h = game.helper;
  if (!W || !h || !victorsMorning(game) || !game.day) return;
  if (!on(game)) {
    const w = h.w.toilet, p = h.p;
    Object.assign(h, { phase: 'up', key: 'toilet', trip: null, swim: null, at: w, seat: w });
    Object.assign(p, { x: w.x, z: w.z, vx: 0, vz: 0, heading: Math.atan2(w.face[0] - w.x, w.face[1] - w.z), pose: 'sit', path: null, goal: null,
      spot: w, inBed: false, pause: true, still: true, onFloor: false, swimming: false });
  }
  const mid = doorway(game.world), at = waitAt(game.world), o = game.owner, d = game.dog, X = T();
  const [dx, dz] = X.hook;
  Object.assign(o, { x: mid[0] + dx, z: mid[1] + dz, vx: 0, vz: 0, heading: Math.atan2(-dx, -dz), inBed: false, couch: false, ground: false });
  Object.assign(d, { x: at[0], z: at[1], vx: 0, vz: 0, path: null, target: null, onLead: false, loose: false, frenzy: false, want: null, holds: null });
  if (game.leadAt === 'dog') game.leadAt = 'hook';
  go(d, 'toiletWait', game);
  d.toiletSat = true; d.toiletT = 0;
  W.gapT = X.gap;
}
