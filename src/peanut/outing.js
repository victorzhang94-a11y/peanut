import { easeAngle } from '../ease.js?v=e8f617c';
import { inRect } from '../geom.js?v=e8f617c';
import { LOOK, walkClear, herRects, plan, openCell } from '../route.js?v=e8f617c';
import { ACCEL, STOP, go, next, seek, move, tune, wrap } from './core.js?v=e8f617c';
import { inPark } from './escape.js?v=e8f617c';
import { indoorsAt } from './needs.js?v=e8f617c';
import { munchFind } from './walk.js?v=e8f617c';
import { drinkAt, waterSpot, COOL, bowlWet } from './wants.js?v=e8f617c';
import { tableGap, tableEdge, familySays, tapWater, tapBowl } from '../parkplaces.js?v=e8f617c';

const PICKS = new Set(['follow', 'roam', 'loose']);
const BRINGS = new Set(['follow', 'roam']);
const BOW = 1.2;
const NOSE = 0.2;
const STILL = [0, 0];
const BEGS = new Set(['follow', 'roam']);
const RAIDS = new Set(['roam']);
const BEG_OUT = 0.25;
const GRAB = 0.45;
const DASH = 6;
const VEER = 0.8;
const RUN = 1.5;
const IN = 1;
const DODGES = [0, 0.6, -0.6, 1.2, -1.2, 1.6, -1.6];
const BALKS = new Set(['follow']);
const STAND = 0.3;
const CARRY = 0.35;
const RING = 12;
const LAPS = 4;
const LAP_AT = 0.4;
const LAP_FOR = 3;
const AT = 0.3;
const GO_FOR = 30;
const ARRIVES = new Set(['follow', 'roam', 'sit', 'lookback', 'plant']);
const OUT = 0.7;
const MAT = [[-0.3, 0.35], [0.3, 0.35], [0, 0.6]];
const MOST = 3;
const _at = [0, 0];

