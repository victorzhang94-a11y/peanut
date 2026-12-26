import { statusLine } from './statusline.js?v=dc17f8a';
import { findPath, smooth } from './nav.js?v=dc17f8a';
import * as THREE from 'three';
import { drawSky, syncSky } from './draw/sky.js?v=dc17f8a';
import { syncWind, WIND } from './draw/wind.js?v=dc17f8a';
import { drawWorld, syncDoors, followSun, syncPuddle, syncMeal, syncWater, syncJarGlow, syncLeadBadge, syncPlaceBadge, placeLeadCoil } from './draw/world.js?v=dc17f8a';
import { updateFade } from './draw/fade.js?v=dc17f8a';
import { createWarm, renderWarm, warmOff, warmOn, warmAt, shimmerAt } from './draw/warm.js?v=dc17f8a';
import { POP, setPop, compilePop } from './draw/pop.js?v=dc17f8a';
import { HOUSE_LAMP } from './draw/houselamp.js?v=dc17f8a';
import { MATERIAL as PEOPLE_MATERIAL } from './draw/parts.js?v=dc17f8a';
import { createSlowSteps, slowStep } from './slowsteps.js?v=dc17f8a';
import { makeLightMood, syncLightMood, roadQuad } from './draw/lightmood.js?v=dc17f8a';
import { makeDoorLight, syncDoorLight, doorCam } from './draw/doorlight.js?v=dc17f8a';
import { makeFridgeCam, fridgeCam } from './draw/leanin.js?v=dc17f8a';
import { makeLightPlay, syncLightPlay } from './draw/lightplay.js?v=dc17f8a';
import { moodAt, musicMood, airHook } from './lightmood.js?v=dc17f8a';
import { makeClouds, syncClouds, passCloud, cloudShade } from './draw/clouds.js?v=dc17f8a';
import { syncJobs } from './draw/jobs.js?v=dc17f8a';
import { snapshot } from './draw/snapshot.js?v=dc17f8a';
import { jobsHook } from './jobs.js?v=dc17f8a';
import { feedHook, feedCard } from './feeding.js?v=dc17f8a';
import { grubbyOn, handsCard } from './grubby.js?v=dc17f8a';
import { gardenWet, gardenHook } from './gardenbed.js?v=dc17f8a';
import { touchHook } from './touch.js?v=dc17f8a';
import { dominoHook } from './dominoes.js?v=dc17f8a';
import { messHook } from './mess.js?v=dc17f8a';
import { ownerTouchHook } from './ownertouch.js?v=dc17f8a';
import { makeTouch, syncTouch } from './draw/touch.js?v=dc17f8a';
import { rainK, groundWet, showerHook } from './shower.js?v=dc17f8a';
import { gustHook } from './gusts.js?v=dc17f8a';
import { makeGrass, syncGrass, grassLevel } from './draw/grassmarks.js?v=dc17f8a';
import { makeRain, syncRain } from './draw/rain.js?v=dc17f8a';
import { wetBedOf, syncWetBed } from './draw/ground.js?v=dc17f8a';
import { ownerDayHooks } from './ownerday.js?v=dc17f8a';
import { outFade } from './gotout.js?v=dc17f8a';
import { textLine, partnerSaid } from './texts.js?v=dc17f8a';
import { overYou } from './ownervoice.js?v=dc17f8a';
import { practiseLabel, showMeLabel, dayLine, trickCard } from './tricks.js?v=dc17f8a';
import { ownerStory } from './ownerstory.js?v=dc17f8a';
import { makeDog, poseDog, dressDog, mouthFull, followJoints, makePerson, poseOwner, drawLead, screenPoint } from './draw/characters.js?v=dc17f8a';
import { drawGameLead } from './draw/lead.js?v=dc17f8a';
import { syncPeople, makeStars, poseStars, poseOwnerStars } from './draw/people.js?v=dc17f8a';
import { drawThings, syncThings } from './draw/things.js?v=dc17f8a';
import { createMinimap, renderMinimap, mapArea } from './draw/minimap.js?v=dc17f8a';
import { syncDogs } from './draw/dogs.js?v=dc17f8a';
import { rattleSlats } from './draw/neighbours.js?v=dc17f8a';
import { twitchShrubs } from './draw/park.js?v=dc17f8a';
import { syncCars, syncDrives, markerSlots, carMarkers } from './draw/cars.js?v=dc17f8a';
import { createRig, readStick, stepCam, cutCam, lapOf } from './draw/rig.js?v=dc17f8a';
import { camAim, stickToWorld } from './cammath.js?v=dc17f8a';
import { makeScuffs, syncScuffs } from './draw/scuffs.js?v=dc17f8a';
import { makeSand, syncSand } from './draw/sand.js?v=dc17f8a';
import { makeChaos, syncChaos } from './draw/chaos.js?v=dc17f8a';
import { chaosHooks, leadWhere, leadToTake, armsHook } from './peanutchaos.js?v=dc17f8a';
import { mailHook } from './postmail.js?v=dc17f8a';
import { uproarHook, uproarLevel } from './parkuproar.js?v=dc17f8a';
import { wrapVia } from './catwrap.js?v=dc17f8a';
import { treeHook } from './cattree.js?v=dc17f8a';
import { makeCatWrap, syncCatWrap } from './draw/catwrap.js?v=dc17f8a';
import { chainHook } from './ownerbrain.js?v=dc17f8a';
import { wantHooks } from './peanutwants.js?v=dc17f8a';
import { herWantHooks } from './peanut/wants.js?v=dc17f8a';
import { checkWorld, checkCharacters, checkControls, checkHelper } from './draw/selftest.js?v=dc17f8a';
import { probeFlicker } from './draw/flickerprobe.js?v=dc17f8a';
import { createHud, renderHud, renderThought, renderHit, renderTalk, renderEmoji, renderWait, tugTap, headLift } from './hud.js?v=dc17f8a';
import { talker } from './talk.js?v=dc17f8a';
import { emojis, funnyHook } from './funny.js?v=dc17f8a';
import { waitOf } from './things.js?v=dc17f8a';
import { pinLine } from './speech.js?v=dc17f8a';
import { headOf } from './draw/person.js?v=dc17f8a';
import { wireContext, contextView } from './offers.js?v=dc17f8a';
import { drawBubbles, busyMid, ICONS } from './draw/bubble.js?v=dc17f8a';
import { hushWantHint } from './herhints.js?v=dc17f8a';
import { makeHitMark, syncHitMark } from './draw/hitmark.js?v=dc17f8a';
import { makeFinds, syncFinds } from './draw/finds.js?v=dc17f8a';
import { syncDiscoveries } from './draw/discoveries.js?v=dc17f8a';
import { discoverHook } from './discoveries.js?v=dc17f8a';
import { syncToys } from './draw/toys.js?v=dc17f8a';
import { toyHook } from './toys.js?v=dc17f8a';
import { drawParkLife, syncParkLife, drawPrizes, syncPrizes } from './draw/parklife.js?v=dc17f8a';
import { walkHook } from './peanut/walk.js?v=dc17f8a';
import { showEnd, fetchLine, heelLine, cardMoments } from './endcard.js?v=dc17f8a';
import { didCard } from './didcard.js?v=dc17f8a';
import { dropLoading } from './loading.js?v=dc17f8a';
import { createPause, setPause, stepsWhile, watchAway, createWakeLock, holdAwake, letSleep, pauseByButton } from './pause.js?v=dc17f8a';
import { showPaused } from './pausecard.js?v=dc17f8a';
import { clockHours, clockText, endDay } from './day.js?v=dc17f8a';
import { createInput } from './input.js?v=dc17f8a';
import { createGame, step, applyHooks, roomAt, camRoom, tugView, outingHook, busyHands, msgKey } from './game.js?v=dc17f8a';
import { holdRoom } from './wallrooms.js?v=dc17f8a';
import { fenceLocked } from './peanut/social.js?v=dc17f8a';
import { workView } from './work.js?v=dc17f8a';
import { addCar } from './cars.js?v=dc17f8a';
import { startBump } from './checkpoint.js?v=dc17f8a';
import { herStop, skipToStop, herSkipText, jumpToPart, jumpList, tapJump, pickJump, closeJump, jumpShown, holdJump } from './skip.js?v=dc17f8a';
import { VISITORS, pickVisitor, stepSpot, PARCEL_SIDE } from './visitor.js?v=dc17f8a';
import { setWho } from './helper.js?v=dc17f8a';
import { herTurn, openHer, mornings, countMorning } from './herturn.js?v=dc17f8a';
import { wantCard, lastWho, saveWho, lastAs, saveAs, showStart, whoFor, COPY, lastTwist, saveTwist, reloadHome } from './startcard.js?v=dc17f8a';
import { findsLine, bank as bankFinds, foundNow, readFinds } from './finds.js?v=dc17f8a';
import { saveOf, keep as keepSave, drop as dropSave, readSave, weatherOf, carryOn as carryDay } from './resume.js?v=dc17f8a';
import { coachFor } from './coachstore.js?v=dc17f8a';
import { showThumbs } from './coachcard.js?v=dc17f8a';
import { createCoach, stepCoach, coachSlow, pauseCoach, toldAlready } from './coach.js?v=dc17f8a';
import { acting } from './doing.js?v=dc17f8a';
import { createHints, createHerHints, stepHints, hintMarks, nextBowlSpot, lostKeysSpot, nudgeHook } from './hints.js?v=dc17f8a';
import { roastHook } from './roasts.js?v=dc17f8a';
import { idleHook } from './herhints.js?v=dc17f8a';
import { loopHook } from './herloop.js?v=dc17f8a';
import { winsHook } from './herwins.js?v=dc17f8a';
import { ownLifeHook } from './ownlife.js?v=dc17f8a';
import { createCoachHud, renderCoach } from './coachhud.js?v=dc17f8a';
import { sniffing } from './senses.js?v=dc17f8a';
import { startPeanut, stepAsPeanut, peanutScore, peanutMarks, peanutOwnerLine, chainLeft } from './peanutmode.js?v=dc17f8a';
import { makeScent, syncScent, scentOf } from './draw/scent.js?v=dc17f8a';
import { makeBigDay, syncBigDay } from './draw/bigday.js?v=dc17f8a';
import { makeSurprises, syncSurprises } from './draw/surprises.js?v=dc17f8a';
import { makeReact, syncReact } from './draw/react.js?v=dc17f8a';
import { makeCalls, syncCalls } from './draw/calls.js?v=dc17f8a';
import { startCall } from './calls.js?v=dc17f8a';
import { startTrigger } from './parktriggers.js?v=dc17f8a';
import { ladderHook } from './ladder.js?v=dc17f8a';
import { looseHook } from './parkloose.js?v=dc17f8a';
import { makeParkCat, syncParkCat } from './draw/parktriggers.js?v=dc17f8a';
import { makeMoments, syncMoments } from './draw/moments.js?v=dc17f8a';
import { startMoment } from './moments.js?v=dc17f8a';
import { makePoo, syncPoo, makeWipe, syncWipe } from './draw/poo.js?v=dc17f8a';
import { makeGuard, syncGuard } from './draw/guard.js?v=dc17f8a';
import { accidentHooks } from './accident.js?v=dc17f8a';
import { makeDaily, syncDaily } from './draw/daily.js?v=dc17f8a';
import { freshWeather } from './daily.js?v=dc17f8a';
import { makeNextDoor, syncNextDoor } from './draw/nextdoor.js?v=dc17f8a';
import { makeOwnerDay, syncOwnerDay } from './draw/ownerday.js?v=dc17f8a';
import { makeOwnerC, syncOwnerC, ownerHands } from './draw/ownerc.js?v=dc17f8a';
import { syncFar } from './draw/farstreet.js?v=dc17f8a';
import { makeDodgy, syncDodgy } from './draw/dodgy.js?v=dc17f8a';
import { createLoot, stepLoot } from './homeloot.js?v=dc17f8a';
import { showLoot } from './draw/homeloot.js?v=dc17f8a';
import { SKYLIGHT } from './draw/hisroof.js?v=dc17f8a';
import { makeHomeLights, syncHomeLights } from './draw/homelights.js?v=dc17f8a';
import { dodgyHook } from './dodgylife.js?v=dc17f8a';
import { readGown, wearGown, keepGown, gownHook, gownWon } from './gown.js?v=dc17f8a';
import { makeGownStand, syncGownStand } from './draw/gownstand.js?v=dc17f8a';
import { readyGown } from './draw/doggown.js?v=dc17f8a';
import { bossOn, bossHook, bossCard, bossBuzz } from './boss.js?v=dc17f8a';
import { makeBoss, syncBoss, bossCam } from './draw/boss.js?v=dc17f8a';
import { createBossHud, renderBoss } from './bosshud.js?v=dc17f8a';
import { createBossSound, stepBossSound, hushBoss } from './bosssound.js?v=dc17f8a';
import { makeLife, syncLife } from './draw/lifehour.js?v=dc17f8a';
import { makeNature, syncNature } from './draw/nature.js?v=dc17f8a';
import { syncBlobs } from './draw/contact.js?v=dc17f8a';
import { noticeHook } from './notice.js?v=dc17f8a';
import { lifeHook } from './lifehour.js?v=dc17f8a';
import { farCarHook } from './farcar.js?v=dc17f8a';
import { powerOut } from './powercut.js?v=dc17f8a';
import { makeHomeLife, syncHomeLife } from './draw/homelife.js?v=dc17f8a';
import { nextDoorHooks } from './nextdoor.js?v=dc17f8a';
import { bigDayHooks } from './bigday.js?v=dc17f8a';
import { schemeHooks } from './peanutschemes.js?v=dc17f8a';
import { pooHooks, crowdPoo } from './poo.js?v=dc17f8a';
import { habitHook } from './habits.js?v=dc17f8a';
import { peanutHud, setPeanut, renderPeanutHud, showPeanutCard, peanutClear, BUTTONS } from './peanutcard.js?v=dc17f8a';
import { NAMES as WHO_NAMES } from './helper.js?v=dc17f8a';
import { lang } from './lang.js?v=dc17f8a';
import { THEY } from './zh/grammar.js?v=dc17f8a';
import { ease } from './ease.js?v=dc17f8a';
import { titlePose, titlePeanut, glidePose, glideEase } from './titlecam.js?v=dc17f8a';
import { drawPortraits } from './draw/portraits.js?v=dc17f8a';
import { createSound, unlock, listen, play as playSound, setBeds, setMuffle, setMusic, setMuted, muted } from './sound.js?v=dc17f8a';
import { createMenuSong } from './menusong.js?v=dc17f8a';
import { createSoundMap, mapSounds } from './soundmap.js?v=dc17f8a';
import { createMouth, mumble, hush } from './mumblesound.js?v=dc17f8a';
import { createFeel, feelStep } from './feel.js?v=dc17f8a';
import { makePuffs, spawnPuffs, syncPuffs } from './draw/puffs.js?v=dc17f8a';
import { makeInUse, syncInUse } from './draw/inuse.js?v=dc17f8a';
import { inUseHook } from './inuse.js?v=dc17f8a';
import { createBuzz, buzz } from './buzz.js?v=dc17f8a';
import { wirePress, pressFrames } from './press.js?v=dc17f8a';
import { leadShows } from './herwalks.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';
import raw from './worlddata.js?v=dc17f8a';
import { openWorld } from './parkedges.js?v=dc17f8a';
const data = openWorld(raw);

