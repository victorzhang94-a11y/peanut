import { TUNE } from './tune.js?v=dc17f8a';

const M = TUNE.sound.mumble;

export const VOICES = {
  man: { size: 1, tilt: 1.05, air: 0.1, lilt: 1, wobble: 14, even: 0.76 },
  woman: { size: 1.15, tilt: 1.12, air: 0.13, lilt: 1.15, wobble: 13, even: 0.53 },
  kid: { size: 1.3, tilt: 1.25, air: 0.12, lilt: 1.45, wobble: 18, even: 0.41 },
  old: { size: 0.97, tilt: 1.12, air: 0.2, lilt: 0.85, wobble: 26, even: 0.69 },
};
export const PEOPLE = {
  victor: ['man', 114, 5.6], emily: ['woman', 198, 5.8],
  walker1: ['old', 106, 4.9], walker2: ['woman', 212, 5.9], walker3: ['man', 126, 5.4], dogWalker: ['man', 104, 5.2], dogOwner: ['woman', 188, 5.5],
  jogger: ['man', 134, 6.2], cyclist: ['man', 122, 6], retiree: ['old', 92, 4.1], parent: ['man', 100, 5.1], parent2: ['woman', 204, 5.4],
  minder: ['woman', 176, 4.9], picnicMum: ['woman', 194, 5.3], picnicDad: ['man', 110, 5.5],
  kid: ['kid', 292, 6.6], kid2: ['kid', 306, 7], kid3: ['kid', 326, 6.8], kid4: ['kid', 280, 6.3], kid5: ['kid', 298, 6.4], kid6: ['kid', 334, 7.1],
  playkid1: ['kid', 314, 6.5], playkid2: ['kid', 342, 6.7], picnicKid: ['kid', 320, 6.2],
  wilson: ['man', 118, 5], mum: ['woman', 180, 4.7], sho: ['man', 130, 5.8], abby: ['woman', 218, 6.1], lina: ['woman', 206, 5.6],
  gown: ['man', 96, 4.4], boss1: ['man', 97, 4.5], boss2: ['man', 99, 4.8], boss3: ['man', 101, 5.2], boss4: ['man', 95, 4.2],
  goon1: ['man', 128, 5], goon2: ['man', 146, 5.8], goon3: ['man', 94, 4.3],
  handyman: ['man', 132, 8.6], darren: ['man', 120, 5.7], shouter: ['woman', 224, 6.4], officer: ['man', 116, 4.7], mateA: ['man', 142, 6.1], mateB: ['woman', 208, 6.2], mateC: ['man', 109, 4.6], mateD: ['man', 154, 6.6],
  tradie: ['man', 98, 4.8], courier: ['man', 124, 6.3], postie: ['man', 108, 5.9], gardener: ['old', 112, 4.5],
};

const NO_DOGS = p => p.kind !== 'dog';
export function lineOf(game, said = null) {
  const L = game.talk || (said && said.by !== 'text' ? said : null);
  return L && L.p && L.p !== game.dog && NO_DOGS(L.p) && wordsOf(L) ? L : null;
}
export const wordsOf = L => L.line || L.text || '';

function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const known = new Map();
export function voiceOf(game, p) {
  const id = p === game.owner ? game.who || 'victor' : p.look || p.id || 'someone';
  let v = known.get(id);
  if (!v) {
    const [kind, hz, rate] = PEOPLE[id] || stranger(id, p.kind);
    known.set(id, v = { id, kind, hz, rate, ...VOICES[kind] });
  }
  return v;
}
function stranger(id, kind) {
  const r = rng(hash(id));
  if (kind === 'kid') return ['kid', 280 + 60 * r(), 6.2 + 0.8 * r()];
  return r() < 0.5 ? ['man', 100 + 34 * r(), 5 + r()] : ['woman', 178 + 40 * r(), 5 + r()];
}

