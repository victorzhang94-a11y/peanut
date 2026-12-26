import { TUNE } from './tune.js?v=f075809';
import { roomAt } from './game.js?v=f075809';
import { bagsHeld } from './poo.js?v=f075809';
import { createSpeech, hearer, speak, nag, stepSpeech, frenzied } from './speech.js?v=f075809';
import { ROASTS, THEIRS } from './ownerwords.js?v=f075809';

export const ROAST_KINDS = ['swim', 'drip', 'coffee', 'stove', 'tap'];
export const ROAST_ICONS = { stove: '🔥', tap: '🚰' };
export const LINES_ON = { frenzy: 'frenzy', drag: 'drag', bolt: 'bolted', late: 'work:late', lunch: 'cook:stole', shoe: 'stash:get',
  bins: 'bins:tipped', pot: 'pot:dug', sausages: 'fridge:sausages', knock: 'bowled' };
const LINE_OF = Object.fromEntries(Object.entries(LINES_ON).map(([k, e]) => [e, k]));
const EPS = 1e-6, NONE = [];
const secsFor = th => (th ? Math.max(TUNE.speech.for, th.t || 0) : 0);

const muddy = game => !!game.jobs && !!game.jobs.muddy;
const tookLunch = game => !!game.ownerDay && !!game.ownerDay.cook && !!game.ownerDay.cook.taken;
const herReach = game => { const o = game.owner, d = game.dog; return Math.hypot(o.x - d.x, o.z - d.z) <= (o.r || TUNE.body.r) + (d.r || TUNE.body.r) + TUNE.ladder.bowl + EPS; };
const missed = game => { const w = game.work; return !!w && !w.moved && !!w.over && !!w.over.meeting && w.stats.meetingLate >= Math.round(TUNE.work.meeting[1] * 60); };

export function createRoasts(game, S = createSpeech()) {
  if (game.asPeanut || !game.helper || !game.ownerDayOn) return null;
  const P = [];
  for (let i = 0; i < TUNE.roasts.prints; i++) P.push({ on: false, x: 0, z: 0, a: 0, side: 1, t: 0 });
  return { S, wait: new Map(), wet: 0, stoveT: 0, stove: false, meet: missed(game), out: !!(game.day && game.day.out), back: 0, muddy: muddy(game), taken: tookLunch(game),
    was: game.thought, hush: null, hushKey: '', point: null, pt: { key: '', icon: '', at: [0, 0] }, said: { key: '', text: '' },
    drip: { wet: 0, prints: P, next: 0, gone: 0, side: 1, lx: NaN, lz: NaN } };
}

const roast = (R, game, k, past) => nag(R.S, game, 'roast:' + k, ROASTS[k], { past, for: secsFor(past) });
function line(R, game, k, past) {
  const p = hearer(game, game.owner);
  return !!p && speak(R.S, game, 'line:' + k, THEIRS[k], p, { past, frenzy: k === 'frenzy', for: secsFor(past) });
}

