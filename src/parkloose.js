import { inRect, los } from './geom.js?v=f075809';
import { jumpedOn, dropCarry, onLadder, createPerson, addPerson } from './people.js?v=f075809';
import { cue } from './react.js?v=f075809';
import { mishap } from './day.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { overlay } from './lang.js?v=f075809';
import { words } from './withher.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';
import * as ZH from './zh/parkloose.js?v=f075809';

export const LOOSE_EN = {
  hey: 'Hey!',
  complain: ['Is that your dog?!', 'Whose dog is this?!', 'Get your dog!', 'She needs a lead!'],
};
export const LOOSE = overlay(LOOSE_EN, ZH.LOOSE);
words('LOOSE', LOOSE_EN, LOOSE);

export function looseOn(game) {
  const d = game.dog, park = game.street && game.street.park;
  return !!game.parkChaosOn && !game.asPeanut && !!d && !d.player && !d.onLead && !!park && inRect(d.x, d.z, park);
}

const up = p => !(p.downT > 0) && !p.leaving && !p.gone && !p.sitDown;
const fair = (ctx, p) => onLadder(p) && p.kind !== 'kid' && up(p) && ctx.cast.includes(p);

export function aim(dog, ctx) {
  const o = ctx.owner, L = TUNE.looseChaos;
  if (!dog.frenzy || !looseOn(ctx)) { dog.frenzyAt = null; return o; }
  const t = dog.frenzyAt;
  if (t && fair(ctx, t) && Math.hypot(t.x - dog.x, t.z - dog.z) <= L.pickNear + L.keep) return t;
  dog.frenzyAt = null;
  const you = Math.hypot(o.x - dog.x, o.z - dog.z), sight = ctx.leadRects || ctx.solidRects || [];
  let best = null, bd = Math.min(L.pickNear, you);
  for (const p of ctx.cast) {
    if (!fair(ctx, p)) continue;
    const r = Math.hypot(p.x - dog.x, p.z - dog.z);
    if (r < bd && los(dog.x, dog.z, p.x, p.z, sight)) { best = p; bd = r; }
  }
  dog.frenzyAt = best;
  return best || o;
}

export function bitOther(ctx, dog, p) {
  ctx.events.push('loose:bite');
  jumpedOn(ctx, p, dog);
  say(ctx, p, LOOSE.hey);
  bother(p);
}

export function stepParkLoose(game, dt) {
  const d = game.dog, L = TUNE.looseChaos, on = looseOn(game), cast = game.cast;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (p.looseRest > 0) p.looseRest -= dt;
    if (p.looseGap > 0) p.looseGap -= dt;
    if (p.loosePend == null) continue;
    if (!on) { p.loosePend = null; continue; }
    if (p.downT > 0 || p.stunT > 0 || p.rubT > 0) continue;
    if ((p.loosePend -= dt) <= 1e-9) complain(game, p);
  }
  const dogs = game.parkDogs || [];
  for (let i = 0; i < dogs.length; i++) if (dogs[i].looseRest > 0) dogs[i].looseRest -= dt;
  if (game.talk && game.talk.role === 'loose' && !game.chatter && (game.talk.t -= dt) <= 1e-6) game.talk = null;
  if (game.talk && game.talk.role === 'loose' && game.talk.p && game.talk.p.downT > 0) game.talk = null;
  if (!on || (game.ladder && game.ladder.chase) || Math.hypot(d.vx || 0, d.vz || 0) < L.bumpSpeed) return;
  const dr = d.r || TUNE.body.r;
  for (let i = 0; i < cast.length; i++) {
    const p = cast[i];
    if (!onLadder(p) || !up(p) || p.looseRest > 0 || Math.hypot(p.x - d.x, p.z - d.z) > p.r + dr + L.bumpReach) continue;
    p.looseRest = L.bumpRest;
    game.events.push('loose:bump');
    jumpedOn(game, p, d);
    dropCarry(game, p);
    bother(p);
  }
  for (let i = 0; i < dogs.length; i++) {
    const q = dogs[i];
    if (q.fence || q.looseRest > 0 || Math.hypot(q.x - d.x, q.z - d.z) > (q.r || TUNE.body.r) + dr + L.bumpReach) continue;
    q.looseRest = L.bumpRest;
    game.events.push('loose:bump', 'bark:' + q.id);
    q.barked = 0;
    if (q.owner && onLadder(q.owner)) bother(q.owner);
  }
}


function bother(p) {
  if (p.loosePend == null && !(p.looseGap > 0)) p.loosePend = TUNE.looseChaos.complainAfter;
}
function say(game, p, text) {
  if (!game.talk) game.talk = { who: p.id, role: 'loose', text, t: TUNE.talk.for, p };
}
function complain(game, p) {
  const L = TUNE.looseChaos, o = game.owner, lines = LOOSE.complain;
  p.loosePend = null; p.looseGap = L.complainGap;
  p.heading = Math.atan2(o.x - p.x, o.z - p.z);
  cue(p, 'point', L.point);
  const n = game.looseSaid = (game.looseSaid || 0) + 1;
  const k = (Math.floor(dateRand(game.date, 'parkloose:complain')() * lines.length) + n - 1) % lines.length;
  say(game, p, lines[k]);
  if (game.ladder) { game.ladder.who = p; game.ladder.whoT = game.time; }
  game.events.push('loose:complain');
  mishap(game, 'jump', p.id);
}

export function looseHook(game) {
  const d = game.dog, o = game.owner;
  d.onLead = false; game.leadAt = 'hand';
  const H = TUNE.looseChaos.hookAt, x = d.x + H[0], z = d.z + H[1], p = addPerson(game, Object.assign(createPerson({ id: 'hookLoose', kind: 'walker', look: 'walker1', x, z, spot: { x, z } }), { here: true }));
  dropCarry(game, p);
  complain(game, p);
  p.heading = Math.atan2(o.x - p.x, o.z - p.z);
}
