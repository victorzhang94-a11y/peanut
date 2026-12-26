import { note, youThink } from './ownerday.js?v=0da81a3';
import { showHit } from './payoffs.js?v=0da81a3';
import { firstGo } from './firsts.js?v=0da81a3';
import { FRIENDS } from './rewardwords.js?v=0da81a3';
import { startChase, endChase } from './parkdogs.js?v=0da81a3';
import { dateRand } from './parkwalk.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';

export function createFriends() {
  return { phase: null, dog: null, t: 0, made: false, romp: null };
}

const dogOf = (game, id) => (game.parkDogs || []).find(q => q.id === id) || null;

export function stepFriends(game, F, from) {
  const R = TUNE.rewardWorld.friends, d = game.dog, ev = game.events, now = game.time;
  if (F.romp) {
    const c = game.ladder && game.ladder.chase;
    if (!c || c.dog !== F.romp) { F.romp.onLead = true; F.romp = null; }
  }
  if (F.phase && now - F.t > R.window + 1e-6) F.phase = null;
  for (let i = from; i < ev.length; i++) {
    const e = ev[i];
    if (e === 'greet' && !F.made && d.greet) { F.phase = 'sniffed'; F.dog = d.greet; F.t = now; }
    else if (e === 'sit:yes' && F.phase === 'sniffed') { F.phase = 'sat'; F.t = now; }
    else if (e === 'leadOff' && F.phase === 'sat') { F.phase = null; befriend(game, F, dogOf(game, F.dog)); }
    else if (e.startsWith('lunged:') && d.onLead && !F.made) grumble(game, F, dogOf(game, e.slice(7)));
  }
}

function befriend(game, F, q) {
  const d = game.dog;
  if (!q || !q.onLead || q.fence || !q.owner || !game.cast.includes(q.owner) || d.onLead || F.made ||
    Math.hypot(q.x - d.x, q.z - d.z) > TUNE.rewardWorld.friends.near) return false;
  if (game.ladder && game.ladder.chase) return false;
  F.made = true;
  q.onLead = false;
  const c = startChase(game, q, dateRand(game.date, 'friendsRomp'), false);
  c.grabAt = Infinity;
  c.friends = true;
  F.romp = q;
  game.events.push('friends');
  showHit(game, FRIENDS.word, (d.x + q.x) / 2, (d.z + q.z) / 2);
  note(game, 'friend', { what: q.id });
  firstGo(game, game.ownerDay.world.firsts, 'friends');
  return true;
}

function grumble(game, F, q) {
  if (!q || q.fence) return;
  F.phase = null;
  q.leaveT = Math.max(q.leaveT || 0, TUNE.park.letGo);
  q.keepOff = TUNE.park.dogClear;
  game.events.push('friends:grumble');
  youThink(game, FRIENDS.grumble);
}

export function leaveFriends(game, F) {
  F.phase = null;
  const q = F.romp;
  if (!q) return;
  const c = game.ladder && game.ladder.chase;
  if (c && c.dog === q) endChase(game, 'cut');
  q.onLead = true;
  F.romp = null;
}

export function friendsHook(game, F, sniffed = false) {
  const d = game.dog, park = game.street.park;
  let best = null, bd = Infinity;
  for (const q of game.parkDogs || []) {
    if (!q.onLead || q.fence || !q.owner || !game.cast.includes(q.owner)) continue;
    const r = Math.hypot(q.x - d.x, q.z - d.z);
    if (r < bd && q.x >= park[0] && q.x <= park[2] && q.z >= park[1] && q.z <= park[3]) { best = q; bd = r; }
  }
  if (!best) return;
  if (sniffed) {
    Object.assign(d, { x: best.x + 0.9, z: best.z, vx: 0, vz: 0, greet: best.id });
    Object.assign(game.owner, { x: best.x + 2.2, z: best.z + 0.8, vx: 0, vz: 0 });
    F.phase = 'sniffed'; F.dog = best.id; F.t = game.time;
    return;
  }
  d.onLead = false;
  game.leadAt = 'hand';
  Object.assign(d, { x: best.x + 0.9, z: best.z, vx: 0, vz: 0 });
  Object.assign(game.owner, { x: best.x + 2.6, z: best.z + 1.2, vx: 0, vz: 0 });
  befriend(game, F, best);
}
