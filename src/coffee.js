import { TUNE } from './tune.js?v=0da81a3';
import { cue } from './react.js?v=0da81a3';

const K = () => TUNE.ownerDay.coffee;
const EPS = 1e-9;

export function fillCup(game) {
  game.cup = { state: 'filling', sips: 0, t: 0 };
}

export function madeCup(game) {
  game.cup = { state: 'held', sips: 0, t: 0 };
  game.owner.hands = 'coffee';
  cue(game.owner, 'sip', K().lift);
  game.events.push('coffee:made');
}

export function stepCup(game, dt) {
  const c = game.cup;
  if (!c) return;
  if (c.state === 'filling') {
    const u = game.use;
    if (!u || u.id !== 'coffee') { game.cup = null; return; }
    c.t = u.t;
    return;
  }
  if (c.state === 'held') {
    c.t += dt;
    if (game.asPeanut && c.t >= K().lift - EPS) sip(game, c);
    return;
  }
  if (c.state !== 'drinking') return;
  if ((c.t += dt) < K().sipFor - EPS) return;
  if (c.sips < K().sips) { sip(game, c); return; }
  game.cup = { state: 'back', sips: c.sips, t: 0 };
  if (game.owner.hands === 'coffee') game.owner.hands = null;
  game.events.push('coffee:done');
}

function sip(game, c) {
  c.state = 'drinking'; c.t = 0; c.sips++;
  cue(game.owner, 'sip', K().sipFor);
  game.events.push('coffee:sip');
}

export function drinkCup(game) {
  const c = game.cup;
  if (!c || c.state !== 'held') return false;
  sip(game, c);
  return true;
}

export function clearCup(game) {
  if (game.cup && game.cup.state !== 'back') game.cup = null;
  if (game.owner && game.owner.hands === 'coffee') game.owner.hands = null;
}

export function cupFill(game) {
  const c = game.cup;
  if (!c || c.state !== 'filling') return null;
  return Math.min(1, c.t / (TUNE.things.seconds.coffee || 1));
}

export function cupOffer() {
  const me = [0, 0];
  return { key: 'drink', reach: Infinity, sight: false, aside: true, get rank() { return K().rank; },
    at: g => { me[0] = g.owner.x; me[1] = g.owner.z; return me; },
    when: g => !!g.cup && g.cup.state === 'held' && g.owner.hands === 'coffee' && !g.asPeanut };
}

export function cupHook(game, arg) {
  if (arg !== 'fill') { madeCup(game); game.cup.t = K().lift; game.owner.cue.kind = ''; return; }
  const o = game.owner, e = game.offers.find(q => q.key === 'use:coffee');
  if (!e) return;
  Object.assign(o, { x: e.spot.at[0], z: e.spot.at[1], vx: 0, vz: 0, inBed: false, couch: false });
  o.heading = Math.atan2(e.spot.look[0] - o.x, e.spot.look[1] - o.z);
  game.use = { id: 'coffee', thing: e.thing, spot: e.spot, t: TUNE.things.seconds.coffee / 2, x: o.x, z: o.z };
  fillCup(game);
  game.cup.t = game.use.t;
}
