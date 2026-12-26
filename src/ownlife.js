import { TUNE } from './tune.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { clockHours, setClock } from './day.js?v=0da81a3';
import { atHome } from './peanut/player.js?v=0da81a3';
import { indoorsAt } from './peanut/needs.js?v=0da81a3';
import { said } from './quiet.js?v=0da81a3';
import { openCell } from './route.js?v=0da81a3';
import { PAIRS } from './ownlifewords.js?v=0da81a3';
import { sayable, fresh, once } from './withher.js?v=0da81a3';

const EPS = 1e-9;
const T = () => TUNE.ownLife;
const durOf = kind => T().cues[kind] || TUNE.react.cues[kind] || 1.5;
const running = b => !!b && !!b.cue && !!b.cue.kind && b.cue.t < b.cue.dur - EPS;
const sight = game => game.sightRects || game.world.walls;
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const ACTS = { couch: ['read'], couchMid: ['read'], office: ['call', 'armsUp', 'checkPhone'], kitchen: ['porch', 'fidget', 'checkPhone'],
  island: ['checkPhone', 'fidget'], garden: ['armsUp', 'fidget'], deck: ['sip', 'fidget', 'checkPhone'] };
const HIS = ['checkPhone', 'armsUp', 'fidget'];
const LIFE = new Set(['read', 'phone', 'armsUp', 'checkPhone', 'fidget', 'sip', 'chat']);
export const FEELS = { groan: ['facepalm', 'sighDrop', 'hips'], laugh: ['crackup'], tut: ['tut'], hands: ['clutch', 'headShake'], greet: ['greet'],
  rain: ['palmUp'], yes: ['yes'], cheer: ['cheer'], aww: ['aww'] };
export const FOLLOW = { take: ['tut'], hands: ['headShake'], groan: ['sighDrop', 'hips'] };
const MESS = new Set(['bins:tipped', 'pot:dig', 'fridge:sausages', 'grubby:couch', 'burst', 'wrecked']);
const CHAIN = new Set(['chain:leaves', 'chain:socks', 'chain:papers', 'chain:biscuit', 'chain:plop']);
const FIND = new Set(['discover:spot', 'discover:sniff', 'discover:dig', 'discover:carry', 'secret:found']);
export function MOMENTS(e) {
  if (CHAIN.has(e)) return 'chain';
  if (e === 'escaped') return 'escape';
  if (FIND.has(e)) return 'find';
  if (e === 'rain:start') return 'rain';
  if (MESS.has(e) || (e.startsWith('wreck:') && e !== 'wreck:parkbin')) return 'mess';
  return null;
}
const THEIRS = { chain: ['laugh', 'groan'], escape: ['hands'], find: ['aww', 'laugh'], mess: ['groan', 'tut'] };

export function createOwnLife(game) {
  if (!game.parkChaosOn || !game.daily) return null;
  return { them: { t: 0, act: null, n: {}, porch: false, patT: 0, greetT: 0, farT: 0 }, him: { t: 0, n: 0, patT: 0, greetT: 0, farT: 0 },
    crossT: 0, last: new Map(), pend: null, pair: null, coolT: 0, pairN: {}, feltN: 0 };
}


export function feel(game, b, kind) {
  const list = FEELS[kind] || [kind];
  b.feelQ = list.slice(1);
  cue(b, list[0], durOf(list[0]));
  b.feelOn = list[0];
}
export function reactBody(game, o, k) {
  if (!game.ownLife || !FOLLOW[k] || !o.cue) return;
  o.feelQ = FOLLOW[k].slice(); o.feelOn = o.cue.kind;
}
function beats(b) {
  if (!b || !b.feelQ || !b.feelQ.length) return;
  const c = b.cue;
  if (c && c.kind && c.kind !== b.feelOn) { b.feelQ.length = 0; return; }
  if (running(b)) return;
  const k = b.feelQ.shift();
  cue(b, k, durOf(k)); b.feelOn = k;
}


const helperOf = game => (game.helper && game.helper.phase === 'up' ? game.helper : null);
function about(game, h) {
  const p = h.p;
  return !h.trip && !h.swim && !p.swimming && !(p.downT > 0) && !(game.chat && game.chat.phase) && !p.inBed;
}
function free(game, h) {
  const p = h.p;
  return !!h.at && !h.trip && !h.swim && !p.swimming && !(p.downT > 0) && !(game.chat && game.chat.phase) && !p.inBed;
}
function spotKey(h) {
  for (const k of Object.keys(ACTS)) if (h.w[k] && h.w[k] === h.at) return k;
  return null;
}

