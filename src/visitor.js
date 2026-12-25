import { los } from './geom.js?v=49f6089';
import { easeAngle } from './ease.js?v=49f6089';
import { toggleDoor } from './doors.js?v=49f6089';
import { createPerson, addPerson, dropPerson, WHO } from './people.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';
import { overlay } from './lang.js?v=49f6089';
import * as ZH from './zh/visitor.js?v=49f6089';

export const ROSTER = ['wilson', 'tradie', 'mum', 'wilson', 'courier', 'sho', 'wilson', 'abby', 'mum', 'lina'];
export const VISITORS_EN = {
  wilson: { name: 'Wilson', kind: 'guest' }, tradie: { name: 'a tradie', kind: 'delivery' }, mum: { name: 'Mum', kind: 'guest' },
  courier: { name: 'a delivery', kind: 'delivery' }, sho: { name: 'Sho', kind: 'guest' }, abby: { name: 'Abby', kind: 'guest' },
  lina: { name: 'Lina', kind: 'guest' },
};
export const VISITORS = overlay(VISITORS_EN, ZH.VISITORS);
export const ARRIVAL_EN = { guest: "Ding-dong! {name}'s here", delivery: 'Ding-dong! {name}' };
export const ARRIVAL = overlay(ARRIVAL_EN, ZH.ARRIVAL);
const KEY = 'peanutsDay.visit';

const ALONG = 9;
const KERB = 0.4;
const OUT = 0.7, IN = 0.6;
const SIT = 0.65, DEEP = 0.25;
const STAND = 0.35;
const FLOOR = 0.22;
const THERE = 0.25;

export function pickVisitor(store) {
  try {
    const s = store === undefined ? globalThis.localStorage : store;
    const last = Number(s.getItem(KEY));
    const i = s.getItem(KEY) !== null && Number.isInteger(last) && last >= 0 && last < ROSTER.length ? (last + 1) % ROSTER.length : 0;
    s.setItem(KEY, String(i));
    return ROSTER[i];
  } catch {
    return ROSTER[0];
  }
}

const capital = s => s[0].toUpperCase() + s.slice(1);
export const arrivalText = id => {
  const v = VISITORS[id];
  return ARRIVAL[v.kind].replace('{name}', v.kind === 'guest' ? v.name : capital(v.name));
};

export function startVisit(game) {
  if (game.visit) return game.visit;
  const id = Object.hasOwn(VISITORS, game.visitorId || '') ? game.visitorId : ROSTER[0], { name, kind } = VISITORS[id];
  const w = spots(game);
  const p = createPerson({ id, name, kind, look: id, x: w.start[0], z: w.start[1] });
  p.heading = -Math.PI / 2;
  p.goal = { x: 0, z: 0, speed: 0, stop: 0, face: null };
  addPerson(game, p);
  game.visit = { p, id, kind, phase: 'kerb', t: 0, seen: false, open: false, w };
  game.msg.text = arrivalText(id); game.msg.left = TUNE.game.msgSeconds;
  game.events.push('visitor:came');
  return game.visit;
}

export function stepSpot(game, side) {
  const front = game.doors.find(d => d.manual && d.exitTo === 'frontyard');
  return [front.cx + side, front.cz - OUT / 2];
}

function spots(game) {
  const gate = game.doors.find(d => d.kind === 'gate'), front = game.doors.find(d => d.manual && d.exitTo === 'frontyard');
  const kerb = game.world.street.road[1] - KERB, c = game.world.couch, sx = c.x + c.w / 2 - SIT, edge = c.z - c.d / 2;
  return {
    gate, front, start: [gate.cx + ALONG, kerb], opposite: [gate.cx, kerb],
    gateOut: [gate.cx, gate.cz - OUT], gateIn: [gate.cx, gate.cz + IN], doorOut: [front.cx, front.cz - OUT], doorIn: [front.cx, front.cz + IN],
    door: [front.cx, front.cz],
    seat: { x: sx, z: edge + DEEP, pose: 'sit', face: [sx, edge - 10] }, stand: [sx, edge - STAND], floor: [sx, edge - FLOOR],
  };
}

const _by = [];
function everyone(game) {
  const b = game.bodies;
  while (_by.length < b.length) _by.push([0, 0]);
  _by.length = b.length;
  for (let i = 0; i < b.length; i++) { _by[i][0] = b[i].x; _by[i][1] = b[i].z; }
  return _by;
}