const oops = window.__oops || (e => (window.__errors || (window.__errors = [])).push(String(e && e.message || e)));

const params = new URLSearchParams(location.search);
const STEP = 0.05;
const THROW = params.get('throw') === '1';
const FREEZE = params.get('freeze') === '1';
const NOFRAMES = params.get('noframes') === '1';

const host = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ antialias: false });
const SHARP = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(SHARP);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
host.appendChild(renderer.domElement);
const LOOKTEST = params.get('look') || 'both';
setPop(LOOKTEST === 'pop' || LOOKTEST === 'both');
const warm = createWarm(renderer, renderer.getDrawingBufferSize(new THREE.Vector2()), { colour: LOOKTEST === 'colour' || LOOKTEST === 'both', pop: LOOKTEST === 'pop' || LOOKTEST === 'both' }), slow = createSlowSteps(SHARP);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#86bfe8');
scene.fog = new THREE.Fog(TUNE.haze.colour, TUNE.haze.fog[0], TUNE.haze.fog[1]);
const camera = new THREE.PerspectiveCamera(TUNE.cam.fov, 1, TUNE.cam.near, TUNE.cam.far);
const CARD = wantCard(params);
const today = new Date(), dateAt = Number(params.get('date'));
const dateHook = Number.isInteger(dateAt) && dateAt > 19000101 && dateAt < 99991231 ? dateAt : null, thisDate = dateHook || today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
const kept = (() => { try { return globalThis.localStorage || null; } catch { return null; } })();
const NEW_DAY = 'peanutsDay.newDay', newDay = CARD ? takeNewDay() : null;
const carried = CARD && !newDay ? (params.get('carry') === '1' ? { who: null, as: null, date: thisDate } : readSave(kept, thisDate, dateHook ? null : Date.now())) : null;
const itsWeather = weatherOf(carried), date = carried ? carried.date : thisDate;
function takeNewDay() {
  try { const v = sessionStorage.getItem(NEW_DAY); sessionStorage.removeItem(NEW_DAY); return v ? { who: v.startsWith('emily') ? 'emily' : 'victor', as: v.endsWith(':peanut') ? 'peanut' : null } : null; } catch { return null; }
}
const view = drawWorld(scene, data, { daily: true, handsOn: true, leadOut: true, date });
view.camera = camera;
const wetView = wetBedOf(view.group);
const skyView = drawSky(scene, view, data);
const clouds = makeClouds(view.group);
const rainView = makeRain(host, view.group);

const coach = coachFor(params);
let who = whoFor(params, { card: CARD, last: CARD ? lastWho() : 'victor' }), playing = !CARD;
if (carried && !carried.who) carried.who = who;
const twistAt = params.get('twist');
const forced = ['bin', 'wind', 'hot', 'grey'].includes(twistAt);
const weatherNow = forced ? { twist: twistAt, sky: null, wind: null } : itsWeather || freshWeather(Math.random, lastTwist());
if (!forced && !itsWeather) saveTwist(weatherNow.twist);
const game = createGame(data, { who, date, daily: true, twist: weatherNow.twist, sky: weatherNow.sky, wind: weatherNow.wind, event: params.get('event'), surprises: params.get('surprise'), secret: params.get('secret'), fenceToy: params.get('fencetoy'), pace: params.get('pace') === 'steady' ? 'steady' : 'cozy', ownerDay: true, squatHold: true, herBody: true, herMoments: true, quiet: true, talk: true, feedHand: true, handsOn: true, parkChaos: true, rewardWorld: true, later: true });
const spot = applyHooks(game, { at: params.get('at'), lead: params.get('lead'), crate: params.get('crate'), gate: params.get('gate'),
  t: params.get('t'), breakfast: params.get('breakfast'),
  visitor: Object.hasOwn(VISITORS, params.get('visitor') || '') ? params.get('visitor') : pickVisitor() });
