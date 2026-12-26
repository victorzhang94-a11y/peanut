import { TUNE } from './tune.js?v=dc17f8a';
import { overlay } from './lang.js?v=dc17f8a';
import * as ZH from './zh/hints.js?v=dc17f8a';
import { needOver, outWithHer } from './ownerneeds.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { handsFull, foodNext, foodDue } from './feeding.js?v=dc17f8a';
import { lostBlocks, lostAt } from './lostthings.js?v=dc17f8a';
import { bowlNext, stepNext, KINDS as JOB_KINDS } from './jobs.js?v=dc17f8a';
import { lunchAt } from './cook.js?v=dc17f8a';
import { nextBox } from './nextparcel.js?v=dc17f8a';
import { wantSpot as ownerSpot } from './peanut/wants.js?v=dc17f8a';
import { wantSpot as herSpot } from './peanutwants.js?v=dc17f8a';
import { createSpeech, stepSpeech, speechLine, hearer, nag, textable } from './speech.js?v=dc17f8a';
import { createHerMischief, stepHerMischief, stepHerAhead, stepHerChain, stepHerOut, stepHerUrge, stepOwnerLines, lessonShown, MISCHIEF_ICONS } from './herhints.js?v=dc17f8a';
import { createLoop, stepLoopPick, loopBubble, loopHeld, reachedAt, onLeadReach } from './herloop.js?v=dc17f8a';
import { couchFront } from './owner.js?v=dc17f8a';
import { createRoasts, stepRoasts } from './roasts.js?v=dc17f8a';
import { said, noisy } from './quiet.js?v=dc17f8a';
import { NAG, NAG_MORE } from './ownerwords.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { backWant, backDoor } from './peanut/backdoor.js?v=dc17f8a';
import { inRect } from './geom.js?v=dc17f8a';
import { sayable, words } from './withher.js?v=dc17f8a';

export const HINTS_EN = {
  getUp: "Time to get up. Peanut's been awake since 5 am.",
  letOut: 'Let her out of her crate.',
  backOut: 'Let her out the back.',
  backIn: "She's at the back door. Let her in.",
  treats: "Grab some treats first. The jar's on the dining table.",
  choice: "Breakfast first, or straight out for a walk? She'll vote for both.",
  park: 'She wants her walk. Same every morning.',
};
export const HINTS = overlay(HINTS_EN, ZH.HINTS);
words('HINTS', HINTS_EN, HINTS);
export const HANDS_EN = {
  bowlSink: 'Rinse it at the laundry sink.',
  bowlKitchen: 'Rinse it at the kitchen sink.',
  bowlBack: 'Back on her mat.',
  foodFill: 'To the biscuit tub.',
  foodDown: 'Down where she eats.',
  washLine: 'Hang it on the line.',
  washBack: 'Back on the washer.',
  mudMop: 'Now the mess.',
  mudRinse: 'Rinse it at the tap.',
  mudBack: 'Mop back on the wall.',
  chewSweep: 'To what she chewed.',
  chewEmpty: 'Into the kitchen bin.',
  chewBack: 'Hang the dustpan back.',
  binOut: 'Out to the kerb.',
  binIn: 'Back to its spot.',
  lunchBench: 'Onto the bench to chop.',
  lunchStove: 'Heat it on the stove.',
  lunchTable: 'To the table. Lunch!',
  box: 'Beat her to the parcel.',
};
export const HANDS = overlay(HANDS_EN, ZH.HANDS);
words('HANDS', HANDS_EN, HANDS);
export const TEACH_EN = { friend: "They're getting on. Sit her, then let her off?",
  parkOff: "Lead off? She's dying for a run." };
export const TEACH = overlay(TEACH_EN, ZH.TEACH);
words('TEACH', TEACH_EN, TEACH);
const TEACH_ICONS = { friend: '🐕', parkOff: '🦮' };
export const NUDGE_EN = { want: 'The day\'s slipping by. She wants something.', job: 'The day\'s slipping by. There\'s a job to do.',
  walk: 'The day\'s slipping by. A walk, maybe?' };
export const NUDGE = overlay(NUDGE_EN, ZH.NUDGE);
words('NUDGE', NUDGE_EN, NUDGE);
export const MARKS = { treats: '🦴', letOut: '🐕', backOut: '🚪', backIn: '🚪', breakfast: '🥣', walk: '🦮', park: '🌳', meeting: '💻', call: '📞', hands: '🤲', box: '📦', keys: '🔑' };
export const ICONS = { thirsty: '💧', hot: '☀️', hungry: '🍖', play: '🎾', tired: '💤', out: '🚪', company: '🤗', go: '🌿', work: '💻',
  tick: '✓', breakfast: '🍖', walk: '🦮', cat: '🐈', lap: '🤗', bed: '🛏️', bin: '🗑️', couch: '🛋️', toy: '🎾', offComputer: '💻', hide: '🙈' };
