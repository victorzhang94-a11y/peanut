import { slide, inRect } from './geom.js?v=49f6089';
import { seenAt } from './cammath.js?v=49f6089';
import { ease, easeAngle } from './ease.js?v=49f6089';
import { route, createNav, tickNav, PERSON } from './route.js?v=49f6089';
import { sceneryLayout } from './scenery.js?v=49f6089';
import { cue, fxSlot } from './react.js?v=49f6089';
import { walkPlaces, retireeIn, retireeHours, moodAt, dateRand } from './parkwalk.js?v=49f6089';
import { RETIREE } from './parkwords.js?v=49f6089';
import { go } from './peanut/core.js?v=49f6089';
import { arrived } from './peanut/wants.js?v=49f6089';
import { clockHours } from './day.js?v=49f6089';
import { quitCrowd } from './poo.js?v=49f6089';
import { addParkDog, dropParkDog, ballHome } from './parkdogs.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';
import { createStall, unstick } from './unstick.js?v=49f6089';
import { overlay } from './lang.js?v=49f6089';
import { areaAt } from './areas.js?v=49f6089';
import * as ZH from './zh/people.js?v=49f6089';
import { sayable } from './withher.js?v=49f6089';

export const NAMES_EN = { walker: 'a walker', kid: 'the kid', parent: "the kid's dad", delivery: 'a delivery' };
export const NAMES = overlay(NAMES_EN, ZH.NAMES);
export const WHO_EN = { retiree: 'the man on the bench', dogOwner: 'a dog owner', dogWalker: 'a dog walker', kidsMum: "a kid's mum",
  aKid: 'a kid', neighbour: 'the neighbour', jogger: 'a jogger', cyclist: 'a cyclist', postie: 'the postie', courier: 'the courier',
  bigDog: 'a big dog', littleDog: 'a little dog', offLead: 'an off-lead dog', fenceDog: "the neighbour's dog", aDog: 'a dog' };
export const WHO = overlay(WHO_EN, ZH.WHO);
const THERE = 0.3;
const SPACING = 0.3;
const ASKS = new Set(['come', 'ask', 'step', 'wait']), ASKED = new Set(['ask', 'step', 'wait', 'pat']);
export const CARRY = { walker1: 'coffee', walker2: 'phone', walker3: 'frisbee', dogWalker: 'coffee', dogOwner: 'phone', jogger: 'phone',
  parent: 'phone', parent2: 'coffee' };
const LADDER = new Set(['walker', 'kid', 'parent']);
const POINT = 8;

const cap = id => (id ? id[0].toUpperCase() + id.slice(1) : 'someone');
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createPerson({ id, name, kind, look, x, z, path = null, spot = null, riding = null }) {
  const p = {
    id, name: name || NAMES[kind] || cap(id), kind, look: look || kind, x, z, vx: 0, vz: 0, heading: 0, r: TUNE.people.r,
    pose: path ? 'walk' : (spot && spot.pose) || 'stand', dizzy: 0, jumps: 0, downT: 0, calmT: 0, leaveT: 0, eager: 0,
    family: kind === 'helper', line: path, leg: 0, dir: 1, spot, goal: null, pause: false, pace: 0,
    phase: kind === 'kid' ? 'play' : null, asking: false, patting: false, home: null, askT: 0, seen: 0,
    aim: { x: 0, z: 0, speed: 0, stop: 0, face: null },
    nav: createNav(), path: null, rects: game => game.solidRects, still: false, at: null, laid: false, layL: 0,
    inBed: false, onFloor: false,
    carry: CARRY[look || kind] || null, stunT: 0, firstJ: -Infinity, rubT: 0, downFor: 0, sitDown: false, grown: null,
    leaving: null, gone: false,
  };
  if (riding) p.riding = riding;
  if (path && path.length > 1) joinLine(p, path);
  return p;
}
function joinLine(p, path) {
  let best = 0;
  for (let i = 1; i < path.length; i++) if (Math.hypot(path[i][0] - p.x, path[i][1] - p.z) < Math.hypot(path[best][0] - p.x, path[best][1] - p.z)) best = i;
  p.line = path;
  p.dir = best === path.length - 1 ? -1 : 1;
  p.leg = best + p.dir;
  p.heading = Math.atan2(path[p.leg][0] - p.x, path[p.leg][1] - p.z);
}

export function PARK_CAST(world) {
  const lay = sceneryLayout(world), line = lay.path, pit = lay.pit, last = line.length - 1;
  const walker = (n, along, dir) => {
    const i = Math.round(along * last), w = createPerson({ id: 'walker' + n, kind: 'walker', look: 'walker' + n, x: line[i][0], z: line[i][1], path: line });
    w.dir = dir; w.leg = Math.min(last, Math.max(0, i + dir));
    w.heading = Math.atan2(line[w.leg][0] - w.x, line[w.leg][1] - w.z);
    return w;
  };
  const [kx, kz] = pit.kid, [px, pz] = pit.parent, f = pit.frame, face = [(f[0] + f[2]) / 2, (f[1] + f[3]) / 2];
  const kid = createPerson({ id: 'kid', kind: 'kid', look: 'kid', x: kx, z: kz, spot: { x: kx, z: kz, face } });
  const parent = createPerson({ id: 'parent', kind: 'parent', look: 'parent', x: px, z: pz, spot: { x: px, z: pz, face: [kx, kz] } });
  kid.home = { x: px + 0.6, z: pz + 0.2, face: [kx, kz] };
  kid.heading = Math.atan2(kid.spot.face[0] - kx, kid.spot.face[1] - kz);
  parent.heading = Math.atan2(kx - px, kz - pz);
  return [walker(1, 0.15, 1), walker(2, 0.5, -1), walker(3, 0.8, 1), kid, parent, dogOwner(world), retiree(world)];
}


