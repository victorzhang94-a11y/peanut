import { inRect } from './geom.js?v=0da81a3';
import { snapshot, locked, startFade } from './checkpoint.js?v=0da81a3';
import { createBond } from './bond.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { lang } from './lang.js?v=0da81a3';
import * as G from './zh/grammar.js?v=0da81a3';
import { startOuting } from './parkwalk.js?v=0da81a3';
import { putBowlBack } from './jobs.js?v=0da81a3';
import { stopFeed } from './feeding.js?v=0da81a3';
import { leaveCook } from './cook.js?v=0da81a3';
import { leaveVacRun } from './vacrun.js?v=0da81a3';
import { clearCup } from './coffee.js?v=0da81a3';
import { tapsOff } from './sink.js?v=0da81a3';

export const MOMENTS = ['visitor', 'pool', 'couch', 'bedtime', 'end'];
const STATS = { jump: 'jumps', lunge: 'lunges', escape: 'escapes', frenzy: 'frenzies', accident: 'accidents', raid: 'raids' };
const EPS = 1e-6;

const perMinute = () => TUNE.day.length / ((TUNE.day.end - TUNE.day.start) * 60);
const timeAt = hour => (hour - TUNE.day.start) / (TUNE.day.end - TUNE.day.start) * TUNE.day.length;
const hourOf = (day, m) => (m === 'end' ? day.end : TUNE.day[m]);

export function createDay(game, { startHour = TUNE.day.start } = {}) {
  const D = TUNE.day, end = D.end, hour = Math.min(end, Math.max(D.start, Number.isFinite(startHour) ? startHour : D.start));
  const day = { t: timeAt(hour), speed: 0, moms: MOMENTS, end, moments: Object.fromEntries(MOMENTS.map(m => [m, false])), ended: false,
    stats: { jumps: {}, lunges: 0, escapes: 0, frenzies: 0, accidents: 0, rolls: 0, closeCalls: 0, tried: 0, things: 0,
      walks: 0, play: 0, cuddles: 0, answered: 0, ignored: 0, runM: 0, outT: 0, am: 0, pm: 0,
      ripped: 0, knocked: 0, chases: 0, cleared: 0,
      raids: 0,
      laps: 0 },
    run: {}, owed: 0, owedRate: 0, live: 0, drift: 0,
    names: {}, walks: 0, lastWalk: -Infinity, out: false, outing: null, start: null, walked: false, hinted: {} };
  game.day = day;
  game.flags = {};
  if (game.dog) game.dog.settle = 0;
  game.bond = createBond();
  let now = -1;
  for (let i = 0; i < MOMENTS.length; i++) if (hourOf(day, MOMENTS[i]) <= hour + 1e-9) now = i;
  for (let i = 0; i < now; i++) day.moments[MOMENTS[i]] = true;
  if (game.dog) { game.dog.saidHi = hour > D.start + 1e-9; game.dog.letIn = null; game.dog.via = null; game.dog.back = null; }
  if (game.owner && game.doors) day.start = snapshot(game);
  day.speed = speed(game);
  return day;
}

export function stepDay(game, dt) {
  const day = game.day;
  if (!day || day.ended) return;
  if (!locked(game)) latch(game);
  day.t += dt * rate(game) + (day.live ? pay(game, dt) : 0);
  for (let i = 0; i < day.moms.length && !day.ended; i++) {
    const m = day.moms[i];
    if (!day.moments[m] && day.t >= timeAt(hourOf(day, m)) - EPS) arrive(game, m);
  }
  day.speed = speed(game);
}

export function clockHours(day) {
  const D = TUNE.day;
  return D.start + day.t / D.length * (D.end - D.start);
}

export function clockText(day) {
  const mins = Math.round(clockHours(day) * 6) * 10, h = Math.floor(mins / 60) % 24, m = mins % 60;
  if (lang() === 'zh') return G.clock(h, m);
  return `${h % 12 || 12}:${m < 10 ? '0' : ''}${m} ${h < 12 ? 'am' : 'pm'}`;
}

export function mishap(game, kind, who) {
  if (!Object.hasOwn(STATS, kind)) throw new Error(`no such mishap: ${kind}`);
  const day = game.day;
  if (!day || day.ended || locked(game)) return;
  if (kind === 'jump') {
    const id = who || 'someone';
    day.stats.jumps[id] = (day.stats.jumps[id] || 0) + 1;
  }
  else day.stats[STATS[kind]]++;
  if (who) day.names[who] = nameOf(game, who);
}

export function endDay(game) {
  const day = game.day;
  if (!day || day.ended) return;
  for (const m of day.moms) day.moments[m] = true;
  over(game);
}

