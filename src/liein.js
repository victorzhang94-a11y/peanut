import { inRect } from './geom.js?v=0da81a3';
import { clockHours, clockRunning } from './day.js?v=0da81a3';
import { intoBed } from './owner.js?v=0da81a3';
import { errand, onErrand, atErrand } from './jobs.js?v=0da81a3';
import { locked } from './checkpoint.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const EPS = 1e-9;
const PERCH = { x: 0, y: 0, z: 0, curl: true }, FLOOR = [0, 0], LOOK = [0, 0];

const yours = game => !game.asPeanut && !(game.dog && game.dog.player);
const partnerIn = game => { const h = game.helper; return !!h && h.phase === 'bed' && !!h.p.inBed; };
const running = game => !!game.day && !game.day.ended;
const state = game => game.liein || (game.liein = { curled: false, askT: 0 });

export function canCuddle(game) {
  const o = game.owner;
  return yours(game) && running(game) && o.inBed && !o.cuddling && partnerIn(game);
}

export function cuddle(game) {
  if (!canCuddle(game)) return false;
  const day = game.day;
  game.owner.cuddling = true; game.helper.p.cuddle = true;
  clockRunning(game, 'liein', true);
  game.events.push('cuddle');
  if (!day.cuddled) { day.cuddled = true; game.events.push('hug'); }
  return true;
}

export function canLieIn(game) {
  const o = game.owner, d = game.dog, day = game.day, J = game.jobs;
  if (!yours(game) || !running(game) || day.moments.bedtime || clockHours(day) >= TUNE.day.bedtime - EPS) return false;
  if (o.inBed || o.couch || o.swimming || o.carrying || o.bowledT > 0 || game.use || game.bench || game.match) return false;
  if ((J && (J.chair || J.stretch)) || (game.poo && game.poo.bagT > 0) || locked(game) || game.fading) return false;
  return !d.onLead && !d.frenzy && !d.loose;
}

export function backToBed(game) {
  if (!canLieIn(game)) return false;
  intoBed(game.owner);
  const L = state(game);
  L.curled = false; L.askT = TUNE.liein.ask;
  clockRunning(game, 'liein', true);
  game.events.push('bed:back');
  ask(game);
  return true;
}

export function stepLieIn(game, dt) {
  const o = game.owner, h = game.helper, d = game.dog;
  if (o.cuddling && (!o.inBed || !partnerIn(game) || !yours(game))) o.cuddling = false;
  if (h && h.p.cuddle && !o.cuddling) h.p.cuddle = false;
  if (o.lieIn && (!o.inBed || !yours(game))) o.lieIn = false;
  const late = !!game.day && !!game.day.moments.bedtime;
  const run = o.inBed && (o.cuddling || o.lieIn) && !late;
  if (game.day && !!game.day.run.liein !== run) clockRunning(game, 'liein', run);
  if (!o.lieIn || !running(game) || late) { down(game); return; }
  const L = state(game), there = atErrand(d, 'bed');
  if (there) d.perch = PERCH;
  else if (d.perch === PERCH) d.perch = null;
  if (there && !L.curled) { L.curled = true; game.events.push('bed:curl'); }
  if (!L.curled && !onErrand(d, 'bed') && (L.askT -= dt) <= EPS) { L.askT = TUNE.liein.ask; ask(game); }
}

function ask(game) {
  const o = game.owner, d = game.dog, b = o.bed, T = TUNE.liein;
  if (d.player || d.onLead || d.loose || d.frenzy || !inside(game, d.x, d.z) || Math.hypot(d.x - o.x, d.z - o.z) > T.curlReach) return false;
  const x = b.x + T.side, foot = b.z + b.d / 2;
  FLOOR[0] = x; FLOOR[1] = foot + T.floor;
  LOOK[0] = o.x; LOOK[1] = o.z;
  PERCH.x = x; PERCH.y = T.up; PERCH.z = foot - T.foot;
  return errand(game, 'wanderIn', FLOOR, LOOK, TUNE.cozy.jobs.chairStay, 'bed');
}

function down(game) {
  const d = game.dog;
  if (d.perch === PERCH) d.perch = null;
  if (onErrand(d, 'bed')) d.thing.left = Math.min(d.thing.left, TUNE.things.sitFor);
}

function inside(game, x, z) {
  const w = game.world, ids = w.indoor;
  for (let i = 0; i < ids.length; i++) if (inRect(x, z, w.rooms[ids[i]])) return true;
  return false;
}
