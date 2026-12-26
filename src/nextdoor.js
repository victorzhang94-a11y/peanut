import { TUNE } from './tune.js?v=dc17f8a';
import { LEVEL, friendOk, friendThing } from './parkdogs.js?v=dc17f8a';
import { clockHours } from './day.js?v=dc17f8a';
import { take } from './peanutchaos.js?v=dc17f8a';

export function createNextDoor(game) {
  const f = game.fenceDog;
  return {
    toy: { kind: game.daily.fenceToy, state: 'his', x: f.x, z: f.z }, given: [], counted: new Set(), soil: [],
    run: 0, togetherAt: -Infinity, ballDone: false, chasedAt: -Infinity,
  };
}

export function stepNextDoor(game, dt) {
  const nd = game.nextDoor, P = game.asPeanut;
  if (!nd || !P || P.ended || !(dt > 0)) return;
  const F = TUNE.daily.friend, f = game.fenceDog, d = game.dog, along = Math.abs(d.vx);
  ballOver(game, nd, f, d);
  const on = friendOk(game) && along >= F.chaseSpeed && Math.abs(d.z - f.front) <= F.near && Math.abs(d.x - f.x) <= LEVEL;
  if (!on) { nd.run = 0; return; }
  nd.run += along * dt;
  if (nd.run < F.chaseRun) return;
  nd.run = 0;
  f.bowT = F.bow;
  if (game.time - nd.chasedAt >= TUNE.asPeanut.chaseRest && P.chaos) {
    nd.chasedAt = game.time; P.chaos.chased++;
    game.events.push('fence:chase');
  }
}

export function friendBark(game) {
  const nd = game.nextDoor, P = game.asPeanut;
  if (!nd || !P || !P.chaos || P.ended) return;
  const F = TUNE.daily.friend, f = game.fenceDog, d = game.dog;
  if (!friendOk(game) || Math.hypot(d.x - f.x, d.z - f.z) > F.hear) return;
  f.join = true;
  P.ev.push('fence:join');
  if (game.time - nd.togetherAt >= F.togetherRest && (friendThing(game, f.x, f.z, F.thing) || friendThing(game, d.x, d.z, F.thing))) {
    nd.togetherAt = game.time;
    P.chaos.chased++;
    P.ev.push('fence:together');
  }
}


const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const NOT_GIVEN = new Set(['food', 'sandwich', 'box', 'tug']);

function ballOver(game, nd, f, d) {
  const D = game.daily, day = game.day;
  if (nd.ballDone || !D || D.ballOver == null || nd.toy.state !== 'his' || !day || clockHours(day) < D.ballOver) return;
  nd.ballDone = true;
  const G = TUNE.daily.give, clear = TUNE.body.r * 2, bz = f.front - G.ballOut;
  let bx = clamp(f.x, f.run[0], f.run[1]);
  if (Math.hypot(bx - d.x, bz - d.z) < clear) {
    const side = d.x <= bx ? 1 : -1;
    for (const s of [side, -side]) {
      const x = clamp(d.x + s * clear, f.run[0], f.run[1]);
      if (Math.hypot(x - d.x, bz - d.z) >= clear - 1e-9) { bx = x; break; }
    }
  }
  Object.assign(nd.toy, { state: 'over', x: bx, z: bz });
  game.events.push('fence:ballOver');
}

export function giveContext(game, P) {
  const nd = game.nextDoor, it = P && P.carry, d = game.dog, f = game.fenceDog;
  if (!nd || !it || !f || d.state !== 'steer' || d.frenzy || game.match) return null;
  if (NOT_GIVEN.has(it.what) || NOT_GIVEN.has(it.id) || it === P.chaos.toy || it.hers) return null;
  if (Math.abs(d.z - f.front) > TUNE.daily.give.reach + 1e-9 || d.x < f.run[0] || d.x > f.run[1]) return null;
  return 'pGive';
}

export function giveAct(game, P) {
  if (giveContext(game, P) !== 'pGive') return;
  const nd = game.nextDoor, it = P.carry, C = P.chaos, d = game.dog, f = game.fenceDog, F = TUNE.daily.friend;
  P.carry = null;
  it.state = 'given'; it.counted = true;
  nd.given.push(it.what);
  const key = 'give:' + it.id;
  if (!nd.counted.has(key)) { nd.counted.add(key); C.given++; }
  P.ev.push('fence:give');
  if (nd.toy.state === 'his') {
    Object.assign(nd.toy, { state: 'over', x: clamp(d.x, f.run[0], f.run[1]), z: f.front - TUNE.body.r });
    f.bowT = F.bow;
    P.ev.push('fence:swap');
  }
}


export function yardSniff(game, P, id) {
  const nd = game.nextDoor, s = game.spots && game.spots.find(q => q.id === id);
  if (!nd || !s || s.where !== 'yard' || !P.chaos) return;
  const key = 'sniff:' + id;
  if (nd.counted.has(key)) return;
  nd.counted.add(key);
  P.chaos.chased++;
  P.ev.push('yard:sniff');
}

export function soilStep(game, P, it) {
  const nd = game.nextDoor, S = TUNE.daily.yards.soil, d = game.dog;
  if (!nd) return;
  if (it.lx == null) { it.lx = d.x; it.lz = d.z; it.sd = 0; return; }
  const step = Math.hypot(d.x - it.lx, d.z - it.lz);
  if (step <= S.jump) it.sd += step;
  it.lx = d.x; it.lz = d.z;
  const n = Math.floor((it.sd + 1e-9) / S.every);
  if (n > 0) {
    it.sd = Math.max(0, it.sd - n * S.every);
    if (nd.soil.length < S.max) nd.soil.push({ x: d.x, z: d.z });
  }
}


export function nextDoorHooks(game, params) {
  const nd = game.nextDoor, P = game.asPeanut, f = game.fenceDog, d = game.dog;
  if (!nd || !P || !P.chaos) return;
  if (params.get('swap') === '1' && nd.toy.state === 'his') {
    Object.assign(nd.toy, { state: 'over', x: clamp(d.x, f.run[0], f.run[1]), z: f.front - TUNE.body.r });
    f.bowT = TUNE.daily.friend.bow;
  }
  const id = params.get('carry'), pot = id && P.chaos.items.find(q => q.id === id && q.what === 'plant');
  if (!pot) return;
  if (P.carry !== pot) take(game, P, pot);
  const S = TUNE.daily.yards.soil, ax = Math.sin(d.heading), az = Math.cos(d.heading);
  nd.soil.length = 0;
  for (let k = 1; k <= S.max / 2; k++) nd.soil.push({ x: d.x - ax * S.every * k, z: d.z - az * S.every * k });
}
