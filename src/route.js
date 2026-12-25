import { segHits } from './geom.js?v=49f6089';
import { findPath, smooth, wayOut } from './nav.js?v=49f6089';
import { dogCanOpen } from './doors.js?v=49f6089';
import { OPEN as CRATE_OPEN } from './crate.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

export const LOOK = 0.18;
const REPATH = 0.4;
const REGOAL = 0.5;

export function createNav() {
  return { goal: null, repathT: 0, fail: false, bad: [], sig: '', grid: null };
}

export function tickNav(agent, dt) { agent.nav.repathT -= dt; }

export function route(agent, ctx, gx, gz, rules = DOG) {
  const n = agent.nav, rects = rules.rects(ctx, agent);
  const left = Math.hypot(gx - agent.x, gz - agent.z);
  if (walkClear(agent.x, agent.z, gx, gz, rects, LOOK)) { n.fail = false; return { x: gx, z: gz, left, direct: true }; }
  advance(agent, rects);
  let p = agent.path;
  const stale = !p || !p.length || !n.goal || Math.hypot(gx - n.goal[0], gz - n.goal[1]) > REGOAL ||
    !walkClear(agent.x, agent.z, p[0][0], p[0][1], rects, LOOK);
  if (stale && n.repathT <= 0) { plan(agent, ctx, gx, gz, rules); advance(agent, rects); p = agent.path; }
  if (!p || !p.length) return n.fail ? null : { x: agent.x, z: agent.z, left, direct: false };
  let rest = Math.hypot(p[0][0] - agent.x, p[0][1] - agent.z);
  for (let i = 1; i < p.length; i++) rest += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return { x: p[0][0], z: p[0][1], left: rest, direct: false };
}

function advance(agent, rects) {
  const p = agent.path;
  while (p && p.length > 1 && (Math.hypot(p[0][0] - agent.x, p[0][1] - agent.z) < 0.25 || walkClear(agent.x, agent.z, p[1][0], p[1][1], rects, LOOK))) p.shift();
}

export function plan(agent, ctx, gx, gz, rules = DOG) {
  const n = agent.nav, grid = rules.grid(ctx), pass = passer(ctx, agent, rules), here = [agent.x, agent.z];
  const keepOut = (rules.keepOut && rules.keepOut(ctx, agent)) || null;
  n.repathT = REPATH;
  n.goal = [gx, gz];
  forget(agent, ctx, rules, keepOut);
  let p = null;
  if (!n.bad.some(b => Math.hypot(b[0] - gx, b[1] - gz) < REGOAL)) {
    const clear = clearFrom(agent, rules.rects(ctx, agent));
    p = findPath(grid, here, [gx, gz], pass, keepOut);
    if (!p || (p.length > 1 && !clear(p[1][0], p[1][1]))) {
      const out = wayOut(grid, here, pass, clear, { keepOut });
      const q = out && (p || Math.hypot(out[0] - agent.x, out[1] - agent.z) > 0.15) ? findPath(grid, out, [gx, gz], pass, keepOut) : null;
      p = q ? [here, ...q] : null;
    }
    if (!p) { n.bad.push([gx, gz, agent.x, agent.z]); if (n.bad.length > 16) n.bad.shift(); }
  }
  const R = TUNE.body.r;
  agent.path = p ? smooth(p, rules.rects(ctx, agent).map(r => [r[0] - R, r[1] - R, r[2] + R, r[3] + R])).slice(1) : null;
  n.fail = !p;
  return agent.path;
}

function forget(agent, ctx, rules, keepOut) {
  const n = agent.nav, grid = rules.grid(ctx);
  const sig = (ctx.doors || []).map(d => (rules.gated(d, agent) ? (d.open ? '1' : '0') : '')).join('') + '/' +
    ((grid && grid.version) || 0) + '/' + rules.key + (agent.onLead ? '/lead' : '') + (keepOut ? '/keep' : '');
  if (sig !== n.sig || grid !== n.grid) { n.sig = sig; n.grid = grid; n.bad = []; }
  n.bad = n.bad.filter(b => Math.hypot(b[2] - agent.x, b[3] - agent.z) < 1);
}

