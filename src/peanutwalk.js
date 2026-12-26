import { inRect } from './geom.js?v=f075809';
import { giveIn, endGiveIn, endKeep } from './ownerbrain.js?v=f075809';
import { reachPlace, placesOf, startSniff, foundAs } from './peanut/walk.js?v=f075809';
import { scentFor } from './parkwalk.js?v=f075809';
import { ourLot } from './peanut/outing.js?v=f075809';
import { tapBowl } from './parkplaces.js?v=f075809';
import { go } from './peanut/core.js?v=f075809';
import { jumpedOn } from './people.js?v=f075809';
import { loseSandwich } from './peanutchaos.js?v=f075809';
import { RETIREE, RETIREE_OUT, POCKETS } from './parkwords.js?v=f075809';
import { yardSniff } from './nextdoor.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

export function createHerWalk() {
  return { plantT: 0, whines: [], gaveIn: false, places: [], read: 0, overMarked: new Set(), scent: null, tricks: 0,
    pockets: false, dodges: 0, caught: 0, keep: null, sniff: null, trick: null, climb: false, outOwed: false };
}

function placeNow(game) {
  const w = game.walk;
  if (!game.agendaOn || !w || !w.agenda || w.reached || !game.day || !game.day.out) return null;
  return placesOf(game)[w.agenda] || null;
}
const inPark = (game, a) => !!game.street && inRect(a.x, a.z, game.street.park);
const together = (game, d) => d.onLead && inPark(game, d) && inPark(game, game.owner);

export function stepHerWalk(game, P, dt) {
  const H = P.walk, d = game.dog, w = game.walk, W = TUNE.asPeanut.walk;
  if (game.events.includes('outing')) {
    endKeep(game);
    H.plantT = 0; H.whines.length = 0; H.gaveIn = false; H.keep = null;
    endGiveIn(P.brain);
    if (w) w.splashOwed = false;
  }
  if (H.scent === null && w) H.scent = makeScent(game);
  if (ourLot(game, d.x, d.z) && (H.plantT > 0 || H.whines.length || H.sniff || (P.brain && P.brain.giveIn) ||
      (H.scent && H.scent.showT > 0) || (P.carry && P.carry.what === 'sandwich'))) leaveHerWalk(game, P);
  const ev = game.events;
  if (ev.includes('sniff:thought')) H.read++;
  if (H.sniff && d.state !== 'sniff') {
    if (ev.includes('sniff:done')) { showScent(H.scent, H.sniff, P); yardSniff(game, P, H.sniff); }
    else if (!ev.includes('sniff:cut')) P.ev.push('sniff:cut');
    H.sniff = null;
  }
  stepScent(game, P, dt);
  stepRetiree(game, P);
  const p = placeNow(game);
  if (p && !H.gaveIn && together(game, d) && P.straining && towards(game.steer, d, p, W.plantCone)) H.plantT += dt;
  else H.plantT = Math.max(0, H.plantT - W.plantDrain * dt);
  if (p && !H.gaveIn && H.plantT >= W.plantFor - 1e-9) won(game, P, p);
  if (p && !d.frenzy && (d.state === 'steer' || d.state === 'lookback') && inPark(game, d) && !P.carry &&
      Math.hypot(p.x - d.x, p.z - d.z) <= TUNE.parkwalk.agendaReach) {
    const how = H.gaveIn ? 'led' : !d.onLead || d.wonT > 0 ? 'own' : null;
    const place = w.agenda;
    reachPlace(d, game, P.ev);
    if (how) H.places.push({ place, how });
  }
  if (w && w.splashOwed && d.state === 'steer' && !d.frenzy) {
    const b = tapBowl(game.lay);
    if (!b) w.splashOwed = false;
    else if (Math.hypot(b[0] - d.x, b[1] - d.z) <= TUNE.parkwalk.tap.reach) {
      w.splashOwed = false;
      go(d, 'splash', game);
      P.ev.push('tap:splash');
    }
  }
}

function towards(s, d, p, cone) {
  const len = Math.hypot(s.x, s.z), gx = p.x - d.x, gz = p.z - d.z, g = Math.hypot(gx, gz);
  return len > 1e-6 && g > 1e-6 && (s.x * gx + s.z * gz) / (len * g) >= cone - 1e-9;
}

function won(game, P, p) {
  const H = P.walk;
  if (!giveIn(P.brain, game, p)) return;
  H.gaveIn = true; H.plantT = 0; H.whines.length = 0;
  P.ev.push('agenda:won');
}