const COUPLE = [['benchA', 'dogWalker', -1], ['benchB', 'gardener', 1]];
export function benchCouple(world) {
  return seatedOn(sceneryLayout(world).seats[2], COUPLE, TUNE.asPeanut.uproar.wreck.coupleGap, 'east');
}
export const playGrownup = (world, b) => seatedOn(b, [['playGrown', TUNE.playKids.grown, 1]], TUNE.playKids.gap, 'play')[0];
function seatedOn(b, who, gap, bench) {
  const W = TUNE.asPeanut.uproar.wreck, f = b.face;
  const mx = (b.rect[0] + b.rect[2]) / 2, mz = (b.rect[1] + b.rect[3]) / 2, ax = -f[1], az = f[0];
  const out = (Math.abs(f[0]) * (b.rect[2] - b.rect[0]) + Math.abs(f[1]) * (b.rect[3] - b.rect[1])) / 2 + W.standOff;
  return who.map(([id, look, k]) => {
    const x = mx + ax * k * gap, z = mz + az * k * gap;
    const p = createPerson({ id, name: NAMES.walker, kind: 'bench', look, x, z, spot: { x, z, pose: 'sit', face: [x + f[0], z + f[1]] } });
    p.seat = p.spot; p.bench = bench;
    p.up = [x + f[0] * (out + p.r), z + f[1] * (out + p.r)];
    return onSeat(p);
  });
}
function onSeat(p, carry = null) {
  const s = p.seat;
  return Object.assign(p, { x: s.x, z: s.z, vx: 0, vz: 0, pace: 0, pose: 'sit', kind: 'bench', seated: true, still: true, pause: true,
    line: null, spot: s, goal: null, wet: false, carry, robbed: null, stunT: 0, rubT: 0, dizzy: 0, jumps: 0, downT: 0, uproar: null, backT: 0, ew: null,
    mudBack: null, heading: Math.atan2(s.face[0] - s.x, s.face[1] - s.z) });
}
export function coupleAbout(game, couple, hour, H = TUNE.asPeanut.uproar.wreck.coupleHours) {
  const W = TUNE.asPeanut.uproar.wreck, want = hour >= H[0] && hour < H[1], cup = hour < W.coffeeTill ? 'coffee' : null;
  const b = game.bench && game.bench.seat, yours = !!b && Math.hypot(b.x - couple[0].seat.x, b.z - couple[0].seat.z) < 1;
  for (let i = 0; i < couple.length; i++) {
    const p = couple[i], there = game.cast.includes(p);
    if (!want) {
      if (there && !p.exit) { if (p.seated) standUp(game, p); dropPerson(game, p); if (!p.exit) onSeat(p); }
      continue;
    }
    if (!there) {
      if (yours) continue;
      p.apart = false;
      addPerson(game, onSeat(p, cup));
      if (p.enter) Object.assign(p, { enter: null, seated: false, still: false, pause: false, spot: null, goal: { x: p.up[0], z: p.up[1], speed: TUNE.people.walk, stop: 0, face: null, seat: true } });
      continue;
    }
    if (p.seated && !cup && p.carry) p.carry = null;
    if (p.seated || p.wet || p.leaving || p.uproar || p.robbed || p.downT > 0 || p.stunT > 0 || p.rubT > 0 || yours) continue;
    if (Math.hypot(p.up[0] - p.x, p.up[1] - p.z) <= THERE) { onSeat(p, cup && p.carry); continue; }
    if (!(p.goal && p.goal.seat)) { p.line = null; p.spot = null; p.goal = { x: p.up[0], z: p.up[1], speed: TUNE.people.walk, stop: 0, face: null, seat: true }; }
  }
}
export function wetted(game, p) {
  p.wet = true;
  cue(p, 'yuck');
  if (!p.seat || !p.seated) return;
  standUp(game, p);
}
export function standUp(game, p) {
  Object.assign(p, { kind: 'walker', seated: false, still: false, pause: false, pose: 'stand', spot: null, goal: null, x: p.up[0], z: p.up[1] });
  joinLine(p, sceneryLayout(game.world).path);
}


export const MATE = 'frisbeeMate';
export function frisbeeMate(world) {
  const W = TUNE.asPeanut.uproar.wreck, [x3, z3] = W.throwAt, x = x3 - W.throwGap, z = z3;
  const p = createPerson({ id: MATE, name: NAMES.walker, kind: 'walker', look: 'sho', x, z, spot: { x, z, face: [x3, z3] } });
  p.carry = null; p.lent = 'walker3';
  p.play = { x: x3, z: z3, face: [x, z] };
  p.fetch = { x, z, face: [x, z] };
  p.heading = Math.atan2(x3 - x, z3 - z);
  return p;
}
function onSpot(p) {
  const s = p.spot;
  return Object.assign(p, { x: s.x, z: s.z, vx: 0, vz: 0, pace: 0, pose: 'stand', goal: null, leaving: null, gone: false, carry: null,
    stunT: 0, rubT: 0, dizzy: 0, jumps: 0, downT: 0, uproar: null, backT: 0, ew: null, robbed: null, heading: Math.atan2(s.face[0] - s.x, s.face[1] - s.z) });
}
const ready = (p, s) => !p.goal && !p.robbed && !p.uproar && !p.leaving && !(p.downT > 0 || p.stunT > 0 || p.rubT > 0) &&
  Math.hypot(p.x - s.x, p.z - s.z) <= TUNE.asPeanut.uproar.wreck.playAt + 1e-9;
const byId = (game, id) => { for (let i = 0; i < game.cast.length; i++) if (game.cast[i].id === id) return game.cast[i]; return null; };
function walkOn(game, w) { w.frisbee = false; w.spot = null; joinLine(w, sceneryLayout(game.world).path); }
export function frisbeeAbout(game, m, F, lying = null, wait = false) {
  const w = byId(game, F.from), park = game.world.street.park, there = game.cast.includes(m);
  if (!w || w.leaving || w.gone || w.iced || !inRect(w.x, w.z, park)) {
    if (there && m.gone) dropPerson(game, m);
    else if (there && !m.leaving) leavePark(game, m, wayOut(game, m.x, m.z));
    if (w && w.frisbee) walkOn(game, w);
    return 'gone';
  }
  if (!there) addPerson(game, onSpot(m));
  else if (m.leaving) { m.leaving = null; m.goal = null; }
  if (F.state === 'off' && lying && !w.robbed) {
    const f = m.fetch;
    f.x = wait ? w.x : lying.x; f.z = wait ? w.z : lying.z; f.face[0] = lying.x; f.face[1] = lying.z;
    w.frisbee = true; w.line = null; w.spot = f;
    return 'fetch';
  }
  if (F.state === 'off') { if (w.frisbee) walkOn(game, w); return 'wait'; }
  w.frisbee = true; w.line = null; w.spot = m.play;
  return ready(w, m.play) && ready(m, m.spot) ? 'ready' : 'wait';
}


