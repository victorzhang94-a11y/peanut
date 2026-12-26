import { inRect } from '../geom.js?v=f075809';
import { easeAngle } from '../ease.js?v=f075809';
import { plan, openCell } from '../route.js?v=f075809';
import { ACCEL, STOP, go, next, seek, move, tune, wrap } from './core.js?v=f075809';
import { indoorsAt, hold } from './needs.js?v=f075809';
import { clockHours } from '../day.js?v=f075809';
import { sceneryLayout } from '../scenery.js?v=f075809';
import { dinnerDue } from './home.js?v=f075809';
import { foodNext } from '../feeding.js?v=f075809';
import { overlay } from '../lang.js?v=f075809';
import { words } from '../withher.js?v=f075809';
import * as ZH from '../zh/peanut/wants.js?v=f075809';

export const KINDS = ['go', 'hungry', 'out', 'play', 'company', 'tired', 'thirsty', 'hot', 'couch', 'bed'];
export const HINTS_EN = { go: "She's sniffing about: she needs to go", hungry: "She's staring at her bowl",
  out: "She's whining at the door", play: "She's brought you her ball", company: 'She wants a cuddle',
  tired: "She's flopped in the sun", thirsty: "She's licking her lips: she's thirsty",
  hot: "She's panting, looking for somewhere cool", couch: 'She wants a couch cuddle',
  bed: "She's yawning: bedtime" };
export const HINTS = overlay(HINTS_EN, ZH.HINTS);
words('WANTS', HINTS_EN, HINTS);
const FROM = new Set(['roam', 'sleep', 'tiles']);
const OWN = new Set(['ask', 'flop', 'drink', 'pant']);
const PARK = new Set(['roam', 'follow', 'loose']);
const ANSWERED_BY = { company: new Set(['pat', 'lap', 'join', 'hello']), play: new Set(['fetch', 'tug', 'chase', 'snap']),
  hungry: new Set(['wait', 'breakfast', 'puzzle']), couch: new Set(['lap']) };
const AT = 0.3;
const UP = 6;
const STILL = [0, 0];