const startAt = (key, set) => { const n = Number(params.get(key) ?? NaN); if (Number.isFinite(n)) set(Math.min(100, Math.max(0, n))); };
startAt('zoom', n => { game.dog.zoom = n; });
startAt('health', n => { game.owner.health = n; });
startAt('needs', n => { game.dog.needs = n; });
jobsHook(game, params.get('jobs'));
feedHook(game, params.get('feed'));
if (params.get('feed')) step(game, 0, { move: { x: 0, z: 0 }, actions: [] });
const face = Number(params.get('face') ?? NaN);
if (Number.isFinite(face)) game.owner.heading = face * Math.PI / 180;
ownerDayHooks(game, params.get('owner'));
if (params.get('free') === '1' || params.has('walked')) {
  game.day.walks = game.day.stats.walks = 1;
  step(game, 0, { move: { x: 0, z: 0 }, actions: [] });
}
game.clockFree = !CARD;
const bumped = params.get('bump');
if (bumped === 'you' || bumped === 'peanut') {
  const b = bumped === 'you' ? game.owner : game.dog, lane = game.traffic.lanes[1].z0 < b.z ? 1 : 0;
  const car = addCar(game.traffic, lane, b.x - game.traffic.lanes[lane].dir * (TUNE.cars.size[0] / 2 + 1.2), 4);
  if (car) { game.events.push('closeCall'); startBump(game, bumped, car); }
}
const snd = createSound(), smap = createSoundMap(game), ear = { rx: 1, rz: 0, taps: 0, next: '', said: null }, mouth = createMouth(snd);
listen(snd, window, document, () => playing);
const fx = drawThings(view, data);
const rx = makeReact(view.group, game, view.binBlack);
const touchView = makeTouch(view, game);
const dcalls = makeCalls(view.group, game);
const pcat = makeParkCat(view.group);
for (const kind of (params.get('call') || '').split(',').filter(Boolean)) startCall(game, kind);
if (params.get('signed') === '1' && game.calls) {
  const [x, z] = stepSpot(game, PARCEL_SIDE);
  game.calls.parcel = { x, z }; game.calls.stats.parcel = 'signed';
}
const FEEL = params.get('feel') !== '0';
const puffs = makePuffs(view.group), feel = createFeel(), bzz = createBuzz(window, document);
const inUse = makeInUse(view, data, fx);
if (FEEL) wirePress(document, () => { if (playing) playSound(snd, 'press', TUNE.sound.mix.press[1]); });
const hmark = makeHitMark(view.group);
const dmoments = makeMoments(view.group, game);
for (const m of (params.get('moment') || '').split(',').filter(Boolean)) startMoment(game, ...m.split(':'));
const pz = makePoo(view.group, game, view);
const wipe = makeWipe(view.group);
const guard = makeGuard(view.group);
const dday = makeDaily(view.group, view, game);
const odraw = makeOwnerDay(view.group, view, game);
const hlife = makeHomeLife(view.group, view, game, odraw);
const nextd = makeNextDoor(view.group, view, game);
const cwd = makeCatWrap(view.group);
const bossView = makeBoss(view, view.group), bossSnd = createBossSound(snd);
const dodgyView = makeDodgy(view.group, game);
const dlife = makeLife(view.group, game);
const dnature = makeNature(view.group, game);
const ocd = makeOwnerC(view.group, game);
const finds = makeFinds(view.group);
const gownStand = makeGownStand(view.group);
const plife = drawParkLife(view, game.lay);
const prizes = drawPrizes(view);
const grassView = makeGrass(game.lay);
const pea = makeDog();
let me = makePerson(who);
view.group.add(pea.root, me.root);
const myStars = makeStars(), herStars = makeStars(), herCrown = new THREE.Vector3();
me.root.add(myStars); pea.root.add(herStars);
let title = CARD ? makeTitle(params.has('title') ? Number(params.get('title')) : NaN) : null;
function makeTitle(at) {
  const dog = makeDog(), held = Number.isFinite(at);
  dog.root.name = 'peanut:title';
  dog.ring.removeFromParent(); dog.ring = null;
  view.group.add(dog.root);
  const T = { dog, her: { x: 0, z: 0, heading: 0, state: 'trot' }, t: held ? at : 0, held, pose: titlePose(held ? at : 0),
    eye: { x: 0, y: 0, z: 0 }, spot: [0, 0, TUNE.title.herY], gone: false, dressed: '', glide: null, own: new Map(),
    dispose() { T.gone = true; dropModel(dog.root, pea.root); } };
  T.targets = [T.spot];
  ownMaterials(T);
  return T;
}
function ownMaterials(T) {
  const shared = new Set();
  pea.root.traverse(o => { for (const m of [].concat(o.material || [])) shared.add(m); });
  const mine = m => {
    if (T.own.has(m)) return T.own.get(m);
    const c = shared.has(m) ? m.clone() : m;
    c.transparent = true; c.needsUpdate = true;
    T.own.set(m, c); T.own.set(c, c);
    return c;
  };
  T.dog.root.traverse(o => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(mine) : mine(o.material); });
}
function fadeTitleDog(T, a) {
  if (a <= 0) { T.dog.root.visible = false; return; }
  for (const m of T.own.values()) m.opacity = a;
  if (a < 0.5) T.dog.root.traverse(o => { o.castShadow = false; });
}
function dropModel(root, keep) {
  const kept = new Set();
  keep.traverse(o => {
    if (o.geometry) kept.add(o.geometry);
    if (o.skeleton) kept.add(o.skeleton);
    for (const m of [].concat(o.material || [])) { kept.add(m); for (const v of Object.values(m)) if (v && v.isTexture) kept.add(v); }
  });
  root.removeFromParent();
  root.traverse(o => {
    if (o.geometry && !kept.has(o.geometry)) o.geometry.dispose();
    if (o.skeleton && !kept.has(o.skeleton)) o.skeleton.dispose();
    for (const m of [].concat(o.material || [])) {
      if (kept.has(m)) continue;
      for (const v of Object.values(m)) if (v && v.isTexture && !kept.has(v)) v.dispose();
      m.dispose();
    }
  });
}
const _tEye = new THREE.Vector3(), _tAt = new THREE.Vector3();
function showTitle(dt) {
  const T = title, G = T.glide, U = TUNE.title;
  if (!T.held) T.t += dt;
  titlePeanut(T.t, T.her);
  T.spot[0] = T.her.x; T.spot[1] = T.her.z;
  poseDog(T.dog, T.her, t, dt);
  if (G && !G.held) { G.s += dt; G.k = Math.min(1, G.s / U.glide); }
  const P = G ? glidePose(G.from, rig.pose, G.k, G.pose) : titlePose(T.t, T.pose), { eye, target } = P;
  camera.position.copy(view.group.localToWorld(_tEye.set(eye.x, eye.y, eye.z)));
  camera.lookAt(view.group.localToWorld(_tAt.set(target.x, target.y, target.z)));
  T.eye.x = eye.x; T.eye.y = eye.y; T.eye.z = eye.z;
  if (!G) return;
  G.ground.x = eye.x; G.ground.z = eye.z;
  fadeTitleDog(T, 1 - Math.min(1, G.k * U.glide / U.fade));
  if (G.k >= 1 && !G.held) intoTheDay();
}
function play(pick, as, carrying = false) {
  if (!title || title.glide) return null;
  if (!carrying && ((itsWeather && !forced) || date !== thisDate)) {
    if (as !== 'peanut') saveWho(pick);
    saveAs(as); dropSave(kept);
    try { sessionStorage.setItem(NEW_DAY, pick + (as === 'peanut' ? ':peanut' : '')); } catch {  }
    leaving = true; reloadHome();
    return new Promise(() => {});
  }
  swap(pick);
  if (as !== 'peanut') { saveWho(pick); openHer(kept); }
  saveAs(as);
  game.mornings = Math.max(0, mornings(kept) - (carrying && carried ? 1 : 0));
  if (as === 'peanut') beginPeanut();
  if (carrying && carried && carryDay(game, carried)) {
    findsKey = null;
    coach.thumbs = coach.pThumbs = false; toldAlready(guide); jl.opened = true;
  } else { dropSave(kept); countMorning(kept); }
  game.clockFree = false;
  holdAwake(wake);
  const T = title, v = () => ({ x: 0, y: 0, z: 0 });
  return new Promise(done => {
    T.glide = { from: { eye: { ...T.pose.eye }, target: { ...T.pose.target } }, s: 0, k: 0, held: false, done,
      pose: { eye: v(), target: v() }, ground: { x: 0, z: 0 } };
  });
}
function intoTheDay() {
  const T = title;
  title = null;
  portraits = null; setPortraits = null;
  hudRoot.style.visibility = '';
  playing = true;
  game.clockFree = true;
  holdAwake(wake);
  T.glide.done();
  try { T.dispose(); } catch (e) { console.warn('the title Peanut was not freed:', e); }
  if (asPeanut ? coach.pThumbs : coach.thumbs) thumbsCard();
}
const PARCEL = [0.34, 0.24, 0.26], parcel = new THREE.Mesh(new THREE.BoxGeometry(...PARCEL),
  new THREE.MeshStandardMaterial({ color: '#b98d5a', roughness: 0.9 }));
parcel.castShadow = true; parcel.visible = false; parcel.scale.setScalar(0.01);
view.group.add(parcel);
let parcelK = 0;
const hudRoot = document.getElementById('hud');
const hud = createHud(hudRoot);
const ph = peanutHud(hud);
const minimap = createMinimap(document.getElementById('hud'), data);
const guide = createCoach(game, coach);
const coachHud = createCoachHud(hud);
let hints = createHints(game), hv = stepHints(hints, game, 0);
if (params.get('nudge') === '1') nudgeHook(hints);
if (title) hudRoot.style.visibility = 'hidden';
hud.mute.addEventListener('click', () => { if (!playing) return; unlock(snd); setMuted(snd, !muted(snd)); });
const pause = createPause(), wake = createWakeLock(typeof navigator === 'undefined' ? null : navigator);
let pausedCard = null, hushed = false;
const live = () => playing && !ended;
hud.pause.addEventListener('click', () => { if (live() && !pause.on) pauseByButton(pause, wake); });
watchAway(pause, document, { live, back: () => { if (live()) holdAwake(wake); } });
function carryOn() {
  setPause(pause, false);
  pausedCard = null; hushed = false;
  unlock(snd);
  holdAwake(wake);
  last = performance.now();
}
const sideCard = () => ({ side: asPeanut ? 'peanut' : 'owner', who: game.who });
function thumbsCard() {
  setPause(pause, true, 'thumbs');
  showThumbs(document.body, () => carryOn(), sideCard());
}
const pausedOpts = { carryOn, howTo: back => showThumbs(document.body, back, sideCard()), leave: () => { leaving = true; dropSave(kept); reloadHome(); } };
let leaving = false;
const homeLoot = game.parkChaosOn && data.street.open ? createLoot(kept) : null, homeLights = homeLoot && makeHomeLights(view.roofMeshes[SKYLIGHT.roof], view.xmas, view.frontPanes), HOME_SEEN = { dark: 0, lamp: 0, indoors: false, near: true };
if (homeLights) view.group.add(homeLights.mesh);
if (homeLoot && params.has('loot')) Object.assign(homeLoot, { n: Math.min(11, Number(params.get('loot')) || 0), fresh: false });
try { game.jogKnown = !!kept && kept.getItem('peanut-jogged') === '1'; } catch { game.jogKnown = true; }
let jogKept = !!game.jogKnown;
game.beatenBoss = readFinds(kept).got.includes('boss:won');
wearGown(game, readGown(kept));
const BOSS_SEEN = 'peanutsDay.bossSeen';
try { game.bossSeen = Object.fromEntries((JSON.parse((kept && kept.getItem(BOSS_SEEN)) || '[]') || []).map(k => [k, true])); } catch { game.bossSeen = {}; }
let findsKey = String(Date.now());
function keepDay() { if (live()) { bankFinds(kept, foundNow(game), findsKey); findsKey = null; } if (live() && !leaving) keepSave(kept, saveOf(game, who, asPeanut ? 'peanut' : null)); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { keepDay(); hush(mouth); } });
addEventListener('pagehide', keepDay);
const skipArm = { key: null, until: -Infinity }, jl = jumpList();
hud.skip.addEventListener('click', () => {
  if (!playing) return;
  if (!asPeanut) { tapJump(game, jl, performance.now() / 1000); return; }
  const s = herStop(game), now = performance.now() / 1000;
  if (s === null) return;
  if (skipArm.key === s.key && now < skipArm.until) { skipArm.key = null; skipToStop(game, s); return; }
  skipArm.key = s.key; skipArm.until = now + TUNE.skip.confirm;
});
if (params.get('skip') === 'armed') { const s = herStop(game); skipArm.key = s && s.key; skipArm.until = Infinity; }
hud.onJump = key => { if (playing && !asPeanut) pickJump(game, jl, key); };
hud.onJumpTouch = on => holdJump(jl, on, performance.now() / 1000);
let eaten = null;
window.addEventListener('pointerdown', e => {
  eaten = null;
  if (!jl.open || hud.skip.contains(e.target) || hud.jump.contains(e.target)) return;
  closeJump(jl); eaten = e.pointerId;
  e.stopPropagation(); e.preventDefault();
}, true);
for (const type of ['pointermove', 'pointerup', 'pointercancel']) window.addEventListener(type, e => {
  if (eaten === null || e.pointerId !== eaten) return;
  e.stopPropagation();
  if (type !== 'pointermove') eaten = type === 'pointerup' ? 'click' : null;
}, true);
window.addEventListener('click', e => { if (eaten === 'click') { eaten = null; e.stopPropagation(); e.preventDefault(); } }, true);
if (params.get('jump') === 'open') { tapJump(game, jl, 0); jl.until = Infinity; }
if (params.get('jump') && params.get('jump') !== 'open') { jl.opened = true; jumpToPart(game, params.get('jump')); }
const bossHud = createBossHud(hud);
const input = createInput(document.body);
const taps = [];
for (const name of ['bag', 'pat', 'treat', 'pull', 'sit', 'whine', 'bite', 'go', 'dodge', 'bossGrab', 'bossSkip']) input.onAction(name, () => taps.push(name));
const feedContext = wireContext(input, game, taps);
hud.work.onTap = choice => taps.push('work:' + choice);
const yaw = Number(params.get('yaw') ?? NaN) * Math.PI / 180;
const zoomin = Number(params.get('zoomin') ?? NaN);
if (zoomin > 0.1 && zoomin < 4) { TUNE.camHeight *= zoomin; TUNE.camBack *= zoomin; }
const rig = createRig(view, camera, game.owner.x, game.owner.z, Number.isFinite(yaw) ? yaw : spot ? spot[2] : Math.PI);
{
  const at = camAim(game, false, { x: 0, z: 0 });
  game.view = { x: at.x, z: at.z, yaw: rig.yaw, aspect: camera.aspect };
}
for (const kind of (params.get('trigger') || '').split(',').filter(Boolean)) startTrigger(game, kind);
if (params.get('cloud') === '1') passCloud(clouds, rig.x, rig.z);

