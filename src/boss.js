import { TUNE } from './tune.js?v=f075809';
import { BOSS } from './bosswords.js?v=f075809';
import { createFight, stepFight, placeFight, itemsOf, sendHome, goonsAt, handyman, LINES, START, YARD } from './bossfight.js?v=f075809';
import { createScene, stepScene, skipScene, OUT, GATE } from './bossscene.js?v=f075809';
import { PLACES, inYard, near, say, dodge } from './dodgyhouse.js?v=f075809';
import { calm } from './dodgyyard.js?v=f075809';
import { endDrama } from './dodgydrama.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { cue } from './react.js?v=f075809';
import { letGo, afresh } from './checkpoint.js?v=f075809';
import { settle } from './game.js?v=f075809';
import { stopChat } from './chat.js?v=f075809';
import { resetOffers } from './offers.js?v=f075809';
import { go, next } from './peanut/core.js?v=f075809';
import { drop } from './peanutchaos.js?v=f075809';
import { endCaught } from './ownerbrain.js?v=f075809';
import { lang, labelLen } from './lang.js?v=f075809';
import { NAMES } from './helper.js?v=f075809';

const T = () => TUNE.boss, DT = 1 / 60;
export function boss(game) { return game.flags.boss || (game.flags.boss = { goes: T().goes, done: '', mid: false, lead: false, with: true, her: null, thong: '', told: {} }); }
const had = game => game.flags && game.flags.boss;
export const bossOn = game => !!(game.boss && game.boss.on) && !(game.day && game.day.ended);
export const laneOpen = game => bossOn(game) && !!game.boss.B && game.boss.B.goons.lane;
export const yardClosed = game => !!had(game) && had(game).done === 'lost';
export const yardFree = game => !!had(game) && had(game).done === 'won';
export const goneIn = yardFree;

export function startBoss(game, D) {
  if (!D || (game.boss && game.boss.on) || boss(game).done || game.fading || game.match || game.bump || !game.day || game.day.ended || game.owner.inBed || game.owner.couch) return false;
  if (game.asPeanut && game.dog.onLead) return false;
  game.boss = { on: true, ready: false, scene: null, B: null, t: 0, ev: [], say: null };
  boss(game).mid = true;
  game.events.push('boss:start');
  return true;
}

export function withHim(game) {
  const d = game.dog;
  return d.onLead || Math.hypot(d.x - GATE[0], d.z - GATE[1]) < T().near;
}


