import { TUNE } from './tune.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { openCell } from './route.js?v=dc17f8a';
import { inRect } from './geom.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { KINDS as TOUCH } from './touch.js?v=dc17f8a';

export const KINDS = {
  ball: { areas: ['living', 'bed2', 'rear_yard', 'alfresco', 'front_yard'], tear: null },
  box: { areas: ['living', 'office', 'dining', 'alfresco', 'rear_yard'], tear: 'box' },
  pillow: { areas: ['living', 'bed1', 'bed2', 'bed3'], tear: null },
  slipper: { areas: ['bed1', 'bed3', 'entry', 'living'], tear: null },
  bottle: { areas: ['dining', 'kitchen', 'alfresco', 'rear_yard', 'pool_pad'], tear: 'label' },
};
const YARDS = ['alfresco', 'east_strip', 'front_yard', 'garden_bed', 'pool_pad', 'pool_path', 'rear_yard', 'side_path', 'turf'];
const T = () => TUNE.toys;
const K = kind => TUNE.toys.kinds[kind];

const AREA = new WeakMap();
function areaOf(world) {
  let out = AREA.get(world);
  if (!out) { out = [...world.indoor, ...YARDS].map(id => world.rooms[id]).filter(Boolean); AREA.set(world, out); }
  return out;
}
const inArea = (world, x, z) => areaOf(world).some(r => inRect(x, z, r));
const UNDER = new WeakMap(), OVER = new Set(['mat', 'tree', 'steps']);
function underOf(world) {
  let out = UNDER.get(world);
  if (!out) { out = world.things.filter(t => !t.solid && !OVER.has(t.kind)).map(t => [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2]); UNDER.set(world, out); }
  return out;
}
const under = (world, x, z) => underOf(world).some(r => inRect(x, z, r));
const free = (game, x, z) => inArea(game.world, x, z) && (!game.grid || openCell(game.grid, x, z)) && !under(game.world, x, z);

const shuffled = (list, rand) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
function clearAt(grid, x, z) {
  if (!grid) return true;
  const c = T().clear;
  return openCell(grid, x, z) && openCell(grid, x - c, z) && openCell(grid, x + c, z) && openCell(grid, x, z - c) && openCell(grid, x, z + c);
}

export function toysPick(date, world, grid) {
  const C = T(), rand = dateRand(date, 'toys'), out = [];
  for (const kind of shuffled(Object.keys(KINDS), rand).slice(0, C.most)) {
    const areas = KINDS[kind].areas;
    for (let t = 0; t < C.tries; t++) {
      const r = world.rooms[areas[Math.floor(rand() * areas.length) % areas.length]], k = C.inset;
      const x = r[0] + k + rand() * Math.max(0, r[2] - r[0] - 2 * k), z = r[1] + k + rand() * Math.max(0, r[3] - r[1] - 2 * k);
      if (!clearAt(grid, x, z) || under(world, x, z) || out.some(q => Math.hypot(q.x - x, q.z - z) < C.apart)) continue;
      out.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, a: Math.round(rand() * 2 * Math.PI * 100) / 100 });
      break;
    }
  }
  return out;
}

function make(p) {
  return { toy: true, id: p.kind, kind: p.kind, what: 'toy:' + p.kind, on: true, home: [p.x, p.z], x: p.x, y: 0, z: p.z, vx: 0, vy: 0, vz: 0,
    a: p.a, roll: 0, ra: p.a, tip: 0, tipTo: 0, flip: 0, flipTo: 0, squash: 0, state: 'lying', torn: false,
    label: p.kind === 'bottle' ? { on: false, what: 'toy:label', x: p.x, z: p.z, off: false } : null,
    in: 0, cool: 0, bumpT: 0, shook: false, knock: null, astray: null };
}

export function createToys(game) {
  if (!game.parkChaosOn) return null;
  const d = game.dog;
  if (d && d.carry === 'toy') { d.carry = null; d.carryId = null; }
  return { list: toysPick(game.date, game.world, game.grid).map(make), at: [0, 0], last: [{ x: 0, z: 0, ok: false }, { x: 0, z: 0, ok: false }],
    stillT: 0, hold: null };
}

const carried = (game, S) => S.list.find(q => q.state === 'carried') || null;
const sound = (game, S, q, e) => { S.at[0] = q.x; S.at[1] = q.z; game.events.push(e); };
export function herNose(d) {
  const k = T().ahead;
  return [d.x + Math.sin(d.heading || 0) * k, d.z + Math.cos(d.heading || 0) * k];
}

