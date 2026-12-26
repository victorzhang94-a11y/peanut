import { TUNE } from './tune.js?v=f075809';
import { PLACES } from './dodgyhouse.js?v=f075809';
import { START, YARD, sendTo } from './bossfight.js?v=f075809';

const DASH = 11;
const T = () => TUNE.boss.scene, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const GATE = [(TUNE.farStreet.gate[0] + TUNE.farStreet.gate[1]) / 2, PLACES.yard[3]], OUT = PLACES.yard[3] + 0.8, DOOR = [PLACES.door[0], PLACES.door[1] + 0.1], HOLD = 0.75;
export const smooth = (a, b, t) => { const u = clamp((t - a) / (b - a || 1), 0, 1); return u * u * (3 - 2 * u); };
const mix = (a, b, k) => a + (b - a) * k;

export function createScene(name, S) {
  const B = S.B, C = { name, t: 0, done: false, ev: [], title: false, door: 0, gate: name === 'enter' || name === 'short' ? 0 : 1, curtain: 0, say: null, seen: 0, swing: 0, lock: false, busy: 0,
    he: { x: B.he.x, z: B.he.z, h: B.he.h, on: true }, me: { x: B.me.x, y: 0, z: B.me.z, h: B.me.h, tip: 0, held: false }, from: null };
  if (name === 'enter' || name === 'short') { Object.assign(C.he, { x: DOOR[0], z: DOOR[1], h: 0, on: false }); C.from = { mx: S.at[0], mz: S.at[1], run: S.heAt && Math.hypot(S.heAt[0] - DOOR[0], S.heAt[1] - DOOR[1]) < T()[name].bang * DASH ? S.heAt : null }; C.me.x = S.at[0]; C.me.z = S.at[1]; }
  else C.from = { x: B.he.x, z: B.he.z, h: B.he.h, mx: B.me.x, mz: B.me.z, mh: B.me.h };
  return C;
}
const at = (C, t, e, fn) => { if (C.t >= t && !(C.seen & (1 << e))) { C.seen |= 1 << e; fn(); } };
const say = (C, who, table, key, secs) => { C.say = { who, table, key, left: secs }; C.ev.push('boss:say:' + key); };

export function stepScene(C, S, dt) {
  C.ev.length = 0;
  C.t += dt;
  if (C.curtain > 0) C.curtain -= dt;
  if (C.say && (C.say.left -= dt) <= 0) C.say = null;
  if (C.name === 'won') won(C, S); else if (C.name === 'lost') lost(C, S); else enter(C, S);
  return C.done;
}
export function skipScene(C, S) {
  if (C.t < T().skip || C.done) return false;
  C.t = T()[C.name].end; C.seen = -1; C.title = false; C.say = null; C.ev.length = 0;
  if (C.name === 'won') won(C, S); else if (C.name === 'lost') lost(C, S); else enter(C, S);
  C.say = null; C.title = false; C.done = true;
  return true;
}

function enter(C, S) {
  const E = T()[C.name], P = C.he, M = C.me, t = C.t;
  at(C, E.curtain, 0, () => { C.curtain = E.bang - E.curtain; C.ev.push('boss:curtain'); });
  at(C, E.bang, 1, () => C.ev.push('boss:bang'));
  at(C, E.bang + 0.22, 2, () => { C.ev.push('boss:gate'); });
  at(C, E.line, 3, () => say(C, 'bloke', 'say', C.name === 'short' ? 'notYou' : 'what', E.end - E.line - 0.3));
  at(C, E.title, 4, () => { C.title = true; C.ev.push('boss:name'); });
  C.door = smooth(E.bang, E.bang + 0.12, t); C.gate = smooth(E.bang + 0.1, E.bang + 0.24, t);
  P.on = t >= E.bang;
  if (t < E.bang - 0.12 && C.from.run) {
    const [x, z] = C.from.run, u = smooth(-0.1, E.bang - 0.15, t); P.on = true; P.x = mix(x, DOOR[0], u); P.z = mix(z, DOOR[1], u); P.h = Math.atan2(DOOR[0] - x, DOOR[1] - z); M.h = Math.atan2(P.x - M.x, P.z - M.z);
    return;
  }
  const k = smooth(E.bang + 0.1, E.title + 0.5, t), a = Math.min(1, k * 2.2), b = clamp((k - 0.3) / 0.7, 0, 1), px = P.x, pz = P.z;
  const mx = 0.6, mz = PLACES.porch[0][1] + 0.35;
  P.x = mix(mix(DOOR[0], mx, a), START.he[0], b); P.z = mix(mix(DOOR[1], mz, a), START.he[1], b);
  P.h = k > 0 && k < 1 && Math.hypot(P.x - px, P.z - pz) > 1e-4 ? Math.atan2(P.x - px, P.z - pz) : Math.atan2(M.x - P.x, M.z - P.z);
  const w = smooth(E.bang + 0.15, E.title + 0.3, t);
  M.x = mix(C.from.mx, START.me[0], w); M.z = mix(C.from.mz, START.me[1], w); M.h = Math.atan2(P.x - M.x, P.z - M.z);
  if (t >= E.end) { C.title = false; C.done = true; }
}

