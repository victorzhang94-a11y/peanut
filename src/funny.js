import { TUNE } from './tune.js?v=dc17f8a';
import { los } from './geom.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { said } from './quiet.js?v=dc17f8a';
import { atHome } from './peanut/player.js?v=dc17f8a';
import { acting } from './doing.js?v=dc17f8a';
import { FUNNY, DOG_WHO } from './funnywords.js?v=dc17f8a';
import { frenzied } from './speech.js?v=dc17f8a';
import { hereWith, hears, sayable, fresh, once } from './withher.js?v=dc17f8a';

const EPS = 1e-9;
const X = () => TUNE.funny;
const sight = game => game.sightRects || game.world.walls;
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const seen = (game, a, b) => los(a.x, a.z, b.x, b.z, sight(game));
const up = p => !!p && !p.inBed && p.couch !== 'lie' && !p.ground && !(p.downT > 0) && !p.swimming && !p.sitDown;
export const clear = game => !said(game) && !game.asking && !game.fading && !frenzied(game) && !busyOver(game);
const busyOver = game => { const D = game.dodgy; return !!D && D.awake && (!!D.scene || D.yard.n > 0); };
const hours = game => clockHours(game.day);


export const EMOJI = [
  ['😱', ['out:bolt', 'escaped', 'nearMiss', 'bumped:peanut']],
  ['😂', ['tow:stumble', 'her:dizzy', 'loose:bump', 'habit:zoomies', 'chaos:pool', 'flock:hit']],
  ['💢', ['bins:tipped', 'pot:dig', 'fridge:sausages', 'grubby:couch', 'burst', 'wrecked', 'wreck:', 'pwreck:', 'box:shred', 'tub:raid',
    'picnic:raid', 'game:wrecked', 'loose:bite']],
  ['😍', ['sit:yes', 'trick:show', 'chair:cuddle', 'nap:cuddle', 'hug:join', 'moment:lapCall', 'lap:up']],
  ['😮', ['discover:carry', 'secret:found', 'scent:found', 'parkfind:found', 'sniff:find', 'find:', 'garden:found']],
  ['💦', ['hose:yip', 'hose:lunge']],
  ['🙄', ['recall:look', 'sit:no']],
];
const MESSY = '💢';
export function emojiOf(e) {
  for (let i = 0; i < EMOJI.length; i++) {
    const list = EMOJI[i][1];
    for (let j = 0; j < list.length; j++) if (list[j].endsWith(':') ? e.startsWith(list[j]) : e === list[j]) return EMOJI[i][0];
  }
  return null;
}
export const emojis = game => (game.funny ? game.funny.emoji : []);

const people = game => {
  const out = [game.owner];
  if (game.helper && game.helper.p && !game.cast.includes(game.helper.p)) out.push(game.helper.p);
  for (let i = 0; i < game.cast.length; i++) out.push(game.cast[i]);
  return out;
};
function emojiStep(game, F, dt) {
  const E = X().emoji, d = game.dog;
  for (const [p, s] of F.cool) if (s - dt <= EPS) F.cool.delete(p); else F.cool.set(p, s - dt);
  for (let i = F.emoji.length - 1; i >= 0; i--) if ((F.emoji[i].t -= dt) <= EPS) F.emoji.splice(i, 1);
  const ev = game.events;
  let e = null;
  for (let i = 0; i < ev.length && !e; i++) e = emojiOf(ev[i]);
  for (let i = 0; i < ev.length; i++) if (emojiOf(ev[i]) === MESSY) F.messAt = F.t;
  if (!e) return;
  const who = people(game).filter(p => up(p) && apart(p, d) <= E.see + EPS && !F.cool.has(p) && seen(game, p, d))
    .sort((a, b) => apart(a, d) - apart(b, d)).slice(0, E.most);
  for (const p of who) { F.emoji.push({ p, e, t: E.for }); F.cool.set(p, E.cool); }
}


export function createFunny(game) {
  if (!game.parkChaosOn || !game.daily) return null;
  return { t: 0, gapT: Infinity, seq: null, still: new Map(), dogAt: -Infinity, dogN: 0, strangers: new Set(), jokes: new Set(), jokeAt: -Infinity,
    alone: 0, fenceN: 0, fenceAt: -Infinity, dogs: new Set(), messAt: -Infinity, emoji: [], cool: new Map() };
}