let asPeanut = false, scraps = null, sand = null, chaos = null, scent = null, bigd = null, surp = null, hopY = 0, shake = 0;
let camHeld = null;
const trail = { x: 0, y: 0.8, z: 0 };
function beginPeanut() {
  if (asPeanut) return;
  asPeanut = true;
  startPeanut(game);
  hints = createHerHints(game); hv = stepHints(hints, game, 0);
  setPeanut(ph, true);
  cutCam(rig, game, true);
  const at = game.asPeanut.scraps, mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.16), mat('#d9c6a0'));
  const crust = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.09), mat('#b9783a'));
  bag.position.set(0, 0.07, 0); bag.rotation.y = 0.5; crust.position.set(0.2, 0.025, 0.1); crust.rotation.y = -0.4;
  bag.castShadow = crust.castShadow = true;
  scraps = new THREE.Group();
  scraps.add(bag, crust); scraps.position.set(at[0], 0, at[1]);
  view.group.add(scraps);
  sand = makeSand(view.group, TUNE.asPeanut.printsMax, 8);
  chaos = makeChaos(view.group, pea.mouth, game.asPeanut);
  scent = makeScent(view.group, Math.max(TUNE.asPeanut.walk.scent.glints, TUNE.senses.glints));
  bigd = makeBigDay(view.group, view, game);
  surp = makeSurprises(view.group, view, game);
}
if (params.get('as') === 'peanut') beginPeanut();
if (asPeanut && params.get('skip') === 'go') skipToStop(game, herStop(game));
if (CARD) game.clockFree = false;
const herAt = (params.get('her') || '').split(',').map(Number);
if (asPeanut && herAt.length === 2 && herAt.every(Number.isFinite)) Object.assign(game.dog, { x: herAt[0], z: herAt[1], vx: 0, vz: 0 });
noticeHook(game, params.get('notice'));
dodgyHook(game, params.get('dodgy'));
bossHook(game, params.get('boss'), params.get('beaten') === '1', params.get('alone') === '1');
gownHook(game, params.get('gown'));
lifeHook(game, params.get('life'));
farCarHook(game, params.get('farcar'));
gardenHook(game, params.get('garden'));
toyHook(game, params.get('toy'));
discoverHook(game, params.get('discover'));
ownerTouchHook(game, params.get('otouch'), params.get('otdone') === '1', /,/.test(params.get('at') || ''));
touchHook(game, params.get('touch'));
showerHook(game, params.get('shower'));
airHook(game, params.get('air'));
if (params.get('tv') === '1') game.on.tv = true;
const lmView = makeLightMood(view, game, data), lpView = makeLightPlay(view, data, lmView), dlView = makeDoorLight(view, game), fcView = makeFridgeCam(data), moodNow = game.parkChaosOn ? {} : null, musicNow = {}, roadNow = [[0, 0], [0, 0], [0, 0], [0, 0]];
const LIGHTPLAY = params.get('lightplay') !== '0';
dominoHook(game, params.get('domino'));
messHook(game, params.get('tidy'));
if (asPeanut && params.get('grubby') === '1' && game.grubby) { game.grubby.on = true; game.asPeanut.meal.done = true; }
inUseHook(game, params.get('inuse'));
if (asPeanut) chaosHooks(game, params);
if (asPeanut && params.has('walked')) { game.asPeanut.meal.done = true; game.asPeanut.ate = true; }
if (asPeanut && params.get('walked') === 'back') game.asPeanut.brain.backAt = clockHours(game.day);
if (asPeanut) nextDoorHooks(game, params);
if (asPeanut) bigDayHooks(game, params);
if (asPeanut) schemeHooks(game, params);
if (asPeanut) wantHooks(game, params);
else herWantHooks(game, params);
if (asPeanut) {
  const d = game.dog, g = params.get('gesture');
  if (['happy', 'alert', 'guilty', 'sulky'].includes(params.get('feel'))) d.feel = params.get('feel');
  if (params.get('creep') === '1') d.creep = true;
  if (params.get('slink') === '1') { d.slinkT = TUNE.asPeanut.body.slink; d.feel = 'guilty'; }
  if (TUNE.react.cues[g] && ['shake', 'sneeze', 'scratch', 'bow'].includes(g)) d.gesture = { kind: g, t: TUNE.react.cues[g] * 0.5, dur: TUNE.react.cues[g] };
}
if (!asPeanut && params.has('habit')) habitHook(game, params.get('habit'), (params.get('habitat') || '').split(',').map(Number).filter(Number.isFinite).length === 2 ? params.get('habitat').split(',').map(Number) : null);
pooHooks(game, params);
for (const kind of (params.get('ladder') || '').split(',').filter(Boolean)) ladderHook(game, kind);
if (params.has('loose')) looseHook(game);
const funAt = params.get('fun');
if (!asPeanut && (funAt === 'call' || funAt === 'toss')) {
  if (funAt === 'toss') game.pouch = Math.max(game.pouch, 3);
  Object.assign(game.dog, funAt === 'call' ? { x: 9.4, z: 7 } : { x: 5, z: 10 }, { vx: 0, vz: 0, onLead: false });
}
const himAt = (params.get('him') || '').split(',').map(Number);
if (asPeanut && himAt.length === 2 && himAt.every(Number.isFinite)) Object.assign(game.owner, { x: himAt[0], z: himAt[1], vx: 0, vz: 0, inBed: false });
if (asPeanut && game.daily && ['green', 'closing'].includes(params.get('guard'))) {
  const A = TUNE.asPeanut.guard, G = game.asPeanut.guard;
  Object.assign(game.dog, { frenzy: true, zoom: 100 });
  G.on = true; G.t = params.get('guard') === 'green' ? A.close - A.window / 2 : A.close / 2;
}
if (asPeanut && game.asPeanut.diary && params.get('crime')) {
  const k = params.get('crime'), d = game.dog, o = game.owner, held = params.get('carry') || { bench: 'food', parcel: 'box' }[k] || null;
  game.asPeanut.diary.crime = { kind: k, at: Number(params.get('crimeat')) || 9.5,
    her: { x: d.x, z: d.z, heading: d.heading, state: 'steer', carry: held }, him: { x: o.x, z: o.z, heading: o.heading, cue: null } };
}
if (asPeanut) accidentHooks(game, params);

const move = { x: 0, z: 0 }, STOOD = { x: 0, z: 0 }, frameInput = { move, actions: taps };
const you = [0, 0], her = [0, 0], both = [you, her], alone = [you];
const hookPt = { x: 0, y: 0, behind: false }, spotPt = { x: 0, y: 0, behind: false }, dogPt = { x: 0, y: 0, behind: false }, pooPt = { x: 0, y: 0, behind: false };
const CALL_LIFT = 62;
const hintPt = { x: 0, y: 0, behind: false }, earPt = { x: 0, y: 0, behind: false };
let thoughtMine = false;
const LOOK = { look: 'victor', pose: null, onFloor: false, riding: null };
const ownerLook = o => Object.assign(LOOK, { look: game.who, pose: o.pose, onFloor: o.onFloor, riding: o.riding });
const headPt = { x: 0, y: 0, behind: false };
let headUp = 0;
const waitPt = { x: 0, y: 0, behind: false };
const emoPts = Array.from({ length: TUNE.funny.emojiDraw.pool }, () => ({ e: '', at: { x: 0, y: 0, behind: false } })), NO_EMO = [];
const talkPt = { x: 0, y: 0, behind: false };
const hitPt = { x: 0, y: 0, behind: false };
const thoughtPt = { x: 0, y: 0, behind: false }, THOUGHT_Y = 0.85, LAP_THOUGHT = 0.75, WANT_LIFT = 56, YOU_THOUGHT_Y = 2.0;
const shown = { how: null, progress: 0, pat: false, sit: false, context: null, treats: 0, onLead: false, room: null, leadAt: 'hook', msg: '', hook: hookPt, dog: dogPt,
  clock: '', fade: 0, bump: null, cars: markerSlots(), dt: 0, health: 100, frenzy: false, match: null, fence: false };
const tugShown = { knot: 0, warn: 0, player: 'you', kind: 'toy' };
const aimAt = rig.aim;
const scuffs = makeScuffs(view.group);
let t = 0, mark = game.leadAt === 'hook' ? 1 : 0, clockAt = NaN, ended = false, jolt = 0, sinceBite = Infinity, simSprint = false, simSniff = false;
const weather = game.daily ? { sky: game.daily.sky, hot: game.daily.twist === 'hot' } : null;
let stillSky = false;
let pictured = false;

