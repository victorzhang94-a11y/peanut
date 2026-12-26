import { inRect, slide, los } from './geom.js?v=f075809';
import { go } from './peanut/core.js?v=f075809';
import { following } from './peanut/player.js?v=f075809';
import { onLawn } from './peanut/needs.js?v=f075809';
import { sceneryLayout } from './scenery.js?v=f075809';
import { neighbourLayout } from './neighbours.js?v=f075809';
import { tableEdge, tableGap, familySays, tapBowl, clothPulled } from './parkplaces.js?v=f075809';
import { placeOf, binsOut } from './daily.js?v=f075809';
import { stashDrop } from './peanutschemes.js?v=f075809';
import { walkContext } from './peanutwalk.js?v=f075809';
import { soilStep } from './nextdoor.js?v=f075809';
import { keepIn, cue, fxSlot } from './react.js?v=f075809';
import { grabMail } from './postmail.js?v=f075809';
import { knockFlat, onLadder, layDrop, muddy, benchCouple, coupleAbout, wetted, standUp, frisbeeMate, frisbeeAbout, MATE, courtKids, kickabout, kickHours } from './people.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { clockHours } from './day.js?v=f075809';
import { giveBack, parkWreck } from './parkuproar.js?v=f075809';
import { grubbyOn } from './grubby.js?v=f075809';
import { NAMES } from './helper.js?v=f075809';
import { SAY } from './peanutwords.js?v=f075809';
import { walkOpen, leadShows } from './herwalks.js?v=f075809';
import { areaRects, areaAt } from './areas.js?v=f075809';
import { dodgyItems, farBack } from './dodgydeal.js?v=f075809';
import { lapAt } from './farstreet.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';
import { tossing, untoss, pointOf, discY } from './ballplay.js?v=f075809';
const smooth = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
import { overlay } from './lang.js?v=f075809';
import * as ZH from './zh/peanutchaos.js?v=f075809';

export const CRASH_EN = { you: 'Oof! Peanut!', kid: 'Hee hee! Peanut!', visitor: 'Ha! Hello to you too!' };
export const CRASH = overlay(CRASH_EN, ZH.CRASH);

const NOSE = 0.45;
const HOME_REACH = 1.0;
const LYING_REACH = 0.6;
const KICK_REACH = 1.2;
const COURT_EDGE = 0.4;
const BIRDS = 4;
const UNDER = 1.1;
const SANDPIT = [6.7, 8.5];
const LIZARD = [[1.2, 1.4], [5.4, 2.6], [2.7, 0.6]];
const SANDWICH_REACH = 1.0;
const THINGS = new Set(['phone', 'coffee', 'frisbee', 'icecream']);
export const COURT = 'court';
export const PICNIC = 'picnic';

const rectGap = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));
const thing = (w, id) => w.things.find(t => t.id === id);
const rectOf = t => [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];

export function kidsToday(game, w, pm = true) {
  const am = !pm || dateRand(game.date, 'parkchaos:earlykids')() < TUNE.morningPark.earlyOdds;
  return Object.assign(courtKids(w), { am, pm });
}
export function createChaos(game) {
  const w = game.world, lay = sceneryLayout(w), A = TUNE.asPeanut;
  const item = (id, what, x, z, extra) => ({ id, what, x, z, home: [x, z], state: 'home', rect: null, reach: HOME_REACH,
    counted: false, keptT: 0, chewed: false, place: 'home', ...extra });
  const rack = thing(w, 'shoe_rack'), bench = thing(w, 'shoe_bench'), couch = w.couch;
  const airer = thing(w, 'clothes_airer'), pit = lay.pit;
  const at = id => { const [x, z, y] = placeOf(game, id); return { x, z, y }; };
  const pair = game.daily ? (game.daily.places.shoes === 'rack' ? rack : bench) : null;
  const shoe = (id, own) => { const p = at(id), t = pair || own; return item(id, 'shoe', p.x, p.z, { rect: rectOf(t), y: p.y }); };
  const remote = at('remote');
  const door = game.doors.find(q => q.manual && q.exitTo === 'frontyard');
  const items = [
    shoe('shoeRack', rack),
    shoe('shoeBench', bench),
    item('cushionL', 'cushion', couch.x - 0.1, couch.z),
    item('cushionR', 'cushion', couch.x + 0.75, couch.z),
    item('remote', 'remote', remote.x, remote.z, { y: remote.y }),
    item('sock', 'sock', airer.x - 0.3, airer.z - airer.d / 2 - 0.35, { state: 'hidden', reach: LYING_REACH }),
    item('kidBall', 'ball', ...(lay.kidBall || [pit.parent[0] + 1.4, pit.parent[1] + 0.4]), { reach: LYING_REACH, place: 'park' }),
    item('parcel', 'parcel', door.cx, door.cz - 0.35 - 0.5, { state: 'hidden', reach: LYING_REACH }),
  ];
  const table = lay.shelter && lay.shelter.table;
  if (table) items.push(item('sandwich', 'sandwich', (table[0] + table[2]) / 2, (table[1] + table[3]) / 2,
    { state: 'hidden', reach: SANDWICH_REACH, place: 'park' }));
  const cloth = game.parkChaosOn && table ? item('cloth', 'cloth', (table[0] + table[2]) / 2, (table[1] + table[3]) / 2,
    { state: 'hidden', reach: LYING_REACH, place: 'park', kind: 'thing', from: PICNIC, hers: false, n: 0, lx: 0, lz: 0,
      pts: Array.from({ length: Math.ceil(A.uproar.wreck.clothLen / A.uproar.wreck.clothEvery) + 1 }, () => ({ x: 0, z: 0 })) }) : null;
  if (cloth) items.push(cloth);
  const lead = game.parkChaosOn && game.hook ? item('lead', 'lead', game.hook[0], game.hook[1], { reach: A.leadGrab, counted: true, fresh: false }) : null;
  if (lead) items.push(lead);
  const park = w.street.park, gate = game.doors.find(q => q.kind === 'gate'), mid = [(park[0] + park[2]) / 2, (park[1] + park[3]) / 2];
  const gums = lay.trees.filter(t => t.kind === 'gum' && inRect(t.x, t.z, park));
  const under = west => {
    let best = null, bd = Infinity;
    for (const t of gums) { if ((t.x < gate.cx) !== west) continue; const r = Math.hypot(t.x - gate.cx, t.z - park[3]); if (r < bd) { bd = r; best = t; } }
    const k = Math.hypot(mid[0] - best.x, mid[1] - best.z) || 1, off = best.trunk + UNDER;
    return [best.x + (mid[0] - best.x) / k * off, best.z + (mid[1] - best.z) / k * off];
  };
  const nuts = under(false);
  const rope = at('toy'), toy = item('tugToy', 'tug', rope.x, rope.z, { reach: LYING_REACH, y: rope.y });
  const wreck = (id, what, t, extra) => ({ id, what, x: t.x, z: t.z, rect: rectOf(t), done: false, ...extra });
  const spot = (id, what, x, z, r, extra) => ({ id, what, x, z, rect: [x - r, z - r, x + r, z + r], done: false, ...extra });
  const bins = ['bin_black', 'bin_white'].map(id => thing(w, id));
  const binRect = [Math.min(...bins.map(b => b.x - b.w / 2)), Math.min(...bins.map(b => b.z - b.d / 2)),
    Math.max(...bins.map(b => b.x + b.w / 2)), Math.max(...bins.map(b => b.z + b.d / 2))];
  const wrecks = [
    { id: 'bin', what: 'bin', x: (binRect[0] + binRect[2]) / 2, z: (binRect[1] + binRect[3]) / 2, rect: binRect, done: false },
    wreck('airer', 'airer', airer),
    wreck('potLiving', 'pot', thing(w, 'living_plant')),
    wreck('potBed3', 'pot', thing(w, 'bed3_plant')),
    wreck('potRear', 'pot', thing(w, 'rear_planter')),
    { id: 'couch', what: 'couch', x: couch.x, z: couch.z, rect: rectOf(couch), done: false },
    { id: 'cushionL', what: 'cushion', x: items[2].x, z: items[2].z, rect: null, done: false },
    { id: 'cushionR', what: 'cushion', x: items[3].x, z: items[3].z, rect: null, done: false },
    wreck('tpEns', 'tp', thing(w, 'ens_toilet')),
    wreck('tpPowder', 'tp', thing(w, 'powder_toilet')),
    spot('water', 'water', lay.water[0], lay.water[1], 0.15, { place: 'park' }),
    { id: 'sandpit', what: 'sand', x: pit.sand[0] + SANDPIT[0], z: pit.sand[1] + SANDPIT[1], rect: pit.sand, done: false, place: 'park' },
    spot('nuts', 'nuts', nuts[0], nuts[1], 0.3, { place: 'park' }),
    wreck('doona', 'doona', w.bed),
    wreck('basket', 'basket', thing(w, 'bed1_basket')),
    wreck('flyers', 'flyers', thing(w, 'letterbox')),
    { id: 'garden', what: 'garden', x: (w.rooms.garden_bed[0] + w.rooms.garden_bed[2]) / 2, z: (w.rooms.garden_bed[1] + w.rooms.garden_bed[3]) / 2,
      rect: w.rooms.garden_bed, done: false },
  ];
  if (game.daily) {
    const K = TUNE.daily.bins.kerb, h = TUNE.daily.binSize / 2;
    wrecks.push({ id: 'kerbBins', what: 'wheelie', place: 'street', x: (K[0][0] + K[1][0]) / 2, z: (K[0][1] + K[1][1]) / 2,
      rect: [K[0][0] - h, K[0][1] - h, K[1][0] + h, K[1][1] + h], done: false });
  }
  if (game.parkChaosOn) {
    game.parkBins = {};
    for (const b of lay.bins) {
      wrecks.push({ id: 'parkBin-' + b.id, what: 'parkbin', bin: b.id, sniff: 'bin-' + b.id, place: 'park', x: b.x, z: b.z, rect: b.rect.slice(), done: false });
      game.parkBins[b.id] = { tipped: false, t: 0, x: b.x, z: b.z, dir: 0 };
    }
  }
  for (const w of areaRects(game.world, 'wrecks')) wrecks.push({ ...w, rect: w.rect.slice(), done: false });
  if (game.parkChaosOn) { const [x, z] = A.uproar.wreck.throwAt; game.frisbee = { state: 'held', by: 'walker3', to: MATE, from: 'walker3', x, z, y: A.uproar.wreck.throwY, t: 0, x0: x, z0: z, x1: x, z1: z, play: false, fetchT: 0 }; }
  for (const q of wrecks) if (q.what === 'tp') items.push(q.roll = item(q.id, 'tp', q.x, q.z, { state: 'hidden', rect: q.rect, reach: 0 }));
  const food = game.daily ? item('food', 'food', 0, 0, { state: 'hidden', reach: 0, y: A.food.y, plate: null }) : null;
  if (food) items.push(food);
  if (game.daily && game.daily.event === 'parcel') items.push(item('box', 'box', 0, 0, { state: 'hidden', reach: TUNE.daily.box.reach, place: 'street' }));
  if (game.daily) {
    const N = neighbourLayout(w);
    for (const p of N.pots) items.push(item(p.id, 'plant', p.x, p.z, { reach: LYING_REACH, place: 'nextdoor' }));
    items.push(item('fenceToy', game.daily.fenceToy, 0, 0, { state: 'hidden', reach: LYING_REACH, place: 'nextdoor', hers: true, counted: true }));
    [['bedEast', N.beds.east[0]], ['bedSmall', N.beds.west[0]]].forEach(([id, r]) =>
      wrecks.push({ id, what: 'garden', place: 'nextdoor', x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, rect: r.slice(), done: false }));
  }
  if (game.daily && game.daily.surprises.some(s => s.kind === 'ball')) items.push(item('tennis', 'tennis', 0, 0, { state: 'hidden', reach: LYING_REACH, hers: true, counted: true }));
  if (game.daily && game.daily.secret) items.push(item('secret', game.daily.secret, 0, 0, { state: 'hidden', reach: LYING_REACH, hers: true, counted: true }));
  items.push(...dodgyItems(game, item));
  for (const q of items) if (q.what === 'tp' || q.what === 'cushion') q.wreck = wrecks.find(r => r.id === q.id);
  const kid = game.cast.find(p => p.id === 'kid');
  const chasers = [{ id: 'birds', what: 'birds' }, { id: 'cat', what: 'cat' }, { id: 'vacuum', what: 'vacuum' },
    { id: 'court', what: 'ball' }, { id: 'hose', what: 'hose' }];
  for (const p of game.cast) if (p.kind === 'walker') chasers.push({ id: p.id, what: p.id === 'jogger' ? 'jogger' : 'walker', p });
  if (kid) chasers.push({ id: 'kid', what: 'kid', p: kid });
  chasers.push({ id: 'lizard', what: 'lizard' });
  if (game.daily && game.daily.twist === 'wind') chasers.push({ id: 'leaves', what: 'leaves' });
  for (const c of chasers) { c.rest = 0; c.done = false; if (!c.p) c.p = null; }
  const pts = [];
  for (let i = 0; i < A.tpMax; i++) pts.push({ x: 0, z: 0, brk: false });
  const stuffing = [];
  for (let i = 0; i < A.stuffing; i++) stuffing.push({ x: 0, z: 0, on: false });
  const each = [];
  for (let i = 0; i < BIRDS; i++) each.push({ dx: Math.cos(i * 2.1) * (0.35 + 0.15 * i), dz: Math.sin(i * 2.1) * (0.35 + 0.15 * i), y: 0, hop: i * 0.7 });
  const spots = lay.lush.map(l => [l.x, l.z]), start = spots[spots.length > 2 ? 2 : 0] || [0, -30];
  const perch = neighbourLayout(w).perch, c = lay.pad, bx = (c[0] + c[2]) / 2, bz = (c[1] + c[3]) / 2 + 2;
  const kids = game.parkChaosOn ? kidsToday(game, w) : null;
  return {
    stolen: 0, wrecked: 0, chased: 0, buried: 0, shredded: 0, boxed: 0, dodged: 0, stashed: 0, given: 0, nips: 0, toy, food, items, wrecks, chasers, tp: { pts, n: 0, len: 0, on: null, lx: 0, lz: 0 },
    stuffing, stuffN: 0, muddy: 0, couch: wrecks.find(q => q.id === 'couch'),
    birds: { x: start[0], z: start[1], flying: false, t: 0, fx: 0, fz: 0, tx: 0, tz: 0, each, spots, at: null },
    flood: null,
    mud: game.parkChaosOn ? { x: lay.water[0] + A.uproar.wreck.mudAt[0], z: lay.water[1] + A.uproar.wreck.mudAt[1],
      w: wrecks.find(q => q.id === 'water') } : null,
    wetCoat: 0, couple: game.parkChaosOn ? benchCouple(w) : null,
    mate: game.parkChaosOn ? frisbeeMate(w) : null,
    cat: { x: perch[0], z: perch[2], y: perch[1], up: true, t: 0 },
    ball: { x: bx, z: bz, vx: 0, vz: 0, court: c, ...(kids ? { by: null, to: null, t: 0, fetchT: 0, play: false, home: [bx, bz] } : {}) },
    kids,
    cloth,
    lead,
    crashed: [], fleeing: [], parkRect: w.street.park, kerb: w.street.road[3],
    snatch: { p: null, s: null, air: null },
    foot: w.street.footpath ? w.street.footpath[1] : w.rooms.verge[3], vergeBeds: lay.vergeBeds, drive: w.rooms.driveway,
    yard: w.rooms.front_yard, door, turf: [w.rooms.turf, rectOf(thing(w, 'door_turf'))], garden: w.rooms.garden_bed,
    pit: w.street.playground,
    lizard: { x: w.rooms.rear_yard[0] + LIZARD[0][0], z: w.rooms.rear_yard[1] + LIZARD[0][1], up: true, t: 0, i: 0, spots: LIZARD.map(q => [w.rooms.rear_yard[0] + q[0], w.rooms.rear_yard[1] + q[1]]) },
  };
}


