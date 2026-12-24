import { note, youThink, eventPick } from './ownerday.js?v=e8f617c';
import { dateRand } from './parkwalk.js?v=e8f617c';
import { OUT } from './ownerwords.js?v=e8f617c';
import { waysOut, bolt } from './peanut/escape.js?v=e8f617c';
import { atHome } from './peanut/player.js?v=e8f617c';
import { go } from './peanut/core.js?v=e8f617c';
import { locked } from './checkpoint.js?v=e8f617c';
import { occupied } from './doors.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

const EPS = 1e-6;
const FREE = new Set(['roam', 'follow']);

const AT = new WeakMap();
const fresh = date => ({ barkT: 0, jingleT: 0, got: false, rand: dateRand(date, 'outBolt') });
const side = (O, game) => { let s = AT.get(O); if (!s) AT.set(O, s = fresh(game.date)); return s; };
const outOf = game => (game.ownerDay && game.ownerDay.out) || null;
const gateOf = game => game.doors.find(q => q.id === 'gate') || null;
const GONE = new Set(['shutGate', 'away', 'gone', 'done']);
const visiting = game => !!game.visit && !GONE.has(game.visit.phase);
const undo = game => (visiting(game) ? 'due' : 'open');

export function createOut(game) {
  if (!game.ownerDayOn || !game.daily || eventPick(game.date) !== 'out') return null;
  const O = { state: 'due' };
  AT.set(O, fresh(game.date));
  return O;
}

function free(game) {
  const d = game.dog;
  return !d.player && !d.onLead && !d.loose && !d.frenzy && FREE.has(d.state) && atHome(game, d.x, d.z);
}

export function stepOut(game, dt) {
  const O = outOf(game), d = game.dog, gate = gateOf(game);
  if (!O || !gate || game.asPeanut || d.player) return;
  const s = side(O, game);
  if (O.state === 'due') {
    const v = game.visit;
    if (visiting(game) && gate.open && d.state === 'bolt' && d.boltDoor === gate && game.day && !game.day.ended && !locked(game)) {
      bolted(game, O, s); return;
    }
    if (!v || !v.open) return;
    O.state = gate.open ? 'open' : 'spent';
  }
  if (O.state === 'open') {
    if (!gate.open) { O.state = 'spent'; return; }
    if (!game.day || game.day.ended || locked(game)) return;
    if (d.state === 'bolt' && d.boltDoor === gate) { bolted(game, O, s); return; }
    if (!free(game) || !waysOut(d, game).some(w => w.door === gate)) return;
    if (bolt(d, game, gate, s.rand, game.events)) bolted(game, O, s);
    return;
  }
  if (O.state !== 'bolted') return;
  if (d.loose) s.got = true;
  if (d.onLead) {
    if (!s.got) { O.state = undo(game); return; }
    O.state = 'found';
    game.events.push('out:found');
    gotOut(game);
    return;
  }
  if (!d.loose && s.got) { O.state = 'spent'; return; }
  if (!d.loose) {
    if (d.state !== 'bolt') { O.state = undo(game); s.barkT = s.jingleT = 0; }
    return;
  }
  if (!game.day || game.day.ended || locked(game)) return;
  const T = TUNE.ownerDay.out;
  if ((s.barkT += dt) >= T.barkEvery - EPS) { s.barkT -= T.barkEvery; game.events.push('out:bark'); }
  if ((s.jingleT += dt) >= T.jingleEvery - EPS) { s.jingleT -= T.jingleEvery; game.events.push('out:jingle'); }
}

function bolted(game, O, s) {
  O.state = 'bolted';
  s.barkT = s.jingleT = 0; s.got = false;
  game.events.push('out:bolt');
  youThink(game, OUT.bolt, 'out:bolt');
}

function gotOut(game) {
  if (!game.ownerDay.log.some(l => l.kind === 'gotOut')) note(game, 'gotOut');
}

export function outFade(game) {
  const O = outOf(game), d = game.dog, o = game.owner;
  if (!O || O.state !== 'bolted' || !d.loose || game.asPeanut || !game.day || game.day.ended) return null;
  const [a, b] = TUNE.ownerDay.out.fade, min = TUNE.ownerDay.out.min, m = Math.hypot(d.x - o.x, d.z - o.z);
  if (m <= a) return 1;
  if (m >= b) return min;
  return 1 - (1 - min) * (m - a) / (b - a);
}

export function leaveOut(game) {
  const O = outOf(game);
  if (!O) return;
  const s = side(O, game);
  s.barkT = s.jingleT = 0;
  const gate = gateOf(game);
  if (O.state === 'open') { if (!gate || !gate.open) O.state = 'spent'; return; }
  if (O.state !== 'bolted' || game.owner.ground) return;
  if (s.got || game.dog.loose) gotOut(game);
  O.state = 'spent';
  if (gate && gate.open && !occupied(gate, game.bodies.map(b => [b.x, b.z]))) { gate.open = false; gate.t = 0; gate.hold = 0; }
}


export function outHook(game) {
  const OD = game.ownerDay, gate = gateOf(game), foot = game.street && game.street.footpath;
  if (!OD || !gate || !foot) return;
  let O = OD.out;
  if (!O) { O = OD.out = { state: 'due' }; AT.set(O, fresh(game.date)); }
  const s = side(O, game), d = game.dog, o = game.owner;
  if (!gate.open) { gate.open = true; gate.t = 1; }
  O.state = 'bolted'; s.got = true; s.barkT = s.jingleT = 0;
  Object.assign(o, { x: gate.cx, z: gate.cz + 1.6, vx: 0, vz: 0, heading: Math.PI, inBed: false, couch: false, ground: false });
  const x = gate.cx - TUNE.ownerDay.out.hook, z = (foot[1] + foot[3]) / 2;
  Object.assign(d, { x, z, vx: 0, vz: 0, heading: -Math.PI / 2, onLead: false, loose: true, out: [x, z], path: null, target: null, want: null, holds: null, frenzy: false });
  if (game.leadAt === 'dog') game.leadAt = 'hand';
  go(d, 'loose', game);
}