export const states = {
  ask: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; },
    step(dog, ctx, dt, ev) {
      const w = dog.want, W = tune(ctx).wants, o = ctx.owner;
      if (w && w.kind === 'out' && dog.onLead) {
        credit(dog, ctx, w, ev);
        dog.want = null; rest(dog, 'out', W);
        return go(dog, next(dog), ctx);
      }
      if (!w || dog.onLead || dog.loose || dog.frenzy) return drop(dog, ctx);
      if ((w.kind === 'couch' || w.beg) && ctx.day.moments.bedtime) return drop(dog, ctx);
      if (w.dinner && !w.beg && late(ctx)) begAt(ctx, w, W);
      urging(w, dt, W);
      if (w.t >= (w.dinner ? tune(ctx).feed.askFor : W.askFor) - 1e-9 && w.kind !== 'bed') return ignored(dog, ctx, ev);
      const spot = where(dog, ctx, w);
      if (!spot) return drop(dog, ctx);
      if (w.kind === 'thirsty' && (w.lick += dt) >= W.lickEvery) { w.lick = 0; ev.push('lick'); }
      const d = Math.hypot(spot[0] - dog.x, spot[1] - dog.z);
      if (w.kind === 'company' ? d > W.cuddleStop + 0.6 : !w.at || w.kind === 'play' && !w.dropped ? d > AT : false) {
        const want = seek(dog, ctx, spot[0], spot[1], W.run, w.kind === 'company' ? W.cuddleStop : 0);
        if (!want) return drop(dog, ctx);
        move(dog, ctx, dt, want, ACCEL);
        return;
      }
      if (w.kind === 'play' && !w.carry) { w.carry = true; ctx.ball.state = 'mouth'; ev.push('fetched'); return; }
      if (w.kind === 'play' && !w.dropped) { dropBall(dog, ctx); w.dropped = true; ev.push('dropBall'); }
      move(dog, ctx, dt, STILL, STOP);
      const fixed = w.kind === 'out' || (w.kind === 'hungry' && !w.beg) || w.kind === 'thirsty', lx = fixed ? w.lx : o.x, lz = fixed ? w.lz : o.z;
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(lx - dog.x, lz - dog.z), 8, dt));
      if (!w.at) {
        w.at = true; w.cue = 0;
        if (!w.bonus && !w.walk && !w.beg) ev.push('want:' + w.kind);
        if (w.kind === 'tired') return go(dog, 'flop', ctx);
      }
      if (w.kind === 'thirsty' && w.station) { sip(dog, w.lx, w.lz); return go(dog, 'drink', ctx); }
      if (w.kind === 'thirsty' && wet(ctx)) { sip(dog, w.lx, w.lz, true); return go(dog, 'drink', ctx); }
      w.cue += dt;
      if ((w.kind === 'out' || w.kind === 'couch') && w.cue >= W.whineEvery) { w.cue = 0; ev.push('whine'); }
      if (w.dinner && (w.again || w.beg) && w.cue >= tune(ctx).feed.whine) { w.cue = 0; ev.push('whine'); }
      if (w.kind === 'company' && w.cue >= W.nudgeEvery) { w.cue = 0; dog.nudges = (dog.nudges || 0) + 1; }
    },
  },
  flop: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; calm(dog); },
    step(dog, ctx, dt, ev) {
      const W = tune(ctx).wants;
      if (dog.onLead || dog.loose) { grumpy(dog, ctx, ev); return drop(dog, ctx); }
      move(dog, ctx, dt, STILL, STOP);
      if (dog.stateT >= W.flopFor - 1e-9) {
        dog.tired = 0;
        credit(dog, ctx, dog.want, ev);
        dog.want = null; rest(dog, 'tired', W);
        go(dog, next(dog), ctx);
      }
    },
  },
  drink: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.resist = 0; dog.lapping = false; calm(dog); },
    step(dog, ctx, dt, ev) {
      const W = tune(ctx).wants, s = dog.sip, w = dog.want;
      if (!s || dog.loose || (w && !w.walk && dog.onLead)) { dog.lapping = false; return w && !w.walk ? drop(dog, ctx) : go(dog, next(dog), ctx); }
      if (s.home && !wet(ctx)) { dog.lapping = false; return go(dog, next(dog), ctx); }
      if (!dog.lapping && !s.stared && (dog.onLead || s.tap) && Math.hypot(s.lx - dog.x, s.lz - dog.z) > W.stationAt + 1e-6) {
        const want = dog.stateT < UP ? seek(dog, ctx, s.lx, s.lz, W.run, W.stationAt - 0.15) : null;
        if (!want) return go(dog, next(dog), ctx);
        move(dog, ctx, dt, want, ACCEL);
        return;
      }
      if (s.dry) {
        if (!s.stared) { s.stared = true; s.lick = 0; ev.push('tap:dry'); }
        if ((s.lick += dt) >= W.lickEvery) { s.lick = 0; ev.push('lick'); }
      } else if (!dog.lapping) { dog.lapping = true; ev.push('drinking'); if (s.tap) ev.push('tap:drink'); }
      const o = ctx.owner, by = !dog.onLead || Math.hypot(s.lx - o.x, s.lz - o.z) <= W.walkedTo + 0.5;
      if (!by && hold(dog, ctx, dt)) { dog.lapping = false; if (!s.dry) rest(dog, 'thirsty', W); return go(dog, 'follow', ctx); }
      if (by) move(dog, ctx, dt, STILL, STOP);
      dog.heading = wrap(easeAngle(dog.heading, Math.atan2(s.lx - dog.x, s.lz - dog.z), 8, dt));
      if (s.dry) { if (dog.stateT >= W.drinkFor - 1e-9) go(dog, next(dog), ctx); return; }
      if (dog.stateT >= W.drinkFor - 1e-9) {
        dog.thirst = 0; dog.heat = Math.max(0, (dog.heat || 0) - W.drinkCool); dog.lapping = false;
        const B = s.home ? ctx.waterBowl : null, yours = !!B && !!B.filled;
        if (B) { B.left = Math.max(0, B.left - 1); if (!B.left) B.filled = false; }
        ev.push('drink');
        if (w && (w.kind === 'thirsty' || (w.kind === 'hot' && dog.heat < W.hotAt))) {
          if (!w.bonus && (w.filled || yours || (w.walk && dog.onLead))) credit(dog, ctx, w, ev);
          dog.want = null;
        }
        if (s.tap) { ev.push('tap:splash'); return go(dog, 'splash', ctx); }
        return go(dog, next(dog), ctx);
      }
    },
  },
  pant: {
    enter(dog) { dog.path = null; dog.target = null; dog.urge = null; dog.resist = 0; dog.pantT = 0; },
    step(dog, ctx, dt, ev) {
      const W = tune(ctx).wants, w = dog.want, mine = !!w && w.kind === 'hot', home = mine && !w.walk;
      if (dog.loose || (home && (dog.onLead || dog.frenzy)) || (w && !mine && !w.walk)) return home ? drop(dog, ctx) : go(dog, next(dog), ctx);
      if ((dog.pantT += dt) >= W.pantEvery) { dog.pantT = 0; ev.push('pant'); }
      if (mine && !w.at) {
        urging(w, dt, W);
        if (w.t >= W.askFor - 1e-9) return ignored(dog, ctx, ev);
        if (Math.hypot(w.x - dog.x, w.z - dog.z) > AT) {
          const want = seek(dog, ctx, w.x, w.z, W.run);
          if (!want) return drop(dog, ctx);
          move(dog, ctx, dt, want, ACCEL);
          return;
        }
        w.at = true;
      }
      if (mine) calm(dog);
      if (dog.onLead) { if (hold(dog, ctx, dt)) { rest(dog, 'hot', W); return go(dog, 'follow', ctx); } }
      else move(dog, ctx, dt, STILL, STOP);
      dog.heat = Math.max(0, (dog.heat || 0) - W.coolLie * dt);
      if (dog.heat <= W.coolTo + 1e-9) {
        ev.push('cooled');
        if (mine) { if (w.walk && dog.onLead) credit(dog, ctx, w, ev); dog.want = null; }
        rest(dog, 'hot', W);
        return go(dog, next(dog), ctx);
      }
    },
  },
};

