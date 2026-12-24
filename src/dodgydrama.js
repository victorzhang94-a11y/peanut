import { TUNE } from './tune.js?v=e8f617c';
import { DODGY } from './dodgywords.js?v=e8f617c';
import { PLACES, dodge, hourOf, put, out, say, there, dazed, cueHer } from './dodgyhouse.js?v=e8f617c';
import { callFarCar, parkFarCar, carThere } from './farcar.js?v=e8f617c';
import { cue } from './react.js?v=e8f617c';
import { alone } from './withher.js?v=e8f617c';

export const LENGTH = { couple: 68, police: 52, car: 74, party: 60 };
const SPEAKER = { couple: 'darren', police: 'cop', car: 'handy', party: 'handy' };
const PULL = -1, BESIDE = [PULL, -53.35], DOOR = { x: PLACES.door[0], z: PLACES.door[1], in: true };
const at = (x, z, fx, fz, more) => ({ x, z, face: [fx, fz], ...more });

const LAND = [[-0.9, -64.2, 0.4], [0.6, -63.5, 1.9], [-1.9, -63.1, 2.6], [-0.2, -62.5, 0.9], [1.3, -62.2, 3.3], [-2.4, -64.4, 1.3], [-1.2, -61.6, 2.2]];
export const SOCKS = [2, 5], OUT_AT = 3, OUT_EVERY = 1.3, FLY = 0.8, PICK = [36, 39.5, 43];
const PICKS = [[0, 5, 1], [2, 3], [6, 4]];
const picked = (s, i) => PICKS.some((list, k) => list.includes(i) && s >= PICK[k] + 1.8);
export const landed = (s, i) => s >= OUT_AT + i * OUT_EVERY + FLY && !picked(s, i);
export function clothes(s) {
  const list = [];
  for (let i = 0; i < LAND.length; i++) {
    const u = (s - OUT_AT - i * OUT_EVERY) / FLY, [x, z, a] = LAND[i], [wx, wz] = PLACES.window;
    if (u < 0 || picked(s, i)) continue;
    const k = Math.min(1, u);
    list.push({ x: wx + (x - wx) * k, z: wz + (z - wz) * k, y: 0.02 + 0.004 * i + (k < 1 ? 1.5 * (1 - k) + 2.2 * k * (1 - k) : 0), a: a + 5 * (1 - k), i });
  }
  return list;
}
export const lands = i => LAND[i];

