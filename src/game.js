import { los, inRect, slideOn } from './geom.js?v=dc17f8a';
import { buildGrid, markDoors, markShape, wayOut } from './nav.js?v=dc17f8a';
import { dailyFor, stepDaily } from './daily.js?v=dc17f8a';
import { makeDoors, updateDoors, toggleDoor, dogCanOpen, occupied } from './doors.js?v=dc17f8a';
import { backDoor, backLatch, backKeep, openBack, screenKeep } from './peanut/backdoor.js?v=dc17f8a';
import { herPull, myPull, applyLead, holdLead, gripK, squatHolds } from './lead.js?v=dc17f8a';
import { createStall, wedged } from './unstick.js?v=dc17f8a';
import { createOwner, getUp, stepOwner, bitten, heal } from './owner.js?v=dc17f8a';
import { afterLead } from './ownerbrain.js?v=dc17f8a';
import { createPeanut, stepPeanut, comingIn, actTreat, actSit, actPull, putLeadOn, actPat, canPat, actOkay, createMeal,
  pickBreakfast, react } from './peanut.js?v=dc17f8a';
import { keepApart } from './bodies.js?v=dc17f8a';
import { startOffers, offer, benchAt, benchFree } from './offers.js?v=dc17f8a';
import { walkClear, herRects, LOOK } from './route.js?v=dc17f8a';
import { cratePose, crateParts, crateHas, cratePoint } from './crate.js?v=dc17f8a';
import { ease } from './ease.js?v=dc17f8a';
import { SAY } from './thingwords.js?v=dc17f8a';
import { sceneryLayout, PARK_SPOT } from './scenery.js?v=dc17f8a';
import { openWorld, carsFor, tyreSpots } from './parkedges.js?v=dc17f8a';
import { areaRects, areaAt } from './areas.js?v=dc17f8a';
import { startAreas, stepAreas } from './areapeople.js?v=dc17f8a';
import { sniffSpots } from './parkwalk.js?v=dc17f8a';
import { createXmas, stepXmas } from './xmas.js?v=dc17f8a';
import { neighbourLayout, lotSolids, POLE_RADIUS } from './neighbours.js?v=dc17f8a';
import { createDay, stepDay, mishap, tuckIn, clockRunning, clockHours, MOMENTS } from './day.js?v=dc17f8a';
import { countDay } from './rating.js?v=dc17f8a';
import { answer, HINTS, COOL } from './peanut/wants.js?v=dc17f8a';
import { setOff, fenceLocked, fenceTug } from './peanut/social.js?v=dc17f8a';
import { bondAbout, bondK } from './bond.js?v=dc17f8a';
import { createFx, stepFx, cue } from './react.js?v=dc17f8a';
import { createPoo, landed, pickUp, binIt, stepPoo, pooOffer, bagsHeld, tally as pooTally } from './poo.js?v=dc17f8a';
import { PARK_CAST, addPerson, stepPeople, placePeople, retireeAbout, hourCast, kidFetch } from './people.js?v=dc17f8a';
import { createNextDoor, stepNextDoor } from './nextdoor.js?v=dc17f8a';
import { PARK_DOGS, addParkDog, createFenceDog, stepParkDogs, leashDogs, keepGap, friendCome } from './parkdogs.js?v=dc17f8a';
import { createTraffic, stepTraffic } from './cars.js?v=dc17f8a';
import { createDrives, stepDrives, settleDrives, parkedRects } from './drives.js?v=dc17f8a';
import { startBump, startLieDown, stepFade, locked, sitsDown } from './checkpoint.js?v=dc17f8a';
import { ROSTER, startVisit, stepVisitor } from './visitor.js?v=dc17f8a';
import { addHelper, startHelper, stepHelper, heardHi } from './helper.js?v=dc17f8a';
import { outfitAt } from './outfits.js?v=dc17f8a';
import { startThings, resetThings, tapThing, stepThings, tally, treatSpot } from './things.js?v=dc17f8a';
import { createTreats } from './peanut/treats.js?v=dc17f8a';
import { handTreat, atHome, bedSide } from './peanut/player.js?v=dc17f8a';
import { startChat, tapChat, stepChat } from './chat.js?v=dc17f8a';
import { createWork, stepWork, atDesk, workTap } from './work.js?v=dc17f8a';
import { createCalls, stepCalls } from './calls.js?v=dc17f8a';
import { createMoments, stepMoments } from './moments.js?v=dc17f8a';
import { createParkTriggers, stepTriggers } from './parktriggers.js?v=dc17f8a';
import { createLadder, stepLadder, ripped } from './ladder.js?v=dc17f8a';
import { stepParkLoose } from './parkloose.js?v=dc17f8a';
import { createQuiet } from './quiet.js?v=dc17f8a';
import { createTalk } from './talk.js?v=dc17f8a';
import { createOwnerDay, stepOwnerDay, lookBehind, doze, wakeUp, note, youThink, movePot, letFinish, potRects } from './ownerday.js?v=dc17f8a';
import { lateHits } from './payoffs.js?v=dc17f8a';
import { pickUpLost, lostBlocks, lostLine } from './lostthings.js?v=dc17f8a';
import { takeParcel, shelfParcel, dropParcel, parcelHeld } from './nextparcel.js?v=dc17f8a';
import { freeVac, shutFridge } from './household.js?v=dc17f8a';
import { sendVac } from './vacrun.js?v=dc17f8a';
import { practise, showMe } from './tricks.js?v=dc17f8a';
import { startCook, grabBit, startLunch, chopLunch, eatLunch } from './cook.js?v=dc17f8a';
import { drinkCup } from './coffee.js?v=dc17f8a';
import { waveTowel } from './stove.js?v=dc17f8a';
import { startGame, stopGame, giveIn, nudging } from './couchgame.js?v=dc17f8a';
import { createJobs, stepJobs, tapJob, holdJob, sitChair, upChair, chairMove, startStretch, endStretch } from './jobs.js?v=dc17f8a';
import { stepWheels } from './wheelie.js?v=dc17f8a';
import { createFeed, stepFeed, foodStep, putFood, handsFull } from './feeding.js?v=dc17f8a';
import { createGrubby, stepGrubby } from './grubby.js?v=dc17f8a';
import { createGarden, stepGarden } from './gardenbed.js?v=dc17f8a';
import { createDiscover, stepDiscover } from './discoveries.js?v=dc17f8a';
import { createTouch, stepTouch } from './touch.js?v=dc17f8a';
import { createToys, stepToys } from './toys.js?v=dc17f8a';
import { ownerTouchOffers, tapOwnerTouch, stepOwnerTouch, OT_KEYS } from './ownertouch.js?v=dc17f8a';
import { timedOf, startDoing, landDoing, reach, quick, stepLines } from './doing.js?v=dc17f8a';
import { createShower, stepShower } from './shower.js?v=dc17f8a';
import { createGusts, stepGusts } from './gusts.js?v=dc17f8a';
import { createMarks, stepMarks } from './grassmarks.js?v=dc17f8a';
import { stepLightMood } from './lightmood.js?v=dc17f8a';
import { createInUse, stepInUse } from './inuse.js?v=dc17f8a';
import { stepDominoes } from './dominoes.js?v=dc17f8a';
import { stepMess } from './mess.js?v=dc17f8a';
import { createHouseDay, stepHouseDay } from './houseday.js?v=dc17f8a';
import { createOwnLife, stepOwnLife } from './ownlife.js?v=dc17f8a';
import { stepNotice } from './notice.js?v=dc17f8a';
import { createGown, gownOffers, changeGown, stepGown } from './gown.js?v=dc17f8a';
import { createFunny, stepFunny } from './funny.js?v=dc17f8a';
import { createHabits, habitsBefore, stepHabits } from './habits.js?v=dc17f8a';
import { stepHoseBite, hoseLead, hoseTugged } from './hosebite.js?v=dc17f8a';
import { funOffers, stepFun, callHer, canToss, tossHer } from './smallfun.js?v=dc17f8a';
import { cuddle, backToBed, stepLieIn } from './liein.js?v=dc17f8a';
import { createMatch, tapMatch, stepMatch, aiSide } from './tugmatch.js?v=dc17f8a';
import { go, next } from './peanut/core.js?v=dc17f8a';
import { walkOver } from './peanut/walk.js?v=dc17f8a';
import { dropCarry, dropSandwich, ourLot, prizeAbout, balkOver, homeArrival, arriveOff, inArms } from './peanut/outing.js?v=dc17f8a';
import { createPicnic, stepPicnic, courtAbout, lapAbout, tapBowl } from './parkplaces.js?v=dc17f8a';
import { stepMorning } from './morningpark.js?v=dc17f8a';
import { stepLife } from './lifehour.js?v=dc17f8a';
import { TANGLE, PARK_EN } from './parkwords.js?v=dc17f8a';
import { wrapHold } from './catwrap.js?v=dc17f8a';
import { overlay } from './lang.js?v=dc17f8a';
import { sayable, words } from './withher.js?v=dc17f8a';
import * as ZH from './zh/game.js?v=dc17f8a';
import { dodgyOffers, dealTap } from './dodgydeal.js?v=dc17f8a';
import { shooed } from './dodgyyard.js?v=dc17f8a';
import { laneOffers, openLane, laneStop } from './dodgylane.js?v=dc17f8a';
import { bossOn, stepBoss, bossGate, knockOffers, knock, limping } from './boss.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

export { dropCarry };

const STRAIGHT = 1e-4;
const FENCES = new Set(['glass_fence', 'slat_fence']);
const WILD = 50;
const FADED = 0.98;

