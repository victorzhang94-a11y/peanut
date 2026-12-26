import { TUNE } from './tune.js?v=dc17f8a';
import { DODGY } from './dodgywords.js?v=dc17f8a';
import { PLACES, DEALS, picks, dodge, hourOf, any, near, who, dazed, inYard, put, drive, out, say, think, there } from './dodgyhouse.js?v=dc17f8a';
import { createYard, stepYard, yardHas, crossed, atGate } from './dodgyyard.js?v=dc17f8a';
import { createLane, stepLane, laneHas, laneSleeps } from './dodgylane.js?v=dc17f8a';
import { stepDrama, worse, sceneAt } from './dodgydrama.js?v=dc17f8a';
import { stepDeal, stepItems, dealOpen } from './dodgydeal.js?v=dc17f8a';
import { callFarCar, carThere } from './farcar.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { bossAfter, bossGossip, bossDay, boss, yardFree, yardClosed } from './boss.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { easeAngle } from './ease.js?v=dc17f8a';

const T = () => TUNE.dodgy, DOOR = { x: PLACES.door[0], z: PLACES.door[1], in: true };
const FIX = { washer: { x: -4.75, z: -62.05, face: [-5.7, -62] }, bike: { x: -4.85, z: -64.05, face: [-5.75, -64] }, mower: { x: -4.95, z: -62.95, face: [-5.8, -62.8] } };
const WEAR = ['mateA', 'mateB', 'mateC', 'mateD'];

export function dodgyPeople(game, createPerson) {
  const pick = picks(game.date);
  const mk = (id, look, name, from) => {
    const p = createPerson({ id: 'dodgy:' + id, name, kind: 'walker', look, x: from.x, z: from.z });
    Object.assign(p, { carry: null, tool: null, here: true, out: false, pop: false, part: false, fresh: 0, mark: null, speed: T().walk });
    p.due = () => p.out;
    return p;
  };
  const N = DODGY.names, bloke = mk('bloke', 'gown', N.bloke, PLACES.sell), handy = mk('handy', 'handyman', N.handy, FIX[pick.fix]), darren = mk('darren', 'darren', N.darren, DOOR), her = mk('her', 'shouter', N.her, DOOR),
    cop = mk('cop', 'officer', N.cop, DOOR), mates = [0, 1].map(i => mk('mate' + i, WEAR[i], N.mate, { x: PLACES.end[0], z: PLACES.end[1] }));
  handy.tool = pick.tool; bloke.tool = 'phone';
  game.dodgy = { ...pick, fixAt: FIX[pick.fix], t: 0, awake: false, bloke, handy, darren, her, cop, mates, all: [bloke, handy, darren, her, cop, ...mates], scene: null, yard: createYard(), lane: createLane(), guard: { x: 0, z: 0, face: [0, 0], speed: 1 }, inside: { ...DOOR, speed: 1 }, sellAt: { ...PLACES.sell, face: [...PLACES.sell.face] }, items: null, had: null, owe: null,
    visit: { n: 0, phase: 'off', t: 0, next: T().visits.first, who: [], car: false }, home: { t: 0, on: false, i: 0, n: 0, away: false, wait: undefined, at: false }, hang: { i: 0, t: 0, met: false, shy: false, row: false, close: false, at: PLACES.hang.map(([x, z]) => ({ x, z, face: [x, z + 1] })) }, quietT: 0, last: new Map(), idleT: 0, idle: 0, phoneT: 0, down: new Set() };
  return game.dodgy.all;
}

export function stepDodgy(game, dt) {
  const D = game.dodgy;
  if (!D || !game.day || game.day.ended) return;
  D.t += dt; D.live = true;
  if (D.quietT > 0) D.quietT -= dt;
  stepItems(game, D);
  felled(game, D);
  stepYard(game, D, dt);
  bloke(game, D, dt); handyman(game, D, dt); pair(game, D, dt); mates(game, D, dt);
  after(game, D); stepLane(game, D, dt); bossAfter(game, D);
  for (let i = 0; i < D.all.length; i++) drive(game, D, D.all[i]);
}

