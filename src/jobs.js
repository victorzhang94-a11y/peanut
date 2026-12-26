import { inRect } from './geom.js?v=f075809';
import { easeAngle } from './ease.js?v=f075809';
import { advanceClock, clockHours, clockRunning, MOMENTS } from './day.js?v=f075809';
import { CONTEXT } from './context.js?v=f075809';
import { KINDS, BOWL_FIRST, STEPS, HANDS_FIRST } from './jobwords.js?v=f075809';
import { thingsOf, tally as thingsTally, ahead, mealHere } from './things.js?v=f075809';
import { sceneryLayout } from './scenery.js?v=f075809';
import { react } from './peanut.js?v=f075809';
import { go } from './peanut/core.js?v=f075809';
import { cue } from './react.js?v=f075809';
import { bondK } from './bond.js?v=f075809';
import { fillBowl } from './peanut/wants.js?v=f075809';
import { atHome } from './peanut/player.js?v=f075809';
import { openCell } from './route.js?v=f075809';
import { locked } from './checkpoint.js?v=f075809';
import { lunchBusy } from './cook.js?v=f075809';
import { clearFlood } from './sink.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

export { KINDS };

export const YARD = new Set(['rear_yard', 'turf', 'garden_bed', 'pool_area', 'pool_path', 'pool_pad', 'east_strip', 'side_path']);
const STOPS = new Set(['work:meeting', 'work:call', 'work:urgent']);
const PLAYED = new Set(['pat', 'belly', 'thrown', 'kicked', 'use:tug', 'stick:tug', 'walk', 'lap', 'hug:join', 'chair:cuddle', 'stretch:join', 'bed:curl']);
const SWEET = ['lean', 'toy', 'roll'];
export const TOOL = { water: 'hose', weeds: 'weed', leaves: 'broom', washing: 'peg', bowl: 'pour', skim: 'net', chewed: 'broom',
  mud: 'mop', parkTap: 'pour', spill: 'broom', repot: 'weed',
  washIn: 'peg',
  tidy: 'weed' };
const EPS = 1e-6;

const r2 = v => Math.round(v * 100) / 100;
const thing = (world, id) => world.things.find(t => t.id === id);

const SPOTS = new WeakMap();
export function jobSpots(world) {
  let list = SPOTS.get(world);
  if (list) return list;
  list = [];
  const add = (id, kind, at, look, area) => list.push({ id, kind, at: at.map(r2), look: (look || at).map(r2), area });
  const plants = [1, 2, 3].map(i => thing(world, 'garden_plant_' + i)).filter(Boolean);
  plants.forEach((p, i) => add('bed' + (i + 1), 'water', i ? [p.x - p.w / 2 - 0.35, p.z] : [p.x - 0.2, p.z - p.d / 2 - 0.3], [p.x, p.z], 'garden_bed'));
  for (let i = 1; i < plants.length; i++) {
    const a = plants[i - 1], b = plants[i], z = (a.z + a.d / 2 + b.z - b.d / 2) / 2;
    add('weeds' + i, 'weeds', [a.x - 0.4, z], [a.x + 0.3, z], 'garden_bed');
  }
  const R = world.rooms;
  if (R.alfresco) add('alfresco', 'leaves', [11.3, 7.6], [11.3, 8.1], 'alfresco');
  if (R.pool_path) add('poolPath', 'leaves', [(R.pool_path[0] + R.pool_path[2]) / 2, 14.5], [(R.pool_path[0] + R.pool_path[2]) / 2, 15], 'pool_path');
  if (R.turf) add('turf', 'leaves', [(R.turf[0] + R.turf[2]) / 2, 11], [(R.turf[0] + R.turf[2]) / 2, 11.5], 'turf');
  if (R.side_path) add('sidePath', 'leaves', [(R.side_path[0] + R.side_path[2]) / 2, 8], [(R.side_path[0] + R.side_path[2]) / 2, 8.5], 'side_path');
  const line = thing(world, 'wall_clothesline');
  if (line) add('clothesline', 'washing', [line.x, line.z + line.d / 2 + 0.35], [line.x, line.z], 'pool_pad');
  const bowl = thingsOf(world).find(t => t.id === 'water');
  if (bowl) {
    const B = TUNE.cozy.jobs.bowl, [lx, lz] = bowl.look, dx = bowl.at[0] - lx, dz = bowl.at[1] - lz, l = Math.hypot(dx, dz) || 1;
    add('bowl', 'bowl', [lx + dx / l * B.near, lz + dz / l * B.near], bowl.look, 'alfresco');
    const home = list[list.length - 1], trough = thing(world, 'trough');
    if (trough) home.steps = [home, { id: 'sink', kind: 'bowl', at: ahead(trough, 0, B.sinkOut).map(r2), look: ahead(trough, 0, -B.sinkIn).map(r2),
      area: 'laundry', top: trough.h }, home];
  }
  const pool = world.things.find(t => t.kind === 'pool');
  if (pool) add('pool', 'skim', [pool.x - pool.w / 2 - 0.4, pool.z + 2], [pool.x - pool.w / 4, pool.z + 2], 'turf');
  const tap = sceneryLayout(world).tap;
  if (tap) add('parkTap', 'parkTap', tap.stand, [tap.x, tap.z], 'park');
  SPOTS.set(world, list);
  return list;
}

const SINK_LIST = new WeakMap();
export function SINKS(world) {
  let list = SINK_LIST.get(world);
  if (list) return list;
  const home = jobSpots(world).find(s => s.kind === 'bowl'), k = world.kitchenSink;
  list = [home && home.steps ? home.steps[1] : null,
    k ? { id: 'kitchenSink', kind: 'bowl', at: k.stand.map(r2), look: k.bowl.map(r2), area: 'kitchen', top: k.h } : null].filter(Boolean);
  SINK_LIST.set(world, list);
  return list;
}
const FLOODS = new WeakMap();
function floodSpot(world) {
  if (FLOODS.has(world)) return FLOODS.get(world);
  const k = world.kitchenSink, s = k ? { id: 'flood', kind: 'mud', at: k.stand.map(r2), look: k.flood.map(r2), area: 'kitchen' } : null;
  FLOODS.set(world, s);
  return s;
}

