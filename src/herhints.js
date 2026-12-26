import { TUNE } from './tune.js?v=0da81a3';
import { inRect } from './geom.js?v=0da81a3';
import { binsOut } from './daily.js?v=0da81a3';
import { atHome } from './peanut/player.js?v=0da81a3';
import { penShut, stashAt, stashable } from './peanutschemes.js?v=0da81a3';
import { said } from './quiet.js?v=0da81a3';
import { hearer, speak } from './speech.js?v=0da81a3';
import { MISCHIEF_HINTS, CHAIN_HINTS, OUT_HINTS, GIVEAWAY, OWNER_LINES, fillWho } from './peanutwords.js?v=0da81a3';
import { hidden, nearestHide, shouting } from './parkuproar.js?v=0da81a3';
import { NAMES } from './helper.js?v=0da81a3';
import { walkOpen, hintDue } from './herwalks.js?v=0da81a3';
import { reachedAt, onLeadReach } from './herloop.js?v=0da81a3';

export const MISCHIEF_KINDS = ['sock', 'bins', 'pot', 'shoe', 'stash', 'box'];
export const AHEAD_KINDS = ['goalWake', 'goalLead', 'goalAgain', 'free', 'stayfree'];
export const MISCHIEF_ICONS = { sock: '🧦', bins: '🗑️', pot: '🪴', shoe: '👟', stash: '🤫', box: '📦', free: '🦷', stayfree: '🙈',
  goalWake: '⏰', goalLead: '🦮', goalGive: '🦮', goalAgain: '🦮' };
export const CHAIN_ICONS = { chainBin: '🍽️', chainFood: '🍽️', chainWindow: '🛋️', chainTp: '📦', chainShoe: '🍪' };
export const REACT = { breakfast: 'herwant:breakfast', grass: 'grazed', roll: 'rolled', couch: 'wreck:couch', dinner: 'her:dinner',
  bed: 'bedUp', pool: 'got:hide', stash: 'caught:unstash' };
const KIND_OF = Object.fromEntries(Object.entries(REACT).map(([k, e]) => [e, k]));
const EPS = 1e-6;

const wreck = (P, id) => P.chaos.wrecks.find(w => w.id === id) || null;
const item = (P, id) => P.chaos.items.find(q => q.id === id) || null;
const shoes = P => P.chaos.items.filter(q => q.what === 'shoe');
const empty = (game, P) => !game.dog.carry && !P.carry;
const home = (game, d) => !d.onLead && !d.collar && !penShut(game) && atHome(game, d.x, d.z);
const XZ = [0, 0];
const at = (x, z) => { XZ[0] = x; XZ[1] = z; return XZ; };