export function bubbleFor(person) {
  if (person && person.wantTick > 0) return 'tick';
  const w = person && person.want;
  if (!w || !w.urgent || !ICONS[w.kind]) return null;
  if (person.player && !w.whined) return null;
  return w.kind;
}
export const HER_POINT = ['breakfast', 'walk', 'couch', 'toy', 'bed', 'lap'];
export const HER_POINT_CHAOS = ['bin', 'offComputer', 'cat', 'hide'];

const TEXTS = ['getUp', 'letOut', 'backOut', 'backIn', 'treats', 'choice', 'park'];
const POINT_NEEDS = ['walk', 'meeting', 'call'];
const FREE = ['breakfast', 'walk'];
const MORNING = new Set([...TEXTS, ...FREE]);
const THEIR_NEEDS = ['coffee', 'walk', 'lunch', 'play', 'dinner'];
const EPS = 1e-9;

function blank(v) {
  v.text = null; v.textIcon = null; v.key = null; v.icon = null; v.at = null; v.arrow = false; v.button = null; v.marks.length = 0; v.talk = null; v.hush = null;
  v.by = 'me'; v.drip = null; v.hookIcon = null; v.loop = null; v.held = false;
  return v;
}
const newView = () => blank({ text: null, textIcon: null, key: null, icon: null, at: null, arrow: false, button: null, marks: [], talk: null, hush: null, by: 'me',
  drip: null, hookIcon: null, loop: null, held: false });
const BLANK = newView();

function base(her) {
  return { her, t: 0, still: 0, last: null, t0: new Map(), open: new Set(), spent: new Set(), said: new Set(), text: null,
    needs: new Map(), at: [0, 0], pool: [], view: newView(), speech: createSpeech(), mis: null, roasts: null, was: null, hush: null,
    idle: 0, nudgeWait: 0, nudge: null };
}
export function createHints(game) {
  if (game.asPeanut || !game.ownerDayOn) return null;
  const h = base(false);
  h.roasts = createRoasts(game, h.speech);
  return h;
}
export function createHerHints(game) {
  if (!game.asPeanut || !game.asPeanut.wants) return null;
  const h = base(true);
  h.mis = createHerMischief(game);
  h.loop = createLoop(game);
  return h;
}

export const hintMarks = view => (view && view.marks) || [];

const herIn = g => !g.crate.door.open && !g.dog.letIn && !g.dog.onLead;
const fed = g => !!(g.meal && g.meal.down) || !!g.flags.fed || !!(g.day.stats.meals && g.day.stats.meals.breakfast === 'fed');
const walked = g => !!g.dog.onLead || g.day.walks > 0 || !!g.day.out;
const gateAt = (g, out) => {
  const d = g.world.doors.find(x => x.id === 'gate');
  out[0] = d.o === 'h' ? (d.a + d.b) / 2 : d.c; out[1] = d.o === 'h' ? d.c : (d.a + d.b) / 2;
  return out;
};

export function stepHints(h, game, dt, held = false, cv = null) {
  if (!h) return blank(BLANK);
  const v = blank(h.view);
  h.speech.held = !!held;
  if (!game.day || game.day.ended || (!h.her && game.asPeanut)) return v;
  h.t += dt;
  const me = h.her ? game.dog : game.owner;
  if (h.last && dt > 0) {
    const s = Math.hypot(me.x - h.last[0], me.z - h.last[1]) / dt;
    h.still = s < TUNE.hints.still ? h.still + dt : 0;
  }
  h.last = h.last || [0, 0];
  h.last[0] = me.x; h.last[1] = me.z;
  if (h.her) her(h, game, v, dt, cv); else owner(h, game, v, dt);
  if (v.key && v.at && !game.fading) {
    const T = TUNE.hints, t0 = h.t0.get(v.key);
    const near = h.her && game.parkChaosOn ? reachedAt(game, me.x, me.z, v.at[0], v.at[1])
      : Math.hypot(me.x - v.at[0], me.z - v.at[1]) <= TUNE.wants.mark.reach + 1e-6;
    v.arrow = !near && !v.noArrow && !v.held && ((t0 !== undefined && h.t - t0 < T.arrowFor - EPS) || h.still >= T.stillFor - EPS);
    const hk = game.hook;
    if (!near && hk && game.leadAt === 'hook' && Math.hypot(v.at[0] - hk[0], v.at[1] - hk[1]) < T.same) v.hookIcon = MARKS.walk;
  }
  delete v.noArrow;
  return v;
}