const POSE = ['x', 'z', 'heading', 'pose', 'seated', 'still', 'pause', 'spot', 'goal', 'tool', 'carry', 'look', 'dress'];
const stand = { pose: 'stand', seated: false, still: true, pause: true, spot: null, goal: null, vx: 0, vz: 0, cue: null, noticed: null, hug: false, dizzy: 0, downT: 0, stunT: 0, rubT: 0 };
function ready(game, S) {
  const D = game.dodgy, P = game.asPeanut, o = game.owner, d = game.dog, f = boss(game);
  S.ready = true; S.side = P ? 'peanut' : 'you'; S.short = !!game.beatenBoss;
  if (P && P.carry) drop(game, P);
  const about = !!P || withHim(game);
  f.lead = f.lead || (!P && d.onLead); f.with = about;
  endDrama(game, D);
  if (about) {
    letGo(game, null, true); afresh(d);
    Object.assign(d, { onLead: false, frenzy: false, drinking: false, sprinting: false }); go(d, next(d), game);
    if (game.leadAt === 'dog') game.leadAt = 'hand';
  } else { f.her = { x: d.x, z: d.z, loose: !!d.loose, state: d.state, leadAt: game.leadAt }; stopChat(game); resetOffers(game); settle(game); }
  Object.assign(o, { vx: 0, vz: 0, cue: null, dizzy: 0 }); if (about) d.cue = null; game.thought = null; game.talk = null; game.msg.left = 0; game.msg.text = '';
  const me = S.me = P ? d : o, b = P ? o : d;
  const gap = Math.hypot(b.x - GATE[0], b.z - GATE[1]);
  if (P) P.trailing = false;
  S.at = [me.x, me.z]; S.heAt = D.bloke.out && game.cast.includes(D.bloke) && inYard(D.bloke) ? [D.bloke.x, D.bloke.z] : null;
  S.other = about ? { b, x: b.x, z: b.z, h: b.heading || 0, yapT: 2, tx: START.me[0] + 1.3, legs: b.z < PLACES.yard[3] ? [[GATE[0], GATE[1] - 0.4], [GATE[0], OUT]] : [], speed: 3 } : null;
  if (S.other && P && gap > 7.5) { S.other.x = GATE[0] - 8.5; S.other.z = OUT; }
  if (S.other) { const k = S.other, l = Math.hypot(k.x - GATE[0], k.z - OUT) + 3; k.speed = Math.max(3, l / 1.1); }
  const seed = dateRand(game.date, 'boss:' + S.side), zh = lang() === 'zh';
  S.B = createFight({ side: S.side, beaten: S.short, goes: f.goes, round: S.from || 1, rand: seed, zh, seat: PLACES.seat.z < PLACES.yard[3] ? [PLACES.seat.x, PLACES.seat.z] : null, lane: PLACES.lane || null, gown: !!game.gownOn, tips: !(S.short || Object.values(game.bossSeen || {}).some(Boolean)), bench: benchOf(D), letters: k => (zh ? labelLen(BOSS.say[k]) / 2 : BOSS.say[k].length) });
  S.keep = [D.handy, D.darren, D.her, ...D.mates, game.far.watch, game.far.two].map(p => ({ p, was: Object.fromEntries(POSE.map(k => [k, p[k]])) }));
  S.watchers = [game.far.watch, game.far.two, ...D.mates];
  const put = (p, x, z, h) => { Object.assign(p, stand, { x, z, heading: h }); return p; };
  { const [x, z, h] = benchOf(D); put(D.handy, x, z, h); }
  PLACES.hang.forEach(([x, z], i) => put(i ? D.her : D.darren, x, z, 0.2));
  S.crowd = S.watchers.map((p, i) => { put(p, i % 2 ? YARD[0] - 9 - i : YARD[2] + 9 + i, OUT + 0.15, 0); p.carry = null; p.tool = null; return { p, on: false }; });
  if (D.mates[0].look === D.mates[1].look) D.mates[1].look = D.mates[0].look === 'mateB' ? 'mateC' : 'mateB';
  S.cast = game.cast; game.cast = [D.handy, D.darren, D.her];
  calm(D.yard); D.yard.over = true; D.yard.peaceT = TUNE.dodgy.yard.peace;
  if (game.far.car.on && game.far.car.hold !== null) game.far.car.hold = null;
  S.scene = S.from ? null : createScene(S.short ? 'short' : 'enter', S);
  if (S.scene) canSkip(game, S);
  sync(game, S);
}

const benchOf = D => { const a = D.fixAt; return [a.x, a.z, Math.atan2(a.face[0] - a.x, a.face[1] - a.z)]; };


