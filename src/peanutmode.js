import { herCue, stepLines } from './doing.js?v=0da81a3';
import { step, startMatch, endMatch, dropCarry } from './game.js?v=0da81a3';
import { dropCrowd } from './morningpark.js?v=0da81a3';
import { tapMatch } from './tugmatch.js?v=0da81a3';
import { actPull } from './peanut.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { inRect } from './geom.js?v=0da81a3';
import { go } from './peanut/core.js?v=0da81a3';
import { heaveOf, following, letGo } from './peanut/player.js?v=0da81a3';
import { going } from './peanut/needs.js?v=0da81a3';
import { spotOf, CHEEKY, burstBags } from './poo.js?v=0da81a3';
import { gripK } from './lead.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { atMeal } from './peanut/home.js?v=0da81a3';
import { sceneryLayout } from './scenery.js?v=0da81a3';
import { heardHi } from './helper.js?v=0da81a3';
import { bitten } from './owner.js?v=0da81a3';
import { createPerson, addPerson, dogOwner, WHO } from './people.js?v=0da81a3';
import { wriggleTap } from './ownerbrain.js?v=0da81a3';
import { addParkDog, lawnDog } from './parkdogs.js?v=0da81a3';
import { friendBark, giveContext, giveAct } from './nextdoor.js?v=0da81a3';
import { createBrain, think, pester, doing, partOf, freeToTug, endCaught, startGetaway } from './ownerbrain.js?v=0da81a3';
import { puppyEyes } from './smallfun.js?v=0da81a3';
import { stepFx } from './react.js?v=0da81a3';
import { stepTouch } from './touch.js?v=0da81a3';
import { stepDominoes } from './dominoes.js?v=0da81a3';
import { messLeft, stepMess } from './mess.js?v=0da81a3';
import { stepToys, toyContext, toyAct } from './toys.js?v=0da81a3';
import { NAMES } from './helper.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { mailContext } from './postmail.js?v=0da81a3';
import { createChaos, sprintStep, stepChaos, chaosContext, chaosAct, snatchContext, mudContext, shakeContext, ownerTakes, onGreen, chaosScore, drop, chaosMark, chaosMarkCount,
  toyNear, takeToy, leadGiveContext, giveLead } from './peanutchaos.js?v=0da81a3';
import { STEPS, LINES, SAY, ownerLine, badgeName, POO_BADGES } from './peanutwords.js?v=0da81a3';
import { createWants, stepHerWants, wantsScore, wantKey, bedNear, lapHere, lapTry, lapDown } from './peanutwants.js?v=0da81a3';
import { sleepNow, sleepAct } from './peanutsleep.js?v=0da81a3';
import { createHerWalk, stepHerWalk, herWhine, agendaMark, leaveHerWalk, walkScore, walkContext, walkAct, overMark,
  retireeContext } from './peanutwalk.js?v=0da81a3';
import { createMood, createHis, moodAbout, stepMood, MOMENTS_PEANUT } from './ownermood.js?v=0da81a3';
import { atHome } from './peanut/player.js?v=0da81a3';
import { createSchemes, stepSchemes, schemeContext, schemeBeside, couchUp, flopContext, schemeAct, leaveSchemes, TILES } from './peanutschemes.js?v=0da81a3';
import { createBigDay, stepBigDay } from './bigday.js?v=0da81a3';
import { createChains, stepChains, chainContext, chainAct } from './homechains.js?v=0da81a3';
import { createWins, stepWins } from './herwins.js?v=0da81a3';
import { createSurprises, stepSurprises } from './surprises.js?v=0da81a3';
import { createSecret, stepSecret } from './secrets.js?v=0da81a3';
import { createBody, stepBody, leaveBody } from './peanutbody.js?v=0da81a3';
import { stepOwnLife } from './ownlife.js?v=0da81a3';
import { createJobs } from './jobs.js?v=0da81a3';
import { createAccidents, accidentAt, stepAccidents, leaveAccidents } from './accident.js?v=0da81a3';
import { createVoice, stepVoice } from './peanutvoice.js?v=0da81a3';
import { stepQuiet } from './quiet.js?v=0da81a3';
import { stepTalk } from './talk.js?v=0da81a3';
import { stepNotice } from './notice.js?v=0da81a3';
import { stepFunny } from './funny.js?v=0da81a3';
import { stepGown, settleGown, gownKey, changeGown } from './gown.js?v=0da81a3';
import { stepHerMoments } from './hermoments.js?v=0da81a3';
import { createDiary, noteDiary, diaryLines } from './peanutdiary.js?v=0da81a3';
import { createGuard, stepGuard, guardBite, leaveGuard } from './peanutguard.js?v=0da81a3';
import { leaveCook } from './cook.js?v=0da81a3';
import { createUproar, createParkTally, stepUproar, stirLunge } from './parkuproar.js?v=0da81a3';
import { shooed } from './dodgyyard.js?v=0da81a3';
import { bossOn, bossCard } from './boss.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { stepTreeCat } from './cattree.js?v=0da81a3';
import { createSenses, stepSenses } from './senses.js?v=0da81a3';

export { MISCHIEF } from './peanutwords.js?v=0da81a3';
const NOSE = 0.45;
const ON_IT = new Set(['steer', 'brace']);
const MOUTH = new Set(['steer', 'brace', 'chew', 'dig', 'grab']);

export function SCRAPS(world) {
  const b = sceneryLayout(world).benches[1].rect;
  return [b[2] + 0.45, (b[1] + b[3]) / 2];
}
const SHOE_KINDS = new Set(['shoe_rack', 'shoe_bench']);
export const SHOES = world => world.things.filter(t => SHOE_KINDS.has(t.kind)).map(t => ({ x: t.x, z: t.z, w: t.w, d: t.d }));

