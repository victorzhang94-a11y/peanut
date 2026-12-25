import { TUNE } from './tune.js?v=49f6089';
import { PEEMAIL } from './parkwords.js?v=49f6089';
import { distToPath, PATH_W, LOOP_W } from './scenery.js?v=49f6089';

export const PLACES = ['shelter', 'court', 'tap', 'bench', 'gums', 'loops'];
const GUMS = 5;
const BESIDE = 0.55;
const POST_OFF = 0.7;
const KINDS = ['ball', 'stick', 'chip'];

const mulberry32 = a => () => {
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = str => {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
  return h >>> 0;
};
export const dateRand = (date, salt) => mulberry32(hash(`${date}|${salt}`));

const shuffled = (list, rand) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const mid = r => ({ x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2 });
const gap = (a, x, z) => Math.hypot(a[0] - x, a[1] - z);
const nearest = (pts, x, z) => pts.reduce((b, p) => (gap(p, x, z) < gap(b, x, z) ? p : b));
const centroid = pts => ({ x: pts.reduce((s, p) => s + p[0], 0) / pts.length, z: pts.reduce((s, p) => s + p[1], 0) / pts.length });

export function walkPlaces(lay) {
  const loopPts = lay.loops.flat(), mean = centroid(loopPts);
  const benches = [...lay.benches, ...lay.seats].map(b => mid(b.rect));
  const bench = lay.open ? mid(lay.benches[0].rect) : benches.reduce((b, p) => (Math.hypot(p.x - mean.x, p.z - mean.z) < Math.hypot(b.x - mean.x, b.z - mean.z) ? p : b));
  const start = lay.path[0];
  const gums = lay.trees.filter(t => t.kind === 'gum').map(t => [t.x, t.z]).sort((a, b) => gap(b, ...start) - gap(a, ...start)).slice(0, GUMS);
  const [lx, lz] = nearest(loopPts, mean.x, mean.z);
  return { shelter: mid(lay.shelter.rect), court: mid(lay.court.rect), tap: { x: lay.tap.x, z: lay.tap.z }, bench, gums: centroid(gums), loops: { x: lx, z: lz } };
}

const spread = (list, n) => Array.from({ length: n }, (_, i) => list[Math.floor(i * list.length / n)]);

export function sniffSpots(lay) {
  const path = lay.path;
  const towardPath = (x, z, d) => {
    const [px, pz] = nearest(path, x, z), len = Math.hypot(px - x, pz - z) || 1;
    return [x + (px - x) / len * d, z + (pz - z) / len * d];
  };
  const out = [];
  const add = (id, kind, [x, z], where = 'park') => out.push({ id, kind, x: +x.toFixed(2), z: +z.toFixed(2), where });
  const lamps = lay.lights.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  spread(lamps, 3).forEach((l, i) => add(`lamp-${i}`, 'lamppost', towardPath(l[0], l[1], BESIDE)));
  for (const b of lay.bins) add(`bin-${b.id}`, 'bin', towardPath(b.x, b.z, BESIDE));
  lay.benches.forEach((b, i) => {
    const m = mid(b.rect), depth = Math.min(b.rect[2] - b.rect[0], b.rect[3] - b.rect[1]);
    add(`bench-${i}`, 'bench', [m.x + b.face[0] * (depth / 2 + BESIDE), m.z + b.face[1] * (depth / 2 + BESIDE)]);
  });
  const gums = lay.trees.filter(t => t.kind === 'gum').sort((a, b) => gap(nearest(path, a.x, a.z), a.x, a.z) - gap(nearest(path, b.x, b.z), b.x, b.z));
  gums.slice(0, 2).forEach((t, i) => add(`tree-${i}`, 'tree', towardPath(t.x, t.z, t.trunk + BESIDE)));
  const posts = [...lay.streetPoles.map(([x, z]) => [x, z + POST_OFF]), ...lay.streetFences.slice(-1).map(([x, z]) => [x, z - POST_OFF])];
  posts.slice(0, 3).forEach((p, i) => add(`post-${i}`, 'post', p, 'street'));
  return out;
}

export function agendaFor(date, walkNo) {
  const order = shuffled(PLACES, dateRand(date, 'agenda'));
  return order[(((walkNo - 1) % order.length) + order.length) % order.length];
}

export function findsFor(date, allSpots) {
  const spots = allSpots.filter(s => s.where !== 'yard' && s.where !== 'car' && s.where !== 'far');
  const rand = dateRand(date, 'finds');
  const n = 3 + (rand() < 0.5 ? 1 : 0), kinds = shuffled(KINDS, rand);
  return new Map(shuffled(spots, rand).slice(0, n).map((s, i) => [s.id, kinds[i % kinds.length]]));
}

export const retireeIn = date => dateRand(date, 'retiree')() < TUNE.parkwalk.retiree.days;
export const retireeHours = h => (h >= 7 && h < 11) || (h >= 14 && h < 17);

export function pickPeemail(used, rand) {
  const left = PEEMAIL.filter(t => !used.has(t));
  if (!left.length) return null;
  const t = left[Math.floor(rand() * left.length)];
  used.add(t);
  return t;
}

export function startOuting(game) {
  const w = game.walk || (game.walk = { no: 0, agenda: null, reached: false, sulked: false, heelT: 0, spotsDone: new Set(),
    thoughtsUsed: new Set(), finds: findsFor(game.date, game.spots), found: new Set(), rand: dateRand(game.date, 'walk'),
    sticks: sticksFor(game.lay, game.date).map(s => ({ ...s, at: 'ground' })) });
  w.no++;
  w.agenda = agendaFor(game.date, w.no);
  w.reached = false; w.sulked = false; w.heelT = 0; w.biscuit = false; w.benchOwed = false; w.parkT = 0;
  w.courtDone = false; w.lap = null; w.tapped = false; w.hogged = false;
  w.balk = null; w.deep = false; w.arrived = false; w.homeAt = null; w.away = false;
  w.near = Infinity; w.nearAtLook = Infinity; w.looks = 0;
  w.spotsDone.clear();
}


const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const spanOf = mood => { const M = TUNE.parkwalk.mood; return mood === 'dusk' ? [M.dusk, Infinity] : M[mood] || null; };

export function moodAt(hour) {
  for (const mood of ['morning', 'afternoon', 'dusk']) { const [a, b] = spanOf(mood); if (hour >= a && hour < b) return mood; }
  return null;
}

export function moodK(hour, mood) {
  const span = spanOf(mood), e = TUNE.parkwalk.mood.ease;
  if (!span || !(hour >= span[0] && hour < span[1])) return 0;
  return smooth((hour - span[0]) / e) * (span[1] === Infinity ? 1 : smooth((span[1] - hour) / e));
}

export const courtBallDay = date => dateRand(date, 'court')() < TUNE.parkwalk.court.days;
export const tapDogDay = date => dateRand(date, 'tapdog')() < TUNE.parkwalk.tap.dogDays;

const STICK_TRIES = 12;
const STICK_IN = 0.4;
const STICK_OUT = 0.8;
const STICK_APART = 1.2;
const STICK_CLEAR = 0.25;
const r2 = v => Math.round(v * 100) / 100;
const LIGHT_R = 0.07, TAP_PAD = 0.32;
function drawnOnly(lay) {
  const sq = (x, z, r) => [x - r, z - r, x + r, z + r], s = lay.shelter;
  return [...lay.lights.map(([x, z]) => sq(x, z, LIGHT_R)), ...lay.seats.map(q => q.rect),
    ...(s ? [...s.posts.map(([x, z]) => sq(x, z, LIGHT_R)), s.table, ...s.seats] : []),
    ...(lay.tap ? [sq(lay.tap.x, lay.tap.z, TAP_PAD)] : []), ...lay.shrubs.map(h => sq(h.x, h.z, h.r))];
}
function obstacles(lay) {
  const sq = (x, z, r) => [x - r, z - r, x + r, z + r];
  return [...lay.solids, ...lay.trees.map(t => sq(t.x, t.z, t.trunk)), ...lay.bollards.map(([x, z]) => sq(x, z, lay.bollardR || 0.08)), ...(lay.cars || []).map(c => c.rect), ...(lay.edges || []),
    lay.pit.sand, lay.court.rect, ...drawnOnly(lay)];
}
export function sticksFor(lay, date) {
  const S = TUNE.parkwalk.stick, rand = dateRand(date, 'sticks'), within = lay.park, out = [];
  const solids = obstacles(lay);
  const spots = sniffSpots(lay), far = TUNE.parkwalk.sniffReach + S.pick, m = STICK_CLEAR;
  const clear = (x, z) => x > within[0] + m && x < within[2] - m && z > within[1] + m && z < within[3] - m &&
    distToPath(lay.path, x, z) > PATH_W / 2 + m && lay.loops.every(l => distToPath(l, x, z) > LOOP_W / 2 + m) &&
    !solids.some(q => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m);
  const fits = s => [-0.5, 0, 0.5].every(f => clear(s.x + Math.sin(s.heading) * s.len * f, s.z + Math.cos(s.heading) * s.len * f)) &&
    spots.every(p => Math.hypot(p.x - s.x, p.z - s.z) >= far) && out.every(o => Math.hypot(o.x - s.x, o.z - s.z) >= STICK_APART);
  for (const t of shuffled(lay.trees.filter(q => q.kind === 'gum'), rand)) {
    if (out.length >= S.n) break;
    for (let i = 0; i < STICK_TRIES; i++) {
      const a = rand() * 2 * Math.PI, r = t.trunk + STICK_IN + rand() * Math.max(0, t.canopy * STICK_OUT - t.trunk - STICK_IN);
      const s = { id: `stick-${out.length}`, x: r2(t.x + Math.sin(a) * r), z: r2(t.z + Math.cos(a) * r),
        len: r2(S.len[0] + rand() * (S.len[1] - S.len[0])), heading: r2(rand() * 2 * Math.PI) };
      if (fits(s)) { out.push(s); break; }
    }
  }
  return out;
}


const SCENT_TRIES = 24;
export function scentFor(date, spots, lay) {
  const C = TUNE.asPeanut.walk.scent, rand = dateRand(date, 'scent'), finds = findsFor(date, spots);
  const p = lay.park, m = C.clear, solids = obstacles(lay), n = C.glints;
  const clear = ([x, z]) => x > p[0] + m && x < p[2] - m && z > p[1] + m && z < p[3] - m &&
    !solids.some(q => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m);
  const kind = KINDS[Math.floor(rand() * KINDS.length)];
  for (const s of shuffled(spots.filter(q => q.where === 'park' && !finds.has(q.id)), rand)) {
    for (let i = 0; i < SCENT_TRIES; i++) {
      const a = rand() * 2 * Math.PI, len = C.len[0] + rand() * (C.len[1] - C.len[0]), side = rand() < 0.5 ? -1 : 1;
      const ex = s.x + Math.sin(a) * len, ez = s.z + Math.cos(a) * len;
      const h = 2 * C.bend * side, cx = (s.x + ex) / 2 + Math.cos(a) * h, cz = (s.z + ez) / 2 - Math.sin(a) * h;
      const pts = Array.from({ length: n }, (_, k) => {
        const t = (k + 1) / n, u = 1 - t;
        return [r2(u * u * s.x + 2 * u * t * cx + t * t * ex), r2(u * u * s.z + 2 * u * t * cz + t * t * ez)];
      });
      if (pts.every(clear)) return { from: s.id, x: pts[n - 1][0], z: pts[n - 1][1], kind, pts };
    }
  }
  return null;
}
