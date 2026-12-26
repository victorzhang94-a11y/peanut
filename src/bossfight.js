import { TUNE } from './tune.js?v=f075809';
import { createMatch, tapMatch, stepMatch } from './tugmatch.js?v=f075809';
import { createGoons, startGoons, stepGoons, goonAct, goonsHome, lookAt, danger } from './bossgoons.js?v=f075809';

const T = () => TUNE.boss, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const YARD = TUNE.farStreet.yard;
const EDGE = 0.35, STEP = 1 / 60;
export const START = { me: [-0.4, YARD[3] - 1.3], he: [-0.4, YARD[1] + 1.1] };
export const LINES = {
  what: 'bloke', notYou: 'bloke', breathe: 'handy', now: 'handy', thong1: 'bloke', round2: 'bloke', backup: 'bloke', whisk: 'handy', phone1: 'bloke',
  lads: 'bloke', snacks: 'goon', throwAt: 'handy', barkAt: 'handy', bin: 'goon', mum: 'goon', boss: 'goon',
  round3: 'bloke', gown: 'bloke', rope: 'peanut', thought: 'bloke', minute: 'bloke', sorry: 'owner',
};

export function createFight({ side = 'you', beaten = false, goes, round = 1, rand = Math.random, zh = false, letters = () => 30, seat = null, lane = null, gown = false, tips = true, bench = null } = {}) {
  const B = {
    side, beaten, zh, t: 0, phase: 'rest', pt: 0, wait: 1.2, kind: '', chain: 0, n: 0, round, goes: goes ?? T().goes, hp: T().hp, got: 0, loose: 0,
    me: { x: 0, z: 0, h: Math.PI, vx: 0, vz: 0 }, he: { x: 0, z: 0, h: 0, vx: 0, vz: 0 }, handy: { st: 'fix', t: 0, x: 0, z: 0, h: 0, vx: 0, vz: 0, flinch: 0, look: 0, bent: false, bench: bench || [YARD[0] + 0.25, YARD[1] + 3.6, -Math.PI / 2] }, help: 0, tips,
    dodge: { t: 9, dx: 0, dz: 0, tired: false, want: 0 }, swing: { t: 9, want: 0, on: false, secs: 0, x: 0, z: 0 }, down: 0, safe: 0, late: false, hop: 0, freeze: 0, shake: 0, windFor: 1, run: 0, gone: 0,
    sign: { x: 0, z: 0, h: 0, side: 1, far: 0, n: 0 }, lids: Array.from({ length: T().lids.n }, () => ({ on: false, x: 0, z: 0, wheel: false })), thong: { on: false, x: 0, y: 0, z: 0, u: 0, back: false, ax: 0, az: 0 }, jet: 0,
    match: null, say: null, queue: [], said: new Set(), hush: 9, glow: '', struck: '', first: { charge: true, stumble: true }, ev: [], gown, goons: createGoons(seat || [START.he[0] + 2.4, YARD[1] + 0.05], lane || [YARD[0] - 0.7, YARD[1] + 0.3]),
    stats: { t: 0, dodges: 0, late: 0, hits: 0, bonks: 0, by: {} },
  };
  Object.defineProperty(B, 'rand', { value: rand, enumerable: false });
  Object.defineProperty(B, 'letters', { value: letters, enumerable: false });
  placeFight(B); backToWork(B);
  return B;
}
export function placeFight(B) {
  Object.assign(B.me, { x: START.me[0], z: START.me[1], h: Math.PI, vx: 0, vz: 0 });
  Object.assign(B.he, { x: START.he[0], z: START.he[1], h: 0, vx: 0, vz: 0 });
}

