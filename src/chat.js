import { slide, inRect } from './geom.js?v=dc17f8a';
import { easeAngle } from './ease.js?v=dc17f8a';
import { joinHug } from './peanut.js?v=dc17f8a';
import { LINES } from './chatwords.js?v=dc17f8a';
import { named } from './lang.js?v=dc17f8a';
import { myRects } from './game.js?v=dc17f8a';
import { sayInPerson } from './helper.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const AWAY = ['bath', 'ens', 'powder', 'front_yard', 'driveway', 'verge'];
const TURN = 10, STILL = 0.05;

export const theirLine = (name, pair) => named(name, LINES[pair][1]);

export function startChat(game) {
  game.chat = { phase: null, t: 0, talk: 0, pair: -1, last: -1, said: false, held: false, pauseWas: false };
  if (!game.helper) return;
  const at = [0, 0], R = TUNE.chat.reach, rank = TUNE.chat.rank, sight = g => g.sightRects;
  const atThem = g => { const p = g.helper.p; at[0] = p.x; at[1] = p.z; return at; };
  game.offers.push({ key: 'sayHi', at: atThem, reach: R, sight, rank, when: g => !g.chat.phase && canChat(g) });
  game.offers.push({ key: 'hug', at: atThem, reach: R, sight, rank,
    when: g => g.chat.phase === 'chat' && g.helper.p.pose !== 'sit' && canChat(g) });
}

export function canChat(game) {
  const h = game.helper, o = game.owner;
  if (!h || h.phase !== 'up' || h.trip) return false;
  const p = h.p, rooms = game.world.rooms;
  if (p.inBed || p.downT > 0) return false;
  if (o.inBed || o.couch || o.swimming || game.bump || game.fading || o.dizzy > 0 || game.use) return false;
  for (let i = 0; i < AWAY.length; i++) { const r = rooms[AWAY[i]]; if (r && inRect(p.x, p.z, r)) return false; }
  return true;
}

export function tapChat(game, key) {
  const c = game.chat, h = game.helper;
  if (!c || !h) return;
  if (key === 'sayHi') {
    const rand = game.rand || Math.random, n = LINES.length;
    let i = Math.floor(rand() * n) % n;
    if (i === c.last && n > 1) i = (i + 1 + Math.floor(rand() * (n - 1)) % (n - 1)) % n;
    Object.assign(c, { phase: 'chat', t: 0, talk: 0, pair: i, last: i, said: false });
    hold(game);
    say(game, LINES[i][0]);
    game.events.push('chat');
    return;
  }
  if (key === 'hug') {
    c.phase = 'hug'; c.t = 0;
    hold(game);
    game.owner.hug = true; h.p.hug = true;
    game.events.push('hug');
    if (joinHug(game.dog, game)) game.events.push('hug:join');
  }
}

export function stepChat(game, dt, move) {
  const c = game.chat;
  if (!c || !c.phase) return;
  const T = TUNE.chat, o = game.owner, p = game.helper.p;
  c.t += dt; c.talk += dt;
  const dx = p.x - o.x, dz = p.z - o.z, gap = Math.hypot(dx, dz);
  if (!canChat(game) || gap > T.leave) return stopChat(game);
  if (c.phase === 'hug' && Math.hypot(move.x, move.z) > STILL) return stopChat(game);
  if (gap > 1e-6) p.heading = easeAngle(p.heading, Math.atan2(-dx, -dz), TURN, dt);
  if (!c.said && c.talk >= T.line - 1e-9) { c.said = true; if (!sayInPerson(game, LINES[c.pair][1])) say(game, theirLine(p.name, c.pair)); }
  if (c.phase === 'chat') {
    if (Math.hypot(move.x, move.z) <= STILL && gap > 1e-6) o.heading = easeAngle(o.heading, Math.atan2(dx, dz), TURN, dt);
    if (c.t >= 2 * T.line - 1e-9) stopChat(game);
    return;
  }
  if (gap > 1e-6) o.heading = easeAngle(o.heading, Math.atan2(dx, dz), TURN, dt);
  const k = Math.min(T.step * dt, gap - T.close);
  if (k > 1e-6) [o.x, o.z] = slide(o.x, o.z, dx / gap * k, dz / gap * k, TUNE.body.r, myRects(game));
  if (c.t >= T.hug - 1e-9) stopChat(game);
}

export function stopChat(game) {
  const c = game.chat;
  if (!c || !c.phase) return;
  c.phase = null; c.t = 0;
  game.owner.hug = false;
  const h = game.helper;
  if (h) { h.p.hug = false; if (c.held) h.p.pause = c.pauseWas; }
  c.held = false;
}

function hold(game) {
  const c = game.chat, p = game.helper.p;
  if (c.held) return;
  c.held = true; c.pauseWas = p.pause; p.pause = true;
  p.vx = p.vz = 0;
}

function say(game, text) { game.msg.text = text; game.msg.left = TUNE.chat.line; }
