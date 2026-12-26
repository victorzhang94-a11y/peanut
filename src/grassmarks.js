import { sceneryLayout, distToPath, PATH_W, LOOP_W } from './scenery.js?v=f075809';
import { moodK } from './parkwalk.js?v=f075809';
import { clockHours } from './day.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

export const TRAIL = 0, SHOE = 1, PAW = 2, MOST = 1024;
const FIELDS = ['x', 'z', 'a', 'len', 'wide', 'kind', 'press', 'dew', 'at'];

const OFF = new WeakMap();
function laidOn(lay) {
  let r = OFF.get(lay);
  if (!r) OFF.set(lay, r = [lay.pad, lay.pit && lay.pit.sand, lay.shelter && lay.shelter.rect, lay.crossing, ...(lay.mulch || []), ...(lay.cars || []).map(c => c.rect)].filter(Boolean));
  return r;
}
export function grassAt(lay, x, z, edge = 0) {
  const P = lay.dew || lay.park;
  if (!(x > P[0] && x < P[2] && z > P[1] && z < P[3])) return false;
  for (const r of laidOn(lay)) if (x > r[0] - edge && x < r[2] + edge && z > r[1] - edge && z < r[3] + edge) return false;
  for (const b of lay.beds) if (Math.hypot(x - b.x, z - b.z) <= b.r) return false;
  if (distToPath(lay.path, x, z) <= PATH_W / 2 + edge) return false;
  for (const l of lay.loops) if (distToPath(l, x, z) <= (lay.open ? PATH_W : LOOP_W) / 2 + edge) return false;
  return true;
}

export function createMarks(game) {
  if (!game.parkChaosOn) return null;
  const g = { t: 0, n: 0, thin: false, lay: game.lay || sceneryLayout(game.world), who: new WeakMap() };
  for (const k of FIELDS) g[k] = new Float32Array(MOST);
  return g;
}

function put(g, x, z, a, len, wide, kind, press, dew) {
  if (!grassAt(g.lay, x, z)) return;
  const i = g.n++ % MOST;
  g.x[i] = x; g.z[i] = z; g.a[i] = a; g.len[i] = len; g.wide[i] = wide; g.kind[i] = kind; g.press[i] = press; g.dew[i] = dew; g.at[i] = g.t;
}

function walk(g, w, dt, dew, dog, up) {
  const M = TUNE.grassMarks, K = dog ? M.dog : M.person;
  let s = g.who.get(w);
  if (!s) { g.who.set(w, { x: w.x, z: w.z, run: 0, side: 1, v: 0 }); return; }
  const dx = w.x - s.x, dz = w.z - s.z, gone = Math.hypot(dx, dz);
  s.x = w.x; s.z = w.z;
  if (up || gone > M.jump) { s.run = 0; return; }
  s.v += (gone / Math.max(dt, 1e-6) - s.v) * Math.min(1, dt * 6);
  s.run += gone;
  const size = (dog ? w.size : w.kid ? 0.75 : 1) || 1, fast = s.v >= K.run, step = (fast ? K.stride : K.step) * size;
  if (s.run < step || gone < 1e-6) return;
  s.run = Math.min(s.run - step, step);
  const a = Math.atan2(dx, dz), ux = dx / gone, uz = dz / gone, side = s.side = -s.side;
  if (w.riding) { put(g, w.x, w.z, a, step * 1.3, M.wheel, TRAIL, M.walk, dew); return; }
  if (fast) put(g, w.x - ux * step / 2, w.z - uz * step / 2, a, step * 1.5, K.trail * size, TRAIL, M.hard, dew * M.brushed);
  put(g, w.x - uz * side * K.apart * size, w.z + ux * side * K.apart * size, a, K.len * size, K.wide * size, dog ? PAW : SHOE, fast ? M.hard : M.walk, dew);
  if (dog && !fast) put(g, w.x - ux * K.back * size + uz * side * K.apart * size, w.z - uz * K.back * size - ux * side * K.apart * size, a, K.len * size, K.wide * size, PAW, M.walk, dew);
}

export function stepMarks(game, dt) {
  const g = game.grass;
  if (!g || !(dt > 0)) return;
  g.t += dt;
  const o = game.owner, d = game.dog, dew = moodK(game.day ? clockHours(game.day) : TUNE.day.start, 'morning') > 0.05 ? 1 : 0;
  walk(g, o, dt, dew, false, o.inBed || o.couch === 'lie' || o.dizzy > 0);
  walk(g, d, dt, dew, true, d.carried || d.up > 0 || d.state === 'hop' || d.dizzy > 0 && !d.wobble);
  const s = g.who.get(d), roll = d.state === 'roll';
  if (roll && s && !s.roll) put(g, d.x, d.z, (d.heading || 0) + Math.PI / 2, TUNE.grassMarks.roll[0], TUNE.grassMarks.roll[1], TRAIL, TUNE.grassMarks.hard, dew * TUNE.grassMarks.brushed);
  if (s) s.roll = roll;
  if (g.thin) return;
  for (const p of game.cast) if (Number.isFinite(p.x)) walk(g, p, dt, dew, false, p.pose === 'lie' || p.dizzy > 0);
  for (const q of game.parkDogs) walk(g, q, dt, dew, true, q.state === 'hop');
}