const put = (B, e) => { B.ev.push('boss:' + e); };
const set = (B, phase, wait = 0) => { B.phase = phase; B.pt = 0; B.wait = wait; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inside = (q, m) => q.x > YARD[0] - m && q.x < YARD[2] + m && q.z > YARD[1] - m && q.z < YARD[3] + m;
const pen = o => { o.x = clamp(o.x, YARD[0] + EDGE, YARD[2] - EDGE); o.z = clamp(o.z, YARD[1] + EDGE, YARD[3] - EDGE); };
const needs = B => T().takes[B.round - 1];
const slow = B => T().slow[B.side] * T().hot[B.round - 1];
export const itemsOf = B => (B.phase === 'won' ? 5 : (B.round - 1) * 2 + B.got);
export const windOf = B => (B.phase === 'wind' ? clamp(B.pt / B.windFor, 0, 1) : 0);
export const attackOf = kind => (kind.startsWith('charge') ? 'charge' : kind);
export const safeNow = B => B.safe > 0 || B.swing.on || B.down > 0 || B.dodge.t < (B.dodge.tired ? T().dodge.tired[1] : T().dodge.safe);


export function line(B, key, pri = 1) {
  if (B.said.has(key)) return;
  B.said.add(key);
  const at = B.queue.findIndex(q => q.pri < pri);
  B.queue.splice(at < 0 ? B.queue.length : at, 0, { key, pri, t: 0 });
  if (pri > 0 && B.say && B.say.pri === 0) B.say = null;
}
const readFor = (B, n) => clamp(T().say.least + n * (B.zh ? T().say.zh : T().say.each), T().say.least, T().say.most);
function speak(B, dt) {
  const goons = B.phase === 'goons', quiet = goons ? !B.goons.list.some(g => g.on && g.st === 'run') : B.phase !== 'wind' && B.phase !== 'go';
  B.hush = B.say ? 0 : B.hush + dt;
  if (B.say && (B.say.t += dt) >= B.say.for) B.say = null;
  if (B.say && !quiet && !goons && B.help !== 3) B.say = null;
  for (let i = B.queue.length - 1; i >= 0; i--) if ((B.queue[i].t += dt) > T().say.keep && B.queue[i].pri === 0) B.queue.splice(i, 1);
  if (B.say || !quiet || !B.queue.length) return;
  if (B.queue[0].pri === 0 && B.hush < T().say.gap) return;
  const { key, pri } = B.queue.shift();
  B.say = { key, pri, who: LINES[key], t: 0, for: readFor(B, B.letters(key)) };
  put(B, 'say:' + key);
}


function dodge(B, ix, iz) {
  const D = B.dodge, N = T().dodge, b = B.me;
  if (B.down > 0 || B.phase === 'tug') return;
  const again = D.tired ? N.tired[2] : N.again;
  if (D.t < again) { if (D.t > again - N.early) D.want = 1; return; }
  let dx = ix, dz = iz;
  if (Math.hypot(dx, dz) < 0.25) {
    const f = (B.phase === 'goons' && danger(B)) || (B.kind === 'thong' && B.thong.on ? B.thong : B.he), ax = b.x - f.x, az = b.z - f.z, k = Math.hypot(ax, az) || 1, mx = (YARD[0] + YARD[2]) / 2 - b.x, mz = (YARD[1] + YARD[3]) / 2 - b.z;
    dx = -az / k; dz = ax / k;
    let way = dx * mx + dz * mz >= 0 ? 1 : -1;
    if (B.phase === 'go' && B.kind === 'hose') way = Math.sign(-B.sign.side * (dx * Math.cos(B.jet) - dz * Math.sin(B.jet))) || 1;
    if ((B.phase === 'wind' || B.phase === 'go') && B.kind === 'lids') way = lidWay(B, dx, dz) || way;
    dx *= way; dz *= way;
  }
  const k = Math.hypot(dx, dz) || 1, tired = D.t < N.fresh;
  Object.assign(D, { tired, t: 0, dx: dx / k, dz: dz / k, want: 0 });
  B.stats.dodges++; B.glow = '';
  put(B, 'dodge');
  if (closeCall(B)) { B.late = true; B.stats.late++; put(B, 'late'); }
}
function closeCall(B) {
  if (B.phase !== 'go') return false;
  const L = T().late, b = B.me;
  if (B.kind === 'thong') return Math.hypot(B.thong.x - b.x, B.thong.z - b.z) < L.thong;
  if (B.kind === 'lids') return B.lids.some(q => q.on && Math.hypot(q.x - b.x, q.z - b.z) < L.lid);
  if (B.kind === 'hose') { const a = wrap(Math.atan2(b.x - B.he.x, b.z - B.he.z) - B.jet); return Math.abs(a) * dist(b, B.he) < L.water && a * B.sign.side > 0; }
  return dist(B.he, b) < L.m;
}
function hurt(B, why, by = B.he) {
  if (safeNow(B)) return false;
  const F = T();
  B.hp = Math.max(0, B.hp - 1); B.down = F.down; B.safe = F.down + F.mercy; B.struck = why; B.glow = '';
  B.freeze = F.feel.freeze[0]; B.shake = F.feel.shake[0]; B.stats.hits++; B.stats.by[why] = (B.stats.by[why] || 0) + 1;
  put(B, 'hit');
  const h0 = Math.atan2(by.x - B.me.x, by.z - B.me.z); B.me.h = h0;
  const [long, in_] = F.lie;
  for (const a of [0, 0.8, -0.8, 1.5, -1.5, 2.3, -2.3, Math.PI]) if (inside({ x: B.me.x - Math.sin(h0 + a) * long, z: B.me.z - Math.cos(h0 + a) * long }, -in_)) { B.me.h = h0 + a; break; }
  if (B.hp <= 0) {
    B.goes--; clear(B);
    if (B.goes <= 0) { set(B, 'lost'); B.queue.length = 0; B.say = null; put(B, 'lost'); } else { set(B, 'out', F.out); B.queue.length = 0; B.say = null; B.said.delete('thought'); line(B, B.round === 3 ? 'minute' : 'thought'); put(B, 'out'); }
  }
  return true;
}
function clear(B) { B.swing.on = false; B.swing.want = 0; for (const q of B.lids) q.on = false; B.thong.on = false; B.chain = 0; B.match = null; B.glow = ''; B.goons.shot.on = false; }

function you(B, dt, ix, iz) {
  const b = B.me, D = B.dodge, N = T().dodge;
  let vx = 0, vz = 0;
  if (B.down <= 0) {
    if (D.t < N.secs) {
      const v = N.far * (D.tired ? N.tired[0] : 1) / N.secs * 2 * (1 - D.t / N.secs);
      vx = D.dx * v; vz = D.dz * v; b.h = Math.atan2(D.dx, D.dz);
    } else {
      const m = Math.min(1, Math.hypot(ix, iz)), sp = T().walk[B.side] * (B.swing.t < T().swing.heavy ? T().swing.slow : 1);
      if (m > 0.12) { vx = ix * sp; vz = iz * sp; b.h += wrap(Math.atan2(ix, iz) - b.h) * Math.min(1, dt * 16); }
      else { const f = B.phase === 'goons' ? lookAt(B) : B.he; if (f) b.h += wrap(Math.atan2(f.x - b.x, f.z - b.z) - b.h) * Math.min(1, dt * 8); }
    }
  }
  b.vx = vx; b.vz = vz; b.x += vx * dt; b.z += vz * dt;
  if (B.phase === 'goons') { if (!B.goons.sat) apart(b, B.he, 0.6); } else if (B.phase !== 'go' || attackOf(B.kind) !== 'charge') { if (B.down > 0) apart(B.he, b, 0.7); else apart(b, B.he, 0.6); }
  if (B.handy.st === 'fix' || B.handy.st === 'between' || B.handy.st === 'down') apart(b, B.handy, 0.5);
  pen(b);
}
function apart(b, o, r) {
  const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz);
  if (d >= r || d < 1e-6) return;
  b.x = o.x + dx / d * r; b.z = o.z + dz / d * r;
}