function stepThem(game, L, dt) {
  const h = helperOf(game), M = L.them, X = T();
  if (!h) { endAct(game, M); return; }
  const p = h.p;
  if (M.act && !holds(game, h, M.act)) endAct(game, M);
  if (M.act) { runAct(game, h, M, M.act, dt); return; }
  const key = free(game, h) ? spotKey(h) : null, settled = key && (h.seat !== h.at || apart(p, h.at) < 0.05);
  if (!key || !settled || running(p) || p.goal || Math.hypot(p.vx || 0, p.vz || 0) > 0.05) { if (!key) M.t = 0; return; }
  if ((M.t += dt) < X.idle - EPS) return;
  const list = ACTS[key], n = M.n[key] || 0, at = Math.floor(dateRand(game.date, 'ownlife:' + key)() * list.length);
  let kind = list[(at + n) % list.length];
  M.n[key] = n + 1;
  if (list.includes('porch') && porchDue(game, M)) kind = 'porch';
  else if (kind === 'porch') kind = list[(at + n + 1) % list.length];
  startAct(game, h, M, kind, key);
}
const porchAt = game => { const P = T().porch; return P.from + (P.to - P.from) * 0.5 * dateRand(game.date, 'ownlife:porch')(); };
function porchDue(game, M) {
  const hr = game.day ? clockHours(game.day) : 0;
  return !M.porch && hr >= porchAt(game) - EPS && hr < T().porch.to && !!game.helper.w.deck;
}

function startAct(game, h, M, kind, key) {
  const p = h.p, X = T();
  M.t = X.idle - X.every;
  const act = { kind, key, at: h.at, t: 0, goal: null, leg: 0 };
  if (kind === 'read') cue(p, 'read', X.read);
  else if (kind === 'call') {
    cue(p, 'phone', X.call);
    act.side = paceTo(game, h);
  } else if (kind === 'porch') {
    M.porch = true;
    const w = h.w.deck;
    act.goal = { x: w.x, z: w.z, speed: TUNE.people.walk, stop: 0, face: w.face, own: true };
    p.goal = act.goal;
    act.phase = 'out';
  } else cue(p, kind, durOf(kind));
  M.act = act;
  game.events.push('own:' + kind);
}
function paceTo(game, h) {
  const s = h.at, f = s.face, X = T();
  if (!f) return null;
  const a = Math.atan2(f[0] - s.x, f[1] - s.z), g = game.personGrid || game.grid;
  for (const sgn of [1, -1]) {
    const x = s.x + Math.cos(a) * X.pace * sgn, z = s.z - Math.sin(a) * X.pace * sgn;
    if (!g || openCell(g, x, z)) return [x, z];
  }
  return null;
}
function holds(game, h, act) {
  const p = h.p;
  if (h.at !== act.at || !free(game, h)) return false;
  if (act.goal && p.goal !== act.goal) return false;
  if (act.kind === 'porch') return !(p.cue && p.cue.kind && p.cue.kind !== 'sip');
  if (act.kind === 'call') return !!p.cue && p.cue.kind === 'phone';
  return !!p.cue && p.cue.kind === act.kind;
}
function runAct(game, h, M, act, dt) {
  const p = h.p, X = T();
  act.t += dt;
  if (act.kind === 'call') {
    if (!act.side) return;
    const to = act.leg % 2 ? [act.at.x, act.at.z] : act.side;
    if (!act.goal) { act.goal = { x: to[0], z: to[1], speed: TUNE.people.walk * X.paceK, stop: 0, face: null, own: true }; p.goal = act.goal; }
    if (Math.hypot(p.x - act.goal.x, p.z - act.goal.z) < 0.15) { act.leg++; const n = act.leg % 2 ? [act.at.x, act.at.z] : act.side; act.goal.x = n[0]; act.goal.z = n[1]; }
    if (p.cue.t >= p.cue.dur - 0.5) { act.goal = null; p.goal = null; }
    return;
  }
  if (act.kind === 'porch') {
    p.mug = true;
    const P = X.porch, there = Math.hypot(p.x - act.goal.x, p.z - act.goal.z) < P.there;
    if (act.phase === 'out' && there) { act.phase = 'on'; act.t = 0; }
    if (act.phase === 'on') {
      if (!running(p) && act.t % P.sipEvery < dt + EPS) cue(p, 'sip', durOf('sip'));
      if (act.t >= P.stay - EPS) { act.phase = 'back'; act.goal.x = act.at.x; act.goal.z = act.at.z; act.goal.face = act.at.face; }
    }
    if (act.phase === 'back' && there) endAct(game, M);
    return;
  }
  if (!running(p)) endAct(game, M);
}
function endAct(game, M) {
  const act = M.act, h = game.helper;
  M.act = null;
  if (!act || !h) return;
  const p = h.p;
  if (act.goal && p.goal === act.goal) p.goal = null;
  if (p.cue && p.cue.kind === (act.kind === 'call' ? 'phone' : act.kind)) p.cue.kind = '';
}