const GOON = { id: 'dodgy:goon', look: 'goon1', kind: 'walker', x: 0, z: 0, pose: 'stand' };
function goonTalks(S) { let best = null, least = 1e9; for (const g of S.B.goons.list) { const d = g.on ? Math.hypot(g.x - S.B.me.x, g.z - S.B.me.z) : 1e8; if (d < least) { least = d; best = g; } } GOON.x = best.x; GOON.z = best.z; return GOON; }
const NAMES_OF = { bloke: 'bloke', handy: 'handy', darren: 'darren', her: 'her', watch: 'watch' };
const who = (game, id) => { const D = game.dodgy; return id === 'owner' ? game.owner : id === 'peanut' ? game.dog : id === 'watch' ? game.far.watch : id === 'goon' ? goonTalks(game.boss) : D[NAMES_OF[id]]; };
export function stepBoss(game, dt, input = {}) {
  const S = game.boss, acts = input.actions || [];
  game.events.length = 0;
  if (!S.ready) ready(game, S);
  S.ev.length = 0; S.t += dt; S.n = (S.n || 0) + 1;
  const m = input.move || {}, has = k => { for (let i = 0; i < acts.length; i++) if (acts[i] === k) return true; return false; };
  if (S.slowT > 0) { S.slowT -= dt; dt *= T().scene.slow[1]; }
  if (S.hold > 0) S.hold -= dt;
  else if (S.scene) {
    const C = S.scene;
    if (!(S.canSkip && has('bossSkip') && skipScene(C, S))) stepScene(C, S, dt);
    for (let i = 0; i < C.ev.length; i++) S.ev.push(C.ev[i]);
    handyman(S.B, dt, C.ev);
    if (C.name === 'lost' && C.t > T().scene.lost.clunk) sendHome(S.B, dt);
    if (C.done) {
      const name = C.name; S.scene = null;
      (game.bossSeen || (game.bossSeen = {}))[seenKey(name)] = true; S.ev.push('boss:seen');
      if (name === 'won' || name === 'lost') { sayFor(game, S, null); finish(game, S, name, C); return; }
      placeFight(S.B); S.B.wait = 0.6; S.ev.push('boss:fight');
    }
  } else {
    const B = S.B;
    IN.x = m.x || 0; IN.z = m.z || 0; IN.dodge = has('dodge'); IN.hit = has('bossGrab');
    stepFight(B, dt, IN);
    for (let i = 0; i < B.ev.length; i++) { const e = B.ev[i]; S.ev.push(e); if (e === 'boss:out') { boss(game).goes = B.goes; S.slowT = T().scene.slow[0]; } }
    if (B.phase === 'won' || B.phase === 'lost') { S.hold = B.freeze; S.scene = createScene(B.phase, S); canSkip(game, S); if (B.phase === 'lost') { boss(game).goes = 0; S.slowT = T().scene.slow[0]; } }
  }
  others(game, S, dt); crowd(game, S, dt); sync(game, S);
  const L = S.scene ? S.scene.say : S.B.say;
  sayFor(game, S, L ? (S.scene ? L : { who: L.who, table: 'say', key: L.key }) : null);
  for (let i = 0; i < S.ev.length; i++) game.events.push(S.ev[i]);
}
const seenKey = name => (name === 'short' ? 'enter' : name);
function canSkip(game, S) { S.canSkip = !!(game.bossSeen && game.bossSeen[seenKey(S.scene.name)]); }
export const skipShows = S => !!S.scene && !!S.canSkip && S.scene.t >= T().scene.skip && !S.scene.done;
const IN = { x: 0, z: 0, dodge: false, hit: false };
function sayFor(game, S, L) {
  const key = L ? L.key : '';
  if (key === (S.say ? S.say.key : '')) { if (game.talk) game.talk.t = 1; return; }
  if (!L) { S.say = null; game.talk = null; return; }
  const p = who(game, L.who), text = BOSS[L.table][key];
  S.say = { key, text, who: L.who, name: BOSS.who[L.who] || (L.who === 'peanut' ? BOSS.her : NAMES[game.who] || '') };
  game.talk = L.who === 'peanut' ? null : { who: p.id || L.who, role: 'boss', text, t: 1, p };
}

function others(game, S, dt) {
  const O = S.other, B = S.B, C = S.scene;
  if (!O) return;
  const me = C ? C.me : B.me, he = C ? C.he : B.he;
  let tx, tz, sp;
  if (O.legs.length) { [tx, tz] = O.legs[0]; sp = O.speed; if (Math.hypot(tx - O.x, tz - O.z) < 0.2) { O.legs.shift(); return; } }
  else { tx = Math.max(YARD[0] + 0.8, Math.min(YARD[2] - 0.9, (me.x + he.x) / 2 + 0.6)); tz = OUT + (S.side === 'you' ? 0 : 0.05); sp = S.side === 'you' ? 2.8 : 1.5; }
  if (C && C.name === 'lost') { tx = S.side === 'peanut' ? GATE[0] - 0.1 : me.x + 0.75; tz = S.side === 'peanut' ? OUT + 0.7 : C.t > TUNE.boss.scene.lost.land ? me.z - 0.1 : OUT; sp = 3.4; }
  if (C && C.name === 'won' && C.gate < 0.3) { O.legs = []; if (O.z > GATE[1] - 0.3 && !(O.in)) { tx = GATE[0]; tz = GATE[1] - 0.5; if (Math.hypot(tx - O.x, tz - O.z) < 0.25) O.in = true; } else { O.in = true; tx = me.x + 0.8; tz = me.z + 0.35; } sp = 3.2; }
  const dx = tx - O.x, dz = tz - O.z, d = Math.hypot(dx, dz), s = d < (O.moving ? 0.08 : 0.5) ? 0 : Math.min(sp, d / dt);
  O.moving = s > 0;
  O.vx = d ? dx / d * s : 0; O.vz = d ? dz / d * s : 0; O.x += O.vx * dt; O.z += O.vz * dt;
  const to = s > 1.8 ? Math.atan2(dx, dz) : Math.atan2(he.x - O.x, he.z - O.z), t2 = C && C.name === 'won' && O.in && !s ? Math.atan2(me.x - O.x, me.z - O.z) : to;
  O.h += Math.atan2(Math.sin(t2 - O.h), Math.cos(t2 - O.h)) * Math.min(1, dt * 9);
  if ((O.yapT -= dt) <= 0) { O.yapT = 1.7 + 2.6 * S.B.rand(); if (S.side === 'you' && !(C && (C.name === 'won' || C.name === 'lost'))) { S.ev.push('boss:yap'); O.yap = 0.35; } }
  if (O.yap > 0) O.yap -= dt;
}