export function startPeanut(game) {
  const d = game.dog, A = TUNE.asPeanut;
  Object.assign(d, { player: true, heave: 0, bar: 0, wonT: 0, grabbing: null, scrapsAt: null, chewAt: null, sprint: 1,
    sprinting: false, chewing: null, burying: false, wrecking: null, feel: null, creep: false, slinkT: 0, gesture: null });
  game.clockFree = true;
  game.pace = 'steady';
  game.carsGiveWay = true;
  game.steer = { x: 0, z: 0 };
  game.owner.hopT = 0;
  go(d, 'steer', game);
  const lay = sceneryLayout(game.world), door = game.doors.find(q => q.manual && q.exitTo === 'frontyard');
  const prints = [];
  for (let i = 0; i < A.printsMax; i++) prints.push({ x: 0, z: 0, a: 0 });
  game.asPeanut = { brain: null, scraps: SCRAPS(game.world), scrapsGone: false, context: null, mark: null,
    buttons: { context: null, pull: false, bite: false, drop: false, whine: true, bar: 0, won: false, sprint: true, sprintK: 1, sprinting: false,
      go: null, ask: false, beside: null },
    done: { morning: [false, false, false], walk: [false, false, false], park: [false, false, false], home: [false, false, false],
      visitor: [false, false, false] }, bigs: {},
    dragged: { walk: 0, all: 0 }, plantTreats: 0, spent: 0, rips: 0, tugs: 0, dodgeT: 0, parkT: 0, stillT: 0, ended: false,
    ev: [], whines: [], barkRest: 0, tapped: false, lush: lay.lush, lines: new Map(),
    meal: { holding: false, holdT: 0, ok: false, waitT: 0, done: false }, dinner: { holding: false, holdT: 0, ok: false, waitT: 0, done: false },
    doing: null, shoes: 0, holes: [], sandy: 0, prints,
    printsN: 0, inside: 0, lastPrint: [0, 0], dugHome: false, trailing: false, nipT: 0, ripAt: -Infinity, lying: false, shoeList: SHOES(game.world),
    door, yard: game.world.rooms.front_yard, now: null, carry: null, chaosAt: null, sprintLatch: false, shoved: false,
    walkRip: false, bedRest: 0, chaos: null, straining: false, match: null, urges: urges(game), urge: null, urgeT: 0,
    spots: { wee: [], poo: [] }, extra: { rug: false, sand: false },
    hoseTries: 0 };
  dropCrowd(game);
  jogger(game);
  offLead(game);
  game.asPeanut.wants = createWants();
  game.asPeanut.mood = createMood();
  game.asPeanut.his = createHis(game);
  game.asPeanut.chaos = createChaos(game);
  game.asPeanut.schemes = createSchemes(game);
  game.asPeanut.bigDay = createBigDay(game);
  game.asPeanut.surprises = createSurprises(game);
  game.asPeanut.secret = createSecret(game);
  game.asPeanut.body = createBody();
  game.asPeanut.guard = createGuard();
  game.asPeanut.voice = createVoice(game);
  game.asPeanut.diary = createDiary(game);
  if (game.parkChaosOn) { game.uproar = createUproar(); game.asPeanut.park = createParkTally(); }
  game.asPeanut.accidents = createAccidents();
  game.asPeanut.brain = createBrain(game);
  game.asPeanut.chains = createChains(game);
  game.asPeanut.wins = createWins(game);
  game.asPeanut.walk = createHerWalk();
  game.asPeanut.senses = createSenses(game);
  const marks = game.asPeanut.marks = [];
  for (let i = 0; i < chaosMarkCount(game.asPeanut.chaos); i++) marks.push({ on: false, x: 0, z: 0, gold: false });
  marks.push({ on: false, x: 0, z: 0, gold: true, big: true });
  where(game);
  mark(game, game.asPeanut);
  if (game.handsOnOn) leaveCook(game);
  game.ownerDay = null;
  createJobs(game);
  settleGown(game);
  return game.asPeanut;
}