const SPOT = [0, 0];
function where(dog, ctx, w) {
  const o = ctx.owner;
  switch (w.kind) {
    case 'out': case 'hungry': case 'tired': case 'thirsty': case 'couch': case 'bed': SPOT[0] = w.x; SPOT[1] = w.z; return SPOT;
    case 'play': {
      const b = ctx.ball;
      if (!b || (!w.carry && b.state !== 'lying')) return null;
      if (!w.carry) { SPOT[0] = b.x; SPOT[1] = b.z; return SPOT; }
      SPOT[0] = o.x + Math.sin(o.heading || 0) * tune(ctx).wants.dropAt; SPOT[1] = o.z + Math.cos(o.heading || 0) * tune(ctx).wants.dropAt;
      if (w.dropped || !openCell(ctx.grid, SPOT[0], SPOT[1])) { SPOT[0] = o.x; SPOT[1] = o.z; }
      return SPOT;
    }
    case 'company': SPOT[0] = o.x; SPOT[1] = o.z; return SPOT;
  }
  return null;
}

export function herWantHooks(game, params) {
  const k = params.get('herwant'), d = game.dog, W = tune(game).wants;
  if (!k || !KINDS.includes(k) || k === 'go' || d.player) return;
  if (herWant(game, k)) { d.want.t = W.urgentAfter; d.want.urgent = true; }
}
export function herWant(game, k) {
  const d = game.dog;
  begin(d, game, k, tune(game).wants, d.wantRest || (d.wantRest = {}), game.events);
  return d.want;
}

export function wantSpot(dog, ctx) {
  const w = dog.want;
  if (!w || dog.player || w.walk || w.kind === 'go') return null;
  if (w.kind === 'hot') { SPOT[0] = w.x; SPOT[1] = w.z; return SPOT; }
  if (w.kind === 'out' && ctx.leadAt === 'hook' && ctx.hook) { SPOT[0] = ctx.hook[0]; SPOT[1] = ctx.hook[1]; return SPOT; }
  if (w.dinner) {
    const n = foodNext(ctx);
    SPOT[0] = n ? n[0] : ctx.meal.x; SPOT[1] = n ? n[1] : ctx.meal.z;
    return SPOT;
  }
  return where(dog, ctx, w);
}

function dropBall(dog, ctx) {
  const b = ctx.ball;
  if (!b) return;
  b.state = 'lying'; b.y = 0;
  b.x = dog.x + Math.sin(dog.heading) * 0.25; b.z = dog.z + Math.cos(dog.heading) * 0.25;
}