export function sprintStep(game, P, dt, held, len) {
  const d = game.dog, A = TUNE.asPeanut;
  if (!(d.sprint >= 0)) d.sprint = 1;
  const want = !!held && d.state === 'steer' && !(P.carry && P.carry.what === 'box') && !d.collar;
  if (!held) P.sprintLatch = false;
  if (d.sprinting && (!want || d.sprint <= 0)) { d.sprinting = false; if (d.sprint <= 0) P.sprintLatch = true; }
  else if (!d.sprinting && want && !P.sprintLatch && d.sprint >= A.sprintMin) { d.sprinting = true; P.shoved = false; P.ev.push('sprint'); }
  if (d.sprinting) d.sprint = Math.max(0, d.sprint - dt / A.sprintFor);
  else d.sprint = Math.min(1, d.sprint + dt / (A.sprintBack * (game.daily && game.daily.twist === 'grey' ? TUNE.daily.grey.sprintBack : 1)));
  if (d.sprinting && d.onLead && !P.shoved && !(d.wonT > 0) && game.lead.taut) {
    P.shoved = true;
    d.bar = Math.min(1, (d.bar || 0) + A.sprintShove);
    P.tapped = true;
    if (d.bar >= 1 - 1e-9) { d.wonT = A.won; P.ev.push('wonPull'); }
  }
}


export function stepChaos(game, P, dt, id) {
  const C = P.chaos, d = game.dog, A = TUNE.asPeanut;
  if (C.muddy > 0) C.muddy = Math.max(0, C.muddy - dt);
  if (C.mud) mudNow(game, C, A);
  if (C.wetCoat > 0) C.wetCoat = Math.max(0, C.wetCoat - dt);
  if (C.couple && game.day) coupleAbout(game, C.couple, clockHours(game.day));
  if (C.mate && game.frisbee) frisbeeNow(game, P, C, dt);
  if (C.kids && game.day) kickNow(game, P, C, clockHours(game.day), dt);
  sandwichNow(game, P, C);
  if (C.cloth) clothNow(game, P, C);
  if (C.lead) leadNow(game, P, C);
  foodNow(game, P, C);
  fenceToyNow(game, C);
  crash(game, P, C, A);
  carry(game, P, C, A, dt);
  chase(game, P, C, A, dt);
  flee(game, C, A, dt);
  if (game.parkBins) binsNow(game, C, A, dt);
  for (let i = 0; i < game.events.length; i++) {
    const e = game.events[i];
    if (e === 'wrecked' || e === 'hopped') wrecked(game, P, C, d.wrecking && d.wrecking.target, e === 'hopped');
    else if (e === 'shredded') shredded(game, P, C);
    else if (e === 'buried') buried(game, P, C);
    else if (e === 'drank' && game.parkChaosOn && game.uproar) C.wetCoat = A.uproar.wreck.wetFor;
  }
  if (d.state !== 'wreck') d.wrecking = null;
  if (C.parcelCheck !== game.parcel) parcelNow(game, C);
}

function parcelNow(game, C) {
  C.parcelCheck = game.parcel;
  const it = C.items.find(q => q.id === 'parcel');
  if (!game.parcel || it.state === 'carried' || it.state === 'buried' || it.state === 'stashed') return;
  it.x = game.parcel.x; it.z = game.parcel.z;
  if (it.state === 'hidden') { it.state = 'lying'; it.home[0] = it.x; it.home[1] = it.z; }
}

const EDGE = [0, 0];
function sandwichNow(game, P, C) {
  const it = C.items.find(q => q.what === 'sandwich'), pic = game.picnic, d = game.dog;
  if (!it || it.state === 'carried' || it.state === 'gone') return;
  if (pic && pic.in && pic.sandwich === 'ground' && pic.lunch) { it.state = 'lying'; it.x = pic.lunch[0]; it.z = pic.lunch[1]; return; }
  if (!pic || !pic.in || pic.sandwich !== 'table' || !game.lay || !game.lay.shelter) { it.state = 'hidden'; return; }
  it.state = 'table';
  tableEdge(game, d.x, d.z, 0, EDGE);
  it.x = EDGE[0]; it.z = EDGE[1];
}

function clothNow(game, P, C) {
  const it = C.cloth, pic = game.picnic, d = game.dog;
  if (!pic || !pic.in || !game.lay || !game.lay.shelter) {
    if (P.carry === it) { P.carry = null; P.ev.push('taken'); }
    it.state = 'hidden'; it.n = 0;
    return;
  }
  if (it.state === 'carried') return;
  if (pic.cloth === 'pulled') { if (it.state !== 'lying') it.state = 'lying'; return; }
  it.state = 'table';
  tableEdge(game, d.x, d.z, 0, EDGE);
  it.x = EDGE[0]; it.z = EDGE[1];
}

