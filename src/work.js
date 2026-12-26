import { clockHours, advanceClock, clockRunning, dropOwed } from './day.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { WORK } from './thingwords.js?v=0da81a3';
import { WORK as POOL, phoneSafe } from './workwords.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { sayText } from './texts.js?v=0da81a3';
import { PUSHED } from './ownerwords.js?v=0da81a3';

const DESKS = { victor: 'desk', emily: 'bed2_desk' };
const SESSIONS = ['meeting', 'call'];
const ICON = { desk: '💼', phone: '📱', clear: '☀️', meeting: '📹', call: '📞' };
const HEARD = new Set(['bolted', 'frenzy', 'whine', 'needs', 'sigh', 'grumpy', 'hi']);
const HEARD_FROM = ['jumped:', 'lunged:'];
const WHINE = new Set(['wait', 'hide', 'plant', 'growl']);
const EPS = 1e-6;
const SEED = 1;

const BY_WORLD = new WeakMap();
export function deskFor(world, who) {
  let m = BY_WORLD.get(world);
  if (!m) {
    m = {};
    for (const k in DESKS) m[k] = world.things.find(t => t.id === DESKS[k]) || null;
    BY_WORLD.set(world, m);
  }
  return m[Object.hasOwn(DESKS, who) ? who : 'victor'];
}

function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function draw(r, list, n) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
  return a.slice(0, n);
}
const whose = who => (Object.hasOwn(DESKS, who) ? who : 'victor');

export function createWork(game) {
  const Z = TUNE.cozy.work, day = game.day, hour = day ? clockHours(day) : TUNE.day.start;
  const past = h => hour > h + EPS;
  const r = random(game.rand === Math.random ? Math.floor(Math.random() * 4294967296) : SEED);
  const urgent = new Set(draw(r, Z.at.map((_, i) => i), Z.urgent));
  const w = {
    rand: r, who: whose(game.who), today: Z.at.map((at, i) => ({ at, m: null, urgent: urgent.has(i), landed: past(at) })),
    desk: [], phone: null, play: null, beats: [], beat: 0, brainT: 0,
    now: null, joined: false, over: { meeting: past(TUNE.work.meeting[0]), call: past(TUNE.work.call[0]) },
    reminded: { meeting: past(TUNE.work.meeting[0]), call: past(TUNE.work.call[0]) },
    moved: null, kept: hour > TUNE.work.push.from + EPS,
    her: game.dog ? game.dog.state : null, line: '', lineT: 0, nudged: false, heardT: 0, ringT: 0, ringAt: 0, needT: 0,
    told: [], shown: '', coffeeT: 0,
    yawned: hour > TUNE.work.yawnAt + EPS, want: { kind: 'work', t: 0, at: true, urgent: false, whined: true },
    stats: { meetingLate: 0, callLate: 0, callHeard: 0, meeting: false, call: false, punch: '' },
  };
  pick(w);
  game.work = w;
  if (day) day.stats.work = w.stats;
  if (game.owner) game.owner.want = null;
  return w;
}
function pick(w) {
  const left = w.today.filter(d => !d.landed), used = new Set(w.today.filter(d => d.landed && d.m).map(d => d.m));
  const urgent = left.filter(d => d.urgent), calm = left.filter(d => !d.urgent);
  const phone = draw(w.rand, POOL[w.who].filter(m => phoneSafe(m) && !used.has(m)), urgent.length);
  for (const m of phone) used.add(m);
  const rest = draw(w.rand, [...POOL[w.who], ...POOL.peanut].filter(m => !used.has(m)), calm.length);
  urgent.forEach((d, i) => { d.m = phone[i]; });
  calm.forEach((d, i) => { d.m = rest[i]; });
}

export const atDesk = game => !!(game.use && game.use.working);