const PIECE = /[A-Za-z0-9À-ɏ'’]+|[㐀-鿿豈-﫿]|\.{2,}|…+|[.!?,;:。！？，、；：]/g;
const CJK = /^[㐀-鿿豈-﫿]/, WORD = /^[A-Za-z0-9À-ɏ'’]/;
const STOP = { '.': '.', '。': '.', '!': '!', '！': '!', '?': '?', '？': '?' };
const RANK = { '': 0, '.': 1, '…': 2, '!': 3, '?': 4 };
function cut(text) {
  const out = [];
  for (const w of text.match(PIECE) || []) {
    const last = out[out.length - 1];
    if (CJK.test(w)) out.push({ loud: false, first: true, rest: 0, end: '' });
    else if (WORD.test(w)) {
      const n = w.length <= 5 ? 1 : w.length <= 9 ? 2 : 3, loud = w.length > 1 && w === w.toUpperCase() && /[A-Z]/.test(w);
      for (let i = 0; i < n; i++) out.push({ loud, first: i === 0, rest: 0, end: '' });
    } else if (last) {
      const end = w.length > 1 || w === '…' ? '…' : STOP[w] || '';
      if (RANK[end] > RANK[last.end]) last.end = end;
      last.rest = Math.max(last.rest, last.end === '…' ? M.rest.trail : last.end ? M.rest.stop : M.rest.comma);
    }
  }
  const last = out[out.length - 1];
  if (last) { last.rest = 0; if (!last.end) last.end = '.'; }
  return out;
}
const DRAG = { '': 1, '.': 1.25, '?': 1.35, '!': 1.15, '…': 1.7 };
const spanOf = (list, rate) => list.reduce((s, a) => s + DRAG[a.end] / rate + a.rest, 0);
function thin(list, rate, most) {
  const over = spanOf(list, rate) - most;
  if (over <= 0) return list;
  const mid = list.filter(a => !a.end), drop = Math.min(mid.length, Math.ceil(over * rate)), gone = new Set();
  for (let i = 0; i < drop; i++) gone.add(mid[Math.floor((i + 0.5) * mid.length / drop)]);
  for (let i = 1; i < list.length; i++) if (gone.has(list[i]) && list[i].rest && !gone.has(list[i - 1])) list[i - 1].rest = Math.max(list[i - 1].rest, list[i].rest);
  return list.filter(a => !gone.has(a));
}

const VOWELS = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 5];
export function planOf(text, voice) {
  const r = rng(hash(voice.id + '|' + text)), list = thin(cut(text), voice.rate, M.most), syl = [];
  const squeeze = Math.min(1, M.most / Math.max(1e-6, spanOf(list, voice.rate) * 1.06));
  const give = (lo, hi) => lo + r() * (hi - lo);
  let t = 0;
  for (let i = 0; i < list.length;) {
    let j = i;
    while (j < list.length - 1 && !list[j].end) j++;
    const mark = list[j].end, n = j - i + 1, firm = mark === '!' ? 1 : 0;
    let last = -1;
    for (let k = i; k <= j; k++) {
      const a = list[k], at = n > 1 ? (k - i) / (n - 1) : 1, near = j - k, L = voice.lilt;
      let hz = voice.hz * (1 + L * (0.07 - 0.12 * at + give(-0.05, 0.05) + (a.first ? 0.025 : -0.02) + (a.loud ? 0.12 : 0) + firm * 0.1 * (1 - at)));
      let to = hz * (1 + L * give(-0.07, 0.04)), amp = (a.first ? give(0.66, 0.8) : give(0.52, 0.64)) + (a.loud ? 0.12 : 0) + firm * 0.18, d = give(0.88, 1.12);
      if (mark === '…') { const s = Math.max(0, 1 - near / 3); amp *= 1 - 0.55 * s; hz *= 1 - 0.07 * s; to *= 1 - 0.1 * s; d *= 1 + 0.25 * s; }
      if (near === 0) {
        d = DRAG[mark];
        if (mark === '?') { hz = voice.hz * (1 + 0.02 * L); to = voice.hz * (1.12 + 0.2 * L); }
        else if (mark === '!') to = hz * 0.9;
        else if (mark === '…') to = hz * 0.86;
        else { hz *= 0.97; to = hz * 0.88; }
      } else if (near === 1 && mark === '?') { hz = voice.hz * 0.96; to = hz * 1.02; }
      let v = VOWELS[Math.floor(r() * VOWELS.length)];
      if (v === last) v = (v + 1 + Math.floor(r() * 3)) % 6;
      last = v;
      d = d / voice.rate * squeeze;
      syl.push({ t, d, f0: hz, f1: to, amp: Math.min(1, amp), hard: firm ? 1 : a.loud ? 0.6 : 0.2, v, from: Math.floor(r() * 4), end: a.end });
      t += d + a.rest * squeeze;
    }
    i = j + 1;
  }
  return { syl, n: syl.length, dur: Math.min(t, M.most) };
}
