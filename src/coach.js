import { TUNE } from './tune.js?v=dc17f8a';
import { overlay } from './lang.js?v=dc17f8a';
import * as ZH from './zh/coach.js?v=dc17f8a';
import { busyHands } from './game.js?v=dc17f8a';
import { said } from './quiet.js?v=dc17f8a';
import { partsAhead, nextStop } from './skip.js?v=dc17f8a';
import { atDesk } from './work.js?v=dc17f8a';
import { fenceLocked } from './peanut/social.js?v=dc17f8a';
import { couldGoFor } from './peanut/frenzy.js?v=dc17f8a';
import { atHome } from './peanut/player.js?v=dc17f8a';
import { inRect } from './geom.js?v=dc17f8a';
import { hidden, nearestHide, shouting } from './parkuproar.js?v=dc17f8a';

export const COACH_EN = {
  frenzy: "She's wound up. Tap {block} when the ring goes green.",
  jump: 'Skip to any part of the day',
  calmLead: "Peanut's getting wound up! Calm her: {pull} her close, {treat}, or {sit}, or she'll bite.",
  calmFree: "Peanut's getting wound up! Calm her: {treat} or {sit}, or she'll bite.",
  calmLeadNoTreat: "Peanut's getting wound up! Calm her: {pull} her close or {sit}, or she'll bite.",
  calmFreeNoTreat: "Peanut's getting wound up! Calm her with {sit}, or she'll bite.",
  frenzyLate: "Too late, she's biting! Tap {block} when the ring goes green.",
};
export const COACH = overlay(COACH_EN, ZH.COACH);
export const HER_COACH_EN = {
  pFree: "Bite the lead, then keep tapping {bite} to win the tug. Win, and you're free.",
  pGrab: 'Tap {grab} to snatch it, then run. Keep it away from them.',
  pSprint: 'Hold {sprint} to run flat out. Run into people and over they go.',
  pHide: 'Lose them: hide in the bushes till they give up.',
};
export const HER_COACH = overlay(HER_COACH_EN, ZH.HER_COACH);
export const HER_FIRSTS = ['pFree', 'pGrab', 'pSprint', 'pHide', 'pJump'];
export const coachLine = id => (id === 'pJump' ? COACH.jump : COACH[id] || HER_COACH[id]);

export function createCoach(game, want) {
  const w = want && typeof want === 'object' ? want : {};
  return { fr: { want: !!w.frenzy, on: false, held: false, t: 0 }, jump: { want: !!w.jump, free: 0, on: false, t: 0 },
    calm: { want: !!w.calm, on: false, t: 0, shown: w.calm === false },
    her: { want: Object.fromEntries(HER_FIRSTS.map(k => [k, !!w[k]])), on: null, held: false, t: 0, gap: 0, free: 0 },
    seen: [], glow: [], view: { line: null, button: null, what: null, at: null } };
}

export const coachSlow = c => ((c.fr.on && !c.fr.held) || c.calm.on || (c.her.on && !c.her.held && HER[c.her.on].slow) ? TUNE.coach.slow : 1);
export function pauseCoach(c) { if (c.fr.on) endLesson(c); if (c.calm.on) endCalm(c); if (c.her.on) endHer(c, true); }

function seen(c, item) { if (!c.seen.includes(item)) c.seen.push(item); }
function endLesson(c) {
  c.fr.on = false; c.fr.want = false;
  seen(c, 'frenzy');
}
function endCalm(c) {
  c.calm.on = false; c.calm.want = false;
  seen(c, 'calm');
}
function endJump(c) {
  c.jump.on = false; c.jump.want = false;
  seen(c, 'jump');
}

export function toldAlready(c) { endJump(c); c.her.want.pJump = false; }

const bubble = p => !!p && (p.wantTick > 0 || (!!p.want && !!p.want.urgent));
const workUp = g => (!!g.work && (!!g.work.phone || !!g.work.now || !!g.work.play)) || atDesk(g);
export function coachFree(game, L) {
  return !game.owner.inBed && !game.fading && !said(game) && !bubble(game.dog) && !bubble(game.owner) && !game.dog.frenzy && !game.dog.loose &&
    !workUp(game) && !(L && L.open) && partsAhead(game).length > 0;
}