function mark(h, v, icon, x, z) {
  for (const m of v.marks) if (m.icon === icon && Math.hypot(m.at[0] - x, m.at[1] - z) < TUNE.hints.same) return;
  let m = h.pool[v.marks.length];
  if (!m) h.pool.push((m = { icon: '', at: [0, 0] }));
  m.icon = icon; m.at[0] = x; m.at[1] = z;
  v.marks.push(m);
}
function point(h, v, key, icon, x, z) {
  if (v.key) return;
  v.key = key; v.icon = icon; h.at[0] = x; h.at[1] = z; v.at = h.at;
}
function tidy(h, now) {
  for (const k of h.t0.keys()) if (!now.has(k)) h.t0.delete(k);
}

const NOW = new Set(), TMP = [0, 0], LAP_AT = [0, 0];
const MEAL = ['feed', 'foodUp', 'foodFill', 'foodDown'];
export function nagLine(game, k) {
  const more = NAG_MORE[k], n = game.mornings || 0;
  return !more || !n ? NAG[k] : more[(Math.floor(dateRand(game.date, 'nag:' + k)() * more.length) + n) % more.length];
}
const JARS = new WeakMap();
function jarOf(world) { let j = JARS.get(world); if (!j) { const t = world.things.find(q => q.id === 'treat_jar'); JARS.set(world, j = t ? [t.x, t.z] : [0, 0]); } return j; }
const GLOW = { keys: ['lostGet'], treats: ['use:treats'], letOut: ['openCrate'], backOut: ['letHerOut'], backIn: ['letHerIn'], walk: ['leadOn'], breakfast: MEAL, park: ['openGate'], friend: ['leadOff'], parkOff: ['leadOff'],
  'need:walk': ['leadOn'], 'need:meeting': ['use:computer'], 'need:call': ['use:treats'],
  'roast:stove': ['use:stove', 'towel'], 'roast:tap': ['use:sink'],
  'want:hungry': MEAL, 'want:out': ['leadOn'], 'want:thirsty': ['job:bowl*', 'use:water'], 'want:play': ['use:ball', 'use:tug'],
  'want:couch': ['use:couch'], 'want:bed': ['closeCrate'] };
const HER_GLOW = { couch: ['pHop'], bed: ['pBed', 'pHopBed'], lap: ['pLap'], toy: ['pGrab', 'pFetch'], bin: ['pTip'] };
const owns = (list, k) => !!k && !!list && list.some(a => a === k || (a.endsWith('*') && k.startsWith(a.slice(0, -1))));

const HELD_KIND = { washing1: 'washLine', washIn1: 'washBack', mud1: 'mudMop', mud2: 'mudRinse', mud3: 'mudBack', chewed1: 'chewSweep',
  chewed2: 'chewEmpty', chewed3: 'chewBack', binsOut1: 'binOut', binsOut3: 'binOut', binsIn1: 'binIn', binsIn3: 'binIn' };
const LUNCH_KIND = { toBench: 'lunchBench', toStove: 'lunchStove', toTable: 'lunchTable' };
const HANDS_GLOW = { bowlSink: ['job:bowl*'], bowlKitchen: ['job:bowl*'], bowlBack: ['job:bowl*'], foodFill: ['foodFill'], foodDown: ['foodDown'],
  lunchBench: ['lunchChop'], lunchStove: ['cook'], lunchTable: ['lunchEat'], box: ['takeParcel'] };
