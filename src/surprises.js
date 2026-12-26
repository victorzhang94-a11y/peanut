import { following } from './peanut/player.js?v=f075809';
import { stepSpot } from './visitor.js?v=f075809';
import { clockHours } from './day.js?v=f075809';
import { cue } from './react.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

export function createSurprises(game) {
  if (!game.daily) return null;
  return game.daily.surprises.map(s => blank(s));
}
const blank = s => ({ kind: s.kind, at: s.at, state: 'due', x: 0, z: 0, y: 0, t: 0, counted: false, phase: '', fl: 0,
  birds: s.kind === 'magpies' ? TUNE.daily.surprises.birds.map(() => ({ x: 0, z: 0 })) : null });

const tennisOf = P => P.chaos && P.chaos.items.find(q => q.id === 'tennis');

export function surprisePlaces(game, kind) {
  const S = TUNE.daily.surprises, p = S.spots;
  switch (kind) {
    case 'magpies': return S.birds.map(b => [p.magpies[0] + b[0], p.magpies[1] + b[1]]);
    case 'moth': return [stepSpot(game, p.moth[0])];
    case 'flyer': return [p.flyerFrom.slice(), p.flyerTo.slice()];
    default: return [p[kind].slice()];
  }
}

function place(game, s) {
  const S = TUNE.daily.surprises, [x, z] = s.kind === 'magpies' ? S.spots.magpies : surprisePlaces(game, s.kind)[0];
  s.x = x; s.z = z; s.y = s.kind === 'moth' ? S.spots.moth[1] : 0;
  if (s.birds) S.birds.forEach((b, i) => { s.birds[i].x = x + b[0]; s.birds[i].z = z + b[1]; });
}

function begin(game, P, s) {
  const S = TUNE.daily.surprises;
  s.state = 'on'; s.t = 0; s.counted = false; s.fl = 0; s.phase = '';
  place(game, s);
  if (s.kind === 'ball') {
    s.x = S.spots.ball[0]; s.z = S.spots.ball[1] + S.ball.from; s.y = 0;
    s.phase = 'flying';
  }
  if (s.kind === 'flyer') s.phase = 'flying';
  P.ev.push('surprise:' + s.kind);
}

function land(game, P, s) {
  const S = TUNE.daily.surprises, it = tennisOf(P);
  s.x = S.spots.ball[0]; s.z = S.spots.ball[1]; s.y = 0; s.phase = 'landed'; s.state = 'gone';
  if (it && it.state === 'hidden') { it.x = s.x; it.z = s.z; it.home[0] = s.x; it.home[1] = s.z; it.state = 'lying'; }
}

export function stepSurprises(game, P, dt) {
  const L = P.surprises, S = TUNE.daily.surprises;
  if (!L || game.day.ended) return;
  const h = clockHours(game.day);
  for (const s of L) {
    if (s.state === 'due') {
      if (h < s.at - 1e-9) continue;
      if (h - s.at > S.late + 1e-9) { s.state = 'gone'; continue; }
      begin(game, P, s);
      continue;
    }
    if (s.state !== 'on') continue;
    s.t += dt;
    move(game, P, s, dt, S);
    if (s.state === 'on') scare(game, P, s, dt, S);
  }
}

function move(game, P, s, dt, S) {
  switch (s.kind) {
    case 'lizard': case 'magpies':
      if (s.t >= S.stay[s.kind]) s.state = 'gone';
      return;
    case 'sprinkler': {
      if (s.t >= S.stay.sprinkler) { s.state = 'gone'; return; }
      const d = game.dog;
      if (Math.hypot(d.x - s.x, d.z - s.z) <= S.spray) { d.wet = true; d.dryT = 0; }
      else if (!game.calls && d.wet && (d.dryT = (d.dryT || 0) + dt) >= TUNE.calls.shakeAfter - 1e-9) { d.wet = false; cue(d, 'shake'); }
      return;
    }
    case 'moth': {
      const c = surprisePlaces(game, 'moth')[0], a = s.t * S.moth.spin;
      s.fl = Math.max(0, s.fl - dt);
      const k = s.fl > 0 ? Math.sin(Math.PI * (1 - s.fl / S.flutterFor)) : 0;
      s.x = c[0] + Math.cos(a) * S.moth.r; s.z = c[1] + Math.sin(a) * S.moth.r * S.moth.squash;
      s.y = S.spots.moth[1] + S.flutter * k + S.moth.bob * Math.sin(a * 2);
      return;
    }
    case 'flyer': {
      if (s.phase !== 'flying') return;
      const f = S.spots.flyerFrom, e = S.spots.flyerTo, k = Math.min(1, s.t / S.flyFor);
      s.x = f[0] + (e[0] - f[0]) * k; s.z = f[1] + (e[1] - f[1]) * k;
      if (k >= 1) s.phase = 'lying';
      return;
    }
    case 'ball': {
      const k = Math.min(1, s.t / S.ball.for);
      s.z = S.spots.ball[1] + S.ball.from * (1 - k); s.y = S.ball.up * 4 * k * (1 - k);
      if (k >= 1) land(game, P, s);
      return;
    }
  }
}

function scare(game, P, s, dt, S) {
  const d = game.dog, st = game.steer, C = P.chaos;
  if (s.counted || s.kind === 'ball' || !C || !st || d.frenzy || following(d) || d.state !== 'steer') return;
  if (Math.hypot(d.vx, d.vz) < TUNE.asPeanut.chaseSpeed || Math.hypot(st.x, st.z) <= S.stick) return;
  let gap = Math.hypot(d.x - s.x, d.z - s.z);
  if (s.birds) for (const b of s.birds) gap = Math.min(gap, Math.hypot(d.x - b.x, d.z - b.z));
  if (gap > S.scare) return;
  s.counted = true;
  C.chased++;
  P.ev.push('chased:' + s.kind);
  if (s.kind === 'lizard' || s.kind === 'magpies') s.state = 'gone';
  else if (s.kind === 'moth') s.fl = S.flutterFor;
}

export function leaveSurprises(game, P) {
  const L = P && P.surprises, S = TUNE.daily.surprises;
  if (!L) return;
  const h = clockHours(game.day);
  let last = null;
  for (const s of L) if (s.state === 'due' && s.at <= h + 1e-9 && h - s.at <= S.late + 1e-9 && (!last || s.at > last.at)) last = s;
  for (const s of L) {
    if (s.at > h + 1e-9) { rewind(game, P, s); continue; }
    if (s.state === 'due') { if (s !== last) s.state = 'gone'; continue; }
    if (s.state !== 'on') continue;
    if (s.kind === 'ball') land(game, P, s);
    else if (s.kind === 'flyer') { s.phase = 'lying'; s.x = S.spots.flyerTo[0]; s.z = S.spots.flyerTo[1]; }
    else if (s.kind === 'moth') s.fl = 0;
    else s.state = 'gone';
  }
}

function rewind(game, P, s) {
  if (s.state === 'due') return;
  const wasBall = s.kind === 'ball', it = wasBall ? tennisOf(P) : null;
  s.state = 'due'; s.t = 0; s.counted = false; s.fl = 0; s.phase = '';
  if (!it) return;
  if (P.carry === it) P.carry = null;
  const St = P.schemes && P.schemes.stash, i = St ? St.indexOf(it) : -1;
  if (i >= 0) St.splice(i, 1);
  it.state = 'hidden';
}