const _input = { move: { x: 0, z: 0 }, actions: [] }, _boss = { move: { x: 0, z: 0 }, actions: [] };
export function stepAsPeanut(game, dt, stick, taps, sprint = false, sniff = false, whineHeld = false) {
  const P = game.asPeanut, d = game.dog, o = game.owner, A = TUNE.asPeanut;
  if (P.ended) { step(game, dt, _input); return; }
  if (bossOn(game)) { _boss.move.x = stick ? stick.x : 0; _boss.move.z = stick ? stick.z : 0; _boss.actions = taps; step(game, dt, _boss); return; }
  P.ev.length = 0; P.tapped = false;
  if (P.barkRest > 0) P.barkRest -= dt;
  if (P.bedRest > 0) P.bedRest -= dt;
  if (P.dropT > 0) P.dropT -= dt;
  if (o.hopT > 0) o.hopT = Math.max(0, o.hopT - dt);
  if (P.sitAsk > 0) P.sitAsk = Math.max(0, P.sitAsk - dt);
  for (let i = 0; i < taps.length; i++) act(game, P, taps[i]);
  const sx = stick && Number.isFinite(stick.x) ? stick.x : 0, sz = stick && Number.isFinite(stick.z) ? stick.z : 0, l = Math.hypot(sx, sz);
  game.steer.x = l > 1 ? sx / l : sx; game.steer.z = l > 1 ? sz / l : sz;
  { const w = shooed(game); if (w) { game.steer.x = w[0]; game.steer.z = w[1]; sprint = false; } }
  if (P.brain.wriggle) {
    game.steer.x = 0; game.steer.z = 0;
    if (sprint && !P.sprintWas) wriggleTap(P.brain);
    P.sprintWas = sprint; sprint = false;
  } else P.sprintWas = sprint;
  sprintStep(game, P, dt, sprint, Math.min(1, l));
  strain(game, P, dt);
  tow(game, P, dt);
  d.heave = heaveOf(d, game);
  const input = think(game, P.brain, dt);
  puppyEyes(game, dt, whineHeld, input);
  if (P.brain.took) took(game, P);
  if (P.brain.given) { P.brain.given = false; if (!P.bigs.lead) big(game, P, 'lead'); }
  if (P.brain.tug) { P.brain.tug = false; tug(game, P, 'toy'); }
  if (P.brain.dodged) {
    P.brain.dodged = false;
    if (P.chaos.dodged < A.dodgeMax) { P.chaos.dodged++; P.ev.push('chaos:dodge'); }
  }
  const ox = o.x, oz = o.z, g = Math.hypot(d.x - o.x, d.z - o.z) || 1, ux = (d.x - o.x) / g, uz = (d.z - o.z) / g;
  step(game, dt, input);
  const id = nowStep(game), ev = game.events;
  P.now = id;
  if (id === 'park') P.parkT += dt;
  if (game.lead.dragged) {
    const m = Math.max(0, (o.x - ox) * ux + (o.z - oz) * uz);
    P.dragged.all += m;
    if (id === 'walk') P.dragged.walk += m;
  }
  let pulls = 0;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e === 'pull') pulls++;
    else if (e === 'treat:munch') { P.spent++; if (P.carry && P.carry !== P.chaos.toy && !P.carry.hers) { const back = !!game.parkChaosOn && P.carry.kind === 'thing'; ownerTakes(game, P); if (back) { game.msg.text = SAY.sorry; game.msg.left = TUNE.game.msgSeconds; } else say(game, SAY.swap); } }
    else if (e === 'gotUp' && P.brain.early) tick(game, P, 'morning', 0);
    else if (e === 'retry') { d.bar = 0; d.wonT = 0; d.grabbing = null; P.trailing = false; d.sprinting = false; P.walkRip = false; leaveHerWalk(game, P); leaveSchemes(game, P); leaveBody(game, P); leaveGuard(game, P); endCaught(P.brain, game); P.nipT = 0; leaveAccidents(game, P); }
    else if (e === 'skip') { d.bar = 0; d.wonT = 0; P.trailing = false; leaveHerWalk(game, P); leaveSchemes(game, P); leaveBody(game, P); leaveGuard(game, P); endCaught(P.brain, game); P.nipT = 0; leaveAccidents(game, P); }
    else if (e === 'leadOn') { d.bar = 0; d.wonT = 0; P.trailing = false; P.walkRip = false; }
    else if (e === 'chewed') { P.shoes++; if (P.carry) P.carry.chewed = true; if (id === 'home') tick(game, P, 'home', 1); }
    else if (e === 'dug') { P.holes.push([d.x + Math.sin(d.heading) * NOSE, d.z + Math.cos(d.heading) * NOSE]); sandy(P, A, id); }
    else if (e === 'buried' && P.yard && inRect(d.x, d.z, P.yard)) sandy(P, A, id);
    else if (e === 'escaped') { big(game, P, 'slipped'); if (id === 'visitor' && game.visit) tick(game, P, 'visitor', 2); }
    else if (e === 'lieDown') { o.lieT = A.lieDown; o.dizzy = 1; P.lying = true; leaveHerWalk(game, P); leaveSchemes(game, P); leaveBody(game, P); leaveGuard(game, P); endCaught(P.brain, game); P.nipT = 0; leaveAccidents(game, P); }
    else if (e === 'munch' && d.frenzy && game.daily) d.zoom = Math.min(d.zoom, TUNE.frenzy.out);
    else if (e === 'chase') big(game, P, 'chase');
    else if (e === 'knocked' || e === 'bowled') P.crashes = (P.crashes || 0) + 1;
  }
  if (P.nipT > 0 && d.state !== 'grab') P.nipT = P.nipT === Infinity ? A.nipRest : P.nipT - dt;
  else if (!(P.nipT > 0)) P.nipT = 0;
  stepGuard(game, P, dt);
  stepAccidents(game, P);
  if (P.lying && o.couch !== 'lie') { P.lying = false; o.dizzy = 0; }
  if (P.trailing && d.onLead) P.trailing = false;
  if (P.match && game.match === P.match && !freeToTug(P.brain, game)) endMatch(game, 'stopped');
  tugOver(game, P, ev);
  tugOfWar(game, P, dt, pulls);
  habits(game, P, dt, id);
  urge(game, P, dt);
  home(game, P, id, A);
  stepHerWalk(game, P, dt);
  const n0 = P.ev.length;
  stepChaos(game, P, dt, id);
  stepUproar(game, P, dt);
  stepSchemes(game, P, dt);
  stepBigDay(game, P, dt);
  stepSecret(game, P, dt);
  stepSurprises(game, P, dt);
  stepChains(game, P);
  stepTreeCat(game, P, dt);
  sniffSpotPress(game, P, sniff);
  stepSenses(game, P, dt, sniff);
  for (let i = n0; i < P.ev.length; i++) {
    const e = P.ev[i];
    if (e === 'crash:kid') { big(game, P, 'kid'); if (id === 'park') tick(game, P, 'park', 1); }
    else if (e === 'pen:over') big(game, P, 'pen');
    else if (e === 'box:shred') big(game, P, 'parcel');
    else if (e === 'chased:rat' && !P.bigs.rat) big(game, P, 'rat');
    else if (e === 'secret:found') big(game, P, 'secret');
    else if (e === 'bench:jump') big(game, P, 'bench');
    else if (game.visit && e.length === 6 + game.visit.p.id.length && e.startsWith('crash:') && e.endsWith(game.visit.p.id)) {
      big(game, P, 'visitor');
      if (id === 'visitor') tick(game, P, 'visitor', 1);
    }
  }
  if (id === 'walk') {
    if (P.dragged.walk >= A.dragM) tick(game, P, 'walk', 1);
    const park = game.street.park;
    if (P.walkRip && !d.onLead && inRect(d.x, d.z, park) && !inRect(o.x, o.z, park) && !P.done.walk[2]) { tick(game, P, 'walk', 2); big(game, P, 'beat'); }
  }
  if (id === 'morning' || (atHome(game, d.x, d.z) && !d.onLead)) bed(game, P, A, id);
  if (id === 'morning' && P.brain.phase === 'clip' && P.brain.left <= 0 && !d.onLead && game.leadAt === 'hand') {
    if (Math.hypot(d.x - o.x, d.z - o.z) > TUNE.peanut.leadReach) P.dodgeT += dt;
    if (P.dodgeT >= A.dodge && !P.done.morning[2]) { tick(game, P, 'morning', 2); big(game, P, 'dodged'); }
  }
  stepBody(game, P, dt);
  stepHerMoments(game, P.ev);
  stepVoice(game, P);
  stepWins(game, P, dt);
  noteDiary(game, P);
  if (game.day.ended) { P.ended = true; leaveSchemes(game, P); leaveBody(game, P); leaveGuard(game, P); endCaught(P.brain, game); P.nipT = 0; leaveAccidents(game, P); }
  where(game);
  mark(game, P);
  for (let i = 0; i < P.ev.length; i++) ev.push(P.ev[i]);
  stepHerWants(game, dt);
  moodAbout(game, ev);
  stepMood(game, dt);
  stepTouch(game, dt);
  stepDominoes(game, dt);
  stepMess(game);
  stepToys(game, dt);
  stepNotice(game, dt);
  stepFx(game, dt, 0);
  stepTalk(game, dt);
  stepQuiet(game, dt);
  stepOwnLife(game, dt);
  stepFunny(game, dt);
  stepGown(game, dt);
  stepLines(game, dt);
}