const cueIf = (live, p, ...a) => { if (live && !dazed(p)) cue(p, ...a); };
const SCENES = {
  couple: [
    [0, (g, D) => { come(g, D, D.darren); put(D.darren, at(-0.9, -62.9, ...PLACES.window)); }],
    [6, (g, D, live) => cueIf(live, D.darren, 'clutch', 2)],
    [10, (g, D) => { come(g, D, D.her); put(D.her, at(1.05, -65.35, -0.9, -62.9)); }],
    [13, (g, D, live) => cueIf(live, D.her, 'point', 3), ['her', 'out']],
    [18, (g, D, live) => cueIf(live, D.darren, 'armsUp', 2.4), ['darren', 'back']],
    [23, (g, D, live) => { cueIf(live, D.her, 'wag', 3); cueIf(live, D.darren, 'hips', 3); }],
    [28, (g, D, live) => { cueIf(live, D.her, 'armsUp', 2); cueIf(live, D.darren, 'headScratch', 2.5); }],
    [32, (g, D, live) => { cueIf(live, D.darren, 'sigh', 2); }],
    ...PICK.map((s, k) => [s, (g, D, live) => { const [x, z] = LAND[PICKS[k][0]]; put(D.darren, at(x + 0.35, z + 0.3, x, z)); if (live) D.scene.bend = 1.1; }]),
    [48, (g, D) => { put(D.her, at(-0.6, -63.5, -0.55, -62.4)); put(D.darren, at(-0.55, -62.4, -0.6, -63.5)); }],
    [52, () => {}, ['her', 'up']],
    [58, (g, D) => { put(D.her, at(-0.6, -62.95, -0.55, -62.4)); D.her.hug = D.darren.hug = true; }],
    [62, (g, D) => { D.her.hug = D.darren.hug = false; put(D.her, DOOR); }],
    [63, (g, D) => put(D.darren, { ...DOOR })],
  ],
  police: [
    [0, (g, D, live) => { car(g, D, 'police', live); take(D.bloke); put(D.bloke, PLACES.sell); }],
    [1, (g, D) => { D.scene.wait = 'car'; }],
    [2, (g, D) => { come(g, D, D.cop, BESIDE); put(D.cop, at(1.75, -57.15, 0.9, -58.2)); }],
    [8, (g, D, live) => { cueIf(live, D.cop, 'nod', 1.6); cueIf(live, D.bloke, 'wave', 1.6); }],
    [12, (g, D) => { D.scene.pat = 'come'; }],
    [30, (g, D) => { D.scene.pat = null; put(D.cop, { x: BESIDE[0], z: BESIDE[1], in: true }); D.scene.wait = 'cop'; }],
    [34, (g, D, live) => { cueIf(live, D.bloke, 'wave', 1.6); drive(g, D); }],
    [36, () => {}, ['bloke', 'bloke']],
    [44, (g, D) => { D.bloke.part = false; }],
  ],
  car: [
    [0, (g, D, live) => car(g, D, 'mate', live)],
    [1, (g, D) => { D.scene.wait = 'car'; }],
    [2, (g, D) => { come(g, D, mate(D), BESIDE); put(mate(D), { ...DOOR }); }],
    [6, (g, D) => { D.scene.wait = 'mate'; }],
    [14, (g, D) => { come(g, D, mate(D)); mate(D).tool = 'envelope'; put(mate(D), at(-2.1, -53.45, -1, -51.7)); D.scene.wait = 'there'; }],
    [22, (g, D, live) => { cueIf(live, mate(D), 'clutch', 2.4); D.scene.puff = true; }, ['mate', 'stuck']],
    [24, (g, D) => {
      take(D.handy); put(D.handy, at(1.85, -52.6, 0.9, -51.8)); take(D.bloke); put(D.bloke, at(0.25, -53.6, 0.2, -51.7)); come(g, D, D.darren); put(D.darren, at(-3.5, -53.9, -2, -51.8)); }],
    [31, (g, D, live) => cueIf(live, D.handy, 'point', 3), ['handy', 'advice']],
    [37, (g, D, live) => { cueIf(live, D.bloke, 'point', 2.5); cueIf(live, D.darren, 'headScratch', 2.5); }, ['bloke', 'bloke']],
    [43, (g, D, live) => { cueIf(live, D.handy, 'fiddle', 5); cueIf(live, mate(D), 'facepalm', 2.5); cueIf(live, D.darren, 'hips', 4); }],
    [49, (g, D, live) => { D.scene.puff = false; cueIf(live, D.handy, 'armsUp', 2.6); cueIf(live, D.bloke, 'clap', 2.5); cueIf(live, D.darren, 'clap', 2.5); }, ['handy', 'goes']],
    [55, (g, D) => { put(mate(D), { x: BESIDE[0], z: BESIDE[1], in: true }); put(D.handy, at(1.6, -54.4, 0.4, -51.8)); D.scene.wait = 'mate'; }],
    [59, (g, D, live) => { drive(g, D); cueIf(live, D.bloke, 'wave', 1.8); }],
    [62, (g, D) => { D.handy.part = D.bloke.part = false; put(D.darren, { ...DOOR }); }],
  ],
  party: [
    [0, (g, D) => { take(D.bloke); if (D.bloke.out) put(D.bloke, { ...DOOR }); }],
    [2, (g, D) => { come(g, D, D.her); put(D.her, at(1, -62.4, ...PLACES.door)); take(D.handy); put(D.handy, at(-2.5, -62.5, ...PLACES.door)); }],
    [5, (g, D) => { come(g, D, D.darren); put(D.darren, at(-0.75, -61.9, ...PLACES.door)); }],
    [11, (g, D, live) => { for (const p of [D.her, D.darren, D.handy]) cueIf(live, p, 'crouch', 9.5); D.scene.wait = 'in'; }, ['handy', 'hush']],
    [18, (g, D) => { come(g, D, D.bloke); put(D.bloke, at(2.6, -65.2, 0.6, -61)); }],
    [20.5, (g, D, live) => { for (const p of [D.her, D.darren, D.handy]) cueIf(live, p, 'armsUp', 3); }, ['her', 'shout']],
    [26, (g, D, live) => { cueIf(live, D.bloke, 'headShake', 2.5); cueIf(live, D.darren, 'facepalm', 2.5); }, ['bloke', 'bloke']],
    [32, (g, D, live) => { put(D.bloke, at(1.7, -63.6, 0.2, -62)); cueIf(live, D.her, 'laugh', 2.5); cueIf(live, D.handy, 'headScratch', 2.5); }],
    [37, (g, D, live) => { put(D.handy, at(4.45, -61.35, 5.4, -61.05)); cueIf(live, D.bloke, 'laugh', 2.5); }],
    [43, (g, D, live) => { cueIf(live, D.handy, 'fiddle', 4); cueIf(live, D.darren, 'clap', 2.5); }],
    [49, (g, D, live) => { cueIf(live, D.bloke, 'smile', 1.4); put(D.her, { ...DOOR }); }],
    [51, (g, D) => { put(D.darren, { ...DOOR }); D.handy.part = false; }],
  ],
};
const mate = D => D.mates[0];
const take = p => { p.part = true; };
function come(game, D, p, from) { p.part = true; if (!p.out) { out(game, D, p, from); if (!D.scene.live) p.fresh = 0; } }
function car(game, D, what, live) {
  D.scene.car = what;
  if (!live) return;
  callFarCar(game, PULL, what);
}
function drive(game, D) { D.scene.car = null; const c = game.far.car; if (c.on && c.hold !== null) c.hold = null; }
export const puffing = game => { const D = game.dodgy, S = D && D.scene; return !!S && !!S.puff && carThere(game.far.car); };