export const states = {
  bring: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.thing.at = false; },
    step(dog, ctx, dt, ev) {
      const o = ctx.owner, T = tune(ctx).things;
      if (dog.thing.at) {
        move(dog, ctx, dt, STILL, STOP);
        if (Math.hypot(o.x - dog.x, o.z - dog.z) > 1e-3) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(o.x - dog.x, o.z - dog.z), 10, dt));
        if (dog.stateT >= BOW - 1e-9) go(dog, next(dog), ctx);
        return;
      }
      if (dog.carry !== 'ball' || dog.onLead || dog.loose || dog.frenzy) return go(dog, next(dog), ctx);
      const far = Math.hypot(o.x - dog.x, o.z - dog.z);
      if (far > T.drop + 0.1) {
        const want = dog.stateT <= T.fetchFor && inPark(ctx, o.x, o.z) ? seek(dog, ctx, o.x, o.z, T.fetchRun, T.drop) : null;
        if (want) return move(dog, ctx, dt, want, ACCEL);
        dropCarry(ctx, dog.x + Math.sin(dog.heading) * NOSE, dog.z + Math.cos(dog.heading) * NOSE);
        return go(dog, next(dog), ctx);
      }
      dropCarry(ctx, dog.x + Math.sin(dog.heading) * NOSE, dog.z + Math.cos(dog.heading) * NOSE);
      if (ev) ev.push('ball:bring');
      dog.thing.at = true;
      dog.stateT = 0;
      move(dog, ctx, dt, STILL, STOP);
    },
  },
  beg: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const P = ctx.picnic, T = tune(ctx), c = dog.target;
      if (!P || !P.in || dog.carry || dog.frenzy || (!dog.onLead && dog.zoom >= T.parkwalk.calmBelow) ||
        tableGap(ctx, dog.x, dog.z) > T.parkwalk.picnic.beg + BEG_OUT) { dog.target = null; return go(dog, next(dog), ctx); }
      if (c) {
        const i = P.crumbs.indexOf(c);
        if (i < 0) dog.target = null;
        else if (Math.hypot(c.x - dog.x, c.z - dog.z) <= T.treat.bite) { P.crumbs.splice(i, 1); dog.target = null; ev.push('picnic:gulp'); }
        else {
          const want = seek(dog, ctx, c.x, c.z, T.dogTrot);
          if (want) return move(dog, ctx, dt, want, ACCEL);
          dog.target = null;
        }
      }
      move(dog, ctx, dt, STILL, STOP);
      face(dog, tableEdge(ctx, dog.x, dog.z, 0, _at), dt);
    },
  },
  raid: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.thing.at = false; dog.dodge = null; },
    step(dog, ctx, dt, ev) {
      const P = ctx.picnic, T = tune(ctx);
      if (dog.thing.at) {
        if (dog.carry !== 'sandwich') return go(dog, next(dog), ctx);
        if (dog.stateT >= T.parkwalk.picnic.keep - 1e-9) return ate(dog, ctx, ev);
        return keepAway(dog, ctx, dt);
      }
      if (!P || !P.in || P.sandwich !== 'table' || P.raided || dog.onLead || dog.frenzy || dog.stateT > DASH) return go(dog, next(dog), ctx);
      const [x, z] = tableEdge(ctx, dog.x, dog.z, 0, _at);
      if (Math.hypot(x - dog.x, z - dog.z) <= GRAB) return grab(dog, ctx, ev);
      const want = seek(dog, ctx, x, z, T.dogMax);
      if (!want) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, want, ACCEL);
    },
  },
  splash: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt) {
      const b = tapBowl(ctx.lay);
      if (!b || dog.frenzy || dog.loose || dog.stateT >= tune(ctx).parkwalk.tap.splashFor - 1e-9) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, STILL, STOP);
      face(dog, b, dt);
    },
  },
  balk: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.balkT = 0; dog.heel = false; dog.heelRun = 0; },
    step(dog, ctx, dt, ev) {
      const w = ctx.walk, H = tune(ctx).parkwalk.home, o = ctx.owner;
      if (!dog.onLead || dog.frenzy || !w || w.balk !== 'on' || !ctx.street || o.z < ctx.street.park[3] - H.edge) return go(dog, next(dog), ctx);
      move(dog, ctx, dt, STILL, STOP);
      _at[0] = dog.x; _at[1] = dog.z - 1;
      face(dog, _at, dt);
      const by = Math.hypot(o.vx || 0, o.vz || 0) <= STAND && Math.hypot(o.x - dog.x, o.z - dog.z) <= H.near;
      dog.balkT = by ? dog.balkT + dt : 0;
      if (dog.balkT < H.wait - 1e-9) return;
      balkOver(dog, ctx, 'gaveIn', ev);
      go(dog, next(dog), ctx);
    },
  },
  carried: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx) { inArms(dog, ctx.owner); },
  },
  homeLap: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const a = dog.arrive, T = tune(ctx);
      if (!a || dog.onLead || dog.frenzy || dog.loose) return arriveOff(dog, ctx);
      a.t += dt;
      if (a.phase === 'lap') {
        for (; a.i < a.ring.length; a.i++, a.t = 0) {
          const [x, z] = a.ring[a.i];
          if (Math.hypot(x - dog.x, z - dog.z) <= LAP_AT || a.t >= LAP_FOR) continue;
          const want = seek(dog, ctx, x, z, T.dogLoose);
          if (want) return move(dog, ctx, dt, want, ACCEL);
        }
        return toBowl(dog, ctx);
      }
      const s = a.spot;
      if (Math.hypot(s.x - dog.x, s.z - dog.z) > AT) {
        const want = a.t < GO_FOR ? seek(dog, ctx, s.x, s.z, T.dogTrot) : null;
        if (want) return move(dog, ctx, dt, want, ACCEL);
        return toTiles(dog, ctx);
      }
      a.phase = 'drink';
      drinkAt(dog, ctx, s.lx, s.lz, true);
      ev.push('arrive:drink');
    },
  },
  tiles: {
    enter(dog) { dog.target = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const a = dog.arrive, T = tune(ctx);
      if (!a || a.phase !== 'tiles' || dog.onLead || dog.frenzy || dog.loose) return arriveOff(dog, ctx);
      a.t += dt;
      if (!a.down) {
        const s = a.spot;
        if (Math.hypot(s.x - dog.x, s.z - dog.z) > AT) {
          const want = a.t < GO_FOR ? seek(dog, ctx, s.x, s.z, T.dogTrot) : null;
          if (want) return move(dog, ctx, dt, want, ACCEL);
          return arriveOff(dog, ctx);
        }
        a.down = true;
        dog.stateT = 0;
        ev.push('arrive:flop');
      }
      move(dog, ctx, dt, STILL, STOP);
      if (dog.stateT >= T.parkwalk.home.flop - 1e-9) arriveOff(dog, ctx);
    },
  },
};