export function advanceClock(game, minutes, over = TUNE.cozy.clock.ease) {
  const day = game.day;
  if (!day || game.pace !== 'cozy' || day.ended || !(minutes > 0) || day.run.bedtime) return;
  day.owed += minutes;
  day.owedRate = day.owed / Math.max(over, 1e-6);
}

export function dropOwed(game) {
  if (game.day) game.day.owed = game.day.owedRate = 0;
}

export function clockRunning(game, why, on) {
  if (!game.day) return;
  if (!Object.hasOwn(TUNE.cozy.clock, why) || why === 'walk' || why === 'ease') throw new Error(`no such running state: ${why}`);
  if (on) game.day.run[why] = true; else delete game.day.run[why];
}

export function setClock(game, hour) {
  const day = game.day;
  day.t = timeAt(hour);
  day.owed = day.owedRate = 0;
  for (const m of day.moms) if (hourOf(day, m) < hour - 1e-9) day.moments[m] = true;
}

export function tuckIn(game) {
  const day = game.day;
  if (!day || day.ended || !day.moments.bedtime || day.stats.bedtime || game.fading) return false;
  day.stats.bedtime = 'crate';
  game.events.push('tuckIn');
  startFade(game, over, TUNE.day.lightsDown);
  return true;
}


function latch(game) {
  const f = game.flags, o = game.owner, d = game.dog, day = game.day, park = game.street && game.street.park;
  if (!o.inBed) f.up = true;
  if ((game.crate && game.crate.door.open) || (d && d.letIn)) f.crate = true;
  if (d.onLead) f.lead = true;
  const out = outside(game);
  if (out && !day.out) { day.outing = snapshot(game); day.walked = false; startOuting(game); game.events.push('outing'); }
  day.out = out;
  if (d.onLead && park && inRect(o.x, o.z, park) && inRect(d.x, d.z, park)) {
    f.park = true;
    if (!day.walked) {
      day.walked = true; day.walks++; day.stats.walks = day.walks; day.lastWalk = clockHours(day);
      game.events.push('walk');
    }
  }
}
const outside = game => !!(game.owner && game.dog && Number.isFinite(game.fence)) && (game.owner.z < game.fence || game.dog.z < game.fence);

function rate(game) {
  const day = game.day;
  day.live = day.ended || !(game.clockFree || game.flags.up) ? 0 : 1;
  day.drift = 0;
  if (!day.live || game.pace !== 'cozy') return day.live;
  const C = TUNE.cozy.clock;
  if (day.run.bedtime) return C.bedtime * perMinute();
  let mins = day.out ? C.walk : 0;
  for (const why of Object.keys(day.run)) mins = Math.max(mins, C[why]);
  if (drifts(game)) { day.drift = TUNE.cozy.drift * perMinute(); mins = Math.max(mins, TUNE.cozy.drift); }
  return mins * perMinute();
}
const drifts = game => !!game.parkChaosOn && !game.asPeanut && !!game.flags.crate && !!game.flags.up && !(game.work && game.work.now);
const speed = game => rate(game) + (game.day.live && game.day.owed > 0 ? game.day.owedRate * perMinute() : 0);

function pay(game, dt) {
  const day = game.day, mins = Math.min(day.owed, day.owedRate * dt);
  day.owed -= mins;
  if (day.owed < 1e-9) day.owed = day.owedRate = 0;
  return mins * perMinute();
}

function arrive(game, m) {
  game.day.moments[m] = true;
  dropOwed(game);
  game.events.push('moment:' + m);
  if (m === 'bedtime' && game.pace === 'cozy') clockRunning(game, 'bedtime', true);
  if (m === 'end') {
    if (!game.day.stats.bedtime) game.day.stats.bedtime = 'late';
    over(game);
  }
}

function over(game) {
  putBowlBack(game);
  stopFeed(game);
  if (game.handsOnOn) leaveCook(game);
  if (game.handsOnOn) leaveVacRun(game);
  clearCup(game);
  tapsOff(game);
  game.day.ended = true;
  game.day.speed = 0;
  game.day.live = 0;
  game.events.push('dayEnd');
}

function nameOf(game, id) {
  const cast = game.cast || [], dogs = game.parkDogs || [];
  for (let i = 0; i < cast.length; i++) if (cast[i].id === id) return cast[i].name;
  for (let i = 0; i < dogs.length; i++) if (dogs[i].id === id) return dogs[i].name;
  if (game.fenceDog && game.fenceDog.id === id) return game.fenceDog.name;
  return id[0].toUpperCase() + id.slice(1);
}
