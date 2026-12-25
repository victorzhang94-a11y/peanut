import { TUNE } from './tune.js?v=49f6089';
import { FAR } from './farstreet.js?v=49f6089';
import { DODGY } from './dodgywords.js?v=49f6089';
import { PLACES, inLane, inYard, laneBound, dodge, who, near, say, think, put, dazed } from './dodgyhouse.js?v=49f6089';
import { youThink } from './ownerday.js?v=49f6089';
import { startFade } from './checkpoint.js?v=49f6089';
import { cue } from './react.js?v=49f6089';
import { easeAngle } from './ease.js?v=49f6089';
import { START } from './bossfight.js?v=49f6089';
import { yardClosed, yardFree, bossOn } from './boss.js?v=49f6089';

const T = () => TUNE.dodgy.lane, L = FAR.lane, DOOR = L.door, mid = r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], FRIDGE = mid(L.fridges[1]), KNOCK = [L.doors[2], (L.doors[1] + L.doors[3]) / 2], PHONE = mid(L.phone), GATE = [(L.gate[0] + L.gate[1]) / 2, L.z[0]];
export const createLane = () => ({ open: false, said: false, hush: 1, glow: 1, at: [GATE[0], GATE[1]], rattle: 0, knock: 0, ring: 0, n: 0, had: new Set(), stareT: 0, caught: -1, marched: false, door: false, away: false, turned: 0, noT: 0, thinkT: 0 });
const kept = game => { const f = dodge(game); return f.lane || (f.lane = { open: false, thought: false, seen: false }); };

const off = (b, q) => Math.hypot(b.x - q[0], b.z - q[1]);
const heard = (game, A, e, q) => { A.at[0] = q[0]; A.at[1] = q[1]; game.events.push('lane:' + e); };
const toDoor = b => Math.hypot(b.x - DOOR.x, b.z - DOOR.z);

export function stepLane(game, D, dt) {
  const A = D.lane, X = T(), f = kept(game), b = who(game), here = inLane(b);
  if (A.noT > 0) A.noT -= dt;
  if (A.caught >= 0) { caught(game, D, A, dt); return; }
  if (!A.open && (f.open || opens(b))) { A.open = true; if (!f.open) { f.open = true; A.thinkT = X.think; heard(game, A, 'creak', GATE); } }
  if (f.open && !f.thought && (A.thinkT -= dt) <= 0 && (game.asPeanut ? think(game, DODGY.lane.hers) : youThink(game, DODGY.lane.yours, 'dodgy:lane') || think(game, DODGY.lane.yours))) f.thought = true;
  if (!A.said && !yardFree(game) && inYard(b) && off(b, GATE) < X.said && laneBound(b, GATE) && D.bloke.out && !dazed(D.bloke) && near(game, D.bloke) < 14 && say(game, D, D.bloke, DODGY.lane.nothing, { from: 14, over: true })) { A.said = true; cue(D.bloke, 'shrug', 2); }
  A.rattle = Math.max(0, A.rattle - dt); A.knock = Math.max(0, A.knock - dt);
  const d = toDoor(b), quiet = here && d < X.hush || A.door;
  if (quiet && A.hush) { A.hush = 0; game.events.push('lane:hush'); } else if (!quiet && !A.hush && d > X.hush + 0.8) A.hush = 1;
  if (!here) { if (A.had.size && b.z > GATE[1] + 1) { A.had.clear(); A.ring = A.n = 0; } A.stareT = 0; return; }
  const Q = X.beats, once = (k, q, r) => !A.had.has(k) && off(b, q) < r && !!A.had.add(k);
  if (once('rattle', FRIDGE, Q.rattle)) { A.rattle = 1.4; heard(game, A, 'rattle', FRIDGE); }
  if (once('knock', KNOCK, Q.knock)) { A.knock = 1.2; heard(game, A, 'knock', KNOCK); }
  if (once('ring', PHONE, Q.ring)) { A.n = 3; A.ring = 0; }
  if (A.n > 0 && (A.ring -= dt) <= 0) { A.n--; A.ring = 2.2; heard(game, A, 'ring', PHONE); }
  if (yardClosed(game)) return;
  if (yardFree(game)) { yours(game, D, A, f, b, d, dt); return; }
  const nosy = game.asPeanut ? !game.dog.onLead && d < X.nose : d < X.reach && (A.stareT += dt) >= X.stare;
  if (!game.asPeanut && d >= X.reach) A.stareT = 0;
  if (nosy && !game.fading && !game.match && !bossOn(game)) getCaught(game, D, A);
}
const opens = b => (b.z > PLACES.yard[3] ? b.z < T().from && Math.abs(b.x - GATE[0]) < T().by : off(b, GATE) < T().near);

