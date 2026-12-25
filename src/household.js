import { note, sendable, openNear, youFree, ownerOn, ownerPicks, errandDue } from './ownerday.js?v=49f6089';
import { errand, onErrand, atErrand } from './jobs.js?v=49f6089';
import { dockNow, thingsOf } from './things.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { go, next } from './peanut/core.js?v=49f6089';
import { vacJammed, unjam } from './vacrun.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const EPS = 1e-6;
const T = () => TUNE.ownerDay.house;

export function createHouse(game) {
  if (!game.ownerDayOn || !game.daily) return null;
  const pick = ownerPicks(game.date).house;
  return pick ? record(pick.kind, pick.at) : null;
}

const record = (kind, at) => ({ kind, at, state: 'due', wasStuck: false, barked: false, sausages: false, beepT: 0, boutT: 0, runT: 0, openT: 0, eatT: 0, findT: 0, onSausages: false, tryT: 0 });
const houseOf = game => (game.ownerDay && game.ownerDay.house) || null;
const live = game => ownerOn(game) && !game.asPeanut && !!game.day && !game.day.ended;

export const fridgeOpen = game => { const H = houseOf(game); return !!H && H.kind === 'fridge' && H.state === 'open'; };

export const fridgeSpot = game => thingsOf(game.world).find(t => t.id === 'fridge').spots[0];
const vacSpot = [0, 0];

export function houseOffers(game) {
  const fridge = fridgeSpot(game), R = TUNE.things.reach;
  return [
    { key: 'freeVac', ownerDay: true, at: g => { vacSpot[0] = g.vac.x; vacSpot[1] = g.vac.z; return vacSpot; }, reach: R + 0.4, sight: true, rank: T().rank,
      when: g => live(g) && ((houseOf(g) && houseOf(g).state === 'stuck') || vacJammed(g)) && youFree(g) },
    { key: 'shutFridge', ownerDay: true, at: () => fridge.at, reach: R, sight: true, rank: T().rank,
      when: g => live(g) && fridgeOpen(g) && youFree(g) },
  ];
}

export function barkSpot(game) {
  const v = game.vac, p = T().vac.stuck, gap = T().yap.gap;
  return openNear(game, [(v.stuck ? v.x : p[0]), (v.stuck ? v.z : p[1]) - gap]);
}


function startVac(game, H) {
  const v = game.vac;
  game.on.vacuum = true; v.leg = 0; v.t = 0; v.back = false; v.jam = null; v.stuck = false;
  H.state = 'on'; H.runT = 0;
  game.events.push('vac:auto');
}

function stepVac(game, H, dt, from) {
  const v = game.vac, d = game.dog, X = T().vac;
  if (H.state === 'due') {
    if (clockHours(game.day) < H.at - EPS) return;
    if (game.on.vacuum || v.back || v.leg !== -1 || (game.use && game.use.id === 'vacuum')) return;
    startVac(game, H);
    return;
  }
  if (H.state === 'on') {
    if (v.back || !game.on.vacuum) { v.jam = null; H.state = 'done'; return; }
    if (!v.jam && (H.runT += dt) >= X.stuckAfter - EPS) v.jam = [...X.stuck];
    if (!v.stuck) return;
    H.state = 'stuck'; H.beepT = X.beepEvery; H.boutT = 0; H.wasStuck = true;
    game.events.push('vac:stuck');
  }
  if (H.state !== 'stuck') return;
  if (!v.stuck) { H.state = 'done'; return; }
  if ((H.beepT -= dt) <= EPS) { H.beepT += X.beepEvery; game.events.push('vac:beep'); }
  if (d.yapOf !== 'alarm') for (let i = from; i < game.events.length; i++) if (game.events[i] === 'yap:bark') H.barked = true;
  H.boutT = d.state === 'yap' && d.yap ? d.yap.t : 0;
  H.tryT -= dt;
  const waiting = errandDue(game);
  if (d.state === 'yap' && waiting) go(d, next(d), game);
  if (d.state === 'yap' || waiting || H.tryT > 0 || !sendable(game)) return;
  H.tryT = TUNE.ownerDay.stash.retry;
  d.yapAt = barkSpot(game);
  go(d, 'yap', game);
}

export function freeVac(game) {
  if (vacJammed(game)) return unjam(game);
  const H = houseOf(game), v = game.vac, d = game.dog;
  if (!H || H.kind !== 'vacuum' || H.state !== 'stuck') return false;
  cue(game.owner, 'crouch');
  v.stuck = false; v.jam = null; v.back = true;
  H.state = 'freed';
  if (d.state === 'yap' && d.yapOf !== 'alarm') go(d, next(d), game);
  d.zoom = Math.max(0, d.zoom - T().vac.calm);
  game.events.push('vac:freed');
  if (H.barked) note(game, 'vacuum');
  return true;
}