const CHEWS = new WeakMap();
export function chewSpots(world) {
  let list = CHEWS.get(world);
  if (list) return list;
  list = [];
  const add = (id, at, look, area) => list.push({ id, kind: 'chewed', at: at.map(r2), look: look.map(r2), area });
  const c = world.couch, side = thing(world, 'living_side_table'), rack = thing(world, 'shoe_rack'), bench = thing(world, 'shoe_bench');
  if (c) add('cushion', [c.x + 0.1, c.z - c.d / 2 - 1.4], [c.x + 0.3, c.z], 'living');
  if (side) add('tissues', [side.x + side.w / 2 + 0.4, side.z], [side.x, side.z], 'living');
  if (rack) add('shoeRack', [rack.x + 0.6, rack.z], [rack.x, rack.z], 'alfresco');
  if (bench) add('shoeBench', [bench.x, bench.z + bench.d / 2 + 0.45], [bench.x, bench.z], 'dining');
  CHEWS.set(world, list);
  return list;
}

export function chairSpot(world) {
  const s = thing(world, 'loveseat');
  if (!s) return null;
  return { id: 'chair', kind: 'chair', at: [r2(s.x - 0.22), r2(s.z + s.d / 2 + 0.45)], look: [s.x, s.z], area: 'alfresco',
    seat: { x: s.x, z: s.z + 0.12, heading: 0 } };
}

const PERCH_Y = 0.45;
const MAT_HEAD = 0.7, MAT_SEAT = 0.3, MAT_BUSY = 0.7;
export const POSES = ['warrior', 'dog', 'child', 'twist'];
const MATS = new WeakMap();
export function matSpots(world) {
  let list = MATS.get(world);
  if (list) return list;
  const room = world.rooms.bed3;
  list = world.things.filter(t => t.kind === 'mat' && room && inRect(t.x, t.z, room)).sort((a, b) => a.x - b.x)
    .map((m, i) => ({ id: 'mat' + (i + 1), at: [r2(m.x), r2(m.z - MAT_HEAD)], look: [r2(m.x), r2(m.z)], area: 'bed3',
      pose: { x: r2(m.x), z: r2(m.z - MAT_SEAT), heading: 0 } }));
  MATS.set(world, list);
  return list;
}

export function createJobs(game) {
  if (game.offers) for (let i = game.offers.length - 1; i >= 0; i--) if (game.offers[i].jobs) game.offers.splice(i, 1);
  if (game.jobs && game.jobs.chair) clockRunning(game, 'chair', false);
  if (game.jobs && game.jobs.stretch) clockRunning(game, 'stretch', false);
  if (game.dog) game.dog.perch = null;
  if (game.waterBowl) game.waterBowl.held = null;
  if (game.owner) { game.owner.bowl = false; game.owner.hands = null; }
  if (game.pace !== 'cozy' || game.asPeanut) { game.jobs = null; return null; }
  const w = game.world;
  const J = game.jobs = {
    list: [], bored: 0, sweetLast: false, chair: null, stretch: null, seen: {}, n: {}, muddy: false, nap: null, bowl: null, held: null, dryAt: null, flood: null,
    spots: jobSpots(w), chews: chewSpots(w), chairSpot: chairSpot(w), mats: matSpots(w), press: null, pressAt: -Infinity, frame: 0, taps: [],
  };
  if (game.day) {
    game.day.stats.jobs = { done: 0, offered: 0 };
    if (game.day.start) game.day.start.jobs = null;
  }
  const s = J.chairSpot, me = [0, 0], T = TUNE.cozy.jobs;
  if (s && game.offers) {
    game.offers.push({ key: 'chair', jobs: true, at: () => s.at, reach: T.reach, sight: true, rank: T.rank,
      when: g => active(g) && !g.jobs.chair && free(g) });
    game.offers.push({ key: 'chairUp', jobs: true, reach: Infinity, sight: false, rank: 0,
      at: g => { me[0] = g.owner.x; me[1] = g.owner.z; return me; }, when: g => active(g) && !!g.jobs.chair });
  }
  if (J.mats.length && game.offers) {
    game.offers.push({ key: 'stretch', jobs: true, at: g => { const m = freeMat(g); return m ? m.at : null; }, reach: T.reach, sight: true,
      rank: T.rank, when: g => active(g) && !closed(g) && !g.jobs.stretch && free(g) && !!freeMat(g) });
    game.offers.push({ key: 'stretchUp', jobs: true, reach: Infinity, sight: false, rank: 0,
      at: g => { me[0] = g.owner.x; me[1] = g.owner.z; return me; }, when: g => active(g) && !!g.jobs.stretch });
  }
  return J;
}

const active = game => !!game.jobs && game.pace === 'cozy' && !game.asPeanut && !!game.day && !game.day.ended;
function free(game, job = null) {
  const o = game.owner, J = game.jobs;
  return !o.inBed && !o.couch && !o.swimming && !game.use && !(J && (J.chair || J.stretch)) && !(game.poo && game.poo.bagT > 0) &&
    !(o.bowledT > 0) && !locked(game) && !game.fading && !(game.waterBowl && game.waterBowl.held && !(job && job.kind === 'bowl' && job.steps)) && !o.food &&
    !(o.hands && !(job && J && job === J.held)) && !lunchBusy(game);
}
const closed = game => clockHours(game.day) >= TUNE.cozy.jobs.closeAt - EPS;
const by = (J, id) => J.list.find(j => j.id === id);
const reachOf = () => TUNE.cozy.jobs.reach + TUNE.things.cancel;
const near = (game, job) => !!job.spot && Math.hypot(game.owner.x - job.spot.at[0], game.owner.z - job.spot.at[1]) <= reachOf() + EPS;
const canDo = (game, job) => active(game) && (!closed(game) || carried(job)) && job.state !== 'done' && job.made !== false && free(game, job) && near(game, job) &&
  ready(game, job);