const HELD_GLOW = [''];
const heldGlow = game => { HELD_GLOW[0] = 'job:' + game.jobs.held.id; return HELD_GLOW; };
const handsIcon = kind => (kind === 'box' ? MARKS.box : MARKS.hands);
const HH = { kind: null, x: 0, z: 0 };
function handsHint(game) {
  const J = game.jobs, W = game.waterBowl, F = game.feed;
  let kind = null, at = null;
  if (handsFull(game)) {
    if (W && W.held && J && J.bowl) {
      const b = J.bowl;
      kind = b.step >= 2 ? 'bowlBack' : b.spot.id === 'kitchenSink' ? 'bowlKitchen' : 'bowlSink';
      at = bowlNext(game) || b.spot.at;
    } else if (F && (F.at === 'hands' || F.at === 'full')) {
      kind = F.at === 'hands' ? 'foodFill' : 'foodDown';
      at = foodNext(game) || (F.at === 'hands' ? F.tub.stand : null);
      if (!at) { TMP[0] = game.meal.x; TMP[1] = game.meal.z; at = TMP; }
    } else if (J && J.held) {
      kind = HELD_KIND[J.held.kind + J.held.step] || null;
      at = stepNext(game) || J.held.spot.at;
    } else {
      const C = game.ownerDay && game.ownerDay.cook, on = C && C.on;
      kind = game.handsOnOn && on ? LUNCH_KIND[on.phase] || null : null;
      at = kind ? lunchAt(game) : null;
    }
  }
  if (!kind) {
    const b = nextBox(game);
    if (b && b.after) { kind = 'box'; TMP[0] = b.x; TMP[1] = b.z; at = TMP; }
  }
  if (!kind || !at) return null;
  HH.kind = kind; HH.x = at[0]; HH.z = at[1];
  return HH;
}
const PB = { x: 0, z: 0, y: 0, icon: '', held: false };
const PLACE_ICONS = { foodUp: '🥣', foodFill: '🍖', foodDown: '🥣', bowlSink: '🚰', bowlKitchen: '🚰', bowlBack: '💧' };
export function nextBowlSpot(game) {
  if (!game.parkChaosOn || game.asPeanut || !game.day || game.day.ended || game.owner.inBed) return null;
  const put = (kind, x, z, y) => { PB.held = kind !== 'foodUp'; PB.icon = PLACE_ICONS[kind]; PB.x = x; PB.z = z; PB.y = y; return PB; };
  if (foodDue(game, 'foodUp')) return put('foodUp', game.meal.x, game.meal.z, 0.12);
  const hh = handsFull(game) ? handsHint(game) : null;
  if (!hh || !PLACE_ICONS[hh.kind]) return null;
  if (hh.kind === 'foodFill') { const T = game.feed.tub; return put(hh.kind, T.x, T.z, T.h + T.size); }
  if (hh.kind === 'foodDown') return put(hh.kind, game.meal.x, game.meal.z, 0.12);
  const s = game.jobs.bowl.spot, look = s.look || s.at;
  return put(hh.kind, look[0], look[1], s.top || 0.12);
}

const KB = { x: 0, z: 0, y: 0, icon: MARKS.keys, held: false };
export function lostKeysSpot(game) {
  const p = game.parkChaosOn && lostBlocks(game) && !!game.day && !game.day.ended ? lostAt(game) : null;
  if (!p) return null;
  KB.x = p.x; KB.z = p.z; KB.y = p.up;
  return KB;
}