function jogger(game) {
  if (game.cast.some(p => p.id === 'jogger') || !game.cast.some(p => p.kind === 'walker')) return;
  const line = sceneryLayout(game.world).path, i = Math.round(line.length / 3);
  const p = createPerson({ id: 'jogger', name: WHO.jogger, kind: 'walker', look: 'jogger', x: line[i][0], z: line[i][1], path: line });
  p.speed = TUNE.asPeanut.joggerSpeed;
  addPerson(game, p);
}

function offLead(game) {
  if (game.parkDogs.some(q => !q.onLead && !q.fence) || !game.cast.some(p => p.kind === 'walker')) return;
  const o = game.cast.find(p => p.id === 'dogowner') || addPerson(game, dogOwner(game.world));
  addParkDog(game, lawnDog(o));
}

function sandy(P, A, id) { P.sandy = A.sandyPrints; P.inside = 0; P.dugHome = id === 'home'; }

function bed(game, P, A, id) {
  const d = game.dog, b = game.world.bed, s = game.steer;
  if (!bedNear(game, P)) return;
  const nx = Math.max(b.x - b.w / 2, Math.min(d.x, b.x + b.w / 2)), nz = Math.max(b.z - b.d / 2, Math.min(d.z, b.z + b.d / 2));
  const dx = nx - d.x, dz = nz - d.z, r = Math.hypot(dx, dz);
  if ((r > 1e-6 && (s.x * dx + s.z * dz) / r < A.bedPush) || (r <= 1e-6 && Math.hypot(s.x, s.z) < A.bedPush)) return;
  bedUp(game, P, A, id);
}
function bedUp(game, P, A, id) {
  const d = game.dog;
  go(d, 'bedJump', game);
  P.bedRest = A.onBed + 1;
  if (id !== 'morning') { P.ev.push('bedUp'); return; }
  P.ev.push('hi');
  heardHi(game);
  tick(game, P, 'morning', 1);
}

export function nowStep(game) {
  const P = game.asPeanut;
  if (!game.day) return null;
  return P && P.brain ? partOf(game, P.brain) : 'morning';
}

function home(game, P, id, A) {
  const d = game.dog, o = game.owner, M = P.meal, m = game.meal;
  P.doing = d.state === 'chew' || d.state === 'dig' || (d.state === 'wreck' && !(d.wrecking && d.wrecking.clean)) ? d.state : null;
  if (id === 'home' && M.holding && Math.hypot(d.x - m.sx, d.z - m.sz) <= A.bowlReach) tick(game, P, 'home', 0);
  if (P.sandy > 0) {
    const lp = P.lastPrint;
    if (Math.hypot(d.x - lp[0], d.z - lp[1]) >= A.printEvery) {
      const q = P.prints[P.printsN % P.prints.length];
      q.x = d.x; q.z = d.z; q.a = d.heading; P.printsN++; P.sandy--;
      lp[0] = d.x; lp[1] = d.z;
      if (TILES.has(roomOf(game, d.x, d.z))) P.inside++;
      if (P.dugHome && id === 'home' && P.inside >= A.trackPrints) tick(game, P, 'home', 2);
    }
  } else { P.lastPrint[0] = d.x; P.lastPrint[1] = d.z; }
  const v = game.visit, door = P.door, ix = door.cx, iz = door.cz + 0.7, at = Math.hypot(d.x - ix, d.z - iz) <= A.doorReach;
  if (id === 'visitor' && v && at && !P.atDoor && v.p.z < door.cz + 0.5 && Math.hypot(o.x - ix, o.z - iz) > A.doorReach) tick(game, P, 'visitor', 0);
  P.atDoor = at;
}
function roomOf(game, x, z) {
  for (let i = 0; i < game.places.length; i++) if (inRect(x, z, game.places[i][1])) return game.places[i][0];
  return null;
}

function took(game, P) {
  P.brain.took = false;
  const d = game.dog, digging = d.state === 'dig' || d.state === 'wreck';
  if (d.state === 'chew' || digging) go(d, 'steer', game);
  ownerTakes(game, P);
  P.ev.push('took');
  say(game, digging ? SAY.off : SAY.took);
}

function tug(game, P, kind) {
  const d = game.dog, o = game.owner;
  if (kind === 'toy') {
    go(d, 'tug', game); d.thing.id = 'tug'; d.thing.at = true;
    game.use = { id: 'tug', thing: game.thingList.find(q => q.id === 'tug'), spot: null, t: 0, x: o.x, z: o.z };
  }
  P.match = startMatch(game, kind, 'her');
}
function tugOver(game, P, ev) {
  const m = P.match, d = game.dog, o = game.owner;
  if (!m || game.match === m) return;
  P.match = null;
  const won = ev.includes('tug:won:' + m.kind), lost = ev.includes('tug:lost:' + m.kind);
  if (m.kind === 'lead') {
    if (won) { free(game, P); return; }
    if (d.state === 'grab') letGo(d, game); else d.grabbing = null;
    if (lost && actPull(d, o, game)) P.ev.push('pull');
    return;
  }
  if (d.state === 'tug') go(d, 'steer', game);
  if (won) return;
  if (lost) { cue(o, 'hold', TUNE.tug.holdFor); ownerTakes(game, P); }
  else drop(game, P);
}

