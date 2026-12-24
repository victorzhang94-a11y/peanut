import { segGap } from './peanutchaos.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

const GUILTY = new Set(['stare', 'sigh', 'shout', 'chase', 'reach', 'stumble']);
const SLINK_ON = ['caught:took', 'caught:got', 'caught:unstash', 'caught:accident'];

export function createBody() {
  return { stillT: 0, wetT: 0, wet: false, sniffT: -1, rollWas: false, bowRest: 0, scratchT: TUNE.asPeanut.body.scratch.every,
    sulkT: 0, proudT: 0, faceWas: false, speedWas: 0, caughtWas: null };
}

export function leaveBody(game, P) {
  const d = game.dog;
  d.gesture = null; d.creep = false; d.slinkT = 0; d.feel = null;
  if (!P.body) return;
  Object.assign(P.body, createBody());
  const f = game.fenceDog;
  P.body.faceWas = !!f && f.face > 0.5;
}

export function stepBody(game, P, dt) {
  const B = P.body, d = game.dog, o = game.owner, T = TUNE.asPeanut.body, f = game.fenceDog, k = P.brain && P.brain.caught;
  if (!B || !(dt > 0)) return;
  const heard = e => P.ev.includes(e) || game.events.includes(e);
  const bigNow = P.ev.some(e => e.startsWith('big:'));
  const sp = Math.hypot(d.vx, d.vz);
  const near = (x, z, r) => Math.hypot(x - d.x, z - d.z) <= r;

  if (d.gesture && (d.gesture.t += dt) >= d.gesture.dur - 1e-9) d.gesture = null;
  B.bowRest = Math.max(0, B.bowRest - dt); B.sulkT = Math.max(0, B.sulkT - dt); B.proudT = Math.max(0, B.proudT - dt);
  if (heard('sigh')) B.sulkT = T.sulk;
  if (bigNow || heard('caught:gaveUp')) B.proudT = T.proud;

  const emptyHanded = (B.caughtWas === 'sigh' || B.caughtWas === 'unstash') && !k && !game.fading && !SLINK_ON.some(heard);
  if (SLINK_ON.some(heard) || emptyHanded) d.slinkT = T.slink;
  else if (!(d.slinkT >= 0)) d.slinkT = 0;
  if (d.collar && k && k.size === 'accident') d.slinkT = T.slink;
  if (d.slinkT > 0 && (d.slinkT -= dt) <= 1e-9) { d.slinkT = 0; B.sulkT = T.sulk; }

  const on = (k && GUILTY.has(k.phase)) || d.slinkT > 0;
  const rat = P.bigDay && P.bigDay.rat, thing = f && f.thing;
  const alert = d.heedT > 0 || d.state === 'lock'
    || (P.surprises && P.surprises.some(s => s.state === 'on' && near(s.x, s.z, T.alertNear)))
    || (rat && rat.phase === 'run' && near(rat.x, rat.z, T.alertNear))
    || (thing && near(thing.x, thing.z, T.alertNear));
  const sulky = d.grumpyT > 0 || d.headLow || B.sulkT > 0;
  const happy = d.zoom >= T.happyZoom || d.sprinting || B.proudT > 0 || (f && f.friend && f.face > 0 && near(f.x, f.z, T.alertNear));
  d.feel = on ? 'guilty' : alert ? 'alert' : sulky ? 'sulky' : happy ? 'happy' : null;

  const it = P.carry;
  d.creep = !!(it && !it.hers && it !== P.chaos.toy && !d.frenzy && !d.sprinting && !d.carried && !(k && GUILTY.has(k.phase))
    && sp < T.creep.max && Math.hypot(o.x - d.x, o.z - d.z) <= T.creep.near);

  const fire = [];
  if (heard('splash') || (heard('splash:helper') && poolGap(game, d) <= T.shake.splashR)) { B.wet = true; B.wetT = 0; }
  else if (B.wet) {
    if (inSplash(game, d, T)) B.wetT = 0;
    else if ((B.wetT += dt) >= T.shake.after - 1e-9) { B.wet = false; fire.push('shake'); }
  }
  if (B.rollWas && d.state !== 'proll') fire.push('shake');
  if (heard('sniff:done')) B.sniffT = 0;
  else if (B.sniffT >= 0 && (B.sniffT += dt) >= T.sneeze.after - 1e-9) { B.sniffT = -1; fire.push('sneeze'); }
  const face = !!f && f.face > 0.5;
  if (B.bowRest <= 0 && ((heard('sprint') && B.speedWas < T.bow.from) || (face && !B.faceWas) || heard('fence:chase'))) fire.push('bow');
  B.stillT = d.state === 'steer' && sp < T.still ? B.stillT + dt : 0;
  B.scratchT += dt;
  if (B.stillT >= T.scratch.idle - 1e-9 && B.scratchT >= T.scratch.every - 1e-9) fire.push('scratch');
  const free = d.state === 'steer' && !d.frenzy && !game.match && !d.carried && !(d.cue && d.cue.kind) && !d.gesture && !d.collar && !d.grazing;
  if (free && fire.length) {
    const kind = fire[0];
    d.gesture = { kind, t: 0, dur: TUNE.react.cues[kind] };
    if (kind === 'scratch') B.scratchT = 0;
    if (kind === 'bow') B.bowRest = T.bow.rest;
    P.ev.push('body:' + kind);
  }

  B.speedWas = sp; B.faceWas = face; B.rollWas = d.state === 'proll';
  B.caughtWas = k && k.size === 'small' ? k.phase : null;
}

function poolGap(game, d) {
  const p = game.world.things.find(t => t.kind === 'pool');
  if (!p) return Infinity;
  return Math.hypot(Math.max(Math.abs(d.x - p.x) - p.w / 2, 0), Math.max(Math.abs(d.z - p.z) - p.d / 2, 0));
}

function inSplash(game, d, T) {
  const w = game.spray, h = game.helper;
  if (game.on && game.on.hose && w && segGap(w.x0, w.z0, w.x1, w.z1, d.x, d.z) <= TUNE.asPeanut.hoseReach) return true;
  return !!(h && h.p && h.p.swimming && poolGap(game, d) <= T.shake.splashR);
}
