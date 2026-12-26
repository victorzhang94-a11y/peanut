import { cue } from './react.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';
import { overlay } from './lang.js?v=f075809';
import { words } from './withher.js?v=f075809';
import * as ZH from './zh/calls.js?v=f075809';

export const MAIL_WORDS_EN = {
  drop: 'Whoa! My letters!', cheers: 'Cheers!', oi: "Oi! That's the mail!",
  thanked: 'You picked up the postie\'s letters: "Cheers!"', picked: "You picked up the postie's letters",
  blown: "The postie's letters blew into next door's yard",
};
export const MAIL_WORDS = overlay(MAIL_WORDS_EN, ZH.MAIL_WORDS);
words('MAIL_WORDS', MAIL_WORDS_EN, MAIL_WORDS);

const EPS = 1e-6;
const LIE = new Set(['lying', 'next']);

export function createMail() {
  const n = TUNE.calls.mail.n, letters = [];
  for (let i = 0; i < n; i++) letters.push({ i, id: 'letter' + i, mail: true, what: 'letter', state: 'none', x: 0, z: 0, x0: 0, z0: 0, x1: 0, z1: 0, k: 1, a: 0 });
  return { dropped: false, waitT: 0, grabbed: false, hipsDone: false, letters };
}

export function outFront(game, b = game.dog) {
  if (!b) return false;
  const w = game.world, fy = w.rooms.front_yard, dw = w.rooms.driveway, R = TUNE.calls.mail.outReach;
  return b.z > w.street.road[3] && b.z <= fy[3] && b.x >= fy[0] - R && b.x <= (dw ? dw[2] : fy[2]) + R;
}

const footZ = game => { const f = game.world.street.footpath; return f ? (f[1] + f[3]) / 2 : game.world.street.road[3] + 1.2; };
const here = (game, c) => !!(c.on && c.p && game.cast.includes(c.p));
const RIDING = new Set(['ride', 'stop', 'away']);
function say(game, p, text) { game.talk = { who: p.id, role: 'postie', text, t: TUNE.talk.for, p }; }

export function stepMail(game, calls, dt, hour) {
  const M = calls.mail;
  if (!M) return;
  const C = TUNE.calls.mail, c = calls.list.postie, d = game.dog, ev = game.events, L = M.letters;
  if (!M.dropped && d && here(game, c) && RIDING.has(c.phase)) {
    const p = c.p, r = Math.hypot(p.x - d.x, p.z - d.z);
    const bark = !game.asPeanut && !d.player && !d.frenzy && d.state !== 'sleep' && outFront(game, d) && r <= C.barkR;
    const wheels = !!game.asPeanut && !!d.sprinting && r <= C.wheelR;
    if (bark || wheels) drop(game, c, M, bark);
  }
  for (const l of L) {
    if (l.k >= 1) continue;
    l.k = Math.min(1, l.k + dt / C.blowFor);
    const e = 1 - (1 - l.k) * (1 - l.k);
    l.x = l.x0 + (l.x1 - l.x0) * e; l.z = l.z0 + (l.z1 - l.z0) * e;
  }
  if (c.phase === 'mail' && here(game, c)) {
    M.waitT += dt;
    if (!M.hipsDone && M.waitT >= C.wait / 2) { M.hipsDone = true; cue(c.p, 'hips'); }
    if (M.waitT >= C.wait - EPS) rideOn(c);
  }
  const o = game.owner;
  if (!game.asPeanut && o) {
    for (const l of L) {
      if (!LIE.has(l.state) || Math.hypot(l.x - o.x, l.z - o.z) > C.pickR) continue;
      l.state = 'picked';
      ev.push('postie:pick');
      if (L.every(q => q.state === 'picked')) allPicked(game, calls, c);
    }
  }
  if (hour >= C.blowAt - EPS && L.some(l => l.state === 'lying')) {
    const w = game.world, fy = w.rooms.front_yard, nb = (w.street.neighbours || []).find(q => q[0] >= fy[2]);
    if (nb) {
      let j = 0;
      for (const l of L) {
        if (l.state !== 'lying') continue;
        Object.assign(l, { state: 'next', x0: l.x, z0: l.z, x1: nb[0] + C.nextAt + j * C.nextGap, z1: nb[1] + C.nextIn[j % C.nextIn.length], k: 0 });
        j++;
      }
      calls.stats.mail = 'blown';
      ev.push('postie:blown');
    }
  }
}