const KICKERS = [['courtKidA', 'kid5', -1], ['courtKidB', 'kid6', 1]];
export function courtKids(world) {
  const [rx, rz] = sceneryLayout(world).court.ring;
  const W = TUNE.asPeanut.uproar.wreck, at = k => [W.kickAt[0] + k * W.kickGap / 2, W.kickAt[1]];
  return KICKERS.map(([id, look, k]) => {
    const [x, z] = at(k), fx = rx, fz = rz;
    const p = createPerson({ id, name: WHO.aKid, kind: 'kid', look, x, z, spot: { x, z, face: [fx, fz] } });
    p.kick = p.spot;
    p.fetch = { x, z, face: [x, z] };
    p.heading = Math.atan2(fx - x, fz - z);
    return p;
  });
}
function onCourt(p) {
  p.spot = p.kick;
  return Object.assign(onSpot(p), { phase: 'play', playT: 0, hourGone: false, still: false, onFloor: false, sitDown: false, downFor: 0 });
}
const WAIT_BALL = 15;
const kidFree = p => !p.robbed && !p.leaving && p.phase !== 'home' && !(p.downT > 0);
export const kickHours = (kids, hour) => {
  const W = TUNE.asPeanut.uproar.wreck, E = TUNE.morningPark.earlyKids;
  return (kids.pm !== false && hour >= W.kickFrom - 1e-9 && hour < TUNE.parkwalk.mood.dusk) || (!!kids.am && hour >= E[0] - 1e-9 && hour < (kids.pm === false ? TUNE.parkwalk.mood.dusk : E[1]));
};
export function kickabout(game, kids, B, hour, loose, wait, dt) {
  const on = kickHours(kids, hour), l = game.ladder;
  kids.late = on ? 0 : (kids.late || 0) + dt;
  const want = on || (kids.pm === false && !B.by && kids.late < WAIT_BALL && kids.every(k => game.cast.includes(k) && kidFree(k)));
  let out = false;
  kids.fetcher = null;
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i], there = game.cast.includes(k);
    if (!want) {
      out = true;
      if (there && k.gone) dropPerson(game, k);
      else if (there && !k.leaving) { k.hourGone = true; leavePark(game, k, wayOut(game, k.x, k.z)); }
      continue;
    }
    if (!there) { if (k.hourGone || !(l && l.gone.some(e => e.p === k))) addPerson(game, onCourt(k)); continue; }
    if (k.leaving && k.hourGone) { k.leaving = null; k.hourGone = false; if (k.goal && k.goal.leaving) k.goal = null; }
    if (k.leaving) continue;
    if (k.phase === 'home') {
      if ((k.playT -= dt) > 0) continue;
      k.phase = 'play';
      if (k.goal && !k.goal.robbed && !k.goal.uproar) k.goal = null;
    }
    k.spot = k.kick;
  }
  if (out) return 'gone';
  const [a, b] = kids;
  if (!loose) return kidFree(a) && kidFree(b) && ready(a, a.kick) && ready(b, b.kick) ? 'ready' : 'wait';
  let f = null, fd = Infinity;
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i], r = Math.hypot(B.x - k.x, B.z - k.z);
    if (game.cast.includes(k) && kidFree(k) && r < fd) { fd = r; f = k; }
  }
  if (!f) return 'wait';
  const s = f.fetch;
  s.x = wait ? f.x : B.x; s.z = wait ? f.z : B.z; s.face[0] = B.x; s.face[1] = B.z;
  f.spot = s; kids.fetcher = f;
  return 'fetch';
}


export function retiree(world) {
  const lay = sceneryLayout(world), at = walkPlaces(lay).bench;
  const b = [...lay.benches, ...lay.seats].find(q => Math.hypot((q.rect[0] + q.rect[2]) / 2 - at.x, (q.rect[1] + q.rect[3]) / 2 - at.z) < 1e-6);
  const f = b ? b.face : [0, 1];
  const p = createPerson({ id: 'retiree', name: WHO.retiree, kind: 'retiree', look: 'retiree', x: at.x, z: at.z,
    spot: { x: at.x, z: at.z, pose: 'sit', face: [at.x + f[0], at.z + f[1]] } });
  Object.assign(p, { seated: true, still: true, pause: true, armed: true, heading: Math.atan2(f[0], f[1]) });
  return p;
}
const facing = p => Math.atan2(p.spot.face[0] - p.spot.x, p.spot.face[1] - p.spot.z);
const inSeat = (game, p) => !!game.bench && Math.hypot(game.bench.seat.x - p.spot.x, game.bench.seat.z - p.spot.z) < 0.3;

export function retireeAbout(game, hour, dt = 0) {
  const p = game.retiree;
  if (!p) return;
  const want = retireeIn(game.date) && retireeHours(hour), there = game.cast.includes(p);
  if (want && !there && !inSeat(game, p)) {
    Object.assign(p, { x: p.spot.x, z: p.spot.z, vx: 0, vz: 0, pace: 0, pose: 'sit', stunT: 0, dizzy: 0, armed: true, heading: facing(p) });
    addPerson(game, p);
  } else if (!want && there) dropPerson(game, p);
  else if (there && !(p.stunT > 0) && dt > 0) p.heading = wrap(easeAngle(p.heading, facing(p), TUNE.people.turn, dt));
}

const MEETS = new Set(['follow', 'roam', 'loose', 'lookback']);
export function meetRetiree(dog, ctx, ev) {
  const p = ctx.retiree;
  if (!p || !(ctx.cast || []).includes(p) || dog.player || dog.frenzy) return;
  const W = TUNE.parkwalk, gap = Math.hypot(p.x - dog.x, p.z - dog.z), w = ctx.walk;
  if (!p.armed) { if (gap > W.retiree.rearm) p.armed = true; return; }
  if (gap > W.retiree.reach || !MEETS.has(dog.state)) return;
  if (dog.zoom < W.calmBelow) {
    if (!w || w.biscuit) return;
    p.armed = false; w.biscuit = true; w.biscuits = (w.biscuits || 0) + 1;
    const line = RETIREE[(w.biscuits - 1) % RETIREE.length];
    if (ctx.msg && sayable(ctx, line, p)) { ctx.msg.text = line; ctx.msg.left = TUNE.game.msgSeconds; }
    if (w.benchOwed) { w.benchOwed = false; arrived(dog, ctx, ['hungry'], ev); }
    ev.push('retiree:biscuit');
    go(dog, 'munch', ctx);
    return;
  }
  p.armed = false;
  dog.mark = p;
  go(dog, 'climb', ctx);
  ev.push('jumped:' + p.id);
  jumpedOn(ctx, p, dog);
}

const LAWN_SPOT = [13.7, 4];
export function dogOwner(world) {
  const park = world.street.park, [x, z] = world.street.open ? world.street.open.dogs : [park[2] - LAWN_SPOT[0], park[1] + LAWN_SPOT[1]];
  const p = createPerson({ id: 'dogowner', name: WHO.dogOwner, kind: 'walker', look: 'dogOwner', x, z, spot: { x, z } });
  p.heading = -Math.PI / 2;
  return p;
}

export function addPerson(game, p) {
  if (game.cast.includes(p)) { if (p.exit) outDone(p); return p; }
  if (offstage(game, p)) walkIn(game, p);
  game.cast.push(p);
  game.bodies.push(p);
  placePeople(game);
  return p;
}

const offstage = (game, p) => !!(game.parkChaosOn && game.view && Number.isFinite(game.view.x) && p.kind !== 'neighbour' && !p.here &&
  seenAt(game.view, p.x, p.z));