function face(dog, [x, z], dt) {
  if (Math.hypot(x - dog.x, z - dog.z) > 0.05) dog.heading = wrap(easeAngle(dog.heading, Math.atan2(x - dog.x, z - dog.z), 10, dt));
}

function grab(dog, ctx, ev) {
  const P = ctx.picnic;
  dropCarry(ctx, dog.x, dog.z);
  dog.carry = 'sandwich';
  dog.carryId = null;
  P.sandwich = 'mouth';
  P.raided = true;
  dog.thing.at = true;
  dog.stateT = 0;
  ev.push('picnic:raid');
  familySays(ctx, 2);
  P.owe = 3;
}

function keepAway(dog, ctx, dt) {
  const T = tune(ctx), o = ctx.owner, ax = dog.x - o.x, az = dog.z - o.z;
  if (Math.hypot(ax, az) >= T.parkwalk.picnic.dodge) {
    dog.dodge = null;
    move(dog, ctx, dt, STILL, STOP);
    _at[0] = o.x; _at[1] = o.z;
    return face(dog, _at, dt);
  }
  if (dog.dodge == null) dog.dodge = ctx.walk ? (ctx.walk.rand() * 2 - 1) * VEER : 0;
  const a0 = Math.atan2(ax, az) + dog.dodge, rects = herRects(ctx, dog);
  for (const turn of DODGES) {
    const a = a0 + turn, ux = Math.sin(a), uz = Math.cos(a);
    if (!inPark(ctx, dog.x + ux * RUN, dog.z + uz * RUN, IN) || !walkClear(dog.x, dog.z, dog.x + ux * RUN, dog.z + uz * RUN, rects, LOOK)) continue;
    _at[0] = ux * T.dogLoose; _at[1] = uz * T.dogLoose;
    return move(dog, ctx, dt, _at, ACCEL);
  }
  move(dog, ctx, dt, STILL, STOP);
}

function ate(dog, ctx, ev) {
  ctx.picnic.sandwich = 'gone';
  dog.carry = null;
  dog.carryId = null;
  ev.push('picnic:ate');
  munchFind(dog, ctx);
}

export function dropSandwich(game, ev = game.events) {
  const d = game.dog;
  if (!d || d.carry !== 'sandwich') return false;
  dropCarry(game, d.x, d.z);
  ev.push('picnic:dropped');
  return true;
}

export function outingAbout(dog, ctx, dt, ev) {
  if (dog.carry === 'sandwich' && dog.state !== 'raid' && !dog.player) dropSandwich(ctx, ev);
  pickUp(dog, ctx, ev);
  bringAbout(dog, ctx);
  raidAbout(dog, ctx);
  begAbout(dog, ctx, ev);
  tapWater(ctx, ev);
  balkAbout(dog, ctx, ev);
  arriveAbout(dog, ctx);
}

export function dropCarry(game, x, z) {
  const d = game.dog, w = game.walk;
  if (!d || !d.carry) return;
  if ((d.carry === 'stick' || d.carry === 'ball') && game.world && ourLot(game, x, z)) return prize(game);
  if (d.carry === 'stick' && w && w.sticks) {
    const s = d.carryId ? w.sticks.find(q => q.id === d.carryId) : null;
    if (s) Object.assign(s, { at: 'ground', x, z, dropped: true });
    else {
      const n = w.sticks.filter(q => q.id.startsWith('find-')).length, h = d.heading + Math.PI / 2;
      w.sticks.push({ id: 'find-' + n, x, z, len: tune(game).parkwalk.stick.len[0], heading: Math.atan2(Math.sin(h), Math.cos(h)),
        at: 'ground', dropped: true });
    }
  }
  if (d.carry === 'sandwich' && game.picnic) game.picnic.sandwich = 'gone';
  if (d.carry === 'ball') {
    const b = game.parkBall || (game.parkBall = { x, z, y: 0, state: 'lying', t: 0, sx: x, sz: z, ax: x, az: z, ex: x, ez: z, y0: 0,
      arc: 0, flight: 1, px: null, pz: null, home: [x, z], found: true });
    Object.assign(b, { x, z, y: 0, state: 'lying', ex: x, ez: z, look: null });
  }
  d.carry = null;
  d.carryId = null;
}

function bringAbout(dog, ctx) {
  if (!ctx.agendaOn || dog.carry !== 'ball' || dog.onLead || dog.loose || dog.player || dog.frenzy || !BRINGS.has(dog.state) ||
    !inPark(ctx, dog.x, dog.z) || !ctx.owner || !inPark(ctx, ctx.owner.x, ctx.owner.z)) return;
  go(dog, 'bring', ctx);
}