const BODIES = [null, null];
export function stepToys(game, dt) {
  const S = game.toys;
  if (!S || !(dt > 0)) return;
  const C = T();
  BODIES[0] = game.dog; BODIES[1] = game.owner;
  for (const q of S.list) { if (q.cool > 0) q.cool = Math.max(0, q.cool - dt); if (q.bumpT > 0) q.bumpT = Math.max(0, q.bumpT - dt); }
  for (let i = 0; i < 2; i++) {
    const b = BODIES[i], L = S.last[i], bit = 1 << i;
    if (!b) continue;
    const dx = b.x - L.x, dz = b.z - L.z, moved = Math.hypot(dx, dz), jump = !L.ok || moved / dt > C.jump, v = jump ? 0 : moved / dt;
    L.x = b.x; L.z = b.z; L.ok = true;
    if (i === 0) held(game, S, v, dt);
    const hard = v >= C.run || (i === 0 && !!b.sprinting);
    for (const q of S.list) {
      if (q.state !== 'lying') { q.in &= ~bit; continue; }
      const gx = q.x - b.x, gz = q.z - b.z, g = Math.hypot(gx, gz), reach = (b.r || 0.2) + K(q.kind).r, inside = g < reach;
      if (inside && v >= C.slow && gx * dx + gz * dz > 0) push(game, S, q, b, g > 1e-6 ? gx / g : dx / moved, g > 1e-6 ? gz / g : dz / moved,
        dx / moved, dz / moved, v, hard, reach, !(q.in & bit));
      q.in = inside ? q.in | bit : q.in & ~bit;
    }
  }
  for (const q of S.list) if (q.state === 'lying') move(game, S, q, dt);
  tidied(game, S);
  if (S.hold) pose(S);
}

function push(game, S, q, b, nx, nz, ux, uz, v, hard, reach, fresh) {
  const k = K(q.kind), px0 = nx + ux, pz0 = nz + uz, l = Math.hypot(px0, pz0) || 1, px = px0 / l, pz = pz0 / l;
  const s = Math.min(T().fast, v * k.push * (hard ? k.hard : 1)), along = q.vx * px + q.vz * pz;
  if (along < s) { q.vx += px * (s - along); q.vz += pz * (s - along); }
  const ox = b.x + nx * reach, oz = b.z + nz * reach;
  if (free(game, ox, oz)) { q.x = ox; q.z = oz; }
  if (!fresh || q.cool > 0) return;
  q.cool = T().cool;
  switch (q.kind) {
    case 'ball': q.vy = Math.max(q.vy, k.hop * (hard ? 1 : k.soft)); sound(game, S, q, 'toy:roll'); break;
    case 'box':
      if (hard) { if (!(q.tipTo > 0)) q.a = Math.atan2(px, pz); q.tipTo = q.tipTo > 0 ? 0 : Math.PI / 2; sound(game, S, q, 'toy:tip'); }
      else sound(game, S, q, 'toy:slide');
      break;
    case 'pillow': q.squash = hard ? 1 : k.soft; sound(game, S, q, 'toy:squash'); break;
    case 'slipper': q.flipTo += Math.PI; q.vy = Math.max(q.vy, k.hop * (hard ? 1 : k.soft)); sound(game, S, q, 'toy:flip'); break;
    case 'bottle': sound(game, S, q, 'toy:crinkle'); break;
    default: break;
  }
}

function move(game, S, q, dt) {
  const C = T(), k = K(q.kind);
  if (q.y > 0 || q.vy > 0) {
    q.vy -= C.gravity * dt; q.y += q.vy * dt;
    if (q.y <= 0) {
      q.y = 0;
      if (q.vy < -C.landV && k.bounce > 0) { q.vy = -q.vy * k.bounce; if (q.bumpT <= 0) { q.bumpT = C.bumpRest; sound(game, S, q, 'toy:bounce'); } }
      else q.vy = 0;
    }
  }
  let sp = Math.hypot(q.vx, q.vz);
  if (sp > 0) {
    const nx = q.x + q.vx * dt, nz = q.z + q.vz * dt;
    if (free(game, nx, q.z)) q.x = nx; else wall(game, S, q, 'x', k);
    if (free(game, q.x, nz)) q.z = nz; else wall(game, S, q, 'z', k);
    if (q.y <= 0) { const f = Math.exp(-k.fric * dt); q.vx *= f; q.vz *= f; }
    sp = Math.hypot(q.vx, q.vz);
    if (sp < C.stop && q.y <= 0) { q.vx = 0; q.vz = 0; }
    if (q.kind === 'ball') { if (sp > 0.05) q.ra = Math.atan2(q.vx, q.vz); q.roll += sp / k.r * dt; }
    else if (q.kind === 'bottle') q.roll += (q.vx * Math.sin(q.a) + q.vz * Math.cos(q.a)) / k.r * dt;
    knocks(game, S, q, sp);
  }
  const e = Math.min(1, dt * C.ease);
  q.tip += (q.tipTo - q.tip) * e; q.flip += (q.flipTo - q.flip) * e;
  q.squash = q.squash > 1e-3 ? q.squash * Math.exp(-C.unsquash * dt) : 0;
  if (q.astray) { q.astray.x = q.x; q.astray.z = q.z; }
}
function wall(game, S, q, axis, k) {
  const v = axis === 'x' ? q.vx : q.vz, back = -v * k.wall;
  if (axis === 'x') q.vx = back; else q.vz = back;
  if (k.wall > 0 && Math.abs(v) > T().bumpV && q.bumpT <= 0) { q.bumpT = T().bumpRest; sound(game, S, q, 'toy:bounce'); }
}