export function herWhine(game, P) {
  const H = P.walk, d = game.dog, o = game.owner, W = TUNE.asPeanut.walk, p = placeNow(game);
  if (!p || H.gaveIn || d.state !== 'steer' || !together(game, d) || Math.hypot(o.x - d.x, o.z - d.z) > W.whineNear) return false;
  const now = game.time, list = H.whines;
  list.push(now);
  while (list.length && now - list[0] > W.whineIn + 1e-9) list.shift();
  go(d, 'lookback', game);
  if (list.length >= W.whines) won(game, P, p);
  return true;
}


function makeScent(game) {
  const t = scentFor(game.date, game.spots || [], game.lay);
  return t ? { ...t, on: t.pts.map(() => false), showT: 0, found: false } : false;
}
function showScent(sc, id, P) {
  if (!sc || sc.found || sc.from !== id) return;
  sc.showT = TUNE.asPeanut.walk.scent.show;
  sc.on.fill(true);
  P.ev.push('scent:show');
}
const hideScent = sc => { sc.showT = 0; sc.on.fill(false); };
function stepScent(game, P, dt) {
  const sc = P.walk.scent, d = game.dog, C = TUNE.asPeanut.walk.scent;
  if (!sc || sc.showT <= 0) return;
  if (!inPark(game, d)) return hideScent(sc);
  for (let i = 0; i < sc.pts.length; i++) {
    if (sc.on[i] && Math.hypot(sc.pts[i][0] - d.x, sc.pts[i][1] - d.z) <= C.eat + 1e-9) sc.on[i] = false;
  }
  if (Math.hypot(sc.x - d.x, sc.z - d.z) <= C.reach + 1e-9 && !d.frenzy && (d.state === 'steer' || d.state === 'lookback') &&
      !P.carry) {
    sc.found = true;
    hideScent(sc);
    foundAs(d, game, sc.kind, P.ev);
    P.ev.push('scent:found');
    return;
  }
  sc.showT = Math.max(0, sc.showT - dt);
  if (sc.showT === 0) hideScent(sc);
}

export const mouthFull = game => !!(game.asPeanut && game.asPeanut.carry) || !!game.dog.carry;

export function walkContext(game, P) {
  const d = game.dog;
  if (d.state !== 'steer' || d.frenzy || game.match || mouthFull(game)) return null;
  if (sniffSpot(game)) return 'pSniff';
  if (fetchable(game)) return 'pFetch';
  return null;
}

export function walkAct(game, P, key) {
  if (key === 'pSit' || key === 'pTrickRoll' || key === 'pPockets') return retireeAct(game, P, key);
  if (key === 'pFetch') {
    const q = walkContext(game, P) === 'pFetch' ? fetchable(game) : null, d = game.dog;
    if (!q) return true;
    if (q === game.parkBall) { game.parkBall = null; d.carry = 'ball'; d.carryId = null; }
    else { q.at = 'mouth'; d.carry = 'stick'; d.carryId = q.id; }
    P.ev.push('grabbed');
    return true;
  }
  if (key !== 'pSniff') return false;
  const s = sniffSpot(game);
  if (s) { startSniff(game.dog, game, s, P.ev); P.walk.sniff = s.id; }
  return true;
}
function fetchable(game) {
  const w = game.walk, d = game.dog, b = game.parkBall;
  let best = null, bd = TUNE.asPeanut.grabReach + 1e-9;
  if (w && w.sticks) {
    for (const s of w.sticks) {
      const g = Math.hypot(s.x - d.x, s.z - d.z);
      if (s.at === 'ground' && g <= bd) { best = s; bd = g; }
    }
  }
  if (b && b.state === 'lying' && Math.hypot(b.x - d.x, b.z - d.z) <= bd) best = b;
  return best;
}
function sniffSpot(game) {
  const w = game.walk, d = game.dog, spots = game.spots || [];
  if (!w) return null;
  let best = null, bd = TUNE.parkwalk.sniffReach + 1e-9;
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i], g = Math.hypot(s.x - d.x, s.z - d.z);
    if (g <= bd && !w.spotsDone.has(s.id)) { best = s; bd = g; }
  }
  return best;
}

export function overMark(game, P, x, z) {
  const H = P.walk, spots = game.spots || [], reach = TUNE.parkwalk.sniffReach + 1e-9;
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    if (H.overMarked.has(s.id) || Math.hypot(s.x - x, s.z - z) > reach) continue;
    H.overMarked.add(s.id);
    P.chaos.wrecked++;
    P.ev.push('spot:peemail');
    return true;
  }
  return false;
}