const WAIT = 45;
function waiting(game, D, S, dt) {
  if (!S.wait) return false;
  if ((S.waitT = (S.waitT || 0) + dt) < WAIT) {
    const c = game.far.car;
    if (S.wait === 'car') { if (!carThere(c)) { if (!c.on) callFarCar(game, PULL, S.car); return true; } }
    else if (S.wait === 'cop' ? D.cop.out : S.wait === 'mate' ? mate(D).out : S.wait === 'in' ? D.bloke.out : !there(mate(D))) return true;
  }
  S.wait = null; S.waitT = 0;
  return false;
}

export function stepDrama(game, D, dt, awake) {
  const f = dodge(game), h = hourOf(game), jump = h - (f.h ?? 0);
  f.h = h;
  if (f.over) return;
  if (h < D.at) { f.s = -1; return; }
  if (f.s < 0) f.s = jump > 0.1 ? (h - D.at) * PER_HOUR : 0;
  else if (jump > 0.1) f.s += jump * PER_HOUR;
  const end = LENGTH[D.kind];
  if (!awake) { f.s += dt; if (f.s >= end) finish(game, D, f); return; }
  if (!D.scene) D.scene = { i: 0, live: false, wait: null, waitT: 0, holdT: 0, line: null, car: null, puff: false, pat: null, bend: 0 };
  const S = D.scene, list = SCENES[D.kind];
  if (list[S.i] && f.s - list[S.i][0] > 1.5) {
    S.live = false; S.wait = null;
    while (S.i < list.length && f.s >= list[S.i][0]) list[S.i++][1](game, D, false);
    S.wait = null;
    const c = game.far.car;
    if (S.car && !c.on) parkFarCar(game, PULL, S.car);
    if (!S.car && c.on && c.hold !== null) c.on = false;
  }
  S.live = true;
  speak(game, D, S, dt);
  if (S.bend > 0 && (S.bend -= dt) <= 0) cue(D.darren, 'crouch', 1.4);
  pat(game, D, S, dt);
  if (f.s >= end) { finish(game, D, f); return; }
  if (S.holdT > 0) { S.holdT -= dt; return; }
  if (waiting(game, D, S, dt)) return;
  f.s += dt;
  while (S.i < list.length && f.s >= list[S.i][0] && !S.wait) {
    const [, act, line] = list[S.i++];
    act(game, D, true);
    if (line) S.line = { p: line[0] === 'mate' ? mate(D) : D[line[0]], text: DODGY.drama[D.kind][line[1]], t: 4 };
  }
}
const PER_HOUR = TUNE.day.length / (TUNE.day.end - TUNE.day.start);
function speak(game, D, S, dt) {
  const L = S.line;
  if (!L) return;
  if (say(game, D, L.p, L.text, { from: 14, over: true }) || (L.t -= dt) <= 0) S.line = null;
}