export function dayDodgy(game, dt) {
  const D = game.dodgy;
  if (!D || !game.day || game.day.ended) return;
  D.awake = !!D.live; D.live = false;
  if (!D.awake) {
    D.quietT = 0;
    if (D.yard.n || D.yard.t || D.yard.shooT) D.yard = createYard();
    laneSleeps(D.lane);
    if (D.visit.phase !== 'off') away(D);
  }
  stepDrama(game, D, dt, D.awake);
  stepDeal(game, D, dt);
  bossGossip(game); bossDay(game, dt);
}


const speakers = (game, D, p, text, from) => {
  if (D.quietT > 0 || (game.far && game.far.quietT > 0) || D.t - (D.last.get(p) ?? -Infinity) < T().again) return false;
  if (game.thought || game.asking || !say(game, D, p, text, { from })) return false;
  D.last.set(p, D.t);
  return true;
};
const about = game => hourOf(game) >= T().hours[0] && hourOf(game) < T().hours[1];

function bloke(game, D, dt) {
  const p = D.bloke, X = T();
  if (yardFree(game)) return;
  if (laneHas(game, D) || yardHas(game, D)) return;
  if (!about(game)) { if (p.out && !p.part) put(p, DOOR); return; }
  if (p.part) return;
  const me = who(game), gate = Math.hypot(me.x - PLACES.gate[0], me.z - PLACES.yard[3]) < X.yard.watch, smug = yardClosed(game) && !boss(game).told.mango, sell = (dealOpen(game) || smug) && Math.hypot(me.x - PLACES.box[0], me.z - PLACES.box[1]) < X.near && !inYard(me);
  if (!p.out) { come(game, D, p); }
  const shut = yardClosed(game), at = sell || (!shut && dealOpen(game) && dateRand(game.date, 'dodgy:box:' + Math.floor(hourOf(game) / X.block))() < X.box);
  const S = D.sellAt; if (gate) { S.face[0] = me.x; S.face[1] = me.z; } else { S.face[0] = PLACES.sell.face[0]; S.face[1] = PLACES.sell.face[1]; }
  put(p, at ? S : COUCH);
  if (p.seated) p.heading = easeAngle(p.heading, gate ? Math.max(-X.yard.turn, Math.min(X.yard.turn, Math.atan2(me.x - p.x, me.z - p.z))) : 0, 5, dt);
  if (shut) {
    p.tool = at ? 'phone' : 'coffee';
    const g = near(game, p); if (g > TUNE.boss.after.mug + 2) D.mugged = false;
    if (!at && there(p) && g < TUNE.boss.after.mug && !D.mugged) { D.mugged = true; cue(p, 'raise', 2.6); }
    if (!at) return;
  }
  if (!there(p)) return;
  if ((D.phoneT -= dt) <= 0 && near(game, p) > 3.5) { D.phoneT = 14; cue(p, D.idle++ % 2 ? 'phone' : 'checkPhone', 6); }
  if (sell && at && !smug && !D.scene && !game.asPeanut && game.context === 'dealYes') {
    const L = game.talk, line = DODGY.deal[D.deal];
    if (L && L.p === p && L.text === line) L.t = Math.max(L.t, X.deal.hold);
    else if (!L || L.role !== 'dodgy') say(game, D, p, line, { from: 5, over: true });
  }
  if (!sell) D.pitched = false;
  else if (at && !smug && !D.pitched && !D.scene && near(game, p) < 3.6 && say(game, D, p, DODGY.deal[D.deal], { from: 5, over: true })) { D.pitched = true; cue(p, 'holdup', 2.2); }
}
const COUCH = { ...PLACES.up, pose: 'sit' };

function come(game, D, p) { out(game, D, p); if (D.t < 0.5) { p.fresh = 0; p.first = true; } }