const KINDS = {
  sock: {
    on: (game, P, d) => { const a = wreck(P, 'airer'), s = item(P, 'sock'); return !!a && !!s && home(game, d) && !a.done && s.state === 'hidden'; },
    done: (game, P) => { const a = wreck(P, 'airer'), s = item(P, 'sock'); return !a || !s || a.done || s.state !== 'hidden'; },
    place: (game, P) => { const a = wreck(P, 'airer'); return at(a.x, a.z); },
    glow: (game, P) => (P.buttons.context === 'pPull' && P.chaosAt === wreck(P, 'airer') ? 'context' : null),
  },
  bins: {
    on: (game, P, d) => { const w = wreck(P, 'kerbBins'); return !!w && !w.done && binsOut(game) && (d.onLead || !atHome(game, d.x, d.z)); },
    done: (game, P) => { const w = wreck(P, 'kerbBins'); return !w || w.done; },
    place: (game, P) => { const w = wreck(P, 'kerbBins'); return at(w.x, w.z); },
    glow: (game, P) => (P.buttons.context === 'pTip' && P.chaosAt === wreck(P, 'kerbBins') ? 'context' : null),
  },
  pot: {
    on: (game, P, d) => { const w = wreck(P, 'potRear'); return !!w && !w.done && home(game, d); },
    done: (game, P) => { const w = wreck(P, 'potRear'); return !w || w.done; },
    place: (game, P) => { const w = wreck(P, 'potRear'); return at(w.x, w.z); },
    glow: (game, P) => (P.buttons.context === 'pDigPot' && P.chaosAt === wreck(P, 'potRear') ? 'context' : null),
  },
  shoe: {
    on: (game, P, d) => home(game, d) && empty(game, P) && shoes(P).some(q => q.state === 'home'),
    done: (game, P) => shoes(P).some(q => q.state !== 'home'),
    place: (game, P) => { const q = shoes(P).find(s => s.state === 'home') || shoes(P)[0]; return at(q.x, q.z); },
    glow: (game, P) => (P.buttons.context === 'pGrab' && P.chaosAt && P.chaosAt.what === 'shoe' ? 'context' : null),
  },
  stash: {
    on: (game, P, d) => !!P.schemes.stash && home(game, d) && stashable(P, P.carry),
    done: (game, P) => !P.schemes.stash || P.schemes.stash.length > 0,
    place: game => { const s = stashAt(game.world); return at(s[0], s[1]); },
    glow: (game, P) => {
      const d = game.dog, s = stashAt(game.world);
      return P.buttons.drop && inRect(d.x, d.z, game.world.rooms.living) && Math.hypot(d.x - s[0], d.z - s[1]) <= TUNE.asPeanut.stash.reach + EPS ? 'bite' : null;
    },
  },
  box: {
    on: (game, P, d) => { const b = item(P, 'box'); return !!b && !!P.bigDay && P.bigDay.box.state === 'step' && b.state === 'lying' && empty(game, P) && !d.collar && !penShut(game); },
    done: (game, P) => !item(P, 'box') || !P.bigDay || P.bigDay.box.state === 'moved' || P.bigDay.box.state === 'shredded' || item(P, 'box').state === 'carried',
    place: (game, P) => { const b = item(P, 'box'); return at(b.x, b.z); },
    glow: (game, P) => (P.buttons.context === 'pGrab' && P.chaosAt === item(P, 'box') ? 'context' : null),
  },
};

const ready = game => !!game.daily && !!game.asPeanut && !!game.asPeanut.chaos && !!game.asPeanut.schemes;
export const mischiefCan = (game, k) => ready(game) && !!KINDS[k] && KINDS[k].on(game, game.asPeanut, game.dog);

export function createHerMischief(game) {
  return game.daily ? { spent: new Set(), open: null, gap: 0, wait: null, stash: [], shown: false, was: null, hush: null, out: { key: '', icon: '', at: [0, 0], text: null, button: null },
    ahead: null, leadT: 0, aheadOut: { key: '', icon: '', at: null, text: null, button: null } } : null;
}

const busy = (game, S) => said(game) || !!game.fading || !!(S && (S.line || S.held));

const herGap = game => (game.parkChaosOn ? TUNE.asPeanut.loop.herGap : TUNE.hints.herGap);
function close(M, game) { if (M.open) { M.spent.add(M.open.k); M.open = null; M.gap = herGap(game); } }

export function stepHerMischief(M, S, game, dt, up) {
  if (M) M.shown = false;
  if (!M || !ready(game) || !game.day || game.day.ended || game.asPeanut.ended) return null;
  const P = game.asPeanut, d = game.dog, T = TUNE.hints, reach = TUNE.wants.mark.reach + EPS;
  if (M.gap > 0) M.gap = Math.max(0, M.gap - dt);
  for (const k of MISCHIEF_KINDS) if (!M.spent.has(k) && KINDS[k].done(game, P)) { if (M.open && M.open.k === k) close(M, game); else M.spent.add(k); }
  if (up) return null;
  let o = M.open;
  const can = k => KINDS[k].on(game, P, d) && (!game.parkChaosOn || !d.onLead || onLeadReach(game, ...KINDS[k].place(game, P)));
  if (!o && dt > 0 && M.gap <= 0 && !busy(game, S)) {
    let best = null, bd = Infinity;
    for (const k of MISCHIEF_KINDS) {
      if (M.spent.has(k) || !can(k)) continue;
      const p = KINDS[k].place(game, P), r = Math.hypot(p[0] - d.x, p[1] - d.z);
      if (r < bd) { bd = r; best = k; }
    }
    if (best) {
      o = M.open = { k: best, left: T.textFor, t: 0, there: false };
      const go = GIVEAWAY[best] ? giver(game, best) : null, who = go ? hearer(game, d, go) : null;
      if (who && speak(S, game, 'give:' + best, GIVEAWAY[best], who, { free: true })) o.left = 0;
    }
  }
  if (!o || !can(o.k)) return null;
  const p = KINDS[o.k].place(game, P);
  const by = game.parkChaosOn ? reachedAt(game, d.x, d.z, p[0], p[1]) : Math.hypot(p[0] - d.x, p[1] - d.z) <= reach;
  if (by) o.there = true;
  if ((o.t += dt) >= T.herFor - EPS || (o.there && !by)) { close(M, game); return null; }
  const out = M.out, shown = o.left > 0 && !said(game) && !game.fading;
  if (shown) o.left -= dt;
  M.shown = shown;
  out.key = 'mischief:' + o.k; out.icon = MISCHIEF_ICONS[o.k]; out.at[0] = p[0]; out.at[1] = p[1];
  out.text = shown ? fillWho(MISCHIEF_HINTS[o.k], game.who) : null;
  out.button = KINDS[o.k].glow(game, P);
  return out;
}