export function say(game, p, text) {
  game.talk = { who: p.id || (p === game.dog ? 'peanut' : 'owner'), role: 'funny', text, t: TUNE.talk.for, p };
  game.events.push('talk:funny');
  return game.talk;
}
function start(game, F, kind, lines) {
  for (const l of lines) once(game, l[1]);
  F.seq = { kind, lines, i: 0, t: 0, line: say(game, lines[0][0], lines[0][1]) };
}
function play(game, F, dt) {
  const S = F.seq;
  if (game.talk === S.line) return;
  if (S.i + 1 >= S.lines.length) { F.seq = null; F.gapT = 0; return; }
  if ((S.t += dt) > X().replyWait + EPS) { F.seq = null; F.gapT = 0; return; }
  if (S.t >= X().reply - EPS && clear(game)) { S.i++; S.t = 0; S.line = say(game, S.lines[S.i][0], S.lines[S.i][1]); }
}

function owners(game) {
  const out = [];
  const o = game.owner, h = game.helper;
  if (up(o) && !(o.couch) && !(!game.asPeanut && acting(game))) out.push(o);
  if (h && h.p && h.phase === 'up' && !h.trip && !h.swim && up(h.p) && !(game.chat && game.chat.phase)) out.push(h.p);
  return out;
}
const pick = (game, salt, n, k) => (Math.min(n - 1, Math.floor(dateRand(game.date, salt + (game.mornings ? ':' + game.mornings : ''))() * n)) + k) % n;
function next(game, n, k, text, fits = () => true) { for (let j = 0; j < n; j++) { const i = (k + j) % n; if (fits(i) && fresh(game, text(i))) return i; } return -1; }

function dogVoice(game, F) {
  const D = X().dogVoice, d = game.dog, h = hours(game);
  if (h - F.dogAt < D.everyH - EPS) return false;
  const p = owners(game).find(q => apart(q, d) <= D.near + EPS && (F.still.get(q) || 0) >= X().still - EPS && seen(game, q, d) && sayable(game, FUNNY.dogVoice[0], q));
  if (!p) return false;
  const list = FUNNY.dogVoice, n = list.length, q = pick(game, 'funny:dog', n, F.dogN);
  const fits = i => (i !== 0 || h < D.morningTo) && (i !== 2 || h >= D.lazyFrom) && (i !== 3 || F.t - F.messAt <= D.messFor + EPS);
  for (let j = 0; j < n; j++) {
    const i = (q + j) % n;
    if (!fits(i) || !fresh(game, list[i])) continue;
    F.dogN += j + 1; F.dogAt = h;
    start(game, F, 'dogVoice', [[p, list[i]]]);
    return true;
  }
  return false;
}

const STRANGER = new Set(['walker', 'parent', 'retiree', 'passer', 'jogger', 'runner']);
const scripted = (game, q) => q.pause || (q.cue && q.cue.kind && q.cue.t < q.cue.dur) || (game.life && game.life.pram && game.life.pram.p === q && !game.life.pram.sniffed);
function strangers(game, F) {
  const d = game.dog, near = X().stranger.near;
  const p = game.cast.find(q => STRANGER.has(q.kind) && !(game.helper && q === game.helper.p) && !F.strangers.has(q.id || q) && up(q)
    && !scripted(game, q) && apart(q, d) <= near + EPS && seen(game, q, d) && sayable(game, FUNNY.strangers[0], q));
  if (!p) return aloneWith(game, F);
  F.strangers.add(p.id || p);
  const list = FUNNY.strangers, i = next(game, list.length, pick(game, 'funny:stranger', list.length, F.strangers.size - 1), j => list[j]);
  if (i < 0) return false;
  start(game, F, 'stranger', [[p, list[i]]]);
  return true;
}

function aloneWith(game, F) {
  const o = game.owner, A = X().alone;
  if (game.asPeanut || F.alone >= A.perDay || !(o.z < game.fence) || !up(o) || o.couch || hereWith(game)) return false;
  const p = game.cast.find(q => STRANGER.has(q.kind) && !(game.helper && q === game.helper.p) && !F.strangers.has(q.id || q) && up(q) && !q.robbed && !q.uproar
    && !scripted(game, q) && apart(q, o) <= A.near + EPS && seen(game, q, o) && (q.kind !== 'retiree' ? F.alone < FUNNY.alone.length : true));
  if (!p) return false;
  F.strangers.add(p.id || p);
  if (p.kind === 'retiree') { start(game, F, 'alone', [[p, FUNNY.bench[0]]]); return true; }
  const l = FUNNY.alone[pick(game, 'funny:alone', FUNNY.alone.length, F.alone++)];
  start(game, F, 'alone', l[1] ? [[p, l[0]], [o, l[1]]] : [[p, l[0]]]);
  return true;
}