export function retireeContext(game, P) {
  const d = game.dog, p = game.retiree, H = P.walk, R = TUNE.parkwalk;
  if (!H || H.pockets || !p || d.state !== 'steer' || d.frenzy || game.match || mouthFull(game)) return null;
  if (!(game.cast || []).includes(p) || Math.hypot(p.x - d.x, p.z - d.z) > R.retiree.reach + 1e-9) return null;
  if (d.zoom < R.calmBelow && H.tricks < TUNE.asPeanut.walk.biscuits) return H.tricks % 2 ? 'pTrickRoll' : 'pSit';
  return 'pPockets';
}

function retireeAct(game, P, key) {
  if (retireeContext(game, P) !== key) return true;
  const d = game.dog, H = P.walk;
  if (key === 'pPockets') {
    const p = game.retiree;
    H.pockets = true; H.climb = true;
    d.mark = p;
    go(d, 'climb', game);
    if (jumpedOn(game, p, d) === 'stagger') P.ev.push('stagger');
    say(game, POCKETS);
    P.ev.push('retiree:pockets');
    return 'pockets';
  }
  H.trick = key;
  d.trick = key === 'pSit' ? 'sit' : 'roll';
  go(d, key === 'pSit' ? 'sit' : 'proll', game);
  return true;
}

function stepRetiree(game, P) {
  const H = P.walk, d = game.dog;
  if (H.trick) {
    const sit = H.trick === 'pSit';
    if (sit ? d.state === 'sit' && d.stateT >= TUNE.asPeanut.walk.trickFor - 1e-9 : d.trick === 'rolled') biscuit(game, P);
    else if (d.state !== (sit ? 'sit' : 'proll')) endTrick(d, H);
  }
  if (H.climb && d.state !== 'climb') {
    H.climb = false;
    if (d.state === 'steer' && !d.frenzy) go(d, 'munch', game);
  }
  if (H.outOwed && !(game.msg.left > 0)) { H.outOwed = false; say(game, RETIREE_OUT); }
}
function biscuit(game, P) {
  const d = game.dog, H = P.walk, w = game.walk;
  endTrick(d, H);
  H.tricks++;
  const n = w ? (w.biscuits = (w.biscuits || 0) + 1) : H.tricks;
  say(game, RETIREE[(n - 1) % RETIREE.length]);
  if (H.tricks >= TUNE.asPeanut.walk.biscuits) H.outOwed = true;
  go(d, 'munch', game);
  P.ev.push('retiree:trick', 'retiree:biscuit');
}
function endTrick(d, H) { H.trick = null; d.trick = null; }
function say(game, text) { game.msg.text = text; game.msg.left = TUNE.game.msgSeconds; }

export function agendaMark(game, P, out) {
  const p = P.ended || !P.walk ? null : placeNow(game);
  out.on = !!p; out.gold = true; out.big = true;
  if (p) { out.x = p.x; out.z = p.z; }
}

export function leaveHerWalk(game, P) {
  const H = P.walk;
  if (!H) return;
  H.plantT = 0; H.whines.length = 0; H.gaveIn = false;
  endGiveIn(P.brain);
  if (H.sniff) {
    const d = game.dog;
    if (d.state === 'sniff') { d.sniffAt = null; d.sniffMiss = false; d.chipAfter = false; go(d, 'steer', game); }
    if (game.walk) game.walk.spotsDone.delete(H.sniff);
    H.sniff = null;
  }
  if (H.scent) hideScent(H.scent);
  const d = game.dog;
  if (H.trick) { if (d.state === 'sit' || d.state === 'proll') go(d, 'steer', game); endTrick(d, H); }
  if (H.climb) {
    if (d.state === 'climb') { d.mark = null; go(d, 'steer', game); }
    H.climb = false;
  }
  H.outOwed = false;
  endKeep(game);
  loseSandwich(game, P);
}

export function walkScore(game) {
  const H = game.asPeanut && game.asPeanut.walk;
  if (!H) return { places: [], read: 0, overMarks: 0, tricks: 0, pockets: false, dodges: 0, scent: false };
  return { places: H.places.map(q => ({ ...q })), read: H.read, overMarks: H.overMarked.size, tricks: H.tricks,
    pockets: H.pockets, dodges: H.dodges, scent: !!H.scentKept || !!(H.scent && H.scent.found) };
}
