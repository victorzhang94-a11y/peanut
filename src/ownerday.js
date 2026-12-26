import { dateRand } from './parkwalk.js?v=f075809';
import { placeOf, binsOut, rowSlot } from './daily.js?v=f075809';
import { addJob, jobDone, errand, onErrand, atErrand, YARD, washingAt } from './jobs.js?v=f075809';
import { handsFull } from './feeding.js?v=f075809';
import { tipKerb } from './peanutchaos.js?v=f075809';
import { hooks } from './peanut/escape.js?v=f075809';
import { stashAt, TILES } from './peanutschemes.js?v=f075809';
import { atHome } from './peanut/player.js?v=f075809';
import { go, next } from './peanut/core.js?v=f075809';
import { openCell } from './route.js?v=f075809';
import { locked } from './checkpoint.js?v=f075809';
import { cue } from './react.js?v=f075809';
import { clockHours, clockRunning, MOMENTS } from './day.js?v=f075809';
import { sitDown, couchFront, couchSeat, LAP } from './owner.js?v=f075809';
import { inRect } from './geom.js?v=f075809';
import { createTrick, stepTrick, leaveTrick, trickHook } from './tricks.js?v=f075809';
import { createTexts, stepTexts, leaveTexts, textHook, partnerLines } from './texts.js?v=f075809';
import { TEXTS, LET_FINISH } from './ownerwords.js?v=f075809';
import { squatHolds } from './lead.js?v=f075809';
import { lang, joinList } from './lang.js?v=f075809';
import * as G from './zh/grammar.js?v=f075809';
import { createHouse, houseOffers, stepHouse, leaveHouse, houseHook, alarmHook } from './household.js?v=f075809';
import { createCook, stepCook, leaveCook, cookHook, cooking, lunchLeft } from './cook.js?v=f075809';
import { createCouchGame, stepCouchGame, leaveCouchGame, gameHook, gaming } from './couchgame.js?v=f075809';
import { createPartner, stepPartner, leavePartner, partnerHook } from './partner.js?v=f075809';
import { createAround, stepAround, leaveAround, aroundHook } from './heraround.js?v=f075809';
import { createToilet, stepToilet, leaveToilet, toiletHook } from './toilet.js?v=f075809';
import { createBody, stepBody, leaveBody } from './ownerbody.js?v=f075809';
import { createMyVoice, stepMyVoice, leaveMyVoice, voiceHook } from './ownervoice.js?v=f075809';
import { stepQuiet } from './quiet.js?v=f075809';
import { stepTalk, talkHook } from './talk.js?v=f075809';
import { createNeeds, stepNeeds, needHook } from './ownerneeds.js?v=f075809';
import { createWalkDay, stepWalkDay, leaveWalkDay, walkHook } from './walkday.js?v=f075809';
import { benchSpots } from './offers.js?v=f075809';
import { sitBench } from './game.js?v=f075809';
import { createLost, stepLost, leaveLost, lostHook, lostPick, holdLost } from './lostthings.js?v=f075809';
import { lostOffer } from './offers.js?v=f075809';
import { createOut, stepOut, leaveOut, outHook } from './gotout.js?v=f075809';
import { createPower, stepPower, leavePower, powerHook } from './powercut.js?v=f075809';
import { createNextParcel, stepNextParcel, leaveNextParcel, parcelHook } from './nextparcel.js?v=f075809';
import { parcelOffers } from './offers.js?v=f075809';
import { textLine } from './texts.js?v=f075809';
import { stepHerMoments, iconHook } from './hermoments.js?v=f075809';
import { createWorldPlay, stepWorldPlay, leaveWorldPlay, worldHook } from './worldplay.js?v=f075809';
import { createHits, stepHits, leaveHits, hitHook } from './payoffs.js?v=f075809';
import { createFoiled, stepFoiled, leaveFoiled, foiledHook, foilAt } from './foiled.js?v=f075809';
import { createLater, stepLater, leaveLater, laterHook } from './laterpay.js?v=f075809';
import { grubbyHook } from './grubby.js?v=f075809';
import { createVacRun, stepVacRun, leaveVacRun, vacOffers, vacHook } from './vacrun.js?v=f075809';
import { cupHook } from './coffee.js?v=f075809';
import { sinkHook } from './sink.js?v=f075809';
import { stoveHook } from './stove.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';
import { sayable } from './withher.js?v=f075809';
import { acting } from './doing.js?v=f075809';

export const ITEMS = ['sock', 'remote', 'shoe'];

export const CRIMES = { 'bins:tipped': 'facepalm', 'sock:grab': 'laugh', 'pot:dig': 'facepalm', 'stash:get': 'laugh', 'yard:in': 'laugh', 'fridge:sausages': 'facepalm', 'cook:stole': 'laugh',
  'bins:chase': 'laugh', 'grubby:couch': 'facepalm', 'vac:ride': 'laugh' };

export const ownerOn = game => !!game.ownerDay;

const hourIn = (r, [from, to]) => Math.round((from + r() * (to - from)) * 20) / 20;

export function ownerPicks(date, who = 'victor') {
  const T = TUNE.ownerDay;
  const kinds = T.trick.kinds, trick = kinds[Math.min(kinds.length - 1, Math.floor(dateRand(date, 'ownerTrick')() * kinds.length))];
  const rs = dateRand(date, 'ownerStash'), [lo, hi] = T.stash.count;
  const count = lo + Math.min(hi - lo, Math.floor(rs() * (hi - lo + 1)));
  const pool = [...ITEMS], stash = [];
  for (let i = 0; i < count; i++) stash.push({ what: pool.splice(Math.min(pool.length - 1, Math.floor(rs() * pool.length)), 1)[0], at: hourIn(rs, T.stash.hours) });
  stash.sort((a, b) => a.at - b.at);
  const rp = dateRand(date, 'ownerPot');
  return { trick, stash, pot: rp() < T.pot.days ? hourIn(rp, T.pot.hours) : null, texts: textPicks(date, who), house: housePicks(date), lost: lostPick(date), event: eventPick(date) };
}

