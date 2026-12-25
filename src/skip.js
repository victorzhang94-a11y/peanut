import { TUNE } from './tune.js?v=49f6089';
import { lang, overlay } from './lang.js?v=49f6089';
import * as G from './zh/grammar.js?v=49f6089';
import { clockHours, setClock, endDay } from './day.js?v=49f6089';
import { locked, startFade, afresh, letGo } from './checkpoint.js?v=49f6089';
import { settle, beside, spots } from './game.js?v=49f6089';
import { inRect, los } from './geom.js?v=49f6089';
import { go, next } from './peanut/core.js?v=49f6089';
import { occupied } from './doors.js?v=49f6089';
import { outfitAt } from './outfits.js?v=49f6089';
import { startHelper } from './helper.js?v=49f6089';
import { createBrain } from './ownerbrain.js?v=49f6089';
import { skipWork, deskFor, startOf } from './work.js?v=49f6089';
import { thingsOf } from './things.js?v=49f6089';
import { bedSide } from './owner.js?v=49f6089';
import { indoorsAt } from './peanut/needs.js?v=49f6089';
import { skipCalls } from './calls.js?v=49f6089';
import { settleDrives } from './drives.js?v=49f6089';
import { outingOf } from './walkday.js?v=49f6089';
import { clearCup } from './coffee.js?v=49f6089';
import { tapsOff } from './sink.js?v=49f6089';

const MINUTE = 1 / 60;

export const stops = () => [TUNE.work.meeting[0], TUNE.work.call[0], TUNE.day.visitor, TUNE.day.pool, TUNE.day.couch, TUNE.day.bedtime];

export function nextStop(game, margin = 0) {
  const day = game.day;
  if (!day || day.ended || game.fading || locked(game)) return null;
  const hour = clockHours(day);
  if (day.moments.bedtime || hour >= TUNE.day.bedtime - 1e-9) return null;
  for (const h of stops()) if (h > hour + MINUTE + margin) return h;
  return null;
}

export function skipTo(game, hour) {
  if (game.fading || !game.day || game.day.ended) return false;
  const from = clockHours(game.day);
  startFade(game, g => jump(g, hour, from), TUNE.skip.fade);
  return true;
}

export function jump(game, hour, from = clockHours(game.day), part = null) { land(game, hour, from, false, part); }
export function landWalk(game, hour, from = clockHours(game.day)) { land(game, hour, from, true, null); }

