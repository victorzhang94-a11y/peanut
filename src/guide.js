import { inRect } from './geom.js?v=e8f617c';
import { sceneryLayout } from './scenery.js?v=e8f617c';

export const LINES = {
  catchHer: 'catch Peanut', grab: 'grab the lead', leadOn: 'put the lead on Peanut', door: 'open the front door',
  gate: 'open the gate', park: 'walk her to the park', business: 'let her do her business on the mulch',
  grass: 'give her some grass time', dog: 'pass a dog on the path', kid: 'let the kid say hi', home: 'head home',
};

const AT = [0, 0];
export function guide(game, out = { key: '', text: '', at: null }, leg = null) {
  const day = game.day, o = game.owner, d = game.dog;
  out.key = ''; out.text = ''; out.at = null;
  if (!day || day.ended) return out;
  if (d.loose) return say(out, 'catchHer', d.x, d.z);
  const k = spots(game);
  switch (leg) {
    case 'walk': {
      const l = lead(game, out, k);
      if (l) return l;
      if (game.indoors && !k.door.open) return say(out, 'door', k.door.cx, k.door.cz);
      if (!game.indoors && o.z > k.gate.cz && inRect(o.x, o.z, k.yard) && !k.gate.open) return say(out, 'gate', k.gate.cx, k.gate.cz);
      return say(out, 'park', k.across[0], k.across[1]);
    }
    case 'park': {
      if (!d.onLead && !inRect(d.x, d.z, k.park)) { const l = lead(game, out, k); if (l) return l; }
      const f = game.flags;
      if (!f.business) return nearest(out, 'business', k.mulch, d);
      if (!f.grass) return nearest(out, 'grass', k.lush, d);
      if (!f.dog) { const g = game.parkDogs && game.parkDogs[0]; return g ? say(out, 'dog', g.x, g.z) : say(out, 'dog'); }
      if (!f.kid) { const kid = who(game, 'kid'); return kid ? say(out, 'kid', kid.x, kid.z) : say(out, 'kid'); }
      return out;
    }
    case 'home':
      if (!game.indoors) return say(out, 'home', k.door.cx, k.door.cz);
      return out;
    default: return out;
  }
}

function lead(game, out, k) {
  if (game.dog.onLead) return null;
  if (game.leadAt === 'hook') return say(out, 'grab', k.hook[0], k.hook[1]);
  return say(out, 'leadOn', game.dog.x, game.dog.z);
}

function say(out, key, x, z) {
  out.key = key; out.text = LINES[key];
  if (x === undefined) out.at = null;
  else { AT[0] = x; AT[1] = z; out.at = AT; }
  return out;
}

function nearest(out, key, list, d) {
  let best = null, bd = Infinity;
  for (let i = 0; i < list.length; i++) { const q = list[i], g = Math.hypot(q.x - d.x, q.z - d.z); if (g < bd) { bd = g; best = q; } }
  return best ? say(out, key, best.x, best.z) : say(out, key);
}

function who(game, id) {
  const cast = game.cast || [];
  for (let i = 0; i < cast.length; i++) if (cast[i].id === id) return cast[i];
  return null;
}

const SPOTS = new WeakMap();
function spots(game) {
  let k = SPOTS.get(game);
  if (!k) {
    const w = game.world, lay = sceneryLayout(w), park = w.street.park;
    const door = game.doors.find(q => q.manual && q.kind === 'door'), gate = game.doors.find(q => q.kind === 'gate');
    k = { door, gate, yard: w.rooms.front_yard, park, hook: w.leadHook, across: [gate.cx, park[3] - 1.5],
      mulch: lay.beds.filter(b => b.kind === 'mulch' && inRect(b.x, b.z, park)), lush: lay.lush };
    SPOTS.set(game, k);
  }
  return k;
}
