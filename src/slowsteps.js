import { TUNE } from './tune.js?v=dc17f8a';

export function createFrameWatch() { return { sum: 0, n: 0, first: true, done: false, avg: undefined }; }

export function frameTooSlow(w, ms) {
  const S = TUNE.cozy.warm.slow;
  if (w.done || !(ms <= S.hitch)) return false;
  w.sum += ms; w.n++;
  if (w.sum < S.over * 1000) return false;
  if (!w.first) w.avg = w.sum / w.n;
  const slow = !w.first && w.avg > S.ms;
  w.sum = 0; w.n = 0; w.first = false;
  if (slow) w.done = true;
  return slow;
}

export function createSlowSteps(ratio) {
  return { steps: TUNE.cozy.warm.slow.steps.filter(s => !(s.sharp >= ratio)), i: 0, watch: createFrameWatch(), low: NaN, done: false };
}

export function slowStep(S, ms) {
  if (S.done) return null;
  const slow = frameTooSlow(S.watch, ms), avg = S.watch.avg;
  if (S.i < S.steps.length) {
    if (!slow) return null;
    S.watch = createFrameWatch();
    return S.steps[S.i++];
  }
  if (avg === undefined) return null;
  if (Number.isNaN(S.low)) { S.low = avg; S.watch = createFrameWatch(); return 'back'; }
  S.done = true;
  return avg > S.low * (1 + TUNE.cozy.warm.slow.gain) ? 'again' : null;
}