function leadNow(game, P, C) {
  const L = C.lead;
  L.fresh = false;
  if (game.leadAt === 'her') {
    if (P.carry !== L && L.state !== 'lying') { game.leadAt = 'hand'; L.state = 'hidden'; }
    return;
  }
  if (P.carry === L) P.carry = null;
  L.state = game.leadAt === 'hook' ? 'home' : 'hidden';
  L.x = L.home[0]; L.z = L.home[1];
}
const LEAD_GRAB = new Set(['bed', 'letIn', 'coffee', 'grab']);
const leadOpen = (game, P) => (game.leadAt === 'hook' ? !!P.brain && (LEAD_GRAB.has(P.brain.phase) || walkOpen(game, P.brain)) && !game.dog.onLead : game.leadAt === 'her');
const TO_TAKE = { x: 0, z: 0, floor: false };
export function leadToTake(game) {
  const P = game.asPeanut, L = P && P.chaos && P.chaos.lead;
  if (!L || !game.day || game.day.ended || !leadOpen(game, P)) return null;
  const floor = game.leadAt === 'her';
  if (floor ? L.state !== 'lying' : !leadShows(game)) return null;
  TO_TAKE.x = L.x; TO_TAKE.z = L.z; TO_TAKE.floor = floor;
  return TO_TAKE;
}
export function takeLead(game, P) {
  take(game, P, P.chaos.lead);
  game.leadAt = 'her';
  P.ev.push('grabbed', 'lead:grab');
}
export const leadWhere = P => { const L = P.chaos.lead; return !L ? 'hook' : P.carry === L ? 'mouth' : L.state === 'lying' ? 'floor' : 'hook'; };
const LEAD_GIVE = new Set(['letIn', 'coffee', 'grab', 'clip']);
function leadAtFeet(game, P) {
  const L = P.chaos.lead, d = game.dog, o = game.owner, reach = TUNE.asPeanut.leadGive + 1e-9;
  if (!L || P.carry !== L || o.inBed || !P.brain || !(LEAD_GIVE.has(P.brain.phase) || P.brain.phase === 'home')) return null;
  if (Math.hypot(d.x - o.x, d.z - o.z) <= reach) return 'him';
  return helperUp(game) && Math.hypot(d.x - game.helper.p.x, d.z - game.helper.p.z) <= reach ? 'helper' : null;
}
const helperUp = game => { const h = game.helper; return !!h && h.phase === 'up' && !h.p.inBed && game.cast.includes(h.p); };
export const leadGiveContext = (game, P) => (leadAtFeet(game, P) ? 'pGiveLead' : null);
export function giveLead(game, P) {
  const who = leadAtFeet(game, P);
  if (who === 'him') { drop(game, P); P.dropT = TUNE.asPeanut.dropRest; }
  else if (who === 'helper') leadNotMe(game, P);
}
function leadNotMe(game, P) {
  const p = game.helper.p;
  if (game.chatter) game.talk = { who: p.id, role: 'notMe', text: SAY.notMe.replace(/\{Name\}/g, NAMES[game.who] || NAMES.victor), t: TUNE.talk.for, p };
  P.ev.push('lead:notMe');
}
export function leadToHim(game) {
  const P = game.asPeanut, L = P && P.chaos.lead;
  if (!L) return;
  if (P.carry === L) P.carry = null;
  L.state = 'hidden'; L.x = L.home[0]; L.z = L.home[1];
  game.leadAt = 'hand';
}

function foodNow(game, P, C) {
  const it = C.food;
  if (!it || it.state === 'carried') return;
  const pl = P.brain && P.brain.plate;
  if (pl && pl.state === 'bench') {
    if (it.plate !== pl) { it.plate = pl; it.counted = false; it.keptT = 0; it.chewed = false; it.home[0] = pl.x; it.home[1] = pl.z; }
    it.state = 'home'; it.x = pl.x; it.z = pl.z;
  } else if (it.state === 'home') it.state = 'hidden';
}

function fenceToyNow(game, C) {
  const nd = game.nextDoor, it = nd && C.items.find(q => q.id === 'fenceToy');
  if (!it) return;
  if (it.state === 'hidden' && nd.toy.state === 'over') { it.state = 'lying'; it.x = nd.toy.x; it.z = nd.toy.z; it.home[0] = it.x; it.home[1] = it.z; }
  else if (it.state === 'carried') nd.toy.state = 'hers';
}

function crash(game, P, C, A) {
  const d = game.dog, o = game.owner;
  for (let i = C.crashed.length - 1; i >= 0; i--) if (C.crashed[i].t <= game.time) C.crashed.splice(i, 1);
  if (!d.sprinting || d.state !== 'steer' || Math.hypot(d.vx, d.vz) < A.crashSpeed) return;
  const r = d.r || TUNE.body.r, free = !d.onLead || d.wonT > 0;
  let hit = null;
  if (!o.inBed && !o.couch && !rested(C, o) && Math.hypot(o.x - d.x, o.z - d.z) <= r + (o.r || TUNE.body.r) + A.crashReach) hit = o;
  for (let i = 0; !hit && free && i < game.cast.length; i++) {
    const p = game.cast[i];
    if (p.family || p.apart || p.downT > 0 || p.pose === 'sit' || rested(C, p)) continue;
    if (Math.hypot(p.x - d.x, p.z - d.z) <= r + p.r + A.crashReach) hit = p;
  }
  if (!hit) return;
  C.crashed.push({ p: hit, t: game.time + A.crashRest });
  d.sprinting = false; d.mark = hit;
  go(d, 'crash', game);
  const properly = !!game.parkChaosOn && inRect(d.x, d.z, C.parkRect) && hit !== o && hit.kind !== 'kid' && !(game.visit && hit === game.visit.p) && onLadder(hit);
  if (!(properly && game.ladder)) P.crashes = (P.crashes || 0) + 1;
  if (hit === o) {
    o.staggerT = A.stagger; o.dizzy = Math.max(o.dizzy || 0, 0.5);
    const k = Math.hypot(o.x - d.x, o.z - d.z) || 1;
    C.knock = [(o.x - d.x) / k, (o.z - d.z) / k, A.staggerBack];
    P.ev.push('crash:you', 'stagger');
    say(game, CRASH.you);
    return;
  }
  P.ev.push(hit.crashEv || (hit.crashEv = 'crash:' + hit.id));
  if (hit.kind === 'kid') {
    Object.assign(hit, { downT: A.kidDown, pose: 'sit', onFloor: true, still: true, vx: 0, vz: 0 });
    C.sitting = hit;
    P.ev.push('giggle'); say(game, CRASH.kid);
    if (C.kids && C.ball.play && C.kids.includes(hit)) { P.ev.push('game:wrecked'); parkWreck(game, P, 'game:court'); }
  } else if (game.visit && hit === game.visit.p) {
    const it = C.items.find(q => q.id === 'parcel');
    if (it.state !== 'carried' && it.state !== 'buried' && it.state !== 'stashed') game.parcel = { x: hit.x + Math.sin(hit.heading) * 0.4, z: hit.z + Math.cos(hit.heading) * 0.4 };
    hit.dizzy = 0.3;
    P.ev.push('laugh'); say(game, CRASH.visitor);
  } else if (properly) {
    knockFlat(game, hit, d);
    if (playing(game, hit)) parkWreck(game, P, 'game:frisbee');
    if (C.muddy > 0 && game.uproar && hit.downT > 0 && !hit.muddy) muddied(game, P, hit, false);
  } else {
    Object.assign(hit, { downT: TUNE.social.downSeconds, pose: 'lie', still: true, vx: 0, vz: 0, dizzy: 1, jumps: TUNE.social.dizzyJumps });
    hit.heading = Math.atan2(d.x - hit.x, d.z - hit.z);
  }
}

function rested(C, p) { for (let i = 0; i < C.crashed.length; i++) if (C.crashed[i].p === p) return true; return false; }

function carry(game, P, C, A, dt) {
  const d = game.dog, o = game.owner, it = P.carry;
  if (C.sitting && !(C.sitting.downT > 0)) { C.sitting.onFloor = false; C.sitting = null; }
  if (C.knock) {
    const k = C.knock, s = Math.min(k[2], 3 * dt);
    const [x, z] = slide(o.x, o.z, k[0] * s, k[1] * s, o.r || TUNE.body.r, game.solidRects);
    o.x = x; o.z = z; k[2] -= s;
    if (k[2] <= 1e-6) C.knock = null;
  }
  if (o.staggerT > 0) { o.staggerT = Math.max(0, o.staggerT - dt); if (!(o.staggerT > 0) && !P.lying) o.dizzy = 0; }
  if (!it) return;
  it.x = d.x + Math.sin(d.heading) * NOSE; it.z = d.z + Math.cos(d.heading) * NOSE;
  if (it === C.lead) return;
  if (it === C.cloth) return clothTrail(it, d, A.uproar.wreck);
  if (it.kind === 'thing') return keepThing(game, P, it, A, dt);
  if (it === C.toy || it.hers) return;
  if (it.what === 'plant') soilStep(game, P, it);
  if (it.what === 'tp') return trail(game, P, C, A, d);
  if (!it.counted && !following(d) && Math.hypot(d.x - o.x, d.z - o.z) > A.keepReach) {
    it.keptT += dt;
    if (it.keptT >= A.keepFor) {
      it.counted = true; C.stolen++;
      P.ev.push('stole');
    }
  }
}

function keepThing(game, P, it, A, dt) {
  const d = game.dog;
  if (it.counted || following(d) || !inRect(d.x, d.z, P.chaos.parkRect)) return;
  if (it.from === COURT) return;
  const p = person(game, it.from);
  if (p && !p.gone && Math.hypot(p.x - d.x, p.z - d.z) <= A.uproar.keepReach + 1e-9) return;
  if ((it.keptT += dt) >= A.keepFor - 1e-9) { it.counted = true; P.ev.push('stole:' + it.from); }
}
const person = (game, id) => { for (let i = 0; i < game.cast.length; i++) if (game.cast[i].id === id) return game.cast[i]; return null; };

function clothTrail(it, d, W) {
  if (it.lx == null) { clothLaid(it, d, W, -1); return; }
  const N = it.pts.length;
  let dx = it.x - it.lx, dz = it.z - it.lz, l = Math.hypot(dx, dz);
  for (let k = 0; k < N && l >= W.clothEvery - 1e-9; k++) {
    const f = W.clothEvery / l, q = it.pts[it.n % N];
    it.lx += dx * f; it.lz += dz * f; q.x = it.lx; q.z = it.lz; it.n++;
    dx = it.x - it.lx; dz = it.z - it.lz; l = Math.hypot(dx, dz);
  }
  if (l >= W.clothEvery - 1e-9) { it.lx = it.x; it.lz = it.z; }
}
function clothLaid(it, d, W, way = 1) {
  const N = it.pts.length, hx = Math.sin(d.heading) * way, hz = Math.cos(d.heading) * way;
  it.x = d.x + Math.sin(d.heading) * NOSE; it.z = d.z + Math.cos(d.heading) * NOSE;
  for (let k = 0; k < N; k++) { const q = it.pts[k], m = (N - 1 - k) * W.clothEvery; q.x = it.x + hx * m; q.z = it.z + hz * m; }
  it.n = N; it.lx = it.x; it.lz = it.z;
}

function trail(game, P, C, A, d) {
  const T = C.tp;
  let brk = false;
  if (T.on !== P.carry.id) { T.on = P.carry.id; T.lx = d.x; T.lz = d.z; brk = true; }
  const step = Math.hypot(d.x - T.lx, d.z - T.lz);
  if (step < A.tpEvery && !brk) return;
  const q = T.pts[T.n % T.pts.length];
  q.x = d.x; q.z = d.z; q.brk = brk; T.n++; T.len += step; T.lx = d.x; T.lz = d.z;
  P.carry.len = (P.carry.len || 0) + step;
  const w = P.carry.wreck;
  if (w && !w.done && P.carry.len >= A.tpTrail && !following(d)) {
    w.done = true; C.wrecked++;
    P.ev.push('wrecked', 'tp');
  }
}

function wrecked(game, P, C, w, clean) {
  if (clean && w === C.couch) { P.ev.push('hop:couch'); return; }
  if (!w || w.done || w.what === 'food') return;
  if (w.what === 'wheelie' && !tipKerb(game)) return;
  if (w.what === 'parkbin') { tipPark(game, P, C, w); return; }
  w.done = true; C.wrecked++;
  P.ev.push('wreck:' + w.what);
  if (w.what === 'airer') { const s = C.items.find(q => q.id === 'sock'); if (s.state === 'hidden') s.state = 'lying'; }
  if (w.what === 'pot' || w.what === 'water') C.muddy = TUNE.asPeanut.muddyFor;
  if (w.what === 'couch' && grubbyOn(game) && !game.grubby.couch) { game.grubby.couch = true; P.ev.push('grubby:couch'); }
  if (w.what === 'sand' || w.what === 'garden') {
    const d = game.dog;
    w.x = d.x + Math.sin(d.heading) * NOSE; w.z = d.z + Math.cos(d.heading) * NOSE;
    P.holes.push([w.x, w.z]);
  }
}