const HOUSE_SPOTS = {
  door: [5.47, 2.9, 0, 'hand'], street: [5.4, -7.5, 0, 'hand'], yard: [3, 15.5, Math.PI, 'hand'],
  living: [3.8, 8.6, Math.PI, 'hook'], gate: [5.33, -2.35, 0, 'hand'],
};
const SPOTS_OF = new WeakMap();
export function spots(world) {
  let s = SPOTS_OF.get(world);
  if (!s) {
    const gate = world.doors.find(d => d.id === 'gate'), park = world.street.park;
    s = { ...HOUSE_SPOTS, park: world.street.open ? [...world.street.open.spot, 0, 'hand'] : [(gate.a + gate.b) / 2 - PARK_SPOT[0], park[3] - PARK_SPOT[1], 0, 'hand'] };
    SPOTS_OF.set(world, s);
  }
  return s;
}

export const MESSAGES_EN = {
  'treat:empty': 'Treats are in the jar on the dining table',
  'sit:no': "She's not listening", 'sit:sulk': "She's sulking.", 'treat:ignored': "She's not listening", 'sit:asleep': "She's asleep", 'sit:grumpy': "She's grumpy: you woke her", escaped: "Peanut's out!", gotLead: 'Got the lead',
  'stash:none': 'Nothing back there. Just dust.',
  'blocked:you': 'Step out of the doorway', 'blocked:her': "Peanut's in the way", 'blocked:someone': "Someone's in the doorway", 'ask:kid': 'Can I pat her?',
  'frenzy:lead': 'Tap BLOCK when the ring goes green', 'frenzy:free': 'Tap BLOCK when the ring goes green', lieDown: 'You need a lie-down',
  sitDown: 'You need a sit-down',
  'feed:cantReach': "She can't get to her bowl",
  'treat:hiding': "She's hiding from the pool", poolEdge: 'Take her lead off first',
  rip: 'Oi! Peanut!',
  noTug: "She's not up for tug",
  'home:balk': PARK_EN.BALK,
  'fence:lock': 'Mash PULL to drag her away',
};
export const MESSAGES = overlay(MESSAGES_EN, ZH.MESSAGES);
words('MESSAGES', MESSAGES_EN, MESSAGES);

const box = t => [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];
const sq = (x, z, r) => [x - r, z - r, x + r, z + r];

export function createGame(world, { rand = Math.random, cast, parkDogs, cars = true, who = 'victor', pace = 'steady', helper = cast === undefined,
  calls = cast === undefined, triggers = cast === undefined, date = 20261206, agenda = cast === undefined, hours = cast === undefined, daily = false, twist = null, sky = null, wind = null, event = null, surprises = null, secret = null, fenceToy = null, ownerDay = false, squatHold = false, herBody = false, herMoments = false, quiet = false, talk = false, feedHand = false, handsOn = false, parkChaos = false, rewardWorld = false, later = false } = {}) {
  if (parkChaos) world = openWorld(world);
  const doors = makeDoors(world.doors);
  const lay = parkChaos ? { ...sceneryLayout(world), cars: carsFor(world, date) } : sceneryLayout(world);
  const edges = world.street.edges || [], parked = (lay.cars || []).map(c => c.rect);
  const water = world.things.find(t => t.kind === 'pool'), pool = water ? box(water) : null;
  const youFixed = [...world.walls, ...world.fences, ...world.things.filter(t => t.solid && t.kind !== 'dog_crate').map(box),
    ...(daily ? lotSolids(world) : world.street.neighbours), ...edges.map(e => e.rect), ...lay.trees.map(t => sq(t.x, t.z, t.trunk)), ...lay.bollards.map(([x, z]) => sq(x, z, lay.bollardR || 0.08)), ...parked,
    ...(daily ? neighbourLayout(world).trunks : []), ...(daily ? neighbourLayout(world).fixtures : []),
    ...neighbourLayout(world).poles.map(([x, z]) => sq(x, z, POLE_RADIUS)),
    ...lay.solids, ...(parkChaos ? chairRects() : []), ...areaRects(world, 'solids')];
  const fixed = pool ? youFixed.concat([pool]) : youFixed;
  const crateDoor = doors.find(d => d.kind === 'crate'), pose = cratePose(world, 0), parts = crateParts(pose);
  const crate = { door: crateDoor, index: doors.indexOf(crateDoor), angle: 0, way: 0, by: null, pose, sides: parts.sides,
    ends: parts.ends, at: [pose.x, pose.z] };
  crateDoor.angle = 0;
  const leadBase = [...world.walls, ...world.fences, ...world.things.filter(t => t.solid && FENCES.has(t.kind)).map(box),
    ...edges.filter(e => e.kind !== 'kerb').map(e => e.rect), ...areaRects(world, 'catches')];
  const sightBase = world.areas ? world.walls.concat(areaRects(world, 'walls')) : world.walls;
  const owner = createOwner(world.bed, world.couch), dog = createPeanut(world.penStart), bed = world.bed;
  Object.assign(owner, { r: TUNE.body.r, rects: myRects, still: owner.inBed, dizzy: 0, swimming: false });
  Object.assign(dog, { r: TUNE.body.r, rects: g => herRects(g, dog), dizzy: 0 });
  const naps = [...world.things.filter(t => t.kind === 'beanbag' || t.kind === 'dog_bed').map(t => [t.x, t.z]), world.penStart];
  const game = {
    who: who === 'emily' ? 'emily' : 'victor',
    world, owner, dog, doors, grid: null, pouch: TUNE.peanut.startPouch, leadAt: 'hook', events: [],
    rand, naps, tug: { tug: 0 }, street: world.street, fence: world.fenceLine, solidRects: fixed, sightRects: sightBase, sightBase,
    context: null, contextDoor: null, msg: { text: '', left: 0 }, lead: { taut: false, dragged: false, snagged: false, pulling: false },
    room: null, indoors: false, time: 0,
    crate, fixed, personGrid: null, snagT: 0, shut: [], sight: [],
    safe: { ox: owner.x, oz: owner.z, dx: dog.x, dz: dog.z },
    bedside: { x: bed.x + bed.w / 2 + TUNE.peanut.hi.gap, z: bed.z },
    people: [[owner.x, owner.z]], dogs: [[dog.x, dog.z]], places: Object.entries(world.rooms), inside: new Set(world.indoor),
    hook: parkChaos && world.leadOut ? world.leadOut : world.leadHook, bodies: [owner, dog], offers: null, showing: { offer: null, at: 0 }, leadBase, leadRects: leadBase,
    pat: false, patAt: -Infinity, day: null, flags: {}, fade: 0, cast: [], parkDogs: [], fenceDog: createFenceDog(world, !!daily), nextDoor: null,
    traffic: createTraffic(world, rand, { flowing: cars !== false }), drives: createDrives(world), fading: null, bump: null, puddle: null,
    breakfast: null, meal: createMeal(world), visit: null, visitorId: ROSTER[0], parcel: null, helper: null,
    pool, youFixed, youRects: youFixed, poolTold: false, tried: new Set(), treats: createTreats(TUNE.treat.most + 1),
    canSit: false, sitAt: -Infinity, pick: pickDraw(rand),
    ownerDayOn: !!ownerDay, ownerDay: null,
    squatHoldOn: !!squatHold,
    herBodyOn: !!herBody,
    herMomentsOn: !!herMoments,
    asking: false,
    quietOn: !!quiet, lull: null,
    talkOn: !!talk, talk: null, chatter: null,
    feedHandOn: !!feedHand, feed: null,
    wheels: null,
    rewardWorldOn: !!rewardWorld,
    parkChaosOn: !!parkChaos, uproar: null,
    laterOn: !!later,
    handsOnOn: !!handsOn,
    pace: pace === 'cozy' ? 'cozy' : 'steady',
    clockFree: true, wantsOn: true,
    fx: createFx(),
    poo: null, bag: null,
    calls: null, callsOn: !!calls,
    park: null, triggersOn: !!triggers,
    ladder: null, trailing: false,
    match: null,
    courtBall: null,
    agendaOn: !!agenda,
    hoursOn: !!hours, hours: null,
    daily: daily ? dailyFor(date, { twist, sky, wind, event, surprises, secret, fenceToy }) : null,
    date, lay, spots: daily ? [...sniffSpots(lay), ...neighbourLayout(world).spots, ...tyreSpots(lay.cars), ...areaRects(world, 'spots')] : sniffSpots(lay), walk: null, thought: null,
    bench: null,
    retiree: null, tangle: null,
    tugEnd: -Infinity,
    prizes: [],
    beside: null,
    liein: null,
  };
  for (const p of cast === undefined ? PARK_CAST(world) : cast) addPerson(game, p);
  for (const d of parkDogs === undefined ? PARK_DOGS(game.cast) : parkDogs) addParkDog(game, d);
  game.nextDoor = daily ? createNextDoor(game) : null;
  game.retiree = game.cast.find(p => p.id === 'retiree') || null;
  startAreas(game);
  if (helper) addHelper(game, who);
  game.offers = startOffers(game);
  startThings(game);
  startChat(game);
  game.poo = createPoo(game);
  grids(game);
  settle(game);
  createDay(game);
  retireeAbout(game, clockHours(game.day));
  settleDrives(game);
  createWork(game);
  createCalls(game);
  createParkTriggers(game);
  createLadder(game);
  createPicnic(game);
  createMoments(game);
  game.lull = createQuiet(game);
  game.chatter = createTalk(game);
  game.ownerDay = createOwnerDay(game);
  game.feed = createFeed(game);
  game.grubby = createGrubby(game);
  game.habits = createHabits(game);
  game.garden = createGarden(game);
  game.inUse = createInUse(game);
  game.discover = createDiscover(game);
  game.houseDay = createHouseDay(game);
  game.ownLife = createOwnLife(game);
  game.funny = createFunny(game);
  game.touch = createTouch(game);
  game.toys = createToys(game);
  ownerTouchOffers(game);
  createGown(game);
  gownOffers(game);
  knockOffers(game);
  laneOffers(game);
  dodgyOffers(game);
  game.xmas = createXmas(game);
  funOffers(game);
  game.shower = createShower(game);
  game.gusts = createGusts(game);
  game.grass = createMarks(game);
  createJobs(game);
  tally(game);
  startHelper(game);
  pickBreakfast(game, game.pick);
  return game;
}