function jokes(game, F) {
  const J = X().jokes, h = game.helper, o = game.owner, d = game.dog, now = hours(game);
  if (!h || h.phase !== 'up' || h.trip || h.swim || now - F.jokeAt < J.everyH - EPS) return false;
  const q = h.p;
  if (!up(o) || !up(q) || !atHome(game, o.x, o.z) || !atHome(game, q.x, q.z) || apart(o, q) > J.near + EPS || !seen(game, o, q)) return false;
  const list = FUNNY.jokes, n = list.length, k = pick(game, 'funny:jokes', n, 0);
  for (let j = 0; j < n; j++) {
    const i = (k + j) % n;
    if (F.jokes.has(i)) continue;
    F.jokes.add(i); F.jokeAt = now;
    const a = apart(o, d) <= apart(q, d) ? o : q, b = a === o ? q : o;
    start(game, F, 'jokes', [[a, list[i][0]], [b, list[i][1]]]);
    return true;
  }
  return false;
}

function fence(game, F) {
  const C = X().fence, now = hours(game);
  if (F.fenceN >= C.perDay || now - F.fenceAt < C.everyH - EPS) return false;
  const nb = game.cast.find(p => p.kind === 'neighbour' && !p.id.startsWith('far:') && up(p) && hears(game, p));
  if (!nb) return false;
  const all = [game.owner]; if (game.helper && game.helper.phase === 'up') all.push(game.helper.p);
  const o = all.filter(p => up(p) && apart(p, nb) <= C.near + EPS).sort((a, b) => apart(a, nb) - apart(b, nb))[0];
  if (!o) return false;
  const list = FUNNY.fence, i = next(game, list.length, pick(game, 'funny:fence', list.length, F.fenceN), j => list[j][0]);
  if (i < 0) return false;
  F.fenceN++; F.fenceAt = now;
  const lines = [[nb, list[i][0]]];
  if (list[i][1]) lines.push([o, list[i][1]]);
  start(game, F, 'fence', lines);
  return true;
}

const ballIn = game => !!((game.ball && game.ball.state === 'mouth') || (game.parkBall && game.parkBall.state === 'mouth'));
function dogs(game, F) {
  const d = game.dog, near = X().dogs.near, all = game.parkDogs.concat(game.fenceDog ? [game.fenceDog] : []);
  const dog = all.find(g => !F.dogs.has(g.id) && apart(g, d) <= near + EPS && sayable(game, FUNNY.dogs[0][0], g));
  if (!dog) return false;
  F.dogs.add(dog.id);
  const list = FUNNY.dogs, n = list.length, k = pick(game, 'funny:dogs:' + dog.id, n, 0);
  const fits = i => (i !== 1 || ballIn(game)) && (i !== 2 || dog.level === 'calm');
  const i = next(game, n, k, j => list[j][0], fits);
  if (i < 0) return false;
  start(game, F, 'dogs', list[i].map((text, m) => [DOG_WHO[i][m] === 'her' ? d : dog, text]));
  return true;
}

export function stepFunny(game, dt) {
  const F = game.funny;
  if (!F || !game.day || game.day.ended || !(dt > 0) || (game.asPeanut && game.asPeanut.ended)) return;
  F.t += dt;
  emojiStep(game, F, dt);
  for (const p of [game.owner, game.helper && game.helper.p]) {
    if (!p) continue;
    const v = Math.hypot(p.vx || 0, p.vz || 0);
    F.still.set(p, v < 0.15 ? (F.still.get(p) || 0) + dt : 0);
  }
  if (F.seq) { play(game, F, dt); return; }
  if (!game.chatter) return;
  if ((F.gapT += dt) < X().gap - EPS || !clear(game)) return;
  if (!dogs(game, F) && !strangers(game, F) && !fence(game, F) && !jokes(game, F)) dogVoice(game, F);
}

export function funnyHook(game, what) {
  const F = game.funny, d = game.dog;
  if (!F) return;
  const p = game.asPeanut ? game.owner : game.helper && game.helper.p;
  const by = q => Object.assign(d, { x: q.x + 0.9, z: q.z + 0.3, vx: 0, vz: 0, path: null, target: null });
  if (what === 'voice' && p) { by(p); start(game, F, 'dogVoice', [[p, FUNNY.dogVoice[4]]]); game.talk.t = 60; }
  else if (what === 'emoji' && p) {
    by(p);
    for (const q of [p, game.owner]) if (!F.emoji.some(x => x.p === q)) F.emoji.push({ p: q, e: '😍', t: 60 });
  } else if (what === 'dog') {
    const g = game.parkDogs.slice().sort((a, b) => apart(a, d) - apart(b, d))[0];
    if (!g) return;
    Object.assign(g, { x: d.x + 1, z: d.z + 0.4 });
    F.dogs.add(g.id);
    start(game, F, 'dogs', FUNNY.dogs[0].map((text, m) => [DOG_WHO[0][m] === 'her' ? d : g, text]));
    game.talk.t = 60;
  }
}