function speed(L, b, dt) {
  const was = L.last.get(b);
  let v = 0;
  if (was) v = Math.hypot(b.x - was[0], b.z - was[1]) / Math.max(dt, EPS);
  if (was) { was[0] = b.x; was[1] = b.z; } else L.last.set(b, [b.x, b.z]);
  return v;
}
function passing(game, L, b, M, dt, standing) {
  const d = game.dog, X = T(), gap = apart(b, d), v = speed(L, b, dt);
  M.patT = Math.max(0, M.patT - dt); M.greetT = Math.max(0, M.greetT - dt);
  const awake = d.state !== 'sleep' && !d.frenzy && !d.carried;
  const near = awake && gap <= X.pat.near && los(b.x, b.z, d.x, d.z, sight(game));
  M.ready = Math.max(0, (M.ready || 0) - dt);
  if (gap > X.greet.far) { M.farT += dt; M.ready = 0; }
  else if (gap <= X.greet.near) { if (M.farT >= X.greet.away - EPS) M.ready = X.greet.window; M.farT = 0; }
  const life = running(b) && LIFE.has(b.cue.kind) && !b.feelQ?.length;
  if ((running(b) && !life) || !awake) return;
  if (near && v > X.pat.speed && M.patT <= EPS && !life) { cue(b, 'pet', durOf('pet')); M.patT = X.pat.rest; game.events.push('own:pat'); return; }
  if (standing && M.ready > EPS && gap <= X.greet.near && M.greetT <= EPS && v < 0.05 && los(b.x, b.z, d.x, d.z, sight(game))) {
    M.ready = 0;
    if (M.act) endAct(game, M);
    feel(game, b, 'greet'); M.greetT = X.greet.rest; game.events.push('own:greet');
  }
}


const guestOn = game => { const v = game.visit; return !!v && v.kind === 'guest' && v.phase === 'sit' && game.owner.couch === 'sit'; };
const GUEST = ['chat', 'laugh', 'chat', 'fidget'];
function hisStay(game) {
  const P = game.asPeanut, b = P && P.brain, t = b && b.task, s = t && t.steps[t.i];
  if (b && b.phase === 'home' && game.parkChaosOn && guestOn(game)) return 'guest';
  if (!b || b.phase !== 'home' || !s) return null;
  if (s.kind === 'till' && game.owner.couch === 'sit') return 'couch';
  if (s.kind === 'stay' && t.id === 'washer' && !game.owner.couch) return 'stand';
  return null;
}
function stepHim(game, L, dt) {
  const o = game.owner, M = L.him, X = T().him, where = hisStay(game);
  if (!where || running(o) || Math.hypot(o.vx || 0, o.vz || 0) > 0.05) { if (!where) M.t = 0; return; }
  if ((M.t += dt) < X.idle - EPS) return;
  M.t = X.idle - X.every;
  const kind = where === 'guest' ? GUEST[M.n % GUEST.length] : where === 'couch' ? (M.n % 2 ? 'checkPhone' : 'read') : HIS[(Math.floor(dateRand(game.date, 'ownlife:him')() * HIS.length) + M.n) % HIS.length];
  M.n++;
  cue(o, kind, kind === 'read' ? T().read : durOf(kind));
}
function cross(game, L, dt) {
  const h = helperOf(game), o = game.owner, X = T().cross;
  L.crossT = Math.max(0, L.crossT - dt);
  if (!h || L.crossT > EPS || L.them.act || !free(game, h) || o.couch || o.inBed) return;
  const p = h.p, b = game.asPeanut.brain;
  if (running(p) || running(o) || p.pause || p.goal || (b && (b.caught || b.getaway || b.wriggle || b.job)) || game.dog.frenzy) return;
  if (apart(p, o) > X.near || !los(p.x, p.z, o.x, o.z, sight(game))) return;
  L.crossT = X.rest;
  cue(p, 'chat', durOf('chat')); cue(o, 'chat', durOf('chat'));
  const g = { x: p.x, z: p.z, speed: 0, stop: 0, face: [o.x, o.z], own: true };
  p.goal = g;
  L.them.act = { kind: 'chat', key: null, at: h.at, t: 0, goal: g, leg: 0 };
  game.events.push('own:chat');
}