const face = (B, dt, rate) => { const P = B.he, m = B.help === 3 ? B.handy : B.me; P.h += wrap(Math.atan2(m.x - P.x, m.z - P.z) - P.h) * Math.min(1, dt * rate); };
function wind(B, special = '') {
  const list = T().order[B.beaten ? 'again' : 'fresh'][B.round - 1], kind = special || list[B.n % list.length], C = T();
  if (!special) B.n++;
  B.kind = attackOf(kind); B.chain = kind === 'charge2' ? 1 : kind === 'charge3' ? 2 : 0; B.late = false; B.gone = 0; B.last = false;
  const S = B.sign, first = B.kind === 'charge' && B.first.charge && B.round === 1;
  B.windFor = (first ? C.charge.first : B.kind === 'fake' ? C.fake.show + C.fake.then : C[B.kind].wind) * slow(B);
  S.side = B.rand() < 0.5 ? -1 : 1; S.swung = false; S.first = first;
  if (B.kind === 'lids') { const w = Math.round(B.rand()) ? 1 : 2; S.n = w * S.side; lidRow(B); }
  aimSign(B);
  B.he.vx = B.he.vz = 0;
  set(B, 'wind'); put(B, 'wind:' + B.kind);
}
function aimSign(B) {
  const S = B.sign, P = B.he;
  S.x = P.x; S.z = P.z; S.h = P.h; S.far = dist(P, B.me);
}
export function lidLane(B, i, out) {
  const L = T().lids, S = B.sign, o = (i - (L.n - 1) / 2) * L.gap + S.shift, c = Math.cos(S.h), s = Math.sin(S.h);
  out.x = S.x + c * o; out.z = S.z - s * o; out.off = o;
  return out;
}
const LANE = { x: 0, z: 0, off: 0 };
function lidRow(B) {
  const L = T().lids, S = B.sign, P = B.he, mid = (L.n - 1) / 2;
  S.x = P.x; S.z = P.z; S.h = Math.atan2(B.me.x - P.x, B.me.z - P.z);
  const own = Math.round(mid);
  S.shift = (mid - own) * L.gap;
  const c = Math.cos(S.h), s = Math.sin(S.h), at = n => ({ x: B.me.x + c * n * L.gap, z: B.me.z - s * n * L.gap });
  const fits = n => { const q = at(n); return q.x > YARD[0] + 0.5 && q.x < YARD[2] - 0.5 && q.z > YARD[1] + 0.3 && q.z < YARD[3] - 0.3 && own + n >= 0 && own + n < L.n; };
  if (!fits(S.n)) S.n = fits(-S.n) ? -S.n : fits(1) ? 1 : -1;
  S.gapAt = own + S.n;
}
function lidWay(B, dx, dz) {
  const g = lidLane(B, B.sign.gapAt, LANE), b = B.me, c = Math.cos(B.sign.h), s = Math.sin(B.sign.h), mine = (b.x - B.sign.x) * c - (b.z - B.sign.z) * s;
  const to = g.off - mine;
  return Math.abs(to) < 0.2 ? 0 : Math.sign(to * (dx * c - dz * s));
}

