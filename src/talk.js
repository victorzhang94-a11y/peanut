import { dateRand } from './parkwalk.js?v=dc17f8a';
import { sayText } from './texts.js?v=dc17f8a';
import { YARD } from './jobs.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { los } from './geom.js?v=dc17f8a';
import { surgedAt } from './bikesurge.js?v=dc17f8a';
import { startVisit } from './visitor.js?v=dc17f8a';
import { go } from './peanut/core.js?v=dc17f8a';
import { NEXT } from './ownerwords.js?v=dc17f8a';
import { GREET } from './parkwords.js?v=dc17f8a';
import { MESSAGES, msgKey } from './game.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';
import { overlay } from './lang.js?v=dc17f8a';
import { sayable, words, fresh, once } from './withher.js?v=dc17f8a';
import * as ZH from './zh/talk.js?v=dc17f8a';

const EPS = 1e-6;

export const LINES_EN = {
  visitor: ["Is she friendly? She looks friendly. She's coming fast.", 'Hi Peanut! Remember me?'],
  kid: ["Can I pat her? I'm patting her.", "What's her name? Peanut! Like the butter!", 'Mum! Mum! A dog! Look!'],
  friend: ["He's usually shy. Apparently not today.", "Same time tomorrow? They'd like that.", 'What is she? ... Lovely. What is she though?'],
  cyclist: ["On your right! On your right! Your dog's not!", 'Morning! Oh. Okay. Morning to you too, dog.', 'Keep her close, mate!'],
};
export const LINES = overlay(LINES_EN, ZH.LINES);
words('TALK', LINES_EN, LINES);
export const NEXT_DOOR_EN = {
  ball: 'Is this hers? It came over the fence. With some force.',
  parcel: 'Have you seen a parcel? Small box. Bit chewed maybe.',
};
export const NEXT_DOOR = overlay(NEXT_DOOR_EN, ZH.NEXT_DOOR);
words('NEXT_DOOR', NEXT_DOOR_EN, NEXT_DOOR);
export const ROLES = ['visitor', 'kid', 'kids', 'friend', 'cyclist'];

const DOOR = new Set(['path', 'ring', 'hand', 'in', 'sit']);
const KID_SAYS = [new Set(['pat']), new Set(['ask', 'step', 'wait', 'pat'])];
const CLOSE = new Set(['step', 'wait']);
const FADES = ['retry', 'skip', 'lieDown'];
const ALL = { visitor: [0, 1], kid: [0, 1], kids: [2], friend: [0, 1, 2], cyclist: [0, 1, 2] }, STRANGER = [0];
const FROM = { kids: 'kid' };
const textOf = (role, i) => LINES[FROM[role] || role][i];

export function createTalk(game) {
  if (!game.talkOn || !game.daily) return null;
  const per = v => Object.fromEntries(ROLES.map(r => [r, v]));
  return { met: per(null), n: per(0), r: per(null), meet: per(null), last: per(null), age: per(0), of: per(null),
    was: { kid: false, friend: false }, asks: { kid: 0, friend: 0 }, ballAt: null, ball: false, parcel: false };
}

export function talkIndex(date, role, n, k) {
  return (Math.min(n - 1, Math.floor(dateRand(date, 'talk:' + role)() * n)) + k) % n;
}

export const talker = game => (game.talk && game.talk.p) || null;
export const talkLine = game => (game.talk ? game.talk.text : '');

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const up = p => !!p && !(p.downT > 0) && !p.sitDown;

