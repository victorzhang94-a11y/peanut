import { TUNE } from './tune.js?v=e8f617c';
import { dateRand } from './parkwalk.js?v=e8f617c';
import { cue, fxSlot } from './react.js?v=e8f617c';
import { move, go } from './peanut/core.js?v=e8f617c';
import { herRects } from './route.js?v=e8f617c';

const LIE = new Set(['sleep', 'flop', 'pflop']);
const NAPS = new Set(['sleep', 'flop', 'pflop', 'snooze']);
const UP = new Set(['roam', 'follow', 'steer', 'loose']);
const IDLE = new Set(['roam', 'follow']);
const STILL_KINDS = new Set(['yawn', 'sniffAir', 'scratch', 'flop']);
const ODD = new Set(['doorbell', 'postie', 'possum']);
const DOORBELL = new Set(['calls:ring', 'call:parcel', 'visitor:came', 'nextParcel:left', 'nextParcel:collected']);
const DRINK = new Set(['drink', 'pdrink']);
const EPS = 1e-9;

export function createHabits(game) {
  if (!game.parkChaosOn) return null;
  const d = game.dog;
  return { rand: dateRand(game.date, 'habits'), state: undefined, was: { x: 0, z: 0, vx: 0, vz: 0, heading: 0 }, stillT: 0, nextT: 0,
    perkWas: 0, hoseT: Infinity, wetT: -1, shookWas: false, zoomDue: false, pWet: false, drips: 0, dripT: 0 };
}

export function habitsBefore(game) {
  const H = game.habits, d = game.dog;
  if (!H || !d) return;
  const w = H.was;
  w.x = d.x; w.z = d.z; w.vx = d.vx; w.vz = d.vz; w.heading = d.heading;
}

const pick = (H, kinds) => {
  let sum = 0;
  for (const [, w] of kinds) sum += w;
  let r = H.rand() * sum;
  for (const [k, w] of kinds) if ((r -= w) < 0) return k;
  return kinds[kinds.length - 1][0];
};
const cued = d => !!d.cue && !!d.cue.kind && d.cue.t < d.cue.dur;
const busy = d => cued(d) && d.cue.kind !== 'stare';
const pushed = game => !!game.steer && Math.hypot(game.steer.x, game.steer.z) > TUNE.habits.still.push;

export function stepHabits(game, dt, from = 0) {
  const H = game.habits, d = game.dog;
  if (!H || !d || !(dt > 0)) return;
  const T = TUNE.habits, ev = game.events, me = !!d.player, P = game.asPeanut;
  if ((game.fading && !game.fading.back) || (game.day && game.day.ended)) {
    d.habit = null; d.tiltT = 0; d.slurp = false; H.stillT = 0; H.zoomDue = false; H.drips = 0; H.state = d.state;
    return;
  }
  const st = d.state, was = H.state === undefined ? st : H.state;
  H.state = st;
  let h = d.habit;
  if (h) h.t += dt;

  if (st !== was) {
    if (h && !keeps(h, st)) h = d.habit = null;
    if (LIE.has(st) && !NAPS.has(was)) h = d.habit = circleFrom(game, d, st) || h;
    else if (NAPS.has(was) && UP.has(st) && !d.carried) h = d.habit = stretchFrom(game, d, me);
    if (was === 'roll' && !me && !cued(d)) { cue(d, 'shake'); ev.push('habit:shake'); }
    if (DRINK.has(was)) { H.drips = T.drips.n; H.dripT = 0; }
    if (h && h.t === 0) ev.push('habit:' + h.kind);
  }
  d.slurp = DRINK.has(st);

  if (h && (h.kind === 'stretch' || STILL_KINDS.has(h.kind)) && (busy(d) || d.gesture)) {
    if (h.kind === 'flop' && d.gesture && d.gesture.kind === 'scratch' && !busy(d)) d.gesture = null;
    else h = d.habit = null;
  }
  const sp = Math.hypot(d.vx, d.vz);
  if (h && me && pushed(game) && h.kind !== 'circle') h = d.habit = null;
  if (h && !me && STILL_KINDS.has(h.kind) && !h.hold && sp > T.still.still) h = d.habit = null;

  if (h) {
    if (h.t >= h.dur - EPS) {
      if (h.kind === 'circle') { d.x = h.x0; d.z = h.z0; d.vx = 0; d.vz = 0; }
      h = d.habit = null;
    } else if (h.kind === 'circle') circling(d, h);
    else if (h.kind === 'zoomies') zooming(game, H, d, h, dt);
    else if (h.hold && st === 'roam' && !d.onLead) { d.x = h.x; d.z = h.z; d.vx = 0; d.vz = 0; d.heading = h.heading; }
  }

  stillMoments(game, H, d, me, sp, dt, ev);

  if (d.tiltT > 0) d.tiltT = Math.max(0, d.tiltT - dt);
  let odd = false;
  if (me) {
    const S = P && P.senses, perk = d.perkT || 0;
    if (perk > H.perkWas + EPS && S && ODD.has(S.ear.kind)) odd = true;
    H.perkWas = perk;
  } else if (!NAPS.has(st)) for (let i = from; i < ev.length; i++) if (ev[i] === 'calls:huff' || DOORBELL.has(ev[i])) odd = true;
  if (odd) { d.tiltT = T.tilt.for; d.tiltSide = H.rand() < 0.5 ? -1 : 1; ev.push('habit:tilt'); }

  if (st === 'snap') { H.hoseT = 0; H.wetT = 0; }
  else if (Number.isFinite(H.hoseT)) H.hoseT += dt;
  if (H.wetT >= 0 && st !== 'snap' && (H.wetT += dt) >= TUNE.calls.shakeAfter - EPS) {
    H.wetT = -1;
    const G = game.grubby;
    if (!me && !busy(d) && !(G && G.shake)) { shake(game, d); ev.push('habit:shake'); }
  }
  const shook = !!d.cue && d.cue.kind === 'shake' && d.cue.t < d.cue.dur;
  if (shook && !H.shookWas && H.hoseT <= T.zoomies.window + EPS && !me) { H.zoomDue = true; H.hoseT = Infinity; }
  H.shookWas = shook;
  if (H.zoomDue && !shook) {
    H.zoomDue = false;
    if (!d.habit && canZoom(d)) { d.habit = zoomiesFrom(H, d); ev.push('habit:zoomies'); }
  }
  const g = d.gesture;
  if (me && g && g.kind === 'shake' && g.t <= dt + EPS && H.pWet) shakeDrops(game, d);
  H.pWet = !!(P && P.body && P.body.wet);

  if (H.drips > 0 && (H.dripT -= dt) <= EPS && game.fx) {
    const D = T.drips, s = fxSlot(game.fx, 'wets');
    Object.assign(s, { on: true, x: d.x + Math.sin(d.heading) * D.ahead, z: d.z + Math.cos(d.heading) * D.ahead, a: H.drips * 1.3, r: D.r, t: 0, lie: false });
    H.drips--; H.dripT = D.every;
    ev.push('habit:drip');
  }
}