function spotOf(S, i) {
  const X = T().crowd, side = i % 2 ? -1 : 1, n = i >> 1, O = S.other;
  const near = side * Math.max(X.at[i % 2], O ? side * O.x + X.clear : 0);
  return near + side * X.apart * n;
}

function crowd(game, S, dt) {
  const B = S.B, C = S.scene, D = game.dodgy, X = T().crowd, fell = !!C && C.name === 'lost', laugh = fell && C.t >= T().scene.lost.laugh, out = (B.round >= 3 || fell) && !(C && ((C.name === 'won' && C.t > T().scene.won.end - 3.4 && C.t < 1e3) || false));
  for (let i = 0; i < S.crowd.length; i++) {
    const q = S.crowd[i], p = q.p, off = i % 2 ? YARD[0] - 9 - i : YARD[2] + 9 + i, tx = out ? spotOf(S, i) : off, d = tx - p.x, s = Math.sign(d) * Math.min(fell ? X.speed * 1.7 : X.speed, Math.abs(d) / dt), act = laugh ? 'laugh' : 'film';
    if (out && !q.on) { q.on = true; game.cast.push(p); }
    if (!q.on) continue;
    const going = Math.abs(d) > 0.05;
    p.vx = going ? s : 0; p.x += p.vx * dt; p.z = OUT + 0.35 + 0.3 * (i % 2);
    const he = C ? C.he : B.he, to = going ? Math.sign(d) * Math.PI / 2 : Math.atan2(he.x - p.x, he.z - p.z);
    p.heading += Math.atan2(Math.sin(to - p.heading), Math.cos(to - p.heading)) * Math.min(1, dt * 8);
    if (going) { if (p.cue && p.cue.kind === 'film') p.cue.kind = ''; } else if (!p.cue || p.cue.kind !== act) { cue(p, act, laugh ? 6 : 1e6); p.carry = 'phone'; }
    if (p.cue && p.cue.kind) p.cue.t += dt;
  }
  const H = D.handy, G = B.handy;
  H.x = G.x; H.z = G.z; H.heading = G.h; H.vx = G.vx; H.vz = G.vz; H.tool = G.st === 'fix' && !(C && C.name === 'won') ? D.tool : null;
  for (let i = 0; i < 2; i++) { const p = i ? D.her : D.darren, he = C ? C.he : B.he; p.heading = Math.atan2(he.x - p.x, he.z - p.z);
    let now = ''; for (let j = 0; j < S.ev.length; j++) { const e = S.ev[j]; if (e === 'boss:hit' || e === 'boss:thud') now = 'wince'; else if (e.startsWith('boss:take')) now = i ? 'clap' : 'armsUp'; }
    if (now && !laugh) { cue(p, now, now === 'wince' ? 1 : 1.7); p.stirT = p.cue.dur; } else if (p.stirT > 0) p.stirT -= dt;
    const act = laugh ? 'laugh' : B.round >= 2 || fell ? 'film' : i ? 'lookout' : 'folded';
    if (!(p.stirT > 0) && (!p.cue || p.cue.kind !== act)) { cue(p, act, laugh ? 6 : 1e6); if (act === 'folded') p.cue.how = 'right'; p.carry = act === 'film' || laugh ? 'phone' : null; } if (p.cue && p.cue.kind) p.cue.t += dt; }
}