const EVENTS = ['out', 'power', 'parcel'];
export function eventPick(date) {
  const r = dateRand(date, 'ownerEvent');
  if (!(r() < TUNE.ownerDay.event.days)) return null;
  return EVENTS[Math.min(EVENTS.length - 1, Math.floor(r() * EVENTS.length))];
}

function housePicks(date) {
  const T = TUNE.ownerDay.house, r = dateRand(date, 'ownerHouse');
  if (!(r() < T.days)) return null;
  return r() < 0.5 ? { kind: 'vacuum', at: T.vacAt } : { kind: 'fridge', at: hourIn(r, T.fridgeHours) };
}

function textPicks(date, who) {
  const T = TUNE.ownerDay.texts, r = dateRand(date, 'ownerTexts'), [lo, hi] = T.count, STEP = 20;
  const n = lo + Math.min(hi - lo, Math.floor(r() * (hi - lo + 1)));
  const gap = Math.ceil(T.gap * STEP - 1e-9), from = Math.round(T.hours[0] * STEP), slack = Math.round((T.hours[1] - T.hours[0]) * STEP) - (n - 1) * gap;
  const offs = Array.from({ length: n }, () => Math.floor(r() * (slack + 1))).sort((a, b) => a - b);
  const kinds = Object.keys(TEXTS), left = Object.fromEntries(kinds.map(k => [k, (k === 'partner' ? partnerLines(who) : TEXTS[k]).map((_, i) => i)]));
  return offs.map((o, k) => {
    const kind = kinds[Math.min(kinds.length - 1, Math.floor(r() * kinds.length))];
    return { at: (from + o + k * gap) / STEP, kind, i: left[kind].splice(Math.min(left[kind].length - 1, Math.floor(r() * left[kind].length)), 1)[0] };
  });
}

function binSpot(game, which, i = null) {
  const T = TUNE.ownerDay.bins, K = TUNE.daily.bins.kerb, row = game.world.things.find(t => t.kind === 'wheelie_bins');
  if (i !== null) {
    const slot = rowSlot(game, i), at = which === 'row' ? [T.row[0], slot[1]] : [K[i][0], T.kerb[1]];
    return { id: (which === 'row' ? 'binRow' : 'binKerb') + (i + 1), at, look: which === 'row' ? slot : [...K[i]], area: 'driveway' };
  }
  const look = which === 'row' ? (row ? [row.x, row.z] : T.row) : [(K[0][0] + K[1][0]) / 2, (K[0][1] + K[1][1]) / 2];
  const spot = { id: which === 'row' ? 'binRow' : 'binKerb', at: [...T[which]], look, area: 'driveway' };
  const r = [0, 1].map(k => binSpot(game, 'row', k)), k = [0, 1].map(n => binSpot(game, 'kerb', n));
  spot.steps = which === 'row' ? [r[0], k[0], r[1], k[1]] : [k[0], r[0], k[1], r[1]];
  return spot;
}

export function createOwnerDay(game) {
  if (game.offers) for (let i = game.offers.length - 1; i >= 0; i--) if (game.offers[i].ownerDay) game.offers.splice(i, 1);
  if (!game.ownerDayOn || !game.daily) return null;
  const picks = ownerPicks(game.date, game.who), T = TUNE.ownerDay.stash, at = stashAt(game.world);
  if (game.offers) game.offers.push({ key: 'lookCouch', ownerDay: true, at: () => at, reach: T.look, sight: false, rank: T.rank,
    when: g => ownerOn(g) && !g.asPeanut && !!g.day && !g.day.ended && youFree(g) });
  const me = [0, 0], atMe = g => { me[0] = g.owner.x; me[1] = g.owner.z; return me; };
  if (game.offers) game.offers.push({ key: 'nap', ownerDay: true, at: atMe, reach: Infinity, sight: false, rank: TUNE.ownerDay.nap.rank, when: canDoze },
    { key: 'napUp', ownerDay: true, at: atMe, reach: Infinity, sight: false, rank: 0, when: g => ownerOn(g) && !!g.ownerDay.nap });
  if (game.offers) game.offers.push(...houseOffers(game));
  if (game.offers) game.offers.push(...vacOffers(game));
  if (game.offers) game.offers.push(lostOffer(game));
  if (game.offers) game.offers.push(...parcelOffers(game));
  const P = TUNE.ownerDay.pot;
  if (game.offers) game.offers.push({ key: 'movePot', ownerDay: true, at: () => potPlace(game).at, reach: P.moveReach, sight: true, rank: P.moveRank, when: canMovePot });
  return {
    picks, log: [], walk: createWalkDay(game), fetch: { best: 0, last: null }, lost: createLost(game), out: createOut(game), power: createPower(game), nextParcel: createNextParcel(game), thinks: [],
    stash: { runs: picks.stash.map(s => ({ what: s.what, at: s.at, state: 'due' })), items: [], found: 0 },
    sock: { state: 'line', x: 0, z: 0, t: 0 },
    pinch: game.handsOnOn && dateRand(game.date, 'washSock')() < TUNE.hands.wash.sockDays ? 'due' : null,
    pot: { state: 'up', soil: [] },
    hose: { t: 0, done: false },
    nap: null, yard: false, hits: createHits(game), foiled: createFoiled(game), trick: createTrick(game), texts: createTexts(game), house: createHouse(game), vacRun: createVacRun(game), cook: createCook(game), couchGame: createCouchGame(game), partner: createPartner(game), around: createAround(game), later: createLater(game), voice: createMyVoice(game), needs: createNeeds(game), body: createBody(game),
    toilet: createToilet(game),
    bins: { tipped: false, row: binSpot(game, 'row'), kerb: binSpot(game, 'kerb') },
    world: createWorldPlay(game),
  };
}