const BINS = new Set(['binsOut', 'binsIn']);
function ready(game, job) {
  if (job.vac) return false;
  if (job.steps && job.made === false) return false;
  if (job.steps && BINS.has(job.kind) && game.owner.carrying) return false;
  if (job.kind !== 'washIn' || job.step > 0) return true;
  if (washingAt(game) !== 'line') return false;
  const wash = lastWashing(game.jobs);
  return !!wash && clockHours(game.day) >= wash.doneAt + TUNE.hands.wash.dryAfter - EPS;
}
function lastWashing(J) {
  for (let i = J.list.length - 1; i >= 0; i--) if (J.list[i].kind === 'washing' && J.list[i].steps) return J.list[i];
  return null;
}
const byMeal = (g, job) => job.kind === 'bowl' && !!job.steps && job.spot === job.home && mealHere(g);
const carried = job => inHands(job);
function tripStart(job) {
  if (job.kind === 'bowl') return 0;
  const h = STEPS[job.kind].hands;
  let k = job.step;
  while (k > 0 && h[k - 1] !== null) k--;
  return k;
}
const inHands = job => !!job.steps && job.state !== 'done' && job.step > tripStart(job);
const _bowlTune = { get share() { return TUNE.cozy.jobs.bowl.steps; }, get secs() { return TUNE.cozy.jobs.bowl.secs; } };
const tuneOf = kind => (kind === 'bowl' ? _bowlTune : TUNE.hands.steps[kind]);
const secsOf = job => (job.steps ? tuneOf(job.kind).secs[job.step] / tuneOf(job.kind).share[job.step] : KINDS[job.kind].secs) *
  (job.peanut === 'help' ? TUNE.cozy.jobs.helpK : 1);
const howOf = job => (job.steps ? STEPS[job.kind].how[job.step] : KINDS[job.kind].how);

export function holdJob(game, id, held) {
  const J = game.jobs, job = J && active(game) ? by(J, id) : null;
  if (!job || job.state === 'done' || howOf(job) !== 'hold') return false;
  if (!held) { if (J.press === id) J.press = null; job.blocked = false; return true; }
  const on = J.press === id && J.pressAt >= J.frame - 1;
  J.press = id; J.pressAt = J.frame;
  if (job.blocked && on) return false;
  if (!canDo(game, job)) return false;
  job.blocked = false;
  return true;
}

export function tapJob(game, id) {
  const J = game.jobs, job = J && active(game) ? by(J, id) : null;
  if (!job || !canDo(game, job)) return false;
  if (howOf(job) === 'hold') return holdJob(game, id, true);
  J.taps.push(id);
  return true;
}

export function stepJobs(game, dt, from = 0) {
  const J = game.jobs;
  if (J && J.held && !STEPS[J.held.kind].away && game.owner.z < game.fence) putBack(game);
  if (!J || !active(game)) return;
  const ev = game.events, n = ev.length;
  due(game);
  dry(game);
  for (let i = from; i < n; i++) {
    const e = ev[i];
    if (STOPS.has(e) || (e.startsWith('moment:') && MOMENTS.includes(e.slice(7)))) interrupt(J);
    else if (e === 'job:done:poo') add(game, 'poo', null, true);
    else if (e === 'poo:home') homePoo(game);
    else if (e === 'poo:binned') binnedPoos(game);
    else if (e === 'visitor:gone') visitorMess(game);
    else if (e === 'walk') turnUp(game, 'parkTap');
    else if (e === 'gotLead' && game.waterBowl && game.waterBowl.held) say(game, BOWL_FIRST);
    else if (e === 'gotLead' && game.owner.hands) say(game, HANDS_FIRST[game.owner.hands]);
    if (PLAYED.has(e)) J.bored = 0;
  }
  mud(game);
  flood(game);
  bored(game, dt);
  chewing(game);
  if (game.waterBowl && game.waterBowl.left <= 0) turnUp(game, 'bowl');
  sinkFor(game);
  work(game, dt);
  bowlHeld(game);
  chair(game);
  stretch(game, dt);
}


function due(game) {
  const J = game.jobs, T = TUNE.cozy.jobs, hour = clockHours(game.day);
  for (const h in T.appear) {
    if (J.seen[h] || hour < Number(h) - EPS) continue;
    J.seen[h] = true;
    for (const kind of T.appear[h]) turnUp(game, kind);
  }
}

function dry(game) {
  const J = game.jobs;
  if (J.dryAt === null || clockHours(game.day) < J.dryAt - EPS) return;
  J.dryAt = null;
  if (!game.handsOnOn || waiting(J, 'washIn')) return;
  const line = J.spots.find(s => s.kind === 'washing');
  if (line) add(game, 'washIn', line);
}

export function jobsHook(game, spec) {
  const J = game.jobs;
  if (!J || !active(game) || !spec) return;
  due(game);
  const hour = clockHours(game.day);
  for (const tok of spec.split(',').filter(Boolean)) {
    const [what, id] = tok.split(':');
    if (what === 'mud') {
      const d = game.dog, xz = id ? id.split('_').map(Number) : [d.x, d.z], at = [r2(xz[0]), r2(xz[1])];
      add(game, 'mud', { id: 'prints', kind: 'mud', at, look: at, area: roomOf(game, at[0], at[1]) });
      continue;
    }
    if (what === 'chew') { const s = J.chews.find(c => c.id === id); if (s) add(game, 'chewed', s).made = true; continue; }
    if (what === 'stretch') { stretchHook(game, id); continue; }
    const job = by(J, id) || [...J.list].reverse().find(j => (j.home || j.spot) && (j.home || j.spot).id === id && j.state !== 'done');
    if (!job) continue;
    if (what === 'half') { job.progress = 0.5; if (job.steps) { job.step = 1; job.spot = job.steps[1]; J.held = job; stepWords(job); bowlHeld(game); syncHands(game); } continue; }
    const k = !job.steps ? -1 : what === 'carry' ? 1 : what === 'filled' && job.kind === 'bowl' ? 2 : /^step\d+$/.test(what) ? Number(what.slice(4)) : -1;
    if (k >= 0 && k < job.steps.length) {
      Object.assign(job, { step: k, spot: job.steps[k], progress: shareTo(job, k), state: 'waiting' });
      job.paid = KINDS[job.kind].minutes * job.progress;
      if (inHands(job)) J.held = job; else if (J.held === job) J.held = null;
      stepWords(job); bowlHeld(game); syncHands(game);
      continue;
    }
    Object.assign(job, { state: 'done', progress: 1, paid: KINDS[job.kind].minutes, doneAt: hour - TUNE.cozy.jobs.bloom });
    if (job.steps) {
      job.step = job.steps.length - 1; job.spot = job.steps[job.step];
      if (J.bowl === job) J.bowl = nextBowl(J);
      if (J.held === job) J.held = null;
      bowlHeld(game); syncHands(game);
    }
    hung(game, job);
    if (what === 'help') job.peanut = 'help';
  }
  tally(game);
}