function sync(game, S) {
  const C = S.scene, B = S.B, q = C ? C.me : B.me, h = C ? C.he : B.he, b = S.me, bloke = game.dodgy.bloke;
  b.vx = C ? 0 : q.vx; b.vz = C ? 0 : q.vz; b.x = q.x; b.z = q.z; b.heading = q.h;
  const down = C ? (C.name === 'lost' && (C.t < T().scene.lost.up || C.me.lying)) : B.down > 0;
  b.dizzy = down || (!C && B.phase === 'out') ? 1 : 0;
  Object.assign(bloke, { x: h.x, z: h.z, heading: h.h, vx: h.vx || 0, vz: h.vz || 0, pose: 'stand', seated: false, spot: null, goal: null });
  if (!C && B.goons.sat && (B.phase === 'goons' || B.phase === 'out')) { bloke.pose = 'sit'; bloke.seated = true; }
  if (S.other) { const O = S.other, a = O.b; a.x = O.x; a.z = O.z; a.vx = O.vx || 0; a.vz = O.vz || 0; a.heading = O.h; }
  game.safe.ox = game.owner.x; game.safe.oz = game.owner.z; game.safe.dx = game.dog.x; game.safe.dz = game.dog.z;
  S.items = itemsOf(B);
}


function finish(game, S, how, C) {
  const f = boss(game), D = game.dodgy, P = game.asPeanut, o = game.owner, d = game.dog, O = S.other, win = how === 'won';
  f.done = how; f.mid = false;
  { const q = dodge(game); q.over = true; q.told = true; }
  const me = S.me; Object.assign(me, { x: C.me.x, z: C.me.z, vx: 0, vz: 0, dizzy: 0 });
  if (O) {
    if (win) { O.x = me.x + 0.8; O.z = Math.min(me.z + 0.35, PLACES.yard[3] - 0.5); } else { O.x = P ? GATE[0] - 0.1 : me.x + 0.75; O.z = P ? OUT + 0.75 : me.z - 0.1; }
    Object.assign(O.b, { x: O.x, z: O.z, vx: 0, vz: 0, heading: Math.atan2(me.x - O.x, me.z - O.z) });
  }
  game.cast = S.cast;
  for (const k of S.keep) { const p = k.p, now = [p.x, p.z]; Object.assign(p, k.was, { cue: null, vx: 0, vz: 0 }); if (p === D.handy || p === D.darren || p === D.her) Object.assign(p, { x: now[0], z: now[1], pose: 'stand', seated: false, still: false, pause: false, spot: null, goal: null }); }
  Object.assign(D.handy, { x: S.B.handy.x, z: S.B.handy.z, heading: S.B.handy.h, tool: D.tool });
  for (const p of S.watchers) if (D.mates.includes(p)) { p.out = false; p.mark = null; }
  D.visit.phase = 'off'; D.visit.who = []; D.visit.next = D.t + T().scene.won.end;
  Object.assign(D.bloke, { still: false, pause: false, seated: false, pose: 'stand', spot: null, goal: null, mark: null, x: C.he.x, z: C.he.z });
  if (win) Object.assign(D.bloke, { out: false, pop: true }); else D.bloke.out = true;
  o.health = 100; o.dizzy = 0; game.talk = null;
  S.on = false;
  if (win) f.thong = O ? 'hers' : 'pocket'; else { f.limp = P ? 0 : T().after.limp; f.stain = true; }
  if (O) afresh(d);
  if (P) {
    Object.assign(d, { onLead: true, bar: 0, wonT: 0, grabbing: null, sprinting: false }); game.leadAt = 'dog'; P.trailing = false; P.walkRip = false;
    endCaught(P.brain, game); P.brain.stunT = 0;
  } else if (f.lead && O) { d.onLead = true; game.leadAt = 'dog'; }
  f.lead = false; f.her = null;
  if (O) { go(d, next(d), game); letGo(game, null, true); } else { resetOffers(game); settle(game); }
  calm(D.yard); D.yard.peaceT = TUNE.dodgy.yard.peace;
  if (win) { D.yard.curtainT = 0; S.keepT = O ? 40 : 0; }
  if (O && !P) { cue(d, 'wiggle', 3); }
  if (P && !win) { d.slinkT = T().after.slink; if (game.grubby) Object.assign(game.grubby, { on: true, washT: 0, rubT: 0 }); }
  cue(o, P ? (win ? 'hips' : 'sigh') : win ? 'armsUp' : 'headShake', 2.4);
  if (game.work) game.work.hush = TUNE.cozy.work.hush;
  game.events.push('boss:done', 'boss:' + how + ':day');
}