const OUT = [];
export function stepWork(game, dt, from = 0) {
  const w = game.work, out = OUT;
  out.length = 0;
  if (!w || !game.day || game.day.ended) return out;
  const W = TUNE.work, Z = TUNE.cozy.work, o = game.owner, d = game.dog, ev = game.events, n0 = ev.length;
  const hour = clockHours(game.day), on = atDesk(game), push = e => { ev.push(e); out.push(e); };
  const whined = !!d && d.state !== w.her && WHINE.has(d.state);
  w.her = d ? d.state : null;
  if (w.who !== whose(game.who)) { w.who = whose(game.who); pick(w); }
  if (w.hush > 0) w.hush -= dt;
  const away = !!game.parkChaosOn && !game.asPeanut && !on && (game.room === 'farstreet' || w.hush > 0);
  if (away && w.phone) { w.desk.unshift(w.phone); w.phone = null; }
  for (const m of w.today) if (!m.landed && hour >= m.at - EPS && !(away && m.urgent)) land(game, w, m, on, push);
  moveMeeting(game, w, hour, W);
  for (let i = 0; i < SESSIONS.length; i++) session(game, w, SESSIONS[i], hour, on, push, W);
  if (w.ringT > 0) {
    if (on || !w.now) w.ringT = 0;
    else {
      w.ringT -= dt;
      if ((w.ringAt -= dt) <= 0) { w.ringAt += W.ringEvery; push('work:ring'); }
    }
  }
  const running = !!w.now && !on;
  if (running !== !!game.day.run.ring) clockRunning(game, 'ring', running);
  if (on && w.phone) { w.desk.unshift(w.phone); w.phone = null; }
  if (w.play && (w.play.t += dt) >= Z.actFor + Z.punchFor - EPS) w.play = null;
  const N = game.ownerDay && game.ownerDay.needs;
  if (on && w.now && !(w.now === 'call' && N && N.chewed)) {
    if (w.heardT > 0) w.heardT -= dt;
    else if (d && (whined || barked(ev, from, n0)) && near(game, d, W.earshot)) {
      w.heardT = W.heardCool;
      if (w.now === 'call') w.stats.callHeard++;
      cue(o, 'wince');
      say(w, 'heard');
      push('work:heard');
    }
  } else if (w.heardT > 0) w.heardT -= dt;
  if (game.asPeanut && on) brain(game, w, dt, push, W);
  const nudge = on && !!d && !!d.want && !!d.want.at && Math.hypot(d.x - o.x, d.z - o.z) <= W.nudge;
  if (nudge && !w.nudged) push('work:nudge');
  w.nudged = nudge;
  if (w.lineT > 0 && (w.lineT -= dt) <= 0) { w.lineT = 0; w.line = ''; }
  if (w.told.length) told(game, w, dt);
  const late = !on && !o.inBed && !!w.now;
  w.needT = late ? w.needT + dt : 0;
  w.want.t = w.needT;
  w.want.urgent = late && w.needT >= W.needAfter - EPS;
  o.want = w.want.urgent && !game.asPeanut ? w.want : null;
  if (!w.yawned && hour >= W.yawnAt - EPS) {
    w.yawned = true;
    if (!o.inBed) { cue(o, 'yawn'); push('work:yawn'); }
  }
  if (w.coffeeT > 0 && (w.coffeeT -= dt) <= 0) {
    w.coffeeT = 0;
    if (game.indoors && !o.inBed && o.couch !== 'lie') coffee(game, o, push);
  }
  return out;
}
function coffee(game, o, push) {
  cue(o, 'sip');
  tell(game, WORK.coffee);
  push('work:coffee');
}

function land(game, w, m, on, push) {
  m.landed = true;
  const o = game.owner;
  if (m.urgent && !on && !game.asPeanut && !o.inBed && !w.phone) {
    dropOwed(game);
    w.phone = m.m;
    cue(o, 'phone', TUNE.work.ringFor);
    push('work:urgent');
    return;
  }
  w.desk.push(m.m);
  push('work:moment');
}

export const startOf = (game, s) => (s === 'meeting' && game.work && game.work.moved) || TUNE.work[s][0];
function moveMeeting(game, w, hour, W) {
  const P = W.push, out = !!game.day.out;
  if (w.kept || !game.parkChaosOn || game.asPeanut || w.now || w.over.meeting || hour < (w.moved ? w.moved - W.remind / 60 : P.from) - EPS) return;
  if (!(out || (!w.moved && !(game.day.walks > 0)))) return;
  if (!w.moved) { w.moved = P.to; if (hour < P.to - P.home) { sayText(game, '💼 ' + PUSHED); return; } }
  w.moved = Math.max(w.moved, hour + P.home);
  if (w.moved >= P.till) { w.over.meeting = true; w.reminded.meeting = true; }
}