function raidAbout(dog, ctx) {
  const P = ctx.picnic, B = tune(ctx).parkwalk.picnic;
  if (!ctx.agendaOn || !P || !P.in || P.sandwich !== 'table' || P.raided || dog.onLead || dog.loose || dog.player || dog.frenzy ||
    !RAIDS.has(dog.state) || dog.zoom < B.raidAt || tableGap(ctx, dog.x, dog.z) > B.raidReach) return;
  go(dog, 'raid', ctx);
}

function begAbout(dog, ctx, ev) {
  const P = ctx.picnic, T = tune(ctx);
  if (!ctx.agendaOn || !P || !P.in || dog.player || dog.frenzy || dog.carry || !BEGS.has(dog.state) ||
    !(dog.onLead || dog.zoom < T.parkwalk.calmBelow) || tableGap(ctx, dog.x, dog.z) > T.parkwalk.picnic.beg || bound(dog, ctx)) return;
  go(dog, 'beg', ctx);
  if (ev) ev.push('picnic:beg');
  if (!(P.begSaid & 1)) { P.begSaid |= 1; familySays(ctx, 0); }
}

const bound = (dog, ctx) => dog.onLead && !!ctx.walk && ctx.walk.agenda === 'shelter' && !ctx.walk.reached;

function pickUp(dog, ctx, ev) {
  const w = ctx.walk;
  if (!ctx.agendaOn || !w || !w.sticks || dog.carry || dog.player || dog.frenzy || !PICKS.has(dog.state)) return;
  const reach = tune(ctx).parkwalk.stick.pick;
  for (const s of w.sticks) {
    if (s.at !== 'ground' || s.dropped || Math.hypot(s.x - dog.x, s.z - dog.z) > reach) continue;
    s.at = 'mouth';
    dog.carry = 'stick';
    dog.carryId = s.id;
    if (ev) ev.push('stick:pick');
    return;
  }
}


function balkAbout(dog, ctx, ev) {
  const w = ctx.walk, H = tune(ctx).parkwalk.home, o = ctx.owner, p = ctx.street && ctx.street.park;
  if (w && p && inRect(o.x, o.z, p) && p[3] - o.z > H.edge) w.deep = true;
  if (!ctx.agendaOn || !w || !p || !w.deep || w.balk === 'done' || !dog.onLead || dog.player || dog.frenzy || !BALKS.has(dog.state)) return;
  if (!inRect(dog.x, dog.z, p) || p[3] - dog.z > H.edge) return;
  const leaving = o.z > p[3] || (inRect(o.x, o.z, p) && p[3] - o.z <= H.edge && (o.vz || 0) > STAND);
  if (!leaving || !(w.parkT < H.short || (!!w.agenda && !w.reached))) return;
  go(dog, 'balk', ctx);
  if (w.balk === 'on') return;
  w.balk = 'on';
  ev.push('home:balk');
}

export function balkOver(dog, ctx, how, ev) {
  if (ctx.walk) ctx.walk.balk = 'done';
  if (how && ev) ev.push('home:' + how);
}

export function inArms(dog, o) {
  const h = o.heading || 0;
  Object.assign(dog, { x: o.x + Math.sin(h) * CARRY, z: o.z + Math.cos(h) * CARRY, vx: o.vx || 0, vz: o.vz || 0, heading: h });
}

export function homeArrival(game, ev = game.events) {
  const d = game.dog, w = game.walk, H = tune(game).parkwalk.home;
  if (!game.agendaOn || !w || w.arrived || !game.day || !game.day.walked || w.homeAt == null || !(game.time - w.homeAt <= H.within + 1e-9) ||
    d.onLead || d.player || game.asPeanut || d.frenzy || d.loose || !ARRIVES.has(d.state) || !ourLot(game, d.x, d.z)) return false;
  w.arrived = true;
  d.arrive = { phase: 'lap', ring: ringRound(d, game, H.lapR), i: 0, t: 0, spot: null, down: false };
  go(d, 'homeLap', game);
  ev.push('arrive:lap');
  return true;
}

