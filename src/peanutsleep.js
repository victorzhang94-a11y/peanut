import { TUNE } from './tune.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { startFade } from './checkpoint.js?v=dc17f8a';
import { settle } from './game.js?v=dc17f8a';
import { go } from './peanut/core.js?v=dc17f8a';
import { atHome } from './peanut/player.js?v=dc17f8a';
import { nextStop, jump, jumpToEnd } from './skip.js?v=dc17f8a';

export const SPOTS = ['dog_bed', 'dog_crate', 'bed1_bed'];

const rectOf = t => [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];
const gap = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));
const cache = new WeakMap();

export function sleepSpots(world) {
  let list = cache.get(world);
  if (list) return list;
  list = [];
  for (const id of SPOTS) {
    const t = world.things.find(q => q.id === id);
    if (t) list.push({ id, rect: rectOf(t) });
  }
  cache.set(world, list);
  return list;
}

export function sleepSpot(game) {
  if (!game.asPeanut) return null;
  const d = game.dog, o = game.owner, reach = TUNE.asPeanut.sleep.reach;
  for (const s of sleepSpots(game.world)) {
    if (s.id === 'bed1_bed' && o.inBed) continue;
    if (gap(s.rect, d.x, d.z) <= reach) return s.id;
  }
  return null;
}

export function sleepNow(game) {
  const P = game.asPeanut, d = game.dog, day = game.day, b = P && P.brain;
  if (!P || !day || day.ended || P.ended || game.fading || game.match) return false;
  if (d.state !== 'steer' || d.onLead || P.trailing || d.loose || d.collar || d.frenzy || P.carry || d.carry) return false;
  if (b && (b.caught || b.getaway)) return false;
  return atHome(game, d.x, d.z) && sleepSpot(game) !== null;
}

export function sleepAct(game) {
  if (!sleepNow(game)) return false;
  const d = game.dog, S = TUNE.asPeanut.sleep, D = TUNE.day, from = clockHours(game.day);
  const hour = nextStop(game, (S.curl + S.fade) * (D.end - D.start) / D.length);
  if (sleepSpot(game) === 'dog_bed') {
    const r = sleepSpots(game.world).find(s => s.id === 'dog_bed').rect;
    d.x = (r[0] + r[2]) / 2; d.z = (r[1] + r[3]) / 2;
  }
  go(d, 'snooze', game);
  startFade(game, g => wake(g, hour, from), S.fade, { wait: S.curl });
  return true;
}

function wake(game, hour, from) {
  const list = game.day.stats.skipped, last = list && list[list.length - 1];
  if (last && from >= last[1] && from - last[1] <= TUNE.asPeanut.sleep.join / 60 + 1e-9) from = last[1];
  if (hour === null) { jumpToEnd(game, from); return; }
  const d = game.dog, x = d.x, z = d.z, heading = d.heading;
  jump(game, hour, from);
  Object.assign(d, { x, z, heading, vx: 0, vz: 0 });
  settle(game);
}