function won(C, S) {
  const E = T().won, P = C.he, F = C.from, t = C.t;
  at(C, 0, 0, () => C.ev.push('boss:silence'));
  at(C, E.line, 1, () => say(C, 'bloke', 'after', 'inside', E.turn - E.line - 0.1));
  at(C, E.turn, 2, () => C.ev.push('boss:turn'));
  at(C, E.after, 8, () => { sendTo(S.B, [DOOR[0] - 0.85, DOOR[1] + 1.15, Math.PI - 0.64]); });
  at(C, E.shut, 3, () => C.ev.push('boss:shut'));
  P.on = t < E.shut;
  at(C, E.whisk, 4, () => say(C, 'handy', 'after', 'whisk', 2.4));
  at(C, E.curtain, 5, () => { C.curtain = 1.4; C.ev.push('boss:curtain'); });
  const turn = smooth(E.turn - 0.05, E.turn + 0.5, t), go = clamp((t - E.turn - 0.4) / (E.shut - E.turn - 0.4), 0, 1), to = Math.atan2(DOOR[0] - F.x, DOOR[1] - F.z);
  P.h = F.h + wrap(to - F.h) * turn; P.x = mix(F.x, DOOR[0], go); P.z = mix(F.z, DOOR[1], go);
  C.door = smooth(E.shut - 0.9, E.shut - 0.5, t) * (1 - smooth(E.shut - 0.05, E.shut + 0.15, t));
  C.gate = 1 - smooth(E.whisk, E.whisk + 0.6, t);
  C.me.h = Math.atan2(P.x - C.me.x, P.z - C.me.z);
  at(C, E.title, 7, () => C.ev.push('boss:cheer'));
  C.title = t >= E.title;
  if (t >= E.end) C.done = true;
}

function lost(C, S) {
  const E = T().lost, P = C.he, M = C.me, F = C.from, t = C.t, hers = S.side === 'peanut', by = [GATE[0] - 0.1, GATE[1] - (hers ? 0.95 : 1.5)];
  C.title = t >= E.title;
  at(C, 0, 0, () => C.ev.push('boss:silence'));
  at(C, E.up, 1, () => C.ev.push('boss:lift'));
  at(C, E.gate, 2, () => C.ev.push(hers ? 'boss:lower' : 'boss:swing'));
  at(C, E.land, 3, () => C.ev.push(hers ? 'boss:down' : 'boss:thud'));
  at(C, E.stay, 4, () => say(C, 'bloke', 'after', 'stay', 1.7));
  at(C, E.laugh, 8, () => C.ev.push('boss:laugh'));
  at(C, E.clunk, 5, () => C.ev.push('boss:clunk'));
  at(C, E.lock, 7, () => C.ev.push('boss:lock'));
  at(C, E.more, 6, () => { if (hers) say(C, 'owner', 'after', 'did', 1.8); });
  const come = smooth(0.35, E.up, t), gx = F.mx - F.x, gz = F.mz - F.z, g = Math.hypot(gx, gz) || 1, near = Math.max(0, g - 0.7) / g;
  const sx = F.x + gx * near, sz = F.z + gz * near, carry = smooth(E.lift, E.gate, t), off = E.lock + 0.6, back = smooth(off, E.end, t), up2 = smooth(E.laugh, E.clunk, t);
  P.x = mix(mix(sx * come + F.x * (1 - come), by[0], carry), START.he[0], back * 0.4); P.z = mix(mix(mix(sz * come + F.z * (1 - come), by[1], carry), GATE[1] - 0.62, up2), START.he[1], back * 0.4);
  P.h = t < E.lift ? Math.atan2(gx, gz) : t < off ? mixA(Math.atan2(gx, gz), 0, smooth(E.lift, E.lift + 0.4, t)) : Math.PI * smooth(off, off + 0.5, t);
  const up = smooth(E.up, E.lift, t), fly = clamp((t - E.fly) / (E.land - E.fly), 0, 1), s = Math.sin(P.h), c = Math.cos(P.h);
  C.swing = up * (1 - smooth(E.fly, E.fly + 0.25, t)); C.lock = t >= E.lock; C.busy = smooth(E.clunk, E.clunk + 0.25, t) * (1 - smooth(off - 0.2, off, t));
  C.gate = hers ? 1 - smooth(E.gate - 0.3, E.gate, t) * (1 - smooth(E.clunk - 0.15, E.clunk, t)) : 1;
  M.held = t >= E.up && fly <= 0;
  const hold = hers ? HOLD : 0.25, hy = hers ? 0.75 : 1.75, hx = P.x + s * hold, hz = P.z + c * hold, lx = GATE[0] - 0.1, lz = hers ? OUT - 0.25 : OUT + 1.45;
  if (fly <= 0) { M.x = mix(F.mx, hx, up); M.z = mix(F.mz, hz, up); M.y = hy * up; M.tip = up; C.fx = M.x; C.fz = M.z; }
  else {
    M.x = mix(C.fx ?? lx, lx, fly); M.z = mix(C.fz ?? lz, lz, fly);
    M.y = hers ? mix(hy, 0, fly) : hy * (1 - fly) + 1.9 * 4 * fly * (1 - fly) * 0.6; M.tip = hers ? 1 - fly : 1 + 1.6 * fly;
  }
  if (t >= E.land) { M.y = 0; M.tip = 0; }
  M.h = hers ? P.h * (t < E.land ? 1 : 0) + (t >= E.land ? 0 : Math.PI / 2 * M.tip) : t < E.fly ? Math.PI : Math.PI + mixA(0, Math.PI / 2, fly) * (1 - smooth(E.end - 0.9, E.end - 0.2, t));
  M.lying = !hers && t >= E.land && t < E.end - 1.5;
  if (t >= E.end) C.done = true;
}
const mixA = (a, b, k) => a + wrap(b - a) * k;