function owner(h, game, v, dt) {
  const o = game.owner, d = game.dog, hour = clockHours(game.day), T = TUNE.hints, W = game.world, reach = TUNE.wants.mark.reach + 1e-6;
  const S = h.speech, R = h.roasts, them = !!game.helper;
  stepRoasts(R, game, dt);
  NOW.clear();
  const hh = handsHint(game), hk = hh ? 'hands:' + hh.kind : null;
  if (!o.inBed) h.spent.add('getUp');
  const up = h.spent.has('getUp');
  if (up && !herIn(game)) h.spent.add('letOut');
  const out = h.spent.has('letOut');
  const bw = out ? backWant(game) : null;
  if (out && fed(game)) h.spent.add('breakfast');
  if (out && walked(game)) h.spent.add('walk');
  if (game.pouch > 0 || game.day.walks > 0) h.spent.add('treats');
  if (h.spent.has('walk') && (outWithHer(game) || game.day.walks > 0)) h.spent.add('park');
  const open = h.open;
  open.clear();
  const OW = game.ownerDay && game.ownerDay.world, F = OW && OW.friends, friend = !!F && !F.made && (F.phase === 'sniffed' || F.phase === 'sat');
  if (hour < T.till - EPS) {
    if (!up) open.add('getUp');
    else if (!out) open.add('letOut');
    else if (bw === 'out') open.add('backOut');
    else if (bw === 'in') open.add('backIn');
    else if (bw === 'busy') {  }
    else {
      for (const k of FREE) if (!h.spent.has(k)) open.add(k);
      if (game.parkChaosOn && !h.spent.has('treats')) open.add('treats');
      if (open.size && !h.said.has('choice')) open.add('choice');
      if (h.spent.has('walk') && !h.spent.has('park')) open.add('park');
    }
  }
  if (friend) open.add('friend');
  const inPark = !!game.parkChaosOn && !!game.street && !!game.street.park && inRect(o.x, o.z, game.street.park);
  if (h.said.has('parkOff') && (!d.onLead || !inPark)) h.spent.add('parkOff');
  const parkOff = inPark && d.onLead && !friend && !h.spent.has('parkOff') && !d.frenzy;
  if (parkOff) open.add('parkOff');
  const busy = said(game) || !!game.fading || !!S.line || S.held;
  if (h.text && !open.has(h.text.key) && h.text.key !== hk && h.text.key !== 'nudge') { h.said.add(h.text.key); h.text = null; }
  if (h.text && !busy && (h.text.left -= dt) <= 0) { h.said.add(h.text.key); h.text = null; }
  if (!h.text && !busy && hk && !h.said.has(hk)) h.text = { key: hk, left: T.textFor };
  if (h.text && friend && !h.said.has('friend') && TEXTS.includes(h.text.key)) { h.said.add(h.text.key); h.text = null; }
  if (!h.text && !busy && friend && !h.said.has('friend')) h.text = { key: 'friend', left: T.textFor };
  if (!h.text && !busy && parkOff && !h.said.has('parkOff')) h.text = { key: 'parkOff', left: T.textFor };
  if (!h.text && !busy) for (const k of TEXTS) if (open.has(k) && !h.said.has(k)) {
    if (!them || !canReach(game, k)) { h.text = { key: k, left: T.textFor }; h.t0.set(k, h.t); }
    else if (dt > 0 && nag(S, game, 'hint:' + k, nagLine(game, k), { bed: true, for: T.textFor })) { h.said.add(k); h.t0.set(k, h.t); }
    break;
  }
  if (h.nudge && (!h.text || h.text.key !== 'nudge')) h.nudge = null;
  if (h.text && !busy && h.text.key === 'nudge') { v.text = NUDGE[h.nudge.kind]; v.textIcon = h.nudge.icon; }
  else if (h.text && !busy) {
    const mine = h.text.key === hk;
    const k = h.text.key, teach = TEACH[k] && (k === 'friend' || k === 'parkOff');
    v.text = mine ? HANDS[hh.kind] : teach ? TEACH[k] : HINTS[k];
    v.textIcon = mine ? handsIcon(hh.kind) : teach ? TEACH_ICONS[k] : MARKS[k] || null;
  }
  const fresh = game.thought && game.thought !== h.was ? game.thought : null;
  h.was = game.thought;
  if (them && fresh && dt > 0 && THEIR_NEEDS.includes(fresh.need)
    && nag(S, game, 'need:' + fresh.need, NAG[fresh.need], { past: fresh, for: Math.max(TUNE.speech.for, fresh.t || 0) })) h.hush = fresh;
  if (h.hush && (game.thought !== h.hush || !S.line || S.line.key !== 'need:' + h.hush.need)) h.hush = null;
  const th = game.thought, need = th && th.need && POINT_NEEDS.includes(th.need) ? th.need : null;
  if (need && !h.needs.has(need) && !h.spent.has('need:' + need) && !needOver(game, need)) { h.needs.set(need, [th.at[0], th.at[1]]); h.t0.set('need:' + need, h.t); }
  for (const [k, at] of h.needs) {
    const by = Math.hypot(o.x - at[0], o.z - at[1]) <= reach;
    if (by) at.there = true;
    if (needOver(game, k) || (at.there && !by)) { h.needs.delete(k); h.spent.add('need:' + k); }
  }
  if (need && h.needs.has(need)) v.textIcon = MARKS[need];
  if (hh) {
    NOW.add(hk);
    if (!h.t0.has(hk)) h.t0.set(hk, h.t);
    point(h, v, hk, handsIcon(hh.kind), hh.x, hh.z);
    mark(h, v, handsIcon(hh.kind), hh.x, hh.z);
  }
  if (friend && !v.key) { NOW.add('friend'); v.key = 'friend'; v.icon = TEACH_ICONS.friend; }
  if (parkOff && !v.key) { NOW.add('parkOff'); v.key = 'parkOff'; v.icon = TEACH_ICONS.parkOff; }
  const rp = R && R.point;
  if (rp) { NOW.add(rp.key); if (!h.t0.has(rp.key)) h.t0.set(rp.key, h.t); point(h, v, rp.key, rp.icon, rp.at[0], rp.at[1]); mark(h, v, rp.icon, rp.at[0], rp.at[1]); }
  const lk = lostKeysSpot(game);
  if (lk) { NOW.add('keys'); h.t0.set('keys', h.t); point(h, v, 'keys', MARKS.keys, lk.x, lk.z); mark(h, v, MARKS.keys, lk.x, lk.z); }
  if (need && h.needs.has(need)) { const at = h.needs.get(need); point(h, v, 'need:' + need, MARKS[need], at[0], at[1]); }
  if (open.has('letOut')) { const c = game.crate.at; point(h, v, 'letOut', MARKS.letOut, c[0], c[1]); mark(h, v, MARKS.letOut, c[0], c[1]); }
  const bdoor = open.has('backOut') || open.has('backIn') ? backDoor(game) : null;
  if (bdoor) { const k = open.has('backOut') ? 'backOut' : 'backIn'; point(h, v, k, MARKS[k], bdoor.cx, bdoor.cz); mark(h, v, MARKS[k], bdoor.cx, bdoor.cz); }
  if (open.has('park')) { const g = gateAt(game, TMP); point(h, v, 'park', MARKS.park, g[0], g[1]); mark(h, v, MARKS.park, g[0], g[1]); }
  const kind = bubbleFor(d), spot = kind && kind !== 'tick' ? ownerSpot(d, game) : null;
  if (spot && !(kind === 'out' && herIn(game))) {
    const key = 'want:' + kind;
    if (!h.t0.has(key)) h.t0.set(key, h.t);
    NOW.add(key);
    point(h, v, key, ICONS[kind], spot[0], spot[1]);
    mark(h, v, ICONS[kind], spot[0], spot[1]);
    if (v.key === key && kind === 'out' && game.leadAt === 'hook') v.noArrow = true;
  }
  for (const [k, at] of h.needs) { const key = 'need:' + k; NOW.add(key); point(h, v, key, MARKS[k], at[0], at[1]); mark(h, v, MARKS[k], at[0], at[1]); }
  if (open.has('treats')) {
    const j = jarOf(W);
    if (!h.spent.has('walk')) point(h, v, 'treats', MARKS.treats, j[0], j[1]);
    mark(h, v, MARKS.treats, j[0], j[1]);
  }
  let best = null, bx = 0, bz = 0, bd = Infinity;
  for (const k of FREE) {
    if (!open.has(k)) continue;
    const x = k === 'breakfast' ? game.meal.x : game.leadAt === 'hook' ? game.hook[0] : d.x;
    const z = k === 'breakfast' ? game.meal.z : game.leadAt === 'hook' ? game.hook[1] : d.z;
    mark(h, v, MARKS[k], x, z);
    const dd = Math.hypot(o.x - x, o.z - z);
    if (dd < bd) { bd = dd; best = k; bx = x; bz = z; }
  }
  if (best) point(h, v, best, MARKS[best], bx, bz);
  stepNudge(h, game, v, dt, busy || !!h.text);
  for (const k of TEXTS) if (h.t0.has(k)) NOW.add(k);
  tidy(h, NOW);
  const glow = !v.key ? null : v.key === hk ? HANDS_GLOW[hh.kind] || heldGlow(game) : v.key === 'nudge' ? h.nudge.glow : GLOW[v.key];
  if (v.key === 'friend' && F.phase === 'sniffed') v.button = game.dog.onLead ? 'sit' : null;
  else if (open.has('getUp') && game.context === 'getUp') v.button = 'context';
  else if (owns(glow, game.context)) v.button = 'context';
  else if (!game.bag && owns(glow, game.beside)) v.button = 'bag';
  v.talk = them ? speechLine(S) : null;
  v.by = byOf(h, game, v);
  v.hush = game.thought && (game.thought === h.hush || (R && game.thought === R.hush)) ? game.thought : null;
  v.drip = R ? R.drip : null;
}

