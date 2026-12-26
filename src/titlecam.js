import { TUNE } from './tune.js?v=0da81a3';

const RAD = Math.PI / 180;
export const glideEase = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const smooth = glideEase;
const pose = () => ({ eye: { x: 0, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } });

export function titlePose(t, out = pose()) {
  const T = TUNE.title, a = -T.arc * RAD * Math.cos(2 * Math.PI * t / T.loop);
  out.eye.x = T.centre[0] + T.radius * Math.sin(a);
  out.eye.y = Math.max(T.height, T.minEye);
  out.eye.z = T.centre[1] + T.radius * Math.cos(a);
  const S = T.smooth, n = Math.round(S.reach * S.tau / S.step);
  let sx = 0, sz = 0, w = 0;
  for (let i = 0; i <= n; i++) {
    const k = Math.exp(-i * S.step / S.tau), p = titlePeanut(t - i * S.step, _her);
    sx += k * p.x; sz += k * p.z; w += k;
  }
  out.target.x = T.target[0] + (sx / w - T.target[0]) * T.follow;
  out.target.y = T.target[1] * (1 - T.follow);
  out.target.z = T.target[2] + (sz / w - T.target[2]) * T.follow;
  return out;
}
const _her = {};

let made = null, madeFor = null;
function legs() {
  const T = TUNE.title, S = T.route;
  if (madeFor === S && made) return made;
  const there = [S.from, ...S.out, S.sniff.at], over = [S.sniff.at, ...S.over, S.flop.at];
  const back = [...over].reverse().concat([...there].reverse().slice(1));
  const runs = [[there, 'sniff', S.sniff.s], [over, 'flop', S.flop.s], [back, 'trot', 0]].map(([pts, state, s]) => {
    const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    return { pts, lens, len: lens.reduce((a, b) => a + b, 0), then: { state, s } };
  });
  const total = runs.reduce((a, r) => a + r.len, 0), trot = T.loop - S.sniff.s - S.flop.s;
  let at = 0;
  for (const r of runs) { r.at = at; r.dur = trot * r.len / total; at += r.dur + r.then.s; }
  madeFor = S;
  return (made = runs);
}

export function titlePeanut(t, out = {}) {
  const loop = TUNE.title.loop, runs = legs();
  let u = ((t % loop) + loop) % loop, run = runs[runs.length - 1];
  for (const r of runs) if (u < r.at + r.dur + r.then.s) { run = r; break; }
  u -= run.at;
  const moving = u < run.dur, k = moving ? smooth(u / run.dur) : 1;
  let d = k * run.len, i = 0;
  while (i < run.lens.length - 1 && d > run.lens[i]) d -= run.lens[i++];
  const a = run.pts[i], b = run.pts[i + 1], f = run.lens[i] > 0 ? Math.min(1, d / run.lens[i]) : 1;
  out.x = a[0] + (b[0] - a[0]) * f;
  out.z = a[1] + (b[1] - a[1]) * f;
  out.heading = Math.atan2(b[0] - a[0], b[1] - a[1]);
  out.state = moving ? 'trot' : run.then.state;
  return out;
}

export function glidePose(from, to, k, out = pose()) {
  const e = smooth(k);
  for (const key of ['eye', 'target']) {
    const a = from[key], b = to[key], o = out[key];
    o.x = a.x + (b.x - a.x) * e; o.y = a.y + (b.y - a.y) * e; o.z = a.z + (b.z - a.z) * e;
  }
  return out;
}