function session(game, w, s, hour, on, push, W) {
  const start = startOf(game, s), end = start + W[s][1];
  if (w.now === s) {
    if (on && !w.joined) join(game, w, s, hour, push);
    if (!w.joined) w.stats[s + 'Late'] = Math.floor((Math.min(hour, end) - start) * 60 + EPS);
    if (hour >= end - EPS) over(game, w, s, push, W);
    return;
  }
  if (w.over[s] || w.now) return;
  if (!w.reminded[s] && hour >= start - W.remind / 60 - EPS) { w.reminded[s] = true; push('work:buzz'); }
  if (hour < start - EPS) return;
  const B = TUNE.cozy.work.beats;
  w.now = s; w.joined = false; w.stats[s] = true;
  dropOwed(game);
  w.beats = draw(w.rand, POOL[s][w.who], B[0] + Math.floor(w.rand() * (B[1] - B[0] + 1))); w.beat = 0;
  push('work:' + s);
  if (on) { join(game, w, s, hour, push); return; }
  if (hour >= end - EPS) { over(game, w, s, push, W); return; }
  w.ringT = W.ringFor; w.ringAt = W.ringEvery;
  push('work:ring');
  if (!game.owner.inBed) cue(game.owner, 'phone', W.ringFor);
  tell(game, WORK[s + 'On'], s);
}
export function skipWork(game, from, to) {
  const w = game.work, W = TUNE.work;
  if (!w) return;
  for (const s of SESSIONS) {
    if (s === 'meeting' && !w.moved && Math.abs(W[s][0] - to) < EPS) w.kept = true;
    if (w.over[s] || startOf(game, s) >= to - EPS) continue;
    w.over[s] = true; w.reminded[s] = true;
    if (w.now === s) { w.now = null; w.joined = false; w.ringT = 0; w.stats[s + 'Late'] = 0; }
  }
  for (const m of w.today) if (!m.landed && m.at < to - EPS) m.landed = true;
  if (game.day && game.day.run.ring && !w.now) clockRunning(game, 'ring', false);
}
function join(game, w, s, hour, push) {
  const o = game.owner, late = Math.max(0, Math.floor((hour - startOf(game, s)) * 60 + EPS));
  w.joined = true; w.ringT = 0;
  if (o.cue && o.cue.kind === 'phone') o.cue.kind = '';
  w.stats[s + 'Late'] = Math.min(late, Math.round(TUNE.work[s][1] * 60) - 1);
  if (late >= 1) { tell(game, WORK.late); push('work:late'); }
}
function over(game, w, s, push, W) {
  w.now = null; w.over[s] = true; w.ringT = 0;
  if (!w.joined) { w.stats[s + 'Late'] = Math.round(W[s][1] * 60); tell(game, WORK[s + 'Missed']); push('work:late'); }
  else if (s === 'meeting') w.coffeeT = W.coffeeAfter;
}

function barked(ev, from, to) {
  for (let i = from; i < to; i++) {
    const e = ev[i];
    if (HEARD.has(e)) return true;
    for (let k = 0; k < HEARD_FROM.length; k++) if (e.startsWith(HEARD_FROM[k])) return true;
  }
  return false;
}
function near(game, d, m) {
  const desk = deskFor(game.world, game.who);
  return !!desk && Math.hypot(d.x - desk.x, d.z - desk.z) <= m;
}

const CUR = { m: null, src: '' };
function current(w, on) {
  CUR.m = null; CUR.src = '';
  if (on && w.now) { if (w.joined && w.beat < w.beats.length) { CUR.m = w.beats[w.beat]; CUR.src = w.now; } }
  else if (w.phone) { CUR.m = w.phone; CUR.src = 'phone'; }
  else if (on && w.desk.length) { CUR.m = w.desk[0]; CUR.src = 'desk'; }
  return CUR.m ? CUR : null;
}
function play(game, w, c, i, push) {
  const Z = TUNE.cozy.work, a = c.m.answers[i];
  const mins = c.src === 'desk' || c.src === 'phone' ? Z.minutes : share(game, w);
  if (c.src === 'desk') w.desk.shift();
  else if (c.src === 'phone') w.phone = null;
  else w.beat++;
  w.play = { m: c.m, a, t: 0, src: c.src };
  w.stats.punch = a.punch;
  cue(game.owner, a.act, Z.actFor);
  push('work:act:' + a.act);
  advanceClock(game, mins, Z.actFor + Z.punchFor);
}
function share(game, w) {
  const S = TUNE.work[w.now], day = game.day, left = (startOf(game, w.now) + S[1] - clockHours(day)) * 60 - day.owed;
  return Math.max(0, left) / Math.max(1, w.beats.length - w.beat);
}

