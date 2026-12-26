import { bossOn } from './boss.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const T0 = 0.0001;
const freq = n => 55 * Math.pow(2, n / 12);
export const STEPS = {
  bpm: [112, 126, 142], goons: 134,
  bass: [[0, null, null, 0, null, null, 3, null, 0, null, null, 0, null, 5, 3, 1], [0, null, 0, null, 3, null, 0, 1, 0, null, 0, null, 6, 5, 3, 1], [0, 0, 12, 0, 3, 0, 12, 1, 0, 0, 12, 0, 6, 5, 3, 1]],
  kick: [[1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0]],
  snare: [[0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1]],
  hat: [null, [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]],
  stab: [null, [null, null, null, 24, null, null, null, null, null, null, null, 25, null, null, null, null], [null, null, null, 24, null, null, 27, null, null, null, null, 25, null, null, null, null]],
  lead: [null, null, [36, null, 39, null, 41, 39, null, 36, null, null, 42, 41, 39, null, 37, null, 36, null, 39, null, 41, 43, null, 46, null, 45, null, 43, 42, 41, 39, 37]],
};

export const MUSIC = 'music/boss.m4a';
const fetched = () => (typeof globalThis.fetch === 'function' ? url => fetch(url).then(r => { if (!r.ok) throw new Error(url + ': ' + r.status); return r.arrayBuffer(); }) : null);
export const createBossSound = (snd, load = fetched()) => ({ snd, load, bus: null, at: 0, i: 0, mode: '', seen: -1, ringAt: 0, track: null, asked: false, src: null, under: 1, hitT: 0 });


const M = () => TUNE.boss.music;
export function fetchTrack(bs, game) {
  const D = game.dodgy, done = !!game.flags.boss && !!game.flags.boss.done, here = !!D && D.awake && Math.min(game.owner.z, game.dog.z) < M().near;
  if (bs.track && done && !here && !bossOn(game)) { bs.track = null; return; }
  if (bs.asked || done || !here || !bs.load || !bs.snd.ctx || !bs.snd.ctx.decodeAudioData) return;
  bs.asked = true;
  try {
    bs.load(MUSIC).then(data => { const ctx = bs.snd.ctx, p = ctx.decodeAudioData(data, b => { bs.track = b; }, () => {}); if (p && p.then) p.then(b => { bs.track = b; }, () => {}); }).catch(() => {});
  } catch {  }
}
function wire(bs) {
  const ctx = bs.snd.ctx;
  if (bs.low) return;
  bs.low = ctx.createBiquadFilter(); bs.low.type = 'lowpass'; bs.low.Q.value = 0.6; bs.low.frequency.value = M().hz.r1;
  bs.duck = ctx.createGain(); bs.duck.gain.value = 1; bs.vol = ctx.createGain(); bs.vol.gain.value = 0;
  bs.low.connect(bs.vol); bs.vol.connect(bs.duck); bs.duck.connect(bs.snd.master);
}
function part(bs, name, level, hz, now) {
  cutOff(bs, now, 0.04);
  const ctx = bs.snd.ctx, [a, b] = M().parts[name], s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = bs.track; s.connect(g); g.connect(bs.low);
  if (name !== 'end') { s.loop = true; s.loopStart = a; s.loopEnd = b; }
  g.gain.value = 1;
  if (name === 'end') s.start(now + 0.01, a, b - a); else s.start(now + 0.01, a);
  bs.src = { s, g };
  to(bs.vol.gain, level, now, 0.02); to(bs.low.frequency, hz, now, 0.05);
}
const to = (p, v, now, tau) => { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.setTargetAtTime(v, now, tau); };
function cutOff(bs, now, over) {
  const q = bs.src;
  if (!q) return;
  bs.src = null;
  try { to(q.g.gain, 0, now, over / 3); q.s.stop(now + over + 0.05); } catch {  }
}
function runDown(bs, now) {
  const q = bs.src, d = M().stop;
  if (!q) return;
  bs.src = null;
  try { q.s.playbackRate.setValueAtTime(1, now); q.s.playbackRate.linearRampToValueAtTime(0.25, now + d); q.g.gain.setValueAtTime(1, now); q.g.gain.linearRampToValueAtTime(0, now + d); q.s.stop(now + d + 0.05); } catch {  }
}
const heard = snd => !!snd.ctx && snd.ctx.state === 'running' && !snd.muted && !snd.hidden;