const SPILL_STEP = 0.618034;
export function tipKerb(game) {
  if (!binsOut(game)) return false;
  const d = game.dog, T = TUNE.daily, B = T.bins, D = game.daily, S = B.spill;
  const gap = i => Math.hypot(d.x - B.kerb[i][0], d.z - B.kerb[i][1]);
  const i = gap(1) < gap(0) ? 1 : 0, [bx, bz] = B.kerb[i];
  D.tipped = i;
  D.spill = [];
  for (let n = 0; n < S; n++) {
    const a = B.heading + ((S > 1 ? n / (S - 1) : 0.5) - 0.5) * T.spillFan, r = B.spillR[0] + (B.spillR[1] - B.spillR[0]) * ((n * SPILL_STEP) % 1);
    D.spill.push({ x: bx + Math.sin(a) * r, z: bz + Math.cos(a) * r });
  }
  return true;
}

function tipPark(game, P, C, w) {
  const d = game.dog, b = game.parkBins[w.bin], K = TUNE.asPeanut.uproar.wreck;
  w.done = true;
  b.tipped = true; b.t = 0; b.dir = Math.atan2(b.x - d.x, b.z - d.z);
  const f = C.flood || (C.flood = { x: 0, z: 0, t: 0 });
  f.x = b.x + Math.sin(b.dir) * K.spillAt; f.z = b.z + Math.cos(b.dir) * K.spillAt; f.t = 0;
  flyTo(C.birds, f.x, f.z);
  P.ev.push('wreck:parkbin');
  parkWreck(game, P, 'bin:' + w.bin);
}
function binsNow(game, C, A, dt) {
  const B = game.parkBins, f = C.flood, b = C.birds, d = game.dog;
  for (const id in B) if (B[id].tipped) B[id].t += dt;
  if (!f) return;
  f.t += dt;
  if (!b.flying && Math.hypot(b.x - f.x, b.z - f.z) > A.uproar.wreck.flockOff && Math.hypot(d.x - f.x, d.z - f.z) > A.birdScare) flyTo(b, f.x, f.z);
}

function mudNow(game, C, A) {
  const m = C.mud, d = game.dog;
  if (m.w.done && game.uproar && Math.hypot(d.x - m.x, d.z - m.z) <= A.uproar.wreck.mudR + 1e-9) C.muddy = A.muddyFor;
}
function mudAt(game, P) {
  const C = P.chaos, d = game.dog, cast = game.cast;
  if (!game.parkChaosOn || !game.uproar || !(C.muddy > 0) || !inRect(d.x, d.z, C.parkRect)) return null;
  let best = null, bd = TUNE.asPeanut.uproar.wreck.jumpR + 1e-9;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (!onLadder(p) || p.kind === 'kid' || p.seated || p.muddy || p.downT > 0 || p.leaving || p.gone || !inRect(p.x, p.z, C.parkRect)) continue;
    const r = Math.hypot(p.x - d.x, p.z - d.z);
    if (r <= bd) { bd = r; best = p; }
  }
  return best;
}
export function mudContext(game, P) {
  const p = mudAt(game, P);
  if (!p) return null;
  P.chaosAt = p;
  return 'pMudJump';
}
function jumpUp(game, P) {
  const p = mudAt(game, P), d = game.dog;
  if (!p) return;
  d.mark = p; go(d, 'crash', game);
  muddied(game, P, p, true);
}
function muddied(game, P, p, stagger) {
  muddy(game, p, game.dog, stagger);
  P.ev.push('muddied:' + p.id);
  parkWreck(game, P, 'mud:' + p.id);
}

export function shakeContext(game, P) {
  const C = P.chaos, d = game.dog;
  if (!game.parkChaosOn || !game.uproar) return null;
  const bath = areaAt(game.world, d.x, d.z);
  if (!bath && !inRect(d.x, d.z, C.parkRect)) return null;
  if (C.wetCoat > 0) return 'pShake';
  if (bath) return !d.carry && lapAt(d.x, d.z) ? 'pDrink' : null;
  const b = tapBowl(game.lay);
  return b && !d.carry && Math.hypot(b[0] - d.x, b[1] - d.z) <= TUNE.parkwalk.tap.reach + 1e-9 ? 'pDrink' : null;
}
function drink(game, P) {
  if (shakeContext(game, P) !== 'pDrink') return;
  const d = game.dog, b = areaAt(game.world, d.x, d.z) ? lapAt(d.x, d.z) : tapBowl(game.lay);
  d.drinking = { x: b[0], z: b[1], secs: TUNE.asPeanut.uproar.wreck.drinkFor };
  go(d, 'pdrink', game);
  P.ev.push('drinking');
}
function shake(game, P) {
  if (shakeContext(game, P) !== 'pShake') return;
  const C = P.chaos, d = game.dog, K = TUNE.calls, W = TUNE.asPeanut.uproar.wreck, cast = game.cast, near = [];
  C.wetCoat = 0;
  cue(d, 'shake');
  P.ev.push('shook');
  for (let i = 0; game.fx && i < K.shakeDrops; i++) {
    const s = fxSlot(game.fx, 'wets'), a = i * 2 * Math.PI / K.shakeDrops + d.heading, r = K.shakeRing[i % 2];
    s.on = true; s.x = d.x + Math.sin(a) * r; s.z = d.z + Math.cos(a) * r; s.a = i; s.r = K.dropR; s.t = 0; s.lie = false;
  }
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i], r = Math.hypot(p.x - d.x, p.z - d.z);
    if (p.seated && !p.gone && inRect(p.x, p.z, C.parkRect) && r <= W.shakeR + 1e-9) near.push([r, p]);
  }
  near.sort((a, b) => a[0] - b[0]);
  const keys = [];
  for (const [, p] of near) {
    wetted(game, p);
    P.ev.push('wetted:' + p.id);
    const k = 'shake:' + (p.bench || p.id);
    if (!keys.includes(k)) { keys.push(k); parkWreck(game, P, k); }
  }
}

export function frisbeeNow(game, P, C, dt) {
  discNow(game, P, C, dt);
  discArms(game, C);
}
const ableTo = p => !p.robbed && !p.uproar && !p.leaving && !p.gone && !(p.downT > 0 || p.stunT > 0 || p.rubT > 0);
function discArms(game, C) {
  const F = game.frisbee, w = person(game, F.from), m = C.mate, B = TUNE.ballPlay, air = TUNE.asPeanut.uproar.wreck.throwAir;
  for (let i = 0; i < 2; i++) {
    const p = i ? m : w, q = i ? w : m;
    if (!p) continue;
    if (!F.play || F.state === 'off' || !q || p.goal || !ableTo(p)) { untoss(p); continue; }
    if (F.state === 'air') tossing(p, p.id === F.by ? 'throw' : 'catch', p.id === F.by ? B.wind + F.t : F.t, F);
    else if (p.id !== F.by) tossing(p, 'watch', 0, F);
    else if (F.w > 0) tossing(p, 'throw', F.w, q);
    else if (F.caught && F.t < air + B.settle) tossing(p, 'catch', F.t, F.t < air + 0.25 ? F : q);
    else tossing(p, 'hold', 0, q);
  }
}
export function armsHook(game, what) {
  const C = game.asPeanut ? game.asPeanut.chaos : game.morning && game.morning.crowd, [kind, s] = (what || '').split(':'), t = Number(s) || 0, B = TUNE.ballPlay, W = TUNE.asPeanut.uproar.wreck;
  if (!C) return;
  const on = (p, q) => Object.assign(p, { x: q.x, z: q.z, vx: 0, vz: 0, pace: 0, goal: null, line: null, path: null, spot: q, heading: Math.atan2(q.face[0] - q.x, q.face[1] - q.z), pose: 'stand', pause: false });
  if (kind === 'throw' && game.frisbee && C.mate) {
    const F = game.frisbee, w = person(game, F.from), m = C.mate, air = t - B.wind;
    if (!w || !game.cast.includes(m)) return;
    on(w, m.play); on(m, m.spot); w.frisbee = true; m.carry = null; w.carry = 'frisbee'; held(F, w);
    F.t = W.throwEvery - Math.max(0, B.wind - t); F.w = Math.min(t, B.wind);
    if (air >= 0) { discNow(game, NOMOUTH, C, 0); if (F.state === 'air') discNow(game, NOMOUTH, C, Math.min(air, W.throwAir)); if (air > W.throwAir) discNow(game, NOMOUTH, C, air - W.throwAir); }
  } else if (kind === 'hoop' && C.kids) {
    for (const k of C.kids) on(k, k.kick);
    const b = C.ball, k = C.kids[0];
    b.shot = null; atFeet(b, k); b.t = W.passEvery - B.gather + Math.min(t, B.gather) - 1e-6; b.g = Math.min(1, t / B.gather);
    if (t >= B.gather) for (let u = t - B.gather + 0.002; u > 0; u -= 0.05) kickNow(game, NOMOUTH, C, clockHours(game.day), Math.min(0.05, u));
  }
}
const NOMOUTH = { carry: null };
const HAND = [0, 0];
function discNow(game, P, C, dt) {
  const F = game.frisbee, W = TUNE.asPeanut.uproar.wreck, m = C.mate, w = person(game, F.from), d = game.dog;
  if (w && w.carry === 'frisbee' && !(F.state === 'held' && F.by === w.id)) {
    if (m.carry === 'frisbee') m.carry = null;
    held(F, w);
  }
  if (F.state === 'held') { const h = person(game, F.by); if (!h || h.carry !== 'frisbee') F.state = 'off'; }
  const s = F.state === 'off' ? lyingDisc(game, F.from) : null, wait = !!s && Math.hypot(s.x - d.x, s.z - d.z) <= LYING_REACH + 1e-9;
  if (s && !inRect(s.x, s.z, C.parkRect)) inside(s, C.parkRect);
  if (F.state === 'off' && !s && w && !w.carry && !w.iced && !w.gone && m.carry !== 'frisbee' && !(P.carry && P.carry.what === 'frisbee' && P.carry.from === F.from)) {
    w.carry = 'frisbee'; held(F, w);
  }
  const now = frisbeeAbout(game, m, F, s, wait);
  F.play = now === 'ready' || F.state === 'air';
  if (now === 'fetch' && !wait && !w.goal && !(w.downT > 0 || w.stunT > 0 || w.rubT > 0)) {
    const R = TUNE.asPeanut.uproar;
    F.fetchT += dt;
    if (Math.hypot(s.x - w.x, s.z - w.z) <= R.pickReach + 1e-9 || F.fetchT >= R.giveUp - 1e-9) { s.on = false; w.carry = 'frisbee'; held(F, w); }
  } else if (now !== 'fetch') F.fetchT = 0;
  if (now === 'gone' && F.state !== 'off' && !(F.state === 'held' && F.by === F.from)) {
    if (m.carry === 'frisbee') m.carry = null;
    if (w && !w.iced && !w.gone && !w.carry) { w.carry = 'frisbee'; held(F, w); } else F.state = 'off';
  }
  if (F.state === 'air') {
    const c = person(game, F.to), u = Math.min(1, (F.t += dt) / W.throwAir);
    if (c) { pointOf(c, person(game, F.by) || c, TUNE.ballPlay.take, HAND); F.x1 = HAND[0]; F.z1 = HAND[1]; }
    F.x = F.x0 + (F.x1 - F.x0) * u; F.z = F.z0 + (F.z1 - F.z0) * u; F.y = discY(u);
    if (F.t < W.throwAir - 1e-9) return;
    if (c && !c.gone && !(c.downT > 0) && !c.carry) { c.carry = 'frisbee'; F.state = 'held'; F.by = c.id; F.x = c.x; F.z = c.z; F.caught = true; F.w = 0; }
    else { layDrop(game, 'frisbee', F.from, F.x, F.z, 0); F.state = 'off'; }
    return;
  }
  if (F.state !== 'held') return;
  const h = person(game, F.by);
  F.t += dt; F.x = h.x; F.z = h.z; F.y = W.throwY;
  const due = F.t - (W.throwEvery - TUNE.ballPlay.wind);
  F.w = now === 'ready' && due > 0 ? Math.min(due, (F.w || 0) + dt) : 0;
  if (now !== 'ready' || F.t < W.throwEvery - 1e-9 || F.w < TUNE.ballPlay.wind - 1e-9) return;
  const c = person(game, h.id === F.from ? MATE : F.from);
  h.carry = null;
  pointOf(h, c, TUNE.ballPlay.leave, HAND);
  Object.assign(F, { state: 'air', by: h.id, to: c.id, t: 0, w: 0, x: HAND[0], z: HAND[1], x0: HAND[0], z0: HAND[1], x1: c.x, z1: c.z });
}
function lyingDisc(game, from) {
  const D = game.fx && game.fx.drops;
  for (let i = 0; D && i < D.length; i++) if (D[i].on && D[i].what === 'frisbee' && D[i].from === from) return D[i];
  return null;
}
function inside(s, r) {
  const e = TUNE.asPeanut.uproar.edge;
  s.x = Math.max(r[0] + e, Math.min(r[2] - e, s.x)); s.z = Math.max(r[1] + e, Math.min(r[3] - e, s.z));
}
function playing(game, p) { const F = game.frisbee; return !!F && !!F.play && (p.id === F.from || p.id === MATE); }
function held(F, p) { Object.assign(F, { state: 'held', by: p.id, t: 0, x: p.x, z: p.z, y: TUNE.asPeanut.uproar.wreck.throwY, fetchT: 0, w: 0, caught: false }); }

