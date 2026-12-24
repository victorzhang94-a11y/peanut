import { TUNE } from './tune.js?v=e8f617c';

const T = () => TUNE.boss.goons, YARD = TUNE.farStreet.yard, MID = [(YARD[0] + YARD[2]) / 2, (YARD[1] + YARD[3]) / 2];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SPOTS = [[-0.6, YARD[1] + 1.1], [0.9, YARD[1] + 0.9], [-2.2, YARD[1] + 0.9]];

export const createGoons = (seat, lane) => ({ st: '', wave: -1, t: 0, seat, gate: lane, sat: false, lane: false, off: false, bossed: false, throwT: 9, want: 0, side: 1,
  list: [0, 1, 2].map(i => ({ i, on: false, st: 'home', t: 0, x: 0, z: 0, h: 0, vx: 0, vz: 0, tx: 0, tz: 0, wait: 0, bin: false, run: 0, gone: 0, late: false, lost: false })),
  shot: { on: false, back: false, t: 0, x: 0, z: 0, sx: 0, sz: 0, ax: 0, az: 0, bend: 0, hit: 0 }, bark: { t: 9, x: 0, z: 0, h: 0, did: 0 },
  slips: Array.from({ length: 10 }, () => ({ on: false, x: 0, z: 0, h: 0 })), slipN: 0 });

const go = (g, st) => { g.st = st; g.t = 0; };
const threat = g => g.on && (g.st === 'wind' || g.st === 'run' || g.st === 'skid' || g.st === 'creep' || g.st === 'peep' || g.st === 'boss' || g.st === 'set' || g.st === 'back');
export const goonsUp = B => B.goons.list.some(g => g.on);
const hidden = (g, x, z) => g.bin && g.st !== 'peep' && Math.cos(wrap(Math.atan2(x - g.x, z - g.z) - g.h)) > 0.1;
export const open = (B, g) => threat(g) && !hidden(g, B.me.x, B.me.z);

export function startGoons(B, F, again = false) {
  const G = B.goons;
  B.phase = 'goons'; B.pt = 0; B.wait = 0; B.kind = ''; B.glow = '';
  Object.assign(G, { st: 'call', wave: -1, t: 0, throwT: 9, want: 0, lane: again, sat: again, off: false, bossed: false }); G.shot.on = false; G.bark.t = 9;
  for (const q of G.slips) q.on = false;
  for (const g of G.list) { g.bin = g.lost = g.late = false; g.vx = g.vz = 0; if (again) { g.on = true; [g.x, g.z] = SPOTS[g.i]; go(g, 'idle'); g.h = 0; } else g.on = false; }
  if (again) { B.he.x = G.seat[0]; B.he.z = G.seat[1]; B.he.h = 0; return; }
  F.put(B, 'goons'); F.line(B, 'lads', 2);
}


export function aim(B) {
  const b = B.me, X = T().aim; let best = null, least = 1e9;
  for (const g of B.goons.list) {
    if (!threat(g)) continue;
    const d = dist(g, b), a = Math.abs(wrap(Math.atan2(g.x - b.x, g.z - b.z) - b.h));
    if (d > X.far || (a > X.cone && d > X.near)) continue;
    const s = a * 1.6 + d * 0.35 + (hidden(g, b.x, b.z) ? 1.2 : 0);
    if (s < least) { least = s; best = g; }
  }
  return best;
}
export function lookAt(B) { let best = null, least = 1e9; for (const g of B.goons.list) if (threat(g) || (g.on && g.st === 'ready')) { const d = dist(g, B.me) - (g.st === 'run' ? 2 : 0); if (d < least) { least = d; best = g; } } return best; }
export function danger(B) { let best = null, least = 1e9; for (const g of B.goons.list) if (g.on && (g.st === 'run' || g.st === 'creep' || g.st === 'peep' || g.st === 'wind' || g.st === 'ready')) { const d = dist(g, B.me) - (g.st === 'run' ? 3 : 0); if (d < least) { least = d; best = g; } } return best; }