function land(game, hour, from, walk, part) {
  const day = game.day, o = game.owner, d = game.dog, f = Math.round(from * 60) / 60, at = [d.x, d.z];
  const now = clockHours(day), moves = !walk || hour > now + 1e-9, to = moves ? hour : now, hooked = game.leadAt === 'hook' || game.leadAt === 'her';
  if (moves) {
    note(day, f, hour);
    setClock(game, hour);
  }
  const spot = walk ? gateIn(game.world) : part ? partSpot(game, part) : null, [x, z] = spot || spots(game.world).living;
  Object.assign(o, { x, z, vx: 0, vz: 0, inBed: false, couch: false, ground: false, dragged: false, swimming: false, lieT: 0, still: false,
    staggerT: 0, dizzy: 0 });
  if (spot) o.heading = Math.atan2(spot[2][0] - x, spot[2][1] - z);
  o.outfit = outfitAt(to);
  afresh(d);
  Object.assign(d, { onLead: false, leadWas: false, frenzy: false, zoom: Math.min(d.zoom || 0, TUNE.game.calm), want: null,
    needs: 0, needy: false, told: false, thirst: 0, heat: 0, hidden: false, grabbing: null, collar: false, saidHi: true });
  game.leadAt = 'hook';
  if (game.poo) {
    const P = game.poo, J = game.jobs;
    if (J && P.held.length) {
      for (let i = J.list.length - 1; i >= 0; i--) if (P.held.includes(J.list[i])) J.list.splice(i, 1);
      const s = day.stats; if (s) { const was = J.before || { done: 0, offered: 0 }; s.jobs = { done: J.list.filter(j => j.state === 'done').length + was.done, offered: J.list.length + was.offered }; }
    }
    P.held.length = 0;
    if (P.bagOf) P.bagOf.bagging = false;
    Object.assign(P, { bags: 0, bagT: 0, bagOf: null });
  }
  if (!walk) { day.walks = Math.max(day.walks, 1); day.lastWalk = hour; }
  const meals = game.feed && day.stats.meals, F = game.feed;
  if (meals && !game.flags.fed) meals.breakfast = 'skipped';
  if (F && game.meal.down) game.meal.left = 0;
  if (F && to > TUNE.feed.dinnerAt + 1e-9) {
    if (meals && !game.flags.dinner && !F.late) meals.dinner = 'skipped';
    game.flags.dinner = true;
    if (game.meal.which === 'dinner') game.meal.left = 0;
  }
  Object.assign(game.flags, { up: true, crate: true, fed: true });
  game.crate.door.open = true; game.crate.door.t = 1;
  const yard = game.world.rooms.front_yard;
  if (walk) { d.x = x; d.z = z; shut(game); }
  settle(game);
  const dry = (px, pz) => !(game.pool && inRect(px, pz, game.pool));
  if (!beside(game, walk ? (px, pz) => inRect(px, pz, yard) : dry)) { d.x = x; d.z = z; }
  shut(game);
  if (walk) {
    Object.assign(d, { onLead: true, loose: false });
    game.leadAt = 'dog';
    if (hooked) game.events.push('gotLead');
  }
  go(d, next(d), game);
  skipWork(game, f, to);
  skipCalls(game, to);
  startHelper(game);
  const P = game.asPeanut;
  if (P) {
    if (P.meal) P.meal.done = true;
    if (P.dinner && to > TUNE.feed.dinnerAt + 1e-9) P.dinner.done = true;
    P.urge = null; P.urgeT = 0; P.brain = createBrain(game);
  }
  letGo(game, at);
  clearCup(game);
  tapsOff(game);
  settleDrives(game);
  game.events.push('skip');
}

function note(day, f, to) {
  const list = day.stats.skipped || (day.stats.skipped = []), last = list[list.length - 1];
  if (last && Math.abs(last[1] - f) <= MINUTE + 1e-9) last[1] = to;
  else list.push([f, to]);
}

export function jumpToEnd(game, from = clockHours(game.day)) {
  const day = game.day, end = TUNE.day.end;
  if (!day || day.ended) return;
  note(day, Math.round(from * 60) / 60, end);
  if (!day.stats.bedtime) day.stats.bedtime = 'late';
  setClock(game, end);
  endDay(game);
}

function shut(game) {
  const by = game.bodies.map(b => [b.x, b.z]);
  for (const door of game.doors) if (door.manual && door.exitTo && !occupied(door, by)) { door.open = false; door.t = 0; door.hold = 0; }
}

function gateIn(world) {
  const g = world.doors.find(q => q.id === 'gate'), m = (g.a + g.b) / 2, k = TUNE.skip.gateIn, yard = world.rooms.front_yard;
  const ends = g.o === 'h' ? [[m, g.c + k], [m, g.c - k]] : [[g.c + k, m], [g.c - k, m]];
  const [x, z] = ends.find(p => inRect(p[0], p[1], yard)) || ends[0];
  return [x, z, g.o === 'h' ? [m, g.c] : [g.c, m]];
}

export const PARTS_EN = { meeting: 'The meeting', call: 'The call', visitor: 'The visitor', pool: 'Pool time', couch: 'Couch time', bed: 'Bed',
  walk: 'The walk', now: 'Now' };
export const PARTS = overlay(PARTS_EN, G.PARTS);