function drop(game, c, M, bark) {
  const C = TUNE.calls.mail, p = c.p, d = game.dog, ev = game.events;
  M.dropped = true; M.waitT = 0;
  if (bark) { cue(d, 'rear'); ev.push('postie:bark'); }
  cue(p, 'windmill', C.wobble);
  ev.push('postie:drop');
  const dir = Math.sin(p.heading) >= 0 ? 1 : -1, fz = footZ(game);
  for (const l of M.letters) {
    Object.assign(l, { state: 'lying', x: p.x, z: p.z, x0: p.x, z0: p.z, x1: p.x + dir * C.spread[l.i], z1: fz + C.side[l.i], k: 0, a: 1.3 * l.i + 0.4 });
  }
  p.goal = { x: p.x, z: p.z, speed: TUNE.calls.ride, stop: 0, face: null };
  c.phase = 'mail'; c.t = 0;
  say(game, p, MAIL_WORDS.drop);
}
function rideOn(c) {
  const p = c.p;
  p.goal = { x: c.end, z: p.z, speed: TUNE.calls.ride, stop: 0, face: null };
  c.phase = 'away'; c.t = 0;
}
function allPicked(game, calls, c) {
  calls.post = true;
  if (c.phase === 'mail' && here(game, c)) {
    calls.stats.mail = 'cheers';
    say(game, c.p, MAIL_WORDS.cheers);
    cue(c.p, 'wave');
    game.events.push('postie:cheers');
    rideOn(c);
  } else calls.stats.mail = 'picked';
}


export function mailContext(game, P) {
  const M = game.calls && game.calls.mail, d = game.dog;
  if (!M || M.grabbed || !M.dropped || P.carry || d.carry || d.frenzy) return null;
  let best = null, bd = TUNE.calls.mail.grabR;
  for (const l of M.letters) {
    if (!LIE.has(l.state)) continue;
    const r = Math.hypot(l.x - d.x, l.z - d.z);
    if (r <= bd) { bd = r; best = l; }
  }
  if (!best) return null;
  P.chaosAt = best;
  return 'pGrab';
}
export function grabMail(game, P, l) {
  const M = game.calls && game.calls.mail, d = game.dog, ev = P.ev, c = game.calls && game.calls.list.postie;
  if (!M || M.grabbed || !LIE.has(l.state)) return;
  M.grabbed = true;
  Object.assign(l, { state: 'torn', x: d.x + Math.sin(d.heading) * 0.3, z: d.z + Math.cos(d.heading) * 0.3, k: 1 });
  P.chaos.stolen++;
  cue(d, 'shred');
  ev.push('postie:grab');
  if (c && here(game, c)) { say(game, c.p, MAIL_WORDS.oi); cue(c.p, 'hips'); }
}


export function mailLine(stats) {
  const m = stats && stats.mail;
  return m === 'cheers' ? MAIL_WORDS.thanked : m === 'picked' ? MAIL_WORDS.picked : m === 'blown' ? MAIL_WORDS.blown : '';
}

export function mailHook(game, how) {
  const calls = game.calls, M = calls && calls.mail;
  if (!M) return;
  const c = calls.list.postie, box = game.world.things.find(t => t.id === 'letterbox'), fz = footZ(game), C = TUNE.calls.mail;
  if (!c.on || !c.p) return;
  const p = c.p;
  if (how === 'wheels') { Object.assign(p, { x: box.x - 5, z: fz }); Object.assign(game.dog, { x: box.x - 3.4, z: fz - 0.9, vx: 0, vz: 0, heading: -Math.PI / 2 }); return; }
  Object.assign(p, { x: box.x - 1.5, z: fz });
  drop(game, c, M, !game.asPeanut);
  if (how === 'drop') return;
  for (const l of M.letters) { l.k = 1; l.x = l.x1; l.z = l.z1; }
  if (how === 'cheers') {
    for (const l of M.letters.slice(1)) l.state = 'picked';
    const l = M.letters[0], o = game.owner;
    Object.assign(o, { x: l.x + C.pickR + 0.3, z: l.z });
  } else if (how === 'blown') {
    rideOn(c);
    for (const l of M.letters) Object.assign(l, { x: l.x1, z: l.z1 });
    game.day.t = (C.blowAt + 0.1 - TUNE.day.start) * TUNE.day.length / (TUNE.day.end - TUNE.day.start);
  } else if (how === 'grab') {
    const l = M.letters[0];
    Object.assign(game.dog, { x: l.x - 0.25, z: l.z - 0.25, vx: 0, vz: 0, heading: Math.PI / 2 });
  }
}