function drop(dog, ctx) {
  const w = dog.want;
  if (w && w.kind === 'play' && w.carry && !w.dropped && ctx.ball && ctx.ball.state === 'mouth') dropBall(dog, ctx);
  dog.want = null;
  if (w) rest(dog, w.kind, tune(ctx).wants, restOf(ctx, w));
  return go(dog, next(dog), ctx);
}
function ignored(dog, ctx, ev) {
  const w = dog.want, F = ctx.feed;
  if (w && w.dinner && F) {
    if (F.ignored) return drop(dog, ctx);
    F.ignored = true;
  }
  if (ctx.day) ctx.day.stats.ignored++;
  if (ev) ev.push('ignored');
  if (dog.want && dog.want.kind === 'play') { dog.boredT = tune(ctx).wants.boredFor; if (ev) ev.push('sigh'); }
  return drop(dog, ctx);
}
const rest = (dog, kind, W, secs = W.rest) => { (dog.wantRest || (dog.wantRest = {}))[kind] = secs; };
const restOf = (ctx, w) => (w && w.dinner ? tune(ctx).feed.again : tune(ctx).wants.rest);
const late = ctx => !!(ctx.feed && ctx.feed.late && ctx.day.moments.couch);
function begAt(ctx, w, W) { w.beg = true; w.at = false; couchAt(ctx, w, W); }
function couchAt(ctx, w, W) { const c = ctx.world.couch; w.x = c.x + c.w / 2 - W.couchIn; w.z = c.z - c.d / 2 - W.couchGap; }
function credit(dog, ctx, w, ev) {
  if (ctx.day) ctx.day.stats.answered++;
  dog.answeredT = w ? w.t : 0;
  ev.push('answered');
}
function calm(dog) { if (dog.want) dog.want.urgent = false; }
function urging(w, dt, W) { w.t += dt; w.urgent = !!w.dinner || w.t >= W.urgentAfter - 1e-9; }
function sip(dog, lx, lz, home = false) {
  const s = dog.sip || (dog.sip = { lx: 0, lz: 0, home: false, tap: false, dry: false, stared: false, lick: 0 });
  s.lx = lx; s.lz = lz; s.home = home; s.tap = false; s.dry = false; s.stared = false; s.lick = 0;
}
export const bowlWet = ctx => !ctx.waterBowl || (ctx.waterBowl.left > 0 && !ctx.waterBowl.held);
const wet = bowlWet;

export function fillBowl(game) {
  const W = tune(game).wants, d = game.dog, w = d.want;
  if (game.waterBowl) { game.waterBowl.left = W.bowlHolds; game.waterBowl.filled = true; }
  if (d.player) return;
  if (w && w.kind === 'thirsty' && !w.walk) { w.filled = true; return; }
  if (w || d.state !== 'roam' || d.onLead || d.loose) return;
  const s = waterSpot(game);
  if (!s || !plan(d, game, s.x, s.z)) return;
  d.want = { kind: 'thirsty', t: 0, at: false, cue: 0, x: s.x, z: s.z, lx: s.lx, lz: s.lz, carry: false, dropped: false, lick: 0, bonus: true };
  go(d, 'ask', game);
}

export function drinkAt(dog, ctx, x, z, home = false) {
  sip(dog, x, z, home);
  const t = ctx.lay && ctx.lay.tap;
  if (t && Math.hypot(x - t.x, z - t.z) <= TAP_AT) { dog.sip.tap = true; dog.sip.dry = tapDry(ctx); }
  go(dog, 'drink', ctx);
}
const TAP_AT = 1;

export const tapDry = ctx => !!ctx.jobs && !ctx.jobs.list.some(j => j.kind === 'parkTap' && j.state === 'done');

export function arrived(dog, ctx, kinds, ev) {
  const w = dog.want, mine = !!w && kinds.includes(w.kind);
  credit(dog, ctx, mine ? w : null, ev);
  if (!mine) return;
  if (w.kind === 'play') dog.sincePlay = 0;
  if (w.kind === 'company') dog.sinceCuddle = 0;
  dog.want = null; rest(dog, w.kind, tune(ctx).wants);
}

