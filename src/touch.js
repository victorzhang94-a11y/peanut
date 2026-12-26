import { TUNE } from './tune.js?v=f075809';
import { keep, fxSlot } from './react.js?v=f075809';
import { sceneryLayout } from './scenery.js?v=f075809';

export const KINDS = {
  wobble: 'touch:wobble', lamp: 'touch:lamp', plant: 'touch:plant', squash: 'touch:squash', hum: 'touch:hum', rattle: 'touch:rattle',
  curtain: 'touch:curtain', board: 'touch:board',
  washing: 'touch:washing', pegs: 'touch:pegs', leaves: 'touch:leaves', splash: 'touch:splash', pile: 'touch:pile', swing: 'touch:swing',
  drip: 'touch:drip',
};
const THINGS = {
  bed1_basket: 'wobble', emily_stool: 'wobble', entry_beanbag: 'squash', couch: 'squash', couch_chaise: 'squash', living_plant: 'plant',
  living_lamp: 'lamp', gym_ball: 'squash', bed3_plant: 'plant', bed2_beanbag: 'squash', emily_chair: 'wobble',
  dining_bench: 'wobble', fridge: 'hum', treat_jar: 'rattle', coffee_machine: 'rattle', study_sofa: 'squash', study_lamp: 'lamp',
  clothes_airer: 'washing', east_plant: 'plant', garden_plant_1: 'plant', garden_plant_2: 'plant', garden_plant_3: 'plant', pad_plant_1: 'plant',
  pad_plant_2: 'plant', pool_plant_n: 'plant', rear_planter: 'plant', outdoor_lounge: 'squash', loveseat: 'squash', dog_bed: 'squash',
  old_seat: 'wobble', yard_table: 'wobble',
  living_side_table: 'wobble', bed1_bedside: 'wobble', bed1_bed: 'squash', desk: 'wobble', dining_table: 'wobble',
};
const T = () => TUNE.touch;

const SPOTS = new WeakMap();
function places(world) {
  let out = SPOTS.get(world);
  if (out) return out;
  out = [];
  const indoor = (x, z) => world.indoor.some(id => { const r = world.rooms[id]; return x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]; });
  for (const t of world.things) {
    const kind = THINGS[t.id];
    if (!kind) continue;
    out.push({ id: t.id, kind, area: indoor(t.x, t.z) ? 'house' : 'yard', x: t.x, z: t.z, h: t.h,
      rect: [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2] });
  }
  const B = T().boards;
  for (const room in B) {
    const r = world.rooms[room];
    if (!r) continue;
    const x = r[0] + (r[2] - r[0]) * B[room][0], z = r[1] + (r[3] - r[1]) * B[room][1], q = T().boardR;
    out.push({ id: 'board:' + room, kind: 'board', area: 'house', x, z, h: 0, rect: [x - q, z - q, x + q, z + q] });
  }
  (world.windows || []).forEach((w, i) => {
    if (!T().curtains.some(c => c === w.place || c === w.place + ':' + w.side)) return;
    const r = world.rooms[w.place];
    if (!r) return;
    const along = w.side === 'front' || w.side === 'back', c = { front: r[1], back: r[3], left: r[0], right: r[2] }[w.side];
    const s0 = (along ? r[0] : r[1]) + w.at, s1 = s0 + w.width, into = w.side === 'front' || w.side === 'left' ? 1 : -1;
    const pw = Math.min(0.5, (s1 - s0) * 0.3), d = c + into * T().curtainOut;
    [[s0 - 0.12, s0 - 0.12 + pw], [s1 + 0.12 - pw, s1 + 0.12]].forEach(([a, b], j) => {
      const m = (a + b) / 2, x = along ? m : d, z = along ? d : m, hw = (b - a) / 2, q = 0.05;
      out.push({ id: `curtain:${i}:${j}`, kind: 'curtain', area: 'house', x, z, h: w.head ?? 2.2,
        rect: along ? [m - hw, d - q, m + hw, d + q] : [d - q, m - hw, d + q, m + hw] });
    });
  });
  const lay = sceneryLayout(world), sq = (x, z, q) => [x - q, z - q, x + q, z + q];
  ((lay.pit && lay.pit.swing && lay.pit.swing.seats) || []).forEach((q, k) => {
    out.push({ id: 'swing:' + k, kind: 'swing', area: 'park', x: q.x, z: q.z, h: lay.pit.swing.top, rect: sq(q.x, q.z, q.nest ? 0.45 : 0.23) });
  });
  if (lay.water) out.push({ id: 'fountain', kind: 'drip', area: 'park', x: lay.water[0], z: lay.water[1], h: 0.9, rect: sq(lay.water[0], lay.water[1], 0.14) });
  const P = T().piles;
  lay.beds.filter(b => b.kind === 'mulch').slice(0, P.n).forEach((b, k) => {
    const x = b.x + b.r * P.off, z = b.z;
    out.push({ id: 'pile:' + k, kind: 'pile', area: 'park', x, z, h: P.h, rect: sq(x, z, P.r) });
  });
  SPOTS.set(world, out);
  return out;
}