const shutOff = (game, x, z, from) => { const p = game.world.street.park; return z < p[3] && (x < p[0] || x > p[2] || z < p[1]) && !(areaAt(game.world, x, z) && areaAt(game.world, from[0], from[1])); };
function offPoint(game, x, z, ax, az) {
  const O = TUNE.cam.offstage, v = game.view, rects = game.solidRects || [];
  let ux = x - ax, uz = z - az;
  if (Math.hypot(ux, uz) < 0.5) { ux = x - v.x; uz = z - v.z; }
  if (Math.hypot(ux, uz) < 0.5) { ux = Math.sin(v.yaw || 0); uz = Math.cos(v.yaw || 0); }
  const a0 = Math.atan2(ux, uz), n = Math.round(Math.PI / O.turn);
  let best = null, cost = Infinity;
  for (let k = 0; k <= 2 * n; k++) {
    const off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * O.turn, a = a0 + off, sx = Math.sin(a), sz = Math.cos(a), bend = Math.abs(off) * O.bend / O.turn;
    for (let r = O.step; r <= O.far && r + bend < cost; r += O.step) {
      const qx = x + sx * r, qz = z + sz * r;
      if (seenAt(v, qx, qz) || rects.some(R => inRect(qx, qz, R)) || shutOff(game, qx, qz, [x, z])) continue;
      best = [qx, qz]; cost = r + bend;
      break;
    }
  }
  return best;
}
export function offAlong(game, line) {
  if (!offstage(game, { x: line[0][0], z: line[0][1] }) || line.length < 2) return line;
  const q = offPoint(game, line[0][0], line[0][1], line[1][0], line[1][1]);
  if (q) line.unshift(q);
  return line;
}
function walkIn(game, p) {
  const a = p.goal || (p.line && p.line[p.leg]) && { x: p.line[p.leg][0], z: p.line[p.leg][1] } || null;
  const q = offPoint(game, p.x, p.z, a ? a.x : p.x, a ? a.z : p.z);
  if (!q) return;
  p.enter = { pause: !!p.pause, still: !!p.still, own: !!p.goal };
  if (!p.goal) p.goal = { x: p.x, z: p.z, speed: p.speed || TUNE.people.walk, stop: 0, face: null, enter: true };
  p.x = q[0]; p.z = q[1]; p.pause = false; p.still = false;
  p.heading = Math.atan2(p.goal.x - p.x, p.goal.z - p.z);
}
function inDone(p) { const e = p.enter; p.enter = null; p.pause = e.pause; p.still = e.still; if (p.goal && p.goal.enter) p.goal = null; }
function walkOut(game, p) {
  const q = offPoint(game, p.x, p.z, game.view.x, game.view.z);
  if (!q) return false;
  up(game, p);
  p.exit = { x: q[0], z: q[1], t: 0 };
  p.enter = null; p.leaving = null; p.line = null; p.spot = null; p.pause = false; p.still = false; p.apart = true;
  p.downT = 0; p.stunT = 0; p.rubT = 0; p.asking = false; p.patting = false; p.pose = 'stand';
  return true;
}
function outDone(p) { p.exit = null; if (p.goal && p.goal.exit) p.goal = null; }
function stepOut(game, p, dt) {
  const O = TUNE.cam.offstage, e = p.exit;
  e.t += dt;
  p.goal = { x: e.x, z: e.z, speed: p.speed || TUNE.people.walk, stop: 0, face: null, exit: true };
  if (e.t >= O.exitFor || !game.view || !seenAt(game.view, p.x, p.z)) return true;
  if (Math.hypot(p.x - e.x, p.z - e.z) > O.there) return false;
  const q = offPoint(game, p.x, p.z, game.view.x, game.view.z);
  if (!q) return true;
  e.x = q[0]; e.z = q[1];
  return false;
}

export function dropPerson(game, p) {
  if (p.exit) return;
  if (game.cast.includes(p) && offstage(game, p) && walkOut(game, p)) return;
  gone(game, p);
}
function gone(game, p) {
  const i = game.cast.indexOf(p), j = game.bodies.indexOf(p);
  if (i >= 0) game.cast.splice(i, 1);
  if (j >= 0) game.bodies.splice(j, 1);
  up(game, p);
  placePeople(game);
}

export function placePeople(game) {
  const all = game.people, cast = game.cast || [];
  while (all.length < cast.length + 1) all.push([0, 0]);
  all.length = cast.length + 1;
  for (let i = 0; i < cast.length; i++) { all[i + 1][0] = cast[i].x; all[i + 1][1] = cast[i].z; }
}

export function stepPeople(game, dt) {
  const cast = game.cast, S = TUNE.social;
  if (!cast || !(dt > 0)) return;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    tickNav(p, dt);
    if (p.exit) { if (stepOut(game, p, dt)) { gone(game, p); outDone(p); i--; } else walk(game, p, dt); continue; }
    if (p.enter && (!p.goal || (!p.enter.own && !p.goal.enter) || Math.hypot(p.x - p.goal.x, p.z - p.goal.z) <= TUNE.cam.offstage.there ||
      (p.enter.own && game.view && seenAt(game.view, p.x, p.z)))) inDone(p);
    if (p.leaveT > 0) p.leaveT = Math.max(0, p.leaveT - dt);
    if (p.eager > 0) p.eager = Math.max(0, p.eager - dt);
    if (p.downT > 0) {
      p.downT -= dt;
      p.vx = p.vz = 0;
      if (p.downT > 1e-9) { if (!p.sitDown) lie(game, p, (p.downFor || S.downSeconds) - p.downT); continue; }
      up(game, p);
      const sat = p.sitDown, ladder = p.downFor > 0;
      Object.assign(p, { downT: 0, jumps: 0, dizzy: 0, calmT: 0, still: false, seen: 0, pose: 'stand', downFor: 0, sitDown: false, onFloor: false });
      if (sat) runHome(game, p);
      else if (ladder) { p.rubT = TUNE.ladder.rub; cue(p, 'rub', TUNE.ladder.rub); game.events.push('glare'); struck(game, p); }
    }
    const d = game.dog, onThem = d && d.mark === p && (d.state === 'lunge' || d.state === 'jump');
    if (p.jumps > 0 && !onThem) {
      p.calmT += dt;
      if (p.calmT >= S.recoverEvery - 1e-9) { p.jumps--; p.calmT = 0; p.dizzy = p.jumps / S.dizzyJumps; }
    }
    if (p.stunT > 0 || p.rubT > 0) {
      if (p.mudBack) staggerBack(game, p, dt);
      p.stunT = Math.max(0, p.stunT - dt); p.rubT = Math.max(0, p.rubT - dt);
      if (!(p.stunT > 0)) p.dizzy = 0;
      p.vx = p.vz = 0; p.pace = 0;
      if (d) p.heading = wrap(easeAngle(p.heading, Math.atan2(d.x - p.x, d.z - p.z), TUNE.people.turn, dt));
      continue;
    }
    if (p.leaving) leaving(game, p, dt);
    if (p.kind === 'kid' && p.id === 'kid' && !p.leaving) ask(game, p, dt);
    if (giveGround(game, p, dt)) continue;
    walk(game, p, dt);
  }
  placePeople(game);
}