function stretchHook(game, spec = '') {
  const [pose, withHer] = spec.split('_'), i = POSES.indexOf(pose), J = game.jobs;
  if (i < 0) return;
  const o = game.owner, m = J.mats[0];
  Object.assign(o, { x: m.at[0], z: m.at[1], vx: 0, vz: 0, inBed: false });
  if (withHer) Object.assign(game.dog, { x: m.pose.x + 1.5, z: m.pose.z + 0.8, vx: 0, vz: 0, path: null, target: null, state: 'roam', stateT: 0 });
  if (!startStretch(game)) return;
  const S = J.stretch;
  S.t = i * TUNE.cozy.stretch.pose + 0.1; S.pose = pose;
  if (withHer) sendHer(game, S);
}

const waiting = (J, kind, spot) => J.list.some(j => j.kind === kind && j.state !== 'done' && (!spot || (j.home || j.spot) === spot));
const messThere = (J, kind, spot) => J.list.some(j => j.kind === kind && !messGone(j) && (spot ? (j.home || j.spot) === spot : !j.flood));
export const stepped = (game, kind) => kind === 'bowl' || (!!game.handsOnOn && Object.hasOwn(STEPS, kind));
const WAYS = {
  washing: (world, spot) => { const w = washerSpot(world); return w && [w, spot]; },
  washIn: (world, spot) => { const w = washerSpot(world); return w && [spot, w]; },
  mud: (world, spot) => { const K = kitSpots(world); return K && [K.mop, spot, K.sink, K.mop]; },
  chewed: (world, spot) => { const K = kitSpots(world); return K && [K.pan, spot, K.bin, K.pan]; },
  binsOut: (world, spot) => spot.steps || null,
  binsIn: (world, spot) => spot.steps || null,
};
const KITS = new WeakMap();
function kitSpots(world) {
  if (KITS.has(world)) return KITS.get(world);
  const k = world.cleanKit, bowl = jobSpots(world).find(s => s.kind === 'bowl'), bin = thing(world, 'bin_black'), at = TUNE.hands.clean.binAt;
  const sink = bowl && bowl.steps ? bowl.steps[1] : null;
  let area = null;
  for (const r in world.rooms) if (inRect(at[0], at[1], world.rooms[r])) { area = r; break; }
  const K = k && sink && bin ? {
    mop: { id: 'mopKit', kind: 'mud', at: [k.mop.stand[0], k.mop.stand[1]], look: [k.mop.x, k.mop.z], area: 'laundry' },
    pan: { id: 'panKit', kind: 'chewed', at: [k.pan.stand[0], k.pan.stand[1]], look: [k.pan.x, k.pan.z], area: 'laundry' },
    sink,
    bin: { id: 'kitchenBin', kind: 'chewed', at: [at[0], at[1]], look: [bin.x, bin.z], area },
  } : null;
  KITS.set(world, K);
  return K;
}
function stepsOf(game, kind, spot) {
  if (!spot || !stepped(game, kind)) return null;
  if (kind === 'bowl') return spot.steps || null;
  return (WAYS[kind] && WAYS[kind](game.world, spot)) || null;
}
const WASHER = new WeakMap();
function washerSpot(world) {
  if (WASHER.has(world)) return WASHER.get(world);
  const b = world.washBasket;
  const spot = b ? { id: 'washer', kind: 'washing', at: [b.stand[0], b.stand[1]], look: [b.x, b.z], area: 'laundry', top: b.h } : null;
  WASHER.set(world, spot);
  return spot;
}
function turnUp(game, kind) {
  const J = game.jobs, spot = J.spots.find(s => s.kind === kind && !waiting(J, kind, s));
  if (spot) add(game, kind, spot);
}
export const addJob = (game, kind, spot) => add(game, kind, spot);
export const jobDone = (game, kind) => !!game.jobs && game.jobs.list.some(j => j.kind === kind && j.state === 'done');
function add(game, kind, spot, done = false) {
  const J = game.jobs, K = KINDS[kind], T = TUNE.cozy.jobs, hour = clockHours(game.day);
  const id = kind + (J.n[kind] = (J.n[kind] || 0) + 1);
  const job = { id, kind, spot, state: done ? 'done' : 'waiting', progress: done ? 1 : 0, since: hour, doneAt: done ? hour : null,
    paid: 0, peanut: null, blocked: false, sweet: null };
  const steps = stepsOf(game, kind, spot);
  if (steps) {
    job.home = spot; job.steps = steps; job.step = done ? steps.length - 1 : 0; job.spot = steps[job.step];
    if (!done && kind === 'bowl') J.bowl = job;
  }
  J.list.push(job);
  if (spot && K.verb) {
    CONTEXT['job:' + id] = [K.icon, job.steps ? STEPS[kind].words[job.step] : K.verb];
    const rank = job.steps && BINS.has(kind) ? TUNE.hands.bins.rank : T.rank;
    game.offers.push({ key: 'job:' + id, id, get how() { return howOf(job); }, get rank() { return job.steps && job.spot.id === 'washer' ? TUNE.hands.wash.rank : rank; },
      job, jobs: true, at: () => job.spot.at, reach: T.reach, sight: true,
      when: g => active(g) && (!closed(g) || carried(job)) && job.state !== 'done' && free(g, job) && !byMeal(g, job) && ready(g, job) });
  }
  tally(game);
  return job;
}
function homePoo(game) {
  const q = game.poo && game.poo.last;
  if (!q || !q.on || q.job) return;
  const at = [r2(q.x), r2(q.z)], job = add(game, 'poo', { at, look: [at[0], at[1]], area: 'rear_yard' });
  job.poo = q; q.job = job;
}
function binnedPoos(game) {
  const T = TUNE.cozy.jobs, hour = clockHours(game.day), list = game.poo.binned;
  for (let i = 0; i < list.length; i++) {
    const job = list[i];
    if (job.state === 'done') continue;
    job.state = 'done'; job.progress = 1; job.doneAt = hour; job.blocked = false;
    const owe = KINDS.poo.minutes - job.paid;
    if (owe > 0) { advanceClock(game, owe, T.pay); job.paid += owe; }
    game.events.push('job:done:poo');
  }
  list.length = 0;
  tally(game);
}
const NONE = { done: 0, offered: 0 };
function tally(game) {
  const J = game.jobs, s = game.day && game.day.stats;
  if (!s) return;
  let done = 0;
  for (const j of J.list) if (j.state === 'done') done++;
  const was = J.before || NONE;
  s.jobs = { done: done + was.done, offered: J.list.length + was.offered };
}