const B0 = PLACES.yard[3];
export function bossDay(game, dt) {
  const f = had(game);
  if (!f || f.done !== 'lost' || bossOn(game)) return;
  if (f.limp > 0) f.limp = Math.max(0, f.limp - dt);
  if (f.gateT > 0) f.gateT -= dt;
  if (f.stain) for (let i = 0; i < game.events.length; i++) if (game.events[i] === 'used:shower' || game.events[i] === 'used:dress') f.stain = false;
}
export const limping = game => { const f = had(game); return !!f && f.limp > 0 && !bossOn(game); };
export const stained = game => { const f = had(game); return !!f && !!f.stain && !game.asPeanut && !bossOn(game); };
export function bossGate(game) {
  if (!yardClosed(game)) return;
  for (let i = 0; i < 2; i++) {
    const b = i ? game.dog : game.owner, r = i ? 0.3 : 0.27;
    if (b.x > TUNE.farStreet.gate[0] - 0.4 && b.x < TUNE.farStreet.gate[1] + 0.4 && b.z < B0 + r && b.z > B0 - 1.6) {
      b.z = B0 + r; if (b.vz < 0) b.vz = 0;
      const f = had(game);
      if (!(f.gateT > 0) && b === (game.asPeanut ? game.dog : game.owner) && !(game.msg.left > 0)) { f.gateT = T().after.told; game.msg.text = BOSS.shut; game.msg.left = 3; game.events.push('boss:shutTold'); }
    }
  }
}
export function bossAfter(game, D) {
  const f = had(game);
  if (!f || !f.done) return;
  const told = f.told, b = game.asPeanut ? game.dog : game.owner;
  if (f.done === 'won') { if (D.knocked && knockSaid(game)) { D.knocked = false; told.nobody = true; } return; }
  const w = game.far.watch;
  if (!told.watch && near(game, w) < TUNE.dodgy.say && D.quietT <= 0 && say(game, D, w, BOSS.after.watch)) { told.watch = true; return; }
  const k = D.bloke;
  if (!told.mango && k.out && !k.seated && Math.hypot(b.x - PLACES.box[0], b.z - PLACES.box[1]) < 3 && Math.hypot(k.x - PLACES.sell.x, k.z - PLACES.sell.z) < 0.6 && say(game, D, k, BOSS.after.mango, { over: true })) { told.mango = true; D.pitched = true; cue(k, 'holdup', 2.2); }
}
export function bossGossip(game) {
  const f = had(game);
  if (f && f.thong === 'pocket' && !bossOn(game)) {
    const o = game.owner, d = game.dog, c = game.crate, shut = !!c && !c.door.open && Math.hypot(d.x - c.at[0], d.z - c.at[1]) < 0.7;
    if (!shut && !o.inBed && !o.couch && !game.fading && !game.match && !d.frenzy && Math.hypot(o.x - d.x, o.z - d.z) < T().give && Math.abs(o.vx || 0) + Math.abs(o.vz || 0) < 3) {
      f.thong = 'hers'; (game.boss || (game.boss = { on: false })).keepT = 40; cue(o, 'toss'); cue(d, 'wiggle', 3); game.events.push('boss:thong');
    }
  }
  if (!f || f.done !== 'lost' || f.told.neighbour || game.talk || !game.chatter || game.thought || game.asking || game.fading) return;
  const b = game.asPeanut ? game.dog : game.owner;
  for (let i = 0; i < game.cast.length; i++) {
    const p = game.cast[i];
    if (p.kind !== 'neighbour' || p.id.startsWith('far:') || p.downT > 0 || Math.hypot(p.x - b.x, p.z - b.z) > T().crowd.about) continue;
    f.told.neighbour = true;
    game.talk = { who: p.id, role: 'dodgy', text: BOSS.after.neighbour, t: TUNE.talk.for, p }; game.events.push('talk:dodgy');
    return;
  }
}
function knockSaid(game) {
  if (game.talk && !['far', 'dodgy', 'funny'].includes(game.talk.role)) return false;
  game.talk = { who: 'dodgy:bloke', role: 'dodgy', text: BOSS.after.nobody, t: TUNE.talk.for, door: true, p: { id: 'dodgy:bloke', look: 'gown', kind: 'walker', x: PLACES.door[0], z: PLACES.door[1] - 0.2, pose: 'stand' } };
  game.events.push('talk:dodgy');
  return true;
}
export function knockOffers(game) {
  if (!game.dodgy) return;
  game.offers.push({ key: 'bossKnock', at: () => PLACES.door, reach: 1.3, sight: false, rank: 0.9, when: g => yardFree(g) && !g.asPeanut && !g.fading });
}
export function knock(game) { if (!yardFree(game)) return; game.dodgy.knocked = true; game.events.push('boss:knock'); cue(game.owner, 'holdup', 0.8); }