function env(ctx, out, t, a, peak, d) { const g = ctx.createGain(); g.gain.setValueAtTime(T0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(T0, t + a + d); g.connect(out); return g; }
function tone(ctx, out, t, type, f0, f1, a, peak, d, cut = 0) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
  let to = env(ctx, out, t, a, peak, d); if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.connect(to); to = f; }
  o.connect(to); o.start(t); o.stop(t + a + d + 0.03); return o;
}
function noise(ctx, out, t, type, f0, f1, q, a, peak, d) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = ctx.__noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + a + d);
  s.connect(f); f.connect(env(ctx, out, t, a, peak, d)); s.start(t, ctx.__rand() * 1.5); s.stop(t + a + d + 0.03); return s;
}
const thump = (ctx, out, t, p = 0.9, f = 120) => { tone(ctx, out, t, 'sine', f, 42, 0.004, p, 0.2); };
const SFX = {
  curtain: (c, o, t) => noise(c, o, t, 'bandpass', 900, 500, 0.8, 0.1, 0.12, 0.35),
  bang: (c, o, t) => { thump(c, o, t, 1, 160); noise(c, o, t, 'lowpass', 2600, 200, 0.7, 0.002, 0.9, 0.35); noise(c, o, t + 0.09, 'bandpass', 700, 300, 1, 0.004, 0.3, 0.3); },
  gate: (c, o, t) => { noise(c, o, t, 'bandpass', 1800, 700, 2, 0.002, 0.6, 0.12); tone(c, o, t, 'square', 310, 190, 0.003, 0.12, 0.1, 900); thump(c, o, t, 0.4, 140); },
  name: (c, o, t) => { for (const n of [0, 6, 12]) tone(c, o, t, 'sawtooth', freq(n + 12), freq(n + 12), 0.01, 0.16, 0.9, 1400); thump(c, o, t, 1, 110); },
  'wind:charge': (c, o, t, s) => { noise(c, o, t, 'bandpass', 260, 1500, 1.6, s * 0.92, 0.42, 0.07); tone(c, o, t, 'triangle', 70, 128, s * 0.92, 0.2, 0.06); },
  'wind:thong': (c, o, t, s) => { tone(c, o, t, 'triangle', 420, 1500, s * 0.9, 0.17, 0.08); tone(c, o, t, 'sine', 424, 1530, s * 0.9, 0.1, 0.08); },
  'wind:lids': (c, o, t, s) => { for (let i = 0; i < 9; i++) { const q = t + s * i / 9.6; noise(c, o, q, 'bandpass', 2300 + 260 * (i % 3), 2100, 9, 0.002, 0.3 + 0.03 * i, 0.09); tone(c, o, q, 'square', 520 + 90 * (i % 4), 500, 0.002, 0.05, 0.07); } },
  'wind:hose': (c, o, t, s) => { for (let i = 0; i < 6; i++) { const q = t + s * i / 6.4; noise(c, o, q, 'bandpass', 420 + 120 * i, 900 + 160 * i, 2.5, 0.02, 0.32, 0.08); tone(c, o, q, 'sine', 130 + 18 * i, 90, 0.01, 0.2, 0.07); } },
  'wind:fake': (c, o, t, s) => { noise(c, o, t, 'bandpass', 260, 900, 1.6, s * 0.42, 0.38, 0.05); },
  swing: (c, o, t) => { tone(c, o, t, 'sawtooth', 190, 120, 0.008, 0.32, 0.14, 900); noise(c, o, t, 'bandpass', 700, 2200, 1.4, 0.02, 0.34, 0.14); noise(c, o, t + 0.12, 'bandpass', 400, 1500, 1.6, 0.22, 0.3, 0.06); },
  'go:charge': (c, o, t) => { tone(c, o, t, 'sawtooth', 150, 78, 0.012, 0.42, 0.42, 1000); for (let i = 0; i < 5; i++) thump(c, o, t + i * 0.1, 0.5, 110); }, 'go:fake': (c, o, t) => SFX['go:charge'](c, o, t),
  'go:thong': (c, o, t) => { for (let i = 0; i < 9; i++) noise(c, o, t + i * 0.085, 'bandpass', 900 + 60 * i, 1500, 3, 0.02, 0.28, 0.05); }, turn: (c, o, t) => { for (let i = 0; i < 10; i++) noise(c, o, t + i * 0.09, 'bandpass', 800 + 90 * i, 1600, 3, 0.02, 0.22 + 0.02 * i, 0.05); },
  'go:lids': (c, o, t) => { noise(c, o, t, 'bandpass', 320, 520, 1.2, 0.05, 0.6, 0.75); for (let i = 0; i < 8; i++) noise(c, o, t + i * 0.09, 'bandpass', 2600, 1900, 8, 0.002, 0.24, 0.07); },
  'go:hose': (c, o, t) => { noise(c, o, t, 'bandpass', 1500, 2600, 0.6, 0.04, 0.6, TUNE.boss.hose.secs); },
  dodge: (c, o, t) => { noise(c, o, t, 'bandpass', 700, 2900, 1.1, 0.012, 0.5, 0.17); }, late: (c, o, t) => { tone(c, o, t, 'triangle', 988, 988, 0.004, 0.26, 0.1); tone(c, o, t + 0.07, 'triangle', 1480, 1480, 0.004, 0.26, 0.22); },
  hit: (c, o, t) => { thump(c, o, t, 1, 190); noise(c, o, t, 'bandpass', 1500, 260, 0.8, 0.002, 0.8, 0.16); }, whiff: (c, o, t) => { noise(c, o, t, 'bandpass', 1300, 800, 2, 0.008, 0.16, 0.07); },
  crash: (c, o, t) => { noise(c, o, t, 'bandpass', 900, 260, 0.9, 0.002, 0.7, 0.28); thump(c, o, t, 0.7, 130); for (let i = 0; i < 3; i++) noise(c, o, t + 0.08 + i * 0.07, 'bandpass', 1700, 1200, 7, 0.002, 0.22, 0.06); }, junk: (c, o, t) => { for (let i = 0; i < 9; i++) noise(c, o, t + i * 0.055, 'bandpass', 1300 + 420 * (i % 4), 900, 8, 0.002, 0.34 - 0.02 * i, 0.09); thump(c, o, t, 0.6); },
  stumble: (c, o, t) => { tone(c, o, t, 'triangle', 420, 130, 0.01, 0.32, 0.42); tone(c, o, t + 0.22, 'triangle', 340, 110, 0.01, 0.2, 0.4); }, dash: (c, o, t) => { for (let i = 0; i < 7; i++) noise(c, o, t + i * 0.075, 'bandpass', i % 2 ? 1100 : 860, 600, 2, 0.002, 0.3, 0.045); tone(c, o, t, 'triangle', 420, 900, 0.3, 0.12, 0.1); },
  handy: (c, o, t) => { for (let i = 0; i < 5; i++) tone(c, o, t + 0.12 + i * 0.09, 'sine', 900 - 120 * (i % 2) - 40 * i, 640 - 40 * i, 0.004, 0.2, 0.09); for (let i = 0; i < 6; i++) tone(c, o, t + i * 0.06, 'triangle', 700 + 130 * (i % 2), 500, 0.004, 0.18, 0.08); thump(c, o, t, 0.7); },
  lunge: (c, o, t) => noise(c, o, t, 'bandpass', 500, 1700, 1.2, 0.02, 0.3, 0.09), bonk: (c, o, t) => { thump(c, o, t, 1, 240); tone(c, o, t, 'triangle', 620, 300, 0.002, 0.5, 0.13); noise(c, o, t, 'bandpass', 2800, 700, 1, 0.001, 0.8, 0.07); tone(c, o, t + 0.05, 'triangle', 830, 820, 0.004, 0.16, 0.16); },
  catch: (c, o, t) => { noise(c, o, t, 'bandpass', 2400, 600, 1.2, 0.002, 0.7, 0.13); tone(c, o, t, 'square', 260, 520, 0.004, 0.16, 0.1, 1600); }, take: (c, o, t) => { SFX.bonk(c, o, t); noise(c, o, t + 0.04, 'bandpass', 3000, 500, 1, 0.002, 0.7, 0.16); [0, 4, 7, 12].forEach((n, i) => tone(c, o, t + 0.05 + i * 0.065, 'triangle', freq(n + 36), freq(n + 36), 0.004, 0.26, 0.2)); },
  goons: (c, o, t) => { [0, 3, 6].forEach((n, i) => tone(c, o, t + i * 0.13, 'sawtooth', freq(n + 12), freq(n + 12), 0.01, 0.2, 0.2, 1100)); }, lane: (c, o, t) => { SFX.bang(c, o, t); SFX.gate(c, o, t + 0.05); },
  gowind: (c, o, t) => { for (let i = 0; i < 4; i++) noise(c, o, t + i * 0.09, 'bandpass', 620 + 160 * i, 500, 3, 0.004, 0.24, 0.05); tone(c, o, t, 'triangle', 220, 420, 0.4, 0.14, 0.06); },
  gorun: (c, o, t) => { for (let i = 0; i < 6; i++) noise(c, o, t + i * 0.1, 'bandpass', i % 2 ? 1250 : 980, 600, 2, 0.002, 0.3, 0.05); }, peep: (c, o, t) => { tone(c, o, t, 'triangle', 360, 760, 0.01, 0.2, 0.1); noise(c, o, t, 'bandpass', 1500, 900, 3, 0.004, 0.2, 0.08); },
  throw: (c, o, t) => { for (let i = 0; i < 5; i++) noise(c, o, t + i * 0.055, 'bandpass', 1000 + 160 * i, 1700, 3, 0.01, 0.3, 0.04); }, caught: (c, o, t) => { noise(c, o, t, 'bandpass', 1800, 900, 1.5, 0.002, 0.32, 0.05); },
  bark: (c, o, t) => { tone(c, o, t, 'sawtooth', 330, 130, 0.008, 0.6, 0.16, 1700); tone(c, o, t, 'square', 165, 78, 0.008, 0.26, 0.16, 900); noise(c, o, t, 'bandpass', 1300, 480, 1.1, 0.004, 0.55, 0.14); },
  clang: (c, o, t) => { tone(c, o, t, 'square', 290, 240, 0.002, 0.2, 0.22, 1500); tone(c, o, t, 'triangle', 611, 590, 0.002, 0.3, 0.3); noise(c, o, t, 'lowpass', 1500, 400, 0.8, 0.002, 0.6, 0.12); },
  goon: (c, o, t) => { SFX.bonk(c, o, t); tone(c, o, t + 0.06, 'sine', 1300, 380, 0.01, 0.26, 0.42); }, pile: (c, o, t) => { thump(c, o, t, 1, 200); [0, 5].forEach((n, i) => tone(c, o, t + 0.05 * i, 'triangle', freq(n + 40), freq(n + 38), 0.003, 0.3, 0.16)); },
  round: (c, o, t) => { for (let i = 0; i < 20; i++) noise(c, o, t + 1.5 + i * 0.07, 'bandpass', 1900, 1500, 1, 0.002, 0.08 + 0.02 * i, 0.06); tone(c, o, t, 'sawtooth', 90, 170, 0.5, 0.3, 0.3, 700); },
  out: (c, o, t) => { [7, 6, 5, 0].forEach((n, i) => tone(c, o, t + 0.1 + i * 0.17, 'triangle', freq(n + 24), freq(n + 23), 0.01, 0.26, 0.22)); }, again: (c, o, t) => { [0, 7, 12].forEach((n, i) => tone(c, o, t + i * 0.08, 'triangle', freq(n + 24), freq(n + 24), 0.004, 0.24, 0.16)); },
  tug: (c, o, t) => { noise(c, o, t, 'bandpass', 500, 240, 3, 0.01, 0.5, 0.3); }, 'tug:warn': (c, o, t) => tone(c, o, t, 'sawtooth', 84, 140, 0.4, 0.3, 0.08, 600), 'tug:yank': (c, o, t) => { noise(c, o, t, 'bandpass', 700, 260, 3, 0.004, 0.6, 0.2); tone(c, o, t, 'sawtooth', 170, 90, 0.01, 0.3, 0.24, 700); }, 'tug:lost': (c, o, t) => SFX.stumble(c, o, t),
  won: (c, o, t) => { noise(c, o, t, 'highpass', 1600, 3600, 0.7, 0.002, 0.8, 0.2); tone(c, o, t, 'triangle', 900, 180, 0.004, 0.4, 0.32); }, lost: (c, o, t) => { [5, 3, 1, 0, -5].forEach((n, i) => tone(c, o, t + 0.15 + i * 0.2, 'triangle', freq(n + 24), freq(n + 23.6), 0.01, 0.28, 0.3)); },
  shut: (c, o, t) => { thump(c, o, t, 0.5, 120); noise(c, o, t, 'lowpass', 900, 300, 0.7, 0.002, 0.35, 0.12); }, lift: (c, o, t) => tone(c, o, t, 'triangle', 130, 300, 0.4, 0.24, 0.2), swing2: (c, o, t) => { noise(c, o, t, 'bandpass', 400, 2200, 1, 0.12, 0.6, 0.35); tone(c, o, t + 0.05, 'triangle', 380, 980, 0.3, 0.2, 0.5); }, thud: (c, o, t) => { thump(c, o, t, 1, 130); noise(c, o, t, 'lowpass', 700, 200, 0.7, 0.002, 0.5, 0.2); },
  clunk: (c, o, t) => SFX.gate(c, o, t), lock: (c, o, t) => { for (const d of [0, 0.13, 0.42]) { noise(c, o, t + d, 'bandpass', 3200, 2400, 5, 0.001, 0.5, 0.05); tone(c, o, t + d, 'square', 1500, 1300, 0.001, 0.07, 0.05); } thump(c, o, t + 0.42, 0.4, 160); },
  laugh: (c, o, t) => { for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) tone(c, o, t + k * 0.11 + i * 0.17, 'triangle', [210, 300, 170, 380][k] * (1 - i * 0.05), [210, 300, 170, 380][k] * 0.82, 0.015, 0.12, 0.08, 1500); },
  cheer: (c, o, t) => { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { tone(c, o, t + i * 0.1, 'triangle', freq(n + 36), freq(n + 36), 0.005, 0.3, i > 5 ? 0.6 : 0.18); tone(c, o, t + i * 0.1, 'square', freq(n + 24), freq(n + 24), 0.005, 0.06, 0.2, 1800); }); }, ring: (c, o, t) => { for (let i = 0; i < 7; i++) tone(c, o, t + i * 0.045, 'square', i % 2 ? 1320 : 1108, i % 2 ? 1320 : 1108, 0.003, 0.045, 0.035); },
  yap: (c, o, t) => { for (const d of [0, 0.19]) { tone(c, o, t + d, 'sawtooth', 470, 220, 0.01, 0.2, 0.1, 1500); noise(c, o, t + d, 'bandpass', 1500, 900, 1.5, 0.006, 0.1, 0.07); } }, step: (c, o, t) => thump(c, o, t, 0.26, 95), beat: (c, o, t) => { thump(c, o, t, 0.75, 74); thump(c, o, t + 0.13, 0.5, 66); }, pull: (c, o, t) => { noise(c, o, t, 'bandpass', 620, 420, 2.5, 0.004, 0.6, 0.08); },
};
export const SOUNDS = Object.keys(SFX), playOne = (k, ctx, out, t, secs) => SFX[k](ctx, out, t, secs);
const RENAME = { 'boss:swing': 'swing', 'boss:lower': 'lift', 'boss:down': 'catch', 'boss:seen': '', 'boss:shutTold': '', 'boss:start': '', 'boss:silence': '', 'boss:turn': 'turn' };
export function soundFor(e, B, C) {
  if (C && e === 'boss:swing') return 'swing2'; if (C && e === 'boss:turn') return '';
  if (e in RENAME) return RENAME[e];
  const k = e.slice(5); return SFX[k] ? k : k.startsWith('take') ? 'take' : k.startsWith('round') ? 'round' : '';
}


