import { spotOf, landed } from './poo.js?v=0da81a3';
import { sees, crime, startAccident } from './ownerbrain.js?v=0da81a3';
import { goNow } from './peanutmode.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { go } from './peanut/core.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { onToilet } from './helper.js?v=0da81a3';
import { SAY } from './peanutwords.js?v=0da81a3';

const OUT_ALONG = 0.6;
const WIPE_AT = 0.4;
const WATCH = 1.0;

export function createAccidents() { return { n: 0, last: null, pending: null }; }

export function accidentAt(game, x, z) {
  if (!game.daily) return null;
  const s = spotOf(game, x, z);
  return s === 'rug' || s === 'indoors' ? s : null;
}

export function stepAccidents(game, P) {
  const A = P.accidents, d = game.dog;
  if (!A || !A.pending) return;
  const kind = A.pending.kind;
  if (!game.events.includes(kind === 'wee' ? 'weed' : 'pooed')) {
    if (d.state !== 'squat') A.pending = null;
    return;
  }
  mark(game, P, kind, A.pending.spot, true);
}

function mark(game, P, kind, spot, look) {
  const A = P.accidents, Z = game.poo, d = game.dog, b = P.brain;
  A.pending = null;
  const q = kind === 'wee' ? Z.wees[(Z.wn - 1 + Z.wees.length) % Z.wees.length] : Z.last;
  if (!q || !q.on) return null;
  q.acc = true; q.found = false; q.since = game.time;
  let seen = look && b.phase !== 'go' && sees(game, d.x, d.z) && crime(b, game, 'accident', q);
  if (!seen && look && b.phase !== 'go' && game.parkChaosOn && helperSees(game, d.x, d.z) && crime(b, game, 'accident', q)) {
    const h = game.helper.p;
    game.talk = { who: h.id, role: 'notInside', text: SAY.notInside, t: TUNE.talk.for, p: h };
    seen = true;
  }
  A.last = { kind, spot, seen, at: clockHours(game.day) };
  A.n++;
  if (kind === 'wee') P.ev.push('accident:wee');
  else P.ev.push('accident:poo');
  return q;
}

function helperSees(game, x, z) {
  const H = game.helper, h = H && H.p, A = TUNE.asPeanut;
  if (!h || H.phase !== 'up' || h.inBed || onToilet(game) || !game.cast.includes(h)) return false;
  const dx = x - h.x, dz = z - h.z, r = Math.hypot(dx, dz);
  if (r > A.seeFar + 1e-9 || !los(h.x, h.z, x, z, game.sightRects)) return false;
  const a = Math.atan2(dx, dz) - (h.heading || 0);
  return r < 1e-6 || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= A.caught.cone + 1e-9;
}

export function leaveAccidents(game, P) {
  if (P && P.accidents) P.accidents.pending = null;
}

export function accidentHooks(game, params) {
  const P = game.asPeanut, kind = params.get('accident'), d = game.dog, o = game.owner;
  if (!P || !game.daily || (kind !== 'wee' && kind !== 'poo')) return;
  const b = P.brain;
  game.day.walks = game.day.stats.walks = Math.max(1, game.day.walks);
  b.phase = 'home'; b.task = null; b.path = null;
  P.meal.done = true;
  if (d.state !== 'steer') go(d, 'steer', game);
  P.urge = kind; P.urgeT = 0;
  goNow(game, P, false);
  if (!P.accidents.pending) { go(d, 'steer', game); return; }
  landed(game, kind === 'wee' ? 'weed' : 'pooed');
  d.going = null;
  go(d, 'steer', game);
  const phase = params.get('accidentPhase'), set = phase === 'out' || phase === 'wipe';
  const q = mark(game, P, kind, P.accidents.pending.spot, false);
  if (!q || !set) return;
  if (phase === 'out') {
    const yard = game.world.rooms.rear_yard, mx = (yard[0] + yard[2]) / 2, mz = (yard[1] + yard[3]) / 2;
    const dx = mx - d.x, dz = mz - d.z, r = Math.hypot(dx, dz) || 1;
    Object.assign(o, { x: d.x + dx / r * OUT_ALONG, z: d.z + dz / r * OUT_ALONG, vx: 0, vz: 0, heading: Math.atan2(dx, dz), inBed: false });
    startAccident(game, b, q, 'out');
    d.collar = true; P.his.collarT = 0;
    d.slinkT = TUNE.asPeanut.body.slink; d.feel = 'guilty';
  } else {
    Object.assign(o, { x: q.x - WIPE_AT, z: q.z, vx: 0, vz: 0, heading: 0, inBed: false });
    Object.assign(d, { x: q.x + WATCH, z: q.z, vx: 0, vz: 0, heading: -Math.PI / 2 });
    startAccident(game, b, q, 'clean');
    if (o.cue && o.cue.kind === 'wipe') { o.cue.t = o.cue.dur / 2; b.caught.left = o.cue.dur / 2; }
  }
}
