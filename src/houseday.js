import { clockHours } from './day.js?v=49f6089';
import { scheduleOf } from './helper.js?v=49f6089';
import { dateRand } from './parkwalk.js?v=49f6089';
import { inRect } from './geom.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const EPS = 1e-6;
const T = () => TUNE.houseDay;
const OUT = ['front_yard', 'driveway', 'verge'];
const KITCHEN = new Set(['kitchen', 'island']);

const between = (r, [a, b]) => a + r() * (b - a);
const count = (r, [a, b]) => a + Math.floor(r() * (b - a + 1));

export function createHouseDay(game) {
  if (!game.parkChaosOn) return null;
  const r = dateRand(game.date || 0, 'houseday'), X = T();
  return { rackStart: count(r, X.dishes.night), basketStart: count(r, X.basket.start), old: count(r, X.mail.old),
    bedAt: Math.round(between(r, X.bed.madeAt) * 100) / 100, foldAt: Math.round(between(r, X.fold.at) * 100) / 100,
    meals: [], plate: false, youUp: false, towel: false, mailIn: null, rumpled: false };
}

const hourOf = game => (game.day ? clockHours(game.day) : TUNE.day.start);
const up = game => !!game.helper && game.helper.phase === 'up';
const inBed = game => !!game.owner.inBed || !!(game.helper && game.helper.p.inBed);

export function stepHouseDay(game) {
  const hd = game.houseDay;
  if (!hd || !game.day) return;
  const h = hourOf(game), X = T(), o = game.owner;
  const C = game.ownerDay && game.ownerDay.cook;
  if (C && C.done && !hd.meals.some(m => m.kind === 'lunch')) hd.meals.push({ kind: 'lunch', at: h, items: X.dishes.lunch });
  const b = game.asPeanut && game.asPeanut.brain, plate = !!(b && b.plate);
  if (hd.plate && !plate) hd.meals.push({ kind: 'his', at: h, items: X.dishes.his });
  hd.plate = plate;
  if (!o.inBed && h > TUNE.day.start + EPS) hd.youUp = true;
  if (game.grubby && game.grubby.did) hd.towel = true;
  const box = game.calls && game.calls.post && hd.mailIn === null && letterbox(game);
  const near = box && [o, game.helper && game.helper.p].some(p => p && Math.hypot(p.x - box.x, p.z - box.z) <= X.mail.fetch + EPS);
  if (near || (box && up(game) && h >= X.mail.by - EPS)) hd.mailIn = h;
  if (!hd.rumpled && h >= hd.bedAt - EPS && (o.inBed || herOnBed(game))) hd.rumpled = true;
}

const letterbox = game => game.world.things.find(t => t.id === 'letterbox') || null;
function herOnBed(game) {
  const d = game.dog, B = game.world.bed;
  return !!B && (d.up || 0) > T().bed.up && Math.abs(d.x - B.x) <= B.w / 2 && Math.abs(d.z - B.z) <= B.d / 2;
}

function slots(game) {
  const S = scheduleOf(game), out = [];
  for (let i = 0; i < S.length; i++) out.push({ s: S[i][0], e: i + 1 < S.length ? S[i + 1][0] : TUNE.day.end, spot: S[i][1] });
  return out;
}
const mealOf = s => { for (const [until, items] of T().dishes.meals) if (s < until) return items; return []; };

export function houseLook(game, out = {}) {
  const hd = game.houseDay;
  if (!hd || !game.day) return null;
  const X = T(), h = hourOf(game), S = up(game) ? slots(game) : [], kitchen = S.filter(q => KITCHEN.has(q.spot));
  const batches = [];
  for (const q of kitchen) if (h >= q.e - EPS) batches.push({ at: q.e, items: mealOf(q.s) });
  for (const m of hd.meals) batches.push(m);
  const sink = [], rack = [];
  const first = kitchen.length ? kitchen[0].s + X.dishes.washAfter : Infinity;
  if (h < first - EPS) for (let i = 0; i < hd.rackStart; i++) rack.push(i % 2 ? 'plate' : 'bowl');
  for (const bt of batches) {
    const q = kitchen.find(k => k.s >= bt.at - EPS), w = q ? q.s + X.dishes.washAfter : Infinity;
    const to = h < w - EPS ? sink : h < w + X.dishes.dry - EPS ? rack : null;
    if (to) for (const it of bt.items) if (to.length < X.dishes.max) to.push(it);
  }
  out.sink = sink; out.rack = rack;
  const anyUp = hd.youUp || up(game) || !game.owner.inBed;
  out.bed = inBed(game) || !anyUp ? null : hd.rumpled || !up(game) || h < hd.bedAt - EPS ? 'unmade' : 'made';
  const ends = spot => S.some(q => q.spot === spot && h >= q.e - EPS);
  out.basket = Math.min(X.basket.max, hd.basketStart + (hd.youUp || !game.owner.inBed ? 1 : 0) + (up(game) ? 1 : 0) + (ends('yoga') ? 1 : 0) +
    (ends('pool') ? 1 : 0) + (hd.towel ? 1 : 0));
  out.folded = folded(game, hd, h);
  out.shoes = out.shoes || { you: false, them: false };
  out.shoes.you = home(game, game.owner);
  out.shoes.them = !!game.helper && home(game, game.helper.p);
  out.mail = hd.old + (hd.mailIn !== null ? X.mail.post : 0);
  return out;
}

function folded(game, hd, h) {
  const J = game.jobs;
  if (!J) return up(game) && h >= hd.foldAt - EPS;
  if (J.list.some(j => j.kind === 'washIn' && j.state === 'done')) return true;
  if (game.handsOnOn) return false;
  return J.list.some(j => j.kind === 'washing' && j.state === 'done' && j.doneAt !== null && h >= j.doneAt + T().fold.dry - EPS);
}

function home(game, p) {
  if (!p) return false;
  const R = game.world.rooms;
  let any = false;
  for (const id in R) if (inRect(p.x, p.z, R[id])) { if (OUT.includes(id)) return false; any = true; }
  return any;
}