function tugOfWar(game, P, dt, pulls) {
  const d = game.dog, A = TUNE.asPeanut;
  if (!d.onLead) { d.bar = 0; d.wonT = 0; return; }
  if (game.match) { d.bar = 0; return; }
  if (d.wonT > 0) { if (d.wonT <= dt + 1e-9) d.bar = 0; return; }
  if (d.bar >= 1 - 1e-9) { d.bar = 0; return; }
  d.bar = Math.max(0, d.bar - pulls * A.barBack * gripK(game) - (P.tapped || P.straining ? 0 : A.barFade * dt));
}

function strain(game, P, dt) {
  const d = game.dog, o = game.owner, A = TUNE.asPeanut, s = game.steer;
  P.straining = false;
  if (!d.onLead || d.wonT > 0 || d.state !== 'steer') return;
  const gx = d.x - o.x, gz = d.z - o.z, g = Math.hypot(gx, gz), len = Math.hypot(s.x, s.z);
  if (g < TUNE.leadLength - A.strainSlack || g < 1e-6) return;
  let ux = 0, uz = 0, k = 0;
  if (len > 0.3) { ux = s.x / len; uz = s.z / len; k = Math.min(1, len); }
  else if (d.sprinting) { ux = Math.sin(d.heading); uz = Math.cos(d.heading); k = 1; }
  const away = (ux * gx + uz * gz) / g;
  if (!(k > 0) || away < A.strainAway) return;
  const slack = game.poo && game.poo.bagT > 0 ? A.slackBar : 1;
  d.bar = Math.min(1, (d.bar || 0) + (d.sprinting ? A.barSprint : A.barRun * k) * away * slack / gripK(game) * dt);
  P.straining = true;
  if (d.bar >= 1 - 1e-9) { d.bar = 1; d.wonT = A.won; P.ev.push('wonPull'); say(game, LINES.won); }
}

function tow(game, P, dt) {
  const d = game.dog, A = TUNE.asPeanut;
  if (d.wonT > 0) {
    if (!P.towing) { P.towing = true; P.towNext = 0; }
    if (A.won - d.wonT >= P.towNext - 1e-9) { P.towNext += A.towStumble; cue(game.owner, 'stumble'); P.ev.push('tow:stumble'); }
    P.towLast = d.wonT;
  } else if (P.towing) {
    P.towing = false;
    if (P.towLast <= dt + 1e-9) { P.ev.push('tow:end'); say(game, LINES.towed); }
  }
}

function free(game, P) {
  const d = game.dog;
  d.onLead = false; d.bar = 0; d.wonT = 0; d.grabbing = null; d.tagging = false;
  game.leadAt = 'hand';
  go(d, 'steer', game);
  if (P.brain.phase === 'go') startGetaway(P.brain);
  else P.brain.stunT = TUNE.asPeanut.ripStun;
  game.thought = { text: LINES.freePop, t: TUNE.asPeanut.freePop, pop: true, who: 'her' };
  P.ev.push('getaway');
  P.rips++; P.ripAt = game.time;
  P.trailing = true;
  big(game, P, 'ripped');
  if (nowStep(game) === 'walk') P.walkRip = true;
  P.ev.push('ripped');
  say(game, LINES.free);
  burstBags(game, Math.atan2(d.x - game.owner.x, d.z - game.owner.z));
}

function habits(game, P, dt, id) {
  const d = game.dog, A = TUNE.asPeanut;
  if (!P.scrapsGone && d.state === 'steer' && !following(d) && Math.hypot(d.x - P.scraps[0], d.z - P.scraps[1]) <= A.scrapsReach) {
    P.scrapsGone = true;
    d.scrapsAt = P.scraps;
    go(d, 'scoff', game);
    P.ev.push('scraps');
    if (id === 'park') tick(game, P, 'park', 2);
  }
  graze(game, P, d, dt);
}
function graze(game, P, d, dt) {
  if (!game.herBodyOn) return;
  const G = TUNE.grass, s = game.steer;
  const still = d.state === 'steer' && Math.hypot(s.x, s.z) <= G.grazeStir && Math.hypot(d.vx, d.vz) <= G.grazeSlow && !d.sprinting &&
    !P.carry && !d.carry && !d.frenzy && !d.collar && !d.gesture && P.lush.some(l => Math.hypot(l.x - d.x, l.z - d.z) < l.r);
  if (!still) { P.grazeT = 0; d.grazing = false; return; }
  if (d.grazing) { d.zoom = Math.max(0, d.zoom - G.eat * dt); return; }
  P.grazeT = (P.grazeT || 0) + dt;
  if (P.grazeT < G.grazeStill - 1e-9) return;
  P.grazeT = 0;
  d.grazing = true;
  P.ev.push('grazed');
}