function stepNudge(h, game, v, dt, up) {
  const D = game.day, o = game.owner, N = TUNE.hints.nudge;
  if (!game.parkChaosOn || game.pace !== 'cozy') return;
  h.nudgeWait = Math.max(0, h.nudgeWait - dt);
  const n = h.nudge;
  if (n) {
    if (n.key) return;
    NOW.add('nudge');
    point(h, v, 'nudge', n.icon, n.at[0], n.at[1]);
    mark(h, v, n.icon, n.at[0], n.at[1]);
    return;
  }
  const calm = !D.out && !(D.speed > D.drift + EPS) && !o.inBed && o.couch !== 'lie' && !game.fading && !game.match && !up &&
    !(game.lull && game.lull.covered) && (!v.key || v.key.startsWith('want:')) && !noisy(game.events);
  if (!calm) { h.idle = 0; return; }
  h.idle += dt;
  if ((h.idle < N.after - EPS && !h.force) || h.nudgeWait > EPS) return;
  const t = nudgeTarget(game, v);
  if (!t) return;
  h.idle = 0; h.nudgeWait = N.gap; h.force = false;
  h.nudge = t;
  h.text = { key: 'nudge', left: TUNE.hints.textFor };
  v.text = NUDGE[t.kind]; v.textIcon = t.icon;
  if (t.key) h.t0.set(t.key, h.t);
  else { h.t0.set('nudge', h.t); NOW.add('nudge'); point(h, v, 'nudge', t.icon, t.at[0], t.at[1]); mark(h, v, t.icon, t.at[0], t.at[1]); }
}
export function nudgeHook(h) { if (h && !h.her) h.force = true; }
function nudgeTarget(game, v) {
  if (v.key && v.key.startsWith('want:')) return { kind: 'want', icon: v.icon, at: [v.at[0], v.at[1]], key: v.key, glow: null };
  const o = game.owner, J = game.jobs;
  let best = null, bd = Infinity;
  if (J) for (const j of J.list) {
    if (j.state !== 'waiting' || !j.spot || j.spot.area === 'park') continue;
    const d = Math.hypot(o.x - j.spot.at[0], o.z - j.spot.at[1]);
    if (d < bd) { bd = d; best = j; }
  }
  if (best) return { kind: 'job', icon: (JOB_KINDS[best.kind] && JOB_KINDS[best.kind].icon) || MARKS.hands, at: [best.spot.at[0], best.spot.at[1]], key: null, glow: ['job:' + best.id] };
  const hk = game.hook;
  if (game.leadAt === 'hook' && hk) return { kind: 'walk', icon: MARKS.walk, at: [hk[0], hk[1]], key: null, glow: ['leadOn'] };
  if (game.dog.onLead) { const g = gateAt(game, [0, 0]); return { kind: 'walk', icon: MARKS.walk, at: g, key: null, glow: ['openGate'] }; }
  return null;
}