const PICK_SEED = 0x5eed;
function pickDraw(rand) {
  if (rand === Math.random) return Math.random;
  let s = PICK_SEED;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function step(game, dt, input = {}) {
  game.events.length = 0;
  if (over(game)) return quiet(game, Math.min(dt, TUNE.game.maxFrame));
  if (bossOn(game)) return stepBoss(game, Math.min(dt, TUNE.game.maxFrame), input);
  if (game.owner.callT > 0) game.owner.callT = Math.max(0, game.owner.callT - Math.min(dt, TUNE.game.maxFrame));
  const away = locked(game) || game.owner.couch === 'lie';
  const acts = away ? NONE : input.actions || [];
  const land = landDoing(game, Math.min(dt, TUNE.game.maxFrame), locked(game));
  if (land) act(game, land, true);
  for (let i = 0; i < acts.length; i++) act(game, acts[i]);
  const move = stick(away ? null : input.move);
  const total = Math.min(dt, TUNE.game.maxFrame);
  jogging(game, total, move, away ? 0 : input.jog || 0);
  if (total > 0) {
    const n = Math.ceil(total / TUNE.maxStep - 1e-9), h = total / n;
    for (let i = 0; i < n && !over(game); i++) tick(game, h, move, i === 0);
  }
  if (game.jobs) game.jobs.frame++;
  stepInUse(game, total);
  where(game);
  if (!game.asPeanut) stepTouch(game, total);
  if (!game.asPeanut) stepDominoes(game, total);
  if (!game.asPeanut) stepToys(game, total);
  if (!game.asPeanut) stepOwnerTouch(game, total);
  stepLightMood(game, total);
  if (!game.asPeanut) stepNotice(game, total);
  if (!game.asPeanut) stepFx(game, total, 0);
  offer(game);
  game.bag = pooOffer(game);
  if (game.bag && parcelHeld(game)) game.bag = null;
  if (game.owner.couch === 'lie') { game.context = null; game.contextDoor = null; game.bag = null; game.beside = null; }
  game.pat = patShows(game);
  game.canSit = sitShows(game);
  stepHouseDay(game);
  if (!game.asPeanut) stepOwnLife(game, total);
  if (!game.asPeanut) stepFunny(game, total);
  if (!game.asPeanut) stepGown(game, total);
  stepLines(game, total);
}
const over = game => !!(game.day && game.day.ended);
const NONE = [];

function quiet(game, dt) {
  game.msg.text = ''; game.msg.left = 0;
  if (game.bump && game.bump.car) game.bump.car.halted = false;
  game.owner.dizzy = 0; game.dog.dizzy = 0; game.owner.callT = 0;
  if (game.owner.ground) game.owner.lieT = 0;
  game.fading = null; game.bump = null;
  game.fade = ease(game.fade, 0, -Math.log(1 - FADED) / TUNE.cars.retryFade, dt);
  if (game.fade < 1 - FADED) game.fade = 0;
}

const _shoo = { x: 0, z: 0 }, _move = { x: 0, z: 0 }, STILL = { x: 0, z: 0 };
function stick(m) {
  let x = m && Number.isFinite(m.x) ? m.x : 0, z = m && Number.isFinite(m.z) ? m.z : 0;
  const len = Math.hypot(x, z);
  if (len > 1) { x /= len; z /= len; }
  _move.x = x; _move.z = z;
  return _move;
}

function jogging(game, dt, move, push) {
  const o = game.owner, J = TUNE.jog;
  if (game.asPeanut || !(push > 0 || o.jog > 0 || (game.jogKnown === false && game.parkChaosOn))) return;
  const can = push > 0 && !handsFull(game) && !o.carrying && !o.dragged && !o.swimming && !o.inBed && !o.couch && !limping(game) && !(o.dizzy > 0);
  o.jog = ease(o.jog || 0, can ? push * (game.dog.onLead ? J.lead : J.more) : 0, J.ease, dt);
  if (o.jog < 0.002 && !can) o.jog = 0;
  if (game.jogKnown !== false) return;
  if (can && push > 0.5) { game.jogKnown = true; return; }
  game.jogFor = !game.indoors && Math.hypot(move.x, move.z) > 0.97 ? (game.jogFor || 0) + dt : game.jogFor || 0;
  if (game.jogFor >= J.tip && !(game.msg.left > 0)) { game.jogKnown = true; say(game, SAY.jog); }
}

function tick(game, dt, move, first = false) {
  const o = game.owner, d = game.dog, ev = game.events, t0 = first ? 0 : ev.length;
  stepFade(game, dt);
  const held = locked(game);
  if (held || (game.poo && game.poo.bagT > 0)) move = STILL;
  if (o.bowledT > 0) move = STILL;
  if (atDesk(game) && Math.hypot(move.x, move.z) <= TUNE.work.getUp) move = STILL;
  if (chairMove(game, move)) move = STILL;
  if (benchMove(game, move)) move = STILL;
  { const w = game.asPeanut ? null : shooed(game); if (w) { _shoo.x = w[0]; _shoo.z = w[1]; move = _shoo; } }
  if (game.match) move = STILL;
  if (!game.asPeanut && limping(game)) { _shoo.x = move.x * TUNE.boss.after.pace; _shoo.z = move.z * TUNE.boss.after.pace; move = _shoo; }
  sane(game);
  const wasInBed = o.inBed;
  o.dragged = game.lead.dragged;
  poolEdge(game, move);
  stepOwner(o, move, dt, myRects(game), game.parkChaosOn);
  tangleHold(game);
  if (wasInBed && !o.inBed) ev.push('gotUp');
  swim(game);
  stepChat(game, dt, move);
  stepThings(game, dt);
  stepHoseBite(game, dt);
  stepFun(game, dt);
  const n = ev.length;
  stepVisitor(game, dt);
  stepCalls(game, dt);
  stepHelper(game, dt);
  stepPoo(game, dt);
  if (game.day) retireeAbout(game, clockHours(game.day), dt);
  stepAreas(game, dt);
  stepPeople(game, dt);
  hourCast(game);
  stepMorning(game, dt);
  stepLife(game, dt);
  stepPicnic(game, dt);
  stepParkDogs(game, dt);
  stepNextDoor(game, dt);
  for (let i = n; i < ev.length; i++) if (MESSAGES[ev[i]]) sayLine(game, ev[i]);
  game.people[0][0] = o.x; game.people[0][1] = o.z;
  game.dogs[0][0] = d.x; game.dogs[0][1] = d.z;
  const via = comingIn(d);
  const bd = backDoor(game), latch = backLatch(game), bk = backKeep(d) || screenKeep(game);
  for (let i = 0; i < game.doors.length; i++) {
    const q = game.doors[i];
    q.keep = q.id === via || (q === bd && bk);
    q.latch = q === bd && latch;
  }
  const doors = updateDoors(game.doors, dt, game.people, game.dogs);
  crateLook(game, dt);
  notOnHer(game);
  refresh(game, potRects(game, parkedRects(game, doors.solid)), doors.sight);
  habitsBefore(game);
  const hers = held ? NONE : stepPeanut(d, game, dt);
  if (d.been) beenAlready(game, d);
  if (held) { d.vx = 0; d.vz = 0; }
  for (let i = 0; i < hers.length; i++) {
    const e = hers[i];
    ev.push(e);
    if (e === 'fence:lock') lockHint(game);
    else if (MESSAGES[e]) sayLine(game, e);
    if (e.startsWith('jumped:')) mishap(game, 'jump', e.slice(7));
    else if (e.startsWith('lunged:')) mishap(game, 'lunge', e.slice(7));
    else if (e === 'bite') bitten(o);
    else if (e === 'frenzy') { mishap(game, 'frenzy'); frenzyHint(game, d); }
    else if (e === 'leadGrab') startMatch(game, 'lead', 'you');
    else if (e === 'business') game.flags.business = true;
    else if (e === 'accident') { mishap(game, 'accident'); game.puddle = { x: d.x, z: d.z, t: 0 }; }
    else if (e === 'rolled' && game.day) game.day.stats.rolls++;
    else if (e === 'fed') game.flags.fed = true;
    else if (e === 'fed:dinner') game.flags.dinner = true;
    else if (e === 'hi') heardHi(game);
    else if (e === 'escaped') mishap(game, 'escape');
    else if (e === 'pooed' || e === 'weed') landed(game, e);
    else if (e === 'agenda:friend') friendCome(game);
    else if (e === 'picnic:raid') mishap(game, 'raid');
  }
  stepHabits(game, dt, t0);
  stepTriggers(game, dt, t0);
  courtAbout(game, dt);
  lapAbout(game, dt);
  benchAbout(game);
  tangleAbout(game, dt);
  const rungs = stepLadder(game, dt, ev, t0);
  for (let i = 0; i < rungs.length; i++) if (MESSAGES[rungs[i]]) sayLine(game, rungs[i]);
  stepParkLoose(game, dt);
  grass(game, dt, held);
  if (game.puddle && (game.puddle.t += dt) > TUNE.needs.dry) game.puddle = null;
  if (!d.frenzy) heal(o, dt);
  if (o.health <= 0 && !game.fading) lieDown(game);
  lead(game, dt);
  o.still = o.inBed || !!o.couch;
  keepApart(game);
  leashDogs(game);
  keepGap(game);
  if (d.onLead) holdLead(o, d, game.solidRects, herRects(game, d));
  wrapHold(game, dt);
  carryAbout(game);
  if (game.leadAt === 'hook' && !o.inBed && Math.hypot(o.x - game.hook[0], o.z - game.hook[1]) <= TUNE.game.grabReach &&
    (!game.parkChaosOn || los(o.x, o.z, game.hook[0], game.hook[1], game.leadRects)) &&
    (!game.asPeanut || !game.daily || afterLead(game, game.asPeanut.brain))) {
    game.leadAt = 'hand';
    ev.push('gotLead');
    say(game, MESSAGES.gotLead);
  }
  stepDrives(game, dt);
  if (stepTraffic(game, dt)) closeCall(game, game.traffic.hit);
  laneStop(game);
  bossGate(game);
  sane(game);
  game.msg.left = Math.max(0, game.msg.left - dt);
  game.time += dt;
  where(game);
  walkHome(game, dt);
  const park = game.street.park;
  if (game.walk && inRect(o.x, o.z, park) && inRect(d.x, d.z, park)) game.walk.parkT += dt;
  stepLieIn(game, dt);
  const k = ev.length;
  stepDay(game, dt);
  for (let i = k; i < ev.length; i++) {
    if (ev[i] === 'moment:visitor') startVisit(game);
    else if (ev[i] === 'dayEnd') pooTally(game);
  }
  stepDaily(game, dt);
  stepShower(game, dt);
  stepXmas(game);
  stepGusts(game, dt);
  stepMarks(game, dt);
  stepWork(game, dt, t0);
  answer(game, t0);
  stepMoments(game, dt);
  if (d.arrive) for (let i = k; i < ev.length; i++) if (ev[i].startsWith('moment:')) { arriveOff(d, game); break; }
  stepJobs(game, dt, t0);
  stepMess(game);
  stepWheels(game, dt, t0);
  stepFeed(game, dt, t0);
  stepGrubby(game, dt, t0);
  stepGarden(game, dt, t0);
  stepDiscover(game, dt, t0);
  stepOwnerDay(game, dt, t0);
  const tugAt = ev.length;
  stepTug(game, dt, t0);
  lateHits(game, tugAt);
  for (let i = t0; i < ev.length; i++) if (ev[i].startsWith('want:')) hint(game, ev[i].slice(5));
  bondAbout(game, dt, ev, t0);
  countDay(game, dt, t0);
}

function frenzyHint(game, d) {
  if (!d.onLead) return sayLine(game, 'frenzy:free');
  if (game.day && game.day.hinted.frenzy) return;
  if (game.day) game.day.hinted.frenzy = true;
  sayLine(game, 'frenzy:lead');
}

function lockHint(game) {
  if (game.day && game.day.hinted['fence:lock']) return;
  if (game.day) game.day.hinted['fence:lock'] = true;
  sayLine(game, 'fence:lock');
}

function hint(game, kind) {
  const day = game.day;
  if (!day || day.hinted[kind] || !HINTS[kind] || !sayable(game, HINTS[kind])) return;
  day.hinted[kind] = true;
  say(game, HINTS[kind]);
}

function sane(game) {
  const b = game.world.bounds, s = game.safe, o = game.owner, d = game.dog, R = TUNE.body.r;
  if (!Number.isFinite(o.x) || !Number.isFinite(o.z)) { o.x = s.ox; o.z = s.oz; o.vx = o.vz = 0; }
  if (!Number.isFinite(d.x) || !Number.isFinite(d.z)) { d.x = s.dx; d.z = s.dz; d.vx = d.vz = 0; d.path = null; }
  o.x = Math.min(Math.max(o.x, b.x[0] + R), b.x[1] - R); o.z = Math.min(Math.max(o.z, b.z[0] + R), b.z[1] - R);
  d.x = Math.min(Math.max(d.x, b.x[0] + R), b.x[1] - R); d.z = Math.min(Math.max(d.z, b.z[0] + R), b.z[1] - R);
  if (!Number.isFinite(o.vx) || !Number.isFinite(o.vz)) o.vx = o.vz = 0;
  if (!(Math.hypot(d.vx, d.vz) <= WILD)) d.vx = d.vz = 0;
  if (!Number.isFinite(d.heading)) d.heading = 0;
  s.ox = o.x; s.oz = o.z; s.dx = d.x; s.dz = d.z;
}

function refresh(game, shut, sight) {
  if (!same(shut, game.shut)) {
    game.shut = shut;
    game.solidRects = game.fixed.concat(shut);
    game.youRects = game.youFixed.concat(shut);
    game.leadRects = game.leadBase.concat(shut);
  }
  if (!same(sight, game.sight)) { game.sight = sight; game.sightRects = game.sightBase.concat(sight); }
}
export function chairRects() {
  const D = TUNE.dining;
  return D.chairs.map(([x, z, rot]) => {
    const r = ((rot % 360) + 360) % 360, fx = r === 90 ? 1 : r === 270 ? -1 : 0, fz = r === 0 ? 1 : r === 180 ? -1 : 0;
    const ax = x + fx * D.front, bx = x - fx * D.back, az = z + fz * D.front, bz = z - fz * D.back;
    return fx ? [Math.min(ax, bx), z - D.half, Math.max(ax, bx), z + D.half] : [x - D.half, Math.min(az, bz), x + D.half, Math.max(az, bz)];
  });
}
function doorRects(game) { const r = updateDoors(game.doors, 0, [], []); refresh(game, potRects(game, parkedRects(game, r.solid)), r.sight); }
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

const HER = 0.5;
const _at = [0, 0];
function crateLook(game, dt) {
  const c = game.crate, d = game.dog, q = c.pose, T = 2 / TUNE.crate.turn, o = squeezer(game);
  const her = Math.abs(d.x - q.x) <= q.hw + HER && Math.abs(d.z - q.z) <= q.hd + HER;
  let want = 0;
  if (o !== c.by) { c.by = o; c.way = 0; }
  if (!o) c.way = 0;
  else {
    const ax = o.x + (o.vx || 0) * T, az = o.z + (o.vz || 0) * T;
    const off = way => Math.min(away(game, way, o.x, o.z), away(game, way, ax, az));
    if (!c.way) { const back = off(-1), up = off(1); c.way = Math.max(back, up) > 1e-6 ? (back >= up ? -1 : 1) : 0; }
    if (c.way && !her && off(c.way) >= 0) want = c.way * TUNE.crate.nudge;
  }
  let a = ease(c.angle, want, TUNE.crate.turn, dt);
  if (!want && Math.abs(a) < STRAIGHT) a = 0;
  c.angle = a; c.door.angle = a;
}
function squeezer(game) {
  const q = game.crate.pose, o = game.owner, cast = game.cast;
  if (!o.inBed && atCrate(q, o)) return o;
  for (let i = 0; i < cast.length; i++) if (!cast[i].still && atCrate(q, cast[i])) return cast[i];
  return null;
}
const atCrate = (q, c) => Math.abs(c.x - q.x) <= q.hw + TUNE.crate.near && Math.abs(c.z - q.z) <= q.hd + TUNE.crate.near;
function away(game, way, x, z) {
  const q = game.crate.pose, u = Math.min(q.hw, Math.max(-q.hw, x - q.x)), v = Math.min(q.hd, Math.max(-q.hd, z - q.z));
  const p = cratePoint(game.world, way * TUNE.crate.nudge, u, v, _at);
  return Math.hypot(x - p[0], z - p[1]) - Math.hypot(x - q.x - u, z - q.z - v);
}

const OVER = 0.01;
function notOnHer(game) {
  const c = game.crate, door = c.door, d = game.dog, q = c.pose, m = TUNE.body.r - OVER;
  if (door.open || door.t < 0.01 || Math.abs(d.x - q.x) >= q.hw + m || Math.abs(d.z - q.z) >= q.hd + m) return;
  door.open = true;
  sayLine(game, 'blocked:her');
}

export function grids(game) {
  game.grid = markShape(markDoors(buildGrid(game.world.bounds, game.fixed.concat(game.crate.sides)), game.doors),
    game.crate.pose.corners, game.crate.index);
  game.personGrid = markDoors(buildGrid(game.world.bounds, game.fixed), game.doors);
}

function walkHome(game, dt) {
  const th = game.thought, d = game.dog, w = game.walk, home = ourLot(game, d.x, d.z);
  if (th && th.was) th.was.t -= dt;
  if (th && (th.t -= dt) <= 1e-9) game.thought = null;
  const left = (game.thought && !game.thought.pop) || d.carry === 'sandwich' || d.sniffAt || (game.park && game.park.longWarn) || d.sulk > 0 || d.headLow ||
    d.state === 'lookback' || d.heel || d.greet;
  if (left && home) walkOver(d, game, null, true);
  if (w && !home) w.away = true;
  else if (w && w.away) { w.away = false; w.homeAt = game.time; }
  prizeAbout(game);
  if (game.tangle && (home || ourLot(game, game.owner.x, game.owner.z))) endTangle(game);
}


export function carryUp(game) {
  const o = game.owner, d = game.dog;
  if (d.state !== 'balk' || !d.onLead || o.carrying || d.player) return false;
  balkOver(d, game);
  o.carrying = true;
  d.carried = true;
  go(d, 'carried', game);
  inArms(d, o);
  game.events.push('carry:up');
  return true;
}
export function putDown(game) {
  const o = game.owner, d = game.dog;
  if (!o.carrying && !d.carried) return false;
  o.carrying = false;
  d.carried = false;
  if (!beside(game)) Object.assign(d, { x: o.x, z: o.z, vx: 0, vz: 0, path: null });
  go(d, next(d), game);
  game.events.push('carry:down');
  return true;
}
function carryAbout(game) {
  const o = game.owner, d = game.dog;
  if (!o.carrying && !d.carried) return;
  if (d.state !== 'carried' || !d.onLead) {
    o.carrying = false; d.carried = false;
    if (d.state === 'carried') go(d, next(d), game);
    game.events.push('carry:down');
    return;
  }
  if (ourLot(game, o.x, o.z)) { putDown(game); return; }
  if (!locked(game)) inArms(d, o);
}

function grass(game, dt, held) {
  const d = game.dog, day = game.day;
  if (held || !day || (d.state !== 'eat' && d.state !== 'roll' && d.state !== 'proll') || !inRect(d.x, d.z, game.street.park)) return;
  day.grassT = (day.grassT || 0) + dt;
  if (day.grassT >= TUNE.grass.time - 1e-9) game.flags.grass = true;
}

function lead(game, dt) {
  const o = game.owner, d = game.dog, L = game.lead, tug = game.tug;
  tug.tug = Math.max(0, tug.tug - TUNE.tugDecay * dt);
  if (!d.onLead) { L.taut = L.dragged = L.snagged = L.pulling = false; game.snagT = 0; return; }
  const g = Math.hypot(d.x - o.x, d.z - o.z) || 1, ux = (d.x - o.x) / g, uz = (d.z - o.z) / g;
  const away = (d.vx || 0) * ux + (d.vz || 0) * uz;
  let her = d.player ? herPull(d.state, away) * TUNE.asPeanut.steerPull + (d.heave || 0) : herPull(d.state, away) * (d.state === 'surge' ? 1 : (d.energy || 1) * bondK(game, 'pull'));
  let mine = d.player && game.poo && game.poo.bagT > 0 ? 0 : myPull(tug.tug, -((o.vx || 0) * ux + (o.vz || 0) * uz), gripK(game));
  if (game.ladder && game.ladder.dragT > 0) { mine = 0; her = Math.max(her, TUNE.ladder.dragPull); }
  if (d.strainAlone && !d.player) her = Math.min(her, mine);
  const balk = d.state === 'balk' && !d.player;
  if (balk) her = mine + 1;
  const squat = squatHolds(game);
  if (squat) her = Math.max(her, TUNE.lead.squatHold);
  const holds = balk || squat;
  const fence = fenceLocked(game);
  if (fence) her = Math.max(her, TUNE.fenceLock.hold);
  const hose = hoseLead(game), ox = o.x, oz = o.z;
  if (hose) her = hose === 'tug' ? Math.max(her, mine + 0.01) : Math.min(her, mine);
  const res = applyLead(o, d, her, mine, game.solidRects, herRects(game, d));
  if (hose === 'tug') hoseTugged(game, Math.hypot(o.x - ox, o.z - oz));
  L.taut = res.taut; L.dragged = (res.dragged || (fence && res.taut)) && !holds;
  L.pulling = res.taut && her > 0 && d.state !== 'sit' && !d.strainAlone && d.state !== 'lookback' && !holds && !fence;
  L.snagged = res.snagged || (res.taut && !los(o.x, o.z, d.x, d.z, game.leadRects));
  if (game.parkChaosOn && !d.player) {
    const W = game.wedge || (game.wedge = { o: createStall(), d: createStall() });
    const wants = res.taut && d.state === 'follow' && Math.hypot(o.vx || 0, o.vz || 0) > TUNE.unstick.want;
    if (wedged(W, o, d, wants, dt)) { L.snagged = true; game.snagT = Math.max(game.snagT, TUNE.game.snagSeconds); }
  }
  game.snagT = L.snagged ? game.snagT + dt : 0;
  if (game.snagT > TUNE.game.snagSeconds - 1e-9 && !(d.player && atHome(game, d.x, d.z)) && beside(game)) {
    game.snagT = 0; L.snagged = false; game.events.push('unsnagged');
  }
}

export function beside(game, also = null) {
  const o = game.owner, d = game.dog, doors = game.doors, rects = herRects(game, d), q = game.crate.pose, R = TUNE.body.r;
  const pass = i => doors[i].dogDoor || dogCanOpen(doors[i]) || doors[i].open;
  const away = m => (x, z) => Math.hypot(x - o.x, z - o.z) >= m && walkClear(o.x, o.z, x, z, rects, LOOK) &&
    !(Math.abs(x - q.x) <= q.hw + R && Math.abs(z - q.z) <= q.hd + R) && (!also || also(x, z));
  const at = wayOut(game.grid, [o.x, o.z], pass, away(TUNE.game.beside)) || wayOut(game.grid, [o.x, o.z], pass, away(2 * TUNE.body.r + 0.05));
  if (!at) return false;
  d.x = at[0]; d.z = at[1]; d.vx = 0; d.vz = 0; d.path = null;
  return true;
}


export function sitBench(game, lazy = false) {
  const b = benchAt(game, lazy), o = game.owner;
  if (!b || !benchFree(game)) return false;
  Object.assign(o, { x: b.at[0], z: b.at[1], vx: 0, vz: 0, heading: b.heading });
  game.bench = b;
  o.posed = b.pose;
  clockRunning(game, 'bench', true);
  game.events.push('bench:sit');
  if (b.lazy && game.ownerDay && !game.ownerDay.log.some(l => l.kind === 'lazy')) note(game, 'lazy');
  return true;
}

export function upBench(game) {
  if (!game.bench) return false;
  game.bench = null;
  game.owner.posed = null;
  clockRunning(game, 'bench', false);
  const d = game.dog;
  if (d.state === 'lean' || d.state === 'shade') go(d, next(d), game);
  game.events.push('bench:up');
  return true;
}

function benchMove(game, move) {
  if (!game.bench) return false;
  if (Math.hypot(move.x, move.z) > TUNE.cozy.jobs.push) { upBench(game); return false; }
  return true;
}

function benchAbout(game) {
  const o = game.owner;
  if (!game.bench) return;
  if ((game.park && game.park.on) || game.fading || game.match || o.inBed || o.couch) { upBench(game); return; }
  o.vx = 0; o.vz = 0;
  o.posed = game.bench.pose;
}


const tangledDog = game => game.tangle && (game.parkDogs || []).find(q => q.id === game.tangle.dogId);
function tangleAbout(game, dt) {
  const d = game.dog, W = TUNE.parkwalk, t = game.tangle;
  if (t) {
    const q = tangledDog(game), w = q && q.owner;
    if (!q || !w || !game.cast.includes(w) || w.leaving || w.crowd || !d.onLead || !q.onLead || d.greet !== q.id || d.state !== 'greet' ||
      (game.park && game.park.on) || game.fading || game.match || (game.day && game.day.ended)) { endTangle(game); return; }
    t.t += dt;
    return;
  }
  if (d.state !== 'greet' || !d.onLead || !d.greet || d.stateT < W.tangleAfter - 1e-9 || game.fading || (game.park && game.park.on)) return;
  const q = (game.parkDogs || []).find(x => x.id === d.greet), w = q && q.owner;
  if (!q || !q.onLead || !q.greeting || !w || !game.cast.includes(w) || w.crowd) return;
  const o = game.owner;
  if (game.bench) upBench(game);
  game.tangle = { dogId: q.id, t: 0, reach: Math.max(W.tangleReach, Math.hypot(o.x - w.x, o.z - w.z)) };
}
function tangleHold(game) {
  const t = game.tangle, q = tangledDog(game), w = q && q.owner, o = game.owner;
  if (!t || !w) return;
  let dx = o.x - w.x, dz = o.z - w.z, g = Math.hypot(dx, dz);
  if (g > t.reach) {
    const k = t.reach / g;
    slideOn(o, w.x + dx * k - o.x, w.z + dz * k - o.z, TUNE.body.r, myRects(game));
    dx = o.x - w.x; dz = o.z - w.z; g = Math.hypot(dx, dz) || 1;
    const out = ((o.vx || 0) * dx + (o.vz || 0) * dz) / g;
    if (out > 0) { o.vx -= out * dx / g; o.vz -= out * dz / g; }
  }
  t.reach = Math.max(TUNE.parkwalk.tangleReach, Math.min(t.reach, g));
}
export function endTangle(game) {
  const q = tangledDog(game), d = game.dog;
  game.tangle = null;
  if (q) { q.greeted = true; }
  if (d.state === 'greet') go(d, next(d), game);
  d.greet = null;
}
function untangle(game) {
  const q = tangledDog(game), w = q && q.owner, W = TUNE.parkwalk;
  if (!q) return false;
  cue(game.owner, 'spin', W.spinFor);
  if (w) cue(w, 'smile');
  const walk = game.walk, n = walk ? (walk.tangles = (walk.tangles || 0) + 1) : 1;
  say(game, TANGLE[(n - 1) % TANGLE.length]);
  game.events.push('tangle:laugh');
  endTangle(game);
  return true;
}

const _spot = [0, 0];
export const busyHands = game => !game.asPeanut && (bagsHeld(game) > 0 || (!!game.handsOnOn && handsFull(game) && game.owner.hands !== 'coffee'));
function beenAlready(game, d) {
  const at = TUNE.backDoor.yard, x = d.x, z = d.z, kind = d.poo >= TUNE.poo.pooAt ? 'pooed' : 'weed';
  d.been = false; d.needs = 0;
  if (kind === 'pooed') d.poo = 0;
  game.flags.business = true;
  d.x = at[0]; d.z = at[1];
  landed(game, kind);
  d.x = x; d.z = z;
  if (d.cue && d.cue.kind === 'kick') d.cue.kind = '';
  const i = game.events.lastIndexOf('kickback');
  if (i >= 0) game.events.splice(i, 1);
}

function act(game, a, landing = false) {
  const o = game.owner, d = game.dog, ev = game.events;
  if (a === 'context') a = game.context;
  else if (a === 'bag') a = game.bag || game.beside;
  if (!a) return;
  if (!landing && timedOf(game, a)) {
    if (!game.doing && (a === game.context || a === game.beside || a === game.bag)) startDoing(game, a);
    return;
  }
  if (!landing && quick(a) && !game.asPeanut && (a === game.context || a === game.beside)) reach(game);
  if (a === 'pickUp') { pickUp(game); return; }
  if (a === 'binIt') { binIt(game); return; }
  if (busyHands(game) && (a === 'treat' || a === 'pat' || a === 'use:ball' || a === 'practise' || a === 'showMe')) return;
  if (a === 'treat' && d.player) {
    const r = handTreat(d, game);
    ev.push('treat:' + r);
    if (MESSAGES['treat:' + r]) sayLine(game, 'treat:' + r);
    return;
  }
  if (a === 'treat' && canToss(game)) { tossHer(game); return; }
  if (a === 'treat') {
    const at = game.pouch > 0 ? treatSpot(game, _spot) : null, balked = d.state === 'balk';
    const r = at ? actTreat(d, game, at[0], at[1]) : actTreat(d, game);
    ev.push('treat:' + r);
    if (MESSAGES['treat:' + r]) sayLine(game, 'treat:' + r);
    if (r === 'coming') dropSandwich(game);
    if (r === 'coming' && balked) balkOver(d, game, 'coaxed', ev);
    return;
  }
  if (a === 'sit') {
    game.owner.callT = TUNE.sitCall.show;
    if (d.player && game.parkChaosOn && game.asPeanut) { game.asPeanut.sitAsk = TUNE.asPeanut.sitAsk; ev.push('sit:ask'); return; }
    const asleep = d.state === 'sleep', cross = d.grumpyT > 0, sulky = d.sulkSit, yes = actSit(d, game);
    ev.push(yes ? 'sit:yes' : 'sit:no');
    if (!yes) sayLine(game, asleep ? 'sit:asleep' : cross ? 'sit:grumpy' : sulky && !d.sulkSit ? 'sit:sulk' : 'sit:no');
    return;
  }
  if (a.startsWith('work:')) { workTap(game, a.slice(5)); return; }
  if (a.startsWith('job:')) { tapJob(game, a.slice(4)); return; }
  if (a.startsWith('hold:')) { holdJob(game, a.slice(5), true); return; }
  if (a === 'chair') { sitChair(game); return; }
  if (a === 'chairUp') { upChair(game); return; }
  if (a === 'stretch') { startStretch(game); return; }
  if (a === 'stretchUp') { endStretch(game); return; }
  if (a === 'callHer') { if (game.beside === a) callHer(game); return; }
  if (a === 'gownOn' || a === 'gownOff') { if (game.context === a) changeGown(game, 'you'); return; }
  if (a === 'gownHers' || a === 'gownHersOff') { if (game.beside === a) changeGown(game, 'her'); return; }
  if (a === 'bossKnock') { if (game.context === a) knock(game); return; }
  if (a === 'openLane') { if (game.context === a) openLane(game); return; }
  if (a === 'dealYes' || a === 'dealNo') { if (game.context === a || game.beside === a) dealTap(game, a); return; }
  if (a === 'cuddle') { if (game.beside === 'cuddle') cuddle(game); return; }
  if (a === 'untangle') { untangle(game); return; }
  if (a === 'bench') { sitBench(game); return; }
  if (a === 'lazy') { sitBench(game, true); return; }
  if (a === 'benchUp') { upBench(game); return; }
  if (a === 'pull' && game.match) { if (game.match.from && game.match.player === 'you') tapMatch(game.match); return; }
  if (a === 'pull' && squatHolds(game)) { letFinish(game); return; }
  if (a === 'pull' && fenceLocked(game)) { fenceTug(d, game, ev); return; }
  if (a === 'pull') { if (!(game.poo && game.poo.bagT > 0) && d.state !== 'balk' && actPull(d, o, game, ev)) ev.push('pull'); return; }
  if (a === 'pat') { if (patHere(game) && actPat(d, game)) ev.push(d.belly ? 'belly' : 'pat'); return; }
  if (a === 'grabBit') { if (game.beside === a) grabBit(game); return; }
  if (a === 'couchGame' || a === 'stopGame' || a === 'giveIn') {
    if (game.beside === a) (a === 'couchGame' ? startGame : a === 'stopGame' ? stopGame : giveIn)(game);
    return;
  }
  if (a === 'lostGet') { if (game.beside === a) pickUpLost(game); return; }
  if (a === 'takeParcel' || a === 'dropParcel') { if (game.beside === a) (a === 'takeParcel' ? takeParcel : dropParcel)(game); return; }
  if (a === 'practise' || a === 'showMe') { if (game.beside === a) (a === 'practise' ? practise : showMe)(game); return; }
  if (a === 'drink') { if (game.context === a || game.beside === a) drinkCup(game); return; }
  if (a === 'towel') { if (game.context === a || game.beside === a) waveTowel(game); return; }
  if (a !== game.context && !(game.parkChaosOn && a === game.beside)) return;
  if (a === 'nap') { doze(game); return; }
  if (a === 'napUp') { wakeUp(game); return; }
  if (a === 'shelfParcel') { shelfParcel(game); return; }
  if (a === 'freeVac') { freeVac(game); return; }
  if (a === 'vacMess') { sendVac(game); return; }
  if (a === 'shutFridge') { shutFridge(game); return; }
  if (a === 'cook') { startCook(game); return; }
  if (a === 'lunchOut') { startLunch(game); return; }
  if (a === 'lunchChop') { chopLunch(game); return; }
  if (a === 'lunchEat') { eatLunch(game); return; }
  if (a === 'lookCouch') { if (lookBehind(game) === 'none') sayLine(game, 'stash:none'); return; }
  if (a === 'movePot') { movePot(game); return; }
  if (a === 'getUp') { getUp(o, o.bed); ev.push('gotUp'); return; }
  if (a === 'letHerOut' || a === 'letHerIn') { openBack(game); return; }
  if (a === 'backToBed') { backToBed(game); return; }
  if (a === 'leadOn') {
    if (putLeadOn(d, o)) { game.leadAt = 'dog'; game.trailing = false; ev.push('leadOn'); dropSandwich(game); }
    return;
  }
  if (a === 'leadOff') { d.onLead = false; game.leadAt = 'hand'; ev.push('leadOff'); homeArrival(game, ev); return; }
  if (a === 'feed' || a === 'foodUp' || a === 'foodFill' || a === 'foodDown') {
    const r = a === 'feed' ? putFood(game) : foodStep(game, a);
    if (MESSAGES['feed:' + r]) sayLine(game, 'feed:' + r);
    return;
  }
  if (a === 'okay') { if (actOkay(d, game)) ev.push('okay'); return; }
  if (a === 'stickTug') { tapStick(game); return; }
  if (a === 'carry') { carryUp(game); return; }
  if (a === 'putDown') { putDown(game); return; }
  if (a.startsWith('use:') || a.startsWith('stop:')) { tapThing(game, game.showing.offer); return; }
  if (OT_KEYS.has(a)) { tapOwnerTouch(game, game.showing && game.showing.offer); return; }
  if (a === 'sayHi' || a === 'hug') { tapChat(game, a); return; }
  const door = game.contextDoor;
  if (!door) return;
  if (door.kind === 'crate') return crateDoors(game, door);
  if (door.exitTo === 'street' && !door.open && d.onLead && lostBlocks(game) && game.owner.z > door.cz) {
    ev.push('lost:need');
    youThink(game, lostLine(game, 'need'), 'lost:need');
    return;
  }
  const r = toggleDoor(door, everyone(game));
  if (r === 'blocked') sayLine(game, near(door, d) ? 'blocked:her' : occupied(door, [[o.x, o.z]]) ? 'blocked:you' : 'blocked:someone');
  else ev.push(r + ':' + door.id);
}
const _by = [];
function everyone(game) {
  const b = game.bodies;
  while (_by.length < b.length) _by.push([0, 0]);
  _by.length = b.length;
  for (let i = 0; i < b.length; i++) { _by[i][0] = b[i].x; _by[i][1] = b[i].z; }
  return _by;
}
const near = (door, c) => inRect(c.x, c.z, [door.rect[0] - 0.3, door.rect[1] - 0.3, door.rect[2] + 0.3, door.rect[3] + 0.3]);

function crateDoors(game, door) {
  const c = game.crate, d = game.dog;
  if (!door.open) { door.open = true; game.events.push('opened:crate'); return; }
  if (crateHas(c.pose, d.x, d.z, TUNE.body.r - OVER)) { sayLine(game, 'blocked:her'); return; }
  door.open = false;
  game.events.push('closed:crate');
  if (game.day && game.day.moments.bedtime && bedSide(game, d.x, d.z)) tuckIn(game);
}

function say(game, text, key = null) { const m = game.msg; m.text = text; m.left = TUNE.game.msgSeconds; m.key = key; m.keyed = key ? text : null; }
export function sayLine(game, key) { if (sayable(game, MESSAGES[key])) say(game, MESSAGES[key], key); }
export function msgKey(game) { const m = game.msg; return m && m.left > 0 && m.key && m.keyed === m.text ? m.key : null; }


const STOPS = new Set(['work:meeting', 'work:call', 'work:urgent', 'call:parcel']);
const TOYS = new Set(['toy', 'stick']);
const FEET = 0.35;

export function startMatch(game, kind, player) {
  const m = createMatch({ kind, player, zoom: game.dog.zoom, rng: game.rand });
  m.from = null; m.wait = 0; m.dragWas = 0;
  m.overdo = false;
  game.match = m;
  return m;
}

function overdone(game, m) {
  if (!TOYS.has(m.kind) || m.player !== 'you') return;
  const since = game.time - game.tugEnd, d = game.dog;
  if (!(since >= 0 && since < TUNE.tug.overdoWithin)) return;
  m.overdo = true;
  d.zoom = Math.min(100, d.zoom + TUNE.tug.overdoWind);
  m.zoom = d.zoom;
}

export function endMatch(game, why) {
  const m = game.match;
  if (!m) return;
  game.match = null;
  if (m.from && TOYS.has(m.kind) && m.player === 'you') game.tugEnd = game.time;
  if (game.use && game.use.id === 'tug') game.use = null;
  if (game.owner.posed && game.owner.posed.act === 'tug') game.owner.posed = null;
  const d = game.dog, ev = game.events;
  if (why !== 'over' || !m.over) {
    ev.push('tug:stopped');
    if (d.state === 'tug') go(d, next(d), game);
    return;
  }
  const won = (m.over === 'you') === (m.player === 'you'), out = m.player === 'you' ? OUTCOMES[m.kind] : null;
  ev.push((won ? 'tug:won:' : 'tug:lost:') + m.kind);
  if (out) out[won ? 'won' : 'lost'](game, m);
}

const OUTCOMES = {
  toy: {
    won(game, m) { heldUp(game, m); toyDone(game); },
    lost(game) { pranced(game); toyDone(game); },
  },
  stick: {
    won(game, m) {
      const d = game.dog, o = game.owner;
      heldUp(game, m);
      const g = Math.hypot(d.x - o.x, d.z - o.z) || 1;
      dropCarry(game, o.x + (d.x - o.x) / g * FEET, o.z + (d.z - o.z) / g * FEET);
    },
    lost(game) { pranced(game); },
  },
  lead: {
    won(game) {
      const d = game.dog;
      d.zoom = Math.max(0, d.zoom - TUNE.tug.leadEase);
      go(d, next(d), game);
    },
    lost(game) {
      const d = game.dog;
      go(d, next(d), game);
      if (ripped(game)) say(game, MESSAGES.rip);
    },
  },
};
function toyDone(game) { game.tried.add('tug'); tally(game); game.events.push('used:tug'); }
function heldUp(game, m) {
  const d = game.dog;
  cue(game.owner, 'hold', TUNE.tug.holdFor);
  d.urge = null;
  go(d, 'sit', game);
  if (game.day && !m.overdo) game.day.stats.tugWon = (game.day.stats.tugWon || 0) + 1;
}
function pranced(game) {
  const d = game.dog;
  prance(game, d, game.owner);
  d.zoom = Math.min(100, d.zoom + TUNE.tug.pranceWind);
}


export function tapStick(game) {
  const d = game.dog, o = game.owner;
  if (d.carry !== 'stick' || game.match) return false;
  const th = d.thing, was = { id: th.id, x: th.x, z: th.z, lx: th.lx, lz: th.lz, wind: th.wind };
  Object.assign(th, { id: 'stick', x: o.x, z: o.z, lx: o.x, lz: o.z, wind: 0 });
  if (!react(d, game, 'tug')) { Object.assign(th, was); say(game, MESSAGES.noTug); return false; }
  game.events.push('stick:tug');
  startMatch(game, 'stick', 'you');
  return true;
}


const TURNS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6];
function prance(game, d, o) {
  const a0 = Math.atan2(d.x - o.x, d.z - o.z), th = d.thing, rects = herRects(game, d);
  for (const r of TUNE.tug.pranceTo) {
    for (const turn of TURNS) {
      const x = d.x + Math.sin(a0 + turn) * r, z = d.z + Math.cos(a0 + turn) * r;
      if (!walkClear(d.x, d.z, x, z, rects, LOOK)) continue;
      th.id = 'tug'; th.x = x; th.z = z; th.lx = x; th.lz = z;
      if (react(d, game, 'prance')) return;
    }
  }
}