const outPast = (game, d) => !atHome(game, d.x, d.z);
const phaseOf = P => (P.brain ? P.brain.phase : '');
const WAKE_PHASES = new Set(['bed', 'letIn']), LEAD_PHASES = new Set(['letIn', 'coffee', 'grab', 'clip']);
const leadOf = P => P.chaos.lead || null;
const onHook = (game, P) => !!leadOf(P) && game.leadAt === 'hook' && leadOf(P).state === 'home';
const inPark = (game, d) => !!game.street && !!game.street.park && inRect(d.x, d.z, game.street.park);
const bitLead = (game, d) => d.grabbing === 'lead' || game.events.includes('tug:lead');
const AHEAD = {
  goalWake: {
    due: (M, game) => game.owner.inBed,
    can: (game, P) => penShut(game) && game.owner.inBed && WAKE_PHASES.has(phaseOf(P)),
    spend: (game, P, d) => !AHEAD.goalWake.can(game, P, d),
    once: false,
    say: game => game.owner.inBed,
    place: () => null,
    glow: (game, P) => (P.buttons.whine ? 'whine' : null),
  },
  goalLead: {
    due: () => true,
    can: (game, P, d) => {
      const L = leadOf(P);
      if (!L || game.owner.inBed || d.onLead
         || d.collar || !LEAD_PHASES.has(phaseOf(P)) || !atHome(game, d.x, d.z)) return false;
      return P.carry === L || (game.leadAt === 'her' && L.state === 'lying') || (onHook(game, P) && empty(game, P));
    },
    spend: (game, P) => !leadOf(P) || (game.leadAt !== 'hook' && game.leadAt !== 'her') || !(phaseOf(P) === 'bed' || LEAD_PHASES.has(phaseOf(P))),
    once: false,
    say: (game, P) => onHook(game, P) || P.carry === leadOf(P),
    line: (game, P) => (P.carry === leadOf(P) ? 'goalGive' : 'goalLead'),
    place: (game, P) => { const L = leadOf(P), o = game.owner; return P.carry === L ? at(o.x, o.z) : at(L.x, L.z); },
    glow: (game, P) => {
      const L = leadOf(P), o = game.owner;
      if (P.carry === L) {
        if (Math.hypot(L.x - o.x, L.z - o.z) > TUNE.asPeanut.leadGive + EPS) return null;
        return P.buttons.context === 'pGiveLead' ? 'context' : P.buttons.drop ? 'bite' : null;
      }
      return P.buttons.context === 'pGrab' && P.chaosAt === L ? 'context' : null;
    },
  },
  goalAgain: {
    due: (M, game, P) => hintDue(game, P.brain),
    can: (game, P, d) => {
      const L = leadOf(P);
      if (!L || !P.brain || P.brain.phase !== 'home' || d.onLead || d.collar || penShut(game) || !atHome(game, d.x, d.z)) return false;
      return P.carry === L || (onHook(game, P) && empty(game, P) && walkOpen(game, P.brain));
    },
    spend: (game, P, d, open, M) => (open ? P.carry !== leadOf(P) && (!onHook(game, P) || M.ahead.left <= EPS) : !!P.brain && P.brain.herWalks > 0),
    once: false,
    say: (game, P) => onHook(game, P) || P.carry === leadOf(P),
    line: (game, P) => (P.carry === leadOf(P) ? 'goalGive' : 'goalAgain'),
    place: (game, P) => { const L = leadOf(P), o = game.owner; return P.carry === L ? at(o.x, o.z) : at(L.x, L.z); },
    glow: (game, P, d) => AHEAD.goalLead.glow(game, P, d),
  },
  free: {
    tick: (M, game, P, d, dt) => { if (d.onLead && outPast(game, d)) M.leadT += dt; },
    due: M => M.leadT >= TUNE.hints.freeAfter - EPS,
    can: (game, P, d) => d.onLead && outPast(game, d) && !game.match && !d.collar && empty(game, P) && !!P.buttons.bite,
    spend: (game, P, d) => bitLead(game, d),
    drop: (game, P, d) => !d.onLead,
    once: false,
    place: () => null,
    glow: (game, P, d) => (P.buttons.bite && !P.buttons.drop && d.onLead ? 'bite' : null),
  },
  stayfree: {
    due: (M, game, P, d) => AHEAD.stayfree.can(game, P, d),
    can: (game, P, d) => !d.onLead && inPark(game, d) && !!P.brain && !!P.brain.getaway && !hidden(game),
    spend: (game, P, d, open) => hidden(game) || (open && (d.onLead || !P.brain || !P.brain.getaway)),
    once: false,
    place: (game, P, d) => nearestHide(game, d.x, d.z),
    glow: () => null,
  },
};
const clearFor = (game, S) => !game.thought && !game.hit && !game.fading && !(S && (S.line || S.held)) && (!game.talk || shouting(game.talk));
function closeAhead(M) { M.spent.add(M.ahead.k); M.ahead = null; M.gap = Math.max(M.gap, TUNE.hints.herGap); }
function chainUp(M, game) {
  const P = game.asPeanut, C = P.chains, j = C && C.job;
  if (!j || !BUSY_LEGS.has(j.leg) || C.landed[j.kind] || game.dog.onLead || M.spent.has('chain:' + j.kind)) return false;
  if (P.carry && P.carry === leadOf(P)) return false;
  return !!PRIZES[j.kind](P, game);
}