function knocks(game, S, q, sp) {
  const H = game.touch;
  if (!H) return;
  const C = T();
  let now = null;
  for (const s of H.spots) {
    if (!C.knocks.includes(s.kind) || s.area === 'park') continue;
    const r = s.rect, gap = Math.hypot(Math.max(r[0] - q.x, 0, q.x - r[2]), Math.max(r[1] - q.z, 0, q.z - r[3]));
    if (gap <= K(q.kind).r + C.knockReach) { now = s; break; }
  }
  if (now && now !== q.knock && sp >= C.knockV && now.t < 0 && !(now.cool > 0) && !now.gone) {
    now.t = 0; now.k = 1; now.dir = Math.atan2(q.vx, q.vz); now.cool = TUNE.touch.coolOf[now.kind] ?? TUNE.touch.cool;
    H.at[0] = now.x; H.at[1] = now.z;
    game.events.push(TOUCH[now.kind]);
    if (Array.isArray(H.poked)) { now.by = 'toy'; H.poked.push(now); }
  }
  q.knock = now;
}


function held(game, S, v, dt) {
  const q = carried(game, S), d = game.dog;
  if (!q) { S.stillT = 0; return; }
  if (d.carry !== 'toy' || d.carryId !== q.id) { lay(game, S, q); return; }
  if (!inArea(game.world, d.x, d.z)) { d.carry = null; d.carryId = null; goHome(q); return; }
  [q.x, q.z] = herNose(d);
  if (v >= T().slow) { S.stillT = 0; q.shook = false; return; }
  const H = T().shake, busy = d.cue && d.cue.kind && d.cue.t < d.cue.dur;
  if ((S.stillT += dt) >= H.after && !q.shook && !busy && !d.frenzy) {
    q.shook = true;
    cue(d, 'shred', H.for);
    sound(game, S, q, 'toy:shake');
  }
}

function lay(game, S, q) {
  const d = game.dog, C = T();
  let [x, z] = herNose(d);
  if (!free(game, x, z)) { x = d.x; z = d.z; }
  if (!inArea(game.world, x, z)) { goHome(q); return; }
  Object.assign(q, { state: 'lying', x, z, y: C.dropY, vy: 0, vx: Math.sin(d.heading || 0) * C.dropV, vz: Math.cos(d.heading || 0) * C.dropV,
    a: (d.heading || 0) + Math.PI / 2, in: 3, shook: false });
  S.stillT = 0;
  if (q.astray || (!q.torn && Math.hypot(x - q.home[0], z - q.home[1]) >= C.astray)) left(game, q, q, q.home);
}

function goHome(q) {
  Object.assign(q, { state: 'lying', x: q.home[0], z: q.home[1], y: 0, vx: 0, vy: 0, vz: 0, tip: 0, tipTo: 0, in: 0 });
}

function fallenOf(game) {
  const H = game.touch;
  return H ? (Array.isArray(H.fallen) ? H.fallen : (H.fallen = [])) : null;
}
function left(game, q, bit, home) {
  const F = fallenOf(game);
  if (!F) return;
  const was = F.find(f => f.bit === bit);
  if (was) { was.x = bit.x; was.z = bit.z; return; }
  const f = { what: bit.what, x: bit.x, z: bit.z, from: 'toys', t: 0, bit, kept: true, home: home ? [home[0], home[1]] : null };
  F.push(f);
  if (bit === q) q.astray = f;
}
function unleft(game, bit) {
  const F = game.touch && game.touch.fallen, i = F ? F.findIndex(f => f.bit === bit) : -1;
  if (i >= 0) F.splice(i, 1);
  if (bit.toy) bit.astray = null;
}
function tidied(game, S) {
  const F = game.touch && game.touch.fallen;
  if (!F) return;
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i];
    if (f.from !== 'toys' || !f.tidied) continue;
    F.splice(i, 1);
    const b = f.bit;
    if (b.toy) { b.astray = null; if (b.torn) { b.state = 'gone'; b.on = false; } else goHome(b); }
    else b.on = false;
  }
}

