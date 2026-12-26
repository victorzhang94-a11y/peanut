import { TUNE } from './tune.js?v=dc17f8a';
import { sayable, fresh, once } from './withher.js?v=dc17f8a';
import { DODGY } from './dodgywords.js?v=dc17f8a';
import { FAR } from './farstreet.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { inRect } from './geom.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';

const lot = FAR.lots[2], line = FAR.foot[1] - 0.3;
export const PLACES = {
  box: [1.95, -58.42], sell: { x: 0.95, z: -59, face: [1.2, -54] }, lot: [1.5, -58.36], up: { x: 5.2, z: -59.45, face: [5.2, -50] }, seat: { x: 5.2, z: -60.25 }, step: { x: 2.7, z: -65.4, face: [2.7, -50] },
  door: [lot.door.x, lot.front + 0.42], gate: [3.2, line + 0.45], end: [-16.6, -57.5], yard: [lot.x[0], lot.front, lot.x[1], line], flat: FAR.yard,
  porch: [[-3.2, lot.front + 0.72], [-2.35, lot.front + 0.72]], hang: [[-3.34, lot.front + 0.95], [-2.45, lot.front + 0.9]], window: [0.2, lot.front], lane: [(FAR.lane.gate[0] + FAR.lane.gate[1]) / 2, FAR.lane.z[0] + 0.5],
};
const LANE = [FAR.lots[2].x[0], FAR.lane.z[1] - 0.6, FAR.lane.x[1], FAR.lane.z[0]];
export const inLane = b => inRect(b.x, b.z, LANE);
export const inYard = b => inRect(b.x, b.z, PLACES.yard) && !inLane(b);
export function laneBound(b, q) {
  const vx = b.vx || 0, vz = b.vz || 0, v = Math.hypot(vx, vz), dx = q[0] - b.x, dz = q[1] - b.z, d = Math.hypot(dx, dz);
  const [least, straight, across] = TUNE.dodgy.lane.bound;
  return v > least && d > 0.2 && ((vx * dx + vz * dz) / (v * d) > straight || (Math.abs(dx) > 1 && vx * Math.sign(dx) / v > across));
}
export const DRAMAS = ['couple', 'police', 'car', 'party'], DEALS = ['mangoes', 'shoe', 'telly', 'gnome', 'fish'], TOOLS = ['spatula', 'racquet', 'plunger'], ROOMS = ['gnomes', 'gowns', 'thongs', 'party'];

export const hourOf = game => (game.day ? clockHours(game.day) : TUNE.day.start);
export const any = (h, list) => list.some(r => h >= r[0] - 1e-9 && h < r[1] - 1e-9);
export const who = game => (game.asPeanut ? game.dog : game.owner);
export const near = (game, p) => Math.min(Math.hypot(game.owner.x - p.x, game.owner.z - p.z), Math.hypot(game.dog.x - p.x, game.dog.z - p.z));
export const dazed = p => p.downT > 0 || p.stunT > 0 || p.rubT > 0;
export function dodge(game) {
  return game.flags.dodgy || (game.flags.dodgy = { s: -1, over: false, worse: 0, deal: 'open', told: false, eaten: 0, home: false });
}

export function picks(date) {
  const T = TUNE.dodgy, r = dateRand(date, 'dodgy'), of = list => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
  const kind = of(DRAMAS), at = T.drama.from + r() * (T.drama.to - T.drama.from), deal = of(DEALS), tool = of(TOOLS), fix = of(['washer', 'bike', 'mower']), room = of(ROOMS);
  return { kind, at, deal, tool, fix, room };
}