export function itemHome(game, what) {
  if (what === 'sock') {
    const S = game.ownerDay && game.ownerDay.sock;
    if (S && S.state === 'lying') return [S.x, S.z];
    const a = game.world.things.find(t => t.id === 'clothes_airer');
    return [a.x, a.z];
  }
  const p = placeOf(game, what === 'remote' ? 'remote' : 'shoeRack');
  return [p[0], p[1]];
}

export function note(game, kind, extra = {}) {
  game.ownerDay.log.push({ kind, at: clockHours(game.day), ...extra });
}

export function stepOwnerDay(game, dt, from) {
  const OD = game.ownerDay;
  if (!OD) return;
  if (!squatHolds(game)) OD.letFinish = false;
  holdLost(game);
  stepTexts(game, dt);
  stepWalkDay(game, dt, from);
  stepLost(game, dt, from);
  stepOut(game, dt);
  stepPower(game, dt);
  stepNextParcel(game, dt);
  stepBinDay(game, OD);
  stepSock(game, OD, dt);
  stepStash(game, OD, dt);
  stepYard(game, OD);
  stepPot(game, OD, dt);
  stepFoiled(game, dt, from);
  stepHouse(game, dt, from);
  stepVacRun(game, dt, from);
  stepCook(game, dt, from);
  stepCouchGame(game, dt, from);
  stepPartner(game, dt, from);
  stepAround(game, dt, from);
  stepLater(game, dt, from);
  stepHeat(game, OD, dt, from);
  stepNap(game, OD, dt, from);
  for (let i = from; i < game.events.length; i++) {
    const e = game.events[i];
    if ((e === 'fed' || e === 'walk') && !OD.log.some(l => l.kind === e)) note(game, e);
    if (e === 'ball:back' && OD.fetch.last > OD.fetch.best) OD.fetch.best = OD.fetch.last;
  }
  stepTrick(game, dt, from);
  stepHerMoments(game, game.events);
  stepHits(game, dt, from);
  stepWorldPlay(game, dt, from);
  stepMyVoice(game, from);
  stepThinks(game);
  stepNeeds(game);
  stepToilet(game, dt);
  stepBody(game, dt, from);
  const g = game.dog.gesture;
  if (g && !game.asPeanut && (g.t += dt) >= g.dur - EPS) game.dog.gesture = null;
  stepTalk(game, dt, from);
  stepQuiet(game, dt);
}

const EPS = 1e-6;
const has = (game, kind) => game.jobs.list.some(j => j.kind === kind);


const keyOf = q => (q.key !== undefined ? q.key : q.text);
export function youThink(game, text, key = text) {
  const OD = game.ownerDay;
  if (!OD || !text || game.asPeanut || !sayable(game, text)) return false;
  if ((game.thought && keyOf(game.thought) === key) || OD.thinks.some(e => keyOf(e) === key)) return true;
  OD.thinks.push({ text, key, at: game.day ? clockHours(game.day) : 0 });
  stepThinks(game);
  return true;
}

function stepThinks(game) {
  const Q = game.ownerDay.thinks;
  if (!Q.length) return;
  if (game.asPeanut || !game.day || game.day.ended) { Q.length = 0; return; }
  const hour = clockHours(game.day), late = TUNE.ownerDay.needs.late;
  while (Q.length && (hour >= Q[0].at + late - EPS || !sayable(game, Q[0].text))) Q.shift();
  if (!Q.length || game.owner.inBed || game.thought || textLine(game) || acting(game)) return;
  const q = Q.shift();
  game.thought = { text: q.text, t: TUNE.ownerDay.thoughts.for, pop: true, who: 'you', ...(q.key !== undefined && { key: q.key }) };
}

function stepBinDay(game, OD) {
  const d = game.daily;
  if (!game.jobs || !game.day || game.day.ended || game.asPeanut || d.twist !== 'bin') return;
  const B = TUNE.daily.bins, hour = clockHours(game.day);
  if (hour >= B.out[0] - EPS && !has(game, 'binsOut')) addJob(game, 'binsOut', OD.bins.row);
  const inAt = game.handsOnOn ? TUNE.hands.bins.inFrom : B.out[1];
  if (hour >= inAt - EPS && jobDone(game, 'binsOut') && !has(game, 'binsIn')) addJob(game, 'binsIn', OD.bins.kerb);
  if (OD.bins.tipped || d.tipped !== null || !binsOut(game) || !game.dog.loose) return;
  const dog = game.dog, reach = TUNE.ownerDay.bins.tipReach;
  if (!B.kerb.some(k => Math.hypot(dog.x - k[0], dog.z - k[1]) <= reach)) return;
  if (!tipKerb(game)) return;
  OD.bins.tipped = true;
  cue(dog, 'binJump');
  game.events.push('bins:tipped');
  note(game, 'binTipped');
  addJob(game, 'spill', OD.bins.kerb);
}


export function letFinish(game) {
  const OD = game.ownerDay;
  if (!OD || OD.letFinish || !squatHolds(game)) return false;
  OD.letFinish = true;
  return youThink(game, LET_FINISH, 'letFinish');
}