function stepTug(game, dt, from) {
  const m = game.match;
  if (!m) return;
  const o = game.owner, d = game.dog, ev = game.events;
  for (let i = from; i < ev.length; i++) {
    const e = ev[i];
    if (STOPS.has(e) || (e.startsWith('moment:') && MOMENTS.includes(e.slice(7)))) return endMatch(game, 'stopped');
  }
  const held = m.kind === 'toy' || m.player === 'you';
  const teeth = m.kind === 'lead' && m.player === 'her';
  if (locked(game) || o.inBed || o.couch || o.swimming || d.loose || (held && d.state !== 'tug') ||
    (teeth && (d.state !== 'grab' || d.grabbing !== 'lead')) ||
    (m.kind === 'lead' && (!d.onLead || (m.player === 'you' && !d.frenzy)))) return endMatch(game, 'stopped');
  if (!m.from) {
    if (held && !d.thing.at) { if ((m.wait += dt) > TUNE.tug.come) endMatch(game, 'stopped'); return; }
    m.from = { ox: o.x, oz: o.z, dx: d.x, dz: d.z };
    o.vx = o.vz = d.vx = d.vz = 0;
    overdone(game, m);
    ev.push('tug:start:' + m.kind);
  }
  const got = stepMatch(m, dt);
  for (let i = 0; i < got.length; i++) ev.push(got[i]);
  const ox = o.x, oz = o.z, grew = m.drag > m.dragWas;
  drag(game, m);
  tugPose(game, m, m.knot < 0 && grew && Math.hypot(o.x - ox, o.z - oz) > 1e-4);
  if (m.over) endMatch(game, 'over');
}

