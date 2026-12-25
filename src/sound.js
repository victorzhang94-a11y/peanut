import { TUNE } from './tune.js?v=49f6089';
import { RECORDINGS, DIR, VARY } from './recordings.js?v=49f6089';

export const KEY = 'peanutsDay.muted';
const S = TUNE.sound;
const NOISE_SECONDS = 2;


const T0 = 0.0001;
function env(param, t, a, peak, d, hold = 0) {
  param.setValueAtTime(T0, t);
  param.linearRampToValueAtTime(peak, t + a);
  if (hold > 0) param.setValueAtTime(peak, t + a + hold);
  param.exponentialRampToValueAtTime(T0, t + a + hold + d);
  return a + hold + d;
}
function gain(ctx, out) { const g = ctx.createGain(); g.gain.value = 0; g.connect(out); return g; }
function filter(ctx, out, type, f, q = 0.7) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; }
function tone(ctx, out, t, { type = 'sine', f0, f1 = f0, a = 0.01, peak = 1, d = 0.2, hold = 0, glide }) {
  const o = ctx.createOscillator(), g = gain(ctx, out);
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + (glide || a + hold + d));
  o.connect(g);
  const len = env(g.gain, t, a, peak, d, hold);
  o.start(t); o.stop(t + len + 0.05);
  return { o, g, len };
}
function hiss(ctx, out, t, { type = 'bandpass', f0, f1 = f0, q = 1, a = 0.01, peak = 1, d = 0.2, hold = 0 }) {
  const s = ctx.createBufferSource(), g = gain(ctx, out), b = filter(ctx, g, type, f0, q);
  s.buffer = ctx.__noise; s.loop = true;
  s.connect(b);
  if (f1 !== f0) b.frequency.exponentialRampToValueAtTime(f1, t + a + hold + d);
  const len = env(g.gain, t, a, peak, d, hold);
  s.start(t, rnd(ctx) * NOISE_SECONDS * 0.9); s.stop(t + len + 0.05);
  return { s, g, b, len };
}
function bell(ctx, out, t, f, { parts = [1, 2.76, 5.4], amps = [1, 0.35, 0.12], d = 0.6, peak = 1, a = 0.004 } = {}) {
  let len = 0;
  for (let i = 0; i < parts.length; i++) len = Math.max(len, tone(ctx, out, t, { f0: f * parts[i], a, peak: peak * amps[i], d: d / (1 + i * 0.6) }).len);
  return len;
}
function woof(ctx, out, t, f0, f1, d, band) {
  const b = filter(ctx, out, 'bandpass', band, 1.1);
  tone(ctx, b, t, { type: 'sawtooth', f0, f1, a: 0.012, peak: 0.9, d });
  hiss(ctx, out, t, { f0: band * 1.4, q: 1.5, a: 0.006, peak: 0.25, d: d * 0.7 });
  return d + 0.02;
}
function murmur(ctx, out, t, n, lo, hi, band) {
  const b = filter(ctx, out, 'bandpass', band, 0.9);
  let at = 0;
  for (let i = 0; i < n; i++) {
    const f = lo + rnd(ctx) * (hi - lo), d = 0.09 + rnd(ctx) * 0.08;
    tone(ctx, b, t + at, { type: 'triangle', f0: f, f1: f * (0.85 + rnd(ctx) * 0.3), a: 0.03, peak: 0.8, d });
    at += d + 0.05 + rnd(ctx) * 0.06;
  }
  return at + 0.1;
}
function clicks(ctx, out, t, n, over, f, peak = 0.6) {
  for (let i = 0; i < n; i++) hiss(ctx, out, t + (i / n) * over + rnd(ctx) * over / n * 0.6, { f0: f * (0.8 + rnd(ctx) * 0.5), q: 4, a: 0.002, peak, d: 0.03 });
  return over + 0.06;
}
function sweep(ctx, out, t, p, len) {
  if (!ctx.createStereoPanner) return out;
  const s = ctx.createStereoPanner();
  s.pan.setValueAtTime(-p, t);
  s.pan.linearRampToValueAtTime(p, t + len);
  s.connect(out);
  return s;
}

