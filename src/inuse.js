import { deskFor } from './work.js?v=0da81a3';
import { OTHER } from './helper.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const EPS = 1e-9;
const T = () => TUNE.inUse;

export function createInUse(game) {
  if (!game.parkChaosOn) return null;
  return { washT: 0, kettleT: 0, atKitchen: false, held: null };
}

const atSpot = (game, key) => { const h = game.helper; return !!h && h.phase === 'up' && h.key === key && !!h.at && !h.trip && !h.swim; };

export function stepInUse(game, dt) {
  const I = game.inUse;
  if (!I || !(dt > 0)) return;
  const u = game.use;
  if (u && u.id === 'washer') I.washT = T().washer.run;
  else I.washT = Math.max(0, I.washT - dt);
  const k = atSpot(game, 'kitchen');
  if (k && !I.atKitchen) I.kettleT = T().kettle.boil;
  else I.kettleT = Math.max(0, I.kettleT - dt);
  if (!k) I.kettleT = 0;
  I.atKitchen = k;
}

let WASH_AT = null;
const washAt = () => {
  if (WASH_AT === null) {
    const A = TUNE.cozy.jobs.appear, k = Object.keys(A).find(h => A[h].includes('washing'));
    WASH_AT = k === undefined ? -1 : Number(k);
  }
  return WASH_AT;
};
function loadFinishing(game) {
  const J = game.jobs, at = washAt();
  if (!J || at < 0 || !game.day || J.list.some(j => j.kind === 'washing')) return false;
  const h = clockHours(game.day);
  return h >= at - T().washer.before - EPS && h < at - EPS;
}

const SHOWERS = new WeakMap();
const showersOf = world => {
  let s = SHOWERS.get(world);
  if (!s) SHOWERS.set(world, s = world.things.filter(t => t.kind === 'shower').map(t => t.id));
  return s;
};

export function inUseNow(game, out = {}) {
  const I = game.inUse;
  if (!I) return null;
  const u = game.use, id = u ? u.id : null, on = game.on || {}, v = game.vac, held = I.held || NONE, D = game.daily;
  out.tv = !!on.tv || held.has('tv');
  out.kettle = I.kettleT > 0 || held.has('kettle');
  out.coffee = id === 'coffee' || (!!game.cup && game.cup.state === 'filling') || held.has('coffee');
  const sh = showersOf(game.world);
  out.shower = id === 'shower' && u.thing ? sh[Math.max(0, u.thing.spots.indexOf(u.spot))] || null
    : held.has('shower') ? sh[held.has('shower:1') ? 1 : 0] || null : null;
  out.washer = id === 'washer' || I.washT > 0 || loadFinishing(game) || held.has('washer');
  out.vacuum = (!!v && (!!on.vacuum || !!v.back) && !v.stuck && !(v.route && v.parked)) || held.has('vac');
  const desks = out.desks || (out.desks = []);
  desks.length = 0;
  if ((u && u.working) || held.has('desk')) desks.push(deskFor(game.world, game.who).id);
  if (atSpot(game, 'office') || held.has('desk:theirs')) {
    const d = deskFor(game.world, OTHER[game.who] || 'emily').id;
    if (!desks.includes(d)) desks.push(d);
  }
  out.fan = 0;
  if (D && D.twist === 'hot') {
    const h = game.day ? clockHours(game.day) : 0, H = TUNE.daily.hot.hours;
    out.fan = h >= H[0] - EPS && h < H[1] - EPS ? 2 : 1;
  }
  return out;
}
const NONE = new Set();

export function inUseHook(game, spec) {
  const I = game.inUse;
  if (!I) return;
  const list = (spec || '').split(',').map(s => s.trim()).filter(Boolean);
  I.held = list.length ? new Set(list.flatMap(s => (s.startsWith('shower:') ? [s, 'shower'] : [s]))) : null;
  if (I.held && I.held.has('tv') && game.on) game.on.tv = true;
  if (I.held && I.held.has('vac') && game.vac && game.on && !game.on.vacuum) {
    const v = game.vac;
    game.on.vacuum = true; v.leg = 0; v.t = 0; v.back = false;
  }
}