const ballInMouth = P => !!P.carry && P.carry.from === COURT;
const kicker = p => !p.gone && !p.leaving && !p.robbed && p.phase !== 'home' && !(p.downT > 0);
function atFeet(B, p) { B.by = p.id; B.to = null; B.t = 0; B.g = 0; B.fetchT = 0; B.vx = 0; B.vz = 0; }
function flight(B, K, dt) {
  const s = B.shot;
  if (s) {
    const u = Math.min(1, (s.t += dt) / K.for);
    B.x = s.x0 + (s.x1 - s.x0) * u; B.z = s.z0 + (s.z1 - s.z0) * u; B.vx = B.vz = 0;
    B.y = K.hands + (K.ring - K.hands) * u + K.up * 4 * u * (1 - u);
    if (u < 1) return;
    const a = s.made ? 0 : s.side * K.spread, v = s.made ? K.drop : K.rim;
    B.vx = Math.sin(a) * v; B.vz = Math.cos(a) * v; B.vy = s.made ? -1 : 1.2; B.shot = null;
  } else if (!B.by && !B.to && ((B.y || 0) > 0 || (B.vy || 0) > 0)) {
    B.vy = (B.vy || 0) - 9.8 * dt; B.y = (B.y || 0) + B.vy * dt;
    if (B.y <= 0) { B.y = 0; B.vy = B.vy < -1 ? -B.vy * 0.55 : 0; }
  } else if (!B.by) { B.y = 0; B.vy = 0; }
}
export function kickNow(game, P, C, hour, dt) {
  kicking(game, P, C, hour, dt);
  hoopArms(game, C, dt);
}
const RING = { x: 0, z: 0, y: 0 };
function hoopArms(game, C, dt) {
  const B = C.ball, G = TUNE.ballPlay, ring = B.ring || (B.ring = sceneryLayout(game.world).court.ring);
  RING.x = ring[0]; RING.z = ring[1]; RING.y = TUNE.asPeanut.uproar.wreck.hoops.ring;
  if (B.shooter) B.shotT += dt;
  for (let i = 0; i < C.kids.length; i++) {
    const k = C.kids[i];
    if (B.by === k.id && !(k.downT > 0 || k.stunT > 0 || k.rubT > 0)) { if (B.g > 0) tossing(k, 'shoot', B.g * G.gather, RING, B); else tossing(k, 'dribble', 0, RING, B); }
    else if (k.goal || k.phase !== 'play' || !ableTo(k)) untoss(k);
    else if (B.shooter === k.id && B.shotT < G.after) tossing(k, 'shoot', G.gather + B.shotT, B, B);
    else if (B.play) tossing(k, 'watch', 0, B);
    else untoss(k);
  }
}
const square = h => { const s = h.spot, f = s && s.face; if (!f || Math.hypot(h.vx, h.vz) > 0.05) return false; const a = h.heading - Math.atan2(f[0] - h.x, f[1] - h.z); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < TUNE.ballPlay.square; };
function kicking(game, P, C, hour, dt) {
  const B = C.ball, W = TUNE.asPeanut.uproar.wreck, R = TUNE.asPeanut.uproar, d = game.dog, kids = C.kids, mouth = ballInMouth(P);
  if (mouth) { B.by = null; B.to = null; B.shot = null; B.y = 0; B.vy = 0; }
  flight(B, W.hoops, dt);
  if (mouth && !P.carry.rob && !d.onLead) P.carry.rob = robKids(game, C, d);
  if (kickHours(kids, hour)) B.wentHome = false;
  if (B.by) {
    const h = person(game, B.by), homing = !!h && kids.pm === false && h.hourGone && h.leaving && !(h.downT > 0);
    if (homing) B.wentHome = true;
    else if (!h || !kicker(h)) B.by = null;
  }
  if (B.to) {
    const c = person(game, B.to);
    if (c && kicker(c) && Math.hypot(B.x - c.x, B.z - c.z) <= W.trapR + 1e-9) atFeet(B, c);
    else if (Math.hypot(B.vx, B.vz) <= 1e-3) B.to = null;
  }
  const loose = !mouth && !B.by && !B.to && !B.shot, wait = loose && Math.hypot(B.x - d.x, B.z - d.z) <= LYING_REACH + 1e-9;
  const now = kickabout(game, kids, B, hour, loose, wait, dt), f = kids.fetcher;
  B.play = (now === 'ready' && !!B.by) || !!B.to || !!B.shot;
  if (now === 'fetch' && !wait && !f.goal && !(f.stunT > 0 || f.rubT > 0)) {
    B.fetchT += dt;
    if ((Math.hypot(B.x - f.x, B.z - f.z) <= R.pickReach + 1e-9 && (B.y || 0) < 1) || B.fetchT >= R.giveUp - 1e-9) atFeet(B, f);
  } else if (now !== 'fetch') B.fetchT = 0;
  if (!B.by) return;
  const h = person(game, B.by);
  if (!h) { B.by = null; return; }
  B.t += dt;
  const G = TUNE.ballPlay, set = now === 'ready' && (B.g > 0 || (B.t >= W.passEvery - G.gather - 1e-9 && square(h)));
  B.g = set ? Math.min(1, (B.g || 0) + dt / G.gather) : Math.max(0, (B.g || 0) - 2 * dt / G.gather);
  const k = smooth(B.g / 0.4), up = smooth((B.g - 0.5) / 0.5), ahead = W.foot + (G.ahead - W.foot) * k;
  const low = W.hoops.dribble * smooth(B.t / 0.2) * Math.abs(Math.cos(B.t * W.hoops.beat * Math.PI));
  B.y = low + (G.chest + (W.hoops.hands - G.chest) * up - low) * k;
  B.x = h.x + Math.sin(h.heading) * ahead; B.z = h.z + Math.cos(h.heading) * ahead; B.vx = 0; B.vz = 0;
  if (B.t < W.passEvery - 1e-9 || now !== 'ready' || B.g < 1 - 1e-9) return;
  const [rx, rz] = B.ring || (B.ring = sceneryLayout(game.world).court.ring), n = B.n = (B.n || 0) + 1, roll = (((n * 2654435761 + game.date * 7) >>> 0) % 1000) / 1000;
  B.shot = { t: 0, x0: B.x, z0: B.z, x1: rx, z1: rz, made: roll < W.hoops.odds, side: roll * 7 % 2 - 1 };
  B.by = null; B.t = 0; B.g = 0; B.shooter = h.id; B.shotT = 0;
}
function ballReach(game, P, x, z) {
  if ((((P.chaos || {}).ball || {}).y || 0) > 1.2) return null;
  const C = P.chaos, B = C.ball;
  if (!C.kids || P.carry || game.dog.carry || (B === P.lastDrop && P.dropT > 0) || !C.kids.some(k => game.cast.includes(k) && !k.leaving)) return null;
  const r = Math.hypot(B.x - x, B.z - z) - LYING_REACH;
  return r <= 1e-9 ? r : null;
}
function grabBall(game, P) {
  const C = P.chaos, B = C.ball, d = game.dog;
  if (ballReach(game, P, d.x, d.z) === null) return;
  B.by = null; B.to = null; B.vx = 0; B.vz = 0;
  P.carry = { kind: 'thing', id: 'thing', what: 'ball', from: COURT, x: d.x, z: d.z, state: 'carried', keptT: 0, counted: false, hers: false,
    rob: !d.onLead && robKids(game, C, d) };
  P.ev.push('grabbed', 'grab:' + COURT, 'game:wrecked');
  parkWreck(game, P, 'game:court');
}
function robKids(game, C, d) {
  const kids = C.kids.filter(k => game.cast.includes(k) && !k.leaving && !k.gone), ids = kids.map(k => k.id);
  for (const k of kids) k.robbed = { what: 'ball', t: 0, lost: 0, said: false, glareT: 0, at: [d.x, d.z], g: null, from: COURT, with: ids };
  return kids.length > 0;
}
export function looseBall(game) {
  const P = game.asPeanut, C = P && P.chaos, B = C && C.ball;
  return C && C.kids && !ballInMouth(P) && !B.by && !B.to ? B : null;
}
export function ballDown(game, x, z) { const B = game.asPeanut.chaos.ball; B.x = x; B.z = z; B.vx = 0; B.vz = 0; B.by = null; B.to = null; }
export function ballBack(game) { const B = game.asPeanut.chaos.ball; ballDown(game, B.home[0], B.home[1]); }
export function ballTo(game, p) { atFeet(game.asPeanut.chaos.ball, p); }