export const mischief = (dog, ctx) => (dog.boredT > 0 ? tune(ctx).wants.boredMischief : 1);
export function grumpy(dog, ctx, ev) {
  if (dog.player) return;
  dog.grumpyT = tune(ctx).wants.grumpyFor;
  if (ev) ev.push('grumpy');
}

export function wantsAbout(dog, ctx, dt, ev) {
  if (dog.grumpyT > 0) dog.grumpyT = Math.max(0, dog.grumpyT - dt);
  if (dog.boredT > 0) dog.boredT = Math.max(0, dog.boredT - dt);
  if (dog.player || !ctx.wantsOn || !ctx.day || ctx.day.ended) return;
  const W = tune(ctx).wants, o = ctx.owner, day = ctx.day;
  const r = dog.wantRest || (dog.wantRest = {});
  for (const k in r) if (r[k] > 0) r[k] -= dt;
  dog.sincePlay = (dog.sincePlay || 0) + dt;
  dog.sinceCuddle = (dog.sinceCuddle || 0) + dt;
  const sp = Math.hypot(dog.vx || 0, dog.vz || 0);
  dog.tired = (dog.tired || 0) + (sp > W.tiredRun ? sp * dt * W.tiredPerM : 0) + (!indoorsAt(ctx, dog.x, dog.z) && dog.onLead ? dt * W.tiredOut : 0);
  feel(dog, ctx, dt, W, sp);
  if (walkWants(dog, ctx, dt, W, r, ev)) return;
  if (!dog.frenzy && inPark(ctx, dog) && park(dog, ctx, W, r, ev)) return;
  if (dog.want && dog.want.kind === 'go' && !dog.needy) dog.want = null;
  if (dog.want && dog.want.kind === 'go') urging(dog.want, dt, W);
  const w0 = dog.want;
  if (w0 && w0.kind !== 'go' && !w0.walk && !OWN.has(dog.state)) {
    if (ANSWERED_BY[w0.kind] && ANSWERED_BY[w0.kind].has(dog.state)) { credit(dog, ctx, w0, ev); if (w0.kind === 'company') dog.sinceCuddle = 0; if (w0.kind === 'play') dog.sincePlay = 0; }
    dog.want = null; rest(dog, w0.kind, W, restOf(ctx, w0));
  }
  if (dog.want || !FROM.has(dog.state) || dog.onLead || dog.loose || dog.frenzy || !o || o.inBed || o.swimming) return;
  if (ctx.visit && ctx.visit.phase !== 'away' && ctx.visit.phase !== 'gone' && ctx.visit.phase !== 'done') return;
  const k = pick(dog, ctx, W, day, r);
  if (!k) return;
  if (k === 'go') { dog.want = { kind: 'go', t: 0, at: true }; ev.push('want:go'); return; }
  begin(dog, ctx, k, W, r, ev);
}

function begin(dog, ctx, k, W, r, ev) {
  const w = dog.want = { kind: k, t: 0, at: false, cue: 0, x: 0, z: 0, lx: 0, lz: 0, carry: false, dropped: false };
  if (k === 'bed') { w.x = ctx.world.penStart[0]; w.z = ctx.world.penStart[1]; r.bed = Infinity; ev.push('yawn'); }
  if (k === 'couch') { couchAt(ctx, w, W); r.couch = Infinity; }
  if (k === 'out') { const door = front(ctx); w.x = door.cx; w.z = door.cz + W.doorGap; w.lx = door.cx; w.lz = door.cz; }
  if (k === 'hungry') { const m = ctx.meal; w.x = m.sx + W.bowlGap; w.z = m.sz; w.lx = m.sx; w.lz = m.sz; }
  if (k === 'hungry' && dinnerDue(ctx)) {
    w.dinner = true; w.urgent = true;
    w.again = !!ctx.feed.ignored;
    if (late(ctx)) begAt(ctx, w, W);
  }
  if (k === 'tired') { const s = sunny(dog, ctx); if (!s) { dog.want = null; rest(dog, k, W); return; } w.x = s[0]; w.z = s[1]; }
  if (k === 'thirsty') {
    const s = waterSpot(ctx);
    if (!s || !plan(dog, ctx, s.x, s.z)) { dog.want = null; rest(dog, k, W); return; }
    w.x = s.x; w.z = s.z; w.lx = s.lx; w.lz = s.lz; w.lick = W.lickEvery;
  }
  if (k === 'hot') {
    const s = coolest(dog, ctx);
    if (!s) { dog.want = null; rest(dog, k, W); return; }
    w.x = s.x; w.z = s.z;
    ev.push('want:hot');
    return go(dog, 'pant', ctx);
  }
  go(dog, 'ask', ctx);
}