export function stepHerAhead(M, S, game, dt) {
  if (!M || !game.parkChaosOn || !ready(game) || !game.day || game.day.ended || game.asPeanut.ended) return null;
  const P = game.asPeanut, d = game.dog, T = TUNE.hints;
  const can = k => AHEAD[k].can(game, P, d) && !(k === 'goalAgain' && chainUp(M, game));
  for (const k of AHEAD_KINDS) {
    if (M.spent.has(k)) continue;
    const K = AHEAD[k], open = !!M.ahead && M.ahead.k === k;
    if (dt > 0 && K.tick) K.tick(M, game, P, d, dt);
    if (K.spend(game, P, d, open, M)) { if (open) closeAhead(M); else M.spent.add(k); }
    else if (open && K.drop && K.drop(game, P, d)) { (M.kept || (M.kept = {}))[k] = M.ahead.left; M.ahead = null; }
  }
  const clear = clearFor(game, S);
  if (!M.ahead && dt > 0 && clear && !M.shown) {
    for (const k of AHEAD_KINDS) {
      if (!M.spent.has(k) && AHEAD[k].due(M, game, P, d) && can(k)) {
        M.ahead = { k, left: M.kept && M.kept[k] !== undefined ? M.kept[k] : T.textFor };
        break;
      }
    }
  }
  const o = M.ahead;
  if (!o || !can(o.k)) return null;
  const K = AHEAD[o.k], ln = K.line ? K.line(game, P, d) : o.k;
  if (o.line !== ln) { if (o.line) o.left = T.textFor; o.line = ln; }
  const shown = o.left > 0 && clear && (!K.say || K.say(game, P, d)), out = M.aheadOut;
  if (shown) o.left -= dt;
  out.key = 'ahead:' + ln; out.icon = MISCHIEF_ICONS[ln];
  out.at = K.place(game, P, d);
  out.text = shown ? fillName(fillWho(MISCHIEF_HINTS[ln], game.who), game.who) : null;
  out.button = shown || !K.once ? K.glow(game, P, d) : null;
  if (K.once && o.left <= EPS) closeAhead(M);
  return out;
}