export function workTap(game, choice) {
  const w = game.work, ev = game.events;
  if (!w || game.asPeanut) return false;
  const on = atDesk(game);
  if (choice === 'leave') {
    if (on) { game.use = null; ev.push('work:leave'); return true; }
    if (!w.phone) return false;
    w.desk.unshift(w.phone); w.phone = null;
    if (game.owner.cue && game.owner.cue.kind === 'phone') game.owner.cue.kind = '';
    ev.push('work:leave');
    return true;
  }
  const i = Number(choice), c = current(w, on);
  if (!Number.isInteger(i) || i < 0 || w.play || !c || i >= c.m.answers.length) return false;
  play(game, w, c, i, e => ev.push(e));
  return true;
}

const V = { on: false, mode: '', icon: '', title: '', say: '', choices: [], punch: '', line: '', leave: '' };
export function workView(game) {
  const w = game.work, on = atDesk(game);
  V.choices.length = 0;
  V.on = !!w && !game.asPeanut && !(game.day && game.day.ended) &&
    (on || !!w.phone || (!!w.play && w.play.src === 'phone'));
  if (!V.on) { V.mode = ''; V.icon = ''; V.title = ''; V.say = ''; V.punch = ''; V.line = ''; V.leave = ''; return V; }
  const p = w.play, c = p ? null : current(w, on);
  V.mode = p ? p.src : c ? c.src : on && w.now ? w.now : 'clear';
  V.icon = ICON[V.mode];
  V.title = WORK[V.mode === 'clear' ? 'desk' : V.mode];
  if (c && (c.src === 'desk' || c.src === 'phone') && game.parkChaosOn && game.pace === 'cozy') V.title += ' · ' + WORK.takes.replace('{n}', TUNE.cozy.work.minutes);
  V.punch = '';
  if (p) { V.say = p.m.say; if (p.t >= TUNE.cozy.work.actFor - EPS) V.punch = p.a.punch; }
  else if (c) { V.say = c.m.say; for (const a of c.m.answers) V.choices.push(a.pick); }
  else V.say = w.now ? WORK.listening : WORK.clear;
  V.line = w.nudged ? WORK.nudge : w.lineT > 0 ? WORK[w.line] : '';
  V.leave = on ? WORK.leave : w.phone ? WORK.later : '';
  return V;
}

function brain(game, w, dt, push, W) {
  const c = w.play ? null : current(w, true);
  if (!c) { w.brainT = 0; return; }
  if ((w.brainT += dt) < W.brainAnswer - EPS) return;
  w.brainT = 0;
  play(game, w, c, Math.floor(w.rand() * c.m.answers.length), push);
}

function say(w, key, secs = TUNE.work.lineFor) { w.line = key; w.lineT = secs; }
function tell(game, text, s = null) {
  if (game.asPeanut) return;
  const w = game.work;
  if (game.msg.left > 0 && game.msg.text !== w.shown) { w.told.push({ text, s, t: 0 }); return; }
  show(game, w, text);
}
function show(game, w, text) { game.msg.text = text; game.msg.left = TUNE.game.msgSeconds; w.shown = text; }
function told(game, w, dt) {
  const q = w.told;
  for (let i = q.length - 1; i >= 0; i--) {
    const m = q[i];
    if ((m.t += dt) > TUNE.work.tellWait + EPS || (m.s && (w.now !== m.s || w.joined))) q.splice(i, 1);
  }
  if (q.length && (game.msg.left <= 0 || game.msg.text === w.shown)) show(game, w, q.shift().text);
}