const CUE = { hot: 'pant', thirsty: 'lick' };
function walkWants(dog, ctx, dt, W, r, ev) {
  const inside = indoorsAt(ctx, dog.x, dog.z), w = dog.want;
  if (w && w.walk) {
    if (inside) {
      if (w.kind === 'hot' && dog.onLead) credit(dog, ctx, w, ev);
      dog.want = null;
      if (w.kind === 'hot') rest(dog, 'hot', W);
      return true;
    }
    if (dog.state === 'drink' || dog.state === 'pant' || dog.state === 'ask') return false;
    urging(w, dt, W);
    if (w.t >= W.askFor - 1e-9) { if (ctx.day) ctx.day.stats.ignored++; ev.push('ignored'); dog.want = null; rest(dog, w.kind, W); return true; }
    if ((w.cue += dt) >= (w.kind === 'hot' ? W.pantEvery : W.lickEvery)) { w.cue = 0; ev.push(CUE[w.kind]); }
    return false;
  }
  if (w || inside || atHomeYard(ctx, dog) || dog.frenzy || dog.player) return false;
  const k = !(r.hot > 0) && dog.heat >= W.hotAt ? 'hot' : !(r.thirsty > 0) && dog.thirst >= W.thirstAt ? 'thirsty' : null;
  if (!k) return false;
  dog.want = { kind: k, t: 0, at: true, cue: 0, walk: true, urgent: false };
  ev.push('want:' + k, CUE[k]);
  return false;
}

function feel(dog, ctx, dt, W, sp) {
  const out = !indoorsAt(ctx, dog.x, dog.z), hot = out && hotNow(ctx, W), sun = hot && !shadeAt(ctx, dog.x, dog.z);
  const ran = sp > W.tiredRun ? sp * dt : 0, hotDay = !!ctx.daily && ctx.daily.twist === 'hot';
  dog.thirst = (dog.thirst || 0) + ((out && dog.onLead ? W.thirstOut * dt : 0) + ran * W.thirstPerM) * (hot ? W.thirstHot : 1) *
    (hotDay ? tune(ctx).daily.hot.thirst : 1);
  if (sun) dog.heat = (dog.heat || 0) + W.heatSun * dt + sp * dt * W.heatPerM;
  else if (dog.state !== 'pant') dog.heat = Math.max(0, (dog.heat || 0) - W.heatCool * dt);
}
const hotNow = (ctx, W) => {
  const h = clockHours(ctx.day), r = ctx.daily && ctx.daily.twist === 'hot' ? tune(ctx).daily.hot.hours : W.hot;
  return h >= r[0] && h < r[1];
};
const inPark = (ctx, dog) => !!(ctx.world && ctx.world.street) && inRect(dog.x, dog.z, ctx.world.street.park);