function tugPose(game, m, skid) {
  const o = game.owner, d = game.dog, T = TUNE.tug, p = m.pose || (m.pose = { act: 'tug', x: 0, z: 0, heading: 0, lean: 0, skid: 0 });
  const his = m.player === 'her' ? (m.him.surge.yank > 0 ? 1 : m.him.warn) : 0;
  p.x = o.x; p.z = o.z; p.heading = Math.atan2(d.x - o.x, d.z - o.z);
  p.lean = T.lean + (1 - T.lean) * his;
  p.skid = skid ? 1 : 0;
  o.posed = p;
}

function drag(game, m) {
  const f = m.from, o = game.owner, d = game.dog, share = Math.abs(m.drag - m.dragWas);
  m.dragWas = m.drag;
  if (m.knot === 0) return;
  const youLose = m.knot < 0, L = youLose ? o : d, W = youLose ? d : o;
  const sx = youLose ? f.ox : f.dx, sz = youLose ? f.oz : f.dz, wx = youLose ? f.dx : f.ox, wz = youLose ? f.dz : f.oz;
  const len = Math.hypot(wx - sx, wz - sz) || 1, ux = (wx - sx) / len, uz = (wz - sz) / len;
  const room = (W.x - sx) * ux + (W.z - sz) * uz - 2 * TUNE.body.r;
  const k = Math.max(0, Math.min(m.drag, room));
  let dx = sx + ux * k - L.x, dz = sz + uz * k - L.z;
  const go = Math.hypot(dx, dz);
  if (go < 1e-9) return;
  if (go > share) { dx *= share / go; dz *= share / go; }
  slideOn(L, dx, dz, TUNE.body.r, youLose ? game.solidRects : herRects(game, d));
}