const ROUND = [0, 0];
function walk(game, p, dt) {
  const a = aim(p), T = TUNE.people;
  if (game.shower) {
    p.hurry = !!a && !!p.line && !p.goal && !p.family && !p.riding && game.shower.rain >= TUNE.shower.hurryAt;
    if (p.hurry) a.speed *= TUNE.shower.hurry;
  }
  let sp = 0, ux = 0, uz = 0;
  if (a) {
    const way = route(p, game, a.x, a.z, PERSON);
    if (way) {
      const dx = way.x - p.x, dz = way.z - p.z, d = Math.hypot(dx, dz), left = way.left - a.stop;
      if (d > 1e-6 && left > 1e-3) { sp = Math.min(a.speed, left / dt); ux = dx / d; uz = dz / d; }
    }
  }
  sp = p.pace = sp > p.pace ? Math.min(sp, ease(p.pace, a.speed, T.accel, dt)) : sp;
  if (game.parkChaosOn) {
    const wants = sp > TUNE.unstick.want;
    unstick(p.stall || (p.stall = createStall()), p, ux, uz, wants, dt, p.r, game.solidRects, ROUND);
    if (wants) { ux = ROUND[0]; uz = ROUND[1]; }
  }
  if (sp > 0) {
    const [x, z] = slide(p.x, p.z, ux * sp * dt, uz * sp * dt, p.r, game.solidRects);
    p.vx = (x - p.x) / dt; p.vz = (z - p.z) / dt; p.x = x; p.z = z;
  } else p.vx = p.vz = 0;
  const moving = Math.hypot(p.vx, p.vz) > 0.05, face = a && a.face;
  if (moving) p.heading = wrap(easeAngle(p.heading, Math.atan2(p.vx, p.vz), T.turn, dt));
  else if (face) p.heading = wrap(easeAngle(p.heading, Math.atan2(face[0] - p.x, face[1] - p.z), T.turn, dt));
  p.pose = moving ? 'walk' : (!p.goal && p.spot && p.spot.pose) || 'stand';
}

function lie(game, p, t) {
  const T = TUNE.people, full = T.lie * (p.kind === 'kid' ? T.kid : 1);
  if (!p.parts) {
    p.parts = [];
    for (let i = 0, n = Math.ceil((full - p.r) / SPACING); i < n; i++) p.parts.push({ x: p.x, z: p.z, r: 0, rects: p.rects, still: true, of: p });
  }
  if (!p.laid) { p.layL = lay(game, p, full); p.laid = true; }
  const L = p.layL, ux = Math.sin(p.heading), uz = Math.cos(p.heading);
  const parts = p.parts, r = p.r * Math.min(1, t / T.fall);
  if (!game.bodies.includes(parts[0])) for (let i = 0; i < parts.length; i++) game.bodies.push(parts[i]);
  for (let i = 0; i < parts.length; i++) {
    const s = (L - p.r) * (i + 1) / parts.length;
    parts[i].x = p.x - ux * s; parts[i].z = p.z - uz * s; parts[i].r = r;
  }
}
const TURNS = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, 3 * Math.PI / 4, -3 * Math.PI / 4, Math.PI];
const ALONG = 0.05;
function lay(game, p, full) {
  const h = p.heading;
  let best = -1, turn = 0;
  for (let k = 0; k < TURNS.length; k++) {
    const room = clear(game.solidRects, p.x, p.z, -Math.sin(h + TURNS[k]), -Math.cos(h + TURNS[k]), full, p.r);
    if (room > best + 1e-9) { best = room; turn = TURNS[k]; }
    if (room >= full - 1e-9) break;
  }
  p.heading = wrap(h + turn);
  return Math.max(best, p.r);
}
function clear(rects, x, z, bx, bz, full, r) {
  for (let s = 0; s <= full - r + 1e-9; s += ALONG) {
    const px = x + bx * s, pz = z + bz * s;
    for (let i = 0; i < rects.length; i++) {
      const q = rects[i];
      if (px > q[0] - r && px < q[2] + r && pz > q[1] - r && pz < q[3] + r) return s - ALONG + r;
    }
  }
  return full;
}
function up(game, p) {
  p.laid = false;
  const parts = p.parts;
  if (!parts) return;
  for (let i = 0; i < parts.length; i++) { const j = game.bodies.indexOf(parts[i]); if (j >= 0) game.bodies.splice(j, 1); }
}

function aim(p) {
  const a = p.aim, g = p.goal, walk = TUNE.people.walk;
  if (p.pause) return null;
  a.stop = 0; a.speed = walk; a.face = null;
  if (g) { a.x = g.x; a.z = g.z; a.speed = g.speed || walk; a.stop = g.stop || 0; a.face = g.face || null; return a; }
  const line = p.line;
  if (line && line.length > 1) {
    if (Math.hypot(line[p.leg][0] - p.x, line[p.leg][1] - p.z) < THERE) {
      const n = line.length;
      if (n > 2 && line[0][0] === line[n - 1][0] && line[0][1] === line[n - 1][1]) { if (p.leg + p.dir < 0) p.leg = n - 1; else if (p.leg + p.dir >= n) p.leg = 0; }
      else if (p.leg + p.dir < 0 || p.leg + p.dir >= n) p.dir = -p.dir;
      p.leg += p.dir;
    }
    a.x = line[p.leg][0]; a.z = line[p.leg][1]; a.speed = p.speed || walk;
    return a;
  }
  if (p.spot) { a.x = p.spot.x; a.z = p.spot.z; a.face = p.spot.face || null; return a; }
  return null;
}


export const onLadder = p => !!p && LADDER.has(p.kind) && !p.family && !p.apart;

export function jumpedOn(game, p, dog) {
  if (!(onLadder(p) || (!!p && p.seated)) || !game || !Array.isArray(game.events) || !Number.isFinite(game.time) || p.downT > 0) return null;
  const L = TUNE.ladder;
  if (p.kind === 'kid') return sitDown(game, p);
  if (!p.seated && game.time - p.firstJ <= L.again + 1e-9) return flat(game, p, dog);
  p.firstJ = game.time; p.stunT = L.stagger; p.dizzy = 1; p.vx = p.vz = 0; p.pace = 0;
  cue(p, 'stagger', L.stagger);
  game.events.push('stagger');
  struck(game, p, 'stagger');
  for (const q of game.cast) {
    if (q !== p && onLadder(q) && q.kind !== 'kid' && !(q.downT > 0) && !(q.stunT > 0) && !q.leaving &&
      Math.hypot(q.x - p.x, q.z - p.z) <= POINT) cue(q, 'point');
  }
  return 'stagger';
}