function keeps(h, st) {
  if (h.kind === 'circle') return st === h.lie;
  if (h.kind === 'zoomies') return st === 'roam';
  if (h.kind === 'stretch') return UP.has(st);
  return st === 'steer' || IDLE.has(st);
}


function circleFrom(game, d, lie) {
  if (d.carried || d.up > 0 || d.onLead) return null;
  const C = TUNE.habits.circle, H = game.habits, turns = C.turns[0] + Math.floor(H.rand() * (C.turns[1] - C.turns[0] + 1));
  const fx = Math.sin(d.heading), fz = Math.cos(d.heading), first = H.rand() < 0.5 ? 1 : -1;
  const rects = herRects(game, d);
  for (const side of [first, -first]) {
    const px = fz * side, pz = -fx * side, cx = d.x + px * C.r, cz = d.z + pz * C.r;
    if (!clearRound(cx, cz, C.r, rects, TUNE.body.r + C.clear)) continue;
    const vx = d.x - cx, vz = d.z - cz, sgn = vz * fx - vx * fz >= 0 ? 1 : -1;
    return { kind: 'circle', t: 0, dur: C.for * turns, x0: d.x, z0: d.z, cx, cz, sgn, turns, lie };
  }
  return null;
}
function clearRound(cx, cz, r, rects, pad) {
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    for (const q of rects) if (x > q[0] - pad && x < q[2] + pad && z > q[1] - pad && z < q[3] + pad) return false;
  }
  return true;
}
function circling(d, h) {
  const s = Math.min(1, h.t / h.dur), e = s * s * (3 - 2 * s), de = 6 * s * (1 - s) / h.dur;
  const phi = h.sgn * 2 * Math.PI * h.turns * e, w = h.sgn * 2 * Math.PI * h.turns * de;
  const x0 = h.x0 - h.cx, z0 = h.z0 - h.cz, c = Math.cos(phi), sn = Math.sin(phi);
  d.x = h.cx + x0 * c + z0 * sn; d.z = h.cz - x0 * sn + z0 * c;
  d.vx = w * (-x0 * sn + z0 * c); d.vz = w * (-x0 * c - z0 * sn);
  if (Math.abs(w) > 1e-3) d.heading = Math.atan2(d.vx, d.vz);
}


function stretchFrom(game, d, me) {
  const S = TUNE.habits.stretch;
  return { kind: 'stretch', t: 0, dur: S.for, x: d.x, z: d.z, heading: d.heading, hold: !me && !d.onLead && !d.loose };
}