export function tugView(game, out) {
  const m = game.match;
  if (!m || !m.from) return null;
  out.knot = m.knot; out.warn = aiSide(m).warn; out.player = m.player; out.kind = m.kind;
  return out;
}

export const myRects = game => (game.dog.onLead ? game.solidRects : game.youRects);

function swim(game) {
  const o = game.owner, p = game.pool, was = !!o.swimming;
  o.swimming = !!p && !o.inBed && !o.couch && inRect(o.x, o.z, p);
  if (o.swimming === was) return;
  game.events.push(o.swimming ? 'swim:in' : 'swim:out');
  if (o.swimming) { game.tried.add('pool'); tally(game); }
}
const EDGE = 0.1;
function poolEdge(game, move) {
  const o = game.owner, p = game.pool;
  if (!p) return;
  const gx = Math.max(p[0] - o.x, 0, o.x - p[2]), gz = Math.max(p[1] - o.z, 0, o.z - p[3]), off = Math.hypot(gx, gz);
  if (off > TUNE.swim.told) { game.poolTold = false; return; }
  if (game.poolTold || !game.dog.onLead || off > TUNE.body.r + EDGE || !(Math.hypot(move.x, move.z) > 0.05)) return;
  const R = TUNE.body.r + EDGE, ax = o.x + move.x * R, az = o.z + move.z * R;
  if (ax > p[0] - TUNE.body.r && ax < p[2] + TUNE.body.r && az > p[1] - TUNE.body.r && az < p[3] + TUNE.body.r) {
    game.poolTold = true;
    say(game, MESSAGES.poolEdge);
  }
}