export function stepBossSound(bs, game) {
  const snd = bs.snd, ctx = snd.ctx, S = game.boss, on = bossOn(game) && !!S.B;
  fetchTrack(bs, game);
  if (!on) { if (bs.mode) hushBoss(bs); return; }
  if (!heard(snd)) { if (bs.src && snd.ctx) cutOff(bs, snd.ctx.currentTime, 0.1); bs.mode = ''; return; }
  if (!bs.bus) { bs.bus = ctx.createGain(); bs.bus.connect(snd.master); bs.fx = ctx.createGain(); bs.fx.gain.value = 0.62; bs.fx.connect(snd.master); }
  const B = S.B, C = S.scene, now = ctx.currentTime;
  if (bs.seen !== S.n) {
    bs.seen = S.n;
    for (let i = 0; i < S.ev.length; i++) { const e = S.ev[i], k = soundFor(e, B, C); if (e === 'boss:hit' || e === 'boss:bonk' || e === 'boss:goon' || e.startsWith('boss:take')) bs.hitT = now + 0.3; if (k) SFX[k](ctx, bs.fx, now + 0.004, B.windFor); }
    if (!C && B.phase === 'tug' && B.tapped === 0) SFX.pull(ctx, bs.fx, now + 0.004);
    if (!C && B.round === 2 && B.phase !== 'go' && B.phase !== 'goons' && B.goons.st === '' && now > bs.ringAt) { bs.ringAt = now + (B.got ? 1.6 : 2.6); SFX.ring(ctx, bs.fx, now + 0.01); }
  }
  const mode = C ? (C.name === 'enter' || C.name === 'short' ? 'enter' : 'none') : B.phase === 'tug' ? 'tug' : B.phase === 'break' || B.phase === 'out' ? 'none' : B.phase === 'goons' ? 'goons' : 'r' + B.round;
  if (mode !== bs.mode) {
    const was = bs.mode; bs.mode = mode; bs.i = 0; bs.at = now + 0.05;
    if (bs.track) { wire(bs); track(bs, was, mode, B, C, now); }
    bs.bus.gain.cancelScheduledValues(now); bs.bus.gain.setTargetAtTime(mode === 'none' || mode === 'enter' ? 0 : LEVEL[mode] ?? 0.5, now, was && mode === 'none' ? 0.05 : 0.02);
  }
  if (bs.low) under(bs, S, B, C, now);
  if (mode === 'none' || mode === 'enter' || (bs.track && mode !== 'tug')) return;
  while (bs.at < now + 0.16) {
    if (bs.at < now - 0.2) bs.at = now + 0.02;
    if (mode === 'tug') { SFX.beat(ctx, bs.bus, bs.at); bs.at += 0.78 - 0.34 * Math.max(0, B.match ? B.match.knot : 0); } else { play(ctx, bs.bus, B.round - 1, bs.i++, bs.at); bs.at += 60 / (mode === 'goons' ? STEPS.goons : STEPS.bpm[B.round - 1]) / 4; }
  }
}
function track(bs, was, mode, B, C, now) {
  const X = M();
  if (mode[0] === 'r' || mode === 'goons') part(bs, mode, X.level[mode], X.hz[mode], now);
  else if (mode === 'none' && !C && B.phase === 'break') { if (bs.src) { to(bs.vol.gain, X.level['r' + B.round] * X.dip[0], now, 0.08); to(bs.low.frequency, X.dip[1], now, 0.1); } }
  else if (mode === 'none' && C && C.name === 'won') part(bs, 'end', X.end, 19000, now);
  else if (mode === 'none') runDown(bs, now);
  else cutOff(bs, now, 0.15);
}
function under(bs, S, B, C, now) {
  const U = M().under, k = Math.min(S.say ? U.say : 1, !C && B.phase === 'wind' ? U.wind : 1, now < bs.hitT ? U.hit : 1);
  if (k === bs.under) return;
  bs.under = k; to(bs.duck.gain, k, now, k < 0.7 ? 0.03 : 0.12);
}
const LEVEL = { r1: 0.34, r2: 0.36, goons: 0.38, r3: 0.4, tug: 0.7 };
function play(ctx, out, r, i, t) {
  const s = i % 16, len = 60 / STEPS.bpm[r] / 4, up = Math.floor(i / 32) % 2 ? 1 : 0, b = STEPS.bass[r][s];
  if (STEPS.kick[r][s]) thump(ctx, out, t, 0.9, 130);
  if (b !== null) tone(ctx, out, t, 'sawtooth', freq(b + (up ? -2 : 0)), freq(b + (up ? -2 : 0)), 0.006, 0.5, len * 1.6, 420 + 260 * r);
  if (STEPS.snare[r][s]) { noise(ctx, out, t, 'bandpass', 1900, 1500, 0.7, 0.002, r ? 0.5 : 0.24, 0.11); if (r) tone(ctx, out, t, 'triangle', 210, 150, 0.002, 0.3, 0.08); }
  if (STEPS.hat[r] && STEPS.hat[r][s]) noise(ctx, out, t, 'highpass', 7600, 7600, 0.7, 0.001, s % 4 === 2 ? 0.2 : 0.11, 0.035);
  if (STEPS.stab[r] && STEPS.stab[r][s] !== null) for (const n of [0, 3, 7]) tone(ctx, out, t, 'square', freq(STEPS.stab[r][s] + n), freq(STEPS.stab[r][s] + n), 0.004, 0.07, 0.12, 1700);
  if (STEPS.lead[r]) { const n = STEPS.lead[r][i % 32]; if (n !== null && i >= 32) tone(ctx, out, t, 'square', freq(n), freq(n), 0.006, 0.13, len * 1.3, 2400); }
}
export function hushBoss(bs) {
  const ctx = bs.snd.ctx; bs.mode = '';
  if (ctx && bs.src) cutOff(bs, ctx.currentTime, 0.25);
  if (ctx && bs.bus) { bs.bus.gain.cancelScheduledValues(ctx.currentTime); bs.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.08); }
}