function handyman(game, D, dt) {
  const p = D.handy;
  if (!about(game)) { if (p.out && !p.part) put(p, DOOR); return; }
  if (!p.out) { come(game, D, p); }
  if (p.part) return;
  put(p, FIX[D.fix]);
  if (!there(p)) return;
  const b = who(game), g = near(game, p);
  if (g < 5 && !D.met) { D.met = true; cue(p, 'wave', 1.6); return; }
  if (g > 7) D.met = false;
  if (g < T().say && speakers(game, D, p, DODGY.handy, T().say)) { cue(p, 'point', 2.4); Object.assign(p.cue, { how: 'at', lx: b.x, lz: b.z }); D.idleT = 4; return; }
  if ((D.idleT -= dt) <= 0) { const k = ['fiddle', 'fiddle', 'headScratch', 'fiddle', 'hips'][D.idle++ % 5]; D.idleT = k === 'fiddle' ? 4.5 : 3; cue(p, k, k === 'fiddle' ? 4 : 2.4); }
}

const ROW = ['wag', 'hips', 'point', 'headShake', 'armsUp', 'sigh', 'laugh', 'shrug'];
const HANG = [['folded', 'lookout', 5.5], ['huddle', 'huddle', 4], ['row', 'row', 3], ['row', 'row', 3], ['row', 'row', 3], ['folded', 'hide', 4.5], ['lookout', 'folded', 5], ['huddle', 'huddle', 3.5], ['row', 'row', 3], ['row', 'row', 3]];
export function hang(p, kind, secs) { cue(p, kind, secs); if (kind === 'folded') p.cue.how = 'right'; }
function pair(game, D, dt) {
  const on = any(hourOf(game), T().couple), H = D.hang;
  for (let i = 0; i < 2; i++) {
    const p = i ? D.her : D.darren;
    if (p.part) continue;
    if (!on) { if (p.out) put(p, DOOR); continue; }
    if (!p.out) { come(game, D, p); }
    put(p, H.at[i]);
  }
  if (!on || D.darren.part || D.her.part || !there(D.darren) || !there(D.her)) { H.met = false; H.t = 0; return; }
  const b = who(game), g = near(game, D.darren), X = T().hang, seen = g < X.near;
  if (seen !== H.met && (seen || g > X.far)) {
    H.met = seen; H.shy = false; H.t = seen ? X.freeze : 0;
    if (seen) { cue(D.darren, 'freeze', X.freeze); cue(D.her, 'freeze', X.freeze); }
  }
  for (let i = 0; i < 2; i++) { const f = H.at[i].face; if (H.met) { const p = i ? D.her : D.darren, k = i && H.shy ? -1 : 1; f[0] = p.x + (b.x - p.x) * k; f[1] = p.z + (b.z - p.z) * k; } else { f[0] = H.row ? H.at[1 - i].x : H.at[i].x + (H.close ? (i ? -0.6 : 0.6) : 0); f[1] = H.row ? H.at[1 - i].z : H.at[i].z + 1; } }
  if ((H.t -= dt) > 0) return;
  if (H.met) { H.shy = true; H.t = 4.5; hang(D.darren, 'folded', 4.6); hang(D.her, 'hide', 4.6); return; }
  const [his, hers, secs] = HANG[H.i++ % HANG.length]; H.shy = false; H.t = secs; H.row = his === 'row'; H.close = his === 'huddle';
  if (H.row) { const n = D.row = (D.row || 0) + 1; cue(n % 2 ? D.her : D.darren, ROW[n % (ROW.length - 1)], 2.2); hang(n % 2 ? D.darren : D.her, 'folded', 2.8); return; }
  hang(D.darren, his, secs); hang(D.her, hers, secs);
}