function meeting(game, T, role) {
  const d = game.dog;
  if (role === 'visitor') {
    const v = game.visit;
    T.meet.visitor = v;
    return v && DOOR.has(v.phase) && game.cast.includes(v.p) ? v.p : null;
  }
  if (role === 'kid') {
    let k = null;
    for (let i = 0; i < game.cast.length; i++) if (game.cast[i].id === 'kid') { k = game.cast[i]; break; }
    const on = !!k && !!k.asking;
    if (on && !T.was.kid) T.asks.kid++;
    T.was.kid = on; T.meet.kid = T.asks.kid;
    return on ? k : null;
  }
  if (role === 'kids') {
    let k = null;
    for (let i = 0; i < game.cast.length && !k; i++) { const c = game.cast[i]; if (c.grown && c.kind === 'kid' && c.phase === 'come' && up(c)) k = c; }
    if (k) T.meet.kids = k.grown;
    return k;
  }
  if (role === 'friend') {
    let q = null, on = false;
    if (game.asPeanut) {
      for (let i = 0; i < game.parkDogs.length; i++) if (game.parkDogs[i].id === 'daisy') { q = game.parkDogs[i]; break; }
      on = !!q && q.friendT > 0;
    } else if (d.state === 'greet' && d.greet) {
      for (let i = 0; i < game.parkDogs.length; i++) if (game.parkDogs[i].id === d.greet) { q = game.parkDogs[i]; break; }
      on = !!q;
    }
    if (on && !T.was.friend) T.asks.friend++;
    T.was.friend = on; T.meet.friend = T.asks.friend;
    const w = on ? q.owner : null;
    return w && game.cast.includes(w) ? w : null;
  }
  if (game.asPeanut) return null;
  const p = surgedAt(game);
  T.meet.cyclist = p;
  return p && game.cast.includes(p) ? p : null;
}

function fits(game, role, p, i) {
  const d = game.dog;
  if (role !== 'kid' && !fresh(game, textOf(role, i))) return false;
  if (!up(p) || !sayable(game, textOf(role, i), p, role === 'kids' ? TUNE.talk.see : undefined)) return false;
  if (role === 'visitor') {
    const g = dist(d, p);
    if (g > TUNE.talk.near + EPS || !los(d.x, d.z, p.x, p.z, game.sightRects)) return false;
    return i === 1 || ((p.x - d.x) * d.vx + (p.z - d.z) * d.vz) / Math.max(g, EPS) >= TUNE.talk.fast - EPS;
  }
  if (role === 'kid') return KID_SAYS[i].has(p.phase);
  if (role === 'kids') return dist(d, p) <= TUNE.talk.see + EPS && los(d.x, d.z, p.x, p.z, game.sightRects);
  if (role === 'friend') return !game.asPeanut || dist(d, p) <= TUNE.talk.near + EPS;
  return true;
}

function near(game, role, p) {
  const d = game.dog;
  if (!up(p)) return false;
  if (role === 'visitor') return dist(d, p) <= TUNE.talk.near + EPS && los(d.x, d.z, p.x, p.z, game.sightRects);
  if (role === 'kid') return CLOSE.has(p.phase);
  return true;
}
const GOING = new Set(['lunge', 'jump', 'rush']);
const missed = (game, role, p) => role === 'kid' && game.dog.mark === p && GOING.has(game.dog.state);

const dogOf = (game, p) => p === game.dog || game.parkDogs.includes(p) || p === game.fenceDog;
const may = (game, role) => (role === 'visitor' && game.visit && game.visit.kind !== 'guest' ? STRANGER : ALL[role]);

function say(game, T, role, p, i) {
  once(game, textOf(role, i));
  game.talk = { who: p.id, role, text: textOf(role, i), t: TUNE.talk.for, p };
  game.events.push('talk:' + role);
  T.met[role] = T.meet[role]; T.n[role]++; T.last[role] = i;
}