function blank(v) {
  v.line = null; v.button = null; v.what = null; v.at = null;
  return v;
}

export function stepCoach(c, game, dt, L = null) {
  const v = blank(c.view);
  if (game.asPeanut || game.dog.player) return herFirsts(c, game, dt, v);
  lesson(c, game, dt);
  warning(c, game, dt);
  jumpOnce(c, game, dt, L);
  if (c.fr.on && !c.fr.held) {
    blank(v);
    v.line = coachLine(c.calm.shown ? 'frenzyLate' : 'frenzy'); v.what = 'frenzy'; v.button = 'pull';
  } else if (c.calm.on) {
    blank(v);
    const g = calmers(c, game), treat = g.includes('treat');
    v.line = coachLine(game.dog.onLead ? (treat ? 'calmLead' : 'calmLeadNoTreat') : (treat ? 'calmFree' : 'calmFreeNoTreat')); v.what = 'calm';
    v.button = g;
  } else if (c.jump.on && !game.fading) {
    v.line = coachLine('jump'); v.what = 'jump';
    if (partsAhead(game).length) v.button = 'jump';
  }
  return v;
}

function lesson(c, game, dt) {
  const F = c.fr, d = game.dog, ev = game.events;
  F.held = !!game.match || fenceLocked(game);
  if (F.want && !F.on && d.frenzy && !game.fading) { F.on = true; F.t = 0; if (c.calm.on) endCalm(c); return; }
  if (!F.on) return;
  if (!F.held) F.t += dt;
  if (ev.includes('blocked') || ev.includes('bite') || !d.frenzy || game.fading || ev.includes('skip') || F.t >= TUNE.coach.slowFor - 1e-9) endLesson(c);
}

function warning(c, game, dt) {
  const C = c.calm, d = game.dog, T = TUNE.coach, at = (game.tune || TUNE).frenzy.at;
  if (d.frenzy && C.on) endCalm(c);
  const can = !d.frenzy && !game.fading && !game.match && !fenceLocked(game) && !d.loose && !game.owner.swimming && couldGoFor(d, game);
  if (C.want && !C.on && can && d.zoom >= T.warnAt * at - 1e-9 && calmers(c, game).length) { C.on = C.shown = true; C.t = 0; return; }
  if (!C.on) return;
  C.t += dt;
  const long = C.t >= T.warnMin - 1e-9;
  if (!can && !game.fading && !d.frenzy) {
    C.on = false; C.shown = false;
    if (long) endCalm(c);
    return;
  }
  if ((long && d.zoom < T.warnOff * at - 1e-9) || game.fading || game.events.includes('skip') || C.t >= T.slowFor - 1e-9) endCalm(c);
}
function calmers(c, game) {
  const g = c.glow;
  g.length = 0;
  if (game.dog.onLead) g.push('pull');
  if (game.pouch > 0 && !busyHands(game)) g.push('treat');
  if (game.canSit) g.push('sit');
  return g;
}

function jumpOnce(c, game, dt, L) {
  const J = c.jump;
  if (!J.want) return;
  if (L && L.opened) { endJump(c); return; }
  if (c.fr.on || c.calm.on) { if (!J.on) J.free = 0; return; }
  if (J.on) {
    J.t += dt;
    if (J.t >= TUNE.coach.jumpFor - 1e-9) endJump(c);
    return;
  }
  J.free = coachFree(game, L) ? J.free + dt : 0;
  if (J.free >= TUNE.coach.jumpAfter - 1e-9) { J.on = true; J.t = 0; }
}