export function bossBuzz(game) {
  const S = game.boss, Z = T().feel.buzz; let b = null;
  if (!S) return b;
  for (let i = 0; i < S.ev.length; i++) { const e = S.ev[i]; if (e === 'boss:hit' || e === 'boss:thud' || e === 'boss:bang') return Z.hit; if (e === 'boss:won') return Z.win; if (e === 'boss:bonk' || e === 'boss:goon' || e.startsWith('boss:take')) b = Z.grab; else if (!b && (e === 'boss:crash' || e === 'boss:lane' || e === 'boss:clang' || e === 'boss:junk' || e === 'boss:handy' || e === 'boss:gate')) b = Z.crash; else if (!b && e === 'boss:dodge') b = Z.dodge; }
  return b;
}

export function bossCard(game) {
  const f = had(game);
  return f && f.done ? BOSS.card[f.done][game.asPeanut ? 1 : 0] : '';
}

export function resumeBoss(game) {
  const f = had(game), D = game.dodgy;
  if (!f || !f.mid || f.done || !D) return false;
  const P = game.asPeanut, me = P ? game.dog : game.owner, b = P ? game.owner : game.dog;
  Object.assign(me, { x: START.me[0], z: START.me[1], vx: 0, vz: 0, heading: Math.PI });
  if (P || f.with) { Object.assign(b, { x: START.me[0] + 1.4, z: OUT, vx: 0, vz: 0, heading: Math.PI }); game.dog.onLead = false; if (game.leadAt === 'dog') game.leadAt = 'hand'; }
  else if (f.her) { const d = game.dog, h = f.her; Object.assign(d, { x: h.x, z: h.z, vx: 0, vz: 0, onLead: false, loose: h.loose }); game.leadAt = h.leadAt; go(d, h.loose ? 'loose' : next(d), game); }
  if (P) { P.trailing = true; endCaught(P.brain, game); P.brain.stunT = T().scene.ahead + 1; }
  if (P || f.with) letGo(game, null, true); else { resetOffers(game); settle(game); }
  Object.assign(D.yard, { n: 3, t: TUNE.dodgy.yard.at[2], outT: 0, gapT: 0, doorT: T().scene.ahead });
  return true;
}