function urges(game) {
  const A = TUNE.asPeanut, r = game.pick || Math.random, at = list => list.map(h => h + (r() * 2 - 1) * A.urgeJitter).sort((a, b) => a - b);
  return { wee: at(A.weeAt), poo: at(A.pooAt), wi: 0, pi: 0 };
}
function urge(game, P, dt) {
  const d = game.dog, U = P.urges, h = clockHours(game.day);
  while (U.pi < U.poo.length && U.poo[U.pi] <= h && !P.urge) { U.pi++; P.urge = 'poo'; P.urgeT = 0; P.ev.push('need:poo'); }
  while (U.wi < U.wee.length && U.wee[U.wi] <= h && !P.urge) { U.wi++; P.urge = 'wee'; P.urgeT = 0; P.ev.push('need:wee'); }
  if (!P.urge) return;
  P.urgeT += dt;
  if (P.urgeT >= TUNE.asPeanut.holdFor - 1e-9 && d.state === 'steer' && !(game.daily && d.collar)) goNow(game, P, true);
}
export function goNow(game, P, forced) {
  const d = game.dog, kind = P.urge, spot = spotOf(game, d.x, d.z), inside = accidentAt(game, d.x, d.z);
  P.urge = null; P.urgeT = 0;
  going(d, kind, P.ev);
  go(d, 'squat', game);
  P.spots[kind].push(forced ? 'forced' : spot);
  if (inside) P.accidents.pending = { kind, spot: inside };
  if (forced) return;
  if (kind === 'wee' && overMark(game, P, d.x, d.z)) return;
  if (!CHEEKY.has(spot)) return;
  P.chaos.wrecked++;
  P.ev.push('spot:' + spot);
  if (kind === 'poo' && (spot === 'rug' || spot === 'sand')) P.extra[spot] = true;
}

function tick(game, P, stepId, i) {
  if (P.done[stepId][i] || following(game.dog)) return;
  P.done[stepId][i] = true;
}
export const BIG = ['kid', 'visitor', 'slipped', 'ripped', 'beat', 'dodged', 'chase', 'pockets', 'picnic', 'pen', 'bench', 'parcel', 'rat', 'secret', 'lead'];
function big(game, P, kind) {
  if (following(game.dog) && kind !== 'slipped') return;
  P.bigs[kind] = (P.bigs[kind] || 0) + 1;
  P.ev.push('big:' + kind);
}
function say(game, text) { game.msg.text = text; game.msg.left = 2.5; }

function act(game, P, a) {
  const d = game.dog, o = game.owner, A = TUNE.asPeanut, id = nowStep(game);
  if (d.state === 'snooze') return;
  if (P.brain.wriggle) { if (a === 'bite' || a === 'drop') { wriggleTap(P.brain); P.tapped = true; } return; }
  if (a === 'whine') return whine(game, P);
  if (d.collar) return;
  if (a === 'go') { if (P.urge && d.state === 'steer') goNow(game, P, false); return; }
  const m = game.match;
  if (a === 'bite' && m && m.player === 'her') { if (m.from) tapMatch(m); P.tapped = true; return; }
  if ((a === 'bite' || a === 'drop') && (P.carry || d.carry)) {
    if (!MOUTH.has(d.state)) return;
    if (d.state !== 'steer') { d.burying = false; d.chewing = null; go(d, 'steer', game); }
    if (P.carry) drop(game, P);
    else dropCarry(game, d.x + Math.sin(d.heading) * NOSE, d.z + Math.cos(d.heading) * NOSE);
    P.dropT = A.dropRest;
    return;
  }
  if (a === 'bite') {
    if (!ON_IT.has(d.state)) return;
    if (game.daily && d.frenzy && biteLeg(game)) { guardBite(game, P); return; }
    if (d.onLead && !(d.frenzy && biteLeg(game))) {
      d.grabbing = 'lead'; go(d, 'grab', game);
      P.tugs++; P.ev.push('tug:lead');
      tug(game, P, 'lead');
      return;
    }
    if (!d.onLead && !d.frenzy && toyNear(game, P)) { takeToy(game, P); P.ev.push('grabbed'); return; }
    if (!biteLeg(game)) return;
    if (game.time - P.ripAt < A.ripGrace - 1e-9) return;
    d.grabbing = 'leg'; go(d, 'grab', game);
    P.nipT = Infinity;
    o.hopT = A.hop;
    P.tugs++; P.ev.push('tug:leg', 'yelp');
    if (!d.frenzy) d.zoom = Math.min(100, d.zoom + A.tugWind);
    pester(P.brain, A.hurryTug, game);
    if (d.frenzy && !(d.biteT > 1e-9) && !(d.blockT > 0) && los(d.x, d.z, o.x, o.z, game.leadRects)) {
      const F = TUNE.frenzy;
      d.biteT = F.playerBiteEvery; d.bites = (d.bites || 0) + 1;
      bitten(o);
      P.ev.push('bite', 'bite:ow');
    }
    return;
  }
  const key = a === 'context' ? P.context : a === 'bag' ? P.buttons.beside : null;
  if (key === 'pHopDown' && lapDown(game)) return;
  if (!key || !(ON_IT.has(d.state) || d.state === 'perch')) return;
  herCue(game, P, key);
  if (key === 'pGown' || key === 'pGownOff') { if (gownKey(game) === key) changeGown(game, 'her'); return; }
  if (key === 'pObey') { obey(game, P); return; }
  if (a === 'bag' && key === 'pHop') { couchUp(game, P); return; }
  if (a === 'bag' && (key === 'pGrab' || key === 'pUnroll')) { P.chaosAt = P.besideAt; chaosAct(game, P, key); return; }
  if (toyAct(game, P, key)) return;
  if (schemeAct(game, P, key)) return;
  if (chainAct(game, P, key, go)) return;
  const w = walkAct(game, P, key);
  if (w) { if (w !== true) big(game, P, w); return; }
  if (key === 'pHop' && couchUp(game, P)) return;
  switch (key) {
    case 'pLunge': {
      const q = P.mark;
      d.mark = q; go(d, 'lunge', game);
      P.ev.push('lunged:' + q.id);
      stirLunge(game, P, q);
      if (q === game.fenceDog && id === 'walk') tick(game, P, 'walk', 0);
      return;
    }
    case 'pRoll':
      d.lushAt = P.lushAt; go(d, 'proll', game);
      if (game.day) game.day.stats.rolls++;
      P.ev.push('rolled');
      if (id === 'park') tick(game, P, 'park', 0);
      return;
    case 'pBowl': {
      const dinner = game.meal.which === 'dinner';
      if (id === 'home' && game.breakfast === 'bowl' && !P.meal.ok && !dinner) tick(game, P, 'home', 0);
      go(d, game.breakfast === 'puzzle' && !dinner ? 'puzzle' : 'breakfast', game);
      return;
    }
    case 'pChew':
      if (!P.carry) return;
      if (P.carry.what === 'sandwich' || P.carry.what === 'food' || P.carry.eat) { chaosAct(game, P, 'pChew'); return; }
      d.chewAt = null; d.chewing = P.carry.what; go(d, 'chew', game); return;
    case 'pDig': d.burying = !!P.carry; go(d, 'dig', game); return;
    case 'pGive': giveAct(game, P); return;
    case 'pGiveLead': giveLead(game, P); return;
    case 'pBed': if (bedNear(game, P)) bedUp(game, P, A, id); return;
    case 'pLap': lapTry(game); return;
    case 'pSleep': sleepAct(game); return;
    default: { const b = chaosAct(game, P, key); if (b) big(game, P, b); }
  }
}

