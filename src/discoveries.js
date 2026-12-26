import { dateRand } from './parkwalk.js?v=dc17f8a';
import { youThink } from './ownerday.js?v=dc17f8a';
import { openCell } from './route.js?v=dc17f8a';
import { inRect } from './geom.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { YOU, HER } from './discoverwords.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

export const KINDS = {
  coin: { areas: ['house', 'street'], her: 'sniff' },
  dino: { areas: ['house'], her: 'carry' },
  hairtie: { areas: ['house'], her: 'carry' },
  snail: { areas: ['yard', 'park'], her: 'sniff' },
  worm: { areas: ['yard', 'park'], her: 'dig' },
  feather: { areas: ['yard', 'street', 'park'], her: 'carry' },
  nest: { areas: ['park'], her: 'sniff' },
  pinecone: { areas: ['street', 'park'], her: 'carry' },
  mushroom: { areas: ['yard', 'park'], her: 'sniff' },
  beetle: { areas: ['yard', 'street', 'park'], her: 'sniff' },
};
export const AREAS = ['house', 'yard', 'street', 'park'];
const HOUSE = ['living', 'dining', 'bed1', 'bed2', 'bed3', 'office', 'entry'];
const YARDS = ['rear_yard', 'turf', 'pool_pad', 'east_strip', 'front_yard', 'garden_bed'];
const FREE = new Set(['roam', 'follow', 'loose']);
const BUSY = new Set(['snooze', 'grab', 'hop', 'perch', 'crash', 'clipped', 'proll']);

const shuffled = (list, rand) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const pickOf = (list, rand) => list[Math.floor(rand() * list.length) % list.length];
function clearAt(grid, x, z) {
  if (!grid) return true;
  const c = TUNE.discover.clear;
  return openCell(grid, x, z) && openCell(grid, x - c, z) && openCell(grid, x + c, z) && openCell(grid, x, z - c) && openCell(grid, x, z + c);
}
const inRoom = (r, rand, k) => [r[0] + k + rand() * Math.max(0, r[2] - r[0] - 2 * k), r[1] + k + rand() * Math.max(0, r[3] - r[1] - 2 * k)];

function tryIn(area, kind, rand, world, lay) {
  const D = TUNE.discover;
  if (area === 'house') {
    const c = world.things.find(t => t.id === 'couch');
    if (kind === 'coin' && c) {
      const turned = c.rot % 180 !== 0, w = turned ? c.d : c.w, d = turned ? c.w : c.d, s = rand() < 0.5 ? -1 : 1, along = (rand() - 0.5) * w * 0.7;
      const out = d / 2 + D.peek;
      return turned ? [c.x + s * out, c.z + along] : [c.x + along, c.z + s * out];
    }
    return inRoom(world.rooms[pickOf(HOUSE, rand)], rand, D.inset);
  }
  if (area === 'yard') return inRoom(world.rooms[pickOf(YARDS, rand)], rand, D.inset * 0.5);
  if (area === 'street') {
    const gate = world.doors.find(q => q.id === 'gate'), f = world.street.footpath, gx = gate ? (gate.a + gate.b) / 2 : (f[0] + f[2]) / 2;
    return [gx + (rand() * 2 - 1) * D.near, f[1] + 0.3 + rand() * Math.max(0, f[3] - f[1] - 0.6)];
  }
  const path = lay && lay.path, park = world.street.park;
  if (!path || path.length < 2) return null;
  const i = Math.floor(rand() * (path.length - 1)) % (path.length - 1), u = rand(), [ax, az] = path[i], [bx, bz] = path[i + 1];
  const px = ax + (bx - ax) * u, pz = az + (bz - az) * u;
  if (!inRect(px, pz, park)) return null;
  if (kind === 'nest') {
    let best = null, bd = D.tree;
    for (const t of lay.trees || []) { const g = Math.hypot(t.x - px, t.z - pz); if (g < bd && inRect(t.x, t.z, park)) { bd = g; best = t; } }
    if (!best) return null;
    const l = bd || 1, r = best.trunk + D.nestOut;
    const x = best.x + (px - best.x) / l * r, z = best.z + (pz - best.z) / l * r;
    return inRect(x, z, park) ? [x, z] : null;
  }
  const a = rand() * 2 * Math.PI, r = D.off[0] + rand() * (D.off[1] - D.off[0]), x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r;
  return inRect(x, z, park) ? [x, z] : null;
}

export function discoverPick(date, world, lay, grid) {
  const D = TUNE.discover, rand = dateRand(date, 'discover');
  const n = D.most[0] + Math.floor(rand() * (D.most[1] - D.most[0] + 1));
  const areas = [];
  while (areas.length < n) areas.push(...shuffled(AREAS, rand));
  const out = [], used = new Set();
  for (const want of areas.slice(0, n)) {
    for (const area of [want, ...AREAS.filter(q => q !== want)]) {
      const kinds = Object.keys(KINDS).filter(k => KINDS[k].areas.includes(area) && !used.has(k));
      if (!kinds.length) continue;
      const kind = pickOf(kinds, rand), at = spotIn(area, kind, rand, world, lay, grid, out);
      if (!at) continue;
      used.add(kind);
      out.push({ kind, area, x: Math.round(at[0] * 100) / 100, z: Math.round(at[1] * 100) / 100, a: Math.round(rand() * 2 * Math.PI * 100) / 100 });
      break;
    }
  }
  return out;
}