export function knockFlat(game, p, dog) {
  if (!onLadder(p) || p.downT > 0) return null;
  return p.kind === 'kid' ? sitDown(game, p) : flat(game, p, dog);
}

function flat(game, p, dog) {
  const L = TUNE.ladder;
  Object.assign(p, { downT: L.flat, downFor: L.flat, pose: 'lie', still: true, vx: 0, vz: 0, dizzy: 1, stunT: 0, rubT: 0, firstJ: -Infinity,
    laid: false, pace: 0 });
  if (dog) p.heading = Math.atan2(dog.x - p.x, dog.z - p.z);
  if (p.cue) p.cue.kind = '';
  dropCarry(game, p);
  game.events.push('flat');
  struck(game, p, 'flat');
  return 'flat';
}

export function muddy(game, p, dog, stagger = false) {
  p.muddy = true;
  if (!stagger || p.downT > 0) return;
  const W = TUNE.asPeanut.uproar.wreck, k = Math.hypot(p.x - dog.x, p.z - dog.z) || 1;
  Object.assign(p, { stunT: W.mudStagger, vx: 0, vz: 0, pace: 0, heading: Math.atan2(dog.x - p.x, dog.z - p.z) });
  p.mudBack = [(p.x - dog.x) / k, (p.z - dog.z) / k, W.mudBack];
  cue(p, 'yuck', W.mudStagger);
}
function staggerBack(game, p, dt) {
  const b = p.mudBack, W = TUNE.asPeanut.uproar.wreck;
  if (!(p.stunT > 0) || p.downT > 0) { p.mudBack = null; return; }
  const s = Math.min(b[2], W.mudBack / W.mudBackFor * dt), [x, z] = slide(p.x, p.z, b[0] * s, b[1] * s, p.r, p.rects(game));
  p.x = x; p.z = z; b[2] -= s;
  if (b[2] <= 1e-6) p.mudBack = null;
}

function giveGround(game, p, dt) {
  const d = game.dog, G = TUNE.social.ground, heed = p.noticed ? p.noticed.heed : null;
  if (!heed && (!d || d.mark !== p)) p.gave = 0;
  if (!game.parkChaosOn || !d || p.goal || p.pause || p.still || p.leaving) return false;
  const wary = heed === 'room', R = TUNE.notice.room, strained = d.mark === p && d.state === 'jump' && d.strain && !p.line && p.pose === 'stand';
  if (heed !== 'crouch' && !wary && !strained) return false;
  const dx = p.x - d.x, dz = p.z - d.z, r = Math.hypot(dx, dz) || 1, s = heed === 'crouch' ? 0 : Math.min((wary ? R.back : G.back) - (p.gave || 0), (wary ? R.speed : G.speed) * dt);
  if (wary && p.line) {
    if (s > 1e-6) {
      const ax = Math.cos(p.heading), az = -Math.sin(p.heading), k = dx * ax + dz * az < 0 ? -s : s;
      [p.x, p.z] = slide(p.x, p.z, ax * k, az * k, p.r, p.rects(game));
      p.gave = (p.gave || 0) + s;
    }
    return false;
  }
  p.pose = 'stand';
  if (s > 1e-6) {
    [p.x, p.z] = slide(p.x, p.z, dx / r * s, dz / r * s, p.r, p.rects(game));
    p.gave = (p.gave || 0) + s;
  }
  p.vx = p.vz = 0; p.pace = 0;
  p.heading = wrap(easeAngle(p.heading, Math.atan2(-dx, -dz), TUNE.people.turn, dt));
  return true;
}

export function dropCarry(game, p) {
  if (p.carry) {
    const side = (p.id.length % 2 ? 1 : -1), a = p.heading + side * Math.PI / 2, out = TUNE.ladder.dropOut;
    layDrop(game, p.carry, p.lent || p.id, p.x + Math.sin(a) * out, p.z + Math.cos(a) * out, p.heading + 0.7 * side);
  }
  p.carry = null;
}
export function layDrop(game, what, from, x, z, a, kept = false) {
  if (!game.fx || !game.fx.drops) return null;
  return Object.assign(fxSlot(game.fx, 'drops'), { on: true, what, from, kept, x, z, a, t: 0 });
}
export const ICE_BY = ['walker1', 'walker2', 'walker3'];
export function iceCreamBy(game) {
  const d = game.daily, I = TUNE.asPeanut.uproar.icecream;
  if (!d || !(d.twist === 'hot' || d.sky === 'clear')) return null;
  const r = dateRand(game.date, 'parkchaos:icecream');
  return r() < I.odds ? ICE_BY[Math.min(ICE_BY.length - 1, Math.floor(r() * ICE_BY.length))] : null;
}

function sitDown(game, p) {
  Object.assign(p, { downT: TUNE.ladder.kidSit, downFor: TUNE.ladder.kidSit, sitDown: true, pose: 'sit', onFloor: true, still: true,
    vx: 0, vz: 0, pace: 0 });
  game.events.push('sitDown');
  struck(game, p, 'sit');
  return 'sit';
}

function struck(game, p, kind) {
  const l = game.ladder;
  if (!l) return;
  l.who = p; l.whoT = game.time;
  if (kind) l.news.push(kind);
}

export function runHome(game, p) {
  const K = TUNE.kid, L = TUNE.ladder;
  let g = p.grown && game.cast.includes(p.grown) ? p.grown : null;
  if (!g && !p.home) {
    let bd = Infinity;
    for (const q of game.cast) if (q.kind === 'parent' && !q.leaving) { const r = Math.hypot(q.x - p.x, q.z - p.z); if (r < bd) { bd = r; g = q; } }
  }
  const to = g ? { x: g.x + 0.6, z: g.z + 0.2, face: null } : p.home || { x: p.x, z: p.z, face: null };
  p.leaveT = Math.max(p.leaveT, TUNE.social.leaveAlone[1]);
  if (p.id === 'kid') {
    if (parkStep(game) && ASKED.has(p.phase)) game.flags.kid = true;
    return done(p, to, K.run, TUNE.social.leaveAlone[1]);
  }
  p.phase = 'home'; p.playT = L.kidHome;
  p.goal = { x: to.x, z: to.z, speed: K.run, stop: 0, face: null };
}

export function wayOut(game, x, z) {
  const line = sceneryLayout(game.world).path, a = line[0], b = line[line.length - 1];
  return Math.hypot(a[0] - x, a[1] - z) <= Math.hypot(b[0] - x, b[1] - z) ? a : b;
}

