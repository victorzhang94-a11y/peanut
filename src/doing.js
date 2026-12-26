import { TUNE } from './tune.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { waitOf } from './things.js?v=0da81a3';

const EPS = 1e-9;
const on = game => !!game.parkChaosOn;
const DOORS = /^(open|close)(Door|Gate|Garage|Crate)$/;
const QUICK = new Set(['letHerOut', 'letHerIn', 'leadOn', 'leadOff', 'shutFridge', 'vacMess', 'otCurtainShut', 'otCurtainOpen', 'otLampOn',
  'otLampOff', 'stop:tv', 'stop:lights']);
const HER = new Set(['pGrab', 'pUnroll', 'pFetch', 'pGive', 'pGiveLead']);
export const quick = key => !!key && (QUICK.has(key) || DOORS.test(key));

export function timedOf(game, key) {
  if (!on(game) || game.asPeanut || !key) return null;
  return TUNE.qol.acts[key] || null;
}

export function startDoing(game, key) {
  const [dur, pose] = TUNE.qol.acts[key], o = game.owner;
  game.doing = { key, t: 0, dur, x: o.x, z: o.z, pose };
  cue(o, pose, dur);
  game.events.push('doing:' + key);
}

export function landDoing(game, dt, held = false) {
  const g = game.doing, o = game.owner;
  if (!g) return null;
  if (held || o.inBed || (game.day && game.day.ended) || Math.hypot(o.x - g.x, o.z - g.z) > TUNE.things.cancel) {
    game.doing = null;
    game.events.push('cancel:' + g.key);
    if (o.cue && o.cue.kind === g.pose) o.cue.t = o.cue.dur;
    return null;
  }
  g.t += dt;
  if (g.t < g.dur - EPS) return null;
  game.doing = null;
  return g.key;
}

export function reach(game) { if (on(game)) cue(game.owner, 'handle', TUNE.qol.reach); }

export function herCue(game, P, key) {
  const d = game.dog, q = key === 'pGrab' || key === 'pUnroll' ? P.chaosAt : null;
  if (!on(game) || !HER.has(key)) return;
  cue(d, 'nose', TUNE.qol.her);
  d.cue.lx = q && Number.isFinite(q.x) ? q.x : d.x + Math.sin(d.heading);
  d.cue.lz = q && Number.isFinite(q.z) ? q.z : d.z + Math.cos(d.heading);
}

export const acting = game => on(game) && (!!game.doing || (!game.asPeanut && waitOf(game) >= 0));

const ZH = /[⺀-鿿豈-﫿＀-￯]/g;
export function readFor(text, now = 0) {
  if (!text) return now;
  const s = String(text), zh = (s.match(ZH) || []).length, R = TUNE.qol.read;
  return Math.max(now, R.base + R.perChar * (s.length - zh) + R.zhChar * zh);
}

export function stepLines(game, dt) {
  if (!on(game)) return;
  const L = game.lines || (game.lines = { msg: '', left: 0, thought: null, talk: null, text: null, held: { msg: null, thought: null } });
  const m = game.msg, H = L.held, busy = acting(game);
  if (m && m.left > 0 && (m.text !== L.msg || m.left > L.left + EPS)) {
    if (busy) { H.msg = { text: m.text, left: m.left, key: m.key, keyed: m.keyed }; m.text = ''; m.left = 0; }
    else m.left = readFor(m.text, m.left);
  }
  if (game.thought && game.thought !== L.thought) {
    if (busy) { H.thought = game.thought; game.thought = null; }
    else game.thought.t = readFor(game.thought.text, game.thought.t);
  }
  if (H.msg && (H.msg.left -= dt) <= 0) H.msg = null;
  if (H.thought && (H.thought.t -= dt) <= 0) H.thought = null;
  if (!busy && H.msg && m && !(m.left > 0)) { Object.assign(m, H.msg); m.left = readFor(m.text, m.left + dt); H.msg = null; }
  if (!busy && H.thought && !game.thought) { game.thought = H.thought; game.thought.t = readFor(game.thought.text, game.thought.t + dt); H.thought = null; }
  if (game.talk && game.talk !== L.talk && Number.isFinite(game.talk.t)) game.talk.t = readFor(game.talk.text, game.talk.t);
  const T = game.ownerDay && game.ownerDay.texts, sh = T && T.showing;
  if (sh && sh !== L.text) sh.t = readFor(sh.line, sh.t);
  L.msg = m ? m.text : ''; L.left = m ? m.left : 0; L.thought = game.thought; L.talk = game.talk; L.text = sh || null;
}