const outPast = (game, d) => !atHome(game, d.x, d.z);
const empty = (game, P) => !game.dog.carry && !P.carry;
const parkOf = game => game.street && game.street.park;
const inPark = (game, d) => !!parkOf(game) && inRect(d.x, d.z, parkOf(game));
function robbedAfter(game, P) {
  const it = P.carry;
  if (!it || it.kind !== 'thing') return false;
  for (const p of game.cast || []) if (p.robbed && !(p.robbed.glareT > 0) && (p.robbed.from || p.id) === it.from) return true;
  return false;
}
const after = (game, P, d) => !d.onLead && inPark(game, d) && ((!!P.brain && !!P.brain.getaway) || robbedAfter(game, P));
const chased = (game, P, d) => after(game, P, d) && !hidden(game);
const herFree = (game, P) => !game.fading && !said(game) && !(P.wants && P.wants.up) && !game.dog.frenzy && !game.match && nextStop(game) !== null;

const HER = {
  pFree: {
    slow: false, button: 'bite',
    can: (game, P, d) => d.onLead && outPast(game, d) && !game.match && !d.collar && empty(game, P) && !!P.buttons.bite && !P.buttons.drop,
    stay: (game, P, d) => d.onLead && outPast(game, d) && !d.collar,
    done: (game, P, d) => d.grabbing === 'lead' || game.events.includes('tug:lead') || (!!game.match && game.match.kind === 'lead'),
  },
  pGrab: {
    slow: false, button: 'context',
    can: (game, P) => P.buttons.context === 'pGrab' && P.chaosAt !== P.chaos.lead,
    done: (game, P) => !empty(game, P),
  },
  pSprint: {
    slow: false, button: 'sprint',
    can: (game, P, d) => !d.onLead && outPast(game, d) && !!P.buttons.sprint,
    stay: (game, P, d) => !d.onLead && outPast(game, d),
    done: (game, P, d) => !!d.sprinting,
  },
  pHide: {
    slow: false, button: null,
    can: (game, P, d) => chased(game, P, d),
    stay: (game, P, d) => after(game, P, d),
    done: game => hidden(game),
    at: (game, P, d) => nearestHide(game, d.x, d.z),
  },
  pJump: {
    slow: false, button: 'jump',
    can: (game, P) => nextStop(game) !== null,
    done: game => game.events.includes('skip'),
  },
};

function endHer(c, kept) {
  const H = c.her;
  if (kept) { H.want[H.on] = false; seen(c, H.on); }
  H.on = null; H.held = false; H.t = 0; H.free = 0; H.gap = TUNE.coach.her.gap;
}

function herFirsts(c, game, dt, v) {
  const H = c.her, P = game.asPeanut, d = game.dog, T = TUNE.coach;
  if (H.on && game.day && game.day.ended) endHer(c, true);
  if (!P || !game.parkChaosOn || !P.buttons || !game.day || game.day.ended) return v;
  if (H.gap > 0) H.gap = Math.max(0, H.gap - dt);
  for (const k of HER_FIRSTS) if (H.want[k] && H.on !== k && (HER[k].stay || HER[k].can)(game, P, d) && HER[k].done(game, P, d)) { H.want[k] = false; seen(c, k); }
  if (H.on) {
    const K = HER[H.on];
    H.held = !K.can(game, P, d);
    if (!H.held) H.t += dt;
    const long = K.slow ? T.slowFor : T.jumpFor;
    if (K.done(game, P, d) || game.fading || game.events.includes('skip') || H.t >= long - 1e-9) endHer(c, true);
    else if (H.held && !(K.stay || K.can)(game, P, d)) endHer(c, H.t >= T.her.min - 1e-9);
  }
  if (!H.on && H.gap <= 0 && !game.fading && (!game.talk || shouting(game.talk))) {
    for (const k of HER_FIRSTS) {
      if (!H.want[k]) continue;
      const can = HER[k].can(game, P, d);
      if (k === 'pJump') {
        H.free = can && herFree(game, P) ? H.free + dt : 0;
        if (H.free < T.jumpAfter - 1e-9) continue;
      } else if (!can) continue;
      H.on = k; H.t = 0;
      break;
    }
  }
  if (!H.on || H.held) return v;
  const K = HER[H.on];
  v.line = coachLine(H.on); v.what = H.on; v.button = K.button;
  if (K.at) v.at = K.at(game, P, d);
  return v;
}
