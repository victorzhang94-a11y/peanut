export const LANGS = ['en', 'zh'];
export const LANG_KEY = 'peanutsDay.lang';

export function lang() {
  return globalThis.PEANUT_LANG === 'zh' ? 'zh' : 'en';
}

const plain = v => v !== null && typeof v === 'object' && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
function copyIn(en, zh) {
  if (en === null) return null;
  if (typeof en === 'string') return typeof zh === 'string' || zh === null ? zh : en;
  if (Array.isArray(en)) return en.map((v, i) => copyIn(v, Array.isArray(zh) ? zh[i] : undefined));
  if (plain(en)) {
    const out = {}, z = plain(zh) ? zh : {};
    for (const k of Object.keys(en)) out[k] = copyIn(en[k], z[k]);
    return out;
  }
  return en;
}
export function overlay(en, zh, l = lang()) {
  return l === 'zh' ? copyIn(en, zh) : en;
}

export function overlayLabels(en, zh, l = lang()) {
  if (l !== 'zh') return en;
  const z = {};
  for (const k of Object.keys(en)) if (Array.isArray(en[k]) && zh && typeof zh[k] === 'string') z[k] = [...en[k].slice(0, -1), zh[k]];
  return overlay(en, z, l);
}

export function joinList(items, l = lang()) {
  if (items.length < 2) return items.length ? String(items[0]) : '';
  const head = items.slice(0, -1), tail = items[items.length - 1];
  return l === 'zh' ? head.join('、') + '和' + tail : head.join(', ') + ' and ' + tail;
}

const WIDE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︐-︙︰-﹯＀-｠￠-￦]/u;
export function labelLen(s) {
  let n = 0;
  for (const ch of String(s)) n += WIDE.test(ch) ? 2 : 1;
  return n;
}

export const named = (name, line, l = lang()) => (l === 'zh' ? `${name}：${line}` : `${name}: ${line}`);

export const ZH_PRONOUN = { victor: { he: '他', him: '他', his: '他的' }, emily: { he: '她', him: '她', his: '她的' } };

export const langStore = {
  get(store) {
    try { const v = store.getItem(LANG_KEY); return LANGS.includes(v) ? v : null; } catch { return null; }
  },
  set(l, store) {
    try { if (LANGS.includes(l)) store.setItem(LANG_KEY, l); } catch {  }
  },
};

export function pickLang(params, store) {
  const asked = params.get('lang');
  return LANGS.includes(asked) ? asked : langStore.get(store) || 'en';
}
