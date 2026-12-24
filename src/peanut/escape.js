import { los, inRect } from '../geom.js?v=e8f617c';
import { DOG, plan, openCell } from '../route.js?v=e8f617c';
import { openExits } from '../doors.js?v=e8f617c';
import { roamAt } from '../areas.js?v=e8f617c';
import { ACCEL, STOP, go, next, seek, move, tune, pulled } from './core.js?v=e8f617c';

export const hooks = { first: null };

export const FENCE = -3.3;

export const SNIFF = { ...DOG, key: 'sniff', keepOut: (ctx, dog) => {
  const k = kerb(ctx);
  if (!k || !inRect(dog.x, dog.z, k.band[0])) return k && k.band;
  return inRect(dog.x, dog.z, k.road[0]) ? null : k.road;
} };

export const states = {
  bolt: {
    enter(dog) { dog.path = null; },
    step(dog, ctx, dt) {
      if (dog.onLead) return go(dog, 'follow', ctx);
      if (dog.stateT >= tune(ctx).peanut.boltMax - 1e-9) {
        dog.gaveUp = dog.boltDoor; dog.restT = tune(ctx).peanut.boltRest;
        return go(dog, next(dog), ctx);
      }
      const t = dog.target;
      const want = t && Math.hypot(t.x - dog.x, t.z - dog.z) > 0.7 ? seek(dog, ctx, t.x, t.z, tune(ctx).dogMax) : null;
      if (!want) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, want, ACCEL);
    },
  },

  loose: {
    enter(dog) { dog.target = null; dog.pickT = 0; dog.path = null; dog.sniffR = null; },
    step(dog, ctx, dt) {
      if (dog.onLead) return go(dog, 'follow', ctx);
      const T = tune(ctx), L = T.loose, o = ctx.owner, rand = ctx.rand || Math.random;
      if (!dog.out) dog.out = [dog.x, dog.z];
      crossing(dog, ctx, dt, rand, L.cross);
      const ax = o ? dog.x - o.x : 0, az = o ? dog.z - o.z : 0, d = Math.hypot(ax, az);
      if (o && d < L.dodge && dog.zoom > L.dodgeZoom) {
        dog.sniffing = false;
        return move(dog, ctx, dt, d > 1e-6 ? [ax / d * T.dogLoose, az / d * T.dogLoose] : [0, 0], ACCEL);
      }
      if (!dog.target) dog.pickT -= dt;
      if (!dog.target && dog.pickT <= 0) {
        dog.pickT = L.pick[0] + rand() * (L.pick[1] - L.pick[0]);
        const first = dog.sniffR == null;
        dog.sniffR = first ? L.sniffRange[0] : Math.min(L.sniffRange[1], dog.sniffR + L.sniffDrift);
        const owned = first && ctx.ownerDay && hooks.first && hooks.first(ctx, dog, (x, z) => plan(dog, ctx, x, z, SNIFF));
        dog.target = owned || sniffSpot(dog, ctx, rand);
      }
      let want = [0, 0];
      const t = dog.target;
      if (t && Math.hypot(t.x - dog.x, t.z - dog.z) < 0.4) {
        if (t.kind === 'park') dog.out = [dog.x, dog.z];
        dog.target = null;
      } else if (t) {
        const park = t.kind === 'park';
        const w = seek(dog, ctx, t.x, t.z, park ? T.dogLoose : L.sniffSpeed, 0, park ? DOG : SNIFF);
        if (w) want = w;
        else dog.target = null;
      }
      dog.sniffing = !dog.target || dog.target.kind !== 'park';
      pulled(dog, want);
      move(dog, ctx, dt, want, want[0] || want[1] ? ACCEL : STOP);
    },
  },
};

export function waysOut(dog, ctx) {
  const out = [];
  for (const door of openExits(ctx.doors || [])) {
    const d = Math.hypot(door.cx - dog.x, door.cz - dog.z);
    if (dog.z > door.cz && d > 0.05 && d < tune(ctx).peanut.exitReach && los(dog.x, dog.z, door.cx, door.cz, ctx.sightRects || [])) out.push({ door, d });
  }
  return out.sort((a, b) => a.d - b.d);
}

export function bolt(dog, ctx, door, rand, ev) {
  if (dog.restT > 0 && dog.gaveUp === door) return false;
  const out = tune(ctx).peanut.boltOut, x = door.cx + (rand() - 0.5) * 3, z = door.cz - (out[door.exitTo] ?? out.street);
  if (!plan(dog, ctx, x, z)) return false;
  const path = dog.path;
  go(dog, 'bolt', ctx);
  dog.path = path;
  dog.target = { kind: 'out', x, z };
  dog.boltDoor = door;
  ev.push('bolted');
  return true;
}