function poolBark(game, P) {
  const h = game.helper, s = h && h.p.swimming ? h.p : null, pool = game.pool, d = game.dog;
  if (!s || !pool || P.poolBarked === s) return;
  const dx = Math.max(pool[0] - d.x, 0, d.x - pool[2]), dz = Math.max(pool[1] - d.z, 0, d.z - pool[3]);
  if (Math.hypot(dx, dz) > TUNE.asPeanut.poolBark) return;
  P.poolBarked = s; P.chaos.chased++;
  P.ev.push('chaos:pool');
}
function obey(game, P) {
  const d = game.dog;
  if (!(P.sitAsk > 0) || d.state !== 'steer') return;
  P.sitAsk = 0;
  go(d, 'sit', game);
  P.ev.push('sit:yes');
  say(game, SAY.goodSit);
}
function sniffSpotPress(game, P, sniff) {
  const was = P.sniffWas;
  P.sniffWas = !!sniff;
  if (!sniff || was || !game.parkChaosOn || !P.senses) return;
  if (walkContext(game, P) === 'pSniff') walkAct(game, P, 'pSniff');
}
function whine(game, P) {
  const A = TUNE.asPeanut, w = P.whines, now = game.time;
  w.push(now);
  while (w.length && now - w[0] > A.barkIn) w.shift();
  if (w.length >= A.barkTaps && !(P.barkRest > 0)) {
    w.length = 0; P.barkRest = A.barkRest;
    P.walk.whines.length = 0;
    P.ev.push('bigBark');
    friendBark(game);
    poolBark(game, P);
    say(game, LINES.bark);
    pester(P.brain, A.hurryBark, game);
    return;
  }
  P.ev.push('whine');
  pester(P.brain, A.hurryWhine, game);
  herWhine(game, P);
}

function biteLeg(game) {
  const d = game.dog, o = game.owner, P = game.asPeanut;
  return (!d.onLead || d.frenzy) && !(P.nipT > 0) && !o.inBed && !o.couch && Math.hypot(d.x - o.x, d.z - o.z) <= TUNE.asPeanut.biteReach;
}

function where(game) {
  const P = game.asPeanut, d = game.dog, A = TUNE.asPeanut, B = P.buttons;
  B.pull = false;
  B.drop = (!!P.carry || !!d.carry) && MOUTH.has(d.state);
  B.bite = B.drop || (d.state === 'grab' && d.grabbing !== 'leg') || !!(game.match && game.match.player === 'her') ||
    (d.onLead ? ON_IT.has(d.state) : ON_IT.has(d.state) && (biteLeg(game) || toyNear(game, P)));
  B.biteDim = !!game.parkChaosOn && d.onLead && !B.bite;
  B.whine = true;
  B.bar = d.bar || 0; B.won = d.wonT > 0;
  const wr = P.brain && P.brain.wriggle;
  B.wriggle = wr ? wr.fill : -1;
  if (wr) { B.bite = true; B.drop = false; B.biteDim = false; }
  B.sprint = true; B.sprintK = d.sprint >= 0 ? d.sprint : 1; B.sprinting = !!d.sprinting;
  B.go = P.urge;
  if (game.parkChaosOn && (d.state !== 'steer' || d.collar)) B.go = null;
  P.context = null; P.mark = null;
  if (d.state === 'steer' && !d.collar) pick(game, P, d, A);
  else if (d.state === 'perch') P.context = schemeContext(game, P);
  else if (d.state === 'lap' && d.thing.at) P.context = 'pHopDown';
  B.beside = game.parkChaosOn && d.state === 'steer' && !d.collar ? beside(game, P) : null;
  const gk = gownKey(game);
  if (gk && !B.beside) B.beside = gk;
  if (P.sitAsk > 0 && d.state === 'steer' && !B.beside) B.beside = 'pObey';
  if (game.parkChaosOn && P.senses && P.context === 'pSniff') P.context = null;
  if (!P.context && B.beside) { P.context = B.beside; B.beside = null; }
  if (B.beside === 'pHop' && P.context === 'pHop') B.beside = null;
  if (wr) { P.context = null; B.beside = null; B.whine = false; B.go = null; }
  B.context = P.context;
}
function beside(game, P) {
  const pen = schemeBeside(game, P);
  if (pen) return pen;
  const keep = P.chaosAt;
  if (P.context === 'pHop' || P.context === 'pLap') {
    if (P.carry) return null;
    const c = chaosContext(game, P);
    P.besideAt = P.chaosAt; P.chaosAt = keep;
    return c === 'pGrab' || c === 'pUnroll' ? c : null;
  }
  if (P.carry || !P.context) return null;
  const k = wantKey(game, P, false);
  P.chaosAt = keep;
  return k === 'pHop' ? 'pHop' : null;
}
function pick(game, P, d, A) {
  const sc = schemeContext(game, P) || chainContext(game, P);
  if (sc) { P.context = sc; return; }
  if (P.carry) { P.context = leadGiveContext(game, P) || chaosContext(game, P) || giveContext(game, P); return; }
  const tc = d.carry === 'toy' ? toyContext(game, P) : null;
  if (tc) { P.context = tc; return; }
  const r = retireeContext(game, P);
  if (r) { P.context = r; return; }
  const mu = mudContext(game, P);
  if (mu) { P.context = mu; return; }
  const sn = snatchContext(game, P);
  if (sn) { P.context = sn; return; }
  const ml = mailContext(game, P);
  if (ml) { P.context = ml; return; }
  let best = null, bd = A.dogReach;
  const dogs = game.parkDogs;
  for (let i = 0; i <= dogs.length; i++) {
    const q = i < dogs.length ? dogs[i] : game.fenceDog;
    if (!q || q.friend) continue;
    const r = Math.hypot(q.x - d.x, q.z - d.z);
    if (r < bd) { bd = r; best = q; }
  }
  if (best) { P.context = 'pLunge'; P.mark = best; return; }
  const m = game.meal;
  if (m.down && m.left > 0 && !d.onLead && !atMeal(d) && Math.hypot(d.x - m.sx, d.z - m.sz) <= A.bowlReach) { P.context = 'pBowl'; return; }
  const wk = wantKey(game, P, true);
  if (wk) { P.context = wk; return; }
  if (game.parkChaosOn && lapHere(game)) { P.context = 'pLap'; return; }
  const c = chaosContext(game, P);
  if (c) { P.context = c; return; }
  const ty = toyContext(game, P);
  if (ty) { P.context = ty; return; }
  const k = walkContext(game, P);
  if (k) { P.context = k; return; }
  const fl = flopContext(game, P);
  if (fl) { P.context = fl; return; }
  if (sleepNow(game)) { P.context = 'pSleep'; return; }
  const wa = wantKey(game, P, false);
  if (wa) { P.context = wa; return; }
  if (!d.onLead && sandAt(game, P, d.x, d.z)) { P.context = 'pDig'; return; }
  for (let i = 0; i < P.lush.length; i++) {
    const l = P.lush[i];
    if (Math.hypot(l.x - d.x, l.z - d.z) < l.r) { P.context = 'pRoll'; P.lushAt = i; return; }
  }
  const sh = shakeContext(game, P);
  if (sh) { P.context = sh; return; }
  if (onGreen(game, d.x, d.z)) { P.context = 'pRoll'; P.lushAt = -1; }
}
function sandAt(game, P, x, z) {
  const y = P.yard, door = P.door;
  return !!y && inRect(x, z, y) && x < door.cx - TUNE.asPeanut.digPath && z < door.cz - 0.3;
}