function shredded(game, P, C) {
  const it = P.carry, d = game.dog;
  if (!it || it.what !== 'cushion') return;
  const w = it.wreck;
  if (w && !w.done) { w.done = true; w.x = d.x; w.z = d.z; C.wrecked++; C.shredded++; }
  P.ev.push('burst');
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + C.stuffN, x = d.x + Math.cos(a) * (0.25 + 0.12 * (i % 3)), z = d.z + Math.sin(a) * (0.25 + 0.12 * (i % 3));
    const s = keepIn(C.stuffing, x, z);
    s.x = x; s.z = z; s.on = true; C.stuffN++;
  }
  it.state = 'gone'; P.carry = null;
}

function buried(game, P, C) {
  const it = P.carry, d = game.dog;
  d.burying = false;
  if (!it) return;
  P.holes.push([it.x, it.z]);
  if (!it.counted) { it.counted = true; C.stolen++; }
  C.stolen++; C.buried++;
  it.state = 'buried'; P.carry = null;
}


function chase(game, P, C, A, dt) {
  const d = game.dog, sp = Math.hypot(d.vx, d.vz), s = game.steer;
  const fast = sp >= A.chaseSpeed && d.state === 'steer' && !!s && Math.hypot(s.x, s.z) > 0.5;
  for (let i = 0; i < C.chasers.length; i++) {
    const c = C.chasers[i];
    if (c.rest > 0) c.rest = Math.max(0, c.rest - dt);
    switch (c.what) {
      case 'birds': {
        const b = C.birds;
        if (b.flying) break;
        const r = Math.hypot(b.x - d.x, b.z - d.z);
        if (r <= A.birdScare * 0.5 || (fast && r <= A.birdScare && at(d, sp, b.x, b.z))) { flyOff(game, C, d, A); P.ev.push('scatter'); counted(game, P, C, c, fast, A); }
        break;
      }
      case 'cat': {
        const k = C.cat;
        if (!k.up) break;
        const r = Math.hypot(k.x - d.x, k.z - d.z);
        if (r <= A.catScare) { k.up = false; k.t = A.catAway; P.ev.push('hiss'); counted(game, P, C, c, fast, A); }
        break;
      }
      case 'lizard': {
        const L = C.lizard;
        if (!L.up) break;
        if (Math.hypot(L.x - d.x, L.z - d.z) <= A.lizardScare) { L.up = false; L.t = A.lizardAway; P.ev.push('hiss'); counted(game, P, C, c, fast, A); }
        break;
      }
      case 'walker': case 'jogger': case 'kid': {
        const p = c.p;
        if (!fast || p.downT > 0 || p.robbed || !game.cast.includes(p)) break;
        const r = Math.hypot(p.x - d.x, p.z - d.z);
        if (r > A.chaseReach || !at(d, sp, p.x, p.z) || c.rest > 0) break;
        if (c.what === 'kid') { p.jumps++; P.ev.push('giggle'); }
        else runOff(C, p, d, A);
        counted(game, P, C, c, true, A);
        break;
      }
      case 'ball': {
        const b = C.ball, r = Math.hypot(b.x - d.x, b.z - d.z);
        if ((b.y || 0) > 1.2) break;
        if (C.kids && ballInMouth(P)) break;
        if (fast && r <= KICK_REACH && c.rest <= 0) {
          const k = r || 1;
          b.vx = (b.x - d.x) / k * A.ballKick + d.vx * 0.3; b.vz = (b.z - d.z) / k * A.ballKick + d.vz * 0.3;
          if (C.kids) { b.by = null; b.to = null; }
          counted(game, P, C, c, true, A);
        }
        break;
      }
      case 'vacuum': {
        const v = game.vac;
        if (!v || !fast || c.rest > 0 || Math.hypot(v.x - d.x, v.z - d.z) > KICK_REACH) break;
        if (!game.on.vacuum) { game.on.vacuum = true; v.leg = 0; v.t = 0; v.back = false; }
        v.dash = A.vacDash; v.dashK = A.vacDashK;
        counted(game, P, C, c, true, A);
        break;
      }
      case 'leaves': {
        const lv = game.daily && game.daily.leaves;
        if (!fast || !lv || c.rest > 0) break;
        for (let j = 0; j < lv.length; j++) {
          if (Math.hypot(lv[j].x - d.x, lv[j].z - d.z) <= A.chaseReach && at(d, sp, lv[j].x, lv[j].z)) { counted(game, P, C, c, true, A); break; }
        }
        break;
      }
      case 'hose': {
        const w = game.spray;
        if (!game.on || !game.on.hose || !w || sp < A.chaseSpeed * 0.6 || c.rest > 0) break;
        if (segGap(w.x0, w.z0, w.x1, w.z1, d.x, d.z) > A.hoseReach) break;
        C.muddy = A.muddyFor;
        P.ev.push('splash');
        counted(game, P, C, c, true, A);
        break;
      }
    }
  }
}
function at(d, sp, x, z) {
  const dx = x - d.x, dz = z - d.z, r = Math.hypot(dx, dz);
  return r < 1e-6 || (d.vx * dx + d.vz * dz) / (r * sp) > 0.7;
}
function counted(game, P, C, c, fast, A) {
  if (!fast || c.rest > 0 || following(game.dog)) return;
  c.rest = A.chaseRest; C.chased++;
  if (!c.done) { c.done = true; }
  P.ev.push(CHASE[c.what]);
}
const CHASE = { birds: 'chase:birds', cat: 'chase:cat', ball: 'chase:ball', vacuum: 'chase:vacuum', walker: 'chase:walker', kid: 'chase:kid',
  hose: 'chase:hose', jogger: 'chase:jogger', lizard: 'chase:lizard', leaves: 'chase:leaves' };

function flyOff(game, C, d, A) {
  const b = C.birds, j = flockAt(game, C, d, A);
  if (j) { const t = aheadOf(j, A.birdFly); flyTo(b, t[0], t[1]); b.at = j; return; }
  let best = null, bd = -1;
  for (const s of b.spots) { const r = Math.hypot(s[0] - d.x, s[1] - d.z); if (r > bd) { bd = r; best = s; } }
  if (!best || bd < A.birdAway) best = [b.x + (b.x - d.x) * 3, b.z + (b.z - d.z) * 3];
  b.flying = true; b.t = 0; b.fx = b.x; b.fz = b.z; b.tx = best[0]; b.tz = best[1]; b.at = null;
}
function flyTo(b, x, z) { b.flying = true; b.t = 0; b.fx = b.x; b.fz = b.z; b.tx = x; b.tz = z; b.at = null; }
function flockAt(game, C, d, A) {
  if (!game.parkChaosOn || !game.uproar || C.flood || !inRect(d.x, d.z, C.parkRect)) return null;
  const b = C.birds, p = game.cast.find(q => q.id === 'jogger');
  if (!p || p.downT > 0 || p.leaving || !onLadder(p) || !inRect(p.x, p.z, C.parkRect)) return null;
  return Math.hypot(p.x - b.x, p.z - b.z) <= A.uproar.wreck.flockR ? p : null;
}
function aheadOf(p, secs) {
  const g = p.goal;
  if (g) {
    const dx = g.x - p.x, dz = g.z - p.z, r = Math.hypot(dx, dz), s = (g.speed || TUNE.people.walk) * secs, k = r > 1e-6 ? Math.min(s, r) / r : 0;
    return [p.x + dx * k, p.z + dz * k];
  }
  const line = p.line;
  let x = p.x, z = p.z, s = (p.speed || TUNE.people.walk) * secs, leg = p.leg, dir = p.dir;
  for (let n = 0; line && line.length > 1 && n < line.length * 2; n++) {
    const tx = line[leg][0], tz = line[leg][1], r = Math.hypot(tx - x, tz - z);
    if (r >= s) return [x + (tx - x) / r * s, z + (tz - z) / r * s];
    s -= r; x = tx; z = tz;
    if (leg + dir < 0 || leg + dir >= line.length) dir = -dir;
    leg += dir;
  }
  return [x, z];
}
function flockHit(game, b, A) {
  const p = b.at, C = game.asPeanut.chaos, d = game.dog;
  if (!game.uproar || !game.cast.includes(p) || p.downT > 0 || !inRect(d.x, d.z, C.parkRect)) { b.at = null; return; }
  const R = A.uproar.wreck.hitR;
  for (let i = 0; i < b.each.length; i++) {
    const e = b.each[i], x = b.x + e.dx, z = b.z + e.dz;
    if (Math.hypot(x - p.x, z - p.z) > R) continue;
    b.at = null;
    if (knockFlat(game, p, { x, z }) !== 'flat') return;
    game.asPeanut.ev.push('flock:hit');
    parkWreck(game, game.asPeanut, 'flock:jogger');
    return;
  }
}
function runOff(C, p, d, A) {
  const v = Math.max(A.fleeSpeed, (p.speed || 0) * A.fleeRunK), k = Math.hypot(p.x - d.x, p.z - d.z) || 1, far = v * A.fleeFor;
  p.goal = { x: p.x + (p.x - d.x) / k * far, z: p.z + (p.z - d.z) / k * far, speed: v, stop: 0, face: null, flee: true };
  p.fleeT = A.fleeFor;
  if (!C.fleeing.includes(p)) C.fleeing.push(p);
}

function flee(game, C, A, dt) {
  const b = C.birds;
  if (b.flying) {
    if (b.at) { const t = aheadOf(b.at, Math.max(0, A.birdFly - b.t)); b.tx = t[0]; b.tz = t[1]; }
    b.t += dt;
    const k = Math.min(1, b.t / A.birdFly);
    b.x = b.fx + (b.tx - b.fx) * k; b.z = b.fz + (b.tz - b.fz) * k;
    for (let i = 0; i < b.each.length; i++) b.each[i].y = Math.sin(k * Math.PI) * (2.4 + 0.3 * i) + (k < 1 ? 0.2 : 0);
    if (b.at) flockHit(game, b, A);
    if (k >= 1) { b.flying = false; b.at = null; for (let i = 0; i < b.each.length; i++) b.each[i].y = 0; }
  }
  const L = C.lizard;
  if (!L.up && (L.t -= dt) <= 0) { L.i = (L.i + 1) % L.spots.length; L.x = L.spots[L.i][0]; L.z = L.spots[L.i][1]; L.up = true; }
  const cat = C.cat;
  if (!cat.up) { cat.t -= dt; cat.y = Math.max(0, cat.y - 4 * dt); if (cat.t <= 0) { cat.up = true; cat.y = neighbourLayout(game.world).perch[1]; } }
  for (let i = C.fleeing.length - 1; i >= 0; i--) {
    const p = C.fleeing[i];
    if ((p.fleeT -= dt) > 0 && p.goal && p.goal.flee) continue;
    if (p.goal && p.goal.flee) p.goal = null;
    C.fleeing.splice(i, 1);
  }
  rollBall(C.ball, C, dt);
  const v = game.vac;
  if (v && v.dash > 0) v.dash = Math.max(0, v.dash - dt);
}