function ringRound(dog, ctx, r) {
  const rects = herRects(ctx, dog), open = [];
  for (let k = 0; k < RING; k++) {
    const a = dog.heading + k * 2 * Math.PI / RING, x = dog.x + Math.sin(a) * r, z = dog.z + Math.cos(a) * r;
    if (openCell(ctx.grid, x, z) && ourLot(ctx, x, z) && walkClear(dog.x, dog.z, x, z, rects, LOOK)) open.push([x, z]);
  }
  if (open.length <= LAPS) return open;
  const out = [];
  for (let i = 0; i < LAPS; i++) out.push(open[Math.floor(i * open.length / LAPS)]);
  return out;
}

function toBowl(dog, ctx) {
  const a = dog.arrive, s = waterSpot(ctx), B = ctx.waterBowl;
  if (!s || (B && !bowlWet(ctx))) return toTiles(dog, ctx);
  Object.assign(a, { phase: 'bowl', spot: s, t: 0 });
  dog.path = null;
}

function toTiles(dog, ctx) {
  const a = dog.arrive;
  let best = null, bd = Infinity;
  for (const s of COOL(ctx.world)) {
    const g = Math.hypot(s.x - dog.x, s.z - dog.z);
    if (s.tiles && g < bd && openCell(ctx.grid, s.x, s.z) && plan(dog, ctx, s.x, s.z)) { bd = g; best = s; }
  }
  if (!best) return arriveOff(dog, ctx);
  Object.assign(a, { phase: 'tiles', spot: best, t: 0, down: false });
  go(dog, 'tiles', ctx);
}

function arriveAbout(dog, ctx) {
  const a = dog.arrive;
  if (!a) return;
  if (dog.onLead || dog.player) return arriveOff(dog, ctx);
  if (a.phase === 'drink' && dog.state === 'roam') return toTiles(dog, ctx);
  if (dog.state !== (a.phase === 'drink' ? 'drink' : a.phase === 'tiles' ? 'tiles' : 'homeLap')) dog.arrive = null;
}

export function arriveOff(dog, ctx) {
  const a = dog.arrive;
  dog.arrive = null;
  if (dog.state === 'homeLap' || dog.state === 'tiles' || (a && a.phase === 'drink' && dog.state === 'drink')) {
    dog.lapping = false;
    go(dog, next(dog), ctx);
  }
}


export function prizeAbout(game) {
  const d = game.dog, o = game.owner, b = game.parkBall;
  if (b && b.state === 'hand' && ourLot(game, o.x, o.z)) { game.parkBall = null; toMat(game, 'ball'); }
  if ((d.carry !== 'stick' && d.carry !== 'ball') || !ourLot(game, d.x, d.z)) return;
  const door = frontDoor(game);
  if ((door && Math.hypot(door.cx - d.x, door.cz - OUT - d.z) <= tune(game).parkwalk.home.prizeAt) || indoorsAt(game, d.x, d.z)) {
    dropCarry(game, d.x, d.z);
  }
}

function prize(game) {
  const d = game.dog, w = game.walk, s = d.carry === 'stick' && d.carryId && w && w.sticks ? w.sticks.find(q => q.id === d.carryId) : null;
  if (s) s.at = 'home';
  toMat(game, d.carry);
  d.carry = null;
  d.carryId = null;
}

function toMat(game, kind) {
  const door = frontDoor(game), P = game.prizes || (game.prizes = []);
  if (!door) return;
  if (P.length >= MOST) P.shift();
  const free = MAT.map(([u, v]) => [door.cx + u, door.cz - v]).find(([x, z]) => !P.some(p => Math.abs(p.x - x) + Math.abs(p.z - z) < 1e-6));
  P.push({ kind, x: free[0], z: free[1] });
  game.events.push('prize:drop');
}

const FRONTS = new WeakMap();
function frontDoor(game) {
  if (!game.doors) return null;
  let d = FRONTS.get(game.doors);
  if (d === undefined) { d = game.doors.find(q => q.manual && q.exitTo === 'frontyard') || null; FRONTS.set(game.doors, d); }
  return d;
}

const LOTS = new WeakMap();
export function ourLot(game, x, z) {
  let L = LOTS.get(game.world);
  if (!L) {
    const g = game.world.doors.find(q => q.kind === 'gate'), nb = game.world.street.neighbours || [];
    L = { z: g.c, x0: Math.max(-Infinity, ...nb.filter(r => r[2] <= g.a).map(r => r[2])),
      x1: Math.min(Infinity, ...nb.filter(r => r[0] >= g.b).map(r => r[0])) };
    LOTS.set(game.world, L);
  }
  return z >= L.z && x >= L.x0 && x <= L.x1;
}