function mud(game) {
  const J = game.jobs, d = game.dog, room = roomOf(game, d.x, d.z);
  const wet = !!game.shower && game.shower.wet >= TUNE.shower.muddyAt && !!room && !game.inside.has(room) && !TUNE.shower.cover.includes(room);
  if (YARD.has(room) || wet) J.muddy = true;
  else if (room && game.inside.has(room) && J.muddy) {
    J.muddy = false;
    if (!messThere(J, 'mud') && !closed(game)) add(game, 'mud', { id: 'prints', kind: 'mud', at: [r2(d.x), r2(d.z)], look: [r2(d.x), r2(d.z)], area: room });
  }
}
function flood(game) {
  const J = game.jobs, F = game.flood, s = floodSpot(game.world), job = J.flood;
  if (!F || !s) return;
  if (job && messGone(job)) { J.flood = null; clearFlood(game); return; }
  const mop = !F.on && F.r > 0;
  if (job) {
    if (!mop && job.step === 0) { drop(game, job); J.flood = null; }
    return;
  }
  if (mop && stepped(game, 'mud') && !closed(game)) { J.flood = add(game, 'mud', s); J.flood.flood = true; }
}
export const dropJob = (game, job) => drop(game, job);
function drop(game, job) {
  const J = game.jobs, i = J.list.indexOf(job);
  if (i >= 0) J.list.splice(i, 1);
  const k = game.offers ? game.offers.findIndex(e => e.job === job) : -1;
  if (k >= 0) game.offers.splice(k, 1);
  if (J.press === job.id) J.press = null;
  tally(game);
}
function roomOf(game, x, z) {
  for (let i = 0; i < game.places.length; i++) if (inRect(x, z, game.places[i][1])) return game.places[i][0];
  return null;
}

function bored(game, dt) {
  const J = game.jobs, d = game.dog, T = TUNE.cozy.jobs;
  if (d.state === 'sleep' || !atHome(game, d.x, d.z) || d.onLead) return;
  if (J.chair && J.chair.her && d.thing.job === 'chair') return;
  if (J.stretch && J.stretch.her && d.thing.job === 'stretch') return;
  if (game.owner.lieIn && onErrand(d, 'bed')) return;
  if (closed(game)) { J.bored = 0; return; }
  if ((J.bored += dt) < T.boredFor / bondK(game, 'mischief') - EPS) return;
  J.bored = 0;
  const spot = nearestChew(game);
  if (!spot) return;
  const job = add(game, 'chewed', spot);
  game.events.push('job:chew');
  job.made = false;
  if (!her(game, 'wanderIn', spot.at, spot.look, T.chewFor, 'chew')) made(game, job);
}
function chewing(game) {
  const d = game.dog;
  for (const j of game.jobs.list) {
    if (j.made !== false) continue;
    if (closed(game)) { game.jobs.list.splice(game.jobs.list.indexOf(j), 1); tally(game); break; }
    if (there(d, 'chew') || !(d.state === 'wanderIn' && d.thing.id === 'job' && d.thing.job === 'chew')) made(game, j);
  }
}
function made(game, job) {
  job.made = true;
  cue(game.dog, 'chew');
}
function nearestChew(game) {
  const J = game.jobs, d = game.dog;
  let best = null, bestD = Infinity;
  for (const s of J.chews) {
    if (messThere(J, 'chewed', s)) continue;
    const k = Math.hypot(s.at[0] - d.x, s.at[1] - d.z);
    if (k < bestD) { best = s; bestD = k; }
  }
  return best;
}
function visitorMess(game) {
  if (closed(game)) return;
  const J = game.jobs, door = game.doors.find(q => q.manual && q.exitTo === 'frontyard');
  if (game.rand() < TUNE.cozy.jobs.mess || messThere(J, 'mud') || !door) {
    const s = nearestChew(game);
    if (s) add(game, 'chewed', s);
    return;
  }
  const at = [r2(door.cx), r2(door.cz + 0.8)];
  add(game, 'mud', { id: 'prints', kind: 'mud', at, look: at, area: 'entry' });
}


function interrupt(J) {
  for (const j of J.list) if (j.state === 'doing') { j.state = 'waiting'; j.blocked = true; }
  J.taps.length = 0;
}

function work(game, dt) {
  const J = game.jobs, o = game.owner;
  for (let i = 0; i < J.taps.length; i++) {
    const job = by(J, J.taps[i]);
    if (!job || !canDo(game, job)) continue;
    job.blocked = false;
    if (job.state === 'waiting') start(game, job);
    if (howOf(job) === 'swipe') { cue(o, toolOf(job)); advance(game, job, (job.steps ? tuneOf(job.kind).share[job.step] : 1) / KINDS[job.kind].swipes); }
  }
  J.taps.length = 0;
  const press = J.press && J.pressAt === J.frame ? by(J, J.press) : null;
  if (press && press.state === 'waiting' && !press.blocked && canDo(game, press)) start(game, press);
  for (const job of J.list) {
    if (job.state !== 'doing') continue;
    const how = howOf(job);
    if (!canDo(game, job) || (how === 'hold' && job !== press)) { job.state = 'waiting'; continue; }
    const look = job.spot.look;
    if (Math.hypot(look[0] - o.x, look[1] - o.z) > 0.1) o.heading = easeAngle(o.heading, Math.atan2(look[0] - o.x, look[1] - o.z), 10, dt);
    if (how !== 'swipe') { tool(o, toolOf(job)); advance(game, job, dt / Math.max(secsOf(job), EPS)); }
  }
  if (J.nap && there(game.dog, J.nap)) { J.nap = null; go(game.dog, 'sleep', game); }
}

function tool(o, kind) {
  const c = o.cue;
  if (!c || c.kind !== kind) cue(o, kind, TUNE.cozy.jobs.toolFor);
  else c.dur = c.t + TUNE.cozy.jobs.toolFor;
}