export function toyContext(game, P) {
  const S = game.toys, d = game.dog;
  if (!S) return null;
  if (d.carry === 'toy') {
    const q = carried(game, S);
    if (q && canTear(q)) { P.chaosAt = q; return 'pChew'; }
    return null;
  }
  if (d.carry || P.carry || d.frenzy) return null;
  let best = null, bd = T().grab;
  for (const q of S.list) {
    if (q.state !== 'lying') continue;
    const g = Math.hypot(q.x - d.x, q.z - d.z);
    if (g <= bd) { bd = g; best = q; }
  }
  if (!best) return null;
  P.chaosAt = best;
  return 'pGrab';
}
const canTear = q => (KINDS[q.kind].tear === 'box' && !q.torn) || (KINDS[q.kind].tear === 'label' && !q.label.off);

export function toyAct(game, P, key) {
  const S = game.toys, d = game.dog;
  if (!S) return false;
  if (key === 'pGrab' && P.chaosAt && P.chaosAt.toy && P.chaosAt.state === 'lying' && !d.carry && !P.carry) {
    const q = P.chaosAt;
    Object.assign(q, { state: 'carried', vx: 0, vy: 0, vz: 0, y: 0, tip: 0, tipTo: 0, shook: false });
    if (!q.torn) unleft(game, q);
    d.carry = 'toy'; d.carryId = q.id;
    S.stillT = 0;
    P.ev.push('grabbed');
    return true;
  }
  if (key === 'pChew' && d.carry === 'toy') {
    const q = carried(game, S);
    if (!q || !canTear(q)) return false;
    cue(d, 'shred', T().tearFor);
    S.at[0] = q.x; S.at[1] = q.z;
    P.ev.push('toy:tear');
    if (q.kind === 'box') {
      q.torn = true;
      d.carry = null; d.carryId = null;
      lay(game, S, q);
      left(game, q, q, null);
    } else {
      const L = q.label, [x, z] = herNose(d), a = (d.heading || 0) + Math.PI / 2;
      Object.assign(L, { on: true, off: true, x: x + Math.cos(a) * T().labelOut, z: z - Math.sin(a) * T().labelOut });
      left(game, q, L, null);
    }
    return true;
  }
  return false;
}


export function toyHook(game, spec) {
  const S = game.toys;
  if (!S || !spec) return;
  const [kind, how] = String(spec).split(':');
  if (!KINDS[kind]) return;
  let q = S.list.find(t => t.kind === kind);
  for (let k = 1; !q && k < 400; k++) {
    const p = toysPick(game.date + k, game.world, game.grid).find(t => t.kind === kind);
    if (p) { q = make(p); S.list.push(q); }
  }
  if (!q) return;
  const P = game.asPeanut, who = P ? game.dog : game.owner, back = 1.2;
  let best = null;
  for (let i = 0; i < 16 && !best; i++) {
    const a = i * Math.PI / 8, x = q.x + Math.sin(a) * back, z = q.z + Math.cos(a) * back;
    if (!game.grid || openCell(game.grid, x, z)) best = [x, z, a];
  }
  if (!best) return;
  Object.assign(who, { x: best[0], z: best[1], vx: 0, vz: 0, heading: best[2] + Math.PI, path: null, target: null });
  if (!P) Object.assign(who, { inBed: false, couch: false });
  S.last.forEach(L => { L.ok = false; });
  if (how === 'carried' && P) { P.chaosAt = q; toyAct(game, P, 'pGrab'); [q.x, q.z] = herNose(game.dog); return; }
  if (how === 'torn') {
    q.torn = q.kind === 'box';
    if (q.label) Object.assign(q.label, { on: true, off: true, x: q.x + 0.25, z: q.z + 0.1 });
    return;
  }
  S.hold = { q, how };
  pose(S);
}
function pose(S) {
  const { q, how } = S.hold;
  if (how === 'tipped') { q.tip = q.tipTo = Math.PI / 2; }
  if (how === 'flipped') { q.flip = q.flipTo = Math.PI; }
  if (how === 'squash') q.squash = 0.8;
}
