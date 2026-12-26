import { locked } from './checkpoint.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

export const MID = 0.5;

export const createBond = () => ({ v: TUNE.bond.start });

const UP = { pat: 'pat', belly: 'pat', lap: 'lap', 'hug:join': 'lap', 'hose:cuddle': 'lap', 'nap:cuddle': 'lap', thrown: 'play', kicked: 'play', 'use:tug': 'play', 'stick:tug': 'play',
  munch: 'treat', walk: 'walk' };

export function bondAbout(game, dt, events, from = 0) {
  const b = game.bond, d = game.dog, day = game.day;
  if (!b || !d || d.player || !day || day.ended || locked(game)) return;
  const T = (game.tune || TUNE).bond;
  for (let i = from; i < events.length; i++) {
    const e = events[i];
    if (UP[e]) lift(game, b, UP[e], T);
    else if (e === 'answered') { if (d.answeredT <= T.soon + 1e-9) up(b, T.up.answered); }
    else if (e === 'job:sweet') up(b, T.up.answered);
    else if (e === 'ignored') down(b, T.down.ignored);
    else if (e === 'dinner:late') down(b, T.down.dinner);
    else if (e.startsWith('closed:') && shutOut(game, e.slice(7), T)) down(b, T.down.shut);
  }
  day.stats.bond = b.v;
}

export function bondK(game, what) {
  const b = game && game.bond, r = ((game && game.tune) || TUNE).bond.range[what];
  if (!b || !r || !Number.isFinite(b.v) || (game.dog && game.dog.player)) return 1;
  const v = Math.min(1, Math.max(0, b.v));
  const k = v >= MID ? 1 + (r[1] - 1) * (v - MID) / (1 - MID) : 1 + (r[0] - 1) * (MID - v) / MID;
  return Math.min(Math.max(r[0], r[1]), Math.max(Math.min(r[0], r[1]), k));
}

const up = (b, k) => { b.v += (1 - b.v) * k; };
function lift(game, b, kind, T) {
  const r = T.rest && T.rest[kind], at = b.at || (b.at = {});
  if (r > 0 && game.time - (at[kind] ?? -Infinity) < r - 1e-9) return;
  at[kind] = game.time;
  up(b, T.up[kind]);
}
const down = (b, k) => { b.v -= b.v * k; };

function shutOut(game, id, T) {
  const door = game.doors && game.doors.find(q => q.id === id), o = game.owner, d = game.dog;
  if (!door || !door.exitTo || d.onLead || Math.hypot(d.x - door.cx, d.z - door.cz) > T.shutNear) return false;
  return d.z < door.cz && o.z > door.cz;
}