const SEATED = { seated: true, still: true, pause: true };
function sitDown(p) {
  const { x, z } = PLACES.seat;
  Object.assign(p, { x, z, vx: 0, vz: 0, pace: 0, pose: 'sit', goal: null, line: null, heading: 0, spot: { x, z, pose: 'sit', face: [x, z + 1] } }, SEATED);
}
function getUp(p) {
  Object.assign(p, { x: PLACES.up.x, z: PLACES.up.z, pose: 'stand', seated: false, still: false, pause: false, spot: null });
}
export function put(p, m) { p.mark = m; }
export function out(game, D, p, at = PLACES.door) {
  if (p.out) return;
  Object.assign(p, { out: true, pop: true, fresh: 3, x: at[0], z: at[1], vx: 0, vz: 0, goal: null, spot: null, pause: false, still: false, seated: false, pose: 'stand', heading: 0 });
}
const gone = p => { p.out = false; p.pop = true; p.mark = null; p.goal = null; };
export function drive(game, D, p) {
  const m = p.mark, about = game.cast.includes(p);
  if (!m || !p.out) return;
  if (about) { p.fresh = 0; p.first = false; }
  else if (p.fresh > 0) { p.fresh--; return; }
  const sit = m.pose === 'sit', at = sit ? PLACES.up : m;
  if (!about) {
    p.pop = !!p.first;
    if (m.in) { gone(p); return; }
    if (sit) { if (!p.seated) sitDown(p); return; }
    if (p.seated) getUp(p);
    Object.assign(p, { x: m.x, z: m.z, vx: 0, vz: 0, goal: null, spot: m });
    if (m.face) p.heading = Math.atan2(m.face[0] - m.x, m.face[1] - m.z);
    return;
  }
  p.pop = false;
  if (sit && p.seated) return;
  if (p.seated) getUp(p);
  if (dazed(p)) return;
  const d = Math.hypot(at.x - p.x, at.z - p.z);
  if (d < 0.3 && m.in) { gone(p); return; }
  if (d < 0.3 && sit) { sitDown(p); return; }
  if (d >= 0.3 || sit || m.in) p.goal = p.goal && p.goal.mark === m ? p.goal : { x: at.x, z: at.z, speed: m.speed || p.speed || TUNE.people.walk, stop: 0, face: null, mark: m };
  else { p.goal = null; p.spot = m; }
  if (p.goal && p.goal.mark === m) { p.goal.x = at.x; p.goal.z = at.z; p.goal.speed = m.speed || p.speed || TUNE.people.walk; }
}
export const there = p => !!p.mark && !p.fresh && (p.mark.pose === 'sit' ? p.seated : Math.hypot(p.mark.x - p.x, p.mark.z - p.z) < 0.35);

let CHAT = null;
const CHATTER = { has: text => (CHAT || (CHAT = new Set([DODGY.handy, DODGY.mate, DODGY.noDog, ...Object.values(DODGY.after)]))).has(text) };
export function say(game, D, p, text, { from = TUNE.dodgy.say, over = false } = {}) {
  const L = game.talk;
  if (!game.chatter || game.fading || !p || !game.cast.includes(p) || dazed(p) || near(game, p) > from || !sayable(game, text, p) || (CHATTER.has(text) && !fresh(game, text))) return false;
  if (L && !(over && (L.role === 'funny' || L.role === 'dodgy' || L.role === 'far'))) return false;
  if (CHATTER.has(text)) once(game, text);
  game.talk = { who: p.id, role: 'dodgy', text, t: TUNE.talk.for, p };
  game.events.push('talk:dodgy');
  if (game.far) game.far.quietT = TUNE.dodgy.rest;
  D.quietT = TUNE.dodgy.rest;
  return true;
}
export function think(game, text) {
  if (game.thought || !sayable(game, text)) return false;
  game.thought = game.asPeanut ? { text, t: TUNE.asPeanut.thoughts.for, pop: true } : { text, t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you' };
  game.events.push(game.asPeanut ? 'thought' : 'my:thought');
  return true;
}
export function cueHer(game, p, secs) {
  cue(game.dog, 'wiggle', Math.min(secs, 4));
  if (game.life) { game.life.at[0] = p.x; game.life.at[1] = p.z; }
  game.events.push('life:pat');
}
