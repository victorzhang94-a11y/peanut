import { TUNE } from './tune.js?v=49f6089';
import { cue } from './react.js?v=49f6089';

const K = () => TUNE.things.stove;
const EPS = 1e-9;
const COOKTOP = Math.PI;
const HOOK_PAST = 0.2;

export function resetStove(game) {
  const ok = !!(game.world && game.world.smokeAlarm);
  game.stove = ok ? { on: false, onT: 0, smoke: 0, smoked: false, alarm: false, beepT: 0, quietT: 0, wave: null, tryT: 0 } : null;
}

export function stoveOn(game) {
  const S = game.stove;
  if (!S) return;
  S.on = true; S.onT = 0; S.smoked = false;
  game.events.push('stove:on');
}

export function stoveOff(game) {
  const S = game.stove;
  if (!S || !S.on) return false;
  S.on = false;
  game.events.push('stove:off');
  return true;
}

export function stoveOut(game) {
  const S = game.stove;
  if (!S) return;
  if (S.wave) endWave(game);
  Object.assign(S, { on: false, onT: 0, smoke: 0, smoked: false, alarm: false, beepT: 0, quietT: 0, wave: null });
}

export function stepStove(game, dt) {
  const S = game.stove, X = K();
  if (!S) return;
  if (S.on) {
    S.onT += dt;
    if (S.onT >= X.smokeAfter - EPS) {
      if (!S.smoked) { S.smoked = true; game.events.push('stove:smoke'); }
      S.smoke = Math.min(1, S.smoke + dt / X.smokeRise);
    }
  } else if (S.smoke > 0) S.smoke = Math.max(0, S.smoke - dt / X.clear);
  if (S.quietT > 0) S.quietT = Math.max(0, S.quietT - dt);
  if (!S.alarm && S.on && S.smoke >= X.alarmAt - EPS && S.quietT <= 0) { S.alarm = true; S.beepT = 0; }
  if (S.alarm && (S.beepT -= dt) <= EPS) { S.beepT += X.beepEvery; game.events.push('stove:beep'); }
  if (S.wave) stepWave(game, S, dt);
}

function stepWave(game, S, dt) {
  const o = game.owner, w = S.wave, c = o.cue;
  if (!c || c.how !== 'towel' || (c.kind && c.kind !== 'waft')) { S.wave = null; return; }
  if (!S.alarm || Math.hypot(o.x - w.x, o.z - w.z) > TUNE.things.cancel) { endWave(game); S.wave = null; return; }
  if ((w.t += dt) < K().waftFor - EPS) return;
  S.wave = null; S.alarm = false; S.quietT = K().rebeep;
  game.events.push('stove:quiet');
}
function endWave(game) {
  const c = game.owner.cue;
  if (c && c.kind === 'waft' && c.how === 'towel') c.t = c.dur;
}

export function waveTowel(game) {
  const S = game.stove, o = game.owner;
  if (!S || !S.alarm || S.wave) return false;
  S.wave = { t: 0, x: o.x, z: o.z };
  cue(o, 'waft', K().waftFor);
  o.cue.how = 'towel';
  return true;
}

const alarmAt = [0, 0];
export function towelOffer(free, game) {
  return { key: 'towel', reach: K().towelReach, sight: true, aside: true,
    get rank() { return game && game.owner.hands === 'coffee' ? K().towelOneHand : K().towelRank; },
    at: g => { const A = g.world.smokeAlarm; if (!A) return null; alarmAt[0] = A.x; alarmAt[1] = A.z; return alarmAt; },
    when: g => !!g.stove && g.stove.alarm && !g.stove.wave && free(g) };
}

export const facingStove = game => Math.cos(game.owner.heading || 0) < 0;
export const atStove = game => {
  const o = game.owner, s = TUNE.ownerDay.cook.at;
  return !!game.stove && facingStove(game) && Math.hypot(o.x - s[0], o.z - s[1]) <= TUNE.things.reach;
};

export function stoveHook(game, arg) {
  const S = game.stove, X = K();
  if (!S) return;
  stoveOn(game);
  if (arg !== 'smoke') return;
  S.onT = X.smokeAfter + X.smokeRise * (X.alarmAt + HOOK_PAST); S.smoked = true;
  S.smoke = X.alarmAt + HOOK_PAST; S.alarm = true; S.beepT = 0;
  game.owner.heading = COOKTOP;
}