export function leavePark(game, p, to, by = null, within = TUNE.ladder.goneAfter) {
  p.leaving = { x: to[0], z: to[1], t: 0, by, within };
  p.asking = false; p.patting = false; p.pause = false;
  p.goal = { x: to[0], z: to[1], speed: TUNE.people.walk, stop: 0, face: null, leaving: true };
}
function leaving(game, p, dt) {
  const L = TUNE.ladder, v = p.leaving, by = v.by;
  v.t += dt;
  if (!p.goal || !p.goal.leaving) p.goal = { x: v.x, z: v.z, speed: TUNE.people.walk, stop: 0, face: null, leaving: true };
  if (by && game.cast.includes(by) && !by.gone) {
    p.goal.x = by.x + 0.5; p.goal.z = by.z + 0.3; p.goal.speed = TUNE.kid.run * 0.7;
  } else { p.goal.x = v.x; p.goal.z = v.z; }
  if ((by && (by.gone || !game.cast.includes(by))) || Math.hypot(p.x - v.x, p.z - v.z) <= L.there || v.t >= (v.within || L.goneAfter)) p.gone = true;
}


function parkStep(game) {
  const day = game.day, o = game.owner, p = game.world.street.park;
  return !!day && !day.ended && !day.moments.visitor && o.x >= p[0] && o.x <= p[2] && o.z >= p[1] && o.z <= p[3];
}

function ask(game, p, dt) {
  const K = TUNE.kid, d = game.dog, o = game.owner, sh = game.world.street.playground, park = parkStep(game);
  if (p.jumps < p.seen) p.seen = p.jumps;
  if (p.jumps > p.seen) {
    p.seen = p.jumps;
    if (park && ASKED.has(p.phase)) game.flags.kid = true;
    return done(p, p.home || p.spot, K.run, TUNE.social.leaveAlone[1]);
  }
  const gap = Math.hypot(p.x - d.x, p.z - d.z), hers = d.state === 'hello' && d.mark === p, there = inRect(d.x, d.z, game.world.street.park);
  if (ASKS.has(p.phase) || p.phase === 'pat') {
    if (!park || !there) return done(p, p.spot, 0, 0);
    if (p.phase !== 'pat' && hers) { p.phase = 'pat'; p.patting = true; }
  }
  switch (p.phase) {
    case 'play': {
      const near = Math.hypot(Math.max(sh[0] - o.x, 0, o.x - sh[2]), Math.max(sh[1] - o.z, 0, o.z - sh[3])) <= K.near;
      if (park && there && near && !game.flags.kid && !(p.leaveT > 0)) { p.phase = 'come'; p.asking = true; p.askT = 0; }
      return;
    }
    case 'come':
      if (gap <= K.ask + 0.05) { p.phase = 'ask'; p.askT = 0; game.events.push('ask:kid'); return stay(p, d); }
      return toHer(p, d, gap, K.ask);
    case 'ask':
      p.askT += dt;
      if (p.askT >= K.wait) p.phase = 'step';
      return stay(p, d);
    case 'step':
      if (gap <= K.reach) { p.phase = 'wait'; p.askT = 0; return stay(p, d); }
      return toHer(p, d, gap, K.reach - 0.1);
    case 'wait':
      p.askT += dt;
      if (p.askT >= K.patience) { game.flags.kid = true; return done(p, p.spot, 0, 0); }
      if (gap > K.reach + 0.3) return toHer(p, d, gap, K.reach - 0.1);
      return stay(p, d);
    case 'pat':
      if (!hers) { game.flags.kid = true; return done(p, p.spot, 0, 0); }
      return stay(p, d);
    case 'back':
      if (Math.hypot(p.x - p.spot.x, p.z - p.spot.z) < 0.1) { p.phase = 'play'; p.goal = null; }
      return;
  }
}

const goalOf = p => p.goal && p.goal.ask ? p.goal : (p.goal = { ask: true, x: 0, z: 0, speed: 0, stop: 0, face: [0, 0] });
function toHer(p, d, gap, at) {
  const g = goalOf(p), k = gap > 1e-6 ? at / gap : 0;
  g.x = d.x + (p.x - d.x) * k; g.z = d.z + (p.z - d.z) * k; g.face[0] = d.x; g.face[1] = d.z;
}
function stay(p, d) {
  const g = goalOf(p);
  g.x = p.x; g.z = p.z; g.face[0] = d.x; g.face[1] = d.z;
}

function done(p, to, speed, leave) {
  p.asking = false; p.patting = false; p.phase = 'back';
  if (to && to !== p.spot) p.spot = { x: to.x, z: to.z, face: to.face || null };
  p.goal = { x: p.spot.x, z: p.spot.z, speed: speed || 0, stop: 0, face: null };
  if (leave) p.leaveT = Math.max(p.leaveT, leave);
}


const KIDS = ['kid2', 'kid3', 'kid4'];
const COME_IN = [3, 0.8];
const SIDE = 0.7;
const WAY_IN = 1.4;
const MUM = [-3.2, 1.4];
const IN_SAND = [[4.2, 8.6], [8.6, 8.8], [12.8, 7.6], [9.6, 3.6]], ON_LAWN = [[8.2, 11.6], [11.5, 12.4], [6.2, 12.8]];
const PLACES = new WeakMap();
function playSpots(world) {
  let s = PLACES.get(world);
  if (!s) {
    const sand = world.street.playground, lay = sceneryLayout(world), at = ([u, v]) => [sand[0] + u, sand[1] + v];
    s = [...IN_SAND.map(at), ...(world.street.open ? world.street.open.play : ON_LAWN.map(at)), [lay.sprinklers[0][0], lay.sprinklers[0][1]]];
    PLACES.set(world, s);
  }
  return s;
}

export function kidsArrive(game) {
  const C = TUNE.calls, park = game.world.street.park, sand = game.world.street.playground, kids = [];
  const way = sceneryLayout(game.world).pit.ways.find(w => w.side === 'n'), mid = (way.from + way.to) / 2;
  const M = game.world.street.open ? game.world.street.open.mum : MUM, at = [mid + M[0], sand[3] + WAY_IN + M[1]], mx = park[0] + COME_IN[0] - SIDE, mz = park[3] - COME_IN[1];
  const mum = createPerson({ id: 'mum', name: WHO.kidsMum, kind: 'parent', look: 'parent2', x: mx, z: mz,
    spot: { x: at[0], z: at[1], face: [mid, sand[3]] } });
  mum.heading = Math.atan2(at[0] - mx, at[1] - mz);
  addPerson(game, mum);
  kids.parent = mum;
  for (let i = 0; i < C.kidN; i++) {
    const id = KIDS[i % KIDS.length] + (i >= KIDS.length ? String(i) : ''), x = park[0] + COME_IN[0] + i * SIDE, z = park[3] - COME_IN[1];
    const k = createPerson({ id, name: WHO.aKid, kind: 'kid', look: KIDS[i % KIDS.length], x, z });
    k.phase = 'come';
    k.goal = { x: mid + (i - (C.kidN - 1) / 2) * SIDE, z: sand[3] + WAY_IN, speed: C.kidRun, stop: 0, face: null };
    k.heading = Math.atan2(k.goal.x - x, k.goal.z - z);
    k.playT = 0;
    k.grown = mum;
    kids.push(addPerson(game, k));
  }
  return kids;
}