function start(game, job) {
  const J = game.jobs, T = TUNE.cozy.jobs, d = game.dog, o = game.owner;
  job.state = 'doing';
  if (!job.steps || job.step === STEPS[job.kind].main) game.events.push('job:start:' + job.kind);
  const say = job.steps && STEP_SAY[job.kind] && STEP_SAY[job.kind][job.step];
  if (say) game.events.push(say);
  if (job.peanut || (job.steps && job.kind !== 'bowl' && job.step !== STEPS[job.kind].main)) return;
  if (game.rand() < T.help) {
    job.peanut = her(game, 'comeSit', toward(game, T.helpAt), job.spot.look, secsOf({ kind: job.kind, peanut: 'help' }) + 1, job.id) ? 'help' : 'away';
    if (job.peanut === 'help') { cue(d, 'help', secsOf(job)); d.cue.how = job.kind; game.events.push('job:help'); J.bored = 0; }
    return;
  }
  job.peanut = her(game, 'wanderIn', toward(game, T.settleAt), [o.x, o.z], Math.max(TUNE.things.lieFor, secsOf(job) + 2), job.id) ? 'settle' : 'away';
  if (job.peanut === 'settle' && (d.tired || 0) >= TUNE.wants.tiredAt) J.nap = job.id;
}
const STEP_SAY = { mud: [null, null, 'clean:rinse', null], chewed: [null, null, 'clean:empty', null] };
const _to = [0, 0];
function toward(game, m) {
  const o = game.owner, d = game.dog, g = Math.hypot(d.x - o.x, d.z - o.z);
  if (g <= m) { _to[0] = d.x; _to[1] = d.z; return _to; }
  const a0 = Math.atan2(d.x - o.x, d.z - o.z);
  for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6, x = o.x + Math.sin(a) * m, z = o.z + Math.cos(a) * m;
    if (!game.grid || openCell(game.grid, x, z)) { _to[0] = x; _to[1] = z; return _to; }
  }
  _to[0] = d.x; _to[1] = d.z;
  return _to;
}
const KEEP = ['id', 'job', 'x', 'z', 'lx', 'lz', 'wind'], _was = {};
export function errand(game, kind, at, look, secs, tag) { return her(game, kind, at, look, secs, tag); }
function her(game, kind, at, look, secs, tag) {
  const d = game.dog, th = d.thing;
  if (!th || d.player) return false;
  for (const k of KEEP) _was[k] = th[k];
  th.id = 'job'; th.job = tag; th.x = at[0]; th.z = at[1]; th.lx = look[0]; th.lz = look[1]; th.wind = 0;
  if (!react(d, game, kind)) { for (const k of KEEP) th[k] = _was[k]; return false; }
  th.left = secs;
  if (game.jobs) game.jobs.nap = null;
  return true;
}
const there = (d, tag) => d.state === 'wanderIn' && d.thing.id === 'job' && d.thing.job === tag && d.thing.at;
export const onErrand = (d, tag) => d.state === 'wanderIn' && !!d.thing && d.thing.id === 'job' && d.thing.job === tag;
export { there as atErrand };

function advance(game, job, dp) {
  const T = TUNE.cozy.jobs, K = KINDS[job.kind], top = job.steps ? stepEnd(job) : 1;
  job.progress = Math.min(top, job.progress + dp);
  if (job.progress > top - EPS) job.progress = top;
  const owe = K.minutes * job.progress - job.paid;
  if (owe > 0) { advanceClock(game, owe, T.pay); job.paid += owe; }
  if (job.progress === 1) finish(game, job);
  else if (job.progress === top) nextStep(game, job);
}
function stepEnd(job) {
  if (job.step >= job.steps.length - 1) return 1;
  return shareTo(job, job.step + 1);
}
function shareTo(job, k) {
  const S = tuneOf(job.kind).share;
  let end = 0;
  for (let i = 0; i < k; i++) end += S[i];
  return end;
}
function nextStep(game, job) {
  const J = game.jobs;
  job.step++; job.spot = job.steps[job.step]; job.state = 'waiting'; job.blocked = false;
  J.held = inHands(job) ? job : null;
  if (job.kind === 'bowl' && job.step === 1) sinkFor(game);
  stepWords(job);
  if (J.press === job.id) J.press = null;
  bowlHeld(game);
  syncHands(game);
}
const JOB_HANDS = new Set(Object.values(STEPS).flatMap(S => S.hands).filter(Boolean));
function syncHands(game) {
  const J = game.jobs, o = game.owner, job = J && J.held;
  const h = job && job.kind !== 'bowl' ? STEPS[job.kind].hands[job.step - 1] : null;
  if (h || JOB_HANDS.has(o.hands)) o.hands = h;
}
function say(game, text) { game.msg.text = text; game.msg.left = TUNE.game.msgSeconds; }
const nextBowl = J => J.list.find(j => j.kind === 'bowl' && j.steps && j.state !== 'done') || null;
function stepWords(job) { const c = CONTEXT['job:' + job.id]; if (c) c[1] = STEPS[job.kind].words[job.step]; }
export function putBack(game) {
  const J = game.jobs, job = J && J.held;
  if (!job) return;
  const back = tripStart(job);
  if (job.step === back) return;
  const S = STEPS[job.kind];
  if (S.keep && job.step > S.main) {
    const owe = KINDS[job.kind].minutes - job.paid;
    if (owe > 0) { advanceClock(game, owe, TUNE.cozy.jobs.pay); job.paid += owe; }
    job.progress = 1;
    finish(game, job, true);
    return;
  }
  job.step = back; job.spot = job.steps[back]; job.progress = shareTo(job, back); job.state = 'waiting'; job.blocked = false;
  J.held = null;
  stepWords(job);
  if (J.press === job.id) J.press = null;
  bowlHeld(game);
  syncHands(game);
}
export const putBowlBack = putBack;
const STEP_TOOL = { mud: ['bowl', null, 'sink', 'bowl'], chewed: ['bowl', null, 'bowl', 'bowl'] };
const toolOf = job => (!job.steps ? TOOL[job.kind] : job.kind === 'bowl' ? (job.step === 1 ? 'sink' : 'bowl')
  : job.step === STEPS[job.kind].main ? TOOL[job.kind] : STEP_TOOL[job.kind] ? STEP_TOOL[job.kind][job.step] : 'sink');