function away(D) { for (const p of D.visit.who) p.pause = false; for (const p of D.visit.who) if (!p.part) { p.out = false; p.mark = null; p.tool = null; } D.visit.phase = 'off'; D.visit.who = []; D.visit.next = D.t + T().visits.first; }
function wary(game, D, V, dt) {
  const X = T().hang;
  if (V.stopT > 0) { if ((V.stopT -= dt) <= 0) for (const p of V.who) p.pause = false; return; }
  for (const p of V.who) {
    if (!p.out || !game.cast.includes(p) || dazed(p)) continue;
    if (!V.froze && near(game, p) < X.near - 0.5) { V.froze = true; V.stopT = X.stop; for (const q of V.who) if (q.out) { q.pause = true; cue(q, 'freeze', X.stop); const b = who(game); q.heading = Math.atan2(b.x - q.x, b.z - q.z); } return; }
  }
  if ((V.lookT = (V.lookT || 0) - dt) <= 0) { V.lookT = X.look; const p = V.who[(V.lookN = (V.lookN || 0) + 1) % V.who.length]; if (p.out && (!p.cue || !p.cue.kind)) cue(p, 'shifty', 2.2); }
}
function mates(game, D, dt) {
  const V = D.visit, X = T().visits, c = game.far.car;
  V.t += dt;
  if (V.phase === 'off') {
    if (yardFree(game) || D.t < V.next || hourOf(game) < T().hours[0] || hourOf(game) >= X.till || D.scene) return;
    const n = V.n++, r = dateRand(game.date, 'dodgy:visit:' + n);
    V.wait = X.every[0] + (X.every[1] - X.every[0]) * r();
    V.car = n % 2 === 1 && callFarCar(game, -1, 'mate');
    V.who = n % 3 === 2 && !V.car ? D.mates.slice() : [D.mates[n % 2]];
    V.who.forEach((p, i) => {
      Object.assign(p, { look: WEAR[(n + (n >> 2) + i * 2) % WEAR.length], tool: null, x: PLACES.end[0] + 0.9 * i, z: PLACES.end[1] - 0.3 * i, goal: null, spot: null, mark: null, pop: false, heading: Math.PI / 2, muddy: false, noticed: null });
      if (!V.car) { p.out = true; p.fresh = 0; }
    });
    V.phase = 'come'; V.t = 0; V.told = false; V.froze = false; V.stopT = 0;
    return;
  }
  if (V.who.some(p => p.part)) { for (const p of V.who) p.pause = false; V.phase = 'off'; V.who = []; V.next = D.t + V.wait; return; }
  if (V.phase === 'come') {
    if (V.car) {
      if (!c.on) { away(D); return; }
      if (!carThere(c)) return;
      for (const p of V.who) if (!p.out) out(game, D, p, [-1, -53.35]);
      V.car = 'here';
      for (const p of V.who) put(p, DOOR);
      V.phase = 'walk'; return;
    }
    if (V.who.every(p => game.cast.includes(p))) { for (const p of V.who) put(p, DOOR); V.phase = 'walk'; } else if (V.t > X.give) away(D);
    return;
  }
  if (V.phase === 'walk' || V.phase === 'go') wary(game, D, V, dt);
  if (V.phase === 'walk') {
    for (const p of V.who) if (p.out && !V.told && near(game, p) < 4.5 && speakers(game, D, p, DODGY.mate, 5)) V.told = true;
    if (V.who.every(p => !p.out)) { V.phase = 'in'; V.t = 0; }
  } else if (V.phase === 'in') {
    if (V.t < X.inside) return;
    V.who.forEach((p, i) => {
      out(game, D, p); p.tool = 'envelope';
      put(p, V.car ? { x: -1, z: -53.35, in: true } : { x: PLACES.end[0] + 0.7 * i, z: PLACES.end[1] - 0.25 * i, face: [PLACES.end[0] - 4, PLACES.end[1]] });
    });
    V.phase = 'go'; V.t = 0;
  } else if (V.phase === 'go') {
    for (const p of V.who) if (p.out && !V.told && near(game, p) < 4.5 && speakers(game, D, p, DODGY.mate, 5)) V.told = true;
    if (V.car ? V.who.some(p => p.out) : !V.who.every(there) && V.t < 60) return;
    if (V.car && c.hold !== null) c.hold = null;
    for (const p of V.who) { p.out = false; if (!V.car) cue(p, 'checkPhone', 20); }
    V.phase = 'off'; V.who = []; V.next = D.t + V.wait;
  }
}


function felled(game, D) {
  for (const p of D.all) {
    const down = p.downT > 0;
    if (!down) { D.down.delete(p); continue; }
    if (D.down.has(p)) continue;
    D.down.add(p);
    if (p.part) worse(game, D);
    if (inYard(p) && inYard(game.dog)) crossed(game, D, 'knock');
  }
  const ev = game.asPeanut && game.asPeanut.ev;
  if (ev && D.scene && ev.includes('bigBark') && D.all.some(p => p.part && p.out && Math.hypot(p.x - game.dog.x, p.z - game.dog.z) < T().drama.hear)) worse(game, D);
}
function after(game, D) {
  const f = dodge(game), w = game.far && game.far.watch;
  if (!f.over || f.told || !w || near(game, w) > T().drama.after || game.far.quietT > 0) return;
  if (say(game, D, w, DODGY.after[D.kind], { from: T().drama.after })) f.told = true;
}