function stillMoments(game, H, d, me, sp, dt, ev) {
  const T = TUNE.habits.still, st = d.state;
  if (me) {
    const free = st === 'steer' && !d.onLead && !d.collar && !d.frenzy && !d.sprinting && !d.carried && sp < T.still && !pushed(game);
    if (!free) { H.stillT = 0; H.nextT = 0; return; }
    if (busy(d) || d.gesture) return;
    H.stillT += dt; H.nextT -= dt;
    const h = d.habit;
    if (h && h.kind === 'flop') return;
    if (H.stillT >= T.flop - EPS && (!h || STILL_KINDS.has(h.kind))) { d.habit = { kind: 'flop', t: 0, dur: Infinity }; ev.push('habit:flop'); return; }
    if (!h && H.stillT >= T.idle - EPS && H.nextT <= EPS) start(H, d, pick(H, T.kinds.filter(k => k[0] !== 'scratch')), false, ev);
    return;
  }
  const free = IDLE.has(st) && !d.loose && !d.frenzy && !d.needy && !d.want && !d.carried && sp < T.still;
  if (!free || (d.habit && !STILL_KINDS.has(d.habit.kind))) { H.stillT = 0; return; }
  if (d.habit || busy(d) || d.gesture) return;
  H.stillT += dt; H.nextT -= dt;
  if (H.stillT >= T.idle - EPS && H.nextT <= EPS) start(H, d, pick(H, T.kinds), st === 'roam', ev);
}
function start(H, d, kind, hold, ev) {
  const T = TUNE.habits.still;
  d.habit = { kind, t: 0, dur: T.for[kind], x: d.x, z: d.z, heading: d.heading, hold };
  H.nextT = T.every;
  ev.push('habit:' + kind);
}


function shake(game, d) {
  cue(d, 'shake');
  shakeDrops(game, d);
}
function shakeDrops(game, d) {
  const C = TUNE.calls;
  if (!game.fx) return;
  for (let i = 0; i < C.shakeDrops; i++) {
    const s = fxSlot(game.fx, 'wets'), a = i * 2 * Math.PI / C.shakeDrops + d.heading, r = C.shakeRing[i % 2];
    s.on = true; s.x = d.x + Math.sin(a) * r; s.z = d.z + Math.cos(a) * r; s.a = i; s.r = C.dropR; s.t = 0; s.lie = false;
  }
}
const canZoom = d => d.state === 'roam' && !d.onLead && !d.loose && !d.frenzy && !d.carried && !d.player;
function zoomiesFrom(H, d) {
  const Z = TUNE.habits.zoomies, sgn = H.rand() < 0.5 ? 1 : -1, dur = Z.for[0] + H.rand() * (Z.for[1] - Z.for[0]);
  return { kind: 'zoomies', t: 0, dur, sgn, run: 0, ...centre(d, sgn, Z.r) };
}
function centre(d, sgn, r) {
  const fx = Math.sin(d.heading), fz = Math.cos(d.heading);
  return { cx: d.x - fz * sgn * r, cz: d.z + fx * sgn * r };
}
const WANT = [0, 0];
function zooming(game, H, d, h, dt) {
  const Z = TUNE.habits.zoomies, w = H.was;
  d.x = w.x; d.z = w.z; d.vx = w.vx; d.vz = w.vz; d.heading = w.heading;
  const rx = d.x - h.cx, rz = d.z - h.cz, g = Math.hypot(rx, rz) || 1e-6;
  const speed = Z.speed * Math.max(0, Math.min(1, h.t / Z.ease, (h.dur - h.t) / Z.ease));
  const tx = h.sgn * rz / g, tz = -h.sgn * rx / g, k = Z.pull * (Z.r - g);
  WANT[0] = tx * speed + rx / g * k; WANT[1] = tz * speed + rz / g * k;
  move(d, game, dt, WANT, Z.rate);
  if (speed > 1 && Math.hypot(d.vx, d.vz) < Z.blocked * speed) h.run += dt; else h.run = 0;
  if (h.run >= Z.stuck - EPS) {
    h.sgn = -h.sgn; h.run = 0;
    const b = Math.atan2(-tx, -tz), c = { heading: b, x: d.x, z: d.z };
    Object.assign(h, centre(c, h.sgn, Z.r));
  }
}


export function habitHook(game, kind, at = null) {
  const H = game.habits, d = game.dog, o = game.owner;
  if (!H || !d || d.player) return;
  const T = TUNE.habits, a = o.heading || 0;
  Object.assign(d, { x: at ? at[0] : o.x + Math.sin(a) * 2.6, z: at ? at[1] : o.z + Math.cos(a) * 2.6, vx: 0, vz: 0, onLead: false, loose: false, want: null, frenzy: false, zoom: 0 });
  d.heading = at ? -Math.PI / 2 : a + Math.PI / 2;
  game.wantsOn = false;
  go(d, 'roam', game);
  d.pickT = 99; d.target = null;
  H.state = 'roam'; H.stillT = 0; H.nextT = 99;
  if (kind === 'circle') { go(d, 'sleep', game); d.sleepFor = 99; H.state = 'sleep'; d.habit = circleFrom(game, d, 'sleep'); }
  else if (kind === 'stretch') d.habit = stretchFrom(game, d, false);
  else if (kind === 'tilt') { d.tiltT = T.tilt.for; d.tiltSide = 1; }
  else if (kind === 'shake') shake(game, d);
  else if (kind === 'zoomies') d.habit = zoomiesFrom(H, d);
  else if (STILL_KINDS.has(kind) && kind !== 'flop') start(H, d, kind, true, []);
}