const LEAVES = new WeakMap();
export function leafAreas(world) {
  let out = LEAVES.get(world);
  if (out) return out;
  out = [];
  if (world.rooms.garden_bed) out.push({ rect: world.rooms.garden_bed });
  for (const t of world.things) if (t.kind === 'tree' && /^frangipani/.test(t.id)) out.push({ x: t.x, z: t.z, r: t.w / 2 });
  LEAVES.set(world, out);
  return out;
}
const inLeaves = (A, x, z) => A.some(a => a.rect ? x >= a.rect[0] && x <= a.rect[2] && z >= a.rect[1] && z <= a.rect[3] : Math.hypot(x - a.x, z - a.z) <= a.r);

export function createTouch(game) {
  if (!game.parkChaosOn) return null;
  const R = T().reach;
  const spots = places(game.world).map(p => ({ ...p, reach: R[p.kind] ?? R.thing, t: -1, k: 0, dir: 0, cool: 0, in: 0, gone: false, by: '' }));
  const S = { spots, puddles: [], at: [0, 0], last: [{ x: 0, z: 0, ok: false }, { x: 0, z: 0, ok: false }], hold: null, rides: {}, pegs: 0, leafT: 0, rustleT: 0,
    poked: [], fallen: [], dom: null };
  if (game.fx) for (const s of spots) if (s.kind === 'pile') layPile(game.fx, s);
  return S;
}

export const spotOf = (game, id) => (game.touch && game.touch.spots.find(s => s.id === id)) || null;

export function addPuddle(game, x, z, r) {
  if (!game.touch) return null;
  const p = { x, z, r };
  game.touch.puddles.push(p);
  return p;
}

const off = (q, x, z) => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3]));

const BODIES = [null, null];
export function stepTouch(game, dt) {
  const S = game.touch;
  if (!S || !(dt > 0)) return;
  const C = T(), bodies = BODIES;
  S.poked.length = 0;
  bodies[0] = game.dog; bodies[1] = game.owner;
  for (const s of S.spots) {
    if (s.t >= 0 && (s.t += dt) > (C.dur[s.kind] ?? C.dur.thing)) s.t = -1;
    if (s.cool > 0) s.cool = Math.max(0, s.cool - dt);
  }
  for (let i = 0; i < 2; i++) {
    const b = bodies[i], L = S.last[i], bit = 1 << i;
    if (!b) continue;
    const dx = b.x - L.x, dz = b.z - L.z, moved = Math.hypot(dx, dz), jump = !L.ok || moved / dt > C.jump;
    const v = jump ? 0 : moved / dt;
    L.x = b.x; L.z = b.z; L.ok = true;
    const hard = v >= C.run || (i === 0 && !!b.sprinting);
    for (const s of S.spots) {
      const inside = off(s.rect, b.x, b.z) <= s.reach;
      if (inside && !(s.in & bit) && v >= C.slow && s.t < 0 && s.cool <= 0 && !s.gone && up(game, s)) poke(game, S, s, hard ? C.hard : 1, Math.atan2(dx, dz), i ? 'you' : 'her');
      s.in = inside ? s.in | bit : s.in & ~bit;
    }
    for (const p of S.puddles) {
      const inside = Math.hypot(b.x - p.x, b.z - p.z) <= p.r + C.splash.reach, was = (p.in || 0) & bit;
      if (inside && !was && v >= C.slow && !(p.cool > 0)) { splash(game, b, hard); p.cool = C.splash.cool; S.at[0] = p.x; S.at[1] = p.z; game.events.push('touch:splash'); }
      p.in = inside ? (p.in || 0) | bit : (p.in || 0) & ~bit;
    }
    if (i === 0 && hard && game.fx && inLeaves(leafAreas(game.world), b.x, b.z)) leaves(game, S, b, dx, dz, dt);
  }
  for (const p of S.puddles) if (p.cool > 0) p.cool = Math.max(0, p.cool - dt);
  S.rustleT = Math.max(0, S.rustleT - dt);
  if (S.hold) { const s = spotOf(game, S.hold); if (s) { s.t = C.holdAt; s.k = C.hard; } }
}

function up(game, s) {
  if (s.kind === 'swing') return !game.touch.rides[s.id];
  if (s.kind !== 'washing') return true;
  const C = game.asPeanut && game.asPeanut.chaos, w = C && C.wrecks.find(q => q.id === 'airer');
  return !(w && w.done);
}

export function pokeSpot(game, s, k, dir, by) {
  if (!game.touch || !s || s.gone) return null;
  poke(game, game.touch, s, k, dir, by);
  return s;
}

function poke(game, S, s, k, dir, by) {
  s.t = 0; s.k = k; s.dir = dir; s.cool = T().coolOf[s.kind] ?? T().cool; s.by = by;
  S.poked.push(s);
  S.at[0] = s.x; S.at[1] = s.z;
  say(game.events, s.kind);
  const fx = game.fx;
  if (!fx) return;
  if (s.kind === 'washing' && S.pegs < T().pegs.most) pegs(game, S, s, dir);
  else if (s.kind === 'pile') burst(game, S, s, dir);
  else if (s.kind === 'drip') drips(fx, s);
}

