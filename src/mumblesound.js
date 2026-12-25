import { TUNE } from './tune.js?v=49f6089';

const M = TUNE.sound.mumble;

const V = [[600, 1180], [480, 1330], [700, 1140], [470, 880], [520, 1650], [350, 830]];
const FROM = [[260, 950], [270, 1500], [300, 650], [290, 1900]];
const F3 = 2450, SILENT = 0;

function wave(ctx, tilt) {
  const kept = ctx.__mumbles || (ctx.__mumbles = new Map());
  let w = kept.get(tilt);
  if (!w) {
    const n = 40, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = Math.pow(i, -tilt);
    kept.set(tilt, w = ctx.createPeriodicWave(re, im));
  }
  return w;
}
function breath(ctx) {
  if (ctx.__noise) return ctx.__noise;
  const n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let s = 1;
  for (let i = 0; i < n; i++) { s = Math.imul(s, 48271) & 0x7fffffff; d[i] = s / 0x40000000 - 1; }
  return ctx.__noise = buf;
}

export function makeMumble(ctx, out, t, plan, who, cut = M.dull[0]) {
  const nodes = [], add = n => { nodes.push(n); return n; };
  const gain = (to, v) => { const g = add(ctx.createGain()); g.gain.value = v; g.connect(to); return g; };
  const band = (to, type, f, q) => { const b = add(ctx.createBiquadFilter()); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const S = who.size, lp = band(out, 'lowpass', cut, 0.5), lips = gain(lp, SILENT);
  const f1 = band(gain(lips, 1.3 * who.even), 'bandpass', FROM[0][0] * S, 3), f2 = band(gain(lips, 1.9 * who.even), 'bandpass', FROM[0][1] * S, 4.5);
  const f3 = band(gain(lips, 1.1 * who.even), 'bandpass', F3 * S, 5), chest = band(gain(lips, 0.12 * who.even), 'bandpass', Math.max(180, who.hz * 1.2), 0.8);
  const src = add(ctx.createOscillator());
  src.setPeriodicWave(wave(ctx, who.tilt));
  for (const f of [f1, f2, f3, chest]) src.connect(f);
  const air = add(ctx.createBufferSource());
  air.buffer = breath(ctx); air.loop = true;
  const puff = gain(f2, who.air * 1.6);
  air.connect(puff); puff.connect(f3); puff.connect(f1);
  const sway = gain(src.detune, who.wobble * 69), slow = band(sway, 'lowpass', 9, 0.5);
  air.connect(slow);

  const g = lips.gain, p = src.frequency, syl = plan.syl;
  p.setValueAtTime(syl[0].f0, t);
  g.setValueAtTime(SILENT, t);
  let open = 0;
  for (let i = 0; i < syl.length; i++) {
    const a = syl[i], next = syl[i + 1], at = t + a.t, end = at + a.d, run = !!next && next.t - (a.t + a.d) < 0.01;
    const rise = Math.min(a.d * 0.4, 0.07 - 0.035 * a.hard), fall = Math.min(a.d * 0.45, a.end === '…' ? 0.16 : a.end ? 0.1 : 0.06);
    const shut = run ? 0.16 * a.amp : SILENT, from = FROM[a.from], v = V[a.v];
    g.setValueAtTime(open, at);
    g.linearRampToValueAtTime(a.amp, at + rise);
    g.linearRampToValueAtTime(a.amp * 0.86, end - fall);
    g.linearRampToValueAtTime(shut, end);
    open = shut;
    if (i) p.linearRampToValueAtTime(a.f0, at + rise);
    p.linearRampToValueAtTime(a.f1, end);
    const glide = Math.min(a.d * 0.5, 0.085);
    for (const [f, k] of [[f1, 0], [f2, 1]]) {
      if (i) f.frequency.linearRampToValueAtTime(from[k] * S, at); else f.frequency.setValueAtTime(from[k] * S, t);
      f.frequency.linearRampToValueAtTime(v[k] * S, at + glide);
      f.frequency.linearRampToValueAtTime((v[k] * 0.85 + from[k] * 0.15) * S, Math.max(at + glide + 0.005, end - 0.03));
    }
  }
  const last = syl[syl.length - 1], end = t + last.t + last.d + 0.03;
  let joined = nodes.length;
  src.onended = () => { for (const n of nodes) n.disconnect(); joined = 0; };
  const stop = at => { for (const s of [src, air]) { try { s.stop(at); } catch {  } } };
  src.start(t); air.start(t, 0.3 + (who.hz % 1.3));
  stop(end);
  return { end, stop, nodes, left: () => joined };
}

export const createMouth = snd => ({ snd, now: null, duck: 1 });

const heard = snd => !!snd.ctx && snd.ctx.state === 'running' && !snd.muted && !snd.hidden;

export function say(mouth, plan, who, gain, pan = 0, cut = M.dull[0]) {
  const snd = mouth.snd, ctx = snd.ctx;
  hush(mouth);
  if (!heard(snd) || !(gain > 0) || !plan.n) return false;
  const out = ctx.createGain(), extra = [out];
  out.gain.value = gain * mouth.duck;
  let to = snd.master;
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(to); to = p; extra.push(p);
  }
  out.connect(to);
  const v = makeMumble(ctx, out, ctx.currentTime + 0.01, plan, who, cut);
  v.nodes.push(...extra);
  mouth.now = { ...v, out, gain };
  return true;
}

export function hush(mouth) {
  const v = mouth.now;
  if (!v) return;
  mouth.now = null;
  const ctx = mouth.snd.ctx, now = ctx.currentTime, g = v.out.gain;
  if (now >= v.end) return;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(0, now + M.fade);
  v.stop(now + M.fade + 0.02);
}

export function mumble(mouth, V) {
  const was = mouth.duck;
  mouth.duck = V.duck;
  if (V.fresh) { say(mouth, V.plan, V.who, V.gain, V.pan, V.cut); return; }
  if (!mouth.now) return;
  if (!mouth.now.left()) mouth.now = null;
  else if (!V.on) hush(mouth);
  else if (V.duck !== was) mouth.now.out.gain.setTargetAtTime(mouth.now.gain * V.duck, mouth.snd.ctx.currentTime, 0.04);
}