const BUSY_LEGS = new Set(['go', 'busy']);
const plateOn = P => (P.brain && P.brain.plate && P.brain.plate.state === 'bench' ? P.brain.plate : null);
const onStep = P => P.chaos.items.find(q => (q.id === 'parcel' || q.id === 'box') && q.state === 'lying' && (q.id !== 'box' || (P.bigDay && P.bigDay.box.state === 'step'))) || null;
const PRIZES = {
  bin: P => { const pl = plateOn(P); return pl && { line: 'chainBin', x: pl.x, z: pl.z, glow: b => (b.context === 'pJumpUp' ? 'context' : null) }; },
  window: (P, game) => {
    const pl = plateOn(P);
    if (pl) return { line: 'chainFood', x: pl.x, z: pl.z, glow: b => (b.context === 'pJumpUp' ? 'context' : null) };
    const c = game.world.couch;
    return { line: 'chainWindow', x: c.x, z: c.z, glow: b => (b.context === 'pHop' ? 'context' : null) };
  },
  tp: P => { const q = onStep(P); return q && { line: 'chainTp', x: q.x, z: q.z, glow: b => (b.context === 'pGrab' && P.chaosAt === q ? 'context' : null) }; },
  shoe: (P, game) => {
    const t = game.world.biscuitTub;
    return t && P.chains.tubOpen && !P.chains.raided ? { line: 'chainShoe', x: t.stand[0], z: t.stand[1], glow: b => (b.context === 'pRaid' ? 'context' : null) } : null;
  },
};
export const CHAIN_LINES = ['chainBin', 'chainWindow', 'chainFood', 'chainTp', 'chainShoe'];
export function stepHerChain(M, S, game, dt, held = false) {
  if (!M || !game.parkChaosOn || !ready(game) || !game.day || game.day.ended || game.asPeanut.ended) return null;
  const P = game.asPeanut, C = P.chains, j = C && C.job, T = TUNE.hints;
  const live = !!j && BUSY_LEGS.has(j.leg) && !C.landed[j.kind] && !game.dog.onLead;
  if (M.chain && (!live || M.chain.k !== j.kind)) { M.spent.add('chain:' + M.chain.k); M.chain = null; }
  if (!live || M.spent.has('chain:' + j.kind)) return null;
  const p = PRIZES[j.kind](P, game);
  if (!p) return null;
  const clear = clearFor(game, S) && !said(game);
  if (!M.chain && (held || dt <= 0 || !clear || M.shown)) return null;
  const o = M.chain || (M.chain = { k: j.kind, left: T.textFor, line: '' });
  if (o.line !== p.line) { if (o.line) o.left = T.textFor; o.line = p.line; }
  const shown = o.left > 0 && clear, out = M.chainOut || (M.chainOut = { key: '', icon: '', at: [0, 0], text: null, button: null });
  if (shown) o.left -= dt;
  out.key = 'ahead:' + p.line; out.icon = CHAIN_ICONS[p.line]; out.at[0] = p.x; out.at[1] = p.z;
  out.text = shown ? fillWho(CHAIN_HINTS[p.line], game.who) : null;
  out.button = p.glow(P.buttons);
  return out;
}