function mark(game, P) {
  const M = P.marks, n = M.length - 1;
  for (let i = 0; i < n; i++) {
    chaosMark(game, P, i, M[i]);
    if (P.ended) M[i].on = false;
  }
  agendaMark(game, P, M[n]);
}
export const peanutMarks = game => game.asPeanut.marks;

const PLAN = { what: '', secs: -1, at: NaN, who: '' };
export function peanutOwnerLine(game) {
  const P = game.asPeanut, h = game.helper, name = NAMES[h ? h.who : 'victor'] || 'Victor';
  doing(game, P.brain, PLAN);
  if (chainLeft(game) >= 0) PLAN.secs = -1;

  const secs = PLAN.secs >= 0 ? Math.ceil(PLAN.secs) : -1, at = Number.isFinite(PLAN.at) ? Math.round(PLAN.at * 12) : -1;
  const L = P.plan || (P.plan = { what: null, secs: 0, at: 0, who: '', name: '', text: '' });
  if (L.what !== PLAN.what || L.secs !== secs || L.at !== at || L.who !== PLAN.who || L.name !== name) {
    L.what = PLAN.what; L.secs = secs; L.at = at; L.who = PLAN.who; L.name = name;
    L.text = ownerLine(name, PLAN);
  }
  return L.text;
}

export function chainLeft(game) {
  const C = game.asPeanut && game.asPeanut.chains, j = C && C.job;
  if (!j || j.leg !== 'busy' || j.kind === 'shoe' || !(j.full > 0)) return -1;
  return Math.max(0, Math.min(1, j.left / j.full));
}

export function peanutScore(game) {
  const P = game.asPeanut, A = TUNE.asPeanut, c = chaosScore(P);
  let bigPts = 0;
  for (const k of BIG) { const n = P.bigs[k] || 0; if (n > 0) bigPts += A.chaosBig + (n - 1) * A.chaosOne; }
  const mess = messLeft(game) + (P.messKept || 0);
  const ordinary = (c.total + mess) * A.chaosOne;
  const chaos = { ...c, mess, ordinary, big: bigPts, total: ordinary + bigPts };
  const badges = [];
  for (const id of STEPS) for (let i = 0; i < 3; i++) if (P.done[id][i]) badges.push(badgeName(id, i, game.breakfast, game.who));
  for (const k of ['rug', 'sand']) if (P.extra[k]) badges.push(POO_BADGES[k]);
  const moments = {};
  for (const k of MOMENTS_PEANUT) moments[k] = !!(P.his && P.his.seen[k]);
  return { chaos, bigs: { ...P.bigs }, badges, done: P.done, skipped: (game.day && game.day.stats.skipped) || [],
    dragged: Math.round(P.dragged.all), treats: P.spent, shoes: P.shoes,
    holes: P.holes.length, rips: P.rips, tugs: P.tugs, breakfast: game.breakfast, crashes: P.crashes || 0,
    spots: { wee: P.spots.wee.slice(), poo: P.spots.poo.slice() },
    boss: bossCard(game), wants: wantsScore(game), mood: P.mood ? P.mood.v : TUNE.mood.start, moments, walk: walkScore(game),
    stash: P.schemes && P.schemes.stash ? P.schemes.stash.map(q => q.what) : [], who: game.who,
    diary: diaryLines(game), crime: P.diary ? P.diary.crime : null,
    park: P.park ? { flat: P.park.flat, stolen: P.park.stolen, wrecked: P.park.wrecked, hide: P.park.hide, hideAt: P.park.hideAt } : null };
}
