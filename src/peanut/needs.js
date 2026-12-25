import { inRect } from '../geom.js?v=49f6089';
import { sceneryLayout, distToPath, PATH_W } from '../scenery.js?v=49f6089';
import { STOP, go, next, move, tune } from './core.js?v=49f6089';
import { dateRand } from '../parkwalk.js?v=49f6089';
import { areaRects } from '../areas.js?v=49f6089';

const REACT = new Set(['roam', 'follow', 'loose']);
const FRENZY = new Set(['growl', 'frenzy']);
const INSIDE = 0.35;
const PLAY = 0.5;
const TAUT = 0.05;
const FULL = 100 - 1e-9;
const STILL = [0, 0];
const PLACES = new WeakMap();
const PLAIN = new Set(['roam', 'follow', 'plant']);
const GRASSY = new Set(['front_yard', 'verge', 'turf']);
const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

export const states = {
  squat: {
    enter(dog) { dog.needs = 0; dog.path = null; dog.target = null; dog.urge = null; dog.resist = 0; },
    step(dog, ctx, dt, ev) {
      if (dog.stateT >= tune(ctx).needs.squat - 1e-9) {
        if (dog.going && ev) ev.push(dog.going === 'poo' ? 'pooed' : 'weed');
        dog.going = null;
        return go(dog, next(dog), ctx);
      }
      hold(dog, ctx, dt);
    },
  },
  eat: {
    enter: onGrass,
    step(dog, ctx, dt) {
      if (grassDone(dog, ctx, dt)) return;
      dog.zoom = Math.max(0, dog.zoom - tune(ctx).grass.eat * dt);
    },
  },
  roll: {
    enter: onGrass,
    step(dog, ctx, dt) {
      if (grassDone(dog, ctx, dt)) return;
      dog.wind += tune(ctx).grass.roll;
    },
  },
};

function onGrass(dog, ctx) {
  const S = tune(ctx).grass.stay, rand = dog.rollRand || ctx.rand || Math.random;
  dog.rollRand = null;
  dog.grassFor = S[0] + rand() * (S[1] - S[0]);
  dog.path = null; dog.target = null; dog.urge = null; dog.resist = 0;
}
function grassDone(dog, ctx, dt) {
  if (dog.stateT >= dog.grassFor - 1e-9) { go(dog, next(dog), ctx); return true; }
  if (hold(dog, ctx, dt)) { go(dog, 'follow', ctx); return true; }
  return false;
}
export function hold(dog, ctx, dt) {
  const T = tune(ctx), o = ctx.owner;
  if (dog.onLead && o && Math.hypot(dog.x - o.x, dog.z - o.z) > T.leadLength - TAUT) dog.resist += dt;
  else dog.resist = 0;
  move(dog, ctx, dt, STILL, STOP);
  return dog.resist >= T.peanut.sitResist - 1e-9;
}

export function walkEnergy(dog, ctx, dt) {
  const W = tune(ctx).walkEnergy;
  if (indoorsAt(ctx, dog.x, dog.z)) dog.walkT = -1;
  else if (dog.walkT >= 0) dog.walkT += dt;
  else if (dog.onLead) dog.walkT = 0;
  dog.energy = dog.walkT >= 0 ? 1 + (W.boost - 1) * Math.max(0, 1 - dog.walkT / W.fade) : 1;
}

export function needsAbout(dog, ctx, dt, ev) {
  const T = tune(ctx), N = T.needs, day = ctx.day, P = T.poo, k = dt * (day ? day.live || 0 : 0);
  dog.needs = Math.min(100, dog.needs + N.fill * k);
  dog.poo = Math.min(100, (dog.poo ?? P.pooStart) + P.pooFill * k);
  dog.needy = dog.needs >= N.urge && !dog.player;
  if (!dog.needy) dog.told = false;
  const lure = dog.lure || (dog.lure = [0, 0]), ground = dog.ground || (dog.ground = [0, 0]);
  lure[0] = 0; lure[1] = 0; ground[0] = 0; ground[1] = 0;
  if (ctx.herBodyOn && plainRoll(dog, ctx, dt, ev)) return;
  if (dog.frenzy || FRENZY.has(dog.state) || !ctx.world) return;
  if (dog.needy && !dog.told) { dog.told = true; ev.push('needs'); }
  const x = dog.x, z = dog.z, p = places(ctx.world), lush = p.lush;
  if (!dog.player && dog.needs >= FULL && dog.state !== 'squat' && indoorsAt(ctx, x, z)) { going(dog, 'poo', ev); go(dog, 'squat', ctx); ev.push('accident'); return; }
  if (dog.lushAt >= 0) { const l = lush[dog.lushAt]; if (Math.hypot(l.x - x, l.z - z) >= l.r) dog.lushAt = -1; }
  if (!REACT.has(dog.state)) return;
  if (dog.needs >= N.go && toiletAt(ctx, x, z)) { going(dog, dog.poo >= P.pooAt ? 'poo' : 'wee', ev); go(dog, 'squat', ctx); ev.push('business'); return; }
  if (!inRect(x, z, p.park) || dog.pullTo) return;
  const at = within(lush, x, z);
  if (at >= 0 && at !== dog.lushAt) {
    dog.lushAt = at;
    const roll = (ctx.rand || Math.random)() < T.grass.rollOdds;
    go(dog, roll ? 'roll' : 'eat', ctx);
    if (roll) ev.push('rolled');
    return;
  }
  if (onLawn(ctx, x, z)) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < lush.length; i++) {
      const d = Math.hypot(lush[i].x - x, lush[i].z - z);
      if (i !== dog.lushAt && d < bd) { best = i; bd = d; }
    }
    if (best >= 0 && bd > 1e-6 && bd <= T.grass.reach) pull(ground, lush[best].x - x, lush[best].z - z, bd, T.grass.pull);
  }
  const s = p.pit, ox = Math.max(s[0] - x, 0, x - s[2]), oz = Math.max(s[1] - z, 0, z - s[3]), out = Math.hypot(ox, oz);
  if (out > 0 && out <= T.sand.reach) {
    const dx = p.mid[0] - x, dz = p.mid[1] - z;
    pull(ground, dx, dz, Math.hypot(dx, dz), T.sand.pull);
  }
  lure[0] = ground[0]; lure[1] = ground[1];
}
const pull = (v, dx, dz, d, k) => { v[0] += dx / d * k; v[1] += dz / d * k; };