export function bossHook(game, what, beaten = false, alone = false) {
  const D = game.dodgy;
  if (!what || !D) return;
  const [a, b, c, e] = what.split(':'), P = game.asPeanut, o = game.owner, d = game.dog, f = boss(game), me = P ? d : o, other = P ? o : d;
  if (beaten) game.beatenBoss = true;
  Object.assign(f, { goes: T().goes, done: '', mid: false });
  Object.assign(me, { x: 0.6, z: -61, vx: 0, vz: 0, heading: Math.PI }); if (P || !alone) Object.assign(other, { x: 2, z: OUT, vx: 0, vz: 0, heading: Math.PI });
  o.inBed = false; d.onLead = false; d.state = P ? 'steer' : d.state; if (game.leadAt === 'dog' || P) game.leadAt = 'hand'; if (P) { P.trailing = true; P.brain.stunT = 9; }
  Object.assign(game.safe, { ox: o.x, oz: o.z, dx: d.x, dz: d.z });
  D.awake = D.live = true; D.kind = D.kind || 'party';
  if (a === 'warn') { Object.assign(D.yard, { n: 3, t: TUNE.dodgy.yard.at[3] - 1, doorT: 2 }); return; }
  if (!startBoss(game, D)) return;
  const S = game.boss, none = { move: { x: 0, z: 0 }, actions: [] }, run = s => { for (let t = 0; t < s - 1e-9; t += DT) stepBoss(game, DT, none); };
  if (a === 'enter') { if (b) run(Number(b)); return; }
  S.from = a === 'goons' ? 2 : a === 'tug' || a === 'win' ? 3 : a === 'lose' ? 1 : Math.max(1, Math.min(3, Number(a) || 1));
  stepBoss(game, 1e-4, none);
  const B = S.B; placeFight(B); B.swing.t = 9;
  if (a === 'goons') {
    B.help = 4; B.handy.bent = true; B.me.x = -0.4; B.me.z = -61.6;
    if (b) { goonsAt(B, Number(b) || 0); B.queue.length = 0; run(Number(c) || 0.1); } else { B.got = 2; B.won = true; B.phase = 'rest'; B.pt = 9; }
    return;
  }
  if (S.from === 3) { B.help = 4; B.handy.bent = true; }
  if (b === 'help') { B.said.add('round2'); B.n = 1; B.phase = 'rest'; B.wait = 0; B.pt = 1; B.first.stumble = B.first.charge = false; Object.assign(B.me, { x: -0.6, z: -60.4 }); Object.assign(B.he, { x: 0.4, z: -64.6 }); run(Number(c) || 0.05); return; }
  if (!b && (a === '1' || a === '2' || a === '3')) return;
  const quiet = () => { B.queue.length = 0; B.say = null; for (const k of Object.keys(LINES)) B.said.add(k); B.first.stumble = B.first.charge = false; };
  if (a === 'tug') { quiet(); B.said.delete('gown'); B.said.delete('pull'); B.said.delete('rope'); B.loose = 99; }
  if (a === 'tug' || b === 'hit' || b === 'stumble') { if (a !== 'tug') quiet(); Object.assign(B.me, { x: B.he.x - 0.5, z: B.he.z + 1.35 }); B.phase = 'stumble'; B.pt = 0; B.wait = 2; if (b !== 'stumble') stepBoss(game, DT, { ...none, actions: ['bossGrab'] }); run(a === 'tug' ? Number(b) || 1.2 : 0.14); }
  else if (a === 'win' || a === 'lose') { quiet(); if (a === 'win') { Object.assign(B.me, { x: 0.2, z: -61.4 }); Object.assign(B.he, { x: -0.6, z: -63.2, h: 0.4 }); B.round = 3; } else Object.assign(B.he, { x: 0.8, z: -62.4, h: 0 }); B.phase = a === 'win' ? 'won' : 'lost'; B.goes = 0; run(Number(b) || 0.05); }
  else if (b === 'break') { quiet(); B.round--; B.won = true; B.phase = 'rest'; B.pt = 9; B.said.delete('round' + (B.round + 1)); run(1.4); }
  else if (b === 'hurt' || b === 'out') { quiet(); B.hp = b === 'out' ? 1 : T().hp; Object.assign(B.he, { x: B.me.x, z: B.me.z - 0.5 }); B.phase = 'go'; B.kind = 'charge'; B.run = 3; B.gone = 0; run(b === 'out' ? 1 : 0.3); }
  else {
    quiet(); const list = T().order[B.beaten ? 'again' : 'fresh'][B.round - 1], kind = b === 'dodge' ? 'charge' : b;
    B.n = Math.max(0, list.findIndex(k => k.startsWith(kind))); B.phase = 'rest'; B.wait = 0; B.pt = 1; Object.assign(B.me, { x: -0.2, z: -60.6 }); Object.assign(B.he, { x: 0.3, z: -64.4 });
    for (let i = 0; i < 200 && B.phase !== 'wind'; i++) run(DT);
    if (b === 'dodge') { for (let i = 0; i < 300 && !(B.phase === 'go' && Math.hypot(B.he.x - B.me.x, B.he.z - B.me.z) < 1.7); i++) run(DT); stepBoss(game, DT, { move: { x: 1, z: 0 }, actions: ['dodge'] }); run(0.16); }
    else if (c === 'go') { for (let i = 0; i < 300 && B.phase !== 'go'; i++) run(DT); run(Number(e) || 0.2); } else { const k = Number(c) || 0.8; for (let i = 0; i < 300 && B.phase === 'wind' && B.pt / B.windFor < k; i++) run(DT); }
  }
}