export function stepVisitor(game, dt) {
  const v = game.visit;
  if (!v || v.phase === 'done') return;
  const p = v.p, w = v.w, V = TUNE.visitor;
  v.t += dt;
  excited(game, v);
  if (p.downT > 0) return;
  switch (v.phase) {
    case 'kerb': if (to(p, w.opposite)) next(v, 'cross'); return;
    case 'cross': if (to(p, w.gateOut)) next(v, 'gate'); return;
    case 'gate': open(w.gate); next(v, 'path'); return;
    case 'path':
      if (!w.gate.open && p.z < w.gate.cz) return next(v, 'cross');
      if (to(p, w.doorOut)) next(v, 'ring');
      return;
    case 'ring':
      to(p, w.doorOut, w.door);
      if (!w.front.open && v.t < V.waitAtDoor - 1e-9) return;
      open(w.front);
      return next(v, v.kind === 'guest' ? 'in' : 'hand');
    case 'hand':
      to(p, w.doorOut, w.door);
      if (!w.front.open) return next(v, 'ring');
      if (v.t < V.deliveryWait - 1e-9) return;
      game.parcel = { x: w.doorOut[0], z: w.front.cz - OUT / 2 };
      greeted(game);
      return next(v, 'toGate');
    case 'in':
      if (!w.front.open && p.z < w.front.cz) return next(v, 'ring');
      if (to(p, w.stand, w.seat.face) && (game.owner.couch !== 'lie' || game.owner.ground)) next(v, 'sit');
      return;
    case 'sit':
      seat(p, w, dt);
      if (!v.sat && Math.hypot(p.x - w.seat.x, p.z - w.seat.z) < 1e-3) { v.sat = true; v.t = 0; }
      if (v.sat && !game.flags.greeted && v.t >= V.seated - 1e-9) greeted(game);
      if (v.sat && game.flags.greeted && (game.pace === 'cozy' ? v.t >= TUNE.cozy.stays.visitor - 1e-9 : clockHours(game.day) >= V.stays - 1e-9)) next(v, 'rise');
      return;
    case 'rise':
      if (rise(p, w, dt)) next(v, 'up');
      return;
    case 'up':
      if (!to(p, w.doorIn)) return;
      open(w.front);
      return next(v, 'out');
    case 'out':
      if (!w.front.open && p.z > w.front.cz) return next(v, 'up');
      if (to(p, w.doorOut)) next(v, 'shut');
      return;
    case 'shut': if (shut(game, w.front, v)) next(v, 'toGate'); return;
    case 'toGate':
      if (!to(p, w.gateIn)) return;
      open(w.gate);
      return next(v, 'outGate');
    case 'outGate':
      if (!w.gate.open && p.z > w.gate.cz) return next(v, 'toGate');
      if (!to(p, w.gateOut)) return;
      v.open = v.kind === 'delivery' && (game.rand || Math.random)() < V.gateLeftOpen;
      if (outDue(game)) v.open = true;
      return next(v, v.open ? 'away' : 'shutGate');
    case 'shutGate': if (shut(game, w.gate, v)) next(v, 'away'); return;
    case 'away': if (to(p, w.opposite)) next(v, 'gone'); return;
    case 'gone':
      if (!to(p, w.start)) return;
      dropPerson(game, p);
      game.events.push('visitor:gone');
      next(v, 'done');
  }
}

function next(v, phase) { v.phase = phase; v.t = 0; }
const outDue = game => !game.asPeanut && !!game.ownerDay && !!game.ownerDay.out && game.ownerDay.out.state === 'due';

function to(p, [x, z], face = null) {
  const g = p.goal || (p.goal = { x: 0, z: 0, speed: 0, stop: 0, face: null });
  g.x = x; g.z = z; g.face = face;
  p.goal = g;
  return Math.hypot(p.x - x, p.z - z) < THERE;
}

function open(door) { if (!door.open) toggleDoor(door, []); }

function shut(game, door, v) {
  if (!door.open) return true;
  return toggleDoor(door, everyone(game)) === 'closed' || v.t >= TUNE.visitor.waitAtDoor - 1e-9;
}

function seat(p, w, dt) {
  const s = w.seat;
  p.goal = null; p.spot = s; p.pause = true; p.still = true; p.at = w.floor;
  step(p, s.x, s.z, dt);
  p.heading = easeAngle(p.heading, Math.atan2(s.face[0] - p.x, s.face[1] - p.z), TUNE.people.turn, dt);
}
function rise(p, w, dt) {
  p.still = false; p.at = null; p.spot = null; p.pause = true;
  if (step(p, w.stand[0], w.stand[1], dt)) { p.pause = false; return true; }
  return false;
}
function step(p, x, z, dt) {
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), k = TUNE.people.walk * dt;
  if (d <= k) { p.x = x; p.z = z; return true; }
  p.x += dx / d * k; p.z += dz / d * k;
  return false;
}

function greeted(game) {
  game.flags.greeted = true;
  game.events.push('visitor:greeted');
}

function excited(game, v) {
  if (v.seen) return;
  const d = game.dog, p = v.p;
  if (Math.hypot(p.x - d.x, p.z - d.z) > TUNE.social.see || !los(d.x, d.z, p.x, p.z, game.sightRects)) return;
  v.seen = true;
  p.eager = TUNE.visitor.excited;
}



export const PARCEL_LINE_EN = 'Ding-dong! A parcel to sign for';
export const PARCEL_LINE = overlay(PARCEL_LINE_EN, ZH.PARCEL_LINE);
const COURIER_FROM = 7;
export const PARCEL_SIDE = 0.45;