function go(B) {
  const P = B.he, b = B.me, S = B.sign, C = T();
  set(B, 'go'); put(B, 'go:' + B.kind);
  if (B.kind === 'charge' || B.kind === 'fake') { B.run = Math.min(dist(P, b) + C.charge.past, 13); B.gone = 0; }
  else if (B.kind === 'thong') { Object.assign(B.thong, { on: true, u: 0, back: false, x: P.x, z: P.z, y: 1.4 }); throwLeg(B); }
  else if (B.kind === 'lids') B.lids.forEach((q, i) => { const l = lidLane(B, i, LANE); q.on = i !== S.gapAt && inside(l, 0.2); q.x = l.x; q.z = l.z; q.wheel = i % 3 === 1; });
  else if (B.kind === 'hose') B.jet = S.h - S.side * C.hose.arc;
}
function throwLeg(B) {
  const Q = B.thong, b = B.me, N = T().thong, from = Q.back ? Q : B.he, dx = b.x - from.x, dz = b.z - from.z, d = Math.hypot(dx, dz) || 1;
  Q.sx = from.x; Q.sz = from.z;
  if (Q.back) { Q.ax = B.he.x; Q.az = B.he.z; Q.mx = b.x; Q.mz = b.z; return; }
  const k = (d + N.past) / d;
  Q.ax = clamp(from.x + dx * k, YARD[0] - 0.4, YARD[2] + 0.4); Q.az = clamp(from.z + dz * k, YARD[1] - 0.2, YARD[3] + 0.6);
  Q.mx = b.x; Q.mz = b.z;
}
export function thongAt(B, u, out) {
  const Q = B.thong, k = Q.back ? 1 : 0, px = Q.mx, pz = Q.mz;
  const a = Math.hypot(px - Q.sx, pz - Q.sz), c = Math.hypot(Q.ax - px, Q.az - pz), h = clamp(a / (a + c || 1), 0.12, 0.88), w = u * (1 - u) / (h * (1 - h));
  const lx = Q.sx + (Q.ax - Q.sx) * h, lz = Q.sz + (Q.az - Q.sz) * h;
  out.x = Q.sx + (Q.ax - Q.sx) * u + (px - lx) * w; out.z = Q.sz + (Q.az - Q.sz) * u + (pz - lz) * w;
  const bx = -(Q.az - Q.sz), bz = Q.ax - Q.sx, bl = Math.hypot(bx, bz) || 1, bend = T().thong.bend * B.sign.side * (k ? -1 : 1) * Math.sin(Math.PI * u) * clamp((u - h) * 2.2, -1, 1);
  out.x += bx / bl * bend; out.z += bz / bl * bend;
  return out;
}

function stumble(B, secs, why = '') {
  const C = T().stumble, first = B.first.stumble;
  B.first.stumble = false;
  for (const q of B.lids) q.on = false;
  B.thong.on = false;
  set(B, 'stumble', (first ? C.first : secs) * (B.late ? T().late.longer : 1));
  B.he.vx = Math.sin(B.he.h) * 1.6; B.he.vz = Math.cos(B.he.h) * 1.6;
  if (why) put(B, why);
  put(B, 'stumble');
  if (first && B.round === 1) { if (B.tips) line(B, 'now', 2); B.glow = 'hit'; }
  else if (B.side === 'peanut' && B.round === 1 && B.n > 1) line(B, 'sorry', 0);
}