export function youIdle(game) {
  const o = game.owner, J = game.jobs;
  return !o.inBed && !o.couch && !o.swimming && !o.carrying && !(o.bowledT > 0) && !game.use && !game.bench && !game.fading && !locked(game) &&
    !(J && (J.chair || J.stretch)) && !(game.handsOnOn && handsFull(game) && o.hands !== 'lunch');
}
export const youFree = game => youIdle(game) && !(cooking(game) && !lunchLeft(game)) && !gaming(game);

const ARRIVED = new WeakMap();
const work = OD => { let w = ARRIVED.get(OD); if (!w) ARRIVED.set(OD, w = { nose: 0, tryT: 0, sock: 0, sockTry: 0, potOn: false, digging: false, dig: 0, potTry: 0 }); return w; };
const FREE = new Set(['roam', 'follow']);
export function stashList(items, who) {
  if (lang() === 'zh') return joinList(items.map(w => G.stashThing(w, who)));
  const his = who === 'you' ? 'your' : who === 'victor' ? 'his' : who === 'emily' ? 'her' : '{his}';
  return joinList(items.map(w => w === 'sock' ? 'a sock' : w === 'remote' ? 'the remote' : his + ' shoe'));
}
export const behindCouch = items => (lang() === 'zh' ? G.behindCouch(stashList(items, 'you')) : 'Behind the couch: ' + stashList(items, 'you') + '.');

export function lookBehind(game) {
  const OD = game.ownerDay, S = OD.stash, items = S.items.slice();
  if (!items.length) { game.events.push('stash:none'); return 'none'; }
  S.items.length = 0;
  S.found += items.length;
  if (OD.sock.state === 'stashed') sockEnd(game, 'back');
  cue(game.owner, 'crouch');
  note(game, 'stashFound', { items });
  OD.foiled.stashFound = true;
  game.events.push('stash:found');
  game.msg.text = behindCouch(items); game.msg.left = TUNE.game.msgSeconds;
  return 'found';
}

export function openNear(game, p) {
  const g = game.grid;
  if (!g || openCell(g, p[0], p[1])) return [p[0], p[1]];
  for (let r = g.cell; r <= TUNE.ownerDay.stash.spot; r += g.cell) {
    for (let k = 0; k < 16; k++) {
      const x = p[0] + Math.cos(k * Math.PI / 8) * r, z = p[1] + Math.sin(k * Math.PI / 8) * r;
      if (openCell(g, x, z)) return [x, z];
    }
  }
  return [p[0], p[1]];
}

export function sendable(game) {
  const d = game.dog;
  return !d.player && !d.onLead && !d.loose && !d.frenzy && !d.want && !d.holds && FREE.has(d.state) && atHome(game, d.x, d.z);
}

export function errandDue(game) {
  const OD = game.ownerDay, hour = game.day ? clockHours(game.day) : 0, S = OD.sock;
  return OD.stash.runs.some(r => r.state === 'due' && hour >= r.at - EPS) || (S.state === 'lying' && hour < (S.at ?? TUNE.daily.gust.at) + TUNE.ownerDay.sock.errand) || S.state === 'up' || OD.pot.state === 'due' || movedDue(OD, hour);
}

const COME = new Set(['roam', 'follow', 'ask', 'content']);
export function comeable(game) {
  const d = game.dog;
  return !d.player && !game.asPeanut && !d.onLead && !d.loose && !d.frenzy && !d.holds && COME.has(d.state) && atHome(game, d.x, d.z);
}

function itemBack(game) {
  const OD = game.ownerDay, d = game.dog;
  if (d.holds === 'sock' && OD.sock.state === 'held') sockEnd(game, 'back');
  d.holds = null;
  game.events.push('item:back');
}


function sockEnd(game, how) {
  game.ownerDay.sock.state = how === 'stashed' ? 'stashed' : 'back';
  note(game, 'sockEnd', { how });
}

function dropSpot(game) {
  const a = game.world.things.find(t => t.id === 'clothes_airer'), dir = TUNE.daily.sway.dir, drop = TUNE.daily.gust.drop;
  return [a.x + dir[0] * drop, a.z + dir[1] * drop];
}