export function rollBall(ball, C, dt) {
  const sp = Math.hypot(ball.vx, ball.vz);
  if (sp > 1e-3) {
    const k = Math.max(0, sp - TUNE.asPeanut.ballDrag * dt) / sp, c = C.kids && !inRect(ball.x, ball.z, ball.court) ? C.parkRect : ball.court;
    ball.vx *= k; ball.vz *= k;
    ball.x += ball.vx * dt; ball.z += ball.vz * dt;
    if (ball.x < c[0] + COURT_EDGE) { ball.x = c[0] + COURT_EDGE; ball.vx = Math.abs(ball.vx); }
    if (ball.x > c[2] - COURT_EDGE) { ball.x = c[2] - COURT_EDGE; ball.vx = -Math.abs(ball.vx); }
    if (ball.z < c[1] + COURT_EDGE) { ball.z = c[1] + COURT_EDGE; ball.vz = Math.abs(ball.vz); }
    if (ball.z > c[3] - COURT_EDGE) { ball.z = c[3] - COURT_EDGE; ball.vz = -Math.abs(ball.vz); }
  } else { ball.vx = 0; ball.vz = 0; }
}
export function segGap(x0, z0, x1, z1, x, z) {
  const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz;
  const t = l > 1e-9 ? Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l)) : 0;
  return Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t));
}


export function chaosContext(game, P) {
  const C = P.chaos, d = game.dog, x = d.x, z = d.z, A = TUNE.asPeanut, it = P.carry;
  P.chaosAt = null;
  if (it) {
    if (it === C.lead) return null;
    if (it.kind === 'thing') return null;
    if (it.what === 'sandwich' || it.what === 'food' || it.eat) return 'pChew';
    if (it.what === 'box') return 'pChew';
    if (it.what !== 'tp' && it !== C.toy && sandFor(game, P, x, z)) return 'pDig';
    if ((it.what === 'shoe' && !it.chewed) || it.what === 'cushion') return 'pChew';
    return null;
  }
  if (C.muddy > 0 || P.sandy > 0 || grubbyOn(game)) {
    const w = C.couch;
    if (!w.done && rectGap(w.rect, x, z) <= A.grabReach) { P.chaosAt = w; return 'pHop'; }
  }
  let near = null, nd = 0;
  for (let i = 0; i < C.items.length && !d.carry; i++) {
    const q = C.items[i];
    if (q.what === 'tp' || q.what === 'food' || (q.state !== 'home' && q.state !== 'lying' && q.state !== 'table') ||
      (q === P.lastDrop && P.dropT > 0) || (q === C.cloth && q.state === 'table') || (q === C.lead && !leadOpen(game, P))) continue;
    const r = q.state === 'home' && q.rect ? rectGap(q.rect, x, z) - A.shoeReach : Math.hypot(q.x - x, q.z - z) - q.reach;
    if (r <= nd && (!game.parkChaosOn || los(x, z, q.x, q.z, game.leadRects))) { nd = r; near = q; }
  }
  const bn = ballReach(game, P, x, z);
  if (bn !== null && bn <= nd) { nd = bn; near = C.ball; }
  const sn = snatchOn(game, P, d) ? snatchAt(game, P, C, x, z, nd) : null;
  if (sn) near = sn;
  if (near) { P.chaosAt = near; return 'pGrab'; }
  if (clothReach(game, P, x, z) !== null) { P.chaosAt = C.cloth; return 'pPull'; }
  for (let i = 0; i < C.wrecks.length; i++) {
    const w = C.wrecks[i];
    if (!w.rect || (w.done && w.what !== 'tp') || w.what === 'couch') continue;
    if (d.onLead && w.place !== 'park' && w.place !== 'street') continue;
    if (w.what === 'wheelie' && !binsOut(game)) continue;
    if (w.what === 'doona' && game.owner.inBed) continue;
    if (w.what === 'parkbin' && sniffFirst(game, P, w, x, z)) continue;
    if (rectGap(w.rect, x, z) > A.grabReach) continue;
    if (w.what === 'tp') {
      const roll = w.roll;
      if (roll.state !== 'hidden' || w.done || d.carry) continue;
      P.chaosAt = roll; return 'pUnroll';
    }
    P.chaosAt = w;
    return WRECK_KEY[w.what] || 'pDigPot';
  }
  return null;
}

function sniffFirst(game, P, w, x, z) {
  const walk = game.walk, spots = game.spots || [];
  for (let i = 0; walk && i < spots.length; i++) {
    const s = spots[i];
    if (s.id === w.sniff) return !walk.spotsDone.has(s.id) && Math.hypot(s.x - x, s.z - z) <= TUNE.parkwalk.sniffReach + 1e-9 && walkContext(game, P) === 'pSniff';
  }
  return false;
}
const snatchOn = (game, P, d) => !!(game.parkChaosOn && game.uproar) && !P.carry && !d.carry && !d.onLead && inRect(d.x, d.z, P.chaos.parkRect);
export function snatchContext(game, P) {
  const d = game.dog;
  if (!snatchOn(game, P, d) || !snatchAt(game, P, P.chaos, d.x, d.z, 0)) return null;
  P.chaosAt = P.chaos.snatch;
  return 'pGrab';
}
function snatchAt(game, P, C, x, z, nd) {
  const S = C.snatch, cast = game.cast, D = game.fx && game.fx.drops, reach = TUNE.asPeanut.uproar.grabHand, F = game.frisbee;
  let best = nd, found = false;
  S.p = null; S.s = null; S.air = null;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (!THINGS.has(p.carry) || !(onLadder(p) || p.seat) || p.kind === 'kid' || (p.seated && !p.seat) || p.leaving || p.gone || p.downT > 0 || !inRect(p.x, p.z, C.parkRect)) continue;
    const r = Math.hypot(p.x - x, p.z - z) - reach;
    if (r <= best) { best = r; S.p = p; S.s = null; found = true; }
  }
  for (let i = 0; D && i < D.length; i++) {
    const s = D[i];
    if (!s.on || !s.from || !THINGS.has(s.what) || (s === P.lastDrop && P.dropT > 0) || !inRect(s.x, s.z, C.parkRect)) continue;
    const r = Math.hypot(s.x - x, s.z - z) - LYING_REACH;
    if (r <= best) { best = r; S.s = s; S.p = null; found = true; }
  }
  if (F && F.state === 'air' && Math.hypot(F.x - x, F.z - z) - TUNE.asPeanut.uproar.wreck.airReach <= best && runningAt(game, game.dog, F.x, F.z)) {
    S.air = F; S.p = null; S.s = null; found = true;
  }
  return found ? S : null;
}
function runningAt(game, d, x, z) {
  const sp = Math.hypot(d.vx, d.vz), s = game.steer;
  return sp >= TUNE.asPeanut.chaseSpeed && d.state === 'steer' && !!s && Math.hypot(s.x, s.z) > 0.5 && at(d, sp, x, z);
}
function snatch(game, P, q) {
  const p = q.p, s = q.s, d = game.dog;
  let what, from, kept = false, caught = false;
  if (p) { if (!p.carry) return; what = p.carry; from = p.lent || p.id; caught = what === 'frisbee' && playing(game, p); p.carry = null; if (p.seat && p.seated) standUp(game, p); }
  else if (s && s.on) { what = s.what; from = s.from; kept = !!s.kept; s.on = false; }
  else if (q.air && q.air.state === 'air') { what = 'frisbee'; from = q.air.from; q.air.state = 'off'; caught = true; }
  else return;
  P.carry = { kind: 'thing', id: 'thing', what, from, x: d.x, z: d.z, state: 'carried', keptT: 0, counted: kept, hers: false };
  const o = person(game, from);
  if (o && !o.leaving && !o.gone) o.robbed = { what, t: 0, lost: 0, said: false, glareT: 0, at: [d.x, d.z], g: null };
  P.ev.push('grabbed', 'grab:' + from);
  if (caught && !p) P.ev.push('frisbee:caught');
  if (caught) parkWreck(game, P, 'game:frisbee');
}

function clothReach(game, P, x, z) {
  const C = P.chaos, it = C.cloth, pic = game.picnic;
  if (!it || it.state !== 'table' || !game.uproar || P.carry || game.dog.carry || !pic || !pic.in || pic.cloth !== 'table' || !inRect(x, z, C.parkRect)) return null;
  const r = tableGap(game, x, z) - TUNE.asPeanut.uproar.wreck.pullR;
  return r <= 1e-9 ? r : null;
}
function pull(game, P, it) {
  const d = game.dog;
  if (clothReach(game, P, d.x, d.z) === null) return;
  pulled(game, P, it);
  P.ev.push('picnic:pulled');
  parkWreck(game, P, 'picnic');
}
function pulled(game, P, it) {
  const d = game.dog;
  take(game, P, it);
  it.counted = true;
  clothLaid(it, d, TUNE.asPeanut.uproar.wreck);
  clothPulled(game, d.x, d.z);
}
export function clothBack(game) {
  const P = game.asPeanut, it = P && P.chaos.cloth;
  if (!it) return;
  if (P.carry === it) P.carry = null;
  it.state = 'hidden'; it.n = 0;
  if (game.picnic) game.picnic.cloth = 'table';
}

const WRECK_KEY = { bin: 'pTip', airer: 'pPull', pot: 'pDigPot', water: 'pSplash', sand: 'pDigSand', garden: 'pDigSand',
  nuts: 'pScatter', doona: 'pDoona', basket: 'pTipBasket', flyers: 'pShred', wheelie: 'pTip', parkbin: 'pTip', tiles: 'pKnock' };
const WRECKING = new Set(['pTip', 'pPull', 'pDigPot', 'pHop', 'pSplash', 'pDigSand', 'pScatter', 'pDoona', 'pTipBasket', 'pShred', 'pKnock']);

export function chaosAct(game, P, key) {
  const d = game.dog, C = P.chaos, A = TUNE.asPeanut, q = P.chaosAt;
  switch (key) {
    case 'pGrab': case 'pUnroll':
      if (!q || d.carry || P.carry) return;
      if (q === C.snatch) return snatch(game, P, q);
      if (q.mail) return grabMail(game, P, q);
      if (q === C.ball) return grabBall(game, P);
      if (q === C.lead) return takeLead(game, P);
      if (q.what === 'sandwich') return raid(game, P, q);
      take(game, P, q);
      P.ev.push('grabbed');
      if (key === 'pUnroll') C.tp.on = null;
      return;
    case 'pDrop': drop(game, P); return;
    case 'pPull': if (q && q === C.cloth) { pull(game, P, q); return; } break;
    case 'pMudJump': jumpUp(game, P); return;
    case 'pDrink': drink(game, P); return;
    case 'pShake': shake(game, P); return;
    case 'pChew': if (P.carry && (P.carry.what === 'sandwich' || P.carry.what === 'food' || P.carry.eat)) ate(game, P); return;
  }
  if (!WRECKING.has(key) || !q) return;
  d.wrecking = { secs: A.wreckFor[q.what] || 2, x: q.x, z: q.z, target: q,
    clean: q === C.couch && (q.done || !(C.muddy > 0 || P.sandy > 0 || grubbyOn(game))) };
  if (q.rect && (q.what === 'sand' || q.what === 'garden')) { d.wrecking.x = d.x + Math.sin(d.heading); d.wrecking.z = d.z + Math.cos(d.heading); }
  go(d, 'wreck', game);
}
export function take(game, P, q) {
  q.state = 'carried'; q.keptT = 0; q.lx = null; P.carry = q;
  if (q.id === 'fenceToy' && game.nextDoor) game.nextDoor.toy.state = 'hers';
  if (q.what === 'parcel') { game.parcel = null; P.chaos.parcelCheck = null; }
}

