import { dateRand } from './parkwalk.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { jobDone } from './jobs.js?v=0da81a3';
import { wheelsAt, binWhere } from './wheelie.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { TWISTS } from './ownerwords.js?v=0da81a3';
import { showerOf } from './shower.js?v=0da81a3';
import { airFor } from './lightmood.js?v=0da81a3';

export { TWISTS };

const pick = (odds, r) => {
  let acc = 0, last;
  for (const k of Object.keys(odds)) { acc += odds[k]; last = k; if (r < acc) return k; }
  return last;
};
const choose = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];

const named = (v, list) => (typeof v === 'string' && list.includes(v) ? v : null);
const EVENTS = ['parcel', 'rat'], SECRETS = ['bone', 'glove', 'oldball'], TOYS = ['squeaky', 'dogball', 'ring'];

function drawSurprises(date, forced) {
  const S = TUNE.daily.surprises, kinds = Object.keys(S.windows);
  const want = typeof forced === 'string' ? [...new Set(forced.split(',').filter(k => Object.hasOwn(S.windows, k)))] : [];
  let list;
  if (want.length) list = want.map(kind => ({ kind, at: S.windows[kind][0] }));
  else {
    const r = dateRand(date, 'surprises'), bag = kinds.slice();
    list = [];
    for (let i = 0; i < S.pick; i++) {
      const kind = bag.splice(Math.min(bag.length - 1, Math.floor(r() * bag.length)), 1)[0], w = S.windows[kind];
      list.push({ kind, at: w[0] + r() * (w[1] - w[0]) });
    }
  }
  return list.sort((a, b) => a.at - b.at);
}

export function dailyFor(date, { twist, sky: skyAt, wind: windAt, event, surprises, secret, fenceToy } = {}) {
  const D = TUNE.daily;
  const drawn = pick(D.twists, dateRand(date, 'twist')());
  const t = typeof twist === 'string' && Object.hasOwn(TWISTS, twist) ? twist : drawn;
  let sky = typeof skyAt === 'string' && Object.hasOwn(D.skies, skyAt) ? skyAt : pick(D.skies, dateRand(date, 'sky')());
  let wind = typeof windAt === 'string' && Object.hasOwn(D.winds, windAt) ? windAt : pick(D.winds, dateRand(date, 'wind')());
  if (t === 'wind') wind = 'windy';
  else if (t === 'grey') sky = 'grey';
  else if (t === 'hot') sky = 'clear';
  const pl = dateRand(date, 'places');
  const places = { remote: choose(['couch', 'side', 'bed'], pl()), shoes: choose(['rack', 'bench'], pl()), toy: choose(['lounge', 'yard'], pl()) };
  const pt = dateRand(date, 'plates');
  const meal = () => { const away = pt() < D.plates.away, where = choose(['loo', 'phone'], pt()); return away ? where : null; };
  const plates = { breakfast: meal(), lunch: meal() };
  const re = dateRand(date, 'event')(), drawnEvent = re < D.event.parcel ? 'parcel' : re < D.event.parcel + D.event.rat ? 'rat' : null;
  const ev = named(event, EVENTS) || (event === 'none' ? 'none' : null);
  const rs = dateRand(date, 'secret'), hasSecret = rs() < D.secret.days, drawnSecret = choose(SECRETS, rs());
  const sc = named(secret, SECRETS) || (secret === 'none' ? 'none' : null);
  const rt = dateRand(date, 'fencetoy'), drawnToy = choose(TOYS, rt()), ballAt = rt(), [b0, b1] = D.friend.ballOver;
  const toy = named(fenceToy, TOYS) || drawnToy;
  return { date, twist: t, sky, wind, air: airFor(date, { twist: t, sky, wind }), places, plates, shower: showerOf(date), tipped: null, spill: [], binsOut: false, gusted: false, leaves: [],
    event: ev ? (ev === 'none' ? null : ev) : drawnEvent,
    surprises: drawSurprises(date, surprises),
    secret: sc ? (sc === 'none' ? null : sc) : hasSecret ? drawnSecret : null,
    fenceToy: toy, ballOver: toy === 'dogball' ? b0 + ballAt * (b1 - b0) : null };
}

export function freshWeather(rand, last = null) {
  const D = TUNE.daily, keys = Object.keys(D.twists).filter(k => k !== last), total = keys.reduce((a, k) => a + D.twists[k], 0);
  const twist = pick(Object.fromEntries(keys.map(k => [k, D.twists[k] / total])), rand());
  return { twist, sky: pick(D.skies, rand()), wind: pick(D.winds, rand()) };
}

export function windAt(daily, hour) {
  if (!daily) return 0;
  const G = TUNE.daily.gust, base = TUNE.daily.wind[daily.wind];
  return daily.wind === 'windy' && hour >= G.at && hour < G.at + G.len ? base * G.k : base;
}


export function binsOut(game) {
  const d = game.daily;
  if (!d || d.twist !== 'bin' || !game.day) return false;
  if (binWhere(game, 0) !== null) return !wheelsAt(game) && binWhere(game, 0) === 'kerb' && binWhere(game, 1) === 'kerb';
  if (game.ownerDay && !game.asPeanut && game.jobs) return jobDone(game, 'binsOut') && !jobDone(game, 'binsIn');
  const h = clockHours(game.day), out = TUNE.daily.bins.out;
  return h >= out[0] && h < out[1];
}