function stepSock(game, OD, dt) {
  const S = OD.sock, T = TUNE.ownerDay.sock, d = game.dog, o = game.owner, w = work(OD);
  if (!game.day || game.asPeanut) return;
  if (game.day.ended) {
    if (d.holds === 'sock' && S.state === 'held') itemBack(game);
    if (d.state === 'keep') go(d, next(d), game);
    return;
  }
  if (S.state === 'line' && game.daily.gusted) { [S.x, S.z] = dropSpot(game); S.state = 'lying'; S.t = 0; S.at = TUNE.daily.gust.at; }
  if (S.state === 'stashed' && !OD.stash.items.includes('sock')) sockEnd(game, 'back');
  pinch(game, OD);
  if (S.state !== 'lying' && S.state !== 'up' && onErrand(d, 'sock')) go(d, next(d), game);
  if (S.state === 'lying' || S.state === 'up') {
    if (S.state === 'lying' && Math.hypot(o.x - S.x, o.z - S.z) <= T.pick) {
      S.state = 'back'; game.events.push('sock:back');
      if (onErrand(d, 'sock')) go(d, next(d), game);
      return;
    }
    if (!onErrand(d, 'sock')) { w.sock = 0; w.sockTry -= dt; }
    else if (atErrand(d, 'sock') && (w.sock += dt) >= TUNE.ownerDay.stash.getFor - EPS) {
      const from = S.state === 'up' ? S.from : null;
      if (from) { OD.pinch = 'done'; S.from = null; }
      d.holds = 'sock'; S.state = 'held'; S.t = 0;
      game.events.push('sock:grab');
      note(game, 'sock', from ? { pinch: from } : {});
      go(d, 'keep', game);
      return;
    }
    if (!onErrand(d, 'sock') && w.sockTry <= 0 && sendable(game) && !OD.stash.runs.some(r => r.state === 'on')) {
      w.sockTry = TUNE.ownerDay.stash.retry;
      errand(game, 'wanderIn', openNear(game, [S.x, S.z]), [S.x, S.z], TUNE.ownerDay.stash.getFor * 2, 'sock');
    }
    return;
  }
  if (S.state !== 'held') return;
  if (game.events.includes('visitor:came') || game.events.includes('call:parcel')) {
    itemBack(game);
    if (d.state === 'keep' || onErrand(d, 'stash:put')) go(d, next(d), game);
    return;
  }
  if (d.state === 'keep') {
    if (Math.hypot(d.x - o.x, d.z - o.z) <= T.grab) {
      d.holds = null; sockEnd(game, 'caught');
      game.events.push('sock:caught');
      return go(d, next(d), game);
    }
    if ((S.t += dt) >= T.keepFor) {
      go(d, next(d), game);
      if (!carryOn(game)) { go(d, 'keep', game); S.t -= TUNE.ownerDay.stash.retry; }
    }
  } else if (onErrand(d, 'stash:put') && atErrand(d, 'stash:put') && !OD.stash.runs.some(r => r.state === 'on')) {
    if (!OD.stash.items.includes('sock')) OD.stash.items.push('sock');
    d.holds = null; sockEnd(game, 'stashed');
    game.events.push('stash:put');
  }
}

function pinch(game, OD) {
  const S = OD.sock, d = game.dog;
  if (OD.pinch !== 'due') return;
  const at = washingAt(game);
  if (S.state === 'up' && at !== S.from) {
    S.state = 'line'; S.from = null; OD.pinch = 'done';
    if (onErrand(d, 'sock')) go(d, next(d), game);
    return;
  }
  if (S.state !== 'line' || !at || !sendable(game)) return;
  const p = pinchAt(game, at);
  if (!p || Math.hypot(d.x - p[0], d.z - p[1]) > TUNE.hands.wash.sockNear + EPS) return;
  S.state = 'up'; S.from = at; S.x = p[0]; S.z = p[1]; S.t = 0;
  work(OD).sockTry = 0; work(OD).sock = 0;
}
function pinchAt(game, at) {
  const w = game.world;
  if (at === 'washer') return w.washBasket ? [w.washBasket.x, w.washBasket.z] : null;
  const line = w.things.find(t => t.id === 'wall_clothesline');
  return line ? [line.x, line.z] : null;
}

function carryOn(game) {
  const at = stashAt(game.world);
  return errand(game, 'wanderIn', openNear(game, at), at, TUNE.ownerDay.stash.getFor, 'stash:put');
}

function stepStash(game, OD, dt) {
  const d = game.dog, S = OD.stash, T = TUNE.ownerDay.stash;
  for (const r of S.runs) if (r.state === 'due' && r.what === 'sock' && (OD.sock.state === 'held' || OD.sock.state === 'stashed')) r.state = 'dropped';
  if (!game.day || game.day.ended || game.asPeanut) return;
  const hour = clockHours(game.day), w = work(OD);
  let on = S.runs.find(r => r.state === 'on') || null;
  for (const r of S.runs) {
    if ((r.state === 'due' || r.state === 'on') && hour >= r.at + T.late - EPS) { r.state = 'dropped'; if (r === on) on = null; }
  }
  if (on) {
    const put = d.holds === on.what;
    if (!onErrand(d, put ? 'stash:put' : 'stash:get')) on.state = 'due', on = null;
    else if (!put) {
      if (atErrand(d, 'stash:get') && (w.nose += dt) >= T.getFor - EPS) {
        d.holds = on.what;
        if (on.what === 'sock' && OD.sock.state === 'up') { OD.pinch = 'done'; OD.sock.from = null; }
        if (on.what === 'sock' && OD.sock.state !== 'held') { OD.sock.state = 'held'; note(game, 'sock', { run: true }); }
        game.events.push('stash:get');
        if (!carryOn(game)) { itemBack(game); on.state = 'due'; on = null; w.tryT = T.retry; }
      }
    } else if (atErrand(d, 'stash:put') && !foilAt(game, 'stash', 'stash:put')) {
      if (!S.items.includes(on.what)) S.items.push(on.what);
      d.holds = null;
      if (on.what === 'sock') sockEnd(game, 'stashed');
      on.state = 'done';
      game.events.push('stash:put');
      note(game, 'stashPut', { what: on.what });
      on = null;
    }
  }
  if (d.holds && !onErrand(d, 'stash:put') && d.state !== 'keep') itemBack(game);
  if (on || d.holds) return;
  w.tryT -= dt;
  const run = S.runs.find(r => r.state === 'due' && hour >= r.at - EPS && !(r.what === 'sock' && OD.sock.state === 'up'));
  if (!run || w.tryT > 0 || !sendable(game)) return;
  w.tryT = T.retry;
  const home = itemHome(game, run.what);
  if (errand(game, 'wanderIn', openNear(game, home), home, T.getFor * 2, 'stash:get')) { run.state = 'on'; w.nose = 0; }
}