function him(B, dt) {
  const P = B.he, b = B.me, C = T(), D = B.dodge, S = B.sign;
  if (B.phase === 'rest' || B.phase === 'break') {
    face(B, dt, 5);
    const sp = C.prowl.speed[B.round - 1], to = room(B), tx = to.x - P.x, tz = to.z - P.z, tl = Math.hypot(tx, tz), k = tl < 0.25 ? 0 : sp * Math.min(1, tl);
    const home = B.phase === 'break', hx = home ? START.he[0] - P.x : 0, hz = home ? START.he[1] + 0.6 - P.z : 0, hl = Math.hypot(hx, hz);
    let vx = home ? (hl > 0.1 ? hx / hl * Math.min(2.4, hl * 3) : 0) : tl ? tx / tl * k : 0, vz = home ? (hl > 0.1 ? hz / hl * Math.min(2.4, hl * 3) : 0) : tl ? tz / tl * k : 0, e = Math.min(1, dt * 9);
    if (B.hop > 0 && !home) { B.hop -= dt; e = 1; vx = tl > 0.15 ? tx / tl * C.prowl.hop[0] : 0; vz = tl > 0.15 ? tz / tl * C.prowl.hop[0] : 0; }
    P.vx += (vx - P.vx) * e; P.vz += (vz - P.vz) * e; P.x += P.vx * dt; P.z += P.vz * dt; pen(P);
    if (B.phase === 'break') { if (B.pt >= B.wait && !talking(B)) set(B, 'rest', 0.5); return; }
    if (B.help === 2 && B.handy.st === 'between' && B.down <= 0 && B.handy.t > T().handy.said) { B.help = 3; wind(B, 'charge'); return; }
    if (B.pt >= B.wait && B.down <= 0 && !talking(B)) { if (before(B)) return; wind(B); }
    return;
  }
  if (B.phase === 'wind') return winding(B, dt);
  if (B.phase === 'go') {
    if (B.kind === 'charge' || B.kind === 'fake') return charging(B, dt);
    if (B.kind === 'thong') return flying(B, dt);
    if (B.kind === 'lids') return rolling(B, dt);
    return hosing(B, dt);
  }
  if (B.phase === 'stumble') {
    const e = Math.exp(-dt * 3.2);
    P.vx *= e; P.vz *= e; P.x += P.vx * dt; P.z += P.vz * dt; pen(P);
    if (B.pt >= B.wait) { B.glow = ''; if (dist(P, b) < 2.6) B.hop = C.prowl.hop[1] * 0.7; put(B, 'up'); set(B, 'rest', between(B)); }
  }
}
const talking = B => !!B.say || B.queue.some(q => q.pri > 0);
const between = B => { const [a, c] = T().rest[B.round - 1]; return a + B.rand() * (c - a); };
function before(B) {
  const list = T().order[B.beaten ? 'again' : 'fresh'][B.round - 1], next = attackOf(list[B.n % list.length]);
  const say = (key, pri) => { if (B.said.has(key)) return false; line(B, key, pri); return true; };
  if (B.round === 1 && next === 'charge' && B.tips && say('breathe', 2)) return true;
  if (B.round === 2 && B.n >= T().handy.after && B.help < 3) {
    if (B.help === 0) { B.help = 1; line(B, 'backup', 1); put(B, 'backup'); }
    return true;
  }
  return false;
}

const SPOT = { x: 0, z: 0 }, TURNS = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI];
function room(B) {
  const P = B.he, b = B.me, a = Math.atan2(P.x - b.x, P.z - b.z), far = T().prowl.far;
  for (const t of TURNS) { SPOT.x = b.x + Math.sin(a + t) * far; SPOT.z = b.z + Math.cos(a + t) * far; if (inside(SPOT, -0.5)) return SPOT; }
  SPOT.x = (YARD[0] + YARD[2]) / 2; SPOT.z = YARD[1] + 1.5;
  return SPOT;
}
function winding(B, dt) {
  const P = B.he, C = T(), left = B.windFor - B.pt, S = B.sign;
  if (B.kind === 'fake') {
    const show = C.fake.show * slow(B);
    if (B.pt < show) { face(B, dt, 6); aimSign(B); S.h = P.h + S.side * C.fake.off; }
    else {
      if (!S.swung) { S.swung = true; put(B, 'swing'); P.h = Math.atan2(B.me.x - P.x, B.me.z - P.z); }
      if (left > C.charge.lock) face(B, dt, 14);
      aimSign(B);
    }
  } else if (B.kind === 'lids') { if (left > C.lids.lock) { P.h = P.h + wrap(Math.atan2(B.me.x - P.x, B.me.z - P.z) - P.h) * Math.min(1, dt * 9); lidRow(B); } }
  else if (B.kind === 'hose') { if (left > C.hose.lock) { face(B, dt, 9); aimSign(B); } }
  else { if (left > C.charge.lock) face(B, dt, 9); aimSign(B); }
  if (S.first && left < 0.55 && B.glow !== 'dodge' && B.dodge.t > 1) B.glow = 'dodge';
  if (B.pt >= B.windFor) go(B);
}

function charging(B, dt) {
  const P = B.he, b = B.me, C = T().charge, D = B.dodge, sp = C.speed[B.round - 1] / (B.sign.first ? C.firstSlow : 1);
  if (B.help !== 3 && dist(P, b) > 2 && B.gone < B.run - C.past && (D.t > T().dodge.secs || D.tired)) {
    const w = wrap(Math.atan2(b.x - P.x, b.z - P.z) - P.h), q = C.turn[B.round - 1] * dt;
    if (Math.abs(w) < 1.2) P.h += clamp(w, -q, q);
  }
  const px = P.x, pz = P.z;
  P.vx = Math.sin(P.h) * sp; P.vz = Math.cos(P.h) * sp;
  P.x += P.vx * dt; P.z += P.vz * dt; pen(P); B.gone += sp * dt;
  const stuck = Math.hypot(P.x - px, P.z - pz) < sp * dt * 0.45;
  if (B.help !== 3 && dist(P, b) < C.wide && hurt(B, B.kind)) { B.sign.first = false; B.first.charge = false; if (B.phase === 'go') { B.chain = 0; set(B, 'rest', 1.2); } return; }
  const H = B.handy;
  if (B.help === 3 && dist(P, H) < 0.75) {
    B.help = 4; to(H, 'down'); H.bent = true; H.h = P.h + Math.PI; B.shake = 0.3; B.freeze = T().feel.freeze[1]; B.first.charge = false; B.sign.first = false; B.chain = 0;
    stumble(B, T().stumble.handy, 'handy'); P.vx = Math.sin(P.h) * T().handy.over; P.vz = Math.cos(P.h) * T().handy.over; return;
  }
  apart(P, H, 0.6);
  if (B.gone < B.run && !stuck) return;
  B.sign.first = false; B.first.charge = false;
  if (stuck) { put(B, 'crash'); B.shake = Math.max(B.shake, 0.18); }
  if (B.chain > 0) {
    B.chain--; B.late = false; B.windFor = C.quick * slow(B); B.kind = 'charge';
    P.vx = P.vz = 0;
    if (B.down > 0) { B.chain = 0; return set(B, 'rest', 1); }
    set(B, 'wind'); put(B, 'wind:charge');
    B.last = B.chain === 0;
    return;
  }
  const junk = B.last; B.last = false;
  stumble(B, junk ? T().stumble.junk : T().stumble.for[B.round - 1], junk ? 'junk' : '');
}