export function kidsPlay(game, kids, dt, rand) {
  const C = TUNE.calls, spots = playSpots(game.world);
  let first = false;
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i];
    if (!game.cast.includes(k) || k.leaving) continue;
    if (k.phase === 'home') {
      const g = k.grown;
      if (g && game.cast.includes(g) && k.goal) { k.goal.x = g.x + 0.6; k.goal.z = g.z + 0.2; }
      if ((k.playT -= dt) > 0) continue;
      k.phase = 'play';
      if (!kids.there) { kids.there = true; first = true; }
    }
    if (k.phase === 'come') {
      if (Math.hypot(k.goal.x - k.x, k.goal.z - k.z) > C.there) continue;
      k.phase = 'play'; k.playT = 0;
      if (!kids.there) { kids.there = true; first = true; }
    }
    if ((k.playT -= dt) > 0) continue;
    k.playT = C.playEvery[0] + rand() * (C.playEvery[1] - C.playEvery[0]);
    const j = Math.floor(rand() * spots.length) % spots.length, [x, z] = k.court ? k.court[j % k.court.length] : spots[j];
    if (k.goal && k.goal.ball) continue;
    k.goal = { x, z, speed: C.kidRun, stop: 0, face: null };
  }
  return first;
}

export function kidFetch(k, x, z, back = false) {
  const g = k.goal && k.goal.ball && !!k.goal.back === back ? k.goal : (k.goal = { x, z, speed: TUNE.calls.kidRun, stop: 0, face: null, ball: true, back });
  g.x = x; g.z = z;
  return g;
}

export function gardenerOut(game, x, z) {
  const p = createPerson({ id: 'gardener', name: WHO.neighbour, kind: 'neighbour', look: 'gardener', x, z });
  p.pause = true; p.apart = true;
  p.heading = -Math.PI / 2;
  game.cast.push(p);
  placePeople(game);
  return p;
}


export const RUNNER = 'runner';
const DUSK = ['walker2', 'walker3', 'dogowner'];
const COURT_KIDS = 2;
const COURT_AT = [[0, 1.2], [-2.6, 2.4], [2.6, 2.4], [0, 4.4], [-4.6, 4.8], [4.6, 4.8], [0, 7.2]];
const COURTS = new WeakMap();
function courtSpots(world) {
  let s = COURTS.get(world);
  if (!s) {
    const c = sceneryLayout(world).court, out = Math.sign(c.ring[1] - c.hoop[1]) || 1;
    s = COURT_AT.map(([a, b]) => [c.ring[0] + a, c.ring[1] + b * out]);
    COURTS.set(world, s);
  }
  return s;
}

const startOf = (p, dogs = []) => ({ p, x: p.x, z: p.z, heading: p.heading, line: p.line, leg: p.leg, dir: p.dir, spot: p.spot, dogs });
function hoursOf(game) {
  const loop = sceneryLayout(game.world).jog;
  const runner = createPerson({ id: RUNNER, name: WHO.jogger, kind: 'walker', look: 'jogger', x: loop[0][0], z: loop[0][1], path: loop });
  runner.speed = TUNE.park.jog;
  const dusk = [];
  for (const id of DUSK) {
    const p = game.cast.find(q => q.id === id);
    if (p) dusk.push(startOf(p, (game.parkDogs || []).filter(q => q.owner === p)));
  }
  return { runner: startOf(runner), dusk };
}

export function hourCast(game) {
  if (!game.hoursOn || !game.day) return;
  const H = game.hours || (game.hours = hoursOf(game)), M = TUNE.parkwalk.mood, hour = clockHours(game.day), mood = moodAt(hour);
  about(game, H.runner, mood === 'morning' && !game.asPeanut, hour - M.morning[1]);
  for (const e of H.dusk) about(game, e, mood !== 'dusk', hour - M.dusk);
  let n = 0;
  for (const k of game.cast) if (k.kind === 'kid' && k.grown && k.court) n++;
  for (const k of game.cast) {
    if (n >= COURT_KIDS) break;
    if (k.kind === 'kid' && k.grown && !k.court) { k.court = courtSpots(game.world); n++; }
  }
}

const JUMP = 1 / 60;
function about(game, e, want, since) {
  const p = e.p, there = game.cast.includes(p), l = game.ladder, last = e.since;
  e.since = since;
  if (want) {
    if (there) {
      if (p.hourGone && p.leaving) { p.leaving = null; p.goal = null; p.gone = false; }
      p.hourGone = false;
      return;
    }
    const i = l ? l.gone.findIndex(g => g.p === p) : -1;
    if (i >= 0) {
      if (!p.hourGone) return;
      l.gone.splice(i, 1);
    }
    return comeBack(game, e);
  }
  if (!there) {
    if (l && l.gone.some(g => g.p === p)) p.hourGone = true;
    return;
  }
  p.hourGone = true;
  if (since >= 0 && since < TUNE.parkwalk.mood.ease) {
    if (p.leaving) return;
    quitCrowd(game, p);
    const runner = p.id === RUNNER;
    leavePark(game, p, wayOut(game, p.x, p.z), null, runner ? TUNE.parkwalk.runnerOut : undefined);
    if (runner) p.goal.speed = p.speed;
    return;
  }
  if (p.leaving && since - last < JUMP) return;
  quitCrowd(game, p);
  for (const q of (game.parkDogs || []).slice()) if (q.owner === p) dropParkDog(game, q);
  dropPerson(game, p);
}

export function comeBack(game, e) {
  const p = e.p;
  Object.assign(p, { x: e.x, z: e.z, heading: e.heading, line: e.line, leg: e.leg, dir: e.dir, spot: e.spot, goal: null, leaving: null,
    gone: false, hourGone: false, downT: 0, downFor: 0, stunT: 0, rubT: 0, sitDown: false, onFloor: false, still: false, dizzy: 0,
    jumps: 0, calmT: 0, pause: false, vx: 0, vz: 0, pace: 0, pose: e.line ? 'walk' : (e.spot && e.spot.pose) || 'stand', asking: false,
    patting: false, path: null, nav: createNav() });
  if (p.kind === 'kid') p.phase = 'play';
  if (!p.carry && CARRY[p.look]) p.carry = CARRY[p.look];
  addPerson(game, p);
  for (const q of e.dogs) {
    if ((game.parkDogs || []).includes(q)) continue;
    Object.assign(q, { x: p.x, z: p.z, vx: 0, vz: 0, state: 'trot', romp: null, heldT: 0, onLead: !q.free });
    ballHome(q);
    addParkDog(game, q);
  }
}