export function cleanedBy(game, job) {
  if (!game.jobs || !job || job.state === 'done') return false;
  job.progress = 1;
  if (job.steps) { job.step = job.steps.length - 1; job.spot = job.steps[job.step]; }
  finish(game, job, true);
  return true;
}
export const robotMade = (ev, i) => i > 0 && ev[i - 1] === 'vac:cleaned' && ev[i].startsWith('job:done:');
export const messGone = job => job.state === 'done' || (!!job.steps && job.step > STEPS[job.kind].main);
export const heldJob = game => (game.jobs && game.jobs.held) || null;
export function stepNext(game) {
  const J = game.jobs, job = J && J.held, o = game.owner;
  if (!job) return null;
  if (job.kind === 'bowl') return bowlNext(game);
  const at = job.spot.at;
  return Math.hypot(o.x - at[0], o.z - at[1]) <= reachOf() + EPS && game.context === 'job:' + job.id ? null : at;
}
export function washingAt(game) {
  const J = game.jobs;
  if (!J || !game.handsOnOn) return null;
  let wash = null, back = null;
  for (const j of J.list) {
    if (j.kind === 'washing' && j.steps) wash = j;
    else if (j.kind === 'washIn') back = j;
  }
  if (!wash) return null;
  if (wash.state !== 'done') return wash.step === 0 ? 'washer' : null;
  return back && (back.step > 0 || back.state === 'done') ? null : 'line';
}
function sinkFor(game) {
  const J = game.jobs, job = J && J.bowl, o = game.owner;
  if (!job || !job.steps || job.step !== 1 || job.state === 'doing') return;
  let best = job.spot, bd = Infinity;
  for (const s of SINKS(game.world)) { const d = Math.hypot(s.at[0] - o.x, s.at[1] - o.z); if (d < bd) { bd = d; best = s; } }
  job.spot = best;
}
function bowlHeld(game) {
  const W = game.waterBowl;
  if (!W) return;
  const J = game.jobs, job = J && J.bowl && J.bowl.step > 0 ? J.bowl : null;
  W.held = !job ? null : job.step === 1 && job.state === 'doing' ? 'sink' : 'hands';
  game.owner.bowl = W.held === 'hands';
}
export function bowlFill(game) {
  const J = game.jobs, job = J && J.bowl && J.bowl.step > 0 ? J.bowl : null;
  if (!job) return null;
  const S = TUNE.cozy.jobs.bowl.steps;
  return Math.max(0, Math.min(1, (job.progress - S[0]) / S[1]));
}
const _bowl = [0, 0], BOWL_AT = new WeakMap();
export function bowlPlace(game) {
  const W = game.waterBowl, o = game.owner, J = game.jobs;
  const job = W && W.held && J && J.bowl && J.bowl.step > 0 ? J.bowl : null;
  if (job && W.held === 'sink') { _bowl[0] = job.spot.look[0]; _bowl[1] = job.spot.look[1]; return _bowl; }
  if (job) { const c = TUNE.cozy.jobs.bowl.carry; _bowl[0] = o.x + Math.sin(o.heading || 0) * c; _bowl[1] = o.z + Math.cos(o.heading || 0) * c; return _bowl; }
  let b = BOWL_AT.get(game.world);
  if (b === undefined) { b = game.world.things.find(t => t.id === 'water_bowl') || null; BOWL_AT.set(game.world, b); }
  _bowl[0] = b ? b.x : 0; _bowl[1] = b ? b.z : 0;
  return _bowl;
}
export function bowlNext(game) {
  const W = game.waterBowl, J = game.jobs, o = game.owner;
  if (!(W && W.held === 'hands' && J && J.bowl)) return null;
  const at = J.bowl.spot.at;
  return Math.hypot(o.x - at[0], o.z - at[1]) <= reachOf() + EPS ? null : at;
}

function finish(game, job, quiet = false) {
  const J = game.jobs, T = TUNE.cozy.jobs, d = game.dog, o = game.owner;
  job.state = 'done'; job.doneAt = clockHours(game.day); job.blocked = false;
  if (J.press === job.id) J.press = null;
  game.events.push('job:done:' + job.kind);
  if (J.bowl === job) J.bowl = nextBowl(J);
  if (J.held === job) J.held = null;
  if (job.steps) { bowlHeld(game); syncHands(game); }
  if (job.kind === 'bowl') { fillBowl(game); game.tried.add('water'); thingsTally(game); }
  hung(game, job);
  if (quiet || job.kind === 'tidy') { tally(game); return; }
  const close = !d.player && d.state !== 'sleep' && Math.hypot(d.x - o.x, d.z - o.z) <= T.near;
  if (close && !J.sweetLast && game.rand() < T.sweet) {
    job.sweet = SWEET[Math.min(SWEET.length - 1, Math.floor(game.rand() * SWEET.length))];
    cue(d, job.sweet);
    d.cue.lx = o.x; d.cue.lz = o.z;
    game.events.push('job:sweet');
    J.sweetLast = true;
  } else J.sweetLast = false;
  tally(game);
}

function hung(game, job) {
  if (job.kind === 'washing' && job.steps) game.jobs.dryAt = job.doneAt + TUNE.hands.wash.dryAfter;
}


export function sitChair(game) {
  const J = game.jobs, s = J && J.chairSpot, o = game.owner;
  if (!s || !active(game) || J.chair || !free(game) || Math.hypot(o.x - s.at[0], o.z - s.at[1]) > reachOf() + EPS) return false;
  Object.assign(o, { x: s.at[0], z: s.at[1], vx: 0, vz: 0, heading: s.seat.heading });
  J.chair = { her: null, cuddled: false };
  clockRunning(game, 'chair', true);
  game.events.push('chair:sit');
  const up = game.rand() < TUNE.cozy.jobs.hop, spot = up ? [s.at[0] - 0.45, s.at[1] - 0.15] : [s.at[0] - 0.55, s.at[1] + 0.2];
  if (her(game, 'wanderIn', spot, [o.x, o.z], TUNE.cozy.jobs.chairStay, 'chair')) J.chair.her = up ? 'up' : 'feet';
  return true;
}

export function upChair(game) {
  const J = game.jobs;
  if (!J || !J.chair) return false;
  J.chair = null;
  clockRunning(game, 'chair', false);
  game.owner.posed = null;
  const d = game.dog;
  if (d.thing && d.thing.job === 'chair' && d.state === 'wanderIn') d.thing.left = Math.min(d.thing.left, TUNE.things.sitFor);
  game.events.push('chair:up');
  return true;
}

export function chairMove(game, move) {
  const J = game.jobs;
  if (!J || !(J.chair || J.stretch)) return false;
  if (Math.hypot(move.x, move.z) > TUNE.cozy.jobs.push) { upChair(game); endStretch(game); return false; }
  return true;
}