function flying(B, dt) {
  const Q = B.thong, N = T().thong, b = B.me, t = B.pt;
  face(B, dt, 3);
  if (!Q.back) {
    Q.u = Math.sin(Math.min(1, t / N.out) * Math.PI / 2);
    thongAt(B, Q.u, Q);
    if (t >= N.out + N.hang) { Q.back = true; Q.u = 0; throwLeg(B); put(B, 'turn'); }
  } else {
    const k = Math.min(1, (t - N.out - N.hang) / N.back);
    Q.u = 1 - Math.cos(k * Math.PI / 2);
    Q.ax = B.he.x; Q.az = B.he.z;
    thongAt(B, Q.u, Q);
    if (k >= 1) { Q.on = false; return stumble(B, T().stumble.for[B.round - 1]); }
  }
  Q.y = 0.8;
  if (Math.hypot(Q.x - b.x, Q.z - b.z) < N.wide && hurt(B, 'thong')) { Q.on = false; if (B.phase === 'go') set(B, 'rest', 1.1); }
}

function rolling(B, dt) {
  const L = T().lids, S = B.sign, b = B.me, dx = Math.sin(S.h) * L.speed * dt, dz = Math.cos(S.h) * L.speed * dt;
  let left = false;
  for (const q of B.lids) {
    if (!q.on) continue;
    q.x += dx; q.z += dz;
    if (!inside(q, 0.25)) { q.on = false; continue; }
    left = true;
    if (Math.hypot(q.x - b.x, q.z - b.z) < L.wide && hurt(B, 'lids')) { for (const r of B.lids) r.on = r !== q && r.on; if (B.phase === 'go') set(B, 'rest', 1.2); return; }
  }
  if (!left) stumble(B, T().stumble.for[B.round - 1]);
}

function hosing(B, dt) {
  const H = T().hose, S = B.sign, P = B.he, b = B.me, k = Math.min(1, B.pt / H.secs);
  B.jet = S.h - S.side * H.arc * (1 - 2 * k); P.h = B.jet;
  const a = wrap(Math.atan2(b.x - P.x, b.z - P.z) - B.jet), d = dist(P, b);
  if (d < H.far && Math.cos(a) > 0 && Math.abs(Math.sin(a)) * d < H.wide && hurt(B, 'hose')) { if (B.phase === 'go') set(B, 'rest', 1.2); return; }
  if (k >= 1) stumble(B, T().stumble.for[B.round - 1]);
}