function lieDown(game) {
  say(game, sitsDown(game) ? MESSAGES.sitDown : MESSAGES.lieDown);
  startLieDown(game);
}

function closeCall(game, hit) {
  if (game.fading) return;
  game.events.push('closeCall');
  if (game.day) game.day.stats.closeCalls++;
  game.msg.text = ''; game.msg.left = 0;
  startBump(game, hit.who || 'you', hit.car);
}

export function patHere(game) {
  const o = game.owner, d = game.dog;
  if (o.inBed || !canPat(d, game)) return false;
  if (nudging(game)) return true;
  return !o.couch && Math.hypot(d.x - o.x, d.z - o.z) <= TUNE.pat.reach && los(o.x, o.z, d.x, d.z, game.leadRects);
}
function patShows(game) {
  if (game.owner.inBed || (game.owner.couch && !nudging(game)) || !canPat(game.dog, game)) return false;
  if (patHere(game)) { game.patAt = game.time; return true; }
  return game.time - game.patAt < TUNE.pat.hold - 1e-9;
}

const NO_SIT = new Set(['sleep', 'sit', 'hide']);
export function sitHere(game) {
  const o = game.owner, d = game.dog;
  return !o.inBed && o.couch !== 'lie' && !NO_SIT.has(d.state) && Math.hypot(d.x - o.x, d.z - o.z) <= TUNE.sit.hear &&
    los(o.x, o.z, d.x, d.z, game.sightRects);
}
function sitShows(game) {
  if (sitHere(game)) { game.sitAt = game.time; return true; }
  const o = game.owner;
  if (o.inBed || o.couch === 'lie' || NO_SIT.has(game.dog.state)) return false;
  return game.time - game.sitAt < TUNE.sit.hold - 1e-9;
}