const BEST = { couple: 20.5, police: 16, car: 39, party: 21.5 };
export function dodgyHook(game, what) {
  const D = game.dodgy;
  if (!what || !D) return;
  const [kind, s, which] = what.split(':'), o = game.owner, d = game.dog, f = dodge(game);
  const at = (x, z, dx, dz, h = Math.PI) => { Object.assign(o, { x, z, vx: 0, vz: 0, heading: h, inBed: false }); Object.assign(d, { x: dx, z: dz, vx: 0, vz: 0, heading: h, path: null }); Object.assign(game.safe, { ox: x, oz: z, dx, dz }); };
  f.lane = { open: kind !== 'lane' || !s, thought: true, seen: false };
  if (BEST[kind]) {
    D.kind = kind; D.at = 0;
    at(...(kind === 'car' ? [0.7, -57, -0.2, -56.6, 0] : kind === 'police' ? [4.3, -54.3, 3.2, -54.7, -Math.PI / 2] : kind === 'party' ? [0.3, -57.9, -0.6, -57.8] : [-1, -57.7, -1.9, -57.6]));
    sceneAt(game, D, s === undefined ? BEST[kind] : Number(s));
    stepDrama(game, D, 0, true);
    for (const p of D.all) if (p.mark && p.part) { if (p.mark.in) { p.out = false; p.mark = null; } else Object.assign(p, { x: p.mark.x, z: p.mark.z, seated: false, still: false, pause: false, fresh: 0, first: true }); }
    if (game.asPeanut) { at(...(kind === 'police' ? [7, -50, 2.6, -55, -Math.PI / 2] : [3.4, -50, -0.15, -60.3, 0])); d.onLead = false; d.state = 'steer'; game.leadAt = 'hand'; game.asPeanut.brain.stunT = 60; }
    return;
  }
  f.over = true; f.told = true;
  if ((kind === 'box' || kind === 'home') && DEALS.includes(s)) D.deal = s;
  if (kind === 'bloke') { f.deal = 'yes'; at(3.9, -57.5, 3.1, -57.4); }
  else if (kind === 'handy') at(-3.2, -59.6, -4, -60.6);
  else if (kind === 'pair') at(-2.6, -60.2, -1.8, -60);
  else if (kind === 'mates') { at(3.4, -57.4, 4.2, -57.6); D.visit.n = 2; D.visit.next = 0; }
  else if (kind === 'box') { at(1.6, -57.4, 2.6, -57.3); Object.assign(D.bloke, { out: true, first: true, x: PLACES.sell.x, z: PLACES.sell.z, mark: PLACES.sell }); }
  else if (kind === 'home') { f.deal = 'yes'; D.home.on = true; D.home.t = 60; at(5.3, 8.6, 4.7, 7.3); }
  else if (kind === 'lane') { const [x, z] = { gate: [-4.6, -57.6], in: [-4.8, -67.9], half: [-4.8, -70.6], phone: [-4.8, -72.6], end: [-4.8, -73.9], room: [-4.8, -73.9] }[s] || [-4.6, -57.6]; at(x, z, x + 0.5, z + 1.2); if (which) D.room = which; if (s === 'room') { boss(game).done = 'won'; D.lane.door = true; D.lane.hush = 0; } }
  else if (kind.startsWith('warn') || kind === 'shoo') { at(3.2, -60.6, 2.3, -60.2); const up = kind === 'warn1' ? PLACES.up : PLACES.step; Object.assign(D.bloke, { out: true, first: true, x: up.x, z: up.z, mark: up }); D.yard.t = kind === 'shoo' ? T().yard.at[3] : T().yard.at[kind.slice(4) - 1] - 0.05; D.yard.n = kind === 'shoo' ? 3 : kind.slice(4) - 1; }
}