const JUMP = ['boss:crash', 'boss:junk', 'boss:bang', 'boss:lane', 'boss:thud', 'boss:pile', 'boss:shut', 'boss:clunk'], LOOK = ['boss:hit', 'boss:out', 'boss:tug', 'boss:won', 'boss:lost', 'boss:goons', 'boss:round:3', 'boss:laugh', 'boss:cheer'];
export function handyman(B, dt, ev = B.ev) {
  const H = B.handy, N = T().handy, P = B.he, was = [H.x, H.z];
  H.t += dt; H.flinch = Math.max(0, H.flinch - dt); H.look = Math.max(0, H.look - dt);
  if (H.st === 'fix') for (let i = 0; i < ev.length; i++) { const e = ev[i]; if (JUMP.includes(e)) H.flinch = N.flinch; if (LOOK.includes(e) || e.startsWith('boss:take')) H.look = N.look; }
  if (B.help === 1 && !B.queue.some(q => q.key === 'backup') && (!B.say || B.say.key !== 'backup' || B.say.t > N.hears)) { B.help = 2; to(H, 'dash'); put(B, 'dash'); }
  if (H.st === 'dash' || H.st === 'between') {
    const d = dist(P, B.me) || 1, k = clamp(d * N.at[2], N.at[0], N.at[1]) / d, x = P.x + (B.me.x - P.x) * k, z = P.z + (B.me.z - P.z) * k, l = Math.hypot(x - H.x, z - H.z), go = Math.min(l, N.dash * dt);
    if (B.help < 3 || (B.phase === 'wind' && B.windFor - B.pt > 0.25)) { if (l > 1e-4) { H.x += (x - H.x) / l * go; H.z += (z - H.z) / l * go; } }
    if (H.st === 'dash' && l < 0.15) { to(H, 'between'); B.say = null; line(B, 'whisk', 2); }
    const h = H.st === 'dash' ? Math.atan2(x - H.x, z - H.z) : Math.atan2(P.x - H.x, P.z - H.z); H.h += wrap(h - H.h) * Math.min(1, dt * 16);
  } else if (H.st === 'walk') {
    const [x, z, h] = H.goal, dx = x - H.x, dz = z - H.z, l = Math.hypot(dx, dz), go = Math.min(l, N.walk * dt); if (l > 0.02) { H.x += dx / l * go; H.z += dz / l * go; }
    H.h += wrap((l > 0.1 ? Math.atan2(dx, dz) : h) - H.h) * Math.min(1, dt * 9);
  } else if (H.st === 'down') { if (H.t > N.sit) to(H, 'crawl'); }
  else {
    const [x, z, h] = H.bench, dx = x - H.x, dz = z - H.z, l = Math.hypot(dx, dz);
    if (H.st === 'crawl') { if (l < N.crawl * dt + 0.02) { H.x = x; H.z = z; to(H, 'fix'); } else { H.x += dx / l * N.crawl * dt; H.z += dz / l * N.crawl * dt; H.h += wrap(Math.atan2(dx, dz) - H.h) * Math.min(1, dt * 6); if (B.phase !== 'go') apart(H, P, 0.7); } }
    else H.h += wrap((H.look > 0 ? Math.atan2(P.x - H.x, P.z - H.z) : h) - H.h) * Math.min(1, dt * 7);
  }
  H.vx = dt > 0 ? (H.x - was[0]) / dt : 0; H.vz = dt > 0 ? (H.z - was[1]) / dt : 0;
}
export function sendTo(B, goal) { B.handy.goal = goal; B.handy.bent = true; to(B.handy, 'walk'); }
const to = (H, st) => { H.st = st; H.t = 0; };
const backToWork = B => { const H = B.handy; [H.x, H.z, H.h] = H.bench; to(H, 'fix'); };


export const inReach = B => B.phase === 'stumble' && B.down <= 0 && dist(B.me, B.he) < T().swing.reach + T().swing.lunge;
export const needOf = B => (B.phase === 'tug' || B.phase === 'won' || B.phase === 'lost' || B.phase === 'goons' || B.won ? 0 : (needs(B)[B.got] || 0) - B.loose);
function hit(B) {
  const G = B.swing, F = T().swing;
  if (B.down > 0 || G.on) return;
  if (B.phase === 'tug') { tapMatch(B.match); B.tapped = 0; return; }
  if (B.phase === 'goons') { goonAct(B, F_); return; }
  if (G.t < F.again) return;
  if (inReach(B)) { goIn(B); return; }
  G.want = F.early;
  G.t = 0; put(B, 'whiff');
}
function goIn(B) {
  const G = B.swing, F = T().swing, d = dist(B.me, B.he);
  Object.assign(G, { on: true, t: 0, want: 0, x: B.me.x, z: B.me.z, secs: Math.max(F.least, (d - 0.9) / F.speed) });
  B.me.h = Math.atan2(B.he.x - B.me.x, B.he.z - B.me.z);
  put(B, 'lunge');
}
function lunge(B, dt) {
  const G = B.swing, P = B.he, b = B.me, k = Math.min(1, G.t / G.secs), d = Math.hypot(P.x - G.x, P.z - G.z) || 1, go = Math.max(0, d - 0.9) / d * k;
  B.pt -= dt;
  b.vx = (G.x + (P.x - G.x) * go - b.x) / dt; b.vz = (G.z + (P.z - G.z) * go - b.z) / dt;
  b.x = G.x + (P.x - G.x) * go; b.z = G.z + (P.z - G.z) * go; pen(b); b.h = Math.atan2(P.x - b.x, P.z - b.z);
  if (k >= 1) { G.on = false; take(B); }
}
function take(B) {
  const F = T(), P = B.he, b = B.me;
  B.swing.want = 0; B.swing.t = 0; B.glow = ''; B.loose++; B.stats.bonks++;
  b.h = Math.atan2(P.x - b.x, P.z - b.z);
  B.freeze = F.feel.freeze[1]; B.shake = F.feel.shake[1];
  const done = B.loose >= needs(B)[B.got];
  if (B.round === 3 && done) return tug(B);
  B.hop = F.prowl.hop[1];
  if (!done) { put(B, 'bonk'); set(B, 'rest', 1); return; }
  B.loose = 0; B.got++;
  put(B, 'take:' + ((B.round - 1) * 2 + B.got));
  if (B.got === 1) line(B, B.round === 1 ? 'thong1' : 'phone1', 0);
  if (B.got < needs(B).length) { set(B, 'rest', 1.2); return; }
  B.won = true; set(B, 'rest', 0.4);
}
const F_ = { put, line, hurt, pen, talking: B => talking(B) };
export function goonsAt(B, n = 0) { B.round = 2; B.got = 2; B.loose = 0; B.won = false; B.help = 4; B.handy.bent = true; startGoons(B, F_, true); Object.assign(B.goons, { wave: n - 1, st: 'gap', t: 9 }); }
export const sendHome = (B, dt) => goonsHome(B, dt, F_);
function nextRound(B) {
  if (B.round === 2 && B.phase !== 'goons') { B.won = false; B.queue = B.queue.filter(q => q.pri > 0); startGoons(B, F_); return; }
  B.won = false; B.round++; B.got = 0; B.loose = 0; B.n = 0;
  B.hp = Math.min(T().hp, B.hp + T().heal);
  set(B, 'break', T().round);
  B.queue = B.queue.filter(q => q.pri > 0);
  put(B, 'round:' + B.round);
  line(B, 'round' + B.round, 2);
}
function tug(B) {
  B.match = createMatch({ kind: 'toy', player: 'you', zoom: T().tug.zoom, rng: B.rand });
  set(B, 'tug'); put(B, 'tug');
  B.queue.length = 0; B.say = null;
  line(B, 'gown', 2); if (B.side === 'peanut') line(B, 'rope', 0);
}
function tugging(B, dt) {
  const M = B.match, P = B.he, b = B.me, F = T();
  B.tapped = (B.tapped ?? 9) + dt;
  const ev = stepMatch(M, dt);
  for (const e of ev) if (e !== 'tug:end' && e !== 'tug:grunt') put(B, e);
  const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, pull = (M.knot - (B.knot ?? M.knot)) * F.tug.drag;
  B.knot = M.knot;
  const g = (F.tug.gap - d) / 2 * Math.min(1, dt * 8);
  b.x += ux * (g + pull); b.z += uz * (g + pull); P.x += ux * (pull - g); P.z += uz * (pull - g);
  pen(b); pen(P); b.h = Math.atan2(-ux, -uz); P.h = Math.atan2(ux, uz);
  if (!M.over) return;
  B.knot = undefined;
  if (M.over === 'you') { B.got = 1; B.loose = 0; set(B, 'won'); B.freeze = F.feel.freeze[2]; B.shake = F.feel.shake[2]; B.queue.length = 0; B.say = null; put(B, 'won'); return; }
  B.match = null; B.loose = needs(B)[0] - F.tug.back; put(B, 'tug:lost');
  B.safe = 0; B.dodge.t = 9;
  set(B, 'rest', 1.3);
  hurt(B, 'tug');
  P.vx = -ux * 3; P.vz = -uz * 3;
}


