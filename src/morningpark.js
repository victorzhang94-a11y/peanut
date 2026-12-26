import { inRect } from './geom.js?v=f075809';
import { sceneryLayout } from './scenery.js?v=f075809';
import { dateRand, tapDogDay } from './parkwalk.js?v=f075809';
import { clockHours } from './day.js?v=f075809';
import { dropPerson, benchCouple, coupleAbout, frisbeeMate, MATE } from './people.js?v=f075809';
import { frisbeeNow, kickNow, rollBall, kidsToday } from './peanutchaos.js?v=f075809';
import { stepPlayKids } from './playkids.js?v=f075809';
import { TUNE } from './tune.js?v=f075809';

const BESIDE = 0.6;
const NOBODY = { carry: null };

export const pickArrival = date => (dateRand(date, 'parkchaos:arrive')() < 0.5 || tapDogDay(date) ? 'walker2' : 'walker1');

function createMorning(game) {
  const path = sceneryLayout(game.world).path, T = TUNE.morningPark, beat = [path[0]];
  let m = 0;
  for (let i = 1; i < path.length && m < T.beat; i++) { m += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); beat.push(path[i]); }
  return { who: pickArrival(game.date), path, beat, on: false, done: false, crowd: null };
}

export function stepMorning(game, dt) {
  if (!game.parkChaosOn || !game.hoursOn || !game.day) return;
  const M = game.morning || (game.morning = createMorning(game)), hour = clockHours(game.day);
  if (!M.done) arrival(game, M, hour);
  if (!game.asPeanut) crowdNow(game, M, hour, dt);
  stepPlayKids(game, M, hour, dt);
}


const far = (a, x, z, r) => Math.hypot(a.x - x, a.z - z) >= r;
function arrival(game, M, hour) {
  const T = TUNE.morningPark, o = game.owner, d = game.dog, way = M.beat[0], path = M.path;
  const w = game.cast.find(p => p.id === M.who);
  const here = Math.min(Math.hypot(o.x - way[0], o.z - way[1]), Math.hypot(d.x - way[0], d.z - way[1])) <= T.meet;
  if (here || hour >= T.arriveTill) { if (w && w.line === M.beat) letGo(w, path); M.done = true; return; }
  if (M.on || !w || !w.line || w.goal || w.leaving || w.gone || w.robbed || w.uproar || w.downT > 0 || w.stunT > 0) return;
  const unseen = (x, z) => far(o, x, z, T.unseen) && far(d, x, z, T.unseen);
  const n = M.beat.length - 1, [x, z] = M.beat[n], [px, pz] = M.beat[n - 1];
  if (!unseen(w.x, w.z) || !unseen(x, z)) return;
  Object.assign(w, { x, z, vx: 0, vz: 0, line: M.beat, leg: n - 1, dir: -1, heading: Math.atan2(px - x, pz - z), path: null, pause: false });
  const ax = Math.cos(w.heading), az = -Math.sin(w.heading);
  for (const q of game.parkDogs || []) if (q.owner === w) Object.assign(q, { x: x + ax * BESIDE, z: z + az * BESIDE, vx: 0, vz: 0 });
  M.on = true;
}
function letGo(w, path) {
  if (w.dir === 1) w.leg = Math.max(0, w.leg - 1);
  w.dir = -1;
  w.line = path;
}


function createCrowd(game) {
  const w = game.world, lay = sceneryLayout(w), c = lay.pad, bx = (c[0] + c[2]) / 2, bz = (c[1] + c[3]) / 2 + 2;
  const kids = kidsToday(game, w, false), [x, z] = TUNE.asPeanut.uproar.wreck.throwAt;
  game.frisbee = { state: 'held', by: 'walker3', to: MATE, from: 'walker3', x, z, y: TUNE.asPeanut.uproar.wreck.throwY, t: 0, x0: x, z0: z,
    x1: x, z1: z, play: false, fetchT: 0 };
  return { couple: benchCouple(w), mate: frisbeeMate(w), kids, parkRect: w.street.park,
    ball: { x: bx, z: bz, vx: 0, vz: 0, court: c, by: null, to: null, t: 0, fetchT: 0, play: false, home: [bx, bz] } };
}
function crowdNow(game, M, hour, dt) {
  const C = M.crowd || (M.crowd = createCrowd(game));
  coupleAbout(game, C.couple, hour);
  if (game.frisbee) frisbeeNow(game, NOBODY, C, dt);
  if (C.kids) { kickNow(game, NOBODY, C, hour, dt); rollBall(C.ball, C, dt); }
}

export function dropCrowd(game) {
  const C = game.morning && game.morning.crowd;
  if (!C) return;
  for (const p of [...C.couple, C.mate, ...(C.kids || [])]) if (game.cast.includes(p)) dropPerson(game, p);
  game.morning.crowd = null;
  game.frisbee = null;
}

export function crowdBall(game) {
  const C = game.morning && game.morning.crowd;
  return C && C.kids && (C.ball.by || !C.ball.wentHome) && C.kids.some(k => game.cast.includes(k)) && inRect(C.ball.x, C.ball.z, C.parkRect) ? C.ball : null;
}
