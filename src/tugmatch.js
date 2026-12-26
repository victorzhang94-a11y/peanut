import { TUNE } from './tune.js?v=dc17f8a';

const draw = (m, range) => range[0] + m.rng() * (range[1] - range[0]);
const sideOf = (range, m) => ({ pull: 0, warn: 0, surge: { warn: 0, yank: 0, next: draw(m, range) } });

export function createMatch({ kind = 'toy', player = 'you', zoom = 50, rng }) {
  const T = TUNE.tug;
  const m = { kind, player, knot: 0, t: 0, taps: 0, over: null, drag: 0, zoom, grunted: 0 };
  Object.defineProperty(m, 'rng', { value: rng, enumerable: false });
  m.her = sideOf(T.surgeEvery, m);
  m.him = sideOf(T.hisEvery, m);
  if (player === 'you') m.him.surge.next = Infinity; else m.her.surge.next = Infinity;
  return m;
}

export function tapMatch(m) {
  if (m.over) return;
  m.taps++;
  m.knot = clamp(m.knot + (m.player === 'you' ? 1 : -1) * TUNE.tug.tap);
}

export function stepMatch(m, dt) {
  const T = TUNE.tug, events = [];
  if (m.over) return events;
  if (Math.abs(m.knot) >= 1) return finish(m, events);
  m.t += dt;
  const tire = Math.max(1 - T.tireMost, 1 - m.t / T.tireBy);
  const ai = m.player === 'you' ? m.her : m.him;
  const dir = m.player === 'you' ? -1 : 1;
  const base = m.player === 'you' ? T.pull * (1 - T.zoomK / 2 + T.zoomK * m.zoom / 100) : T.his;
  ai.pull = base * tire;
  const move = ai.pull * dt;
  let yanked = 0;
  const s = ai.surge;
  if (s.warn > 0) {
    s.warn -= dt;
    if (s.warn <= 0) { s.warn = 0; s.yank = T.yankFor; events.push('tug:yank'); }
  } else if (s.yank > 0) {
    const part = Math.min(dt, s.yank);
    yanked = T.yank * part / T.yankFor;
    s.yank -= dt;
    if (s.yank <= 0) { s.yank = 0; s.next = draw(m, m.player === 'you' ? T.surgeEvery : T.hisEvery); }
  } else {
    s.next -= dt;
    if (s.next <= 0) { s.next = 0; s.warn = T.warnFor; events.push('tug:warn'); }
  }
  ai.warn = s.warn > 0 ? 1 - s.warn / T.warnFor : 0;
  m.knot = clamp(m.knot + dir * (move + yanked));
  while (m.grunted + T.gruntEvery <= m.taps) { m.grunted += T.gruntEvery; events.push('tug:grunt'); }
  m.drag = T.dragMost * Math.abs(m.knot);
  return Math.abs(m.knot) >= 1 || m.t >= T.end ? finish(m, events) : events;
}

function finish(m, events) {
  m.over = m.knot > 0 ? 'you' : 'her';
  m.drag = TUNE.tug.dragMost * Math.abs(m.knot);
  events.push('tug:end');
  return events;
}

export const aiSide = m => (m.player === 'you' ? m.her : m.him);

export function losing(m) { return m.knot > 0 ? 'her' : m.knot < 0 ? 'you' : null; }

function clamp(k) { return Math.max(-1, Math.min(1, k)); }
