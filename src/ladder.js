import { inRect, los } from './geom.js?v=0da81a3';
import { ripFree } from './lead.js?v=0da81a3';
import { startChase, endChase, dropParkDog, wrestleHook } from './parkdogs.js?v=0da81a3';
import { createPerson, addPerson, dropPerson, leavePark, wayOut, onLadder, jumpedOn, comeBack, CARRY } from './people.js?v=0da81a3';
import { bringAlong, startTrigger } from './parktriggers.js?v=0da81a3';
import { cue, fxSlot } from './react.js?v=0da81a3';
import { burstBags, quitCrowd } from './poo.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

const GOING = new Set(['rush', 'lunge', 'jump']);
const READY = new Set(['roam', 'loose', 'rush', 'lunge', 'jump', 'hello', 'sniff', 'eat']);
const FEET = 0.12;
const OUT = [];

export function createLadder(game = null) {
  const old = game && game.ladder;
  if (old) {
    if (old.chase) endChase(game, 'over');
    restore(game, old);
  }
  const l = { rung: 0, bigs: 0, dragT: 0, going: false, goT: 0, ripT: 0, cleared: false, bringT: 0, brought: false, gone: [], chase: null,
    news: [], who: null, whoT: -Infinity, out: null, rand: old ? old.rand : null };
  if (game) { game.ladder = l; game.trailing = false; if (game.owner && game.owner.bowledT > 0) { game.owner.bowledT = 0; game.owner.dizzy = 0; } }
  return l;
}

export function stepLadder(game, dt, events = game.events, from = 0) {
  const l = game.ladder, out = OUT, ev = game.events, n0 = ev.length;
  out.length = 0;
  if (!l || !(dt > 0)) return out;
  const d = game.dog, o = game.owner;
  const outNow = Number.isFinite(game.fence) && (o.z < game.fence || d.z < game.fence);
  if (l.out && !outNow) reset(game, l);
  l.out = outNow;
  if (d.onLead) game.trailing = false;
  down(game, dt);
  for (let i = from; i < n0 && i < events.length; i++) if (events[i] === 'missed') missed(game, l);
  if (l.dragT > 0) l.dragT = Math.max(0, l.dragT - dt);
  lunging(game, l, dt);
  news(game, l, out);
  if (l.chase && !l.chase.peanut && d.state !== 'romp') endChase(game, 'cut');
  if (!l.chase) chase(game, l);
  bring(game, l, dt);
  gone(game, l);
  for (let i = n0; i < ev.length; i++) out.push(ev[i]);
  return out;
}


function missed(game, l) {
  const d = game.dog;
  if (!d.onLead || d.player) return;
  l.going = true; l.goT = 0; l.ripT = 0;
}
function drag(game, l) {
  const o = game.owner, L = TUNE.ladder;
  l.rung = 1;
  l.dragT = L.dragFor;
  cue(o, 'stumble', L.dragFor + 0.3);
  if (game.fx) for (let i = 0; i < 2; i++) {
    const s = fxSlot(game.fx, 'scuffs'), side = i ? 1 : -1, c = Math.cos(o.heading || 0), sn = Math.sin(o.heading || 0);
    Object.assign(s, { on: true, a: o.heading || 0, x: o.x + c * FEET * side, z: o.z - sn * FEET * side });
  }
  game.events.push('drag');
}

function lunging(game, l, dt) {
  if (!l.going) return;
  const d = game.dog, P = TUNE.park, L = TUNE.ladder;
  l.goT += dt;
  if (!d.onLead || !GOING.has(d.state) || l.goT > P.goFor + P.goSlack) { l.going = false; return; }
  if (l.rung < 1) {
    if (game.lead && game.lead.taut) { l.going = false; drag(game, l); }
    return;
  }
  if (game.lead && game.lead.dragged) l.ripT += dt;
  if (l.ripT < L.ripAfter - 1e-9) return;
  l.going = false;
  rip(game, l);
}
function rip(game, l) {
  if (!ripFree(game)) return false;
  if (l) l.rung = Math.max(l.rung, 2);
  stat(game, 'ripped');
  game.events.push('rip');
  burstBags(game, Math.atan2(game.dog.x - game.owner.x, game.dog.z - game.owner.z));
  if (l) big(game, l);
  return true;
}

export function ripped(game) {
  const l = game.ladder;
  return rip(game, l && l.out ? l : null);
}

function down(game, dt) {
  const o = game.owner;
  if (!(o.bowledT > 0)) return;
  o.bowledT = Math.max(0, o.bowledT - dt);
  if (!(o.bowledT > 0)) o.dizzy = 0;
}

const SAID = { stagger: 'stagger', flat: 'flat', sit: 'sitDown' };
function news(game, l, out) {
  const N = l.news;
  for (let i = 0; i < N.length; i++) {
    out.push(SAID[N[i]]);
    l.rung = Math.max(l.rung, 3);
    if (N[i] === 'stagger') continue;
    game.events.push('knocked');
    if (N[i] === 'flat') { stat(game, 'knocked'); big(game, l); }
  }
  N.length = 0;
}

function chase(game, l) {
  const d = game.dog, L = TUNE.ladder, park = game.street && game.street.park;
  if (d.onLead || d.frenzy || !park || !inRect(d.x, d.z, park)) return;
  const peanut = !!d.player;
  if (peanut ? d.state !== 'steer' || Math.hypot(d.vx || 0, d.vz || 0) < TUNE.asPeanut.chaseSpeed : !READY.has(d.state)) return;
  const reach = peanut ? L.peanutReach : L.chaseReach, sight = game.sightRects || [];
  let best = null, bd = Infinity;
  for (const q of game.parkDogs || []) {
    if (q.onLead || q.fence || q.leaveT > 0) continue;
    const r = Math.hypot(q.x - d.x, q.z - d.z);
    if (r <= reach && r < bd && los(d.x, d.z, q.x, q.z, sight)) { best = q; bd = r; }
  }
  if (!best) return;
  startChase(game, best, streamOf(game, l), peanut);
  l.rung = Math.max(l.rung, 4);
  stat(game, 'chases');
  big(game, l);
}