export function stepRoasts(R, game, dt) {
  if (!R) return null;
  stepSpeech(R.S, game, dt);
  const o = game.owner, T = TUNE.roasts;
  if (!game.day || game.day.ended || game.asPeanut) { R.point = null; R.hush = null; R.was = game.thought; return null; }
  const ev = dt > 0 ? game.events : NONE, fresh = game.thought && game.thought !== R.was ? game.thought : null;
  const room = roomAt(game, o.x, o.z), inside = !!room && game.inside.has(room);
  if (game.parkChaosOn && game.helper && game.helper.p && game.helper.p.swimming) R.theySwam = true;
  if (o.swimming) R.wet = 0;
  else if (ev.includes('swim:out')) R.wet = T.dripFor;
  else R.wet = Math.max(0, R.wet - Math.max(0, dt));
  drip(R, game, inside, dt);
  const st = game.stove, F = game.flood;
  R.stoveT = st && st.on && room !== 'kitchen' ? R.stoveT + Math.max(0, dt) : 0;
  const meet = missed(game), late = meet && !R.meet;
  R.meet = meet;
  const out = !!game.day.out;
  if (R.out && !out && game.day.walks > 0) R.back = T.backFor;
  else R.back = Math.max(0, R.back - Math.max(0, dt));
  R.out = out;
  const mud = muddy(game), newMud = R.muddy && !mud;
  R.muddy = mud;
  const took = tookLunch(game), tookNow = took && !R.taken;
  R.taken = took;
  const arm = (key, th) => R.wait.set(key, { t: T.wait, th });
  const heard = () => !!hearer(game, o);
  for (const e of ev) {
    if (e === 'swim:in' && !R.theySwam) arm('roast:swim', null);
    else if (e === 'coffee:made' && game.helper.phase === 'up' && !game.helper.p.inBed && !game.helper.p.mug) arm('roast:coffee', null);
    const k = LINE_OF[e];
    if (!k || R.S.said.has('line:' + k) || !heard()) continue;
    if (k === 'shoe' && game.dog.holds !== 'shoe') continue;
    if (k === 'late' && !late) continue;
    if (k === 'lunch' && !tookNow) continue;
    if (k === 'knock' && !herReach(game)) continue;
    R.wait.set('line:' + k, { t: TUNE.speech.wait, th: fresh });
  }
  if (newMud && !R.S.said.has('line:mud') && heard()) R.wait.set('line:mud', { t: TUNE.speech.wait, th: fresh });
  if (st && ((st.on && R.stoveT >= T.stoveAfter - EPS) || st.alarm)) R.stove = true;
  else if (!st || (!st.on && !st.alarm)) R.stove = false;
  const stove = R.stove;
  const tap = !!F && F.on && F.onT >= T.tapAfter - EPS;
  R.point = null;
  if (stove) point(R, 'roast:stove', ROAST_ICONS.stove, TUNE.ownerDay.cook.at);
  else if (tap) point(R, 'roast:tap', ROAST_ICONS.tap, game.world.kitchenSink.stand);
  const due = [];
  if (R.wet > 0 && inside && !R.theySwam) due.push(['roast:drip', null]);
  if (stove) due.push(['roast:stove', null]);
  if (tap) due.push(['roast:tap', null]);
  for (const [key, w] of R.wait) due.push([key, w.th]);
  if (bagsHeld(game) > 0 && room === 'kitchen') due.push(['line:bag', null]);
  if (R.back > 0) due.push(['line:back', null]);
  for (const [key, th] of due) {
    if (R.S.line) break;
    const [kind, k] = key.split(':');
    const ok = !R.S.said.has(key) && (kind === 'roast' ? roast(R, game, k, th) : line(R, game, k, th));
    if (ok) { R.wait.delete(key); if (th && game.thought === th) { R.hush = th; R.hushKey = key; } }
  }
  for (const [key, w] of R.wait) {
    if (R.S.said.has(key) || (w.th && key.startsWith('line:')) || (key === 'line:frenzy' && !frenzied(game)) || (w.t -= Math.max(0, dt)) <= EPS) R.wait.delete(key);
  }
  if (R.hush && (game.thought !== R.hush || !R.S.line || R.S.line.key !== R.hushKey)) R.hush = null;
  R.was = game.thought;
  const L = R.S.line;
  if (!L || !/^(roast|line):/.test(L.key)) return null;
  R.said.key = L.key; R.said.text = L.text;
  return R.said;
}

function point(R, key, icon, at) {
  const p = R.pt;
  p.key = key; p.icon = icon; p.at[0] = at[0]; p.at[1] = at[1];
  R.point = p;
}

function drip(R, game, inside, dt) {
  const D = R.drip, T = TUNE.roasts, o = game.owner;
  D.wet = R.wet;
  for (const p of D.prints) if (p.on && (p.t += Math.max(0, dt)) >= T.printsFor - EPS) p.on = false;
  if (!(D.wet > 0) || !inside || !Number.isFinite(D.lx)) { D.lx = o.x; D.lz = o.z; D.gone = 0; return; }
  const dx = o.x - D.lx, dz = o.z - D.lz, s = Math.hypot(dx, dz);
  D.lx = o.x; D.lz = o.z;
  if (s < EPS) return;
  if ((D.gone += s) < T.printGap - EPS) return;
  D.gone = 0;
  lay(D, o.x, o.z, Math.atan2(dx, dz), 0);
}
function lay(D, x, z, a, t) {
  const p = D.prints[D.next];
  D.next = (D.next + 1) % D.prints.length;
  Object.assign(p, { on: true, x, z, a, side: D.side, t });
  D.side = -D.side;
}

export function roastHook(R, game, kind) {
  if (!R) return;
  if (kind === 'drip') {
    const T = TUNE.roasts, o = game.owner, a = o.heading || 0, n = Math.min(T.prints, T.hook.prints);
    R.wet = T.dripFor; R.drip.wet = T.dripFor;
    for (let i = n; i >= 1; i--) lay(R.drip, o.x - Math.sin(a) * T.printGap * i, o.z - Math.cos(a) * T.printGap * i, a, (i / n) * T.printsFor * T.hook.age);
    R.drip.lx = o.x; R.drip.lz = o.z;
  } else if (kind === 'swim' || kind === 'coffee') R.wait.set('roast:' + kind, { t: TUNE.roasts.wait, th: null });
}
