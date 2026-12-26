import { TUNE } from './tune.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { los } from './geom.js?v=0da81a3';
import { clockHours, setClock } from './day.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { PARTNER } from './ownerwords.js?v=0da81a3';
import { sitChair, robotMade } from './jobs.js?v=0da81a3';
import { scheduleOf, sayInPerson } from './helper.js?v=0da81a3';
import { note, CRIMES } from './ownerday.js?v=0da81a3';

const T = () => TUNE.ownerDay.partner;
const partnerOf = game => (game.ownerDay && game.ownerDay.partner) || null;
const KINDS = ['laugh', 'point', 'film'];
const AT_HER = new Set(KINDS), AT_YOU = new Set(['highFive', 'wave', 'smile']);

export function createPartner(game) {
  if (!game.ownerDayOn || !game.daily || !game.helper) return null;
  const T0 = T();
  return { coffee: false, fiveT: T0.five.rest, waveT: T0.wave.rest, seen: false, n: 0, sipT: 0, smile: false, goal: { x: 0, z: 0, speed: 0, stop: 0, face: [0, 0] } };
}

export function busy(game, { swim = false, bed = false } = {}) {
  const h = game.helper;
  if (!h) return true;
  const p = h.p, lying = bed && h.phase === 'bed';
  return (h.phase !== 'up' && !lying) || (!!p.inBed && !lying) || !!h.trip || (!swim && (!!h.swim || !!p.swimming)) || !!(game.chat && game.chat.phase) || p.downT > 0;
}

const live = game => !!game.day && !game.day.ended && !game.asPeanut;
const NAMED = /^\{Name\}[:：]\s*/;
const say = (game, line) => { if (!sayInPerson(game, line.replace(NAMED, ''))) { game.msg.text = line.replace('{Name}', game.helper.p.name); game.msg.left = TUNE.game.msgSeconds; } };
export const sight = game => game.sightRects || game.world.walls;
const seeing = (game, a, b) => los(a.x, a.z, b.x, b.z, sight(game));
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function stepPartner(game, dt, from) {
  const P = partnerOf(game);
  if (!P || !live(game) || !(dt > 0)) return;
  const h = game.helper, p = h.p, o = game.owner, X = T();
  P.fiveT += dt; P.waveT += dt;
  if (game.chat && game.chat.phase) P.waveT = 0;
  const idle = !busy(game);
  let reacted = reacting(p);
  for (let i = from; i < game.events.length; i++) {
    const e = game.events[i];
    if (idle && e.startsWith('job:done:') && !robotMade(game.events, i)) highFive(game, P, X);
    else if (idle && !reacted && CRIMES[e] && apart(p, game.dog) <= X.react.near && seeing(game, p, game.dog)) { react(game, P); reacted = true; }
  }
  const view = apart(p, o) <= X.wave.near && seeing(game, p, o);
  if (idle && view && !P.seen && P.waveT >= X.wave.rest) {
    P.waveT = 0; P.smile = true;
    cue(p, 'wave');
    game.events.push('partner:wave');
  } else if (P.smile && !hasCue(p, 'wave')) { P.smile = false; if (idle) cue(p, 'smile'); }
  P.seen = view;
  coffee(game, P, idle, dt, X);
  face(game, P, idle);
}

function highFive(game, P, X) {
  const p = game.helper.p, o = game.owner;
  if (P.fiveT < X.five.rest || p.pose !== 'stand' || apart(p, o) > X.five.near || !seeing(game, p, o)) return;
  P.fiveT = 0; P.waveT = 0; P.smile = false;
  cue(p, 'highFive'); cue(o, 'highFive');
  game.events.push('partner:five');
  say(game, PARTNER.five);
}

function react(game, P) {
  const kind = KINDS[Math.min(KINDS.length - 1, Math.floor(dateRand(game.date, 'partnerReact:' + P.n)() * KINDS.length))], p = game.helper.p;
  P.n++; P.smile = false;
  if (kind === 'film') { cue(p, 'film', T().react.filmFor); say(game, PARTNER.film); } else cue(p, kind);
  game.events.push('partner:' + kind);
}

function coffee(game, P, idle, dt, X) {
  const h = game.helper, J = game.jobs;
  if (!(J && J.chair && idle && h.key === 'deck' && h.at === h.w.deck)) { P.sipT = 0; return; }
  if (!P.coffee) {
    P.coffee = true; P.sipT = 0;
    game.events.push('coffee:together');
    say(game, PARTNER.coffee);
    note(game, 'coffee');
    sip(game);
  } else if ((P.sipT += dt) >= X.sipEvery - 1e-9) { P.sipT = 0; sip(game); }
}
function sip(game) { cue(game.helper.p, 'sip'); cue(game.owner, 'sip'); }

const hasCue = (b, kind) => !!b.cue && b.cue.kind === kind;
const reacting = p => !!p.cue && AT_HER.has(p.cue.kind);

function face(game, P, idle) {
  const h = game.helper, p = h.p, g = P.goal, c = p.cue, kind = c && c.kind;
  const at = kind && (AT_HER.has(kind) ? game.dog : AT_YOU.has(kind) ? game.owner : null);
  if (at && idle && p.pose === 'stand' && h.at && (!p.goal || p.goal === g) && !p.pause) {
    g.x = p.x; g.z = p.z; g.face[0] = at.x; g.face[1] = at.z;
    p.goal = g;
  } else if (p.goal === g) p.goal = null;
}

export function leavePartner(game) {
  const P = partnerOf(game);
  if (!P) return;
  const p = game.helper.p;
  P.sipT = 0; P.smile = false;
  if (p.goal === P.goal) p.goal = null;
  if (p.cue && (AT_HER.has(p.cue.kind) || AT_YOU.has(p.cue.kind) || p.cue.kind === 'sip')) p.cue.kind = '';
}

export function partnerHook(game) {
  const P = partnerOf(game), h = game.helper, J = game.jobs;
  if (!P || !h || !J || !game.day) return;
  const w = h.w.deck, p = h.p, o = game.owner, hour = clockHours(game.day);
  const S = scheduleOf(game), i = S.findIndex(e => e[1] === 'deck');
  if (i >= 0 && (hour < S[i][0] || hour >= S[i + 1][0])) setClock(game, S[i][0] + 0.1);
  h.phase = 'up'; h.trip = null; h.swim = null; h.key = 'deck'; h.at = w; h.seat = null;
  Object.assign(p, { x: w.x, z: w.z, vx: 0, vz: 0, heading: Math.atan2(w.face[0] - w.x, w.face[1] - w.z), pose: 'stand', path: null, goal: null, spot: w, inBed: false, mug: true,
    pause: false, still: false, onFloor: false });
  if (!J.chair) { Object.assign(o, { x: J.chairSpot.at[0], z: J.chairSpot.at[1], vx: 0, vz: 0, inBed: false, couch: false }); sitChair(game); }
}
