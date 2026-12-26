import { TUNE } from './tune.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { GLOATS, SAY, fillWho } from './peanutwords.js?v=0da81a3';
import { wriggleHook, sees } from './ownerbrain.js?v=0da81a3';
import { reactBody } from './ownlife.js?v=0da81a3';

const ONCE = new Set(['wrecked', 'stole', 'bench:jump', 'box:shred', 'tub:raid', 'stash', 'picnic:raid', 'picnic:pulled', 'game:wrecked', 'wriggle:free',
  'sniff:got']);
export const landed = e => ONCE.has(e) || e.startsWith('wreck:') || e.startsWith('pwreck:') || e.startsWith('stole:') || (e.startsWith('chain:') && e !== 'chain:take');
export const REACT_CUES = { take: 'headScratch', hands: 'clutch', groan: 'facepalm' };
const KINDS = Object.keys(REACT_CUES);
const EPS = 1e-9;

export function createWins(game) {
  return game.parkChaosOn && game.daily ? { strut: -1, react: -1, restT: 0, reactRestT: 0, n: 0, r: 0, last: -1, calm: 0,
    at: [0, 0], loot: null, held: null } : null;
}

export function stepWins(game, P, dt) {
  const W = P.wins;
  if (!W || !game.day || game.day.ended) return;
  const T = TUNE.asPeanut.loop, ev = P.ev, d = game.dog;
  if (W.restT > 0) W.restT -= dt;
  if (W.reactRestT > 0) W.reactRestT -= dt;
  let hit = false, chain = false;
  for (let i = 0; i < ev.length; i++) if (landed(ev[i])) { hit = true; if (ev[i].startsWith('chain:') || ev[i] === 'wriggle:free') chain = true; }
  W.calm = hit ? 0 : W.calm + dt;
  let fresh = false;
  if (hit) { W.held = null; W.at[0] = d.x; W.at[1] = d.z; W.loot = P.carry || null; }
  if (hit && W.restT <= EPS && W.strut < 0) { W.strut = T.wait; W.restT = T.rest; fresh = true; }
  if (hit && !chain && W.react < 0 && W.reactRestT <= EPS) W.react = T.after;
  if (W.strut >= 0 && !fresh) {
    const busy = d.cue && d.cue.kind && d.cue.kind !== 'strut' && d.cue.t < d.cue.dur;
    if (!busy || (W.strut -= dt) <= EPS) { W.strut = -1; strut(game, P, W); }
  }
  if (W.react >= 0 && (W.react -= dt) <= EPS) {
    W.react = -1;
    if (found(game, P, W.at[0], W.at[1], W.loot)) react(game, P, W);
    else W.held = { x: W.at[0], z: W.at[1], loot: W.loot, left: T.heldFor };
  } else if (W.held) {
    const H = W.held, b = P.brain;
    if ((H.left -= dt) <= EPS || (b && b.job)) W.held = null;
    else if (W.reactRestT <= EPS && found(game, P, H.x, H.z, H.loot) && react(game, P, W)) W.held = null;
  }
}
function found(game, P, x, z, loot) {
  const d = game.dog;
  return sees(game, x, z, false) || (!!loot && P.carry === loot && sees(game, d.x, d.z, false));
}

function strut(game, P, W) {
  const d = game.dog;
  cue(d, 'strut', TUNE.asPeanut.loop.strut);
  d.cue.how = W.n % 2 ? 'spin' : 'prance';
  W.n++;
  P.ev.push('strut');
  if ((game.thought && !game.thought.quiet) || (P.chains && P.chains.job)) return;
  let i = Math.floor(dateRand(game.date, 'gloat:' + W.n)() * GLOATS.length) % GLOATS.length;
  if (i === W.last) i = (i + 1) % GLOATS.length;
  W.last = i;
  game.thought = W.thought = { text: fillWho(GLOATS[i], game.who), t: TUNE.asPeanut.thoughts.for, pop: true };
  P.ev.push('thought');
}

function react(game, P, W) {
  const o = game.owner, d = game.dog, b = P.brain;
  if (o.inBed || o.couch === 'lie' || d.frenzy || game.match || game.fading || (b && (b.caught || b.getaway || b.job || b.wriggle))) return false;
  const k = KINDS[Math.floor(dateRand(game.date, 'react:' + W.r)() * KINDS.length) % KINDS.length];
  W.r++;
  W.reactRestT = TUNE.asPeanut.loop.reactRest;
  cue(o, REACT_CUES[k]);
  reactBody(game, o, k);
  if (!(game.msg.left > 0)) { game.msg.text = SAY.react[k]; game.msg.left = TUNE.game.msgSeconds; }
  P.ev.push('react:' + k);
  return true;
}

export function winsHook(game, kind) {
  const P = game.asPeanut, W = P && P.wins, d = game.dog, o = game.owner;
  if (!W) return;
  if (kind === 'wriggle') { wriggleHook(game); return; }
  if (kind === 'strut') { strut(game, P, W); return; }
  if (kind === 'react') {
    const b = P.brain;
    b.path = null; b.task = { id: 'shot', steps: [{ kind: 'stay', secs: 30 }], i: 0 }; b.stepT = 0;
    if (P.meal) P.meal.done = true;
    Object.assign(o, { x: d.x + 1.0, z: d.z + 0.2, vx: 0, vz: 0, couch: null });
    o.heading = Math.atan2(d.x - o.x, d.z - o.z);
    cue(o, REACT_CUES.hands, 4);
    game.msg.text = SAY.react.hands; game.msg.left = TUNE.game.msgSeconds;
  }
}