const flapOn = dog => !(dog && (dog.onLead || dog.flapShut));
export const DOG = { key: 'dog', grid: ctx => (crateOpen(ctx) && ctx.personGrid) || ctx.grid, rects: herRects,
  gated: d => !dogCanOpen(d), flap: (d, dog) => d.dogDoor && flapOn(dog) };

export const PERSON = { key: 'person', grid: ctx => ctx.personGrid || ctx.grid, rects: ctx => ctx.solidRects || EMPTY,
  gated: d => d.manual || d.dogDoor };

function passer(ctx, agent, rules) {
  return (d, flap) => {
    const door = ctx.doors && ctx.doors[d];
    return !door || (!(rules.never && rules.never(door, agent)) &&
      (!rules.gated(door, agent) || door.open || (!!flap && !!rules.flap && !!rules.flap(door, agent))));
  };
}

const EMPTY = [], mine = new WeakMap();
export const crateOpen = ctx => !!(ctx.crate && ctx.crate.door && ctx.crate.door.t >= CRATE_OPEN);
export function herRects(ctx, dog) {
  const all = ctx.solidRects || EMPTY, doors = ctx.doors || EMPTY, crate = ctx.crate, lead = !flapOn(dog);
  const open = crateOpen(ctx), key = (lead ? 'lead ' : '') + (open ? 'open' : 'shut');
  let hit = mine.get(all);
  if (hit && hit.doors !== doors) hit = null;
  if (hit && hit[key]) return hit[key];
  const flaps = lead ? EMPTY : doors.filter(d => d.dogDoor && d.panels);
  const same = (a, b) => a === b || (a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]);
  let rects = all;
  if (flaps.length) {
    rects = [];
    for (const r of all) {
      const f = flaps.find(d => same(r, d.rect));
      if (f) rects.push(f.panels[0], f.panels[1]);
      else rects.push(r);
    }
  }
  if (crate && !open) rects = rects.concat(crate.sides, crate.ends);
  if (!hit) mine.set(all, (hit = { doors }));
  hit[key] = rects;
  return rects;
}

export function walkClear(ax, az, bx, bz, rects, g) {
  const lx = Math.min(ax, bx) - g, hx = Math.max(ax, bx) + g, lz = Math.min(az, bz) - g, hz = Math.max(az, bz) + g;
  for (const r of rects) {
    if (r[2] < lx || r[0] > hx || r[3] < lz || r[1] > hz) continue;
    if (segHits(ax, az, bx, bz, [r[0] - g, r[1] - g, r[2] + g, r[3] + g])) return false;
  }
  return true;
}

function clearFrom(agent, rects) {
  const ax = agent.x, az = agent.z, near = rects.filter(r =>
    r[0] - ax < 1.6 && ax - r[2] < 1.6 && r[1] - az < 1.6 && az - r[3] < 1.6);
  return (bx, bz) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.02));
    for (let s = 1; s <= steps; s++) {
      const x = ax + (bx - ax) * s / steps, z = az + (bz - az) * s / steps;
      for (const r of near) {
        const dx = Math.max(r[0] - x, 0, x - r[2]), dz = Math.max(r[1] - z, 0, z - r[3]);
        if (dx * dx + dz * dz < LOOK * LOOK) return false;
      }
    }
    return true;
  };
}

export function openCell(grid, x, z) {
  const i = Math.floor((x - grid.x0) / grid.cell), j = Math.floor((z - grid.z0) / grid.cell);
  if (i < 0 || j < 0 || i >= grid.w || j >= grid.h) return false;
  const k = j * grid.w + i;
  return !grid.blocked[k] && !(grid.door && grid.door[k] >= 0);
}