export function looseFirst(game, dog, ok = () => true) {
  const OD = game.ownerDay;
  if (!OD || game.asPeanut) return null;
  const B = TUNE.daily.bins, near = p => Math.hypot(dog.x - p[0], dog.z - p[1]);
  if (binsOut(game) && game.daily.tipped === null && !OD.bins.tipped) {
    const hx = -Math.sin(B.heading) * TUNE.ownerDay.bins.stepOff, hz = -Math.cos(B.heading) * TUNE.ownerDay.bins.stepOff;
    for (const k of [...B.kerb].sort((a, b) => near(a) - near(b))) if (ok(k[0] + hx, k[1] + hz)) return { kind: 'sniff', x: k[0] + hx, z: k[1] + hz, owner: 'bin' };
  }
  const yards = (game.spots || []).filter(s => s.where === 'yard').sort((a, b) => near([a.x, a.z]) - near([b.x, b.z]));
  for (const s of yards) if (ok(s.x, s.z)) return { kind: 'sniff', x: s.x, z: s.z, owner: 'yard' };
  return null;
}

hooks.first = looseFirst;

function stepYard(game, OD) {
  const d = game.dog;
  if (!d.loose) { OD.yard = false; return; }
  if (OD.yard || !game.day || game.day.ended || game.asPeanut) return;
  const reach = TUNE.ownerDay.yard.reach + EPS;
  if (!(game.spots || []).some(s => s.where === 'yard' && Math.hypot(d.x - s.x, d.z - s.z) <= reach)) return;
  OD.yard = true;
  game.events.push('yard:in');
  note(game, 'yard');
}


export const potUp = game => !game.ownerDay || game.ownerDay.pot.state !== 'dug' || jobDone(game, 'repot');

let potBox = null;
export function potRects(game, out) {
  const OD = game.ownerDay;
  if (!OD || !game.parkChaosOn || game.asPeanut || OD.pot.state === 'moved' || !potUp(game)) return out;
  if (!potBox) { const T = TUNE.ownerDay.pot, [x, z] = T.place.at; potBox = [x - T.r, z - T.r, x + T.r, z + T.r]; }
  out.push(potBox);
  return out;
}

export const potPlace = game => (game && game.parkChaosOn ? TUNE.ownerDay.pot.place : TUNE.ownerDay.pot);

const SOIL_ANGLE = 2.399963;
const SOIL_STEP = 0.618034;
const potSpot = game => ({ id: 'pot', at: [...potPlace(game).stand], look: [...potPlace(game).at], area: 'alfresco' });

function potDug(game, OD) {
  const T = TUNE.ownerDay.pot, P = OD.pot, at = potPlace(game).at;
  P.state = 'dug';
  P.soil = [];
  for (let k = 0; k < T.soil; k++) {
    const a = k * SOIL_ANGLE, r = T.soilR[0] + (T.soilR[1] - T.soilR[0]) * ((k * SOIL_STEP) % 1);
    P.soil.push({ x: at[0] + Math.sin(a) * r, z: at[1] + Math.cos(a) * r });
  }
  game.events.push('pot:dug');
  note(game, 'potDug');
  addJob(game, 'repot', potSpot(game));
}

function stepPot(game, OD, dt) {
  const P = OD.pot, T = TUNE.ownerDay.pot, d = game.dog, w = work(OD);
  if (OD.picks.pot == null || !game.jobs || !game.day || game.asPeanut || P.state === 'saved') return;
  if (P.state === 'dug') {
    if (!has(game, 'repot')) addJob(game, 'repot', potSpot(game));
    return;
  }
  if (game.day.ended) { if (onErrand(d, 'pot')) go(d, next(d), game); return; }
  const hour = clockHours(game.day);
  if (P.state === 'moved') { stepMovedPot(game, OD, dt, hour); return; }
  if (P.state === 'up') { if (hour < OD.picks.pot - EPS) return; P.state = 'due'; }
  if (w.potOn) {
    if (!onErrand(d, 'pot')) {
      w.potOn = false; w.digging = false; w.dig = 0;
      P.state = 'saved';
      game.events.push('pot:saved');
      return;
    }
    if (!atErrand(d, 'pot')) return;
    if (!w.digging) { w.digging = true; game.events.push('pot:dig'); }
    if (!d.cue || d.cue.kind !== 'dig') cue(d, 'dig', TUNE.react.cues.dig); else d.cue.t = 0;
    if ((w.dig += dt) >= T.digFor - EPS) {
      w.potOn = false; w.digging = false; w.dig = 0;
      potDug(game, OD);
      go(d, next(d), game);
    }
    return;
  }
  if (hour >= OD.picks.pot + T.late - EPS) { P.state = 'saved'; return; }
  w.potTry -= dt;
  if (w.potTry > 0 || !sendable(game)) return;
  w.potTry = TUNE.ownerDay.stash.retry;
  if (errand(game, 'wanderIn', openNear(game, potPlace(game).stand), potPlace(game).at, T.digFor * 2, 'pot')) { w.potOn = true; w.digging = false; w.dig = 0; }
}


function canMovePot(game) {
  const OD = game.ownerDay, day = game.day;
  if (!OD || game.asPeanut || !day || day.ended || !youFree(game)) return false;
  return (OD.pot.state === 'up' || OD.pot.state === 'due') && !work(OD).digging;
}

export function movePot(game) {
  if (!canMovePot(game)) return false;
  game.ownerDay.pot.state = 'moved';
  cue(game.owner, 'crouch', TUNE.ownerDay.pot.liftFor);
  game.events.push('pot:moved');
  return true;
}

function movedDue(OD, hour) {
  const at = OD.picks.pot;
  return OD.pot.state === 'moved' && at != null && hour >= at - EPS && hour < at + TUNE.ownerDay.pot.late - EPS && !OD.foiled.done.has('pot');
}