export function partsAhead(game) {
  const day = game.day;
  if (!day || day.ended || game.asPeanut || game.fading || locked(game)) return [];
  const hour = clockHours(day);
  if (day.moments.bedtime || hour >= TUNE.day.bedtime - 1e-9) return [];
  const W = TUNE.work, D = TUNE.day, rows = [];
  const part = (key, h) => rows.push({ key, hour: h, label: PARTS[key], text: `${stopText(h)}  ${PARTS[key]}` });
  for (const [key, h] of [['meeting', startOf(game, 'meeting')], ['call', W.call[0]], ['visitor', D.visitor], ['pool', D.pool], ['couch', D.couch],
    ['bed', D.bedtime]]) part(key, h);
  const ahead = rows.filter(r => r.hour > hour + MINUTE).sort((a, b) => a.hour - b.hour);
  if (notOut(game) && hour < W.call[0] - 1e-9) {
    const W8 = TUNE.skip.walkAt;
    ahead.unshift(W8 > hour + MINUTE ? { key: 'walk', hour: W8, label: PARTS.walk, text: `${stopText(W8)}  ${PARTS.walk}` }
      : { key: 'walk', hour, label: PARTS.walk, text: `${PARTS.now}  ${PARTS.walk}` });
  }
  return ahead.slice(0, TUNE.skip.rows);
}

export function jumpToPart(game, key) {
  const part = partsAhead(game).find(r => r.key === key);
  if (!part) return false;
  const from = clockHours(game.day);
  startFade(game, g => (key === 'walk' ? landWalk(g, part.hour, from) : jump(g, part.hour, from, key)), TUNE.skip.fade);
  return true;
}

function notOut(game) {
  const o = game.owner, d = game.dog, f = game.fence;
  return game.day.walks === 0 && !outingOf(game) && !(Number.isFinite(f) && o.z < f && d.z < f);
}

export function partSpot(game, key) {
  const world = game.world, list = thingsOf(world), thing = id => list.find(t => t.id === id);
  let at = null, face = null;
  if (key === 'meeting' || key === 'call') {
    const desk = deskFor(world, game.who), pc = thing('computer'), s = desk && pc && pc.spots.find(q => q.desk === desk.id);
    if (s) { at = s.at; face = s.look; }
  } else if (key === 'visitor') {
    const door = world.doors.find(q => q.manual && q.exitTo === 'frontyard');
    if (door) {
      const m = (door.a + door.b) / 2, k = TUNE.skip.doorIn, mid = door.o === 'h' ? [m, door.c] : [door.c, m];
      const ends = door.o === 'h' ? [[m, door.c + k], [m, door.c - k]] : [[door.c + k, m], [door.c - k, m]];
      at = ends.find(p => indoorsAt(game, p[0], p[1])) || ends[0]; face = mid;
    }
  } else if (key === 'pool') {
    const P = world.things.find(t => t.kind === 'pool'), deck = world.rooms.pool_area, home = spots(world).living, k = TUNE.skip.poolOut;
    if (P) {
      const sides = [[P.x, P.z - P.d / 2 - k], [P.x, P.z + P.d / 2 + k], [P.x - P.w / 2 - k, P.z], [P.x + P.w / 2 + k, P.z]]
        .filter(p => !deck || inRect(p[0], p[1], deck)).sort((a, b) => Math.hypot(a[0] - home[0], a[1] - home[1]) - Math.hypot(b[0] - home[0], b[1] - home[1]));
      const s = thing('pool');
      at = sides[0] || (s && s.at); face = [P.x, P.z];
    }
  } else if (key === 'couch') {
    const c = thing('couch');
    if (c) { at = c.at; face = c.look; }
  } else if (key === 'bed' && world.bed) {
    at = bedSide(world.bed); face = [world.bed.x, world.bed.z];
  }
  if (!at) return null;
  const [x, z] = clearSpot(game, at[0], at[1]);
  return [x, z, face];
}

export function clearSpot(game, x, z) {
  const S = TUNE.skip, R = TUNE.body.r, rects = game.youRects || [], walls = game.world.walls || [];
  const fits = (px, pz) => !rects.some(q => px > q[0] - R && px < q[2] + R && pz > q[1] - R && pz < q[3] + R) &&
    !(game.pool && inRect(px, pz, game.pool));
  if (fits(x, z)) return [x, z];
  for (let r = S.clearStep; r <= S.clearReach + 1e-9; r += S.clearStep) {
    for (let i = 0; i < S.clearDirs; i++) {
      const a = (i / S.clearDirs) * 2 * Math.PI, px = x + r * Math.sin(a), pz = z + r * Math.cos(a);
      if (fits(px, pz) && los(x, z, px, pz, walls)) return [px, pz];
    }
  }
  return [x, z];
}