function chair(game) {
  const J = game.jobs, o = game.owner, s = J.chairSpot;
  if (!J.chair) return;
  if (!active(game) || o.inBed || o.couch || locked(game)) { upChair(game); return; }
  o.vx = 0; o.vz = 0;
  o.posed = { x: s.seat.x, z: s.seat.z, heading: s.seat.heading, sit: 1, act: null };
  const d = game.dog;
  if (!J.chair.cuddled && J.chair.her && there(d, 'chair')) {
    J.chair.cuddled = true;
    game.events.push('chair:cuddle');
  }
}


function freeMat(game) {
  const J = game.jobs, o = game.owner, h = game.helper && game.helper.p;
  let best = null, bd = reachOf() + EPS;
  for (const m of J.mats) {
    if (h && !h.inBed && Math.hypot(h.x - m.pose.x, h.z - m.pose.z) < MAT_BUSY) continue;
    const d = Math.hypot(o.x - m.at[0], o.z - m.at[1]);
    if (d <= bd) { best = m; bd = d; }
  }
  return best;
}

export function startStretch(game) {
  const J = game.jobs;
  if (!J || !active(game) || closed(game) || J.stretch || !free(game)) return false;
  const m = freeMat(game);
  if (!m) return false;
  Object.assign(game.owner, { x: m.pose.x, z: m.pose.z, vx: 0, vz: 0, heading: m.pose.heading });
  J.stretch = { mat: m.id, pose: POSES[0], t: 0, her: null, joined: false };
  clockRunning(game, 'stretch', true);
  game.events.push('stretch:start');
  askHer(game);
  return true;
}

export function endStretch(game) {
  const J = game.jobs;
  if (!J || !J.stretch) return false;
  J.stretch = null;
  clockRunning(game, 'stretch', false);
  game.owner.posed = null;
  const d = game.dog;
  d.perch = null;
  if (d.thing && d.thing.job === 'stretch' && d.state === 'wanderIn') d.thing.left = Math.min(d.thing.left, TUNE.things.sitFor);
  game.events.push('stretch:up');
  return true;
}

const HER = { warrior: 'beside', dog: 'lick', child: 'back', twist: 'beside' };
const HER_AT = { beside: [0.5, 0.15], lick: [0, 1.0], back: [0.4, -0.1] };
function sendHer(game, S) {
  const m = game.jobs.mats.find(q => q.id === S.mat), p = m.pose, kind = HER[S.pose], o = game.owner;
  const side = S.mat === 'mat1' ? -1 : 1, [dx, dz] = HER_AT[kind];
  if (!her(game, 'wanderIn', [p.x + dx * side, p.z + dz], [o.x, o.z], TUNE.cozy.jobs.chairStay, 'stretch')) return false;
  S.her = kind;
  return true;
}
function askHer(game) {
  const S = game.jobs.stretch, d = game.dog, o = game.owner, T = TUNE.cozy.stretch;
  if (S.her) { sendHer(game, S); return; }
  if (d.player || Math.hypot(d.x - o.x, d.z - o.z) > T.reach || game.rand() >= T.join) return;
  sendHer(game, S);
}

function stretch(game, dt) {
  const J = game.jobs, o = game.owner, S = J.stretch;
  if (!S) return;
  if (!active(game) || o.inBed || o.couch || locked(game)) { endStretch(game); return; }
  const m = J.mats.find(q => q.id === S.mat), d = game.dog, PERCH = { x: m.pose.x, z: m.pose.z - 0.05, y: PERCH_Y };
  o.vx = 0; o.vz = 0;
  S.t += dt;
  const pose = POSES[Math.floor(S.t / TUNE.cozy.stretch.pose + EPS) % POSES.length];
  if (pose !== S.pose) { S.pose = pose; game.events.push('stretch:pose'); askHer(game); }
  o.posed = { act: 'stretch', pose: S.pose, x: m.pose.x, z: m.pose.z, heading: m.pose.heading };
  d.perch = S.her === 'back' && there(d, 'stretch') ? PERCH : null;
  if (S.her && there(d, 'stretch')) {
    if (!S.joined) { S.joined = true; game.events.push('stretch:join'); }
    if (S.her === 'lick' && (!d.cue || !d.cue.kind || d.cue.t >= d.cue.dur)) cue(d, 'lick');
  }
}


export function stopJobs(game) {
  const J = game.jobs;
  if (!J) return;
  for (const j of J.list) if (j.state === 'doing') j.state = 'waiting';
  J.press = null; J.taps.length = 0;
  putBack(game);
  bowlHeld(game);
  upChair(game);
  endStretch(game);
}

export function snapJobs(game) {
  const J = game.jobs;
  if (!J) return null;
  const hour = game.day ? clockHours(game.day) : 0;
  return { list: J.list.map(j => (kept(j)
    ? { id: j.id, state: 'done', progress: 1, doneAt: hour, step: j.steps.length - 1 }
    : { id: j.id, state: j.state === 'doing' ? 'waiting' : j.state, progress: j.progress, doneAt: j.doneAt, step: j.step })),
    sweetLast: J.sweetLast, dryAt: J.dryAt };
}
const kept = j => !!j.steps && j.state !== 'done' && STEPS[j.kind].keep && j.step > STEPS[j.kind].main;

export function restoreJobs(game, snap) {
  const J = game.jobs;
  if (!J || !snap) return;
  J.list.forEach((j, i) => {
    const was = snap.list[i] && snap.list[i].id === j.id ? snap.list[i] : null, paid = j.paid;
    if (j.poo) return;
    if (j.kind === 'tidy' && j.state === 'done') return;
    if (was) Object.assign(j, was);
    else if (j.kind !== 'poo') Object.assign(j, { state: 'waiting', progress: 0, doneAt: null, sweet: null, step: j.steps ? 0 : undefined });
    if (j.steps) j.spot = j.steps[j.step];
    j.paid = paid;
    j.blocked = false;
  });
  J.sweetLast = snap.sweetLast;
  J.dryAt = snap.dryAt ?? null;
  J.bowl = nextBowl(J);
  J.held = J.list.find(inHands) || null;
  J.flood = null;
  for (const j of [...J.list]) {
    if (!j.flood || messGone(j)) continue;
    if (!J.flood) J.flood = j; else drop(game, j);
  }
  for (const j of J.list) if (j.steps) stepWords(j);
  syncHands(game);
  stopJobs(game);
  bowlHeld(game);
  tally(game);
}