export function stepFight(B, dt, input = {}) {
  B.ev.length = 0;
  const ix = Number.isFinite(input.x) ? input.x : 0, iz = Number.isFinite(input.z) ? input.z : 0;
  if (B.phase === 'won' || B.phase === 'lost') return;
  if (input.dodge) dodge(B, ix, iz);
  if (input.hit) hit(B);
  B.shake = Math.max(0, B.shake - dt);
  if (B.freeze > 0) { B.freeze -= dt; if (B.freeze > 0) return; dt = -B.freeze; B.freeze = 0; }
  const n = Math.max(1, Math.ceil(dt / STEP - 1e-9)), h = dt / n;
  for (let i = 0; i < n && B.phase !== 'won' && B.phase !== 'lost' && !(B.freeze > 0); i++) tick(B, h, ix, iz);
  handyman(B, dt);
}
function tick(B, dt, ix, iz) {
  const D = B.dodge, G = B.swing;
  B.t += dt; B.stats.t += dt; B.pt += dt; D.t += dt; G.t += dt;
  B.down = Math.max(0, B.down - dt); B.safe = Math.max(0, B.safe - dt);
  if (D.want && D.t >= (D.tired ? T().dodge.tired[2] : T().dodge.again)) dodge(B, ix, iz);
  if (G.on) { lunge(B, dt); return; }
  if (G.want > 0) { G.want -= dt; if (inReach(B)) { goIn(B); return; } }
  speak(B, dt);
  if (B.phase === 'tug') { tugging(B, dt); return; }
  if (B.phase === 'out') {
    if (B.pt < B.wait) return;
    const goons = B.goons.st !== '', got = B.got;
    B.hp = T().hp; B.got = 0; B.loose = 0; B.n = 0; B.down = 0; B.safe = 0; B.dodge.t = 9; B.won = false; B.say = null;
    placeFight(B); backToWork(B); if (B.help < 4) B.help = 0;
    put(B, 'again');
    if (goons) { B.got = got; startGoons(B, F_, true); } else set(B, 'rest', T().again);
    return;
  }
  you(B, dt, ix, iz);
  if (B.phase === 'goons') { if (stepGoons(B, dt, F_)) nextRound(B); return; }
  if (B.won && B.phase === 'rest' && B.pt >= B.wait && !talking(B)) { nextRound(B); return; }
  him(B, dt);
}