export function stepTalk(game, dt, from = 0) {
  const T = game.chatter;
  if (!T) return;
  const ev = game.events, ended = !game.day || game.day.ended || (game.asPeanut && game.asPeanut.ended);
  let fade = false;
  for (let i = from; i < ev.length; i++) if (FADES.includes(ev[i])) fade = true;
  const L = game.talk;
  if (L && ((L.t -= dt) <= EPS || ended || fade || (L.p !== game.owner && !L.door && !game.cast.includes(L.p) && !dogOf(game, L.p)))) game.talk = null;
  if (ended) return;
  for (let r = 0; r < ROLES.length; r++) {
    const role = ROLES[r], p = meeting(game, T, role);
    if (T.of[role] !== T.meet[role]) { T.of[role] = T.meet[role]; T.age[role] = 0; }
    if (!p || fade || T.met[role] === T.meet[role]) continue;
    if (near(game, role, p)) T.age[role] += dt;
    if ((game.talk && game.talk.role !== 'funny') || (role === 'kid' && askUp(game))) continue;
    const lines = may(game, role), n = lines.length, at = lines.indexOf(T.last[role]);
    if (T.r[role] === null) T.r[role] = dateRand(game.date, 'talk:' + role)();
    const q = at < 0 ? Math.min(n - 1, Math.floor(T.r[role] * n)) : (at + 1) % n;
    const late = T.age[role] >= TUNE.talk.wait - EPS || missed(game, role, p);
    for (let j = 0; j < (late ? n : 1); j++) if (fits(game, role, p, lines[(q + j) % n])) { say(game, T, role, p, lines[(q + j) % n]); break; }
  }
  oneLine(game);
  if (!game.asPeanut && game.ownerDay) nextDoor(game, T, from);
}

const askUp = game => { const k = msgKey(game); return k ? k === 'ask:kid' : !!game.msg && game.msg.left > 0 && game.msg.text === MESSAGES['ask:kid']; };

function oneLine(game) {
  const L = game.talk, m = game.msg;
  if (!L || !m || !(m.left > 0)) return;
  if (L.role === 'kid' && askUp(game)) game.talk = null;
  else if (L.role === 'friend' && GREET.includes(m.text)) m.left = 0;
}

function nextDoor(game, T, from) {
  const ev = game.events, hour = clockHours(game.day);
  for (let i = from; i < ev.length; i++) {
    const e = ev[i];
    if ((e === 'thrown' || e === 'kicked') && T.ballAt === null && YARD.has(game.room) && game.room !== 'side_path') T.ballAt = hour;
    else if (e === 'nextParcel:shred' && !T.parcel) T.parcel = sayText(game, NEXT.from + NEXT_DOOR.parcel);
  }
  if (T.ballAt !== null && !T.ball && hour >= Math.max(TUNE.talk.ballFrom, Math.floor(T.ballAt + EPS) + 1) - EPS) T.ball = sayText(game, NEXT.from + NEXT_DOOR.ball);
}

export function talkHook(game, role) {
  const T = game.chatter, o = game.owner, d = game.dog;
  if (!T || !game.day) return;
  const still = { vx: 0, vz: 0, path: null, target: null, inBed: false, couch: false, ground: false };
  let p = null;
  if (role === 'visitor') {
    const v = startVisit(game), w = v.w;
    p = v.p;
    Object.assign(p, { x: w.doorOut[0], z: w.doorOut[1], heading: 0, goal: null });
    v.phase = 'ring'; v.t = 0;
    if (!w.front.open) w.front.open = true;
    Object.assign(d, still, { x: w.door[0] + 0.3, z: w.door[1] + 0.9, heading: Math.PI, onLead: false, state: 'roam', stateT: 0 });
    Object.assign(o, still, { x: w.door[0] - 0.6, z: w.door[1] + 2.4, heading: Math.PI });
    game.leadAt = 'hook';
  } else if (role === 'kid') {
    const sh = game.world.street.playground;
    p = game.cast.find(q => q.id === 'kid');
    if (!p) return;
    const z = (sh[1] + sh[3]) / 2;
    Object.assign(o, still, { x: sh[2] + 2.6, z: z - 0.6, heading: -Math.PI / 2 });
    Object.assign(d, still, { x: sh[2] + 1.6, z, heading: -Math.PI / 2, onLead: true, zoom: 0, settle: 1 });
    game.leadAt = 'dog';
    go(d, 'sit', game);
    Object.assign(p, { x: sh[2] + 0.4, z, heading: Math.PI / 2, phase: 'ask', asking: true, askT: 0, goal: null });
    T.was.kid = true;
  } else return;
  T.meet[role] = role === 'visitor' ? game.visit : T.asks[role];
  const lines = may(game, role), i = lines[talkIndex(game.date, role, lines.length, T.n[role])];
  say(game, T, role, p, i);
  oneLine(game);
}