function welcome(game, L, h) {
  const v = game.visit, p = h.p;
  if (!v || v.kind !== 'guest' || L.waved === v || (v.phase !== 'in' && v.phase !== 'sit') || !about(game, h) || running(p)) return;
  if (apart(p, v.p) > T().see || !los(p.x, p.z, v.p.x, v.p.z, sight(game))) return;
  L.waved = v;
  cue(p, 'wave', TUNE.asPeanut.guest.waveFor);
}


function sees(game, b, x, z) { return apart(b, { x, z }) <= T().see && los(b.x, b.z, x, z, sight(game)); }
function hooks(game, L) {
  const ev = game.events, h = helperOf(game), p = h && h.p, o = game.owner, d = game.dog;
  const theyFree = !!h && free(game, h) && !L.them.act && !running(p);
  let moment = null;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i], k = MOMENTS(e);
    if (k && !moment) moment = k;
    if (e === 'nailed' && !game.asPeanut) {
      if (!running(o)) feel(game, o, 'yes');
      if (theyFree && sees(game, p, o.x, o.z)) feel(game, p, 'cheer');
    }
    if (!k) continue;
    if (k === 'rain') {
      if (!running(o) && !indoorsAt(game, o.x, o.z)) feel(game, o, 'rain');
      if (theyFree && !indoorsAt(game, p.x, p.z)) feel(game, p, 'rain');
      continue;
    }
    if (k === 'mess' && !game.asPeanut && o.cue && o.cue.kind === 'facepalm' && o.cue.t < 0.05) { o.feelQ = ['sighDrop', 'hips']; o.feelOn = 'facepalm'; }
    if (k === 'escape' && !game.asPeanut && !running(o)) feel(game, o, 'hands');
    const at = k === 'chain' && game.touch ? { x: game.touch.at[0], z: game.touch.at[1] } : d;
    if (theyFree && THEIRS[k] && (sees(game, p, at.x, at.z) || sees(game, p, d.x, d.z)) && !(game.ownerDay && game.ownerDay.partner && k === 'mess')) {
      const list = THEIRS[k], kind = list[Math.floor(dateRand(game.date, 'ownlife:feel:' + L.feltN++)() * list.length) % list.length];
      feel(game, p, kind);
      if (kind === 'laugh') game.events.push('own:laugh');
    }
  }
  return moment;
}


const home = game => { const h = helperOf(game), o = game.owner; return !!h && !h.p.swimming && !o.inBed && atHome(game, o.x, o.z) && atHome(game, h.p.x, h.p.z); };
const clear = game => !said(game) && !game.asking && !game.fading;
function pairStep(game, L, moment, dt) {
  const X = T().pair;
  L.coolT = Math.max(0, L.coolT - dt);
  if (moment && !L.pair && !L.pend && L.coolT <= EPS && game.chatter && home(game)) L.pend = { kind: moment, t: 0 };
  if (L.pend && (L.pend.t += dt) > X.wait + EPS) L.pend = null;
  if (L.pend && clear(game) && home(game)) {
    const kind = L.pend.kind, list = PAIRS[kind], n = L.pairN[kind] || 0;
    let i = Math.floor(dateRand(game.date, 'pair:' + kind + ':' + n)() * list.length) % list.length;
    for (let j = 0; j < list.length && !fresh(game, list[i][0]); j++) i = (i + 1) % list.length;
    const d = game.dog, o = game.owner, q = game.helper.p, first = apart(o, d) <= apart(q, d) ? o : q;
    L.pend = null;
    if (!sayable(game, list[i][0], first) || !once(game, list[i][0])) return;
    L.pairN[kind] = n + 1;
    L.pair = { kind, i, a: first, b: first === o ? q : o, phase: 'a', t: 0, line: null };
    L.pair.line = say(game, L.pair.a, list[i][0]);
    L.coolT = X.cool;
    return;
  }
  const P = L.pair;
  if (!P) return;
  P.t += dt;
  if (P.phase === 'a' && game.talk !== P.line) { P.phase = 'gap'; P.t = 0; }
  else if (P.phase === 'gap') {
    if (P.t > X.replyWait + EPS || !game.helper) { L.pair = null; return; }
    if (P.t >= X.gap - EPS && clear(game)) { P.line = say(game, P.b, PAIRS[P.kind][P.i][1]); P.phase = 'b'; }
  } else if (P.phase === 'b' && game.talk !== P.line) L.pair = null;
}
function say(game, p, text) {
  game.talk = { who: p.id || 'owner', role: 'pair', text, t: TUNE.talk.for, p };
  game.events.push('talk:pair');
  return game.talk;
}