function byOf(h, game, v) {
  const L = h.speech.line;
  if (L && /^(hint|need):/.test(L.key)) return L.by;
  if (v.text) return 'me';
  let key = v.key;
  if (!key) for (const k of TEXTS) if (h.open.has(k)) { key = k; break; }
  if (!game.helper || (key && (key.startsWith('need:') || key.startsWith('hands:')))) return 'me';
  return hearer(game, game.owner, { bed: MORNING.has(key) }) ? 'them' : textable(game) ? 'text' : 'me';
}
const canReach = (game, k) => !!hearer(game, game.owner, { bed: MORNING.has(k) }) || textable(game);

const HELD = /^(loop|mischief):/, WAITS = /^(loop|mischief|her):/;
function openNow(h, game, key) {
  const i = key.indexOf(':'), kind = key.slice(0, i), id = key.slice(i + 1), M = h.mis, L = h.loop;
  if (kind === 'loop') return !!(L && L.open && L.open.id === id);
  return !!(M && M.open && M.open.k === id);
}
function holding(h, game) {
  const O = h.one;
  return !!game.parkChaosOn && !!O && (O.rest > 0 || (!!O.key && O.key.startsWith('loop:') && O.t < TUNE.asPeanut.loop.hold - EPS && openNow(h, game, O.key)));
}
function oneAtATime(h, game, v, dt) {
  if (!game.parkChaosOn) return;
  const T = TUNE.asPeanut.loop, O = h.one || (h.one = { key: null, icon: '', at: [0, 0], t: 0, rest: 0 });
  if (O.rest > 0) O.rest = Math.max(0, O.rest - dt);
  const k = v.key;
  if (O.key && k === O.key) { O.t += dt; return; }
  if (O.key && !openNow(h, game, O.key)) { O.key = null; O.rest = k && HELD.test(k) ? 0 : T.rest; }
  if (O.key && !(k && !WAITS.test(k)) && O.t < T.hold - EPS) {
    O.t += dt;
    if (!k) return;
    NOW.add(O.key);
    v.key = O.key; v.icon = O.icon; v.at = O.at; v.text = null; v.textIcon = null; v.marks.length = 0;
    const L = h.loop, P = game.asPeanut;
    v.button = O.key.startsWith('loop:') && P.buttons.context && L.open && P.chaosAt === L.open.it ? 'context' : null;
    mark(h, v, O.icon, O.at[0], O.at[1]);
    return;
  }
  if (!k) return;
  if (O.rest > 0 && WAITS.test(k)) {
    v.key = null; v.icon = null; v.at = null; v.text = null; v.textIcon = null; v.button = null; v.marks.length = 0;
    return;
  }
  O.key = v.at && HELD.test(k) ? k : null; O.icon = v.icon || ''; O.t = 0;
  if (v.at) { O.at[0] = v.at[0]; O.at[1] = v.at[1]; }
}