function raid(game, P, q) {
  const pic = game.picnic;
  if (!pic || !pic.in || !((q.state === 'table' && pic.sandwich === 'table') || (q.state === 'lying' && pic.sandwich === 'ground'))) return;
  take(game, P, q);
  q.counted = true;
  pic.sandwich = 'mouth'; pic.raided = true;
  P.ev.push('grabbed', 'picnic:raid');
  familySays(game, 2);
  pic.owe = 3;
  return 'picnic';
}
function ate(game, P) {
  const e = P.carry.far ? 'dodgy:ate' : P.carry.what === 'food' ? 'bench:ate' : 'picnic:ate';
  binned(game, P.carry);
  P.carry = null;
  go(game.dog, 'munch', game);
  P.ev.push(e);
}
export function binned(game, it) {
  it.state = 'gone';
  if (it.what === 'sandwich' && game.picnic) game.picnic.sandwich = 'gone';
}
export function loseSandwich(game, P) {
  const it = P.carry;
  if (!it || it.what !== 'sandwich') return false;
  binned(game, it);
  P.carry = null;
  return true;
}

export function toyNear(game, P) {
  const t = P.chaos.toy, d = game.dog;
  return (t.state === 'home' || t.state === 'lying') && !(t === P.lastDrop && P.dropT > 0) && Math.hypot(t.x - d.x, t.z - d.z) <= t.reach;
}
export function takeToy(game, P) { take(game, P, P.chaos.toy); }

export function drop(game, P) {
  const it = P.carry;
  if (!it) return;
  if (it === P.chaos.lead) {
    const who = leadAtFeet(game, P);
    it.state = 'lying'; it.fresh = true; P.carry = null; P.lastDrop = it; P.ev.push('dropped');
    if (who === 'helper') leadNotMe(game, P);
    return;
  }
  if (it.kind === 'thing') {
    const d = game.dog, r = P.chaos.parkRect, e = TUNE.asPeanut.uproar.edge, inside = inRect(d.x, d.z, r) || it.from === COURT || it.from === PICNIC;
    const x = inside ? Math.max(r[0] + e, Math.min(r[2] - e, it.x)) : it.x, z = inside ? Math.max(r[1] + e, Math.min(r[3] - e, it.z)) : it.z;
    if (it.from === COURT) { ballDown(game, x, z); P.lastDrop = P.chaos.ball; }
    else if (it.from === PICNIC) { it.state = 'lying'; it.x = x; it.z = z; P.lastDrop = it; }
    else P.lastDrop = layDrop(game, it.what, it.from, x, z, d.heading, it.counted);
    P.carry = null; P.ev.push('dropped'); return;
  }
  if (it.what === 'sandwich') { loseSandwich(game, P); P.ev.push('dropped'); return; }
  if (it.what === 'food') { binned(game, it); P.carry = null; P.ev.push('dropped'); return; }
  if (stashDrop(game, P, it)) return;
  it.state = 'lying'; P.carry = null; P.lastDrop = it;
  if (it.what === 'tp') it.reach = LYING_REACH;
  if (it.what === 'parcel') { game.parcel = { x: it.x, z: it.z }; P.chaos.parcelCheck = game.parcel; }
  P.ev.push('dropped');
}

export function ownerTakes(game, P) {
  const it = P.carry;
  if (!it || it.hers) return false;
  if (it === P.chaos.lead) { leadToHim(game); P.ev.push('taken'); return true; }
  if (it.kind === 'thing') { giveBack(game, P); P.ev.push('taken'); return true; }
  if (loseSandwich(game, P)) { P.ev.push('taken'); return true; }
  P.carry = null;
  if (it.what === 'food') binned(game, it);
  else putBack(game, it);
  P.ev.push('taken');
  return true;
}
export function putBack(game, it) {
  const P = game.asPeanut;
  it.x = it.home[0]; it.z = it.home[1];
  if (it.far) { farBack(it); return; }
  it.state = it.what === 'tp' ? 'gone' : it.what === 'sock' || it.what === 'parcel' || it.what === 'box' ? 'lying' : 'home';
  if (it.what === 'parcel') { game.parcel = { x: it.x, z: it.z }; if (P) P.chaos.parcelCheck = game.parcel; }
  const S = P && P.schemes && P.schemes.stash, i = S ? S.indexOf(it) : -1;
  if (i >= 0) S.splice(i, 1);
}


export function onGreen(game, x, z) {
  if (onLawn(game, x, z)) return true;
  const C = game.asPeanut && game.asPeanut.chaos;
  if (!C) return false;
  if (z > C.kerb && z < C.foot && x > -20 && x < 35 && !(x > C.drive[0] && x < C.drive[2])) {
    for (let i = 0; i < C.vergeBeds.length; i++) if (inRect(x, z, C.vergeBeds[i])) return false;
    return true;
  }
  if (inRect(x, z, C.yard) && x > C.door.cx + TUNE.asPeanut.digPath && z < C.door.cz - 0.3) return true;
  return inRect(x, z, C.turf[0]) || inRect(x, z, C.turf[1]);
}

export function sandFor(game, P, x, z) {
  const C = P.chaos;
  return inRect(x, z, C.yard) && x < C.door.cx - TUNE.asPeanut.digPath && z < C.door.cz - 0.3 || inRect(x, z, C.garden) || inRect(x, z, C.pit) ||
    C.wrecks.some(w => w.what === 'sand' && w.place === 'street' && inRect(x, z, w.rect));
}

const NO_MARK = new Set(['tp', 'lead']), noMark = q => !!q.far || NO_MARK.has(q.what);
export const chaosMarkCount = C => C.items.length - C.items.filter(noMark).length +
  C.wrecks.length - C.wrecks.filter(w => w.what === 'cushion').length + C.chasers.length;
export function chaosMark(game, P, i, out) {
  const C = P.chaos;
  out.on = false;
  let k = i;
  for (let j = 0; j < C.items.length; j++) {
    const q = C.items[j];
    if (noMark(q)) continue;
    if (k-- > 0) continue;
    out.x = q.x; out.z = q.z;
    out.on = (q.state === 'home' || q.state === 'lying' || q.state === 'table') && (!q.counted || (!!q.wreck && !q.wreck.done));
    return out;
  }
  for (let j = 0; j < C.wrecks.length; j++) {
    const w = C.wrecks[j];
    if (w.what === 'cushion') continue;
    if (k-- > 0) continue;
    out.x = w.x; out.z = w.z;
    out.on = !w.done && (w.what !== 'tp' || w.roll.state === 'hidden') && (w.what !== 'couch' || C.muddy > 0 || P.sandy > 0 || grubbyOn(game)) && (w.what !== 'wheelie' || binsOut(game));
    return out;
  }
  const c = C.chasers[k];
  if (!c) return out;
  const v = game.vac;
  switch (c.what) {
    case 'birds': out.x = C.birds.x; out.z = C.birds.z; out.on = !C.birds.flying; break;
    case 'cat': out.x = C.cat.x; out.z = C.cat.z - 0.6; out.on = C.cat.up; break;
    case 'lizard': out.x = C.lizard.x; out.z = C.lizard.z; out.on = C.lizard.up; break;
    case 'leaves': {
      const lv = game.daily && game.daily.leaves;
      out.on = !!lv && lv.length > 0;
      if (out.on) {
        let b = lv[0], bd = Infinity;
        for (let j = 0; j < lv.length; j++) { const r = Math.hypot(lv[j].x - game.dog.x, lv[j].z - game.dog.z); if (r < bd) { bd = r; b = lv[j]; } }
        out.x = b.x; out.z = b.z;
      }
      break;
    }
    case 'ball': out.x = C.ball.x; out.z = C.ball.z; out.on = true; break;
    case 'vacuum': out.on = !!v; if (v) { out.x = v.x; out.z = v.z; } break;
    case 'hose': out.on = !!(game.on && game.on.hose && game.spray); if (out.on) { out.x = game.spray.x1; out.z = game.spray.z1; } break;
    default: out.x = c.p.x; out.z = c.p.z; out.on = !(c.p.downT > 0) && game.cast.includes(c.p);
  }
  if (c.rest > 0) out.on = false;
  return out;
}

export function chaosScore(P) {
  const C = P.chaos, stolen = C.stolen + (P.park ? P.park.stolen : 0);
  const wrecked = C.wrecked + (P.park ? P.park.wrecked : 0);
  const done = id => { const w = C.wrecks.find(q => q.id === id); return !!w && w.done; };
  return { stolen, wrecked, chased: C.chased, buried: C.buried, shredded: C.shredded, boxed: C.boxed, dodged: C.dodged, stashed: C.stashed, given: C.given, nips: C.nips,
    total: stolen + wrecked + C.chased + C.dodged + C.given + C.nips,
    doona: done('doona'), splashed: done('water') };
}

function say(game, text) { game.msg.text = text; game.msg.left = 2.5; }

export function chaosHooks(game, params) {
  const P = game.asPeanut, C = P.chaos, id = params.get('carry');
  const it = id && C.items.find(q => q.id === id), flock = (params.get('flock') || '').split(',').map(Number);
  if (flock.length === 2 && flock.every(Number.isFinite)) { C.birds.x = game.dog.x + flock[0]; C.birds.z = game.dog.z + flock[1]; }
  if (it) { if (it.what === 'tp') C.tp.on = null; if (it === C.lead) takeLead(game, P); else if (it === C.cloth) { if (game.picnic && game.picnic.in && game.picnic.cloth === 'table') pulled(game, P, it); } else take(game, P, it); }
  const hp = (params.get('helperat') || '').split(',').map(Number);
  if (game.helper && hp.length === 2 && hp.every(Number.isFinite)) { game.helper.phase = 'up'; Object.assign(game.helper.p, { x: hp[0], z: hp[1], vx: 0, vz: 0, inBed: false }); }
  if (params.get('badges') === '1') {
    P.done.morning[0] = true; P.done.walk[2] = true; P.done.park[1] = true; P.bigs.kid = 1; P.bigs.ripped = 1;
  }
  if (params.get('mess') !== '1') return;
  for (const w of C.wrecks) {
    if (w.what === 'tp' && w.id !== 'tpEns') continue;
    if (w.done || w.what === 'parkbin' || w.id.startsWith('far')) continue;
    if (w.what === 'wheelie' && !tipKerb(game)) continue;
    w.done = true; C.wrecked++;
    if (w.what === 'cushion') {
      C.items.find(q => q.id === w.id).state = 'gone';
      for (let i = 0; i < 5; i++) { const a = i * 1.26, x = w.x + Math.cos(a) * 0.4, z = w.z - 0.9 + Math.sin(a) * 0.3, s = keepIn(C.stuffing, x, z); C.stuffN++; s.x = x; s.z = z; s.on = true; }
    }
  }
  C.items.find(q => q.id === 'sock').state = 'lying';
  const hall = [[3.3, 6.4], [3.6, 6.9], [4.2, 7.6], [4.6, 8.4], [5.0, 9.2], [5.3, 10.0], [5.5, 10.6]];
  for (let i = 0; i < hall.length; i++) { const q = C.tp.pts[C.tp.n++]; q.x = hall[i][0]; q.z = hall[i][1]; q.brk = i === 0; }
}