function yours(game, D, A, f, b, d) {
  if (game.asPeanut && !A.door && d < T().nose) openLane(game);
  if (!A.door) return;
  const away = d > 3.2 || Math.cos((b.heading || 0) - Math.PI) < -0.1;
  if (away && !A.away && f.seen) { A.turned++; game.events.push('lane:turn'); }
  A.away = away;
  if (!f.seen && !away && d < T().look && (game.asPeanut ? think(game, DODGY.lane.rooms[D.room]) : youThink(game, DODGY.lane.rooms[D.room], 'dodgy:room') || think(game, DODGY.lane.rooms[D.room]))) f.seen = true;
}

export function laneOffers(game) {
  if (!game.dodgy) return;
  game.offers.push({ key: 'openLane', at: () => AT, reach: T().reach + 0.1, sight: false, rank: 0.9, when: g => !g.asPeanut && g.dodgy.awake && !g.fading && !g.dodgy.lane.door && g.dodgy.lane.caught < 0 && !yardClosed(g) });
}
const AT = [DOOR.x, DOOR.z];
export function openLane(game) {
  const D = game.dodgy, A = D.lane;
  if (A.door || A.caught >= 0 || yardClosed(game)) return;
  if (!yardFree(game)) { getCaught(game, D, A); return; }
  A.door = true; A.hush = 0;
  heard(game, A, 'door', AT);
}


function getCaught(game, D, A) {
  Object.assign(A, { caught: 0, marched: false, hush: 0, glow: 0, stareT: 0, n: 0 });
  Object.assign(who(game), { vx: 0, vz: 0 });
  heard(game, A, 'dark', AT);
}
export function laneSleeps(A) { if (A.caught >= 0) Object.assign(A, { caught: -1, marched: false, hush: 1, glow: 1 }); }
export const laneHolds = game => (game.dodgy && game.dodgy.lane.caught >= 0 ? STAND : null);
const STAND = [0, 0];
function caught(game, D, A, dt) {
  const X = T(), b = who(game), p = D.bloke, was = A.caught, c = A.caught += dt;
  if (was < X.dark && c >= X.dark) {
    A.glow = 1;
    Object.assign(p, { out: true, pop: true, fresh: 0, x: Math.max(L.x[0] + 0.3, Math.min(L.x[1] - 0.3, b.x)), z: Math.min(L.z[0] - 0.4, b.z + X.behind), vx: 0, vz: 0, goal: null, spot: null, pose: 'stand', seated: false, still: false, pause: false, downT: 0, stunT: 0, rubT: 0, dizzy: 0, apart: true, heading: Math.PI });
    heard(game, A, 'there', [p.x, p.z]);
  }
  if (c >= X.dark) b.heading = easeAngle(b.heading, Math.atan2(p.x - b.x, p.z - b.z), 9, dt);
  if (!A.marched && c >= X.dark + 0.35 && A.said !== 'caught') { game.talk = null; if (say(game, D, p, DODGY.lane.caught, { from: 40, over: true })) { A.said = 'caught'; cue(p, 'hips', 2); } }
  if (!A.marched && c >= X.march && !game.fading) { A.marched = true; startFade(game, g => march(g, D), X.fade); }
  if (A.marched && !game.fading && D.yard.doorT <= 0) A.caught = -1;
}
function march(game, D) {
  const P = game.asPeanut, o = game.owner, d = game.dog, b = who(game), [x, z] = START.me, with_ = !P && inLane(d) && (d.onLead || off(d, [o.x, o.z]) < 6);
  if (with_) Object.assign(d, { x: x + 0.9, z: z + 0.2, vx: 0, vz: 0, path: null });
  if (P && inLane(o)) Object.assign(o, { x: PLACES.gate[0], z: PLACES.yard[3] + 1, vx: 0, vz: 0 });
  Object.assign(b, { x, z, vx: 0, vz: 0, heading: Math.PI });
  Object.assign(game.safe, { ox: o.x, oz: o.z, dx: d.x, dz: d.z });
  Object.assign(D.bloke, { out: false, pop: true, mark: null, goal: null, apart: false, downT: 0, stunT: 0, rubT: 0, dizzy: 0 });
  Object.assign(D.yard, { n: 3, owe: null, doorT: 0.25 });
  game.talk = null;
}
export function laneHas(game, D) {
  const A = D.lane, p = D.bloke, b = who(game), G = D.guard;
  if (A.caught < 0) return false;
  if (p.out) { G.x = p.x; G.z = p.z; G.face[0] = b.x; G.face[1] = b.z; G.speed = 1; put(p, G); }
  return true;
}

export function laneStop(game) {
  const P = game.asPeanut, D = game.dodgy, d = game.dog;
  if (!P || !D || !d.onLead || yardFree(game) || !inLane(d) || bossOn(game)) return;
  const deep = L.z[0] - d.z;
  if (deep < 1.2) { d.z = L.z[0]; if (d.vz < 0) d.vz = 0; }
  if (D.lane.noT > 0 || game.msg.left > 0) return;
  D.lane.noT = T().nope; game.msg.text = DODGY.lane.nope; game.msg.left = 3; game.events.push('lane:nope');
}