function pat(game, D, S, dt) {
  const d = game.dog, p = D.cop;
  if (!S.pat || !p.out || dazed(p)) return;
  const g = Math.hypot(d.x - p.x, d.z - p.z);
  if (S.pat === 'come') {
    if (g > 11 || d.frenzy) {
      put(p, at(1.75, -57.15, 0.9, -58.2));
      if (!S.said && alone(game) && say(game, D, p, DODGY.noDog, { from: 14, over: true })) { S.said = true; cue(p, 'headScratch', 2.4); }
      return;
    }
    if (g < 2.6 && !S.said && say(game, D, p, DODGY.drama.police.hello, { from: 14, over: true })) S.said = true;
    if (g > 1.15) { put(p, { x: d.x + (p.x - d.x) / g, z: d.z + (p.z - d.z) / g, face: [d.x, d.z] }); return; }
    S.pat = 'down'; S.patT = 6;
    put(p, { x: p.x, z: p.z, face: [d.x, d.z] });
    cue(p, 'ruffle', S.patT); cueHer(game, p, S.patT);
    return;
  }
  if ((S.patT -= dt) <= 0 || g > 2) S.pat = null;
}

export function worse(game, D) {
  const f = dodge(game), S = D.scene, T = TUNE.dodgy.drama;
  if (!S || f.over || f.s < 0 || f.worse >= T.most) return false;
  f.worse++;
  S.holdT = T.worse;
  const p = D[SPEAKER[D.kind]];
  if (f.worse === 1 && p.out) S.line = { p, text: DODGY.drama[D.kind].worse, t: 5 };
  for (const q of D.all) if (q.part && q.out && !dazed(q) && game.cast.includes(q)) cue(q, q === p ? 'clutch' : 'laugh', 2.4);
  game.events.push('dodgy:worse');
  return true;
}

export function endDrama(game, D) { const f = dodge(game); if (D.scene && !f.over) finish(game, D, f); }
function finish(game, D, f) {
  f.over = true; f.s = LENGTH[D.kind];
  if (D.scene) drive(game, D);
  for (const p of D.all) { p.part = false; p.hug = false; }
  for (const p of [D.her, D.darren]) if (p.out) put(p, { ...DOOR });
  if (D.cop.out) D.cop.out = false;
  D.scene = null;
  game.events.push('dodgy:over');
}

export function sceneAt(game, D, s) {
  const f = dodge(game);
  D.at = Math.min(D.at, hourOf(game)); f.over = false; f.s = s; f.h = hourOf(game); f.worse = 0;
  D.scene = null;
}
