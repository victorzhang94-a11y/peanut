import { TUNE } from './tune.js?v=49f6089';

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (h, [a, b]) => { const t = Math.min(1, Math.max(0, (h - a) / (b - a))); return t * t * (3 - 2 * t); };
const luma = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

let KEYS = null, FROM = null;
function keys() {
  if (FROM !== TUNE.light.keys) {
    FROM = TUNE.light.keys;
    KEYS = FROM.map(([h, sc, sp, sky, gr, hp, bg, hz]) => ({ h, sunColour: rgb(sc), sunPower: sp, sky: rgb(sky), ground: rgb(gr),
      hemiPower: hp, background: rgb(bg), haze: rgb(hz) }));
  }
  return KEYS;
}

export function skyAt(hour, weather = null) {
  const L = TUNE.light, K = keys();
  const h = Math.min(K[K.length - 1].h, Math.max(K[0].h, hour));
  let i = 0;
  while (i < K.length - 2 && h > K[i + 1].h) i++;
  const a = K[i], b = K[i + 1], t = (h - a.h) / (b.h - a.h);
  const u = Math.min(1, Math.max(0, (hour - L.rise) / (L.set - L.rise))), phi = Math.PI * u;
  const e = Math.max(L.low, L.high * Math.sin(Math.PI * u)) * Math.PI / 180;
  const sun = [Math.cos(e) * Math.cos(phi), Math.sin(e), Math.cos(e) * Math.sin(phi)];
  const s = {
    sun, sunColour: mix(a.sunColour, b.sunColour, t), sunPower: lerp(a.sunPower, b.sunPower, t),
    sky: mix(a.sky, b.sky, t), ground: mix(a.ground, b.ground, t), hemiPower: lerp(a.hemiPower, b.hemiPower, t),
    background: mix(a.background, b.background, t), haze: mix(a.haze, b.haze, t),
    glow: ramp(hour, L.glow), street: ramp(hour, L.street),
  };
  return weather ? weathered(s, weather) : s;
}

const TINTS = new Map();
const tint = hex => { if (!TINTS.has(hex)) TINTS.set(hex, rgb(hex)); return TINTS.get(hex); };
function weathered(s, { sky, hot, rain = 0 }) {
  const D = TUNE.daily.light, W = D[sky];
  if (W) {
    const to = tint(W.tint);
    s.sunPower *= W.sun; s.hemiPower *= W.hemi;
    s.background = mix(s.background, to, W.mix); s.haze = mix(s.haze, to, W.mix); s.sky = mix(s.sky, to, W.mix);
  }
  if (hot) {
    s.sunPower *= D.hot.sun;
    s.sunColour = mix(s.sunColour, tint(D.hot.tint), D.hot.mix);
  }
  if (rain > 0) {
    const R = TUNE.shower.sky, to = tint(R.tint), k = Math.min(1, rain);
    s.sunPower *= 1 - (1 - R.sun) * k; s.hemiPower *= 1 + (R.hemi - 1) * k;
    s.background = mix(s.background, to, R.mix * k); s.haze = mix(s.haze, to, R.mix * k); s.sky = mix(s.sky, to, R.mix * k);
  }
  return s;
}

export function groundLight(s) {
  return s.sunPower * Math.max(0, s.sun[1]) * luma(s.sunColour) + s.hemiPower * luma(s.sky);
}