function stepFridge(game, H, dt) {
  const d = game.dog, F = T().fridge;
  if (H.state === 'due') {
    if (clockHours(game.day) < H.at - EPS) return;
    H.state = 'open'; H.openT = 0; H.beepT = 0;
    game.events.push('fridge:open');
  }
  if (H.state !== 'open') return;
  if ((H.openT += dt) >= F.beepAfter - EPS && (H.beepT -= dt) <= EPS) { H.beepT += F.beepEvery; game.events.push('fridge:beep'); }
  if (H.onSausages) {
    if (!onErrand(d, 'sausages')) { H.onSausages = false; H.eatT = 0; return; }
    if (!atErrand(d, 'sausages')) return;
    if (!H.sausages) {
      if ((H.findT += dt) < F.findFor - EPS) return;
      H.sausages = true; H.eatT = 0;
      cue(d, 'chew', F.eatFor);
      game.events.push('fridge:sausages');
      note(game, 'sausages');
      return;
    }
    if ((H.eatT += dt) >= F.eatFor - EPS) { H.onSausages = false; go(d, next(d), game); }
    return;
  }
  if (H.sausages) return;
  H.tryT -= dt;
  if (H.tryT > 0 || !sendable(game)) return;
  H.tryT = TUNE.ownerDay.stash.retry;
  const s = fridgeSpot(game);
  if (errand(game, 'wanderIn', openNear(game, s.at), s.look, F.findFor + F.eatFor + 1, 'sausages')) { H.onSausages = true; H.findT = 0; }
}

export function shutFridge(game) {
  const H = houseOf(game), d = game.dog;
  if (!fridgeOpen(game)) return false;
  H.state = 'shut';
  if (onErrand(d, 'sausages') && !H.sausages) go(d, next(d), game);
  H.onSausages = false;
  game.events.push('fridge:shut');
  return true;
}


export function stepHouse(game, dt, from = game.events.length) {
  const H = houseOf(game);
  if (!game.day || game.asPeanut) return;
  if (!game.day.ended) stepAlarm(game, dt);
  if (!H) return;
  if (game.day.ended) { endHouse(game, H); return; }
  if (H.kind === 'vacuum') stepVac(game, H, dt, from);
  else stepFridge(game, H, dt);
}


function stepAlarm(game, dt) {
  const S = game.stove, d = game.dog, A = game.world.smokeAlarm;
  if (!S || !A || !S.alarm) return;
  const waiting = errandDue(game);
  if (d.state === 'yap' && d.yapOf === 'alarm' && waiting) go(d, next(d), game);
  if (d.state === 'yap' || waiting || (S.tryT -= dt) > 0 || !sendable(game)) return;
  S.tryT = TUNE.ownerDay.stash.retry;
  barkAt(game, alarmSpot(game));
}
const alarmSpot = game => openNear(game, game.world.smokeAlarm.bark);
function barkAt(game, at) {
  const d = game.dog;
  d.yapAt = at;
  go(d, 'yap', game);
  d.yapOf = 'alarm';
}

export function alarmHook(game) {
  const d = game.dog;
  if (!game.world.smokeAlarm || !game.stove || !game.stove.alarm) return;
  d.holds = null; d.want = null; d.onLead = false; d.loose = false;
  const at = alarmSpot(game);
  Object.assign(d, { x: at[0], z: at[1], vx: 0, vz: 0, path: null, target: null });
  barkAt(game, at);
  d.yap.there = true;
}

function herself(game, H) {
  const d = game.dog;
  if (d.state === 'yap' || (H.onSausages && onErrand(d, 'sausages'))) go(d, next(d), game);
  H.onSausages = false;
  if (H.sausages && d.cue && d.cue.kind === 'chew') d.cue.dur = d.cue.t = 0;
}

function endHouse(game, H) {
  if (H.kind === 'vacuum' && (H.state === 'on' || H.state === 'stuck')) {
    dockNow(game.vac); game.on.vacuum = false;
    H.state = 'done';
  }
  herself(game, H);
}

export function leaveHouse(game) {
  const H = houseOf(game);
  if (!H) return;
  if (H.kind === 'vacuum' && (H.state === 'on' || H.state === 'stuck')) {
    dockNow(game.vac); game.on.vacuum = false;
    H.state = 'done';
  }
  herself(game, H);
}

export function houseHook(game, kind) {
  const OD = game.ownerDay, d = game.dog;
  if (!OD || !game.day) return;
  if (!OD.house || OD.house.kind !== kind) OD.house = record(kind, kind === 'vacuum' ? T().vacAt : clockHours(game.day));
  const H = OD.house;
  d.holds = null; d.want = null; d.onLead = false; d.loose = false;
  if (kind === 'vacuum') {
    const v = game.vac, p = T().vac.stuck;
    game.on.vacuum = true; v.leg = 0; v.t = 0; v.back = false; v.jam = [...p]; v.stuck = true; v.x = p[0]; v.z = p[1];
    H.state = 'stuck'; H.beepT = T().vac.beepEvery;
    const at = barkSpot(game);
    Object.assign(d, { x: at[0], z: at[1], vx: 0, vz: 0, path: null, target: null, yapAt: at });
    go(d, 'yap', game);
    d.yap.there = true;
    return;
  }
  H.state = 'open'; H.openT = 0; H.beepT = 0;
  const s = fridgeSpot(game), at = openNear(game, s.at);
  Object.assign(d, { x: at[0], z: at[1], vx: 0, vz: 0, path: null, target: null });
  go(d, 'roam', game);
  if (errand(game, 'wanderIn', at, s.look, T().fridge.findFor + T().fridge.eatFor + 1, 'sausages')) { H.onSausages = true; H.findT = 0; d.thing.at = true; }
}