export const swept = game => !!game.ownerDay && jobDone(game, 'spill');

const wheelieRow = game => game.world.things.find(t => t.kind === 'wheelie_bins');

export function rowSlot(game, i) {
  const row = wheelieRow(game);
  return row ? [row.x, row.z + row.d / 2 - row.d / 6 - i * row.d / 3] : [0, 0];
}

export function binPose(game, i, out = {}) {
  const B = TUNE.daily.bins, where = binWhere(game, i), w = where === 'wheeled' ? wheelsAt(game) : null;
  if (w) {
    out.x = w.x; out.z = w.z; out.heading = w.heading; out.tipped = false;
    return out;
  }
  if (where === null ? binsOut(game) : where === 'kerb') {
    out.x = B.kerb[i][0]; out.z = B.kerb[i][1]; out.heading = B.heading; out.tipped = game.daily.tipped === i && !swept(game);
    return out;
  }
  [out.x, out.z] = rowSlot(game, i);
  out.heading = TUNE.daily.binHome; out.tipped = false;
  return out;
}


export function placeOf(game, id) {
  const w = game.world, D = TUNE.daily, H = D.heights, pl = game.daily ? game.daily.places : null;
  const thing = k => w.things.find(t => t.id === k);
  if (id === 'remote') {
    const where = pl ? pl.remote : 'side';
    if (where === 'couch') return [w.couch.x + D.couchRemote[0], w.couch.z + D.couchRemote[1], H.couch];
    if (where === 'bed') return [D.places.bedRemote[0], D.places.bedRemote[1], H.bed];
    const side = thing('living_side_table');
    return [side.x, side.z, H.side];
  }
  if (id === 'shoeRack' || id === 'shoeBench') {
    const mine = id === 'shoeRack' ? 'rack' : 'bench', at = pl ? pl.shoes : mine, t = thing(at === 'rack' ? 'shoe_rack' : 'shoe_bench');
    const y = at === 'rack' ? H.rack : H.bench;
    if (!pl) return [t.x, t.z, y];
    const k = (id === 'shoeRack' ? -0.5 : 0.5) * D.pair;
    return t.w >= t.d ? [t.x + k, t.z, y] : [t.x, t.z + k, y];
  }
  if (id === 'toy') {
    if (pl && pl.toy === 'yard') return [D.places.yardToy[0], D.places.yardToy[1], H.toy];
    const t = thing('tug_toy');
    return [t.x, t.z, H.toy];
  }
  throw new Error('no such place: ' + id);
}


export function stepDaily(game, dt) {
  const d = game.daily;
  if (!d) return;
  stepBins(game, d);
  if (d.twist === 'wind') stepWind(game, d, dt);
}

function stepBins(game, d) {
  const hands = binWhere(game, 0) !== null;
  if (hands && d.tipped !== null && binWhere(game, d.tipped) === 'wheeled') d.tipped = null;
  const out = binsOut(game);
  if (out === d.binsOut) return;
  d.binsOut = out;
  if (out) game.events.push('bins:out');
  else { if (!hands) d.tipped = null; game.events.push('bins:in'); }
}


const yardsOf = game => [game.world.rooms.rear_yard, game.world.rooms.front_yard];
const LEAF_EDGE = 0.3;
function seedLeaves(game, d) {
  const L = TUNE.daily.leaves, r = dateRand(d.date, 'leaves'), yards = yardsOf(game);
  for (let i = 0; i < L.n; i++) {
    const y = i % 2, q = yards[y];
    const x = q[0] + LEAF_EDGE + r() * (q[2] - q[0] - 2 * LEAF_EDGE), z = q[1] + LEAF_EDGE + r() * (q[3] - q[1] - 2 * LEAF_EDGE);
    d.leaves.push({ x, z, vx: 0, vz: 0, k: L.speed[0] + r() * (L.speed[1] - L.speed[0]), yard: y });
  }
}

function stepWind(game, d, dt) {
  if (!game.day) return;
  const h = clockHours(game.day), G = TUNE.daily.gust, dir = TUNE.daily.sway.dir, wind = windAt(d, h), yards = yardsOf(game);
  if (!d.leaves.length) seedLeaves(game, d);
  for (let i = 0; i < d.leaves.length; i++) {
    const q = d.leaves[i], r = yards[q.yard];
    q.vx = dir[0] * q.k * wind; q.vz = dir[1] * q.k * wind;
    q.x += q.vx * dt; q.z += q.vz * dt;
    if (q.x > r[2]) q.x = r[0] + (q.x - r[2]); else if (q.x < r[0]) q.x = r[2] - (r[0] - q.x);
    if (q.z > r[3]) q.z = r[1] + (q.z - r[3]); else if (q.z < r[1]) q.z = r[3] - (r[1] - q.z);
  }
  if (d.gusted || h < G.at) return;
  d.gusted = true;
  game.events.push('gust');
  const C = game.asPeanut && game.asPeanut.chaos, sock = C && C.items.find(q => q.id === 'sock');
  if (!sock || sock.state !== 'hidden') return;
  const airer = game.world.things.find(t => t.id === 'clothes_airer');
  sock.x = airer.x + dir[0] * G.drop; sock.z = airer.z + dir[1] * G.drop;
  sock.state = 'lying';
}