function bring(game, l, dt) {
  const d = game.dog, park = game.street && game.street.park;
  if (l.brought || !game.trailing || d.onLead || d.player || l.chase || !park || !inRect(d.x, d.z, park) ||
    (game.parkDogs || []).some(q => !q.onLead && !q.fence)) { l.bringT = 0; return; }
  if ((l.bringT += dt) < TUNE.ladder.bring - 1e-9) return;
  l.brought = true;
  bringAlong(game, 'offLeadDog');
}

function big(game, l) {
  l.bigs++;
  if (!l.cleared && l.bigs >= TUNE.ladder.clear && !(game.parkChaosOn && game.asPeanut)) clear(game, l);
}

function clear(game, l) {
  const park = game.street.park, by = new Set();
  l.cleared = true;
  l.rung = Math.max(l.rung, 5);
  stat(game, 'cleared');
  game.events.push('leave');
  for (const p of game.cast) {
    if (!onLadder(p) || p.kind === 'kid' || p.leaving || !inRect(p.x, p.z, park)) continue;
    save(game, l, p);
    quitCrowd(game, p);
    leavePark(game, p, wayOut(game, p.x, p.z));
    if (p.kind === 'parent') by.add(p);
    cue(p, p.line || p.kind === 'parent' ? 'wag' : 'hips');
  }
  for (const k of game.cast) {
    if (k.kind !== 'kid' || k.leaving || !inRect(k.x, k.z, park)) continue;
    let g = k.grown && by.has(k.grown) ? k.grown : null, bd = Infinity;
    if (!g) for (const q of by) { const r = Math.hypot(q.x - k.x, q.z - k.z); if (r < bd) { bd = r; g = q; } }
    save(game, l, k);
    leavePark(game, k, g ? [g.x, g.z] : wayOut(game, k.x, k.z), g);
  }
}

function gone(game, l) {
  const cast = game.cast;
  for (let i = cast.length - 1; i >= 0; i--) {
    const p = cast[i];
    if (!p.gone) continue;
    if (!l.gone.some(e => e.p === p)) save(game, l, p);
    for (const q of (game.parkDogs || []).slice()) if (q.owner === p) dropParkDog(game, q);
    dropPerson(game, p);
  }
}
function save(game, l, p) {
  if (l.gone.some(e => e.p === p)) return;
  const brought = !!(game.park && game.park.came.some(item => item.people.includes(p)));
  l.gone.push({ p, x: p.x, z: p.z, heading: p.heading, line: p.line, leg: p.leg, dir: p.dir, spot: p.spot, brought,
    dogs: (game.parkDogs || []).filter(q => q.owner === p) });
}

function reset(game, l) {
  if (l.chase) endChase(game, 'home');
  restore(game, l);
  Object.assign(l, { rung: 0, bigs: 0, dragT: 0, going: false, goT: 0, ripT: 0, cleared: false, bringT: 0, brought: false });
  l.news.length = 0;
  if (game.fx && game.fx.drops) for (const s of game.fx.drops) s.on = false;
  for (const p of game.cast) if (!p.carry && CARRY[p.look]) p.carry = CARRY[p.look];
}
function restore(game, l) {
  for (const e of l.gone) {
    const p = e.p;
    if (e.brought || p.hourGone || game.cast.includes(p)) continue;
    comeBack(game, e);
  }
  l.gone.length = 0;
}

function stat(game, k) {
  const day = game.day;
  if (day && !day.ended) day.stats[k] = (day.stats[k] || 0) + 1;
}

function streamOf(game, l) {
  if (l.rand) return l.rand;
  if (game.rand === Math.random || !game.rand) return (l.rand = Math.random);
  let s = Math.floor(game.rand() * 4294967296) | 0;
  l.rand = () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return l.rand;
}


const HOOK_AT = [[-0.6, -2.6], [1.6, -3.6]];
export function ladderHook(game, hook) {
  const l = game.ladder, d = game.dog, [kind, arg] = hook.split(':');
  if (!l) return;
  const walker = (i, look) => addPerson(game, Object.assign(createPerson({ id: 'hook' + i, kind: 'walker', look, x: d.x + HOOK_AT[i][0], z: d.z + HOOK_AT[i][1],
    spot: { x: d.x + HOOK_AT[i][0], z: d.z + HOOK_AT[i][1] } }), { here: true }));
  switch (kind) {
    case 'drag': if (startTrigger(game, 'jogger') && game.park.on) game.park.on.t = game.park.on.window - 0.05; break;
    case 'rip': l.rung = Math.max(l.rung, 1); rip(game, l); break;
    case 'stagger': jumpedOn(game, walker(0, 'walker1'), d); break;
    case 'flat': {
      const p = walker(0, 'walker1');
      jumpedOn(game, p, d); jumpedOn(game, p, d);
      jumpedOn(game, walker(1, 'walker3'), d);
      break;
    }
    case 'chase': case 'wrestle': {
      if (d.onLead) ripFree(game);
      const it = bringAlong(game, 'offLeadDog');
      if (it && it.target) startChase(game, it.target, streamOf(game, l), !!d.player);
      if (kind === 'wrestle') wrestleHook(game, arg || 'box');
      break;
    }
  }
}