function spotIn(area, kind, rand, world, lay, grid, out) {
  const D = TUNE.discover, c = world.things.find(t => t.id === 'couch');
  for (let t = 0; t < D.tries; t++) {
    const at = tryIn(area, kind, rand, world, lay);
    if (!at) continue;
    const [x, z] = at;
    let [cx, cz] = at;
    if (area === 'house' && kind === 'coin' && c) {
      if (c.rot % 180) cx = x + Math.sign(x - c.x) * D.stand; else cz = z + Math.sign(z - c.z) * D.stand;
    }
    if (!clearAt(grid, cx, cz) || out.some(q => Math.hypot(q.x - x, q.z - z) < D.apart)) continue;
    return [x, z];
  }
  return null;
}

export function createDiscover(game) {
  if (!game.parkChaosOn || !game.daily) return null;
  const list = discoverPick(game.date, game.world, game.lay, game.grid).map(p => ({ ...p, state: 'lying', nosed: false }));
  return { list, carry: null, restT: 0 };
}

export function herNose(d) {
  const k = TUNE.discover.ahead;
  return [d.x + Math.sin(d.heading || 0) * k, d.z + Math.cos(d.heading || 0) * k];
}
const noseGap = (d, f) => { const [x, z] = herNose(d); return Math.hypot(x - f.x, z - f.z); };

function drop(game, D) {
  const c = D.carry;
  if (!c) return;
  const [x, z] = herNose(game.dog);
  Object.assign(c.f, { x, z, state: 'found' });
  D.carry = null;
}

export function stepDiscover(game, dt, from = 0) {
  const D = game.discover;
  if (!D) return;
  const d = game.dog, o = game.owner, P = game.asPeanut, ev = game.events, R = TUNE.discover;
  for (let i = from; i < ev.length; i++) if (ev[i] === 'retry' || ev[i] === 'skip') drop(game, D);
  if (D.carry && ((D.carry.t -= dt) <= 0 || d.frenzy || (P && P.carry))) drop(game, D);
  if (D.restT > 0) D.restT = Math.max(0, D.restT - dt);
  if (game.day && game.day.ended) return;
  for (const f of D.list) {
    if (f.state !== 'lying') continue;
    if (P) {
      const cued = d.cue && d.cue.kind && d.cue.t < d.cue.dur;
      if (D.restT > 0 || cued || d.frenzy || BUSY.has(d.state) || (P.brain && P.brain.wriggle) || noseGap(d, f) > R.nose) continue;
      herFind(game, P, D, f);
      return;
    }
    if (!o.inBed && Math.hypot(o.x - f.x, o.z - f.z) <= R.reach) {
      f.state = 'found';
      ev.push('discover:spot');
      youThink(game, YOU[f.kind]);
      return;
    }
    if (!f.nosed && !d.frenzy && FREE.has(d.state) && noseGap(d, f) <= R.nose) {
      f.nosed = true;
      noseAt(d, f, R.noseFor);
      ev.push('discover:nose');
    }
  }
}

function noseAt(d, f, secs) {
  cue(d, 'stare', secs);
  d.cue.how = 'lost'; d.cue.lx = f.x; d.cue.lz = f.z;
}

function herFind(game, P, D, f) {
  const d = game.dog, R = TUNE.discover;
  const nosed = !!(P.senses && P.senses.k > 0);
  let how = nosed ? 'carry' : KINDS[f.kind].her;
  if (how === 'carry' && (P.carry || d.carry || D.carry)) how = nosed ? KINDS[f.kind].her : 'sniff';
  if (how === 'sniff') { noseAt(d, f, R.sniffFor); f.state = 'found'; }
  else if (how === 'dig') { cue(d, 'dig', R.digFor); f.state = 'found'; }
  else {
    cue(d, 'strut', R.carryFor); d.cue.how = 'prance'; f.state = 'carried'; D.carry = { f, t: nosed ? TUNE.senses.carryFor : R.carryFor };
    if (nosed && P.ev) P.ev.push('sniff:got');
  }
  game.events.push('discover:' + how);
  D.restT = R.rest;
  if (!game.thought) {
    game.thought = { text: HER[f.kind], t: TUNE.asPeanut.thoughts.for, pop: true };
    if (P.ev) P.ev.push('thought');
  }
}

export function discoverHook(game, spec) {
  const D = game.discover;
  if (!D || !spec) return;
  const [kind, found] = String(spec).split(':');
  if (!KINDS[kind]) return;
  let at = D.list.find(f => f.kind === kind);
  for (let k = 1; !at && k < 400; k++) {
    const p = discoverPick(game.date + k, game.world, game.lay, game.grid).find(q => q.kind === kind);
    if (p) { at = { ...p, state: 'lying', nosed: false }; D.list.push(at); }
  }
  if (!at) return;
  at.state = 'lying';
  const P = game.asPeanut, who = P ? game.dog : game.owner, back = P ? (found ? R0() : 1.4) : (found ? 0.8 : 1.8);
  let best = null;
  for (let i = 0; i < 16 && !best; i++) {
    const a = i * Math.PI / 8, x = at.x + Math.sin(a) * back, z = at.z + Math.cos(a) * back;
    if (!game.grid || openCell(game.grid, x, z)) best = [x, z, a];
  }
  if (!best) return;
  const [x, z, a] = best;
  Object.assign(who, { x, z, vx: 0, vz: 0, heading: a + Math.PI, path: null, target: null });
  if (!P) Object.assign(who, { inBed: false, couch: false });
  if (!found) return;
  D.restT = 0;
  stepDiscover(game, 0, game.events.length);
}
const R0 = () => TUNE.discover.ahead;