function pegs(game, S, s, dir) {
  const P = T().pegs, n = Math.min(P.each, P.most - S.pegs);
  for (let i = 0; i < n; i++) {
    const x = s.x + (i - (n - 1) / 2) * P.apart, z = s.z, q = keep(game.fx, 'bits', x, z), a = dir + (i ? 0.5 : -0.5);
    Object.assign(q, { on: true, x, z, vx: Math.sin(a) * P.speed, vz: Math.cos(a) * P.speed, a: i * 1.7, va: i ? 5 : -5, k: i, peg: true, what: '' });
  }
  S.pegs += n;
  game.events.push('touch:pegs');
}

const LEAF_SPREAD = 2.4;
function leaves(game, S, b, dx, dz, dt) {
  const L = T().leaves;
  if ((S.leafT -= dt) > 0) return;
  S.leafT = L.every;
  const back = Math.atan2(-dx, -dz);
  for (let i = 0; i < L.n; i++) {
    const g = fxSlot(game.fx, 'grains'), k = game.fx.n.grains, a = back + ((k * 0.618) % 1 - 0.5) * LEAF_SPREAD;
    const v = L.speed[0] + (L.speed[1] - L.speed[0]) * ((k * 0.381) % 1);
    Object.assign(g, { on: true, fleck: true, leaf: true, soil: false, grass: false, x: b.x, y: 0.06, z: b.z,
      vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: L.up[0] + (L.up[1] - L.up[0]) * ((k * 0.7548) % 1) });
  }
  if (S.rustleT <= 0) { S.rustleT = L.cool; S.at[0] = b.x; S.at[1] = b.z; game.events.push('touch:leaves'); }
}

function layPile(fx, s) {
  const q = fx.piles.find(p => p.on && p.leaf && Math.hypot(p.x - s.x, p.z - s.z) < 0.01) || keep(fx, 'piles', s.x, s.z);
  Object.assign(q, { on: true, x: s.x, z: s.z, h: T().piles.h, soil: false, leaf: true });
}
export function burst(game, S, s, dir) {
  s.gone = true;
  for (const q of game.fx.piles) if (q.on && q.leaf && Math.hypot(q.x - s.x, q.z - s.z) < 0.01) q.on = false;
  const P = T().piles;
  for (let i = 0; i < P.burst; i++) {
    const g = fxSlot(game.fx, 'grains'), a = dir + (i / P.burst - 0.5) * 2 * Math.PI * 0.8, v = P.speed[0] + (P.speed[1] - P.speed[0]) * ((i * 0.381) % 1);
    Object.assign(g, { on: true, fleck: true, leaf: true, soil: false, grass: false, x: s.x, y: P.h, z: s.z,
      vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: P.up[0] + (P.up[1] - P.up[0]) * ((i * 0.7548) % 1) });
  }
}

function drips(fx, s) {
  for (let i = 0; i < T().drip.n; i++) {
    const w = fxSlot(fx, 'wets');
    Object.assign(w, { on: true, x: s.x + (i - 0.5) * 0.12, z: s.z + 0.16, a: i * 1.3, r: 0.35, t: 0, lie: false });
  }
}

function splash(game, b, hard) {
  if (!game.fx) return;
  const P = T().splash, n = hard ? P.n + 2 : P.n;
  for (let i = 0; i < n; i++) {
    const w = fxSlot(game.fx, 'wets'), a = i / n * 2 * Math.PI, r = P.r * (0.6 + 0.4 * ((i * 3) % 5) / 5) * (hard ? 1.3 : 1);
    Object.assign(w, { on: true, x: b.x + Math.sin(a) * r, z: b.z + Math.cos(a) * r, a: i * 1.7, r: 0.4 + 0.15 * (i % 3), t: 0, lie: false });
  }
}
function say(ev, kind) {
  switch (kind) {
    case 'wobble': ev.push('touch:wobble'); break;
    case 'lamp': ev.push('touch:lamp'); break;
    case 'plant': ev.push('touch:plant'); break;
    case 'squash': ev.push('touch:squash'); break;
    case 'hum': ev.push('touch:hum'); break;
    case 'rattle': ev.push('touch:rattle'); break;
    case 'curtain': ev.push('touch:curtain'); break;
    case 'board': ev.push('touch:board'); break;
    case 'washing': ev.push('touch:washing'); break;
    case 'pile': ev.push('touch:pile'); break;
    case 'swing': ev.push('touch:swing'); break;
    case 'drip': ev.push('touch:drip'); break;
    default: break;
  }
}

export function touchHook(game, id) {
  const S = game.touch, s = id && spotOf(game, id);
  if (!S || !s) return;
  S.hold = s.id;
  const d = game.dog, r = s.rect, x = r[2] + 0.35, z = (r[1] + r[3]) / 2;
  Object.assign(d, { x, z, vx: 0, vz: 0, path: null, target: null, heading: -Math.PI / 2 });
  s.dir = -Math.PI / 2;
  if (s.area !== 'house') Object.assign(game.owner, { x: x + 0.4, z: z - 2.2, vx: 0, vz: 0, path: null, target: null });
}