export function goonAct(B, F) {
  const G = B.goons, X = T(), b = B.me;
  if (B.down > 0) return;
  if (G.throwT < X.again) { if (G.throwT > X.again - X.early) G.want = 1; return; }
  G.want = 0; G.throwT = 0;
  const g = aim(B), h = g ? Math.atan2(g.x - b.x, g.z - b.z) : b.h;
  b.h = h;
  if (B.side === 'peanut') { Object.assign(G.bark, { t: 0, x: b.x, z: b.z, h, did: 0 }); F.put(B, 'bark'); return; }
  const S = G.shot, d = g ? dist(g, b) : X.aim.far - 1.4, round = g && hidden(g, b.x, b.z) && d < X.aim.far - X.behind, far = clamp(d + (round ? X.behind : 1), 2.4, X.aim.far);
  G.side = -G.side;
  Object.assign(S, { on: true, back: false, t: 0, x: b.x, z: b.z, sx: b.x, sz: b.z, ax: b.x + Math.sin(h) * far, az: b.z + Math.cos(h) * far, bend: round ? X.round * G.side : 0.35 * G.side, hit: 0 });
  F.put(B, 'throw');
}
function flying(B, dt, F) {
  const G = B.goons, S = G.shot, X = T(), b = B.me, px = S.x, pz = S.z;
  if (!S.on) return;
  S.t += dt;
  const u = Math.min(1, S.t / X.out);
  if (!S.back) {
    const e = Math.sin(u * Math.PI / 2), dx = S.ax - S.sx, dz = S.az - S.sz, l = Math.hypot(dx, dz) || 1, w = S.bend * Math.sin(Math.PI * e);
    S.x = S.sx + dx * e + dz / l * w; S.z = S.sz + dz * e - dx / l * w;
    if (u >= 1) turn(S);
  } else { const e = 1 - Math.cos(u * Math.PI / 2); S.x = S.sx + (b.x - S.sx) * e; S.z = S.sz + (b.z - S.sz) * e; if (u >= 1) { S.on = false; F.put(B, 'caught'); return; } }
  const vx = S.x - px, vz = S.z - pz, l = Math.hypot(vx, vz);
  if (l < 1e-6) return;
  for (const g of G.list) {
    if (!threat(g) || near(g, px, pz, S.x, S.z) > X.wide || S.hit & (1 << g.i)) continue;
    if (hidden(g, g.x - vx, g.z - vz)) { S.hit |= 1 << g.i; clang(B, g, F); if (!S.back) turn(S); return; }
    S.hit |= 1 << g.i;
    done(B, g, vx / l, vz / l, F);
  }
}
const turn = S => { S.back = true; S.t = 0; S.sx = S.x; S.sz = S.z; };
function near(g, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, k = clamp(((g.x - ax) * dx + (g.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(ax + dx * k - g.x, az + dz * k - g.z); }
function barking(B, dt, F) {
  const G = B.goons, K = G.bark, X = T();
  if (K.t > X.out) return;
  K.t += dt;
  const r = X.aim.far * Math.min(1, K.t / X.out);
  for (const g of G.list) {
    if (!threat(g) || K.did & (1 << g.i)) continue;
    const dx = g.x - K.x, dz = g.z - K.z, d = Math.hypot(dx, dz) || 1;
    if (d > r || Math.abs(wrap(Math.atan2(dx, dz) - K.h)) > X.fan + 0.35 / d) continue;
    K.did |= 1 << g.i;
    if (hidden(g, K.x, K.z)) clang(B, g, F); else done(B, g, dx / d, dz / d, F);
  }
}
function clang(B, g, F) { F.put(B, 'clang'); if (g.st === 'creep') { go(g, 'creep'); g.wait = T().bin.nosy; } }
function done(B, g, dx, dz, F) {
  const G = B.goons, X = T();
  g.vx = dx * X.spin.speed; g.vz = dz * X.spin.speed; g.lost = true; go(g, 'spin');
  for (let i = 0; i < (B.side === 'peanut' ? 2 : 1); i++) { const q = G.slips[G.slipN++ % G.slips.length]; Object.assign(q, { on: true, x: g.x + (i ? 0.16 : -0.1), z: g.z + 0.1 * i, h: g.h + i }); }
  B.stats.goons = (B.stats.goons || 0) + 1; B.freeze = Math.max(B.freeze, X.freeze); B.shake = Math.max(B.shake, 0.12);
  F.put(B, 'goon');
  if (G.wave === 2 && !G.list.some(threat)) F.line(B, 'mum', 1);
}


const face = (g, x, z, dt, rate) => { g.h += wrap(Math.atan2(x - g.x, z - g.z) - g.h) * Math.min(1, dt * rate); };
function run(g, x, z, sp, dt) {
  const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz);
  if (d < sp * dt + 0.02) { g.x = x; g.z = z; g.vx = g.vz = 0; return true; }
  g.vx = dx / d * sp; g.vz = dz / d * sp; g.x += g.vx * dt; g.z += g.vz * dt; g.h += wrap(Math.atan2(dx, dz) - g.h) * Math.min(1, dt * 14);
  return false;
}
const still = g => { g.vx = g.vz = 0; };

function wave(B, n, F) {
  const G = B.goons, b = B.me;
  G.wave = n; G.st = 'wave'; G.t = 0;
  F.put(B, 'wave:' + n);
  if (n === 0) { const g = G.list[0]; go(g, 'ready'); g.wait = T().wind[0]; F.put(B, 'gowind'); F.line(B, B.side === 'peanut' ? 'barkAt' : 'throwAt', 2); B.glow = 'hit'; }
  else if (n === 1) { go(G.list[1], 'fetch'); }
  else {
    const back = Math.atan2(MID[0] - b.x, MID[1] - b.z);
    G.list.forEach((g, i) => {
      if (!g.on) { g.on = true; [g.x, g.z] = G.gate; g.bin = false; }
      const a = back + [0, 1.75, -1.75][i];
      g.tx = clamp(b.x + Math.sin(a) * T().ring, YARD[0] + 0.5, YARD[2] - 0.5); g.tz = clamp(b.z + Math.cos(a) * T().ring, YARD[1] + 0.5, YARD[3] - 0.5);
      go(g, 'in'); g.wait = 0;
    });
  }
}
function got(B, g, F) {
  if (dist(g, B.me) > T().touch || !F.hurt(B, 'goon', g)) return false;
  go(g, 'back'); const b = B.me, a = Math.atan2(g.x - b.x, g.z - b.z); g.tx = clamp(b.x + Math.sin(a) * T().off, YARD[0] + 0.5, YARD[2] - 0.5); g.tz = clamp(b.z + Math.cos(a) * T().off, YARD[1] + 0.5, YARD[3] - 0.5);
  return true;
}
function goon(B, g, dt, F) {
  const G = B.goons, X = T(), b = B.me;
  g.t += dt;
  switch (g.st) {
    case 'in': if (run(g, g.tx, g.tz, X.in, dt)) { go(g, G.st === 'call' ? 'idle' : 'set'); } break;
    case 'idle': case 'set': still(g); face(g, b.x, b.z, dt, 6); break;
    case 'boss': still(g); face(g, b.x, b.z, dt, 8); if (g.t > X.boss.secs) { go(g, 'run'); g.gone = 0; g.run = dist(g, b) + X.past; F.put(B, 'gorun'); } break;
    case 'ready': case 'wind': still(g); face(g, b.x, b.z, dt, g.t > g.wait - 0.15 ? 0 : 10); if (g.t >= g.wait) { go(g, 'run'); g.gone = 0; g.run = dist(g, b) + X.past; F.put(B, 'gorun'); } break;
    case 'run': {
      const sp = X.run[G.wave === 0 && !g.late ? 0 : 1], w = wrap(Math.atan2(b.x - g.x, b.z - g.z) - g.h), q = X.turn * dt, px = g.x, pz = g.z;
      if (dist(g, b) > 1.4 && Math.abs(w) < 1) g.h += clamp(w, -q, q);
      g.vx = Math.sin(g.h) * sp; g.vz = Math.cos(g.h) * sp; g.x += g.vx * dt; g.z += g.vz * dt; F.pen(g); g.gone += sp * dt;
      if (B.gown && G.wave === 0 && !G.bossed && dist(g, b) < X.boss.at) { G.bossed = true; go(g, 'boss'); B.say = null; F.line(B, 'boss', 2);    return; }
      if (got(B, g, F)) return;
      if (g.gone >= g.run || Math.hypot(g.x - px, g.z - pz) < sp * dt * 0.4) { g.late = true; go(g, 'skid'); }
      break;
    }
    case 'skid': g.vx *= Math.exp(-dt * 5); g.vz *= Math.exp(-dt * 5); g.x += g.vx * dt; g.z += g.vz * dt; F.pen(g); if (g.t > X.skid) again(B, g, F); break;
    case 'back': if (run(g, g.tx, g.tz, X.in, dt) || g.t > 1.4) { if (g.bin) { go(g, 'creep'); g.wait = X.bin.hide; } else again(B, g, F); } break;
    case 'fetch': if (run(g, G.gate[0], G.gate[1], X.in * 1.15, dt)) { g.bin = true; go(g, 'creep'); g.wait = X.bin.hide * 1.3; } break;
    case 'creep': case 'peep': {
      const D = X.bin, w = wrap(Math.atan2(b.x - g.x, b.z - g.z) - g.h), up = g.st === 'peep';
      g.h += clamp(w, -D.turn * dt, D.turn * dt);
      const sp = up ? 0 : D.speed; g.vx = Math.sin(g.h) * sp; g.vz = Math.cos(g.h) * sp; g.x += g.vx * dt; g.z += g.vz * dt;
      if (got(B, g, F)) return;
      if (up ? g.t > D.peep : g.t > g.wait) { go(g, up ? 'creep' : 'peep'); g.wait = D.hide; if (!up) { F.put(B, 'peep'); F.line(B, 'bin', 0); } }
      break;
    }
    case 'spin': {
      const e = Math.exp(-dt * X.spin.slow); g.vx *= e; g.vz *= e; g.x += g.vx * dt; g.z += g.vz * dt; g.h += dt * 15 * Math.max(0, 1 - g.t / X.spin.secs); if (g.x > YARD[0] - 0.3) F.pen(g); else { g.x = Math.max(g.x, G.gate[0] - 0.2); g.z = Math.max(g.z, YARD[1] + 0.2); }
      if (g.t < X.spin.secs * 0.8) for (const o of G.list) if (o !== g && threat(o) && dist(o, g) < X.spin.bowl) { const l = Math.hypot(g.vx, g.vz) || 1; F.put(B, 'pile'); done(B, o, g.vx / l, g.vz / l, F); }
      if (g.t >= X.spin.secs) { go(g, 'home'); g.bin = false; }
      break;
    }
    case 'home': if (run(g, G.gate[0], G.gate[1], X.home, dt)) { g.on = false; still(g); } break;
    default:
  }
}
function again(B, g, F) { go(g, 'wind'); g.wait = T().wind[1]; F.put(B, 'gowind'); }

function pile(B, F) {
  const L = B.goons.list;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const a = L[i], c = L[j];
    if (!(a.st === 'run' && (c.st === 'run' || c.st === 'skid')) && !(c.st === 'run' && a.st === 'skid')) continue;
    const d = dist(a, c);
    if (!a.on || !c.on || d > T().bump) continue;
    F.put(B, 'pile'); const dx = (a.x - c.x) / (d || 1), dz = (a.z - c.z) / (d || 1);
    done(B, a, dx, dz, F); done(B, c, -dx, -dz, F);
  }
}

export function stepGoons(B, dt, F) {
  const G = B.goons, X = T(), P = B.he;
  G.t += dt; G.throwT += dt;
  if (G.want && G.throwT >= X.again) goonAct(B, F);
  if (!G.sat && B.pt > X.call.sit) { if (run(P, G.seat[0], G.seat[1], 2.6, dt)) { G.sat = true; P.h = 0; } }
  else if (G.sat) { still(P); P.h = 0; }
  if (G.st === 'call') {
    if (!G.lane && G.t > X.call.lane) {
      G.lane = true; F.put(B, 'lane');
      for (const g of G.list) { g.on = true; g.x = G.gate[0] - 0.7 * (g.i === 0 ? 0 : g.i === 2 ? 1 : 2); g.z = G.gate[1]; g.h = Math.PI / 2; [g.tx, g.tz] = SPOTS[g.i]; go(g, 'in'); }
      F.line(B, 'snacks', 1);
    }
    if (G.sat && G.t > X.call.least && G.list.every(g => g.st === 'idle') && !F.talking(B)) wave(B, 0, F);
  }
  flying(B, dt, F); barking(B, dt, F);
  for (const g of G.list) if (g.on) goon(B, g, dt, F);
  if (B.phase !== 'goons') return false;
  pile(B, F);
  if (G.st === 'wave') {
    if (G.wave === 2 && !G.off && (G.t > 2.4 || G.list.every(g => g.st !== 'in'))) { G.off = true; let k = 0; for (const g of G.list) if (g.st === 'set' || g.st === 'in') { go(g, 'wind'); g.wait = X.wind[2] + X.stagger * k++; F.put(B, 'gowind'); } }
    if (G.list.every(g => !threat(g) && !(g.on && (g.st === 'in' || g.st === 'fetch' || g.st === 'ready'))) && (G.wave < 2 || G.off)) { G.st = 'gap'; G.t = 0; B.glow = ''; }
  } else if (G.st === 'gap' && G.t > X.gap) {
    if (G.wave < 2) { G.off = false; wave(B, G.wave + 1, F); } else if (!goonsUp(B) && !G.shot.on && !F.talking(B)) { G.lane = false; G.st = ''; return true; }
  }
  return false;
}
export function goonsHome(B, dt, F) { for (const g of B.goons.list) if (g.on) { if (g.st !== 'home') { go(g, 'home'); g.bin = false; } goon(B, g, dt, F); } if (!goonsUp(B)) B.goons.lane = false; }