function park(dog, ctx, W, r, ev) {
  const lure = dog.lure, p = places(ctx.world), w = dog.want;
  const strain = kind => (dog.onLead && w && w.walk && w.kind === kind ? W.strainPull : 0);
  if (dog.thirst >= W.thirstAt && !(r.thirsty > 0)) {
    const [sx, sz] = p.water, dx = sx - dog.x, dz = sz - dog.z, d = Math.hypot(dx, dz);
    const walked = !dog.onLead || Math.hypot(sx - ctx.owner.x, sz - ctx.owner.z) <= W.walkedTo;
    if (d <= W.stationAt && walked && PARK.has(dog.state)) { sip(dog, sx, sz); go(dog, 'drink', ctx); return true; }
    if (!dog.onLead && w && w.walk && w.kind === 'thirsty' && d <= W.stationReach && PARK.has(dog.state)) {
      const k = (W.stationAt - 0.15) / Math.max(d, 1e-6), x = sx - dx * k, z = sz - dz * k;
      if (openCell(ctx.grid, x, z) && plan(dog, ctx, x, z)) {
        Object.assign(w, { at: false, station: true, x, z, lx: sx, lz: sz, lick: 0 });
        go(dog, 'ask', ctx);
        return true;
      }
    }
    const k = strain('thirsty') || W.stationPull;
    if (lure && d > 1e-6 && d <= W.stationReach) { lure[0] += dx / d * k; lure[1] += dz / d * k; }
  }
  if (dog.heat >= W.hotAt && !(r.hot > 0) && (!dog.want || dog.want.walk)) {
    if (shadeAt(ctx, dog.x, dog.z)) {
      if (PARK.has(dog.state)) { go(dog, 'pant', ctx); if (!ev.includes('pant')) ev.push('pant'); return true; }
    } else if (lure) {
      let bx = 0, bz = 0, bd = Infinity;
      for (const t of p.trees) {
        const d = Math.hypot(t.x - dog.x, t.z - dog.z) - t.canopy * W.shadeIn;
        if (d < bd) { bd = d; bx = t.x; bz = t.z; }
      }
      const dx = bx - dog.x, dz = bz - dog.z, d = Math.hypot(dx, dz);
      const k = strain('hot') || W.shadePull;
      if (bd <= W.shadeReach && d > 1e-6) { lure[0] += dx / d * k; lure[1] += dz / d * k; }
    }
  }
  return false;
}

function pick(dog, ctx, W, day, r) {
  const o = ctx.owner, home = indoorsAt(ctx, dog.x, dog.z) || atHomeYard(ctx, dog), hour = clockHours(day), flags = ctx.flags || {};
  const free = k => !(r[k] > 0);
  if (free('go') && dog.needy && indoorsAt(ctx, dog.x, dog.z)) return 'go';
  if (!home || !(flags.crate || dog.letIn)) return null;
  if (free('bed') && day.moments.bedtime) return 'bed';
  if (free('hot') && dog.heat >= W.hotAt) return 'hot';
  if (free('thirsty') && dog.thirst >= W.thirstAt) return 'thirsty';
  const fed = !!flags.fed, meal = ctx.meal;
  if (free('hungry') && !fed && meal && !meal.down && (day.walks >= 1 || hour >= tune(ctx).home.feedBy)) return 'hungry';
  const dinner = dinnerDue(ctx);
  if (free('hungry') && dinner && dog.state !== 'sleep' && !day.moments.bedtime) return 'hungry';
  if (free('couch') && day.moments.couch && !day.moments.bedtime && !o.couch && !dinner) return 'couch';
  if (free('out') && ((day.walks === 0 && hour >= W.outAt) || (day.walks > 0 && hour - day.lastWalk >= W.outAgain))) return 'out';
  if (free('tired') && dog.tired >= W.tiredAt) return 'tired';
  const near = Math.hypot(o.x - dog.x, o.z - dog.z) <= W.cuddleNear && !o.couch;
  if (free('play') && dog.sincePlay >= W.playAfter && hour >= W.playFrom && ctx.ball && ctx.ball.state === 'lying' && near &&
    plan(dog, ctx, ctx.ball.x, ctx.ball.z)) return 'play';
  if (free('company') && dog.sinceCuddle >= W.cuddleAfter && near && ctx.indoors) return 'company';
  return null;
}

function atHomeYard(ctx, dog) {
  const w = ctx.world;
  if (!w || !w.rooms) return false;
  for (const id of ['rear_yard', 'pool_area', 'pool_pad', 'pool_path', 'turf', 'alfresco', 'garden_bed', 'front_yard'])
    if (w.rooms[id] && inRect(dog.x, dog.z, w.rooms[id])) return true;
  return false;
}

const FRONT = new WeakMap();
function front(ctx) {
  let d = FRONT.get(ctx.doors);
  if (!d) { d = ctx.doors.find(q => q.manual && q.exitTo === 'frontyard'); FRONT.set(ctx.doors, d); }
  return d;
}