export function going(dog, kind, ev) {
  dog.going = kind;
  if (kind === 'poo') dog.poo = 0;
  if (ev) ev.push(kind);
}

export function toiletAt(ctx, x, z) {
  if (!ctx.world) return false;
  const p = places(ctx.world);
  return (inRect(x, z, p.park) && (within(p.mulch, x, z, INSIDE) >= 0 || p.bands.some(r => x > r[0] + INSIDE && x < r[2] - INSIDE && z > r[1] + INSIDE && z < r[3] - INSIDE))) || (!!p.gravel && inRect(x, z, p.gravel)) ||
    (!!ctx.world.areas && areaRects(ctx.world, 'toilet').some(r => x > r[0] + INSIDE && x < r[2] - INSIDE && z > r[1] + INSIDE && z < r[3] - INSIDE));
}

function plainRoll(dog, ctx, dt, ev) {
  const G = tune(ctx).grass;
  dog.plainGapT = Math.max(0, (dog.plainGapT || 0) - dt);
  const on = !dog.player && !dog.frenzy && PLAIN.has(dog.state) && !dog.pullTo && !dog.want && !dog.needy && !(dog.closeT > 0) &&
    plainAt(ctx, dog.x, dog.z);
  if (!on) { dog.plainT = 0; return false; }
  if (dog.urge || dog.state === 'plant') return false;
  dog.plainT = (dog.plainT || 0) + dt;
  if (dog.plainT < G.plainAfter - 1e-9 || dog.plainGapT > 0) return false;
  dog.plainT = 0;
  dog.plainN = (dog.plainN || 0) + 1;
  const rand = dateRand(ctx.date, 'plainRoll:' + dog.plainN);
  if (!(rand() < G.plainOdds)) return false;
  dog.plainGapT = G.plainGap;
  dog.rollRand = rand;
  go(dog, 'roll', ctx);
  ev.push('rolled');
  return true;
}

export function plainAt(ctx, x, z) {
  if (!ctx.world) return false;
  const p = places(ctx.world), k = tune(ctx).grass.plainIn;
  if (within(p.lush, x, z) >= 0) return false;
  for (let i = 0; i < AROUND.length; i++) if (!grassAt(ctx, p, x + AROUND[i][0] * k, z + AROUND[i][1] * k)) return false;
  return true;
}
function grassAt(ctx, p, x, z) {
  if (onLawn(ctx, x, z)) return true;
  const pl = ctx.places || p.rooms;
  for (let i = 0; i < pl.length; i++) {
    if (!inRect(x, z, pl[i][1])) continue;
    if (!GRASSY.has(pl[i][0])) return false;
    return !(p.foot && inRect(x, z, p.foot)) && !(p.strip && inRect(x, z, p.strip)) && !(p.frontPath && inRect(x, z, p.frontPath));
  }
  return false;
}

export function onLawn(ctx, x, z) {
  if (!ctx.world) return false;
  const p = places(ctx.world);
  return inRect(x, z, p.park) && !inRect(x, z, p.play) && !inRect(x, z, ctx.parkChaosOn ? p.pad : p.court) && distToPath(p.path, x, z) >= PATH_W / 2 &&
    within(p.beds, x, z) < 0;
}

export function indoorsAt(ctx, x, z) {
  const pl = ctx.places, inside = ctx.inside;
  if (!pl || !inside) return false;
  for (let i = 0; i < pl.length; i++) if (inRect(x, z, pl[i][1])) return inside.has(pl[i][0]);
  return false;
}

function within(list, x, z, by = 0) {
  for (let i = 0; i < list.length; i++) if (Math.hypot(list[i].x - x, list[i].z - z) < list[i].r - by) return i;
  return -1;
}

function places(world) {
  let p = PLACES.get(world);
  if (!p) {
    const lay = sceneryLayout(world), s = world.street.playground;
    p = { mulch: lay.beds.filter(b => b.kind === 'mulch'), bands: lay.mulch || [], beds: lay.beds,
      lush: lay.lush, path: lay.path, park: world.street.park,
      pit: s, mid: [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2], play: [s[0] - PLAY, s[1] - PLAY, s[2] + PLAY, s[3] + PLAY],
      gravel: world.rooms.rear_yard || null, court: world.street.court, pad: lay.pad,
      rooms: Object.entries(world.rooms), foot: world.street.footpath || null, strip: world.street.strip || null,
      frontPath: thingRect(world, 'front_path') };
    PLACES.set(world, p);
  }
  return p;
}
function thingRect(world, id) {
  const t = (world.things || []).find(q => q.id === id);
  return t ? [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2] : null;
}