function her(h, game, v, dt, cv) {
  const P = game.asPeanut, W = P.wants, u = W && W.up;
  NOW.clear();
  if (cv && cv.what) lessonShown(h.mis, cv.what);
  stepSpeech(h.speech, game, dt);
  const out = stepHerOut(h.mis, h.speech, game, dt);
  const ur = out ? null : stepHerUrge(h.mis, game);
  const a0 = out || ur || stepHerAhead(h.mis, h.speech, game, dt);
  const a = stepHerChain(h.mis, h.speech, game, dt, !!a0) && !a0 ? h.mis.chainOut : a0;
  if (a) {
    NOW.add(a.key);
    if (!h.t0.has(a.key)) h.t0.set(a.key, h.t);
    if (a.at) { point(h, v, a.key, a.icon, a.at[0], a.at[1]); mark(h, v, a.icon, a.at[0], a.at[1]); }
    else { v.key = a.key; v.icon = a.icon; }
    v.text = a.text; v.textIcon = a.text ? a.icon : null; v.button = a.button;
  }
  const chaos = !!game.parkChaosOn, d = game.dog, o = game.owner;
  let spot = !a && u && (HER_POINT.includes(u.id) || (chaos && HER_POINT_CHAOS.includes(u.id))) ? herSpot(game) : null;
  if (spot && chaos && u.id === 'lap' && o.couch === 'sit' && o.seat) { const f = couchFront(o.seat); LAP_AT[0] = f[0]; LAP_AT[1] = f[1]; spot = LAP_AT; }
  if (spot && chaos && u.id !== 'walk' && !onLeadReach(game, spot[0], spot[1])) spot = null;
  if (spot) {
    const key = 'her:' + u.id;
    if (!h.t0.has(key)) h.t0.set(key, h.t);
    NOW.add(key);
    point(h, v, key, ICONS[u.id], spot[0], spot[1]);
    mark(h, v, ICONS[u.id], spot[0], spot[1]);
    const B = P.buttons;
    if (B.ask) v.button = 'whine';
    else if (u.id === 'offComputer') v.button = B.whine && Math.hypot(d.x - spot[0], d.z - spot[1]) <= TUNE.wants.mark.reach + 1e-6 ? 'whine' : null;
    else if (owns(HER_GLOW[u.id], B.context)) v.button = 'context';
    else if (owns(HER_GLOW[u.id], B.beside)) v.button = 'bag';
  }
  const m = stepHerMischief(h.mis, h.speech, game, dt, !!u || !!a || holding(h, game));
  if (m) {
    NOW.add(m.key);
    if (!h.t0.has(m.key)) h.t0.set(m.key, h.t);
    point(h, v, m.key, m.icon, m.at[0], m.at[1]);
    mark(h, v, m.icon, m.at[0], m.at[1]);
    v.text = m.text; v.textIcon = m.text ? m.icon : null; v.button = m.button;
  }
  if (cv && cv.at) {
    const key = 'coach:' + cv.what, icon = MISCHIEF_ICONS.stayfree;
    NOW.add(key);
    if (!h.t0.has(key)) h.t0.set(key, h.t);
    v.key = null;
    point(h, v, key, icon, cv.at[0], cv.at[1]);
    mark(h, v, icon, cv.at[0], cv.at[1]);
    v.button = null;
  }
  const lp = stepLoopPick(h.loop, game, dt, !v.key && !v.text && !(u && !spot) && !(cv && (cv.line || cv.what)));
  if (lp && !v.key) {
    NOW.add(lp.key);
    if (!h.t0.has(lp.key)) h.t0.set(lp.key, h.t);
    point(h, v, lp.key, lp.icon, lp.at[0], lp.at[1]);
    mark(h, v, lp.icon, lp.at[0], lp.at[1]);
    v.button = lp.button;
  }
  stepOwnerLines(h.mis, h.speech, game, dt);
  v.talk = speechLine(h.speech);
  v.hush = h.mis && h.mis.hush && h.mis.hush === game.thought ? h.mis.hush : null;
  oneAtATime(h, game, v, dt);
  v.loop = loopBubble(game, v, cv);
  v.held = loopHeld(game);
  tidy(h, NOW);
}
