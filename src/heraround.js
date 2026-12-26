import { TUNE } from './tune.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { atDesk, deskFor } from './work.js?v=dc17f8a';
import { gaming } from './couchgame.js?v=dc17f8a';
import { comeable, openNear, note } from './ownerday.js?v=dc17f8a';
import { indoorsAt } from './peanut/needs.js?v=dc17f8a';
import { go, next } from './peanut/core.js?v=dc17f8a';
import { tapThing, thingsOf } from './things.js?v=dc17f8a';
import { openCell } from './route.js?v=dc17f8a';

const EPS = 1e-9;
const T = () => TUNE.ownerDay.around;
const aroundOf = game => (game.ownerDay && game.ownerDay.around) || null;
const spots = new WeakMap();

export function createAround(game) {
  if (!game.ownerDayOn || !game.daily) return null;
  return { outT: 0, n: { greet: 0, feet: 0 }, sitT: 0, in: !!game.indoors, used: false };
}

export function chance(game, kind) {
  const A = aroundOf(game);
  return dateRand(game.date, 'around:' + kind + ':' + A.n[kind]++)() < T().odds;
}

export const seated = game => { const o = game.owner; return atDesk(game) || (o.couch === 'sit' && !gaming(game)); };

function ahead(game, kind, gap) {
  const o = game.owner;
  let m = spots.get(game);
  if (!m) spots.set(game, m = {});
  let s = m[kind];
  if (!s) s = m[kind] = { x: NaN, z: NaN, h: NaN, at: [0, 0] };
  if (s.x !== o.x || s.z !== o.z || s.h !== o.heading) {
    s.x = o.x; s.z = o.z; s.h = o.heading;
    const g = game.grid, at = (a, r) => [o.x + Math.sin(a) * r, o.z + Math.cos(a) * r];
    let p = at(o.heading, gap);
    if (g && !openCell(g, p[0], p[1])) {
      const r = Math.max(gap, T().reach), q = T().turns.map(t => at(o.heading + t, r)).find(c => openCell(g, c[0], c[1]));
      p = q || openNear(game, p);
    }
    s.at = p;
  }
  return s.at;
}
export const feetAt = game => ahead(game, 'feet', T().feet.gap);
export const greetAt = game => ahead(game, 'greet', T().greet.gap);

const live = game => !!game.day && !game.day.ended && !game.asPeanut;

export function stepAround(game, dt, from = game.events.length) {
  const A = aroundOf(game);
  if (!A) return;
  const o = game.owner, d = game.dog, X = T(), indoors = !!game.indoors;
  if (!live(game)) { A.outT = 0; A.sitT = 0; A.used = false; A.in = indoors; return; }
  if (!indoors) A.outT += dt;
  else if (!A.in) {
    const away = A.outT >= X.greet.away - EPS;
    A.outT = 0;
    if (away && comeable(game) && indoorsAt(game, d.x, d.z) && Math.hypot(d.x - o.x, d.z - o.z) > X.greet.with && chance(game, 'greet')) go(d, 'doorHi', game);
  }
  A.in = indoors;
  for (let i = from; i < game.events.length; i++) {
    if (game.events[i] === 'greet:door' && !game.ownerDay.log.some(l => l.kind === 'doorHi')) note(game, 'doorHi');
  }
  if (seated(game) && d.state !== 'lap') {
    A.sitT += dt;
    if (!A.used && A.sitT >= X.feet.after - EPS && comeable(game) && Math.hypot(d.x - o.x, d.z - o.z) <= X.feet.reach) {
      A.used = true;
      if (chance(game, 'feet')) go(d, 'feet', game);
    }
  } else { A.sitT = 0; A.used = false; }
}

export function leaveAround(game) {
  const A = aroundOf(game), d = game.dog;
  if (!A) return;
  A.outT = 0; A.sitT = 0; A.used = false; A.in = !!game.indoors;
  if (d.state === 'feet' && d.feetOn) game.events.push('feet:off');
  if (d.state === 'doorHi' || d.state === 'feet') go(d, next(d), game);
}

export function aroundHook(game, kind) {
  const A = aroundOf(game), o = game.owner, d = game.dog;
  if (!A || !game.day) return;
  Object.assign(d, { vx: 0, vz: 0, path: null, target: null, onLead: false, loose: false, frenzy: false, want: null, holds: null });
  if (kind === 'greet') {
    const f = game.doors.find(q => q.manual && q.exitTo === 'frontyard');
    if (!f) return;
    Object.assign(o, { x: f.cx, z: f.cz + 1.2, vx: 0, vz: 0, heading: 0, inBed: false, couch: false, ground: false });
    const at = greetAt(game);
    Object.assign(d, { x: at[0], z: at[1] });
    go(d, 'doorHi', game);
    d.wiggling = true;
    return;
  }
  const t = (game.thingList || thingsOf(game.world)).find(q => q.id === 'computer'), s = t && t.spots.find(q => q.desk === deskFor(game.world, game.who).id);
  if (!s) return;
  Object.assign(o, { x: s.at[0], z: s.at[1], vx: 0, vz: 0, heading: Math.atan2(s.look[0] - s.at[0], s.look[1] - s.at[1]), inBed: false, couch: false, ground: false });
  if (!atDesk(game)) tapThing(game, { key: 'use:computer', thing: t, spot: s });
  A.sitT = T().feet.after; A.used = true;
  const at = feetAt(game);
  Object.assign(d, { x: at[0], z: at[1] });
  go(d, 'feet', game);
  d.feetOn = true; d.feetT = 0;
}