function resize() {
  const w = host.clientWidth || window.innerWidth, h = host.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

let halfShadows = false;
function shadowMap(px) {
  const s = view.sun.shadow;
  s.mapSize.set(px, px);
  s.radius = TUNE.cozy.warm.shadowRadius * px / TUNE.cozy.warm.shadowMap;
  if (s.map) { s.map.dispose(); s.map = null; }
}
function stepDown(s) {
  if (s === 'back') { grassLevel(grassView, 2); warmOn(warm, 'glow'); lpView.off = false; renderer.setPixelRatio(SHARP); if (halfShadows) shadowMap(TUNE.cozy.warm.shadowMap); halfShadows = false; return; }
  if (s === 'again') { for (const q of slow.steps) stepDown(q); return; }
  if (s.glow === false) { warmOff(warm, 'glow'); lpView.off = true; }
  if (s.sharp) { renderer.setPixelRatio(s.sharp); grassLevel(grassView, 1); }
  if (s.shadows) { grassLevel(grassView, 0); shadowMap(s.shadows); halfShadows = true; }
}
function drawFrame() {
  renderer.shadowMap.autoUpdate = !(halfShadows && frames % 2 === 1 && view.sun.shadow.map);
  try { renderWarm(warm, renderer, scene, camera); } finally { renderer.shadowMap.autoUpdate = true; }
}
if (params.has('slow')) { for (const s of slow.steps.slice(0, Number(params.get('slow')) || 0)) stepDown(s); slow.done = true; }

function show(dt) {
  t += dt;
  const o = game.owner, d = game.dog, L = game.lead, gap = Math.hypot(d.x - o.x, d.z - o.z);
  syncDoors(view, game.doors, game.dog, dt); syncDoorLight(dlView, view, dt);
  syncPuddle(view, game.puddle, dt);
  syncMeal(view, game, dt);
  syncWater(view, game, dt);
  syncJarGlow(view, game, dt);
  const fly = game.fx.fly;
  if (game.parcel && fly.t >= 0) {
    const k = Math.min(1, fly.t / TUNE.react.fly);
    parcelK = 1; parcel.visible = true; parcel.scale.setScalar(1);
    parcel.position.set(fly.x0 + (fly.x1 - fly.x0) * k, PARCEL[1] / 2 + (1 - k) * 0.9 + TUNE.react.flyArc * 4 * k * (1 - k), fly.z0 + (fly.z1 - fly.z0) * k);
    parcel.rotation.set(k * 5, k * 3, 0);
  } else if (game.parcel) {
    parcelK = ease(parcelK, 1, TUNE.cam.hookMark, dt);
    parcel.visible = true; parcel.scale.setScalar(Math.max(parcelK, 0.01));
    parcel.position.set(game.parcel.x, PARCEL[1] / 2 * parcelK, game.parcel.z);
  }
  if (bossOn(game)) { rig.swing = 0; stepCam(rig, game, asPeanut, 0, STOOD, dt); } else stepCam(rig, game, asPeanut, uproarLevel(game), move, dt);
  bossCam(bossView, rig, game, dt);
  view.leaning = rig.lift > 0.15; me.root.visible = !fridgeCam(fcView, rig, game, dt); doorCam(dlView, rig, dt);
  if (title) showTitle(dt);
  const V = game.view || (game.view = { x: 0, z: 0, yaw: 0 });
  V.aspect = camera.aspect;
  V.x = rig.x; V.z = rig.z; V.yaw = rig.yaw; V.lift = rig.lift; V.look = rig.look;
  carMarkers(view, game, camera, shown.cars, dt);
  shown.dt = dt;
  if (jolt > 0.001) {
    const H = TUNE.cars.horn, k = jolt * H.shake, w = t * H.hz * 2 * Math.PI;
    camera.position.x += k * Math.sin(w); camera.position.y += 0.5 * k * Math.sin(1.7 * w); camera.position.z += k * Math.cos(1.3 * w);
    jolt = ease(jolt, 0, H.rate, dt);
  } else jolt = 0;
  const day = game.day, slot = Math.round(clockHours(day) * 6);
  if (slot !== clockAt) { clockAt = slot; shown.clock = clockText(day); }
  shown.fade = game.fade;
  shown.bump = game.bump ? game.bump.card : null;
  you[0] = o.x; you[1] = o.z; her[0] = d.x; her[1] = d.z;
  const G = title && title.glide, U = TUNE.title;
  if (title && !(G && G.k * U.glide >= U.fade)) updateFade(view, title.eye, title.targets, false, dt);
  else {
    const at = asPeanut ? d : o;
    camHeld = holdRoom(rig.room, game.world, camRoom(game, at.x, at.z), at.x, at.z, dt);
    updateFade(view, G ? G.ground : rig.eye, asPeanut || gap < TUNE.cam.herFade ? both : alone, !!camHeld, dt, camHeld);
  }
  syncClouds(clouds, stillSky ? 0 : dt, clockHours(day), rig.x, rig.z, !game.indoors, WIND.uWind.value);
  if (weather) weather.rain = rainK(game);
  const mood = moodNow && moodAt(clockHours(day), game.daily && game.daily.air, moodNow);
  syncSky(skyView, view, scene, clockHours(day), day.stats.bedtime === 'crate', dt, cloudShade(clouds), weather, !asPeanut && powerOut(game), game.indoors,
    asPeanut && game.asPeanut && game.asPeanut.senses ? game.asPeanut.senses.k : 0, mood, rig.lift);
  syncLightMood(lmView, game, skyView, view, weather, cloudShade(clouds), t, dt);
  if (LIGHTPLAY) syncLightPlay(lpView, game, skyView, view, weather, cloudShade(clouds), camera, rig, !!camHeld, t, dt);
  syncRain(rainView, rainK(game), groundWet(game), !!camHeld, dt);
  syncWind(game, clockHours(day), t, mood ? mood.sway : 1, view.sunDir);
  warm.lamp = game.indoors ? HOUSE_LAMP.k : 0;
  warmAt(warm, clockHours(day), mood);
  const road = data.street && data.street.road, shim = mood ? mood.shimmer : 0;
  shimmerAt(warm, shim, shim > 0 && road ? roadQuad(camera, view, road, rig.x, TUNE.lightMood.shimmer.reach, roadNow) : null, t);
  if (title) {
    const c = U.target, e = G ? glideEase(G.k) : 0;
    followSun(view, c[0] + (rig.x - c[0]) * e, c[2] + (rig.z - c[2]) * e);
  } else followSun(view, rig.x, rig.z);
  mark = ease(mark, game.leadAt === 'hook' && leadShows(game) ? 1 : 0, TUNE.cam.hookMark, dt);
  view.leadMark.visible = mark > 0.01;
  view.leadMark.scale.setScalar(Math.max(mark, 0.01));
  if (asPeanut && game.asPeanut.chaos.lead) { const L = game.asPeanut.chaos.lead; placeLeadCoil(view, pea.mouth, leadWhere(game.asPeanut), L.x, L.z); }
  pea.full = mouthFull(game);
  pea.dirt.visible = grubbyOn(game);
  poseDog(pea, d, t, dt, game.match);
  me.root.position.y -= hopY;
  ownerHands(game, me);
  poseOwner(me, o, L.taut, L.dragged, dt, d);
  if (asPeanut) peanutPoses(o, d, dt);
  if (myStars.parent !== me.root) me.root.add(myStars);
  poseOwnerStars(myStars, me, o, dt);
  pea.root.worldToLocal(pea.crown.getWorldPosition(herCrown));
  poseStars(herStars, pea, d.dizzy, herCrown.y, 0, dt);
  herStars.position.x = herCrown.x; herStars.position.z = herCrown.z;
  syncPeople(view, game, dt);
  syncDogs(view, game, t, dt);
  rattleSlats(view, game, t);
  twitchShrubs(view, game, t);
  syncTouch(touchView, game, t);
  syncCars(view, game.traffic, dt);
  syncDrives(view, game, dt);
  drawGameLead(view, game, trail, dt, asPeanut, wrapVia(game));
  syncThings(fx, game, dt, t, hv.drip);
  syncInUse(inUse, game, dt, t, aimAt);
  syncFinds(finds, game, pea);
  syncToys(view.toys, game, pea);
  syncDiscoveries(view.discoveries, game, pea);
  syncParkLife(plife, game, dt, t);
  syncFar(view, game, dt);
  syncGownStand(gownStand, game, !!camHeld, rig.x, rig.z);
  syncBoss(bossView, game, t, dt, { me, pea });
  if (homeLoot) { stepLoot(homeLoot, game, kept, dt); showLoot(view.loot, homeLoot.n); HOME_SEEN.dark = skyView.s ? skyView.s.street : 0; HOME_SEEN.lamp = HOUSE_LAMP.k; HOME_SEEN.indoors = !!game.indoors; HOME_SEEN.near = o.z > TUNE.homeStreet.backdrop.till; syncHomeLights(homeLights, game, homeLoot, t, HOME_SEEN); }
  syncDodgy(dodgyView, game, t);
  syncPrizes(prizes, game);
  syncGrass(grassView, renderer, game, dt, clockHours(day));
  syncScuffs(scuffs, game, dt);
  syncReact(rx, game, t, dt, LIGHTPLAY ? lpView.lit : null);
  syncCalls(dcalls, game, t, dt);
  syncParkCat(pcat, game, t);
  syncMoments(dmoments, game);
  syncPoo(pz, game, me, t, dt);
  syncWipe(wipe, game, me);
  syncGuard(guard, game);
  syncJobs(view.jobs, game, dt, t);
  syncWetBed(wetView, gardenWet(game));
  screenPoint(view, data.leadShown[0], data.leadShown[1], 0.9, camera, hookPt);
  screenPoint(view, d.x, d.z, 0.4, camera, dogPt);
  shown.bag = asPeanut ? null : game.bag;
  shown.besideLabel = asPeanut ? null : game.beside === 'practise' ? practiseLabel(game) : game.beside === 'showMe' ? showMeLabel(game) : null;
  shown.beside = asPeanut ? game.asPeanut.buttons.beside : game.beside;
  shown.carrying = busyHands(game);
  const told = asPeanut ? null : crowdPoo(game);
  if (told) screenPoint(view, told.x, told.z, 0.2, camera, pooPt);
  shown.poo = told ? pooPt : null;
  contextView(game, shown);
  shown.pat = game.pat; shown.sit = game.canSit; shown.context = game.context; shown.treats = game.pouch; shown.onLead = d.onLead; shown.room = game.room;
  if (asPeanut) {
    shown.pat = false; shown.sit = false; shown.context = game.asPeanut.buttons.context; shown.how = null; shown.progress = 0; shown.room = roomAt(game, d.x, d.z);
    syncSand(sand, game.asPeanut, game.garden);
    syncChaos(chaos, game, t);
    syncBigDay(bigd, game, dt, t); syncSurprises(surp, game, dt, t);
  }
  syncDaily(dday, game, dt, t);
  syncNextDoor(nextd, game, dt, t);
  syncOwnerDay(odraw, game, pea);
  syncOwnerC(ocd, game, dt, t);
  syncLife(dlife, game, t);
  syncNature(dnature, game, clockHours(day), t, rig.x, rig.z);
  syncBlobs(game, rig.x, rig.z, blobY);
  syncCatWrap(cwd, game, dt, t);
  syncHomeLife(hlife, game, pea, me, game.helper && view.people ? view.people.get(game.helper.p) : null);
  if (scraps && scraps.visible && game.asPeanut.scrapsGone) scraps.visible = false;
  if (asPeanut) syncScent(scent, scentOf(game.asPeanut), dt, t);
  renderMinimap(minimap, o.inBed ? null : o, d, hintMarks(hv), asPeanut ? peanutMarks(game) : null, shown.room ? mapArea(shown.room) : null, rig.yaw, dt, asPeanut ? d : o);
  shown.leadAt = (asPeanut ? game.asPeanut.trailing : game.trailing) ? 'trail' : game.leadAt;
  shown.msg = game.msg.left > 0 ? game.msg.text : '';
  const herLead = asPeanut ? leadToTake(game) : null, hers = asPeanut && !!game.asPeanut.chaos.lead;
  shown.leadDown = !!herLead && herLead.floor;
  if (shown.leadDown) screenPoint(view, herLead.x, herLead.z, TUNE.jarGlow.badge.lift, camera, hookPt);
  else if (herLead) screenPoint(view, data.leadShown[0], data.leadShown[1], TUNE.leadHook.badgeY, camera, hookPt);
  shown.hookOff = hers ? !herLead : !leadShows(game);
  if (guide.view.what === 'frenzy' && /^frenzy:/.test(msgKey(game) || '')) shown.msg = '';
  shown.what = statusLine(game, shown.room, shown.leadAt).what;
  sinceBite += dt; shown.bitten = asPeanut ? undefined : sinceBite;
  shown.health = o.health; shown.frenzy = d.frenzy; shown.healthWho = asPeanut ? WHO_NAMES[who] || '' : '';
  shown.muted = muted(snd);
  const stop = ended || !asPeanut ? null : herStop(game), armed = stop !== null && skipArm.key === stop.key && performance.now() / 1000 < skipArm.until;
  if (!armed) skipArm.key = null;
  shown.skip = stop === null ? null : armed ? herSkipText(stop) : '';
  if (ended || asPeanut || pause.on) closeJump(jl);
  const jv = ended || asPeanut ? null : jumpShown(game, jl, performance.now() / 1000);
  const cv = guide.view;
  if (asPeanut && hushWantHint(game, hv, cv)) shown.msg = '';
  shown.jump = jv ? jv.jump : null; shown.jumpHint = !!jv && jv.jumpHint && !cv.line;
  shown.work = asPeanut ? null : workView(game);
  shown.match = tugView(game, tugShown);
  tugShown.tap = asPeanut ? BUTTONS.bite[1] : null;
  const home = p => !!game.helper && p === game.helper.p, own = asPeanut || ended ? '' : partnerSaid(game);
  const spoke = ended || game.talk || !hv.talk || (hv.talk.by === 'text' && !home(hv.talk.p)) ? null : hv.talk;
  const texted = !ended && hv.talk && hv.talk.by === 'text' && !spoke ? hv.talk.text : '';
  const theirs = game.talk || spoke ? '' : own;
  const said = ended ? null : talker(game) || (spoke && spoke.p) || (theirs ? game.helper.p : null);
  const dogSays = !!said && (said === game.dog || said.kind === 'dog');
  if (said) screenPoint(view, said.x, said.z, (dogSays ? TUNE.funny.dogHead * (said.size || 1) : headOf(said === game.owner ? ownerLook(said) : said)) + TUNE.talk.over, camera, talkPt);
  const saying = said ? (game.talk ? game.talk.text : spoke ? spoke.line || spoke.text : theirs) : '', pin = asPeanut || !said ? '' : pinLine(game, said, saying);
  shown.text = (own ? '' : textLine(game)) || texted;
  shown.dogFade = asPeanut ? null : outFade(game);
  const lapAt = asPeanut ? lapOf(d) : null;
  const bubbles = drawBubbles(view, game, dt, hudRoot, lapAt ? null : hv.loop, hv.held, lapAt);
  shown.keep = null; for (let i = 0; i < bubbles.length; i++) if (bubbles[i].kind === 'loop') shown.keep = bubbles[i];
  shown.want = null; shown.wantIcon = ''; shown.wantBubble = null;
  shown.hook = hookPt; shown.dog = dogPt;
  const bowlAt = nextBowlSpot(game); syncPlaceBadge(view, bowlAt); syncPlaceBadge(view, lostKeysSpot(game), 'keysBadge');
  if (!syncLeadBadge(view, game, !!hv.hookIcon, asPeanut ? sniffing(game) : !!bowlAt && bowlAt.held, herLead) && !hers && hv.hookIcon && !sniffing(game)) { screenPoint(view, data.leadShown[0], data.leadShown[1], TUNE.leadHook.iconY, camera, spotPt); shown.spot = spotPt; shown.spotIcon = hv.hookIcon; }
  else { shown.spot = null; shown.spotIcon = ''; }
  const ear = asPeanut && game.asPeanut && game.asPeanut.senses ? game.asPeanut.senses.ear : null;
  if (ear && ear.t > 0 && !ended) { screenPoint(view, ear.x, ear.z, TUNE.hints.lift, camera, earPt); shown.ear = earPt; shown.earIcon = ear.icon; }
  else { shown.ear = null; shown.earIcon = ''; }
  if (hv.arrow && hv.at && !lapAt && !sniffing(game)) {
    screenPoint(view, hv.at[0], hv.at[1], TUNE.hints.lift, camera, hintPt); shown.want = hintPt; shown.wantIcon = hv.icon;
    for (let i = 0; i < bubbles.length; i++) if (ICONS[bubbles[i].kind] === hv.icon || bubbles[i].kind === 'loop') shown.wantBubble = bubbles[i].mid;
    const by = (x, z) => Math.hypot(hv.at[0] - x, hv.at[1] - z) < TUNE.hints.share;
    if (by(game.dog.x, game.dog.z)) shown.dog = null;
    if (herLead && by(herLead.x, herLead.z)) shown.want = null;
    else if (by(game.hook[0], game.hook[1])) shown.hook = null;
  }
  renderHud(hud, shown);
  renderBoss(bossHud, game);
  renderCoach(coachHud, cv, tugTap(shown.match) || hv.button);
  const th = game.thought && game.thought !== hv.hush ? game.thought : null;
  const hinted = !th && !!hv.text && !hv.loop && !hv.held;
  let words = bossOn(game) ? '' : th ? th.text : hinted ? hv.text : '';
  const mine = words ? (!!th && overYou(game)) || (hinted && !asPeanut) : thoughtMine;
  thoughtMine = mine;
  syncPuffs(puffs, stillSky ? 0 : dt);
  if (mine && game.parkChaosOn && game.bump && game.bump.who === 'you') words = '';
  syncHitMark(hmark, game, t);
  let lift = 0;
  for (let i = 0; i < bubbles.length; i++) if (bubbles[i].who === 'dog') lift = WANT_LIFT;
  screenPoint(view, mine ? o.x : lapAt ? lapAt.x : d.x, mine ? o.z : lapAt ? lapAt.z : d.z, mine ? YOU_THOUGHT_Y : THOUGHT_Y + (lapAt ? LAP_THOUGHT : 0), camera, thoughtPt);
  if (mine && words) {
    screenPoint(view, o.x, o.z, headOf(ownerLook(o)), camera, headPt);
    const H = window.innerHeight;
    headUp = headLift((1 - thoughtPt.y) / 2 * H, (1 - headPt.y) / 2 * H);
  }
  renderThought(hud, words, thoughtPt, mine ? (o.callT > 0 ? CALL_LIFT : 0) + headUp : lift, asPeanut ? peanutClear(ph) : 0, hv.textIcon);
  renderTalk(hud, bossOn(game) ? '' : saying, said ? talkPt : null, bubbles, busyMid(view), asPeanut ? peanutClear(ph) : 0, pin);
  const emo = ended ? [] : emojis(game);
  for (let i = 0; i < emoPts.length; i++) {
    const it = emo[i], P = emoPts[i];
    if (it) { screenPoint(view, it.p.x, it.p.z, headOf(it.p === game.owner ? ownerLook(it.p) : it.p) + TUNE.funny.emoji.lift, camera, P.at); P.e = it.e; }
  }
  renderEmoji(hud, emo.length ? emoPts.slice(0, emo.length) : NO_EMO);
  const wk = ended || asPeanut ? -1 : waitOf(game);
  if (wk >= 0) screenPoint(view, o.x, o.z, headOf(ownerLook(o)) + TUNE.talk.over, camera, waitPt);
  renderWait(hud, wk, wk >= 0 ? waitPt : null);
  const hitNow = ended ? null : game.hit;
  if (hitNow) screenPoint(view, hitNow.x, hitNow.z, THOUGHT_Y, camera, hitPt);
  renderHit(hud, hitNow, hitNow ? hitPt : null, bubbles);
  if (asPeanut) renderPeanutHud(ph, game.asPeanut.buttons, peanutOwnerLine(game), chainLeft(game));
}

function blobY(who) {
  if (who === game.owner) return me.root.position.y;
  if (who === game.dog) return pea.root.position.y;
  const m = view.people && view.people.get(who);
  return m ? m.root.position.y : 0;
}

function peanutPoses(o, d, dt) {
  const T = TUNE.asPeanut, k = o.hopT > 0 ? o.hopT / T.hop : 0;
  hopY = 0.16 * Math.abs(Math.sin(k * Math.PI * 2));
  me.root.position.y += hopY;
  shake = ease(shake, d.state === 'grab' || d.state === 'chew' || d.state === 'dig' || (d.state === 'wreck' && !(d.wrecking && d.wrecking.clean)) ? 1 : 0, 10, dt);
  pea.head.rotation.y = shake * 0.45 * Math.sin(t * 24);
  pea.neck.rotation.z = shake * 0.2 * Math.sin(t * 24 + 1);
  followJoints(pea);
}

function afterStep() {
  if (game.events.includes('bite') && !asPeanut) {
    sinceBite = 0;
    buzz(bzz, TUNE.frenzy.feel.buzz, muted(snd));
  }
  if (game.events.includes('text:in') && !asPeanut) buzz(bzz, TUNE.ownerDay.texts.buzz, muted(snd));
  if (game.events.includes('horn') || game.events.includes('closeCall')) jolt = 1;
  if (game.events.includes('retry') || game.events.includes('lieDown') || game.events.includes('skip')) {
    cutCam(rig, game, asPeanut);
    pea.fresh = me.fresh = true;
    if (view.lead) view.lead.fresh = true;
  }
  if (asPeanut) {
    if ((game.asPeanut.ended || game.day.ended) && !ended) { ended = true; dropSave(kept); letSleep(wake); showPeanutCard(document.body, peanutScore(game), WHO_NAMES[who] || (lang() === 'zh' ? THEY : 'them'), { ...pictures(), dayText: dayLine(game), finds: findsLine(game, kept, findsKey) }); }
    return;
  }
  if (game.day.ended && !ended) { ended = true; dropSave(kept); letSleep(wake); const fc = feedCard(game), hc = handsCard(game), s = game.day.stats;
    const dc = didCard(game, { earned: [], trick: trickCard(game), fed: fc.did, hands: hc.did, fetch: fetchLine(s), heel: heelLine(s), moments: cardMoments(s) });
    showEnd(document.body, game.day, { ...pictures(), story: ownerStory(game), trick: dc ? '' : trickCard(game), dayText: dayLine(game), did: [...(bossCard(game) ? [bossCard(game)] : []), ...(dc ? dc.did : [...fc.did, ...hc.did])], notices: [...fc.notices, ...hc.notices], left: dc ? dc.left : '', compact: !!dc, finds: findsLine(game, kept, findsKey) }); }
}
function feelAfter(dt) {
  if (game.events.includes('boss:seen')) { try { if (kept) kept.setItem(BOSS_SEEN, JSON.stringify(Object.keys(game.bossSeen))); } catch {  } }
  if (game.events.includes('gown:on') || game.events.includes('gown:off')) keepGown(kept, game);
  if (game.events.includes('boss:done') && gownWon(game)) readyGown(pea);
  if (!FEEL) return;
  if (bossOn(game)) { const b = bossBuzz(game); if (b) buzz(bzz, b, muted(snd)); return; }
  feelStep(feel, game, dt);
  spawnPuffs(puffs, feel, aimAt);
  if (feel.buzz && !(game.events.includes('bite') && !asPeanut)) buzz(bzz, feel.buzz, muted(snd));
}
function pictures() { const p = picture(); return { picture: p && p.then(q => q.url), close: p && p.then(q => q.close) }; }
function picture() {
  try {
    const crime = asPeanut && game.asPeanut.diary ? game.asPeanut.diary.crime : null;
    return snapshot(renderer, scene, view, pea, { couch: data.couch, warm, sky: skyView, hide: [scent && scent.points],
      close: TUNE.cozy.picture.close, jobs: game.jobs && game.jobs.list, onError: oops, crime, owner: me, outfit: game.owner.outfit || 0, gown: !!game.owner.gown, mouth: chaos, walls: data.walls });
  } finally { pictured = true; }
}
function stepGame(dt) {
  if (game.lull) game.lull.covered = jl.open;
  game.asking = !asPeanut && !!(hv.text || hv.talk || guide.view.line || jl.open);
  if (asPeanut) stepAsPeanut(game, dt, move, taps, ph.held || simSprint, ph.sniffHeld || simSniff, ph.whineHeld || funAt === 'eyes');
  else {
    frameInput.jog = input.stick.push; step(game, dt, frameInput);
    if (game.jogKnown && !jogKept) { jogKept = true; try { kept && kept.setItem('peanut-jogged', '1'); } catch {  } }
  }
}

const QUIET = {};
const heard = params.get('sounds') === '1' ? [] : null;
let heardPre = null;
function sounds(dt, tapped) {
  const e = camera.matrixWorld.elements;
  ear.rx = e[0]; ear.rz = -e[2]; ear.taps = tapped; ear.next = '';
  ear.said = ended ? null : hv.talk;
  const out = mapSounds(smap, game, dt, ear);
  if (playing) stepBossSound(bossSnd, game);
  if (playing && bossOn(game)) { mumble(mouth, out.voice); setBeds(snd, QUIET); setMusic(snd, 0); return; }
  if (!playing) return;
  for (let i = 0; i < out.n; i++) {
    const p = out.plays[i];
    playSound(snd, p.name, p.gain, p.pan, p.use);
    if (heard) hear(p.name);
  }
  mumble(mouth, out.voice);
  setBeds(snd, out.beds);
  setMuffle(snd, out.muffle);
  if (moodNow) { musicMood(clockHours(game.day), game.daily && game.daily.air, musicNow); setMusic(snd, out.music * musicNow.k, musicNow.hz); }
  else setMusic(snd, out.music);
}
function hear(name) {
  if (!heardPre) {
    heardPre = document.createElement('pre');
    heardPre.id = 'sounds';
    heardPre.style.cssText = 'position:fixed;left:8px;top:150px;margin:0;padding:4px 7px;font:11px/1.35 ui-monospace,monospace;' +
      'color:#fff;background:rgba(0,0,0,.5);border-radius:6px;pointer-events:none;z-index:20;white-space:pre';
    document.body.appendChild(heardPre);
  }
  heard.push(`${clockText(game.day)}  ${name}`);
  if (heard.length > 8) heard.shift();
  heardPre.textContent = '♪ sounds\n' + heard.join('\n');
}

function swap(pick) {
  if (pick === who) return;
  who = pick;
  setWho(game, pick);
  me.root.removeFromParent();
  me = makePerson(pick);
  view.group.add(me.root);
  const h = game.helper && view.people && view.people.get(game.helper.p);
  if (h) { h.root.removeFromParent(); view.people.delete(game.helper.p); }
  show(0);
}
let portraits = null, setPortraits = null, portraitsTried = false, herPortrait = false;
const GLIDE = CARD && params.has('glide') ? Math.min(1, Math.max(0, Number(params.get('glide')) || 0)) : NaN;
const PLAY = CARD && !Number.isFinite(GLIDE) && params.get('play') === '1';
const HER = !CARD || params.get('her') === '1' || (params.get('her') === '0' ? false : herTurn(kept));
if (newDay) play(newDay.who, newDay.as);
else if (CARD && !Number.isFinite(GLIDE) && !PLAY) showStart(document.body, { who, as: params.get('as') === 'peanut' ? 'peanut' : lastAs(), pick: swap, play, tap: () => unlock(snd),
  song: words => createMenuSong({ words, muted: () => muted(snd), setMuted: on => setMuted(snd, on) }),
  onPortraitsUpdate: set => { setPortraits = set; }, carry: carried, her: params.get('as') === 'peanut' || HER });
else if (Number.isFinite(GLIDE)) { play(who, params.get('as') === 'peanut' ? 'peanut' : null); Object.assign(title.glide, { k: GLIDE, held: true }); }
else if (PLAY) play(who, params.get('as') === 'peanut' ? 'peanut' : null);
function cardPortraits() {
  portraitsTried = true;
  try { portraits = drawPortraits(renderer, TUNE.title.portrait); } catch (e) {
    console.warn("The card's portraits weren't drawn; plain tiles with names:", e && e.message || e);
    if (setPortraits) setPortraits(null);
    return;
  }
  pictured = true;
  if (setPortraits) setPortraits(portraits);
  herRealPortrait();
}
function herRealPortrait() {
  if (!title || title.glide || !portraits || dressed !== 'real' || herPortrait) return;
  herPortrait = true;
  portraits.redrawPeanut();
}

const debug = params.has('debug') ? document.createElement('pre') : null;
let dbgAt = 0, dbgFrames = 0, dbgBusy = 0;
if (debug) {
  debug.id = 'debug';
  window.__main = { scene, view, pea, input, move, snd, hud: hudRoot, frame, pause, guide, get hints() { return hv; }, hintMarks: () => hintMarks(hv),
    warm, POP, minimap, stepDown,
    get title() { return title; }, get playing() { return playing; },
    get portraits() { return portraits; }, rig, renderer, get me() { return me; }, get dressed() { return dressed; },
    get stepped() { return stepped; }, get heard() { return soundDt; } };
  debug.style.cssText = 'position:fixed;left:8px;bottom:8px;margin:0;padding:4px 6px;font:10px/1.3 ui-monospace,monospace;' +
    'color:#fff;background:rgba(0,0,0,.45);border-radius:6px;pointer-events:none;z-index:20;white-space:pre';
  document.body.appendChild(debug);
  window.__game = game;
}
function debugLine(now, busy) {
  dbgFrames++; dbgBusy += busy;
  if (now - dbgAt < 500) return;
  const d = game.dog, o = game.owner, L = game.lead, info = renderer.info.render;
  debug.textContent = `${(dbgFrames * 1000 / (now - dbgAt)).toFixed(0)} fps · ${(dbgBusy / dbgFrames).toFixed(1)} ms · ` +
    `${info.calls} calls${warm.glow ? '' : ' (no glow)'}${renderer.getPixelRatio() < SHARP ? ` (sharp ${renderer.getPixelRatio()})` : ''}${halfShadows ? ' (half shadows)' : ''} · ${(info.triangles / 1000).toFixed(1)}k tris · ${clockText(game.day)} walks ${game.day.walks}${game.dog.want ? ' wants ' + game.dog.want.kind : ''}` +
    `${game.visit ? ' ' + game.visit.id + ' ' + game.visit.phase : ''}\n` +
    `you ${o.x.toFixed(1)}, ${o.z.toFixed(1)} ${game.room || ''} hp ${o.health.toFixed(0)} · her ${d.state}${d.urge ? ' ' + d.urge : ''} zoom ${d.zoom.toFixed(0)}${d.frenzy ? ' frenzy' : ''}` +
    `${d.loose ? ' loose' : ''} · lead ${game.leadAt}${L.taut ? ' taut' : ''}${L.dragged ? ' dragged' : ''}${L.snagged ? ' snagged' : ''} tug ${game.tug.tug.toFixed(1)}` +
    `\ncars ${game.traffic.cars.filter(c => c.on).map(c => `${c.x.toFixed(0)}${c.dir > 0 ? '>' : '<'}${c.v.toFixed(0)}`).join(' ')}`;
  dbgAt = now; dbgFrames = 0; dbgBusy = 0;
}

if (params.get('stats') === '1') {
  let n = 0;
  const measure = () => {
    if (++n < 3) { requestAnimationFrame(measure); return; }
    let world = 0;
    view.group.traverse(o => { if ((o.isMesh) && o.geometry) { const g = o.geometry; world += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    const pre = document.createElement('pre');
    pre.id = 'stats';
    pre.textContent = JSON.stringify({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, world: Math.round(world), glow: warm.glow });
    document.body.appendChild(pre);
  };
  requestAnimationFrame(measure);
}

show(0);
warm.sun = view.sun; warm.hemi = view.hemi;
compilePop(renderer, scene, camera, warm.target, PEOPLE_MATERIAL);
renderWarm(warm, renderer, scene, camera);
const sim = parseInt(params.get('sim') || '0', 10), walk = (params.get('walk') || '').split(',').map(Number);
const walking = walk.length === 2 && walk.every(Number.isFinite), tap = (params.get('tap') || '').split(',').filter(Boolean);
const freeAt = params.has('free') ? Number(params.get('free')) : -1;
const turnAt = params.has('turnat') ? Number(params.get('turnat')) : -1;
const stopAt = params.has('stopat') ? Number(params.get('stopat')) : Infinity;
const walkAt = Number(params.get('walkat')) || 0, sprintAt = params.has('sprintat') ? Number(params.get('sprintat')) : Infinity;
const sniffAt = params.has('sniffat') ? Number(params.get('sniffat')) : Infinity;
const carOn = params.has('caron') ? Number(params.get('caron')) : -1;
const tapAt = (params.get('tapat') || '').split(',').map(e => [e.slice(0, e.indexOf(':')), e.slice(e.indexOf(':') + 1)])
  .filter(e => e[0] && e[1] && Number.isFinite(Number(e[0])));
const walkTo = (params.get('walkto') || '').split(',').map(Number), walkingTo = walkTo.length === 2 && walkTo.every(Number.isFinite);
let toPath = null;
function walkToward() {
  const o = game.owner;
  if (!toPath) {
    const p = findPath(game.personGrid, [o.x, o.z], walkTo, k => !game.doors[k].manual || game.doors[k].open);
    toPath = p ? smooth(p, game.solidRects.map(r => [r[0] - 0.2, r[1] - 0.2, r[2] + 0.2, r[3] + 0.2])).slice(1) : [];
  }
  while (toPath.length && Math.hypot(toPath[0][0] - o.x, toPath[0][1] - o.z) < 0.2) toPath.shift();
  if (!toPath.length) { move.x = 0; move.z = 0; return; }
  const [tx, tz] = toPath[0], dx = tx - o.x, dz = tz - o.z, l = Math.hypot(dx, dz) || 1, k = toPath.length > 1 ? 1 : Math.min(1, l / 0.4);
  move.x = dx / l * k; move.z = dz / l * k;
}
jobsHook(game, params.get('jobs0'));
for (let i = 0; i < sim; i++) {
  if (walking && i >= walkAt) { move.x = walk[0]; move.z = walk[1]; }
  if (walking && turnAt >= 0 && i >= turnAt) { move.x = -walk[1]; move.z = walk[0]; }
  if (i >= stopAt) { move.x = 0; move.z = 0; }
  if (walkingTo && i >= walkAt) walkToward();
  simSprint = i >= sprintAt && i < stopAt;
  simSniff = i >= sniffAt;
  if (asPeanut && i === freeAt) { game.dog.onLead = false; game.leadAt = 'hand'; game.asPeanut.trailing = true; game.asPeanut.brain.stunT = 0.5; }
  if (i === carOn) {
    const o = game.owner, tr = game.traffic, k = tr.lanes.findIndex(l => o.z >= l.z0 && o.z <= l.z1);
    if (k >= 0) addCar(tr, k, o.x - tr.lanes[k].dir * (TUNE.cars.size[0] / 2 + 7));
  }
  if (i < tap.length) taps.push(tap[i]);
  for (const [n, key] of tapAt) if (Number(n) === i) taps.push(key);
  if (i === 1) for (const kind of (params.get('parkwalk') || '').split(',').filter(Boolean)) walkHook(game, kind);
  if (i === 1) for (const kind of (params.get('outing') || '').split(',').filter(Boolean)) outingHook(game, kind);
  if (i === 1 && hints && params.get('roast')) roastHook(hints.roasts, game, params.get('roast'));
  if (i === 1 && hints && params.get('idle') === '1') { idleHook(hints.mis); loopHook(hints.loop); }
  if (i === 1 && params.get('arms')) armsHook(game, params.get('arms'));
  if (i === 1 && asPeanut && params.get('uproar')) uproarHook(game, params.get('uproar'));
  if (i === 1 && asPeanut && params.get('chain')) chainHook(game, params.get('chain'));
  if (i === 1 && asPeanut && params.get('treecat')) treeHook(game, params.get('treecat'));
  if (i === 1 && params.get('mail')) { startCall(game, 'postie'); mailHook(game, params.get('mail')); }
  if (i === 1 && asPeanut && params.get('loop')) winsHook(game, params.get('loop'));
  if (i === 1 && params.get('funny')) funnyHook(game, params.get('funny'));
  if (i === 1 && params.get('life')) ownLifeHook(game, params.get('life'));
  const tapped = taps.length;
  stepGame(STEP); stepCoach(guide, game, STEP, jl); hv = stepHints(hints, game, STEP, !!guide.view.line || acting(game), guide.view); jl.played += STEP; taps.length = 0; afterStep(); feelAfter(STEP); sounds(STEP, tapped); show(STEP);
}
move.x = 0; move.z = 0; simSprint = false; stillSky = FREEZE;
gustHook(game, params.get('gust'));
if (params.get('pause') === '1') setPause(pause, true, 'button');
if (FEEL && params.get('press')) {
  const b = document.querySelector(`#hud button[data-action="${params.get('press')}"]:not(.off)`);
  if (b && b.animate) { const an = b.animate(pressFrames(), { duration: TUNE.feel.press.ms }); an.pause(); an.currentTime = TUNE.feel.press.ms * 0.3; }
}
renderWarm(warm, renderer, scene, camera);
if (params.has('flicker')) {
  const spots = params.get('flicker').split(';').map(e => e.split(',').map(Number)).filter(e => e.length === 3 && e.every(Number.isFinite))
    .map(([x, z, deg]) => ({ x, z, yaw: deg * Math.PI / 180 }));
  const indoors = (x, z) => { const r = roomAt(game, x, z); return !!r && game.inside.has(r); };
  const got = probeFlicker(renderer, view, spots, { scene, indoors });
  const pre = document.createElement('pre');
  pre.id = 'flicker';
  pre.textContent = JSON.stringify({ jumps: got.jumps, spots: got.spots.map(p => ({ x: p.x, z: p.z, yaw: Math.round(p.yaw * 180 / Math.PI), jumps: p.jumps, clusters: p.clusters.slice(0, 6) })) });
  document.body.appendChild(pre);
}

let last = performance.now(), frames = 0, stepped = 0, soundDt = 0, loadingGone = false;
function frame(now) {
  requestAnimationFrame(frame);
  frames++;
  try {
    const dt = Math.min(Math.max((now - last) / 1000, 0), TUNE.game.maxFrame), began = performance.now();
    if (pictured) pictured = false;
    else { const s = slowStep(slow, now - last); if (s) stepDown(s); }
    last = now;
    if (THROW) throw new Error('test error (?throw=1)');
    const going = stepsWhile(pause);
    if (pause.on) pauseCoach(guide);
    if (pause.on && !pausedCard && pause.why !== 'thumbs') pausedCard = showPaused(document.body, pausedOpts);
    if (pause.on && !hushed) { hushed = true; hush(mouth); hushBoss(bossSnd); setBeds(snd, {}); setMusic(snd, 0); }
    if (playing && going && bossOn(game)) { rig.held = false; stickToWorld(input.stick.x, input.stick.y, 0, move); }
    else if (playing && going) readStick(rig, input.stick, move);
    else { move.x = 0; move.z = 0; taps.length = 0; input.release(); }
    const tapped = taps.length;
    if (playing && going && !bossOn(game)) feedContext();
    const fight = bossOn(game);
    if (fight) pauseCoach(guide);
    const k = fight ? 1 : coachSlow(guide), sdt = dt * k;
    if (!FREEZE && going && !title) { stepGame(sdt); if (!fight) { stepCoach(guide, game, sdt, jl); hv = stepHints(hints, game, sdt, !!guide.view.line || acting(game), guide.view); jl.played += dt; } afterStep(); feelAfter(sdt); sounds(dt, tapped); stepped = sdt; soundDt = dt; }
    taps.length = 0;
    show(going ? sdt : 0);
    drawFrame();
    if (!loadingGone) loadingGone = dropLoading(document) || true;
    if (title && !title.glide && !portraitsTried && frames > 1) cardPortraits();
    if (debug) debugLine(now, performance.now() - began);
  } catch (e) {
    taps.length = 0;
    oops(e);
  }
}
if (!CARD) holdAwake(wake);
if (!NOFRAMES) requestAnimationFrame(frame);
let dressed = '';
const dressing = dressDog(pea).then(ok => { dressed = ok ? 'real' : 'blocky'; if (ok && gownWon(game)) readyGown(pea); });
dressing.then(herRealPortrait);
if (title) {
  const T = title;
  dressDog(T.dog).then(ok => { T.dressed = ok ? 'real' : 'blocky'; if (T.gone) dropModel(T.dog.root, pea.root); else ownMaterials(T); });
}
if (params.get('end') === '1') dressing.then(() => { endDay(game); afterStep(); });

if (params.get('selftest') === '1') {
  let writes = 0;
  const FRAME_TRIES = 10;
  const GLIDE_FRAMES = Math.ceil(TUNE.title.glide / 0.05) + 10;
  const onPill = n => !!n && (n.id === 'oops' || (!!n.parentNode && n.parentNode.id === 'oops'));
  const count = records => { for (const r of records) if (onPill(r.target)) writes++; };
  const watch = new MutationObserver(count);
  watch.observe(document.body, { childList: true, characterData: true, subtree: true });
  const fails = [];
  const finish = () => {
    count(watch.takeRecords());
    for (const f of fails) window.__errors.push('selftest ' + f);
    const pre = document.createElement('pre'), pill = document.getElementById('oops'), card = document.querySelector('.end-card');
    pre.id = 'selftest';
    pre.textContent = JSON.stringify({ errors: window.__errors, frames, pill: pill ? pill.textContent : '', pillWrites: writes,
      end: card ? card.textContent : '', start: CARD ? (fails.some(f => f.startsWith('start')) ? 'failed' : 'ok') : '', peanut: dressed });
    document.body.appendChild(pre);
  };
  const drawn = (now = performance.now()) => {
    const raf = window.requestAnimationFrame;
    let asked = false;
    window.requestAnimationFrame = f => { if (f !== frame) return raf.call(window, f); asked = true; return 0; };
    try { frame(now); } finally { window.requestAnimationFrame = raf; }
    if (!asked) fails.push('the loop stops: a frame did not ask for the next');
  };
  const report = () => {
    let tries = 0;
    do { drawn(); tries++; } while (frames < 3 && tries < FRAME_TRIES);
    if (frames < 3) fails.push(`the frames don't count: ${frames} after ${tries} drawn`);
    fails.push(...checkWorld(view, data, renderer), ...checkCharacters(view), ...checkControls(view, camera), ...checkHelper(view, game));
    if (!CARD) { finish(); return; }
    const c = document.querySelector('.start-card'), text = c ? c.textContent : '';
    if (!c) { fails.push('start: no card'); finish(); return; }
    for (const words of [COPY.title, COPY.intro[0], COPY.names.victor, COPY.names.emily, COPY.play]) {
      if (!text.includes(words)) fails.push(`start: the card doesn't say ${JSON.stringify(words)}`);
    }
    if (playing) fails.push('start: the game takes input before Play');
    if (document.querySelector('.start-veil')) fails.push('start: a veil (the title scene shows as it is)');
    for (const id of ['victor', 'emily', 'peanut']) {
      if (!c.querySelector(`.strip [data-who="${id}"] canvas`)) fails.push(`start: no portrait of ${id} on the strip`);
    }
    c.querySelector('[data-who="emily"]').click();
    if (me.root.name !== 'emily') fails.push(`start: you are drawn as ${me.root.name}, not Emily, once picked`);
    if (!title) fails.push('start: a pick ended the title scene (the swap in bed would be seen)');
    if (snd.made) fails.push('start: a pick tapped started the sound (before Play)');
    setTimeout(() => {
      if (!game.helper || game.helper.p.look !== 'victor' || game.helper.p.name !== 'Victor') fails.push('start: the helper is not Victor');
      if (playing) fails.push('start: picking started the game');
      c.querySelector('.play').click();
      if (snd.Ctx && snd.made !== 1) fails.push(`start: Play made ${snd.made} AudioContexts, not 1`);
      if (!c.classList.contains('going') || !getComputedStyle(c).transitionProperty.includes('opacity')) fails.push('start: the card does not fade');
      if (!title || !title.glide) fails.push('start: Play did not begin the glide into the day');
      if (playing || hudRoot.style.visibility !== 'hidden') fails.push('start: input or the HUD before the glide is over');
      let n = 0;
      while (title && n < GLIDE_FRAMES) {
        pictured = true;
        drawn(last + 50);
        n++;
        if (title && (playing || hudRoot.style.visibility !== 'hidden')) { fails.push('start: input or the HUD mid-glide'); break; }
      }
      if (title) fails.push(`start: the glide is not over after ${n} frames of 50 ms`);
      else {
        if (Math.abs(n * 0.05 - TUNE.title.glide) > 0.051) fails.push(`start: the glide took ${n} frames of 50 ms, not ${TUNE.title.glide} s`);
        if (!playing || !game.clockFree) fails.push('start: the glide is over and the day is not on');
        if (hudRoot.style.visibility !== '') fails.push('start: the HUD is not back after the glide');
        if (scene.getObjectByName('peanut:title')) fails.push('start: the title Peanut is still in the world after the glide');
        const o = game.owner, E = rig.pose.eye, end = view.group.localToWorld(new THREE.Vector3(E.x, E.y, E.z));
        if (!o.inBed || Math.hypot(rig.x - o.x, rig.z - o.z) > 0.05) fails.push('start: the glide does not end over you in bed');
        if (camera.position.distanceTo(end) > 1e-6) fails.push("start: the glide does not end at the day's own camera");
      }
      if (snd.Ctx && snd.made !== 1) fails.push(`start: ${snd.made} AudioContexts after the glide, not 1`);
      setTimeout(() => {
        const model = game.helper && view.people && view.people.get(game.helper.p);
        if (!model || model.root.name !== 'victor') fails.push(`start: the helper is drawn as ${model ? model.root.name : 'nobody'}`);
        if (document.querySelector('.start-card') || document.querySelector('.start-dim')) fails.push('start: the card is still there');
        finish();
      }, 1000);
    }, 600);
  };
  dressing.then(report);
}