function stepMovedPot(game, OD, dt, hour) {
  const T = TUNE.ownerDay.pot, d = game.dog, w = work(OD);
  if (w.potOn || onErrand(d, 'pot')) {
    if (!onErrand(d, 'pot')) { w.potOn = false; return; }
    w.potOn = true;
    if (!atErrand(d, 'pot') || foilAt(game, 'pot', 'pot')) return;
    w.potOn = false;
    go(d, next(d), game);
    return;
  }
  if (!movedDue(OD, hour)) return;
  w.potTry -= dt;
  if (w.potTry > 0 || !sendable(game)) return;
  w.potTry = TUNE.ownerDay.stash.retry;
  if (errand(game, 'wanderIn', openNear(game, potPlace(game).stand), potPlace(game).at, T.digFor * 2, 'pot')) w.potOn = true;
}


function roomOf(game, x, z) {
  for (let i = 0; i < game.places.length; i++) if (inRect(x, z, game.places[i][1])) return game.places[i][0];
  return null;
}

function stepHeat(game, OD, dt, from) {
  const d = game.dog, H = OD.hose, T = TUNE.ownerDay.hose;
  if (!game.day || game.day.ended || game.asPeanut || game.daily.twist !== 'hot') return;
  for (let i = from; i < game.events.length; i++) {
    if (game.events[i] !== 'cooled' || !TILES.has(roomOf(game, d.x, d.z))) continue;
    d.zoom = Math.max(0, d.zoom - TUNE.daily.hot.flopCalm);
    game.events.push('tiles:settled');
    note(game, 'tiles');
  }
  if (!game.on || !game.on.hose) { H.t = 0; H.done = false; return; }
  if (d.state !== 'snap' || !d.thing.at || !YARD.has(roomOf(game, d.x, d.z))) return;
  if ((H.t += dt) >= T.cuddleFor - EPS && !H.done) {
    H.done = true;
    d.heat = 0;
    d.zoom = Math.max(0, d.zoom - T.calm);
    game.events.push('hose:cuddle');
    note(game, 'hose');
  }
}


export const STOPS = new Set(['work:meeting', 'work:call', 'work:urgent']);
const inLap = d => d.state === 'lap' && !!d.thing && d.thing.at;

function canDoze(game) {
  const OD = game.ownerDay, day = game.day, o = game.owner, d = game.dog;
  return ownerOn(game) && !OD.nap && !game.asPeanut && game.pace === 'cozy' && game.daily.twist === 'grey' && !!day && !day.ended && !day.moments.bedtime &&
    clockHours(day) < TUNE.day.bedtime - EPS && o.couch === 'sit' && inLap(d) && !locked(game) && !game.fading && !gaming(game);
}

export function doze(game) {
  if (!canDoze(game)) return false;
  game.ownerDay.nap = { t: 0, cuddled: false };
  game.owner.dozing = true;
  clockRunning(game, 'nap', true);
  game.events.push('nap:start');
  return true;
}

function endNap(game) {
  const OD = game.ownerDay;
  if (!OD || !OD.nap) return false;
  OD.nap = null;
  game.owner.dozing = false;
  clockRunning(game, 'nap', false);
  game.events.push('nap:up');
  return true;
}
export const wakeUp = endNap;

function stepNap(game, OD, dt, from) {
  const N = OD.nap, day = game.day, d = game.dog;
  if (!N) return;
  let over = game.asPeanut || !day || day.ended || day.moments.bedtime || clockHours(day) >= TUNE.day.bedtime - EPS || game.owner.couch !== 'sit' || !inLap(d);
  for (let i = from; i < game.events.length && !over; i++) {
    const e = game.events[i];
    over = STOPS.has(e) || (e.startsWith('moment:') && MOMENTS.includes(e.slice(7)));
  }
  if (over) { endNap(game); return; }
  d.thing.left = Math.max(d.thing.left, TUNE.things.sitFor);
  if ((N.t += dt) >= TUNE.ownerDay.nap.cuddleFor - EPS && !N.cuddled) {
    N.cuddled = true;
    game.events.push('nap:cuddle');
    note(game, 'nap');
  }
}

export function leaveOwnerDay(game) {
  const OD = game.ownerDay;
  if (!OD) return;
  endNap(game);
  leaveTexts(game);
  leaveWalkDay(game);
  leaveLost(game);
  leaveOut(game);
  leavePower(game);
  leaveNextParcel(game);
  OD.thinks.length = 0;
  leaveHouse(game);
  leaveVacRun(game);
  leaveCook(game);
  leaveCouchGame(game);
  leavePartner(game);
  leaveAround(game);
  leaveLater(game);
  leaveToilet(game);
  leaveBody(game);
  leaveMyVoice(game);
  leaveTrick(game);
  leaveHits(game);
  leaveFoiled(game);
  leaveWorldPlay(game);
  OD.hose.t = 0; OD.hose.done = false;
  if (OD.sock.state === 'up') { OD.sock.state = 'line'; OD.sock.from = null; }
  if (game.dog.holds) itemBack(game);
  if (game.dog.state === 'keep') go(game.dog, next(game.dog), game);
  const w = work(OD);
  if (w.potOn || onErrand(game.dog, 'pot')) { w.potOn = false; w.digging = false; w.dig = 0; if (onErrand(game.dog, 'pot')) go(game.dog, next(game.dog), game); }
  const hour = game.day ? clockHours(game.day) : 0;
  for (const r of OD.stash.runs) if (r.state === 'on') r.state = hour >= r.at + TUNE.ownerDay.stash.late - EPS ? 'dropped' : 'due';
}