export const RECIPES = {
  whine: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 2400);
    const w = tone(ctx, b, t, { type: 'triangle', f0: 900, a: 0.08, peak: 0.7, hold: 0.25, d: 0.3 });
    w.o.frequency.linearRampToValueAtTime(1280, t + 0.2);
    w.o.frequency.linearRampToValueAtTime(980, t + 0.6);
    return w.len;
  },
  huff: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 900, f1: 500, q: 0.8, a: 0.02, peak: 0.9, d: 0.35 });
    return tone(ctx, out, t, { f0: 150, f1: 110, a: 0.02, peak: 0.25, d: 0.2 }).len + 0.15;
  },
  jingle: (ctx, out, t) => {
    const f = 3400 + rnd(ctx) * 1200;
    bell(ctx, out, t, f, { parts: [1, 2.76], amps: [1, 0.3], d: 0.18, peak: 0.6 });
    return 0.03 + bell(ctx, out, t + 0.035, f * 1.19, { parts: [1, 2.76], amps: [1, 0.3], d: 0.14, peak: 0.4 });
  },
  growl: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 380, 0.9), am = gain(ctx, b), lfo = ctx.createOscillator(), depth = ctx.createGain();
    am.gain.value = 0.6;
    lfo.frequency.value = 16; depth.gain.value = 0.35; lfo.connect(depth); depth.connect(am.gain);
    const g = tone(ctx, am, t, { type: 'sawtooth', f0: 95, f1: 82, a: 0.18, peak: 0.9, hold: 0.45, d: 0.35, glide: 0.9 });
    lfo.start(t); lfo.stop(t + g.len + 0.05);
    return g.len;
  },
  bark: (ctx, out, t) => woof(ctx, out, t, 560, 400, 0.13, 1150),
  yip: (ctx, out, t) => woof(ctx, out, t, 900, 720, 0.09, 1600),
  yawn: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 1500);
    const y = tone(ctx, b, t, { type: 'triangle', f0: 560, a: 0.15, peak: 0.6, hold: 0.3, d: 0.4 });
    y.o.frequency.linearRampToValueAtTime(880, t + 0.3);
    y.o.frequency.linearRampToValueAtTime(420, t + 0.85);
    hiss(ctx, out, t, { type: 'lowpass', f0: 1200, a: 0.2, peak: 0.12, hold: 0.3, d: 0.3 });
    return y.len;
  },
  munch: (ctx, out, t) => { for (let i = 0; i < 4; i++) hiss(ctx, out, t + i * 0.13, { f0: 2300, q: 1.2, a: 0.004, peak: 0.7, d: 0.05 }); return 0.6; },

  car: (ctx, out, t, p = 0) => {
    const len = 2.4, at = S.pass.lead, pan = sweep(ctx, out, t, p, len), g = gain(ctx, pan);
    g.gain.setValueAtTime(T0, t);
    g.gain.linearRampToValueAtTime(0.22, t + at * 0.6);
    g.gain.linearRampToValueAtTime(1, t + at);
    g.gain.exponentialRampToValueAtTime(0.25, t + at + 0.45);
    g.gain.exponentialRampToValueAtTime(T0, t + len);
    const road = (f0, f1, f2, q, peak) => {
      const n = ctx.createBufferSource(), lv = gain(ctx, g), lp = filter(ctx, lv, 'lowpass', f0, q), hp = filter(ctx, lp, 'highpass', 70, 0.7);
      lv.gain.value = peak;
      lp.frequency.setValueAtTime(f0, t); lp.frequency.exponentialRampToValueAtTime(f1, t + at);
      lp.frequency.exponentialRampToValueAtTime(f2, t + len);
      n.buffer = ctx.__noise; n.loop = true; n.connect(hp);
      n.start(t, rnd(ctx) * NOISE_SECONDS * 0.9); n.stop(t + len + 0.05);
    };
    road(520, 1600, 420, 0.5, 1.25);
    road(130, 220, 110, 0.8, 0.95);
    const h = ctx.createOscillator(), hv = gain(ctx, g);
    hv.gain.value = 0.22;
    h.type = 'sine'; h.frequency.setValueAtTime(64, t); h.frequency.setValueAtTime(64, t + at - 0.1);
    h.frequency.exponentialRampToValueAtTime(52, t + at + 0.4); h.connect(hv);
    h.start(t); h.stop(t + len + 0.05);
    return len;
  },
  horn: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 1700);
    tone(ctx, b, t, { type: 'sawtooth', f0: 349, a: 0.02, peak: 0.5, hold: 0.32, d: 0.08 });
    return tone(ctx, b, t, { type: 'sawtooth', f0: 440, a: 0.02, peak: 0.45, hold: 0.32, d: 0.08 }).len;
  },
  screech: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 2300, f1: 1700, q: 9, a: 0.03, peak: 0.9, hold: 0.3, d: 0.3 });
    return tone(ctx, filter(ctx, out, 'bandpass', 1900, 3), t, { type: 'triangle', f0: 2000, f1: 1650, a: 0.03, peak: 0.2, hold: 0.3, d: 0.3 }).len;
  },
  fenceBark: (ctx, out, t) => { woof(ctx, out, t, 400, 270, 0.16, 850); return 0.26 + woof(ctx, out, t + 0.26, 390, 260, 0.16, 800); },
  dogBark: (ctx, out, t) => woof(ctx, out, t, 470, 340, 0.14, 1000),
  kidVoice: (ctx, out, t) => murmur(ctx, out, t, 4, 330, 470, 1500),

  door: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'highpass', f0: 2500, a: 0.002, peak: 0.6, d: 0.03 });
    return 0.05 + tone(ctx, filter(ctx, out, 'lowpass', 900), t + 0.05, { type: 'sawtooth', f0: 210, f1: 250, a: 0.08, peak: 0.12, d: 0.3 }).len;
  },
  doorShut: (ctx, out, t) => {
    tone(ctx, out, t, { f0: 95, f1: 55, a: 0.004, peak: 0.9, d: 0.18 });
    hiss(ctx, out, t, { type: 'lowpass', f0: 600, a: 0.003, peak: 0.6, d: 0.1 });
    hiss(ctx, out, t + 0.02, { type: 'highpass', f0: 2500, a: 0.002, peak: 0.4, d: 0.03 });
    return 0.3;
  },
  slider: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 600, f1: 1000, q: 1.4, a: 0.15, peak: 0.7, hold: 0.15, d: 0.3 });
    return tone(ctx, filter(ctx, out, 'lowpass', 200), t, { type: 'triangle', f0: 60, a: 0.12, peak: 0.25, hold: 0.2, d: 0.25 }).len;
  },
  gate: (ctx, out, t) => {
    bell(ctx, out, t, 1800, { parts: [1, 1.5], amps: [0.6, 0.3], d: 0.18 });
    return 0.06 + tone(ctx, filter(ctx, out, 'lowpass', 1200), t + 0.06, { type: 'sawtooth', f0: 230, f1: 290, a: 0.1, peak: 0.1, d: 0.3 }).len;
  },
  gateShut: (ctx, out, t) => {
    tone(ctx, out, t, { f0: 120, f1: 80, a: 0.004, peak: 0.5, d: 0.15 });
    return bell(ctx, out, t, 1250, { parts: [1, 1.52, 2.48], amps: [0.6, 0.35, 0.15], d: 0.35 });
  },
  garage: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 260);
    tone(ctx, b, t, { type: 'sawtooth', f0: 68, f1: 72, a: 0.4, peak: 0.6, hold: 1.2, d: 0.6 });
    return hiss(ctx, out, t, { type: 'lowpass', f0: 500, a: 0.4, peak: 0.25, hold: 1.2, d: 0.6 }).len;
  },
  crate: (ctx, out, t) => clicks(ctx, out, t, 6, 0.25, 4200, 0.5),
  doorbell: (ctx, out, t) => {
    bell(ctx, out, t, 659, { parts: [1, 2, 3], amps: [1, 0.25, 0.08], d: 1.1, peak: 0.6 });
    return 0.5 + bell(ctx, out, t + 0.5, 523, { parts: [1, 2, 3], amps: [1, 0.25, 0.08], d: 1.4, peak: 0.6 });
  },
  microwave: (ctx, out, t) => { for (let i = 0; i < 3; i++) tone(ctx, out, t + i * 0.28, { f0: 1050, a: 0.01, peak: 0.5, hold: 0.09, d: 0.05 }); return 0.75; },
  coffee: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 1400, q: 0.9, a: 0.1, peak: 0.6, hold: 1.0, d: 0.2 });
    return 1.2 + hiss(ctx, out, t + 1.2, { type: 'highpass', f0: 2200, a: 0.3, peak: 0.25, hold: 1.1, d: 0.5 }).len;
  },
  fridge: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 450, a: 0.005, peak: 0.6, d: 0.12 });
    return tone(ctx, out, t + 0.05, { f0: 118, a: 0.2, peak: 0.12, hold: 1.2, d: 0.6 }).len;
  },
  jar: (ctx, out, t) => clicks(ctx, out, t, 9, 0.45, 3000, 0.45),
  brush: (ctx, out, t) => {
    for (let i = 0; i < 12; i++) hiss(ctx, out, t + i * 0.16, { f0: i % 2 ? 4200 : 3400, q: 1.3, a: 0.02, peak: 0.45, hold: 0.06, d: 0.07 });
    return 12 * 0.16 + 0.15;
  },
  flush: (ctx, out, t) => {
    tone(ctx, out, t, { f0: 160, f1: 90, a: 0.004, peak: 0.4, d: 0.1 });
    hiss(ctx, out, t + 0.08, { type: 'lowpass', f0: 2400, f1: 500, a: 0.08, peak: 0.8, hold: 1.0, d: 1.2 });
    return 0.9 + tone(ctx, filter(ctx, out, 'lowpass', 400), t + 0.9, { type: 'triangle', f0: 190, f1: 120, a: 0.05, peak: 0.25, hold: 0.4, d: 0.6 }).len;
  },
  typing: (ctx, out, t) => clicks(ctx, out, t, 10, 1.0, 2600, 0.35),
  letterbox: (ctx, out, t) => {
    bell(ctx, out, t, 880, { parts: [1, 1.7], amps: [0.4, 0.2], d: 0.2 });
    return tone(ctx, out, t + 0.03, { f0: 110, f1: 70, a: 0.004, peak: 0.5, d: 0.12 }).len + 0.05;
  },
  click: (ctx, out, t) => { hiss(ctx, out, t, { type: 'highpass', f0: 2200, a: 0.001, peak: 0.6, d: 0.02 }); return tone(ctx, out, t, { f0: 1700, a: 0.001, peak: 0.15, d: 0.02 }).len; },
  cushion: (ctx, out, t) => hiss(ctx, out, t, { type: 'lowpass', f0: 320, a: 0.02, peak: 0.9, d: 0.3 }).len,
  splash: (ctx, out, t) => {
    tone(ctx, out, t, { f0: 140, f1: 70, a: 0.005, peak: 0.6, d: 0.18 });
    return hiss(ctx, out, t, { f0: 2800, f1: 700, q: 0.8, a: 0.01, peak: 0.9, d: 0.65 }).len;
  },
  drip: (ctx, out, t) => {
    for (let i = 0; i < 3; i++) tone(ctx, out, t + i * 0.17 + rnd(ctx) * 0.06, { f0: 1100 + rnd(ctx) * 400, f1: 2000, a: 0.003, peak: 0.4, d: 0.05, glide: 0.04 });
    return hiss(ctx, out, t, { type: 'highpass', f0: 1800, a: 0.05, peak: 0.25, d: 0.4 }).len + 0.2;
  },
  stroke: (ctx, out, t) => hiss(ctx, out, t, { f0: 900, f1: 1500, q: 1.1, a: 0.12, peak: 0.7, d: 0.25 }).len,
  footFloor: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 700, a: 0.003, peak: 0.92, d: 0.07 });
    return tone(ctx, out, t, { f0: 110, f1: 75, a: 0.004, peak: 0.69, d: 0.09 }).len;
  },
  footGrass: (ctx, out, t) => hiss(ctx, out, t, { f0: 2200 + rnd(ctx) * 400, f1: 1400, q: 0.7, a: 0.02, hold: 0.05, peak: 1.04, d: 0.1 }).len,
  footConcrete: (ctx, out, t) => {
    tone(ctx, out, t, { f0: 160, f1: 110, a: 0.002, peak: 0.5, d: 0.05 });
    return hiss(ctx, out, t, { f0: 1800 + rnd(ctx) * 300, q: 0.6, a: 0.002, hold: 0.035, peak: 0.97, d: 0.06 }).len;
  },
  claws: (ctx, out, t) => {
    for (let i = 0; i < 2; i++) hiss(ctx, out, t + i * 0.06, { f0: 4200 + rnd(ctx) * 800, q: 0.8, a: 0.002, hold: 0.012, peak: 1.1, d: 0.04 });
    return 0.1;
  },
  magpie: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 2200), notes = [880, 1175, 990, 1320, 1047];
    let at = 0;
    for (let i = 0; i < notes.length; i++) {
      const f = notes[i] * (0.97 + rnd(ctx) * 0.06), d = 0.1 + rnd(ctx) * 0.08;
      tone(ctx, b, t + at, { type: 'sine', f0: f, f1: f * (0.92 + rnd(ctx) * 0.2), a: 0.02, peak: 0.45, d });
      at += d + 0.03 + rnd(ctx) * 0.06;
    }
    return at + 0.1;
  },
  farDog: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 900);
    woof(ctx, b, t, 430, 300, 0.15, 800);
    return 0.32 + woof(ctx, b, t + 0.32, 420, 290, 0.15, 780);
  },
  bikeBell: (ctx, out, t) => {
    const ring = { parts: [1, 1.5, 2.7], amps: [1, 0.4, 0.2], d: 0.5, peak: 0.6 };
    bell(ctx, out, t, 3100, ring);
    return 0.12 + bell(ctx, out, t + 0.12, 3100, ring);
  },
  jogger: (ctx, out, t) => {
    for (let i = 0; i < 9; i++) {
      const at = t + i * 0.36 + rnd(ctx) * 0.02;
      hiss(ctx, out, at, { f0: 1500 + rnd(ctx) * 300, q: 0.7, a: 0.003, hold: 0.02, peak: 0.8, d: 0.06 });
      tone(ctx, out, at, { f0: 120, f1: 85, a: 0.003, peak: 0.4, d: 0.06 });
    }
    return 3.3;
  },
  kick: (ctx, out, t) => { hiss(ctx, out, t, { type: 'lowpass', f0: 1000, a: 0.002, peak: 0.5, d: 0.05 }); return tone(ctx, out, t, { f0: 150, f1: 70, a: 0.003, peak: 0.9, d: 0.12 }).len; },
  toss: (ctx, out, t) => hiss(ctx, out, t, { f0: 800, f1: 1600, q: 1.2, a: 0.08, peak: 0.6, d: 0.18 }).len,
  clip: (ctx, out, t) => bell(ctx, out, t, 2400, { parts: [1, 1.55], amps: [0.5, 0.3], d: 0.08 }),
  kibble: (ctx, out, t) => clicks(ctx, out, t, 16, 0.7, 2400, 0.4),
  voice: (ctx, out, t) => murmur(ctx, out, t, 5, 150, 230, 900),
  hug: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 900);
    tone(ctx, b, t, { type: 'triangle', f0: 330, a: 0.3, peak: 0.4, d: 0.6 });
    return tone(ctx, b, t + 0.12, { type: 'triangle', f0: 415, a: 0.3, peak: 0.3, d: 0.6 }).len + 0.12;
  },

  tick: (ctx, out, t) => tone(ctx, out, t, { f0: 1500, f1: 1100, a: 0.002, peak: 0.5, d: 0.035 }).len,
  clatter: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'triangle', f0: 210, f1: 90, a: 0.004, peak: 0.9, d: 0.22 });
    hiss(ctx, out, t, { type: 'lowpass', f0: 900, a: 0.003, peak: 0.5, d: 0.12 });
    clicks(ctx, out, t + 0.06, 7, 0.42, 2100, 0.75);
    return 0.06 + clicks(ctx, out, t + 0.12, 5, 0.3, 3400, 0.45);
  },
  rip: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 3400, f1: 900, q: 0.7, a: 0.004, peak: 1, d: 0.26 });
    clicks(ctx, out, t, 6, 0.2, 2600, 0.5);
    return 0.12 + hiss(ctx, out, t + 0.12, { type: 'lowpass', f0: 500, a: 0.02, peak: 0.6, d: 0.3 }).len;
  },
  scrabble: (ctx, out, t) => {
    let len = 0;
    for (let i = 0; i < 5; i++) len = Math.max(len, i * 0.055 + hiss(ctx, out, t + i * 0.055, { f0: 1500 + (i % 2) * 500, q: 1.6, a: 0.003, peak: 0.75, d: 0.04 }).len);
    return len;
  },
  grumble: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 700, 0.8);
    const g = tone(ctx, b, t, { type: 'sawtooth', f0: 150, a: 0.06, peak: 0.6, hold: 0.35, d: 0.3 });
    g.o.frequency.linearRampToValueAtTime(230, t + 0.25);
    g.o.frequency.linearRampToValueAtTime(140, t + 0.7);
    return g.len;
  },
  thump: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 380, a: 0.002, peak: 0.7, d: 0.14 });
    return tone(ctx, out, t, { f0: 110, f1: 48, a: 0.003, peak: 1, d: 0.22 }).len;
  },
  squeal: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 1700, 0.9);
    const s = tone(ctx, b, t, { type: 'triangle', f0: 880, a: 0.03, peak: 0.85, hold: 0.18, d: 0.2 });
    s.o.frequency.linearRampToValueAtTime(1560, t + 0.12);
    s.o.frequency.linearRampToValueAtTime(1180, t + 0.36);
    return s.len;
  },
  sigh: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 1100, f1: 380, a: 0.12, peak: 0.8, hold: 0.15, d: 0.5 });
    return tone(ctx, out, t + 0.05, { f0: 150, f1: 105, a: 0.1, peak: 0.25, d: 0.45 }).len + 0.05;
  },
  lick: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 2600, f1: 1500, q: 2.2, a: 0.004, peak: 0.7, d: 0.07 });
    tone(ctx, out, t + 0.01, { type: 'triangle', f0: 520, f1: 300, a: 0.004, peak: 0.25, d: 0.06 });
    return 0.16 + hiss(ctx, out, t + 0.16, { f0: 2200, f1: 1300, q: 2.2, a: 0.004, peak: 0.45, d: 0.06 }).len;
  },
  slurp: (ctx, out, t) => {
    let len = 0;
    for (let i = 0; i < 6; i++) {
      const at = i * 0.17 + (i % 2) * 0.03, k = 1 - i * 0.08;
      hiss(ctx, out, t + at, { f0: 1700 + (i % 3) * 260, f1: 900, q: 2.6, a: 0.005, peak: 0.75 * k, d: 0.06 });
      len = at + tone(ctx, out, t + at, { f0: 680, f1: 420, a: 0.004, peak: 0.2 * k, d: 0.05 }).len;
    }
    return len + 0.05;
  },
  pant: (ctx, out, t) => {
    let len = 0;
    for (let i = 0; i < 6; i++) {
      const at = i * 0.2;
      len = at + hiss(ctx, out, t + at, { f0: i % 2 ? 1100 : 1500, q: 1.1, a: 0.02, peak: i % 2 ? 0.45 : 0.7, d: 0.12 }).len;
    }
    return len + 0.05;
  },
  pour: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 700, f1: 1500, q: 1.4, a: 0.06, peak: 0.7, hold: 0.7, d: 0.3 });
    for (let i = 0; i < 6; i++) tone(ctx, out, t + 0.1 + i * 0.15, { f0: 500 + i * 90, f1: 900 + i * 110, a: 0.004, peak: 0.18, d: 0.05 });
    return 1.1;
  },
  grouch: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 520, 0.9);
    const g = tone(ctx, b, t, { type: 'sawtooth', f0: 125, a: 0.05, peak: 0.55, hold: 0.2, d: 0.18 });
    g.o.frequency.linearRampToValueAtTime(105, t + 0.4);
    return 0.42 + hiss(ctx, out, t + 0.42, { f0: 800, f1: 450, q: 0.8, a: 0.02, peak: 0.7, d: 0.25 }).len;
  },
  crunch: (ctx, out, t) => {
    let len = 0;
    for (let i = 0; i < 3; i++) {
      hiss(ctx, out, t + i * 0.11, { type: 'highpass', f0: 2400, a: 0.002, peak: 0.85, d: 0.05 });
      len = i * 0.11 + clicks(ctx, out, t + i * 0.11, 3, 0.04, 3600, 0.7);
    }
    return len;
  },
  snap: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'highpass', f0: 2600, a: 0.001, peak: 1, d: 0.04 });
    return tone(ctx, out, t, { type: 'triangle', f0: 1400, f1: 260, a: 0.002, peak: 0.6, d: 0.16 }).len;
  },
  oi: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 950, 0.9);
    const v = tone(ctx, b, t, { type: 'triangle', f0: 230, a: 0.02, peak: 0.9, hold: 0.12, d: 0.14 });
    v.o.frequency.linearRampToValueAtTime(330, t + 0.09);
    v.o.frequency.linearRampToValueAtTime(210, t + 0.28);
    return v.len;
  },
  sitCall: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'highpass', f0: 2800, a: 0.001, peak: 1, d: 0.035 });
    tone(ctx, out, t, { type: 'triangle', f0: 1900, f1: 700, a: 0.001, peak: 0.5, d: 0.04 });
    const w = tone(ctx, out, t + 0.14, { type: 'sine', f0: 1500, a: 0.02, peak: 0.55, hold: 0.1, d: 0.1 });
    w.o.frequency.linearRampToValueAtTime(2500, t + 0.3);
    return 0.14 + w.len;
  },
  grunt: (ctx, out, t) => {
    hiss(ctx, out, t + 0.02, { type: 'lowpass', f0: 700, a: 0.02, peak: 0.3, d: 0.16 });
    const b = filter(ctx, out, 'bandpass', 520, 1.4);
    const v = tone(ctx, b, t, { type: 'sawtooth', f0: 150, f1: 125, a: 0.03, peak: 0.8, hold: 0.08, d: 0.12 });
    return v.len;
  },
  ropeCreak: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 420, f1: 560, q: 9, a: 0.05, peak: 0.9, hold: 0.06, d: 0.14 });
    return 0.2 + hiss(ctx, out, t + 0.2, { f0: 520, f1: 470, q: 9, a: 0.02, peak: 0.55, d: 0.1 }).len;
  },
  kickback: (ctx, out, t) => {
    let len = 0;
    for (let i = 0; i < 4; i++) {
      const at = i * 0.16 + (i % 2) * 0.03;
      len = Math.max(len, at + hiss(ctx, out, t + at, { f0: i % 2 ? 900 : 1300, f1: 600, q: 0.9, a: 0.004, peak: 0.8 - i * 0.1, d: 0.09 }).len);
      tone(ctx, out, t + at, { f0: 140, f1: 90, a: 0.003, peak: 0.25, d: 0.06 });
    }
    return len;
  },
  trickle: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'bandpass', f0: 2600, f1: 1700, q: 1.4, a: 0.06, peak: 0.55, hold: 0.5, d: 0.35 });
    return hiss(ctx, out, t + 0.05, { type: 'highpass', f0: 4200, a: 0.08, peak: 0.18, hold: 0.4, d: 0.3 }).len + 0.05;
  },
  rustle: (ctx, out, t) => {
    clicks(ctx, out, t, 9, 0.35, 4200, 0.45);
    hiss(ctx, out, t, { type: 'highpass', f0: 3000, a: 0.02, peak: 0.5, hold: 0.12, d: 0.2 });
    hiss(ctx, out, t + 0.55, { f0: 5200, f1: 3200, q: 2, a: 0.01, peak: 0.6, d: 0.12 });
    return 0.55 + clicks(ctx, out, t + 0.6, 6, 0.2, 5000, 0.5);
  },
  clang: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'triangle', f0: 520, f1: 380, a: 0.003, peak: 0.35, d: 0.07 });
    const at = 0.32;
    tone(ctx, out, t + at, { type: 'triangle', f0: 230, f1: 150, a: 0.002, peak: 0.95, d: 0.2 });
    hiss(ctx, out, t + at, { type: 'lowpass', f0: 1400, a: 0.002, peak: 0.55, d: 0.1 });
    return at + bell(ctx, out, t + at, 410, { parts: [1, 2.3], amps: [0.25, 0.08], d: 0.35, peak: 0.6 });
  },
  mutter: (ctx, out, t) => {
    const a = murmur(ctx, out, t, 4, 150, 210, 700), b = murmur(ctx, out, t + 0.12, 3, 220, 300, 950);
    return Math.max(a, b + 0.12);
  },
  splat: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'highpass', f0: 3200, a: 0.001, peak: 0.7, d: 0.05 });
    tone(ctx, out, t, { type: 'triangle', f0: 900, f1: 320, a: 0.001, peak: 0.3, d: 0.06 });
    const at = TUNE.poo.hand.flyFor;
    hiss(ctx, out, t + at, { type: 'lowpass', f0: 900, f1: 260, a: 0.003, peak: 0.95, d: 0.2 });
    return at + tone(ctx, out, t + at, { f0: 130, f1: 55, a: 0.002, peak: 0.7, d: 0.15 }).len;
  },
  flies: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 1100, 1.4);
    let len = 0;
    for (let i = 0; i < 2; i++) {
      const at = i * 0.18, f = 205 + i * 37, v = tone(ctx, b, t + at, { type: 'sawtooth', f0: f, a: 0.12, peak: 0.5, hold: 0.5, d: 0.3 });
      for (let k = 1; k <= 6; k++) v.o.frequency.linearRampToValueAtTime(f * (k % 2 ? 1.12 : 0.92), t + at + k * 0.15);
      len = Math.max(len, at + v.len);
    }
    return len;
  },
  groan: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 800, 0.9);
    tone(ctx, b, t + 0.08, { type: 'triangle', f0: 260, f1: 185, a: 0.05, peak: 0.6, hold: 0.12, d: 0.3 });
    return tone(ctx, b, t, { type: 'triangle', f0: 205, f1: 140, a: 0.05, peak: 0.9, hold: 0.15, d: 0.32 }).len + 0.08;
  },
  phew: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 1300, f1: 800, q: 0.8, a: 0.02, peak: 0.55, hold: 0.08, d: 0.2 });
    const b = filter(ctx, out, 'bandpass', 1000, 0.9);
    return 0.24 + tone(ctx, b, t + 0.24, { type: 'triangle', f0: 340, f1: 250, a: 0.03, peak: 0.7, d: 0.2 }).len;
  },
  ping: (ctx, out, t) => {
    bell(ctx, out, t, 1320, { parts: [1, 2], amps: [0.5, 0.12], d: 0.25 });
    return 0.12 + bell(ctx, out, t + 0.12, 1760, { parts: [1, 2], amps: [0.55, 0.12], d: 0.4 });
  },
  buzz: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 420);
    tone(ctx, b, t, { type: 'square', f0: 150, a: 0.01, peak: 0.5, hold: 0.28, d: 0.04 });
    return 0.45 + tone(ctx, b, t + 0.45, { type: 'square', f0: 150, a: 0.01, peak: 0.5, hold: 0.28, d: 0.04 }).len;
  },
  carol: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 2300, 0.8), N = [[7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5], [4, 1.5], [2, 0.5], [0, 1], [-1, 1], [0, 2]], beat = 0.27;
    let at = t, len = 0;
    N.forEach(([n, d], i) => { const f = 784 * Math.pow(2, n / 12) * (i === 12 ? 0.985 : 1); len = Math.max(len, at - t + tone(ctx, b, at, { type: 'square', f0: f, f1: i === 12 ? f * 0.965 : f, a: 0.004, peak: 0.34, d: d * beat * 0.95 }).len); tone(ctx, b, at, { type: 'triangle', f0: f * 2.01, a: 0.003, peak: 0.3, d: 0.09 }); at += d * beat; });
    return len;
  },
  ring: (ctx, out, t) => {
    let len = 0;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      len = r * 0.55 + i * 0.06 + tone(ctx, out, t + r * 0.55 + i * 0.06, { type: 'triangle', f0: i % 2 ? 1180 : 940, a: 0.004, peak: 0.45, d: 0.05 }).len;
    }
    return len;
  },
  spray: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'highpass', f0: 2600, a: 0.06, peak: 0.7, hold: 0.8, d: 0.4 });
    return hiss(ctx, out, t + 0.02, { f0: 4800, q: 0.8, a: 0.08, peak: 0.35, hold: 0.7, d: 0.35 }).len + 0.1;
  },
  swish: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 700, f1: 1500, q: 1, a: 0.1, peak: 0.8, d: 0.22 });
    return 0.34 + hiss(ctx, out, t + 0.34, { f0: 1500, f1: 650, q: 1, a: 0.1, peak: 0.65, d: 0.24 }).len;
  },
  pegs: (ctx, out, t) => {
    const len = clicks(ctx, out, t, 4, 0.7, 1700, 0.8);
    for (let i = 0; i < 4; i++) tone(ctx, out, t + i * 0.175, { f0: 520, f1: 380, a: 0.002, peak: 0.25, d: 0.05 });
    return len;
  },
  mopSqueak: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 600, a: 0.05, peak: 0.35, hold: 0.25, d: 0.2 });
    tone(ctx, out, t + 0.04, { f0: 1500, f1: 2150, a: 0.02, peak: 0.3, d: 0.12 });
    return 0.2 + tone(ctx, out, t + 0.22, { f0: 1750, f1: 2350, a: 0.02, peak: 0.26, d: 0.12 }).len;
  },
  tapTurn: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 900, 3);
    tone(ctx, b, t, { type: 'sawtooth', f0: 320, f1: 520, a: 0.03, peak: 0.5, d: 0.2 });
    return 0.18 + hiss(ctx, out, t + 0.18, { f0: 2600, q: 0.7, a: 0.12, peak: 0.6, hold: 0.45, d: 0.35 }).len;
  },
  keys: (ctx, out, t) => {
    const len = clicks(ctx, out, t, 22, 1.4, 2800, 0.4);
    hiss(ctx, out, t + len - 0.1, { type: 'highpass', f0: 1800, a: 0.001, peak: 0.55, d: 0.05 });
    return len + 0.1;
  },
  palm: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 900, a: 0.002, peak: 0.8, d: 0.09 });
    return 0.12 + hiss(ctx, out, t + 0.12, { f0: 650, f1: 380, q: 0.8, a: 0.08, peak: 0.3, hold: 0.15, d: 0.45 }).len;
  },
  creak: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 760, 3);
    tone(ctx, b, t, { type: 'sawtooth', f0: 190, f1: 245, a: 0.08, peak: 0.45, hold: 0.12, d: 0.3, glide: 0.4 });
    tone(ctx, b, t + 0.5, { type: 'sawtooth', f0: 230, f1: 180, a: 0.04, peak: 0.3, d: 0.2 });
    return 0.5 + hiss(ctx, out, t, { f0: 1100, q: 2, a: 0.1, peak: 0.1, d: 0.3 }).len;
  },
  shush: (ctx, out, t) => hiss(ctx, out, t, { type: 'highpass', f0: 2600, a: 0.05, peak: 0.55, hold: 0.35, d: 0.2 }).len,
  gape: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 700, 0.8);
    hiss(ctx, out, t + 0.1, { type: 'lowpass', f0: 900, a: 0.3, peak: 0.2, hold: 0.5, d: 0.4 });
    return tone(ctx, b, t, { type: 'triangle', f0: 260, f1: 150, a: 0.25, peak: 0.8, hold: 0.45, d: 0.5, glide: 1.2 }).len;
  },
  meow: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 1500, 2.2);
    tone(ctx, b, t, { type: 'sawtooth', f0: 520, f1: 760, a: 0.05, peak: 0.8, d: 0.18, glide: 0.2 });
    return 0.2 + tone(ctx, b, t + 0.2, { type: 'sawtooth', f0: 760, f1: 430, a: 0.02, peak: 0.85, d: 0.32 }).len;
  },
  hiss: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'bandpass', f0: 5200, q: 0.6, a: 0.004, peak: 0.5, d: 0.04 });
    return hiss(ctx, out, t + 0.03, { type: 'highpass', f0: 3200, a: 0.03, peak: 0.85, hold: 0.45, d: 0.3 }).len + 0.03;
  },
  warble: (ctx, out, t) => {
    const notes = [880, 1320, 990, 1480, 1175, 1760, 1320];
    let at = 0;
    for (let i = 0; i < notes.length; i++) {
      const f = notes[i] * (0.97 + rnd(ctx) * 0.06), d = 0.08 + rnd(ctx) * 0.07;
      tone(ctx, out, t + at, { type: 'sine', f0: f, f1: f * (0.9 + rnd(ctx) * 0.25), a: 0.015, peak: 0.6, d });
      tone(ctx, out, t + at, { type: 'triangle', f0: f * 2, f1: f * 2.1, a: 0.015, peak: 0.12, d: d * 0.7 });
      at += d + 0.02 + rnd(ctx) * 0.05;
    }
    return at + 0.1;
  },
  flap: (ctx, out, t) => {
    for (let i = 0; i < 6; i++) hiss(ctx, out, t + i * 0.07 + rnd(ctx) * 0.02, { type: 'lowpass', f0: 700 + rnd(ctx) * 300, a: 0.01, peak: 0.7 - i * 0.08, d: 0.06 });
    return 0.55;
  },
  whoop: (ctx, out, t) => {
    for (let i = 0; i < 2; i++) {
      const b = filter(ctx, out, 'bandpass', 1500 + i * 300, 1);
      tone(ctx, b, t + i * 0.16, { type: 'triangle', f0: 420 + i * 90, f1: 760 + i * 120, a: 0.05, peak: 0.85, d: 0.38, glide: 0.3 });
    }
    return 0.7;
  },
  shake: (ctx, out, t) => {
    for (let i = 0; i < 9; i++) {
      const at = t + i * (0.045 + i * 0.004);
      hiss(ctx, out, at, { type: 'bandpass', f0: 900 + rnd(ctx) * 400, q: 1.4, a: 0.004, peak: 0.6, d: 0.035 });
    }
    clicks(ctx, out, t + 0.12, 10, 0.5, 3600, 0.25);
    return 0.75;
  },
  squeak: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 2300, 3);
    const s = tone(ctx, b, t, { type: 'square', f0: 1500, a: 0.01, peak: 0.55, hold: 0.07, d: 0.06 });
    s.o.frequency.linearRampToValueAtTime(2500, t + 0.07);
    const r = tone(ctx, b, t + 0.2, { type: 'square', f0: 2200, a: 0.01, peak: 0.4, hold: 0.05, d: 0.06 });
    r.o.frequency.linearRampToValueAtTime(1400, t + 0.3);
    return 0.2 + r.len;
  },
  drowse: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 900, f1: 260, a: 0.25, peak: 0.75, hold: 0.35, d: 0.9 });
    const g = tone(ctx, filter(ctx, out, 'lowpass', 500), t + 0.1, { type: 'triangle', f0: 130, f1: 88, a: 0.2, peak: 0.3, hold: 0.3, d: 0.8, glide: 1.3 });
    return g.len + 0.1;
  },
  wriggle: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 2600);
    let len = 0;
    for (let i = 0; i < 4; i++) {
      const at = t + i * 0.17, f = 880 + i * 90 + rnd(ctx) * 60;
      const w = tone(ctx, b, at, { type: 'triangle', f0: f, a: 0.03, peak: 0.6, hold: 0.05, d: 0.1 });
      w.o.frequency.linearRampToValueAtTime(f * 1.35, at + 0.08);
      len = at - t + w.len;
    }
    return len;
  },
  snuffle: (ctx, out, t) => {
    for (let i = 0; i < 2; i++) hiss(ctx, out, t + i * 0.16, { f0: 1400, f1: 900, q: 1.6, a: 0.01, peak: 0.45, d: 0.08 });
    const g = tone(ctx, filter(ctx, out, 'lowpass', 600), t + 0.35, { type: 'sawtooth', f0: 165, f1: 125, a: 0.1, peak: 0.35, hold: 0.2, d: 0.35, glide: 0.6 });
    return 0.35 + g.len;
  },
  tailThump: (ctx, out, t) => {
    let at = 0;
    for (let i = 0; i < 4; i++) {
      tone(ctx, out, t + at, { f0: 95, f1: 60, a: 0.004, peak: 0.7 - i * 0.1, d: 0.12 });
      hiss(ctx, out, t + at, { type: 'lowpass', f0: 420, a: 0.004, peak: 0.45 - i * 0.06, d: 0.08 });
      at += 0.22 + i * 0.05;
    }
    return at + 0.12;
  },
  softWhine: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 1600);
    const w = tone(ctx, b, t, { type: 'triangle', f0: 760, a: 0.12, peak: 0.45, hold: 0.18, d: 0.32 });
    w.o.frequency.linearRampToValueAtTime(940, t + 0.22);
    w.o.frequency.linearRampToValueAtTime(700, t + 0.55);
    return w.len;
  },
  gotIt: (ctx, out, t) => {
    woof(ctx, out, t, 980, 800, 0.07, 1800);
    woof(ctx, out, t + 0.13, 1150, 920, 0.07, 2000);
    for (let i = 0; i < 3; i++) hiss(ctx, out, t + 0.3 + i * 0.07, { type: 'lowpass', f0: 600, a: 0.004, peak: 0.3, d: 0.05 });
    return 0.55;
  },
  peanutCall: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 1000, 0.9);
    const p = tone(ctx, b, t, { type: 'triangle', f0: 240, a: 0.02, peak: 0.85, hold: 0.08, d: 0.08 });
    p.o.frequency.linearRampToValueAtTime(260, t + 0.08);
    const n = tone(ctx, b, t + 0.2, { type: 'triangle', f0: 250, a: 0.02, peak: 0.95, hold: 0.16, d: 0.16 });
    n.o.frequency.linearRampToValueAtTime(340, t + 0.32);
    return 0.2 + n.len;
  },
  heSighs: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 1400, f1: 500, a: 0.15, peak: 0.7, hold: 0.25, d: 0.55 });
    return tone(ctx, filter(ctx, out, 'bandpass', 600, 0.8), t + 0.05, { type: 'triangle', f0: 170, f1: 115, a: 0.12, peak: 0.4, hold: 0.2, d: 0.5, glide: 0.8 }).len + 0.05;
  },
  chuckle: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 800, 0.9);
    let at = 0;
    for (let i = 0; i < 3; i++) { tone(ctx, b, t + at, { type: 'triangle', f0: 230 - i * 15, f1: 200 - i * 15, a: 0.01, peak: 0.7, d: 0.09 }); at += 0.13; }
    return at + 0.05;
  },
  knock: (ctx, out, t) => {
    tone(ctx, out, t, { type: 'triangle', f0: 320, f1: 180, a: 0.002, peak: 0.9, d: 0.09 });
    tone(ctx, out, t, { f0: 140, f1: 95, a: 0.003, peak: 0.6, d: 0.16 });
    return 0.05 + clicks(ctx, out, t + 0.05, 3, 0.12, 1500, 0.35);
  },
  rumble: (ctx, out, t) => {
    const b = filter(ctx, out, 'lowpass', 300, 1.1), am = gain(ctx, b), lfo = ctx.createOscillator(), depth = ctx.createGain();
    am.gain.value = 0.55;
    lfo.frequency.value = 22; depth.gain.value = 0.4; lfo.connect(depth); depth.connect(am.gain);
    const g = tone(ctx, am, t, { type: 'sawtooth', f0: 72, f1: 84, a: 0.3, peak: 0.9, hold: 0.8, d: 0.35, glide: 1.1 });
    lfo.start(t); lfo.stop(t + g.len + 0.05);
    return g.len;
  },
  keen: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 1700, 2.2);
    const w = tone(ctx, b, t, { type: 'triangle', f0: 1250, a: 0.12, peak: 0.6, hold: 0.7, d: 0.15 });
    w.o.frequency.linearRampToValueAtTime(1650, t + 0.5);
    w.o.frequency.linearRampToValueAtTime(1540, t + 0.7);
    w.o.frequency.linearRampToValueAtTime(1720, t + 0.9);
    return w.len;
  },
  shrug: (ctx, out, t) => {
    hiss(ctx, out, t, { f0: 1100, f1: 600, q: 0.9, a: 0.01, peak: 0.85, d: 0.22 });
    tone(ctx, out, t, { f0: 170, f1: 120, a: 0.01, peak: 0.25, d: 0.14 });
    for (let i = 0; i < 3; i++) bell(ctx, out, t + 0.3 + i * 0.06, 3600 + i * 420, { parts: [1, 2.76], amps: [1, 0.3], d: 0.12, peak: 0.4 - i * 0.08 });
    return 0.62;
  },
  whoa: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'bandpass', f0: 1500, q: 1.2, a: 0.01, peak: 0.25, d: 0.08 });
    const b = filter(ctx, out, 'bandpass', 800, 0.9);
    const v = tone(ctx, b, t + 0.06, { type: 'triangle', f0: 300, a: 0.03, peak: 0.9, hold: 0.22, d: 0.2 });
    v.o.frequency.linearRampToValueAtTime(340, t + 0.16);
    v.o.frequency.linearRampToValueAtTime(190, t + 0.5);
    return v.len + 0.06;
  },
  oof: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 900, a: 0.004, peak: 0.6, d: 0.1 });
    const b = filter(ctx, out, 'bandpass', 600, 1.1);
    const v = tone(ctx, b, t + 0.01, { type: 'triangle', f0: 210, f1: 150, a: 0.008, peak: 0.85, d: 0.18 });
    return v.len + 0.01;
  },
  flop: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 320, a: 0.003, peak: 0.8, d: 0.18 });
    tone(ctx, out, t, { f0: 85, f1: 42, a: 0.004, peak: 1, d: 0.3 });
    const at = 0.22;
    tone(ctx, out, t + at, { type: 'triangle', f0: 620, f1: 420, a: 0.002, peak: 0.35, d: 0.06 });
    return at + 0.04 + clicks(ctx, out, t + at + 0.04, 3, 0.12, 1800, 0.35);
  },
  shout: (ctx, out, t) => {
    const b = filter(ctx, out, 'bandpass', 1050, 0.9);
    tone(ctx, b, t, { type: 'triangle', f0: 260, f1: 300, a: 0.015, peak: 0.7, d: 0.1 });
    const v = tone(ctx, b, t + 0.14, { type: 'triangle', f0: 320, a: 0.02, peak: 0.95, hold: 0.16, d: 0.16 });
    v.o.frequency.linearRampToValueAtTime(380, t + 0.24);
    v.o.frequency.linearRampToValueAtTime(300, t + 0.46);
    return v.len + 0.14;
  },
  romp: (ctx, out, t) => {
    woof(ctx, out, t, 900, 700, 0.07, 1700);
    woof(ctx, out, t + 0.12, 430, 320, 0.12, 1000);
    return 0.3 + woof(ctx, out, t + 0.3, 950, 760, 0.07, 1700);
  },
  thud:(ctx, out, t) => {
    tone(ctx, out, t, { f0: 80, f1: 45, a: 0.004, peak: 1, d: 0.28 });
    return hiss(ctx, out, t, { type: 'lowpass', f0: 300, a: 0.004, peak: 0.6, d: 0.15 }).len + 0.15;
  },
  dayEnd: (ctx, out, t) => {
    const notes = [392, 523, 659, 784];
    for (let i = 0; i < notes.length; i++) bell(ctx, out, t + i * 0.22, notes[i], { parts: [1, 2], amps: [0.7, 0.1], d: 1.1, peak: 0.6 });
    return 0.66 + 1.1;
  },
  nailed: (ctx, out, t) => {
    bell(ctx, out, t, 1047, { parts: [1, 2.76], amps: [0.55, 0.12], d: 0.2 });
    bell(ctx, out, t + 0.06, 1319, { parts: [1, 2.76], amps: [0.6, 0.12], d: 0.22 });
    return 0.12 + bell(ctx, out, t + 0.12, 1568, { parts: [1, 2.76], amps: [0.65, 0.14], d: 0.3 });
  },
  pop: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'highpass', f0: 1800, a: 0.001, peak: 0.25, d: 0.015 });
    return tone(ctx, out, t, { f0: 420 + rnd(ctx) * 60, f1: 980, a: 0.003, peak: 0.7, d: 0.07, glide: 0.05 }).len;
  },
  press: (ctx, out, t) => {
    hiss(ctx, out, t, { type: 'lowpass', f0: 1400, a: 0.001, peak: 0.35, d: 0.025 });
    return tone(ctx, out, t, { type: 'triangle', f0: 330, f1: 250, a: 0.002, peak: 0.6, d: 0.05 }).len;
  },
};


