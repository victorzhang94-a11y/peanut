import { inRect } from './geom.js?v=e8f617c';
import { clockHours } from './day.js?v=e8f617c';
import { locked } from './checkpoint.js?v=e8f617c';
import { MID } from './bond.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

const PLAY = new Set(['thrown', 'kicked', 'use:tug', 'stick:tug', 'job:help', 'trick:try', 'trick:click', 'trick:show']);
const CUDDLE = new Set(['pat', 'hug:join', 'lap', 'chair:cuddle', 'stretch:join', 'bed:curl', 'hose:cuddle', 'nap:cuddle']);

export function countDay(game, dt, from = 0) {
  const day = game.day, d = game.dog, o = game.owner, ev = game.events, R = TUNE.ratings;
  if (!day || day.ended || d.player || locked(game)) return;
  const s = day.stats;
  for (let i = from; i < ev.length; i++) {
    const e = ev[i];
    if (PLAY.has(e)) s.play++;
    else if (CUDDLE.has(e)) s.cuddles++;
  }
  const OD = game.ownerDay;
  if (OD && OD.fetch) s.fetchBest = OD.fetch.best;
  if (!(dt > 0)) return;
  const sp = Math.hypot(d.vx || 0, d.vz || 0), park = game.street && game.street.park;
  let busy = false;
  if (sp > R.run) { s.runM += sp * dt; busy = true; }
  const out = (d.z < game.fence && o.z < game.fence) || (!!park && inRect(d.x, d.z, park));
  if (out) { s.outT += dt; busy = true; }
  if (d.heel) {
    const c = dt * day.speed;
    s.heelT = (s.heelT || 0) + c;
    if (game.walk) game.walk.heelT += c;
  }
  if (busy) { if (clockHours(day) < 12) s.am += dt; else s.pm += dt; }
}

const clamp = x => Math.max(0, Math.min(5, Math.floor(x + TUNE.ratings.round)));

export function rate(stats) {
  const R = TUNE.ratings, H = R.happy, C = R.calm, T = R.tired, s = stats || {};
  const n = k => (Number.isFinite(s[k]) ? s[k] : 0);
  let jumps = 0;
  for (const k in s.jumps || {}) jumps += s.jumps[k];
  const walks = n('walks'), skipped = !!(s.skipped && s.skipped.length);
  const happy = H.base + (walks >= 1 ? H.walk[0] : 0) + (walks >= 2 ? H.walk[1] : 0) + Math.min(H.playMax, H.play * n('play')) +
    Math.min(H.cuddleMax, H.cuddle * n('cuddles')) + Math.min(H.answeredMax, H.answered * n('answered')) -
    Math.min(H.ignoredMax, H.ignored * n('ignored')) + H.bond * ((Number.isFinite(s.bond) ? Math.min(1, Math.max(0, s.bond)) : MID) - MID) / MID;
  const calm = 5 - C.jump * jumps - C.lunge * n('lunges') - C.escape * n('escapes') - C.accident * n('accidents') -
    C.frenzy * n('frenzies') - C.chase * n('chases') - C.raid * n('raids') - (walks === 0 && !skipped ? C.noWalk : 0) + Math.min(C.tugWon * n('tugWon'), C.tugWonMax);
  const tired = T.base + Math.min(T.outMax, n('outT') / T.outFor) + Math.min(T.runMax, n('runM') / T.runFor) +
    Math.min(T.playMax, T.play * n('play')) + (n('am') >= T.part && n('pm') >= T.part ? T.full : 0) + Math.min(T.chaseMax, T.chase * n('chases')) +
    Math.min(T.lapMax, T.lap * n('laps'));
  const J = s.jobs, home = J && J.offered > 0 ? clamp(5 * (J.done || 0) / J.offered) : null;
  return { happy: clamp(happy), calm: clamp(calm), tired: clamp(tired), home };
}