function lazyHook(game) {
  const b = benchSpots(game.lay, game).find(q => q.lazy), o = game.owner, d = game.dog;
  if (!b || game.bench) return;
  Object.assign(o, { x: b.at[0], z: b.at[1], vx: 0, vz: 0, heading: b.heading, inBed: false, couch: false, ground: false });
  Object.assign(d, { x: b.leg[0], z: b.leg[1], vx: 0, vz: 0, heading: b.heading, path: null, target: null, loose: false, want: null, holds: null });
  if (!sitBench(game, true)) return;
  go(d, 'shade', game);
}

export function ownerDayHooks(game, spec) {
  const OD = game.ownerDay;
  if (!OD || !spec) return;
  for (const tok of spec.split(/[;\s]+/).filter(Boolean)) {
    const i = tok.indexOf(':'), what = i < 0 ? tok : tok.slice(0, i), arg = i < 0 ? '' : tok.slice(i + 1);
    if (what === 'stash') {
      for (const it of arg.split(',')) {
        if (!ITEMS.includes(it) || OD.stash.items.includes(it)) continue;
        OD.stash.items.push(it);
        for (const r of OD.stash.runs) if (r.what === it) r.state = 'done';
      }
    } else if (what === 'sock' || what === 'keep') {
      const d = game.dog, S = OD.sock;
      if (S.state === 'held' || S.state === 'stashed') continue;
      [S.x, S.z] = dropSpot(game);
      S.state = 'lying'; S.t = 0; S.at = game.day ? clockHours(game.day) : TUNE.daily.gust.at;
      if (what === 'keep') {
        if (d.holds) itemBack(game);
        d.holds = 'sock'; S.state = 'held';
        go(d, 'keep', game);
      }
    } else if ((what === 'trick' || what === 'try' || what === 'closer') && game.day) {
      trickHook(game, what === 'trick' ? 'clean' : what, arg);
    } else if (what === 'walk') {
      walkHook(game, arg);
    } else if (what === 'bike' || what === 'cat') {
      walkHook(game, what);
    } else if (what === 'fencelock') {
      walkHook(game, 'lock');
    } else if (what === 'lazy') {
      lazyHook(game);
    } else if (what === 'lost') {
      lostHook(game, arg);
    } else if (what === 'out') {
      outHook(game);
    } else if (what === 'power') {
      powerHook(game);
    } else if (what === 'parcel') {
      parcelHook(game, arg);
    } else if (what === 'text') {
      textHook(game, arg);
    } else if (what === 'cook' || what === 'bit' || what === 'lunch') {
      cookHook(game, what === 'lunch' ? tok : what);
    } else if (what === 'vacrun' || what === 'vacjam' || what === 'vacride') {
      vacHook(game, what.slice(3));
    } else if (what === 'grubby') {
      grubbyHook(game, arg || 'on');
    } else if (what === 'coffee') {
      partnerHook(game);
    } else if (what === 'later') {
      laterHook(game, arg);
    } else if (what === 'greet' || what === 'feet') {
      aroundHook(game, what);
    } else if (what === 'toilet') {
      toiletHook(game);
    } else if (what === 'think') {
      voiceHook(game, arg);
    } else if (what === 'need') {
      needHook(game, arg);
    } else if (what === 'game' || what === 'nudge') {
      gameHook(game, what);
    } else if (what === 'vac' || what === 'fridge') {
      houseHook(game, what === 'vac' ? 'vacuum' : 'fridge');
    } else if (what === 'hit') {
      hitHook(game, arg);
    } else if (worldHook(game, what, arg)) {
    } else if (what === 'foiled') {
      foiledHook(game, arg);
    } else if (what === 'icon') {
      iconHook(game, arg);
    } else if (what === 'talk') {
      talkHook(game, arg);
    } else if (what === 'cup') {
      cupHook(game, arg);
    } else if (what === 'sink') {
      sinkHook(game, arg);
    } else if (what === 'stove') {
      stoveHook(game, arg);
      if (arg === 'smoke') alarmHook(game);
    } else if (what === 'cue') {
      const [kind, how = '', t = 1] = arg.split(':');
      game.owner.cue = { kind, how, t: +t, dur: 30, lx: 0, lz: 0 };
    } else if (what === 'pot' && arg === 'moved') {
      if (OD.pot.state !== 'dug') OD.pot.state = 'moved';
    } else if (what === 'pot') {
      if (OD.pot.state !== 'dug' && game.jobs && game.day) potDug(game, OD);
    } else if (what === 'nap' && game.day) {
      const o = game.owner, d = game.dog, f = couchFront(o.seat), seat = couchSeat(o.seat), th = d.thing;
      if (o.couch !== 'sit') sitDown(o);
      d.holds = null; d.want = null; d.onLead = false;
      Object.assign(d, { x: f[0], z: f[1], vx: 0, vz: 0, path: null, target: null });
      Object.assign(th, { id: 'couch', x: f[0], z: f[1], lx: seat[0], lz: seat[1], lapX: seat[0] + LAP, lapZ: seat[1], left: TUNE.things.sitFor, at: true });
      go(d, 'lap', game);
      th.at = true;
      doze(game);
    } else if (what === 'carry' && ITEMS.includes(arg)) {
      const d = game.dog;
      if (!FREE.has(d.state)) go(d, 'roam', game);
      d.holds = null;
      if (!carryOn(game)) continue;
      d.holds = arg;
      let r = OD.stash.runs.find(q => q.what === arg);
      if (!r) OD.stash.runs.push(r = { what: arg, at: clockHours(game.day), state: 'due' });
      r.state = 'on';
    }
  }
}