export function stepOwnLife(game, dt) {
  const L = game.ownLife;
  if (!L || !game.day || game.day.ended || !(dt > 0) || (game.asPeanut && game.asPeanut.ended)) return;
  const moment = hooks(game, L);
  stepThem(game, L, dt);
  const h = helperOf(game);
  if (h && about(game, h) && !(L.them.act && L.them.act.kind === 'porch')) passing(game, L, h.p, L.them, dt, h.p.pose === 'stand' && !h.p.pause);
  if (h) welcome(game, L, h);
  if (game.asPeanut) {
    stepHim(game, L, dt);
    if (!game.owner.couch && !game.owner.inBed && !game.dog.onLead) passing(game, L, game.owner, L.him, dt, false);
    cross(game, L, dt);
  }
  beats(game.owner);
  if (h) beats(h.p);
  pairStep(game, L, moment, dt);
}


export function ownLifeHook(game, what) {
  const L = game.ownLife, h = game.helper;
  if (!L || !h || !game.day) return;
  const p = h.p, X = T();
  const at = key => {
    const s = h.w[key];
    h.phase = 'up'; h.trip = null; h.swim = null; h.key = key; h.at = s; h.seat = s.stand ? s : null;
    Object.assign(p, { x: s.x, z: s.z, vx: 0, vz: 0, pose: s.pose || 'stand', goal: null, path: null, spot: s, inBed: false, pause: !!s.stand, still: s.pose === 'sit', onFloor: false });
    if (s.face) p.heading = Math.atan2(s.face[0] - s.x, s.face[1] - s.z);
  };
  const watch = (s, turn = 0) => {
    const b = game.asPeanut ? game.dog : game.owner, f = s.face || [s.x, s.z + 1], a = Math.atan2(s.x - f[0], s.z - f[1]) + turn;
    Object.assign(b, { x: s.x + 1.6 * Math.sin(a), z: s.z + 1.6 * Math.cos(a), vx: 0, vz: 0, path: null, target: null, inBed: false, couch: false });
    b.heading = a + Math.PI;
  };
  if (what === 'read') { setClock(game, 13.3); at('couch'); watch(h.w.couch, Math.PI); startAct(game, h, L.them, 'read', 'couch'); }
  else if (what === 'call') { setClock(game, 14.2); at('office'); watch(h.w.office); startAct(game, h, L.them, 'call', 'office'); }
  else if (what === 'porch') {
    setClock(game, X.porch.from + 0.3); at('kitchen'); L.them.porch = false;
    startAct(game, h, L.them, 'porch', 'kitchen');
    const w = h.w.deck;
    Object.assign(p, { x: w.x, z: w.z, heading: w.face ? Math.atan2(w.face[0] - w.x, w.face[1] - w.z) : 0 });
    L.them.act.phase = 'on'; p.mug = true; cue(p, 'sip', 4);
    watch(w);
  } else if (what === 'react') {
    setClock(game, 16.9); at('kitchen'); watch(h.w.kitchen);
    feel(game, p, 'groan');
    p.cue.kind = 'hips'; p.cue.t = 0; p.cue.dur = 6; p.feelOn = 'hips'; p.feelQ = [];
  } else if (what === 'pair' || what === 'reply') {
    setClock(game, 16.9); at('kitchen'); watch(h.w.kitchen);
    if (!game.asPeanut) { const o = game.owner; o.x += 0.5; }
  }
  if (what === 'pair') {
    L.pair = { kind: 'chain', i: 0, a: p, b: game.owner, phase: 'a', t: 0, line: null };
    L.pair.line = say(game, p, PAIRS.chain[0][0]);
  } else if (what === 'reply') {
    L.pair = { kind: 'chain', i: 0, a: p, b: game.owner, phase: 'b', t: 0, line: null };
    L.pair.line = say(game, game.owner, PAIRS.chain[0][1]);
  }
}
