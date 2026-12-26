import { TUNE } from './tune.js?v=dc17f8a';
import { onErrand } from './jobs.js?v=dc17f8a';
import { dateRand } from './parkwalk.js?v=dc17f8a';
import { go } from './peanut/core.js?v=dc17f8a';
import { going } from './peanut/needs.js?v=dc17f8a';

export const ICON = { wee: '💧', poo: '💩', graze: '🌿', roll: '🌀' };
export const HER = {
  owner: { wee: 'wee', poo: 'poo', graze: 'her:graze', roll: 'rolled', nap: 'her:nap', dizzy: 'her:dizzy', parcelGo: 'her:parcelGo' },
  peanut: { wee: 'wee', poo: 'poo', graze: 'grazed', roll: 'rolled', nap: 'her:nap', dizzy: 'her:dizzy' },
};
const BY = { owner: invert(HER.owner), peanut: invert(HER.peanut) };
function invert(m) { const out = {}; for (const k in m) out[m[k]] = k; return out; }

export const herMoment = (game, e) => BY[game.asPeanut ? 'peanut' : 'owner'][e] || null;

const WAS = new WeakMap();

export function stepHerMoments(game, ev) {
  const d = game.dog;
  if (!game.herMomentsOn || !d) return;
  let w = WAS.get(d);
  if (!w) WAS.set(d, w = { graze: false, nap: false, dizzy: false, parcel: false });
  const owner = !game.asPeanut;
  const graze = owner && d.state === 'eat';
  const nap = d.state === 'sleep' && !!d.napping;
  const dizzy = d.dizzy > 0 && !!d.wobble;
  const parcel = owner && onErrand(d, 'nextParcel');
  if (graze && !w.graze) ev.push('her:graze');
  if (nap && !w.nap) ev.push('her:nap');
  if (dizzy && !w.dizzy) ev.push('her:dizzy');
  if (parcel && !w.parcel) ev.push('her:parcelGo');
  w.graze = graze; w.nap = nap; w.dizzy = dizzy; w.parcel = parcel;
}

function busyWith(d) {
  if (d.state === 'squat') return d.going === 'wee' || d.going === 'poo' ? d.going : null;
  if (d.state === 'eat' || d.grazing) return 'graze';
  if (d.state === 'roll') return 'roll';
  return null;
}

const wantUp = d => d.wantTick > 0 || !!(d.want && d.want.urgent);

export function statusIcon(game) {
  const d = game.dog;
  if (!game.herMomentsOn || game.asPeanut || !d) return '';
  const k = busyWith(d);
  if (!k || wantUp(d) || (game.thought && game.thought.who !== 'you') || game.hit) return '';
  return ICON[k];
}

export function iconHook(game, kind) {
  if (!ICON[kind] || game.asPeanut) return;
  const d = game.dog, o = game.owner, rooms = game.world.rooms, squat = kind === 'wee' || kind === 'poo';
  const r = squat ? rooms.rear_yard : rooms.front_yard;
  if (!r) return;
  const x = (r[0] + r[2]) / 2, z = (r[1] + r[3]) / 2;
  Object.assign(o, { x: x - TUNE.herMoments.hookYou, z, vx: 0, vz: 0, heading: Math.PI / 2, inBed: false, couch: false, ground: false });
  Object.assign(d, { x, z, vx: 0, vz: 0, heading: -Math.PI / 2, onLead: false, loose: false, path: null, target: null, want: null, holds: null,
    frenzy: false, napping: false, urge: null });
  if (game.leadAt === 'dog') game.leadAt = 'hand';
  if (squat) { going(d, kind, game.events); go(d, 'squat', game); return; }
  d.rollRand = dateRand(game.date, 'iconHook');
  go(d, kind === 'graze' ? 'eat' : 'roll', game);
}
