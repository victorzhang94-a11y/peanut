import { inRect } from './geom.js?v=49f6089';
import { STEPS } from './jobwords.js?v=49f6089';
import { heldJob } from './jobs.js?v=49f6089';
import { sendable } from './ownerday.js?v=49f6089';
import { react } from './peanut.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const KINDS = new Set(['binsOut', 'binsIn']);
const WAIT = new WeakMap();

export function wheelsAt(game) {
  const o = game.owner;
  if (!o || o.hands !== 'bins') return null;
  const g = TUNE.hands.bins.gap, h = o.heading || 0;
  return { x: o.x + Math.sin(h) * g, z: o.z + Math.cos(h) * g, heading: h };
}

function outdoors(game, x, z) {
  for (const [id, r] of game.places) if (inRect(x, z, r)) return game.inside.has(id) ? null : r;
  return null;
}

function trip(kind, i) {
  const h = STEPS[kind].hands;
  let s = 0;
  for (let n = 0; n < i; n++) s = h.indexOf(null, s) + 1;
  return [s, h.indexOf(null, s) + 1];
}
function by(j, i) {
  if (j.state === 'done') return 'to';
  const [a, b] = trip(j.kind, i);
  return j.step <= a ? 'from' : j.step < b ? 'wheeled' : 'to';
}

export function binWhere(game, i) {
  const J = game.jobs;
  if (!game.handsOnOn || !J || !game.ownerDay || game.asPeanut) return null;
  let out = null, back = null;
  for (const j of J.list) {
    if (!j.steps) continue;
    if (j.kind === 'binsOut') out = j;
    else if (j.kind === 'binsIn') back = j;
  }
  const a = out ? by(out, i) : 'from';
  if (a !== 'to') return a === 'from' ? 'row' : 'wheeled';
  const b = back ? by(back, i) : 'from';
  return b === 'from' ? 'kerb' : b === 'wheeled' ? 'wheeled' : 'row';
}

export function stepWheels(game, dt, from = 0) {
  const w = game.wheels = wheelsAt(game), d = game.dog, job = heldJob(game);
  if (!w || !d || d.player || !job || !KINDS.has(job.kind)) return;
  const T = TUNE.hands.bins;
  if (Math.hypot(d.x - w.x, d.z - w.z) > T.chaseNear) return;
  const C = job.chased || (job.chased = {});
  if (d.onLead) {
    if (C['look' + job.step]) return;
    C['look' + job.step] = true;
    cue(d, 'lockOn');
    d.cue.lx = w.x; d.cue.lz = w.z;
    return;
  }
  if ((d.state === 'chase' && d.thing && d.thing.id === 'wheels') || !d.thing || !sendable(game)) return;
  const yard = outdoors(game, d.x, d.z);
  if (!yard) return;
  const wait = (WAIT.get(game) || 0) - dt;
  WAIT.set(game, wait);
  if (wait > 0) return;
  const th = d.thing, was = th.id, wind = th.wind, room = th.room;
  th.id = 'wheels'; th.wind = 0; th.room = yard;
  if (!react(d, game, 'chase')) { th.id = was; th.wind = wind; th.room = room; WAIT.set(game, TUNE.hands.retry); return; }
  if (C['chase' + job.step]) return;
  C['chase' + job.step] = true;
  game.events.push('bins:chase');
}