export function herStop(game) {
  const day = game.day;
  if (!day || day.ended || game.fading || locked(game)) return null;
  const hour = clockHours(day), S = TUNE.skip, W = TUNE.work, D = TUNE.day, b = game.asPeanut && game.asPeanut.brain;
  if (day.moments.bedtime || hour >= D.bedtime - 1e-9) return null;
  if (notOut(game) && !(b && b.phase === 'go') && hour < S.lunchAt - 1e-9) return { key: 'walk', hour: S.walkAt > hour + MINUTE ? S.walkAt : hour };
  for (const [key, h] of [['meeting', W.meeting[0]], ['lunch', S.lunchAt], ['call', W.call[0]], ['visitor', D.visitor], ['pool', D.pool],
    ['couch', D.couch], ['bed', D.bedtime]]) if (h > hour + MINUTE) return { key, hour: h };
  return null;
}

export function skipToStop(game, stop) {
  if (!stop || game.fading || !game.day || game.day.ended) return false;
  const from = clockHours(game.day);
  startFade(game, g => (stop.key === 'walk' ? landWalk : jump)(g, stop.hour, from), TUNE.skip.fade);
  return true;
}

export const HER_SKIP_EN = { walk: 'Skip to the walk', lunch: 'Skip to lunch' };
export const HER_SKIP = overlay(HER_SKIP_EN, G.HER_SKIP);
export const herSkipText = stop => (Object.hasOwn(HER_SKIP_EN, stop.key) ? HER_SKIP[stop.key] : skipToText(stop.hour));

export const jumpList = () => ({ open: false, until: 0, held: false, opened: false, played: 0 });

export function tapJump(game, L, now) {
  if (L.open) { L.open = false; return; }
  if (!partsAhead(game).length) return;
  Object.assign(L, { open: true, opened: true, held: false, until: now + TUNE.skip.listFor });
}

export function closeJump(L) { L.open = false; }

export function holdJump(L, on, now) {
  L.held = !!on;
  if (L.open) L.until = now + TUNE.skip.listFor;
}

export function pickJump(game, L, key) {
  if (!L.open || !jumpToPart(game, key)) return false;
  L.open = false;
  return true;
}

export function jumpShown(game, L, now) {
  const rows = partsAhead(game);
  if (L.open && (!rows.length || (!L.held && now >= L.until))) L.open = false;
  return { jump: rows.length ? { open: L.open, rows: rows.map(r => ({ key: r.key, text: r.text })) } : null,
    jumpHint: rows.length > 0 && !L.opened && L.played < TUNE.skip.hintFor };
}

export function stopText(h) {
  const mins = Math.round(h * 6) * 10, hh = Math.floor(mins / 60) % 24, m = mins % 60;
  if (lang() === 'zh') return G.hourText(hh, m);
  return `${hh % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${hh < 12 ? 'am' : 'pm'}`;
}
export const skipToText = h => (lang() === 'zh' ? G.skipTo(stopText(h)) : `Skip to ${stopText(h)}`);
export function skippedShort(ranges) {
  const real = (ranges || []).filter(([a, b]) => b - a > MINUTE), zh = lang() === 'zh';
  if (real.length < 2) return skippedLine(real);
  const h = Math.max(1, Math.round(real.reduce((n, [a, b]) => n + b - a, 0)));
  return zh ? G.skippedHours(h) : h === 1 ? 'Skipped about an hour' : `Skipped about ${h} hours`;
}
export function skippedLine(ranges) {
  if (!ranges || !ranges.length) return '';
  if (lang() === 'zh') return G.skipped(ranges.map(([a, b]) => [stopText(a), stopText(b)]));
  return 'Skipped ' + ranges.map(([a, b]) => `${stopText(a)} to ${stopText(b)}`).join(', ');
}