function where(game) {
  const room = roomAt(game, game.owner.x, game.owner.z);
  game.room = room;
  game.indoors = !!room && game.inside.has(room);
}
export function camRoom(game, x, z) {
  const room = roomAt(game, x, z);
  return room && game.inside.has(room) ? room : null;
}

export function roomAt(game, x, z) {
  const st = game.world.street, v = game.world.rooms.verge, drive = game.world.rooms.driveway;
  let room = st.footpath && inRect(x, z, st.footpath) && !(drive && inRect(x, z, drive)) ? 'footpath' : null;
  for (let i = 0; i < game.places.length && !room; i++) if (inRect(x, z, game.places[i][1])) room = game.places[i][0];
  if (!room && inRect(x, z, st.park)) room = 'park';
  if (!room && (inRect(x, z, st.road) || inRect(x, z, st.path))) room = 'street';
  if (!room && v && z >= v[1] && z <= v[3]) room = 'verge';
  if (!room && game.world.areas) { const a = areaAt(game.world, x, z); if (a) room = a.place || 'street'; }
  return room;
}

export function applyHooks(game, { at, lead, crate, gate, t, breakfast, visitor } = {}) {
  upBench(game);
  const hour = t === undefined || t === null || t === '' ? NaN : Number(t);
  if (Number.isFinite(hour) && hour > TUNE.day.start && !at && lead !== 'on') at = 'living';
  const xz = typeof at === 'string' && /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(at) ? at.split(',').map(Number) : null;
  const SPOTS = spots(game.world);
  const spot = (Object.hasOwn(SPOTS, at || '') && SPOTS[at]) || (xz && [xz[0], xz[1], 0, 'hand']) || (lead === 'on' ? SPOTS.door : null);
  const pen = crate === 'shut' && !!spot;
  if (crate === 'open' || (spot && !pen)) { game.crate.door.open = true; game.crate.door.t = 1; }
  if (gate === 'open') { const g = game.doors.find(d => d.kind === 'gate'); g.open = true; g.t = 1; }
  doorRects(game);
  if (spot) {
    const o = game.owner, d = game.dog;
    Object.assign(o, { x: spot[0], z: spot[1], vx: 0, vz: 0, inBed: false, couch: false, ground: false, lieT: 0 });
    if (pen) Object.assign(d, { gateShut: true, slideShut: true });
    else {
      beside(game);
      Object.assign(d, { state: 'roam', stateT: 0, target: null, pickT: 0, path: null });
    }
    game.leadAt = lead === 'on' ? 'hand' : spot[3];
    if (lead === 'on' && putLeadOn(d, o)) game.leadAt = 'dog';
  }
  settle(game);
  createDay(game, { startHour: Number.isFinite(hour) ? hour : TUNE.day.start });
  settleDrives(game);
  game.owner.outfit = outfitAt(Number.isFinite(hour) ? hour : TUNE.day.start);
  createWork(game);
  createCalls(game);
  createParkTriggers(game);
  createLadder(game);
  createPicnic(game);
  game.prizes = [];
  createMoments(game);
  game.ownerDay = createOwnerDay(game);
  createJobs(game);
  game.feed = createFeed(game);
  game.inUse = createInUse(game);
  game.grubby = createGrubby(game);
  game.habits = createHabits(game);
  game.garden = createGarden(game);
  game.discover = createDiscover(game);
  game.touch = createTouch(game);
  game.toys = createToys(game);
  game.shower = createShower(game);
  game.gusts = createGusts(game);
  game.grass = createMarks(game);
  game.ownLife = createOwnLife(game);
  game.funny = createFunny(game);
  createGown(game);
  resetThings(game);
  startHelper(game);
  pickBreakfast(game, game.pick);
  if (breakfast === 'bowl' || breakfast === 'puzzle') game.breakfast = breakfast;
  if (visitor) game.visitorId = visitor;
  offer(game);
  return spot;
}

export function outingHook(game, kind) {
  const d = game.dog, o = game.owner, w = game.walk, lay = game.lay, P = game.picnic;
  const put = (who, x, z, fx, fz) => Object.assign(who, { x, z, vx: 0, vz: 0, path: null, heading: Math.atan2(fx - x, fz - z) });
  const T = lay && lay.shelter ? lay.shelter.table : null, park = lay ? lay.park : null;
  if (w) w.reached = true;
  if ((kind === 'beg' || kind === 'raid') && T && P && P.in) {
    const mx = (T[0] + T[2]) / 2;
    if (kind === 'beg') {
      const mz = (T[1] + T[3]) / 2;
      put(o, T[2] + 1.6, mz - 0.9, T[2], mz);
      put(d, T[2] + 0.45, mz, T[2], mz);
      go(d, 'beg', game);
      return;
    }
    d.onLead = false;
    put(o, T[2] + 0.6, T[1] + 2.8, mx, T[1]);
    put(d, T[2] + 0.5, T[1] - 0.2, o.x, o.z);
    go(d, 'raid', game);
    Object.assign(d, { carry: 'sandwich', carryId: null, zoom: 70 });
    Object.assign(P, { sandwich: 'mouth', raided: true });
    d.thing.at = true;
    return;
  }
  if (kind === 'stickTug' && w && w.sticks && w.sticks.length) {
    const k = w.sticks[0];
    put(o, o.x, o.z, o.x + 1, o.z);
    put(d, o.x + 1, o.z, o.x, o.z);
    Object.assign(k, { at: 'mouth' });
    Object.assign(d, { carry: 'stick', carryId: k.id });
    Object.assign(d.thing, { id: 'stick', x: o.x, z: o.z, lx: o.x, lz: o.z, wind: 0, at: true });
    go(d, 'tug', game);
    startMatch(game, 'stick', 'you');
    return;
  }
  if (kind === 'peel') {
    const p = (game.cast || []).find(q => q.kind === 'walker' && !q.gone) || (game.cast || []).find(q => !q.gone);
    if (!p) return;
    d.onLead = false;
    put(p, o.x - 1.6, o.z - 2.4, o.x, o.z);
    put(d, o.x - 0.5, o.z - 1, p.x, p.z);
    game.parkBall = { ...game.ball, x: o.x + 1.3, z: o.z - 2.6, y: 0, vx: 0, vz: 0, state: 'lying', px: null, pz: null, found: true };
    setOff(d, game, p);
    return;
  }
  if ((kind === 'court' || kind === 'courtKid') && lay && lay.court) {
    const kid = (game.cast || []).find(q => q.kind === 'kid' && q.grown && !q.gone) || (game.cast || []).find(q => q.kind === 'kid' && !q.gone);
    if (!kid) return;
    const b = { x: d.x + Math.sin(d.heading) * 1.1, z: d.z + Math.cos(d.heading) * 1.1, vx: 0, vz: 0, state: 'loose', kid: null, t: 0,
      went: false, nosed: false, from: [kid.x, kid.z], fetchT: 0 };
    if (kind === 'courtKid') {
      put(kid, d.x + 2, d.z - 1.5, (lay.court.rect[0] + lay.court.rect[2]) / 2, (lay.court.rect[1] + lay.court.rect[3]) / 2);
      Object.assign(b, { state: 'kid', kid, nosed: true, x: kid.x, z: kid.z });
      kidFetch(kid, b.from[0], b.from[1], true);
    }
    game.courtBall = b;
    return;
  }
  if (kind === 'splash') {
    const b = tapBowl(lay);
    if (!b) return;
    put(d, b[0], b[1] - 0.42, b[0], b[1]);
    put(o, b[0] - 1.2, b[1] - 1.3, b[0], b[1]);
    go(d, 'splash', game);
    return;
  }
  if ((kind === 'balk' || kind === 'carry') && park && d.onLead) {
    const x = o.x;
    put(o, x, park[3] + 0.5, x, park[3] + 3);
    put(d, x + 0.3, park[3] - 0.6, x + 0.3, park[1]);
    if (w) w.balk = 'on';
    go(d, 'balk', game);
    if (kind === 'carry') carryUp(game);
    return;
  }
  if (kind === 'prize') {
    for (const k of ['stick', 'ball', 'stick']) {
      Object.assign(d, { carry: k, carryId: null });
      dropCarry(game, o.x, o.z);
    }
    return;
  }
  if (kind === 'tiles') {
    const s = COOL(game.world).find(q => q.tiles);
    if (!s) return;
    d.onLead = false;
    put(d, s.x, s.z, s.x + 1, s.z);
    put(o, s.x - 0.2, s.z + 1.1, s.x, s.z);
    d.arrive = { phase: 'tiles', ring: [], i: 0, t: 0, spot: s, down: true };
    go(d, 'tiles', game);
  }
}

export function settle(game) {
  const o = game.owner, d = game.dog, s = game.safe;
  doorRects(game);
  s.ox = o.x; s.oz = o.z; s.dx = d.x; s.dz = d.z;
  game.people[0][0] = o.x; game.people[0][1] = o.z;
  placePeople(game);
  game.dogs[0][0] = d.x; game.dogs[0][1] = d.z;
  game.patAt = -Infinity;
  where(game);
  offer(game);
  game.pat = patShows(game);
  game.bag = pooOffer(game);
  game.sitAt = -Infinity;
  game.canSit = sitShows(game);
}