export function getsOut(dog, ctx, ev) {
  if (dog.state !== 'loose') dog.sniffing = false;
  if (!dog.loose) dog.spell = null;
  if (!dog.onLead && !dog.loose && dog.z < (ctx.fence ?? FENCE) && !inPark(ctx, dog.x, dog.z) && !roamAt(ctx.world, dog.x, dog.z)) {
    dog.loose = true;
    dog.out = [dog.x, dog.z];
    ev.push('escaped');
    if (dog.state === 'roam' || dog.state === 'bolt') go(dog, 'loose', ctx);
  }
}

const IN_FENCE = 0.4;
export function region(ctx, x, z, m = 0) {
  if (inPark(ctx, x, z, m)) return 'park';
  return z >= (ctx.fence ?? FENCE) + IN_FENCE ? 'home' : null;
}

export function inPark(ctx, x, z, m = 0) {
  const p = ctx.street && ctx.street.park;
  return !!p && x >= p[0] + m && x <= p[2] - m && z >= p[1] + m && z <= p[3] - m;
}

function sniffSpot(dog, ctx, rand) {
  const [cx, cz] = dog.out, k = kerb(ctx), fence = ctx.fence ?? FENCE;
  for (let n = 0; n < 8; n++) {
    const a = rand() * Math.PI * 2, r = rand() * dog.sniffR, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    if (z >= fence || (k && inRect(x, z, k.band[0])) || !openCell(ctx.grid, x, z)) continue;
    if (plan(dog, ctx, x, z, SNIFF)) return { kind: 'sniff', x, z };
  }
  return null;
}

const KERB = new WeakMap();
function kerb(ctx) {
  const road = ctx.street && ctx.street.road, k = tune(ctx).loose.kerb;
  if (!road) return null;
  let hit = KERB.get(road);
  if (!hit || hit.k !== k) KERB.set(road, (hit = { k, band: [[road[0] - k, road[1] - k, road[2] + k, road[3] + k]], road: [road] }));
  return hit;
}

function crossing(dog, ctx, dt, rand, C) {
  if (inPark(ctx, dog.x, dog.z) || (dog.target && dog.target.kind === 'park')) return;
  if (!dog.spell) {
    const goes = C.odds > 0 && rand() < C.odds;
    dog.spell = { t: 0, at: goes ? C.from + rand() * (C.to - C.from) : -1, seeT: 0, asked: false };
  }
  const S = dog.spell;
  S.t += dt;
  let to = null;
  if (S.at >= 0 && S.t >= S.at) { S.at = -1; to = toPark(dog, ctx, rand); }
  else if (seesYou(dog, ctx, C)) {
    S.seeT += dt;
    if (S.seeT >= C.seeFor - 1e-9 && !S.asked) { S.asked = true; if (C.come > 0 && rand() < C.come) to = toYou(dog, ctx); }
  } else S.seeT = 0;
  if (to) { dog.target = to; dog.sniffing = false; }
}
function seesYou(dog, ctx, C) {
  const o = ctx.owner;
  return !!o && !o.inBed && inPark(ctx, o.x, o.z) && Math.hypot(o.x - dog.x, o.z - dog.z) <= C.see && los(dog.x, dog.z, o.x, o.z, ctx.sightRects || []);
}
function toYou(dog, ctx) {
  const o = ctx.owner, dx = dog.x - o.x, dz = dog.z - o.z, d = Math.hypot(dx, dz) || 1, b = tune(ctx).game.beside;
  const x = o.x + dx / d * b, z = o.z + dz / d * b;
  return openCell(ctx.grid, x, z) && plan(dog, ctx, x, z) ? { kind: 'park', x, z } : null;
}

function toPark(dog, ctx, rand) {
  const park = ctx.street && ctx.street.park, L = tune(ctx).loose, run = L.parkRun, wide = L.cross.wide;
  if (!park) return null;
  for (let n = 0; n < 8; n++) {
    const x = Math.min(park[2] - 1, Math.max(park[0] + 1, dog.x + (rand() * 2 - 1) * wide)), z = park[3] - 1 - rand() * run;
    if (!openCell(ctx.grid, x, z)) continue;
    if (plan(dog, ctx, x, z)) return { kind: 'park', x, z };
  }
  return null;
}