const footZ = game => { const f = game.world.street.footpath; return f ? (f[1] + f[3]) / 2 : game.world.street.road[3] + 1.2; };
const letterbox = game => game.world.things.find(t => t.id === 'letterbox');

export function startPostie(game, c) {
  const C = TUNE.calls, r = game.world.rooms, z = footZ(game), box = letterbox(game);
  const p = createPerson({ id: 'postie', name: WHO.postie, kind: 'postie', look: 'postie', x: r.verge[0] - C.along, z });
  p.riding = true;
  p.heading = Math.PI / 2;
  p.goal = { x: box.x, z, speed: C.ride, stop: 0, face: null };
  addPerson(game, p);
  c.p = p; c.phase = 'ride'; c.t = 0;
  c.end = (r.driveway ? r.driveway[2] : r.verge[2]) + C.along;
}

export function stepPostie(game, c) {
  const p = c.p, C = TUNE.calls;
  c.x = p.x; c.z = p.z;
  switch (c.phase) {
    case 'ride':
      if (Math.hypot(p.goal.x - p.x, p.goal.z - p.z) > THERE) return false;
      c.phase = 'stop'; c.t = 0;
      cue(p, 'drop', C.stop);
      return false;
    case 'stop':
      if (c.t < C.stop - 1e-9) return false;
      if (game.calls) game.calls.post = true;
      game.events.push('calls:post');
      p.goal = { x: c.end, z: p.z, speed: C.ride, stop: 0, face: null };
      c.phase = 'away';
      return false;
    case 'away':
      if (Math.hypot(p.goal.x - p.x, p.goal.z - p.z) > THERE) return false;
      dropPerson(game, p);
      c.phase = 'done';
      return true;
  }
  return c.phase === 'done';
}

export function startCourier(game, c) {
  const w = spots(game), z = footZ(game);
  const p = createPerson({ id: 'driver', name: WHO.courier, kind: 'delivery', look: 'courier', x: w.gate.cx + COURIER_FROM, z });
  p.heading = -Math.PI / 2;
  p.goal = { x: 0, z: 0, speed: 0, stop: 0, face: null };
  addPerson(game, p);
  Object.assign(c, { p, w, phase: 'walk', t: 0, rung: false, waiting: false, loud: false, ringT: 0, from: [p.x, p.z] });
}

export function stepCourier(game, c, dt) {
  const p = c.p, w = c.w, C = TUNE.calls;
  c.x = p.x; c.z = p.z;
  if (p.downT > 0) return false;
  const go = phase => { c.phase = phase; c.t = 0; };
  switch (c.phase) {
    case 'walk': if (to(p, w.gateOut)) go('gate'); return false;
    case 'gate': open(w.gate); go('path'); return false;
    case 'path':
      if (!w.gate.open && p.z < w.gate.cz) { go('walk'); return false; }
      if (to(p, w.doorOut)) go('ring');
      return false;
    case 'ring': {
      to(p, w.doorOut, w.door);
      if (!c.rung) {
        c.rung = true; c.waiting = true; c.loud = true; c.t = 0; c.ringT = C.ringEvery;
        game.events.push('call:parcel');
        cue(p, 'point');
        game.msg.text = PARCEL_LINE; game.msg.left = TUNE.game.msgSeconds;
        return false;
      }
      if ((c.ringT -= dt) <= 0) { c.ringT += C.ringEvery; game.events.push('calls:ring'); cue(p, 'point'); }
      const o = game.owner;
      if (!o.inBed && !o.couch && Math.hypot(o.x - p.x, o.z - p.z) <= C.sign && los(o.x, o.z, p.x, p.z, game.sightRects)) {
        if (game.calls) {
          game.calls.parcel = { x: w.doorOut[0] + PARCEL_SIDE, z: w.front.cz - OUT / 2 };
          game.calls.stats.parcel = 'signed';
        }
        game.events.push('calls:signed');
        cue(p, 'nod');
        c.waiting = false;
        go('toGate');
        return false;
      }
      if (c.t >= C.parcelWait - 1e-9) {
        if (game.calls) { game.calls.stats.parcel = 'back'; game.calls.missed = true; }
        game.events.push('calls:back');
        cue(p, 'hips');
        c.waiting = false;
        go('toGate');
      }
      return false;
    }
    case 'toGate':
      if (!to(p, w.gateIn)) return false;
      open(w.gate);
      go('outGate');
      return false;
    case 'outGate':
      if (!w.gate.open && p.z > w.gate.cz) { go('toGate'); return false; }
      if (to(p, w.gateOut)) go('shutGate');
      return false;
    case 'shutGate': if (shut(game, w.gate, c)) go('away'); return false;
    case 'away':
      if (!to(p, c.from)) return false;
      dropPerson(game, p);
      c.phase = 'done';
      return true;
  }
  return c.phase === 'done';
}