function biquad(type, f, q, sr) {
  f = Math.min(f, sr * 0.45);
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lowpass') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
  else if (type === 'highpass') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
  else { b0 = al; b1 = 0; b2 = -al; }
  const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function wobble(rand, rate, sr) {
  let a = rand(), b = rand(), k = 0;
  const step = rate / sr;
  return () => { k += step; if (k >= 1) { k -= 1; a = b; b = rand(); } return a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * k)); };
}
function normal(buf, peak = 0.9) {
  let m = 0;
  for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i]));
  if (m > 0) for (let i = 0; i < buf.length; i++) buf[i] *= peak / m;
  return buf;
}
function talk(sr, rand, seconds, lo, hi, band, busy) {
  const n = Math.floor(sr * seconds), buf = new Float32Array(n), bp = biquad('bandpass', band, 0.8, sr), lp = biquad('lowpass', band * 2, 0.7, sr);
  let ph = 0, f = lo, syl = 0, amp = 0, target = 0;
  for (let i = 0; i < n; i++) {
    if (--syl <= 0) { syl = Math.floor(sr * (0.08 + rand() * 0.16)); target = rand() < busy ? 0.4 + rand() * 0.6 : 0; f = lo + rand() * (hi - lo); }
    amp += (target - amp) * 0.002;
    ph += f / sr; if (ph > 1) ph -= 1;
    const voiced = (ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph) + (rand() - 0.5) * 0.3;
    buf[i] = lp(bp(voiced)) * amp;
  }
  return normal(buf);
}
function song(sr, rand, all) {
  const beat = 0.54, bars = 8, n = Math.floor(sr * beat * 4 * bars), buf = new Float32Array(n), ROOT = [55, 55, 65.4, 49, 55, 55, 73.4, 82.4], RIFF = [0, 0, 3, 0, 5, 3, 0, -2];
  const at = (t, len, f) => { const s = Math.floor(sr * t), m = Math.min(n - s, Math.floor(sr * len)); for (let i = 0; i < m; i++) buf[s + i] += f(i / sr, i); };
  for (let b = 0; b < bars; b++) {
    for (let q = 0; q < 4; q++) {
      const t = (b * 4 + q) * beat, w = 2 * Math.PI * ROOT[b];
      if (q % 2 === 0) at(t, 0.22, s => Math.sin(2 * Math.PI * (46 * s + 1.6 * (1 - Math.exp(-s * 34)))) * Math.exp(-s * 15) * 0.95);
      for (const h of [0, 0.5]) at(t + h * beat, beat * 0.46, s => Math.sin(w * s + 0.6 * Math.sin(w * s)) * Math.min(1, s * 90) * Math.exp(-s * 5) * 0.5);
      if (!all) continue;
      if (q % 2 === 1) at(t, 0.16, s => (rand() * 2 - 1) * Math.exp(-s * 26) * 0.42);
      for (const h of [0, 0.5]) at(t + h * beat, 0.04, s => (rand() * 2 - 1) * Math.exp(-s * 110) * 0.14);
      const f = 4 * ROOT[b] * 2 ** (RIFF[(b % 2) * 4 + q] / 12);
      at(t, beat * 0.9, s => Math.tanh(3 * ((f * s) % 1 - 0.5 + ((1.498 * f * s) % 1) - 0.5)) * Math.min(1, s * 120) * Math.exp(-s * 2.6) * 0.24);
    }
  }
  const lp = biquad('lowpass', all ? 2300 : 170, 0.7, sr), hp = biquad('highpass', all ? 90 : 35, 0.7, sr);
  for (let i = 0; i < n; i++) buf[i] = hp(lp(buf[i]));
  return normal(buf, 0.75);
}
export const BEDS = {
  birds: (sr, rand) => {
    const n = Math.floor(sr * 9), buf = new Float32Array(n);
    let at = Math.floor(sr * 0.2);
    while (at < n - sr * 0.6) {
      const notes = 1 + Math.floor(rand() * 5), f0 = 2600 + rand() * 2400, len = Math.floor(sr * (0.04 + rand() * 0.08)), up = rand() < 0.5;
      for (let k = 0; k < notes; k++) {
        let ph = 0;
        const start = at + k * Math.floor(len * 1.4), amp = 0.3 + rand() * 0.7;
        for (let i = 0; i < len && start + i < n; i++) {
          const x = i / len, f = f0 * (up ? 1 + 0.35 * x : 1.35 - 0.35 * x);
          ph += f / sr;
          buf[start + i] += Math.sin(2 * Math.PI * ph) * Math.sin(Math.PI * x) * amp;
        }
      }
      at += Math.floor(sr * (0.25 + rand() * 1.1));
    }
    return normal(buf, 0.8);
  },
  kids: (sr, rand) => talk(sr, rand, 7, 280, 520, 1400, 0.55),
  tv: (sr, rand) => talk(sr, rand, 6, 120, 260, 900, 0.75),
  washer: (sr, rand) => {
    const n = Math.floor(sr * 4), buf = new Float32Array(n), lp = biquad('lowpass', 300, 0.7, sr), w = wobble(rand, 0.9, sr);
    for (let i = 0; i < n; i++) buf[i] = Math.sin(2 * Math.PI * 50 * i / sr) * 0.25 + lp(rand() * 2 - 1) * (0.4 + 0.8 * w());
    return normal(buf);
  },
  hose: (sr, rand) => {
    const n = Math.floor(sr * 3), buf = new Float32Array(n), hp = biquad('highpass', 1600, 0.6, sr), w = wobble(rand, 6, sr);
    for (let i = 0; i < n; i++) buf[i] = hp(rand() * 2 - 1) * (0.6 + 0.4 * w());
    return normal(buf, 0.7);
  },
  shower: (sr, rand) => {
    const n = Math.floor(sr * 3), buf = new Float32Array(n), bp = biquad('bandpass', 3000, 0.4, sr), w = wobble(rand, 3, sr);
    for (let i = 0; i < n; i++) buf[i] = bp(rand() * 2 - 1) * (0.7 + 0.3 * w());
    return normal(buf, 0.7);
  },
  vacuum: (sr, rand) => {
    const n = Math.floor(sr * 3), buf = new Float32Array(n), bp = biquad('bandpass', 700, 1.2, sr);
    let ph = 0;
    for (let i = 0; i < n; i++) { ph += 118 / sr; if (ph > 1) ph -= 1; buf[i] = (ph - 0.5) * 0.25 + bp(rand() * 2 - 1) * 0.8; }
    const lp = biquad('lowpass', 1500, 0.7, sr);
    for (let i = 0; i < n; i++) buf[i] = lp(buf[i]);
    return normal(buf, 0.7);
  },
  pool: (sr, rand) => {
    const n = Math.floor(sr * 6), buf = new Float32Array(n), lp = biquad('lowpass', 700, 0.7, sr), w = wobble(rand, 1.3, sr);
    for (let i = 0; i < n; i++) { const k = w(); buf[i] = lp(rand() * 2 - 1) * k * k; }
    return normal(buf, 0.8);
  },
  putter: (sr, rand) => {
    const n = Math.floor(sr * 2), buf = new Float32Array(n), lp = biquad('lowpass', 900, 0.8, sr), w = wobble(rand, 2, sr);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const f = 38 * (0.95 + 0.1 * w());
      ph += f / sr; if (ph > 1) ph -= 1;
      const pop = Math.exp(-ph * 7);
      buf[i] = lp((rand() * 2 - 1) * pop * 0.8 + Math.sin(2 * Math.PI * ph * 2) * 0.3 * pop);
    }
    return normal(buf, 0.8);
  },
  sprinkler: (sr, rand) => {
    const n = Math.floor(sr * 4), buf = new Float32Array(n), hp = biquad('highpass', 2500, 0.7, sr), bp = biquad('bandpass', 3000, 3, sr);
    for (let i = 0; i < n; i++) buf[i] = hp(rand() * 2 - 1) * 0.18;
    const tick = at => { for (let i = 0; i < sr * 0.012 && at + i < n; i++) buf[at + i] += bp(rand() * 2 - 1) * Math.exp(-i / (sr * 0.003)) * 1.6; };
    for (let s = 0; s < 3; s += 0.25) tick(Math.floor(sr * s));
    for (let s = 3; s < 3.9; s += 0.05) tick(Math.floor(sr * s));
    return normal(buf, 0.8);
  },
  clippers: (sr, rand) => {
    const n = Math.floor(sr * 5), buf = new Float32Array(n), bp = biquad('bandpass', 2400, 2, sr);
    const snip = at => { for (let i = 0; i < sr * 0.06 && at + i < n; i++) buf[at + i] += bp(rand() * 2 - 1) * Math.exp(-i / (sr * 0.012)); };
    for (const s of [0.3, 0.62, 1.8, 2.1, 2.4, 3.6, 3.95]) snip(Math.floor(sr * s));
    return normal(buf, 0.75);
  },
  breeze: (sr, rand) => {
    const n = Math.floor(sr * 8), buf = new Float32Array(n), lp = biquad('lowpass', 520, 0.7, sr), bp = biquad('bandpass', 2600, 0.8, sr), w = wobble(rand, 0.4, sr), v = wobble(rand, 3, sr);
    for (let i = 0; i < n; i++) { const g = 0.25 + 0.75 * w(); buf[i] = lp(rand() * 2 - 1) * g + bp(rand() * 2 - 1) * g * g * (0.15 + 0.2 * v()); }
    return normal(buf, 0.7);
  },
  chimes: (sr, rand) => {
    const n = Math.floor(sr * 12), buf = new Float32Array(n), notes = [1175, 1319, 1568, 1760, 2093];
    let at = 0.5 + rand();
    while (at < 8.5) {
      const run = 1 + Math.floor(rand() * 4);
      for (let k = 0; k < run; k++) {
        const f = notes[Math.floor(rand() * notes.length)], start = Math.floor(sr * (at + k * (0.1 + rand() * 0.2))), amp = 0.4 + rand() * 0.6;
        const part = (fr, decay, secs, a2) => {
          const w = 2 * Math.PI * fr / sr, cw = Math.cos(w), sw = Math.sin(w), dk = Math.exp(-decay / sr);
          let c = 1, sn = 0, e = 1;
          for (let i = 0; i < sr * secs && start + i < n; i++) {
            buf[start + i] += sn * e * a2 * Math.min(1, i / (sr * 0.0017));
            const nc = c * cw - sn * sw; sn = sn * cw + c * sw; c = nc; e *= dk;
          }
        };
        part(f, 1.8, 2, amp);
        part(f * 2.76, 5.8, 0.5, 0.3 * amp);
      }
      at += 1.5 + rand() * 2.5;
    }
    return normal(buf, 0.6);
  },
  mower: (sr, rand) => {
    const n = Math.floor(sr * 4), buf = new Float32Array(n), lp = biquad('lowpass', 1300, 0.8, sr), bp = biquad('bandpass', 1800, 1.2, sr), w = wobble(rand, 0.7, sr);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      ph += 86 * (0.94 + 0.12 * w()) / sr; if (ph > 1) ph -= 1;
      buf[i] = lp((ph - 0.5) * 1.2 + (rand() * 2 - 1) * 0.15) * (0.75 + 0.25 * w()) + bp(rand() * 2 - 1) * 0.12;
    }
    return normal(buf, 0.7);
  },
  crickets: (sr, rand) => {
    const n = Math.floor(sr * 6), buf = new Float32Array(n);
    for (let c = 0; c < 4; c++) {
      const f = 4300 + rand() * 900, every = 0.55 + rand() * 0.35, amp = 0.35 + rand() * 0.4;
      for (let at = rand() * every; at < 6 - 0.3; at += every) {
        for (let p = 0; p < 4; p++) {
          const start = Math.floor(sr * (at + p * 0.034)), len = Math.floor(sr * 0.022);
          for (let i = 0; i < len && start + i < n; i++) buf[start + i] += Math.sin(2 * Math.PI * f * i / sr) * Math.sin(Math.PI * i / len) * amp;
        }
      }
    }
    return normal(buf, 0.7);
  },
  wind: (sr, rand) => {
    const n = Math.floor(sr * 10), buf = new Float32Array(n), bp = biquad('bandpass', 1100, 0.5, sr), hp = biquad('highpass', 3200, 0.7, sr);
    const lp = biquad('lowpass', 300, 0.7, sr), w = wobble(rand, 0.25, sr), v = wobble(rand, 1.5, sr);
    for (let i = 0; i < n; i++) {
      const g = 0.2 + 0.8 * w();
      buf[i] = bp(rand() * 2 - 1) * g + hp(rand() * 2 - 1) * g * g * (0.3 + 0.4 * v()) + lp(rand() * 2 - 1) * 0.3;
    }
    return normal(buf, 0.7);
  },
  rain: (sr, rand) => {
    const n = Math.floor(sr * 6), buf = new Float32Array(n), hp = biquad('highpass', 1800, 0.6, sr), lp = biquad('lowpass', 5200, 0.7, sr);
    const bp = biquad('bandpass', 2600, 2.2, sr), w = wobble(rand, 0.3, sr);
    for (let i = 0; i < n; i++) buf[i] = lp(hp(rand() * 2 - 1)) * (0.5 + 0.2 * w());
    for (let k = 0; k < 6 * 60; k++) {
      const at = Math.floor(rand() * n), amp = 0.3 + rand() * 0.7, len = Math.floor(sr * 0.006);
      for (let i = 0; i < len && at + i < n; i++) buf[at + i] += bp(rand() * 2 - 1) * Math.exp(-i / (sr * 0.0015)) * amp;
    }
    return normal(buf, 0.6);
  },
  traffic: (sr, rand) => {
    const n = Math.floor(sr * 10), buf = new Float32Array(n), lp = biquad('lowpass', 400, 0.7, sr), bp = biquad('bandpass', 900, 0.6, sr), w = wobble(rand, 0.15, sr);
    for (let i = 0; i < n; i++) { const g = 0.55 + 0.45 * w(); buf[i] = lp(rand() * 2 - 1) * g + bp(rand() * 2 - 1) * g * 0.25; }
    return normal(buf, 0.7);
  },
  snore: (sr, rand) => {
    const n = Math.floor(sr * 3.2), buf = new Float32Array(n), lp = biquad('lowpass', 420, 0.8, sr), bp = biquad('bandpass', 1200, 0.7, sr);
    for (let i = 0; i < n; i++) {
      const s = i / sr, inn = s < 1.1 ? Math.sin(Math.PI * s / 1.1) : 0, out = s > 1.5 && s < 2.6 ? Math.sin(Math.PI * (s - 1.5) / 1.1) : 0;
      const flutter = 0.6 + 0.4 * Math.sin(2 * Math.PI * 24 * s);
      buf[i] = lp(rand() * 2 - 1) * inn * flutter * 1.4 + bp(rand() * 2 - 1) * out * 0.35;
    }
    return normal(buf, 0.8);
  },
  fridgeHum: (sr, rand) => {
    const n = Math.floor(sr * 4.3), buf = new Float32Array(n), lp = biquad('lowpass', 420, 0.7, sr), w = wobble(rand, 0.6, sr);
    for (let i = 0; i < n; i++) {
      const s = 2 * Math.PI * 100 * i / sr, k = 0.85 + 0.15 * w();
      buf[i] = (Math.sin(s) * 0.5 + Math.sin(2 * s) * 0.35 + Math.sin(3 * s) * 0.2) * k + lp(rand() * 2 - 1) * 0.35;
    }
    return normal(buf, 0.7);
  },
  clock: (sr, rand) => {
    const n = Math.floor(sr * (2 + XFADE)), buf = new Float32Array(n);
    const click = (at, f, amp) => {
      const bp = biquad('bandpass', f, 4, sr), start = Math.floor(sr * at);
      for (let i = 0; i < sr * 0.03 && start + i < n; i++) buf[start + i] += bp(rand() * 2 - 1) * Math.exp(-i / (sr * 0.004)) * amp;
    };
    click(0.1, 3200, 1); click(1.1, 2300, 0.8); click(2.1, 3200, 1);
    return normal(buf, 0.8);
  },
  radio: (sr, rand) => {
    const n = Math.floor(sr * 12), buf = new Float32Array(n), scale = [262, 294, 330, 392, 440, 523, 587];
    const pluck = (at, f, len, amp) => {
      const start = Math.floor(sr * at), w = 2 * Math.PI * f / sr;
      for (let i = 0; i < sr * len && start + i < n; i++) {
        const e = Math.exp(-i / (sr * len * 0.35)) * Math.min(1, i / (sr * 0.005));
        buf[start + i] += (Math.sin(w * i) + 0.3 * Math.sin(2 * w * i)) * e * amp;
      }
    };
    const beat = 0.42;
    for (let b = 0; b * beat < 12; b++) {
      const t = b * beat;
      if (t > 6.3 && t < 10.3) continue;
      pluck(t, scale[[0, 2, 4, 3, 1, 4, 5, 2][b % 8]], beat * 0.9, 0.6);
      if (b % 2 === 0) pluck(t, [131, 110, 98, 131][(b >> 2) % 4], beat * 1.8, 0.5);
    }
    const words = talk(sr, rand, 4, 150, 260, 1000, 0.7);
    for (let i = 0; i < words.length; i++) { const j = Math.floor(sr * 6.4) + i; if (j < n) buf[j] += words[i] * 0.9; }
    const hp = biquad('highpass', 350, 0.7, sr), lp = biquad('lowpass', 2600, 0.7, sr);
    for (let i = 0; i < n; i++) buf[i] = lp(hp(buf[i]));
    return normal(buf, 0.7);
  },
  farKids: (sr, rand) => {
    const n = Math.floor(sr * 10), buf = talk(sr, rand, 10, 300, 600, 1300, 0.4), lp = biquad('lowpass', 1500, 0.7, sr);
    for (let i = 0; i < n; i++) buf[i] *= 0.6;
    for (let k = 0; k < 6; k++) {
      const start = Math.floor(sr * (0.5 + k * 1.5 + rand() * 0.8)), len = Math.floor(sr * (0.3 + rand() * 0.3)), f0 = 480 + rand() * 260;
      let ph = 0;
      for (let i = 0; i < len && start + i < n; i++) {
        const x = i / len;
        ph += f0 * (1 + 0.6 * Math.sin(Math.PI * x)) / sr; if (ph > 1) ph -= 1;
        buf[start + i] += (ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph) * Math.sin(Math.PI * x) * (0.5 + rand() * 0.4);
      }
    }
    for (let i = 0; i < n; i++) buf[i] = lp(buf[i]);
    return normal(buf, 0.7);
  },
  farCar: (sr, rand) => {
    const n = Math.floor(sr * 5), buf = new Float32Array(n), lp = biquad('lowpass', 420, 0.8, sr), tyre = biquad('bandpass', 700, 0.6, sr), w = wobble(rand, 1.3, sr);
    let ph = 0;
    for (let i = 0; i < n; i++) { ph += (34 + 5 * w()) / sr; if (ph > 1) ph -= 1; buf[i] = lp((ph < 0.35 ? 1 : -0.5) + 0.4 * Math.sin(2 * Math.PI * ph * 3)) * 0.8 + tyre(rand() * 2 - 1) * 0.35; }
    return normal(buf, 0.7);
  },
  farThud: (sr, rand) => song(sr, rand, false), farTune: (sr, rand) => song(sr, rand, true),
  cicadas: (sr, rand) => {
    const n = Math.floor(sr * 8), buf = new Float32Array(n), a = biquad('bandpass', 4600, 3, sr), b = biquad('bandpass', 6200, 4, sr);
    const w = wobble(rand, 0.25, sr), v = wobble(rand, 0.4, sr);
    for (let i = 0; i < n; i++) {
      const s = i / sr, p1 = Math.sin(2 * Math.PI * 47 * s), p2 = Math.sin(2 * Math.PI * 61 * s);
      buf[i] = a(rand() * 2 - 1) * p1 * p1 * (0.35 + 0.65 * w()) + b(rand() * 2 - 1) * p2 * p2 * (0.25 + 0.75 * v()) * 0.7;
    }
    return normal(buf, 0.7);
  },
};
const XFADE = 0.3;
const SWAP = 1;


