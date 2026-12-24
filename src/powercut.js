import { note, youThink, eventPick, openNear } from './ownerday.js?v=e8f617c';
import { gaming, stopGame } from './couchgame.js?v=e8f617c';
import { dockNow } from './things.js?v=e8f617c';
import { clockHours } from './day.js?v=e8f617c';
import { atHome } from './peanut/player.js?v=e8f617c';
import { go, next } from './peanut/core.js?v=e8f617c';
import { locked } from './checkpoint.js?v=e8f617c';
import { POWER } from './ownerwords.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';
import { openCell } from './route.js?v=e8f617c';

const FACE = { ways: [Math.PI, Math.PI / 2, -Math.PI / 2], along: [0.25, 0.5, 0.75] };

const EPS = 1e-6;
const FROM = new Set(['roam', 'follow', 'ask']);
const powerOf = game => (game.ownerDay && game.ownerDay.power) || null;

export function createPower(game) {
  if (!game.ownerDayOn || !game.daily || eventPick(game.date) !== 'power') return null;
  return { state: 'due', tv: false };
}

export function powerOut(game) {
  const P = powerOf(game);
  return !!P && P.state === 'off' && !game.asPeanut && !!game.day && !game.day.ended;
}

export function sticks(game) {
  const d = game.dog, o = game.owner;
  return !d.player && !game.asPeanut && !d.onLead && !d.loose && !d.frenzy && !d.holds && !d.needy && !!game.indoors &&
    atHome(game, o.x, o.z) && atHome(game, d.x, d.z);
}

export function stepPower(game, dt) {
  const P = powerOf(game);
  if (!P || game.asPeanut || !game.day) return;
  const T = TUNE.ownerDay.power;
  if (game.day.ended) { if (P.state === 'off') back(game, P, false); return; }
  const hour = clockHours(game.day);
  if (P.state === 'due') {
    if (hour < T.at - EPS) return;
    if (hour >= T.to - EPS) { P.state = 'done'; return; }
    cut(game, P);
  }
  if (P.state !== 'off') return;
  if (hour >= T.to - EPS) { back(game, P, true); return; }
  off(game);
  const d = game.dog;
  if (d.state !== 'stick' && FROM.has(d.state) && !locked(game) && sticks(game)) go(d, 'stick', game);
}

function cut(game, P) {
  if (gaming(game)) stopGame(game);
  P.tv = !!game.on.tv;
  P.state = 'off';
  off(game);
  game.events.push('power:off');
  youThink(game, POWER.off, 'power:off');
  note(game, 'power');
}

function off(game) {
  const u = game.use;
  if (u && (u.id === 'tv' || u.id === 'vacuum')) { game.events.push('cancel:' + u.id); game.use = null; }
  game.on.tv = false;
  if (game.on.vacuum || game.vac.back) { dockNow(game.vac); game.on.vacuum = false; }
}

function back(game, P, loud) {
  P.state = 'on';
  game.on.tv = P.tv;
  if (game.dog.state === 'stick') go(game.dog, next(game.dog), game);
  if (loud) game.events.push('power:on');
}

export function leavePower(game) {
  const d = game.dog;
  if (powerOf(game) && d.state === 'stick') go(d, next(d), game);
}


export function powerHook(game) {
  const OD = game.ownerDay;
  if (!OD || !game.day) return;
  const P = OD.power || (OD.power = { state: 'due', tv: false });
  if (P.state !== 'off') cut(game, P);
  const o = game.owner, d = game.dog, heel = TUNE.ownerDay.power.side - TUNE.ownerDay.around.at;
  const L = TUNE.ownerDay.power.cone.len, clear = a => FACE.along.every(f => openCell(game.grid, o.x + Math.sin(a) * L * f, o.z + Math.cos(a) * L * f));
  const h = o.heading = FACE.ways.find(clear) ?? FACE.ways[0];
  o.vx = o.vz = 0;
  const [x, z] = openNear(game, [o.x - Math.sin(h) * heel, o.z - Math.cos(h) * heel]);
  Object.assign(d, { x, z, vx: 0, vz: 0, heading: h, onLead: false, loose: false, frenzy: false, path: null, target: null, want: null, holds: null });
  if (game.leadAt === 'dog') game.leadAt = 'hand';
  go(d, 'stick', game);
  d.stickSit = true;
}
