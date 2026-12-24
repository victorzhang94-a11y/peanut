import { createPerson, addPerson, dropPerson } from './people.js?v=e8f617c';
import { camReach, lift, seenAt } from './cammath.js?v=e8f617c';
import { farPeople, stepFar, farDay } from './farlife.js?v=e8f617c';
import { dodgyPeople, stepDodgy, dayDodgy } from './dodgylife.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

const LIFE = { farstreet: { people: (g, make) => [...farPeople(g, make), ...dodgyPeople(g, make)], step: (g, dt) => { stepFar(g, dt); stepDodgy(g, dt); }, day: (g, dt) => { farDay(g, dt); dayDodgy(g, dt); } } };
const lifeOf = area => LIFE[area.id] || area;

export function startAreas(game) {
  const all = game.world.areas;
  game.areas = all ? all.map(area => ({ area, awake: false, people: (lifeOf(area).people ? lifeOf(area).people(game, createPerson) : []).map(p => ({ p, in: false })) })) : null;
}

function nearest(game, x0, z0, x1, z1) {
  const o = game.owner, d = game.dog, v = game.view, off = (x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  const m = Math.min(off(o.x, o.z), off(d.x, d.z));
  return v && Number.isFinite(v.x) ? Math.min(m, off(v.x, v.z)) : m;
}

export function stepAreas(game, dt) {
  if (!game.areas) return;
  const T = TUNE.areas, v = game.view, aspect = (v && v.aspect) || T.aspect, up = v && Number.isFinite(v.x) ? lift(game.world.areas, v.x, v.z, 0) : 0;
  const reach = camReach(aspect, up, game.world.areas), wake = reach + T.wake, sleep = reach + T.sleep;
  for (let i = 0; i < game.areas.length; i++) {
    const a = game.areas[i], r = a.area.rect;
    a.awake = nearest(game, r[0], r[1], r[2], r[3]) <= (a.awake ? sleep : wake);
    for (let k = 0; k < a.people.length; k++) {
      const e = a.people[k], p = e.p, off = nearest(game, p.x, p.z, p.x, p.z), near = off <= (e.in ? sleep : wake), want = near && (!p.due || p.due(game));
      const first = !e.known;
      e.known = true;
      if (want === e.in) continue;
      if (!first && !p.pop && near && off <= reach && !(aspect <= 1 && off >= T.clear && v && !seenAt(v, p.x, p.z))) continue;
      e.in = want;
      if (want) addPerson(game, p); else dropPerson(game, p);
    }
    const L = lifeOf(a.area);
    if (a.awake && L.step) L.step(game, dt);
    if (L.day) L.day(game, dt);
  }
}