function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rnd(ctx) { return ctx.__rand(); }

function defaultStore() { try { return globalThis.localStorage; } catch { return null; } }

function defaultLoad() {
  const f = globalThis.fetch;
  if (!f) return null;
  return url => f(url).then(r => { if (!r.ok) throw new Error(url + ': ' + r.status); return r.arrayBuffer(); });
}

export const MUSIC = 'music/background.m4a';
const defaultMusic = () => (typeof globalThis.Audio === 'function' ? src => new globalThis.Audio(src) : null);

export function createSound({ Ctx = globalThis.AudioContext || globalThis.webkitAudioContext, store = defaultStore(), setTimer = (fn, ms) => setTimeout(fn, ms), load = defaultLoad(), music = defaultMusic(), keep = false } = {}) {
  let muted = false;
  try { muted = !!store && store.getItem(KEY) === '1'; } catch { muted = false; }
  const voices = [];
  for (let i = 0; i < S.voices; i++) voices.push({ name: '', level: 0, end: 0, at: 0, g: null });
  const beds = {};
  for (const name in BEDS) beds[name] = { g: null, pan: null, src: null, buf: null, level: 0, p: 0, offAt: 0 };
  const recs = {};
  for (const name in RECORDINGS) recs[name] = { bufs: [], gains: [], last: -1, pick: { buf: null, gain: 1 } };
  return { Ctx, store, setTimer, load, keep, ctx: null, master: null, muted, hidden: false, voices, beds, recs, files: new Map(),
    rand: rng(0x5eed), made: 0, listening: null, makeMusic: music, music: null, musicGain: null, musicK: 1, muffle: null, muffleK: 0 };
}