const OUT_ICON = '🚪';
const INDOORS = new WeakMap();
function indoors(game, x, z) {
  let L = INDOORS.get(game.world);
  if (!L) { L = (game.world.indoor || []).map(r => game.world.rooms[r]).filter(Boolean); INDOORS.set(game.world, L); }
  return L.some(r => inRect(x, z, r));
}
function dogDoorAt(game, out) {
  const D = (game.doors || []).find(q => q.dogDoor);
  if (!D) return null;
  out[0] = D.cx; out[1] = D.cz;
  return out;
}
export function stepHerOut(M, S, game, dt) {
  if (!M || !game.parkChaosOn || !ready(game) || !game.day || game.day.ended || game.asPeanut.ended) return null;
  const d = game.dog;
  if (!M.putOut && game.events.includes('accident:out')) M.putOut = { left: M.outSaid ? 0 : TUNE.hints.textFor };
  const o = M.putOut;
  if (!o) return null;
  if (indoors(game, d.x, d.z)) { M.putOut = null; M.outSaid = true; return null; }
  const out = M.outOut || (M.outOut = { key: 'ahead:dogDoor', icon: OUT_ICON, at: [0, 0], text: null, button: null });
  if (!dogDoorAt(game, out.at) || d.onLead || d.collar) return null;
  const shown = o.left > 0 && clearFor(game, S) && !said(game);
  if (shown) { o.left -= dt; M.outSaid = true; }
  out.text = shown ? fillWho(OUT_HINTS.dogDoor, game.who) : null;
  return out;
}
const URGE_ICONS = { wee: '💧', poo: '💩' };
const ASLEEP = new Set(['snooze', 'sleep', 'nap', 'squat']);
export function stepHerUrge(M, game) {
  if (!M || !game.parkChaosOn || !ready(game) || !game.day || game.day.ended || game.asPeanut.ended) return null;
  const P = game.asPeanut, d = game.dog;
  if (!URGE_ICONS[P.urge] || !(P.urgeT >= TUNE.asPeanut.loop.urgeAfter - EPS) || d.onLead || d.collar || penShut(game) || ASLEEP.has(d.state) ||
    !atHome(game, d.x, d.z)) return null;
  const out = M.urgeOut || (M.urgeOut = { key: '', icon: '', at: null, text: null, button: null }), XY = M.urgeAt || (M.urgeAt = [0, 0]);
  out.key = 'urge:' + P.urge; out.icon = URGE_ICONS[P.urge];
  if (indoors(game, d.x, d.z)) {
    if (!dogDoorAt(game, XY)) return null;
    out.at = XY; out.button = null;
  } else { out.at = null; out.button = P.buttons.go ? 'go' : null; }
  return out;
}

export function idleHook(M) {
  if (!M) return;
  for (const k of MISCHIEF_KINDS) M.spent.add(k);
  M.open = null;
}

export const fillName = (line, who) => line.replace(/\{Name\}/g, NAMES[who] || NAMES.victor);

export function hushWantHint(game, hv, cv) {
  const P = game.asPeanut, W = P && P.wants;
  if (!W || !W.hintText || !(game.msg.left > 0) || game.msg.text !== W.hintText) return false;
  if (game.parkChaosOn && (!!(hv && hv.loop) || !!(P.brain && P.brain.wriggle))) return true;
  return !!(cv && cv.line) || !!(hv && hv.key && hv.key.startsWith('ahead:')) || !W.up;
}

export const LESSON_HINT = { pFree: 'free', pHide: 'stayfree' };
export function lessonShown(M, what) {
  const k = LESSON_HINT[what];
  if (!M || !k || M.spent.has(k)) return;
  if (M.ahead && M.ahead.k === k) closeAhead(M); else M.spent.add(k);
}

export function stepOwnerLines(M, S, game, dt) {
  if (!M) return;
  if (!ready(game) || !game.day || game.day.ended || game.asPeanut.ended) { M.was = game.thought; M.hush = null; return; }
  const P = game.asPeanut, d = game.dog, st = P.schemes.stash || [];
  const fresh = game.thought && game.thought !== M.was ? game.thought : null;
  if (dt > 0) {
    for (const e of game.events) {
      const k = KIND_OF[e];
      if (!k || S.said.has('her:' + k) || (k === 'stash' && !M.stash.some(q => q.what === 'shoe' && !st.includes(q)))) continue;
      if (hearer(game, d, opts(game, k))) M.wait = { k, t: TUNE.speech.wait, th: fresh };
    }
  }
  M.stash.length = 0;
  for (const q of st) M.stash.push(q);
  M.was = game.thought;
  if (M.hush && game.thought !== M.hush) M.hush = null;
  const w = M.wait;
  if (!w) return;
  const who = hearer(game, d, opts(game, w.k));
  if (who && !M.shown && !game.fading && speak(S, game, 'her:' + w.k, OWNER_LINES[w.k], who, { past: w.th })) {
    M.wait = null;
    if (w.th && game.thought === w.th) M.hush = w.th;
  } else if (w.th || (w.t -= dt) <= EPS) M.wait = null;
}
const opts = (game, k) => (k === 'pool' ? { swim: true } : k === 'stash' ? { only: game.owner } : undefined);
const giver = (game, k) => (k !== 'shoe' ? {} : game.helper ? { only: game.helper.p } : null);