const SUNS = new WeakMap();
export function SUN(world) {
  let s = SUNS.get(world);
  if (!s) {
    const r = world.rooms;
    s = [[r.alfresco[2] - 1.2, r.alfresco[3] - 0.6], [r.living[0] + 1.1, r.living[3] - 0.7], [(r.turf[0] + r.turf[2]) / 2, r.turf[1] + 3]];
    SUNS.set(world, s);
  }
  return s;
}
const COOLS = new WeakMap();
export function COOL(world) {
  let c = COOLS.get(world);
  if (!c) {
    const r = world.rooms, bed = world.things.find(t => t.kind === 'dog_bed');
    c = [{ x: (r.entry[0] + r.entry[2]) / 2, z: r.entry[3] - 2, tiles: true }, { x: r.dining[2] - 0.55, z: r.dining[1] + 1.4, tiles: true },
      { x: r.living[2] - 1.2, z: r.living[1] + 1.9, tiles: true }, { x: r.alfresco[0] + 1.3, z: r.alfresco[1] + 0.9, tiles: false }];
    if (bed) c.push({ x: bed.x, z: bed.z, tiles: false });
    COOLS.set(world, c);
  }
  return c;
}
function coolest(dog, ctx) {
  let best = null, bd = Infinity;
  for (const s of COOL(ctx.world)) {
    const g = Math.hypot(s.x - dog.x, s.z - dog.z);
    if (g < bd && openCell(ctx.grid, s.x, s.z) && plan(dog, ctx, s.x, s.z)) { bd = g; best = s; }
  }
  return best;
}

const WATER = new WeakMap();
export function waterSpot(ctx) {
  const world = ctx.world;
  if (WATER.has(world)) return WATER.get(world);
  const b = world.things.find(t => t.id === 'water_bowl') || world.things.find(t => t.kind === 'dog_bowl'), g = tune(ctx).wants.waterGap;
  let s = null;
  if (b) for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const x = b.x + dx * g, z = b.z + dz * g;
    if (!ctx.grid || openCell(ctx.grid, x, z)) { s = { x, z, lx: b.x, lz: b.z }; break; }
  }
  if (ctx.grid) WATER.set(world, s);
  return s;
}

const PLACES = new WeakMap();
function places(world) {
  let p = PLACES.get(world);
  if (!p) {
    const lay = sceneryLayout(world);
    p = { roofs: (world.roof || []).map(([x, z, w, d]) => [x, z, x + w, z + d]), trees: lay.trees.filter(t => inRect(t.x, t.z, world.street.park)),
      sails: lay.sails.map(s => s.rect), water: lay.water, park: world.street.park };
    PLACES.set(world, p);
  }
  return p;
}
export function shadeAt(ctx, x, z) {
  const p = places(ctx.world);
  for (const r of p.roofs) if (inRect(x, z, r)) return true;
  if (!inRect(x, z, p.park)) return false;
  const k = tune(ctx).wants.shadeIn;
  for (const t of p.trees) if (Math.hypot(t.x - x, t.z - z) < t.canopy * k) return true;
  for (const r of p.sails) if (inRect(x, z, r)) return true;
  return false;
}

function sunny(dog, ctx) {
  let best = null, bd = Infinity;
  for (const s of SUN(ctx.world)) {
    const g = Math.hypot(s[0] - dog.x, s[1] - dog.z);
    if (g < bd && openCell(ctx.grid, s[0], s[1]) && plan(dog, ctx, s[0], s[1])) { bd = g; best = s; }
  }
  return best;
}

const ANSWERS = { business: 'go', accident: 'go', leadOn: 'out', thrown: 'play', kicked: 'play', 'use:tug': 'play', 'stick:tug': 'play',
  'feed:feeding': 'hungry', pat: 'company', lap: 'company', 'hug:join': 'company', tuckIn: 'bed',
  'find:ball': 'play', 'find:stick': 'play', 'find:chip': 'hungry', 'retiree:biscuit': 'hungry' };
export function answer(game, from = 0) {
  const d = game.dog, ev = game.events;
  if (d.player) return;
  const lap = d.state === 'lap' && !!(d.thing && d.thing.at);
  if (lap && !d.lapped) ev.push('lap');
  d.lapped = lap;
  for (let i = from; i < ev.length; i++) {
    const k = ev[i] === 'lap' && d.want && d.want.kind === 'couch' ? 'couch' : ANSWERS[ev[i]];
    if (!k) continue;
    if (k === 'play') d.sincePlay = 0;
    if (k === 'company') d.sinceCuddle = 0;
    const w = d.want;
    if (!w || w.kind !== k) continue;
    if (ev[i] !== 'accident') credit(d, game, w, ev);
    d.want = null;
    if (d.state === 'ask') go(d, next(d), game);
  }
}