export function unlock(snd) {
  if (!snd.Ctx) return false;
  const again = stopped(snd);
  if (!snd.ctx) {
    let ctx;
    try { ctx = new snd.Ctx(); } catch { snd.Ctx = null; return false; }
    snd.made++;
    ctx.__rand = snd.rand;
    const n = Math.floor(ctx.sampleRate * NOISE_SECONDS), buf = ctx.createBuffer(1, n, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = snd.rand() * 2 - 1;
    ctx.__noise = buf;
    const limit = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
    if (limit) {
      limit.threshold.value = -12; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.25;
      limit.connect(ctx.destination);
    }
    snd.master = ctx.createGain();
    snd.master.gain.value = 0;
    snd.master.connect(limit || ctx.destination);
    snd.muffle = ctx.createBiquadFilter();
    snd.muffle.type = 'lowpass'; snd.muffle.frequency.value = cutoff(snd.muffleK); snd.muffle.Q.value = S.muffle.q;
    snd.muffle.connect(snd.master);
    snd.ctx = ctx;
    ctx.onstatechange = () => stateChanged(snd);
    level(snd);
    warm(snd);
    loadTakes(snd);
    startMusic(snd);
  }
  if (snd.ctx.state !== 'running' && snd.ctx.state !== 'closed' && !snd.hidden) {
    try { const p = snd.ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch {  }
  }
  if (again) playMusic(snd);
  return true;
}
const running = snd => !!snd.ctx && snd.ctx.state === 'running';
const stopped = snd => !!snd.music && !!snd.music.paused && !snd.muted && !snd.hidden;

function startMusic(snd) {
  if (!snd.makeMusic || snd.music) return;
  let el = null;
  try { el = snd.makeMusic(MUSIC); } catch { el = null; }
  if (!el) return;
  el.loop = true;
  if ('preload' in el) el.preload = 'auto';
  try {
    const g = snd.ctx.createGain();
    g.gain.value = S.music * snd.musicK;
    const lp = snd.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = snd.musicHz || MUSIC_OPEN; lp.Q.value = MUSIC_Q;
    snd.ctx.createMediaElementSource(el).connect(lp);
    lp.connect(g);
    g.connect(snd.master);
    snd.musicGain = g; snd.musicLow = lp;
  } catch { return; }
  el.onerror = () => { snd.music = null; };
  el.onpause = () => stateChanged(snd);
  snd.music = el;
  playMusic(snd);
}
function playMusic(snd) {
  const el = snd.music;
  if (!el) return;
  if (snd.muted || snd.hidden) { el.pause(); return; }
  try { const p = el.play(); if (p && p.catch) p.catch(() => stateChanged(snd)); } catch {  }
}

export function setMusic(snd, k, hz = null) {
  if (hz > 0) musicTone(snd, hz);
  const to = Math.round(Math.max(0, Math.min(1, k)) * 100) / 100;
  if (to === snd.musicK) return;
  snd.musicK = to;
  const g = snd.musicGain && snd.musicGain.gain;
  if (!g || !snd.ctx) return;
  const now = snd.ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(S.music * to, now + MUSIC_EASE);
}
const MUSIC_EASE = 0.4;
const MUSIC_OPEN = 20000, MUSIC_Q = 0.5;
function musicTone(snd, hz) {
  const to = Math.min(MUSIC_OPEN, Math.max(200, hz));
  if (snd.musicHz && Math.abs(to - snd.musicHz) < snd.musicHz * 0.02) return;
  snd.musicHz = to;
  const f = snd.musicLow && snd.musicLow.frequency;
  if (!f || !snd.ctx) return;
  const now = snd.ctx.currentTime;
  f.cancelScheduledValues(now);
  f.setValueAtTime(f.value, now);
  f.linearRampToValueAtTime(to, now + MUSIC_EASE * 3);
}

export function setMuffle(snd, k) {
  const to = Math.round(Math.max(0, Math.min(1, k)) * 50) / 50;
  if (to === snd.muffleK) return;
  snd.muffleK = to;
  if (!snd.muffle || !snd.ctx) return;
  snd.muffle.frequency.setTargetAtTime(cutoff(to), snd.ctx.currentTime, S.muffle.ease / 3);
}
const cutoff = k => S.muffle.open * Math.pow(S.muffle.shut / S.muffle.open, k);
const MUFFLED = new Set(S.muffle.beds);

function level(snd) {
  playMusic(snd);
  const g = snd.master && snd.master.gain;
  if (!g) return;
  const now = snd.ctx.currentTime, to = snd.muted || snd.hidden ? 0 : S.master;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(to, now + Math.max(0.15, S.fade));
}

export function muted(snd) { return snd.muted; }
export function setMuted(snd, on) {
  snd.muted = !!on;
  try { if (snd.store) snd.store.setItem(KEY, snd.muted ? '1' : '0'); } catch {  }
  level(snd);
  return snd.muted;
}

export function hide(snd, hidden) {
  snd.hidden = !!hidden;
  if (!snd.ctx) return;
  level(snd);
  const ctx = snd.ctx;
  if (snd.hidden) {
    snd.setTimer(() => {
      if (!snd.hidden) return;
      for (const name in snd.beds) stopBed(snd.beds[name]);
      try { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch {  }
    }, Math.max(0.15, S.fade) * 1000 + 60);
  } else {
    try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch {  }
  }
}

export function listen(snd, target = globalThis.window, doc = globalThis.document, gate = () => true) {
  if (snd.listening || !target) return;
  const kinds = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  let armed = false;
  const on = () => { if (!gate()) return; unlock(snd); if (running(snd) && !stopped(snd)) disarm(); };
  const arm = () => { if (armed) return; armed = true; for (const k of kinds) target.addEventListener(k, on, true); };
  const disarm = () => { if (!armed) return; armed = false; for (const k of kinds) target.removeEventListener(k, on, true); };
  snd.arm = arm; snd.disarm = disarm;
  arm();
  if (doc) doc.addEventListener('visibilitychange', () => hide(snd, doc.hidden));
  snd.listening = on;
}
function stateChanged(snd) {
  if (!snd.arm) return;
  if (running(snd) && !stopped(snd)) snd.disarm(); else snd.arm();
}

function audibleBeds(snd) {
  let n = 0;
  for (const name in snd.beds) if (snd.beds[name].level > 0.02) n++;
  return n;
}

export function play(snd, name, g = 1, pan = 0, use = null) {
  const ctx = snd.ctx, recipe = RECIPES[name];
  if ((!recipe && !(use && use.buf)) || !running(snd) || snd.muted || snd.hidden || !(g > 0)) return false;
  const now = ctx.currentTime, room = Math.max(1, S.voices - audibleBeds(snd)), yields = S.yield.includes(name);
  let free = null, busy = 0, weakest = null, wy = false;
  for (let i = 0; i < snd.voices.length; i++) {
    const v = snd.voices[i];
    if (v.end <= now) { if (!free) free = v; continue; }
    busy++;
    const y = S.yield.includes(v.name);
    if (!weakest || (y && !wy) || (y === wy && (v.level < weakest.level || (v.level === weakest.level && v.at < weakest.at)))) { weakest = v; wy = y; }
  }
  if (busy >= room || !free) {
    if (!weakest || (yields && !wy) || (yields === wy && weakest.level >= g)) return false;
    fadeOut(weakest.g, now);
    weakest.end = now;
    free = weakest;
  }
  const out = ctx.createGain();
  out.gain.value = g;
  let dest = snd.master;
  if (pan && ctx.createStereoPanner && name !== 'car') {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(dest); dest = p;
  }
  out.connect(dest);
  let len = 0.5;
  const rec = use === 'code' ? null : use && use.buf ? use : take(snd, name);
  try {
    if (rec) { out.gain.value = g * rec.gain; len = sample(snd, out, now + 0.005, rec.buf); }
    else len = recipe(ctx, out, now + 0.005, pan) || 0.5;
  } catch { return false; }
  free.name = name; free.level = g; free.at = now; free.end = now + len + 0.1; free.g = out;
  return true;
}


function take(snd, name) {
  const r = snd.recs[name];
  if (!r || !r.bufs.length) return null;
  const n = r.bufs.length;
  let i = Math.floor(snd.rand() * n);
  if (n > 1 && i === r.last) i = (i + 1) % n;
  r.last = i; r.pick.buf = r.bufs[i]; r.pick.gain = r.gains[i];
  return r.pick;
}
function sample(snd, out, t, buf) {
  const s = snd.ctx.createBufferSource(), rate = 1 + (snd.rand() * 2 - 1) * VARY;
  s.buffer = buf;
  if (s.playbackRate) s.playbackRate.value = rate;
  s.connect(out);
  s.start(t);
  return buf.duration / rate;
}
function decode(ctx, data) {
  return new Promise((ok, fail) => {
    const p = ctx.decodeAudioData(data, ok, fail);
    if (p && p.then) p.then(ok, fail);
  });
}
export function loadRecording(snd, file) {
  if (!snd.ctx || !snd.load || !snd.ctx.decodeAudioData) return Promise.resolve(null);
  let p = snd.files.get(file);
  if (!p) {
    const ctx = snd.ctx;
    p = Promise.resolve().then(() => snd.load(DIR + file)).then(data => decode(ctx, data)).catch(() => null);
    snd.files.set(file, p);
  }
  return p;
}
export function recorded(snd, name) { return snd.recs[name] ? snd.recs[name].bufs.length : 0; }
function loadTakes(snd) {
  const list = [];
  for (const name in RECORDINGS) for (const t of RECORDINGS[name].takes) list.push([name, t[0], t[1]]);
  const next = () => {
    if (!list.length) return;
    const [name, file, gain] = list.shift();
    loadRecording(snd, file).then(buf => {
      try { if (buf) took(snd, name, file, buf, gain); }
      catch {  }
      finally { snd.setTimer(next, 30); }
    });
  };
  snd.setTimer(next, 600);
}
function took(snd, name, file, buf, gain) {
  const r = snd.recs[name], b = snd.beds[name];
  if (!b || r.bufs.length) { r.bufs.push(buf); r.gains.push(gain); return; }
  const loop = bedBuffer(snd, name, buf, gain);
  r.bufs.push(loop); r.gains.push(1);
  if (!snd.keep) snd.files.delete(file);
  if (b.src) swapBed(snd, b, loop);
  b.buf = loop;
}
function swapBed(snd, b, buf) {
  const ctx = snd.ctx, now = ctx.currentTime, old = b.src, down = ctx.createGain(), up = ctx.createGain();
  down.connect(b.g); up.connect(b.g);
  down.gain.setValueAtTime(1, now); down.gain.linearRampToValueAtTime(0, now + SWAP);
  up.gain.setValueAtTime(0, now); up.gain.linearRampToValueAtTime(1, now + SWAP);
  old.disconnect(); old.connect(down);
  try { old.stop(now + SWAP + 0.05); } catch {  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  src.connect(up);
  src.start(now, snd.rand() * buf.duration * 0.9);
  b.src = src;
}
function fadeOut(g, now) {
  if (!g) return;
  g.gain.cancelScheduledValues(now);
  g.gain.setValueAtTime(g.gain.value, now);
  g.gain.linearRampToValueAtTime(0, now + 0.15);
}
export function sounding(snd) {
  if (!snd.ctx) return 0;
  let n = 0;
  for (const v of snd.voices) if (v.end > snd.ctx.currentTime) n++;
  return n;
}

export function setBeds(snd, levels) {
  const ctx = snd.ctx;
  if (!ctx || !running(snd)) return;
  const now = ctx.currentTime, tau = Math.max(0.15, S.fade) / 3;
  for (const name in snd.beds) {
    const b = snd.beds[name], want = levels[name], to = snd.muted || snd.hidden || !want ? 0 : Math.round(want.level * 100) / 100;
    if (to > 0 && !b.src) startBed(snd, b, name, now);
    if (b.src && Math.abs(to - b.level) >= 0.01) {
      b.g.gain.setTargetAtTime(to, now, tau);
      b.level = to;
      if (to === 0) b.offAt = now + tau * 8;
    }
    if (b.src && want && b.pan) {
      const p = Math.round(want.pan * 20) / 20;
      if (p !== b.p) { b.pan.pan.setTargetAtTime(p, now, tau); b.p = p; }
    }
    if (b.src && b.level === 0 && now >= b.offAt) stopBed(b);
  }
}
function startBed(snd, b, name, now) {
  const ctx = snd.ctx;
  if (!b.g) {
    b.g = ctx.createGain(); b.g.gain.value = 0;
    const to = MUFFLED.has(name) && snd.muffle ? snd.muffle : snd.master;
    if (ctx.createStereoPanner) { b.pan = ctx.createStereoPanner(); b.g.connect(b.pan); b.pan.connect(to); }
    else b.g.connect(to);
  }
  if (!b.buf) b.buf = bedBuffer(snd, name);
  b.g.gain.cancelScheduledValues(now);
  b.g.gain.setValueAtTime(0, now);
  b.level = 0;
  const src = ctx.createBufferSource();
  src.buffer = b.buf; src.loop = true;
  src.connect(b.g);
  src.start(now, snd.rand() * b.buf.duration * 0.9);
  b.src = src;
}
function stopBed(b) {
  if (!b.src) return;
  try { b.src.stop(); } catch {  }
  try { b.src.disconnect(); } catch {  }
  b.src = null; b.level = 0;
  if (b.g) { try { b.g.gain.cancelScheduledValues(0); b.g.gain.value = 0; } catch {  } }
}
function bedBuffer(snd, name, rec = null, k0 = 1) {
  const ctx = snd.ctx, sr = ctx.sampleRate, raw = rec ? rec.getChannelData(0) : BEDS[name](sr, snd.rand);
  const x = Math.min(Math.floor(sr * XFADE), Math.floor(raw.length / 3)), n = raw.length - x;
  const buf = ctx.createBuffer(1, n, sr), data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = raw[i] * k0;
  for (let i = 0; i < x; i++) { const k = i / x; data[i] = (raw[i] * k + raw[n + i] * (1 - k)) * k0; }
  return buf;
}
export function warm(snd) {
  const names = Object.keys(BEDS);
  const one = () => {
    if (!snd.ctx || !names.length) return;
    const name = names.shift(), b = snd.beds[name];
    if (!b.buf) b.buf = bedBuffer(snd, name);
    snd.setTimer(one, 120);
  };
  snd.setTimer(one, 400);
}
