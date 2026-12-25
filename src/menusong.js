export const SONG = 'music/menu.m4a';
export const LEAD = 0.25, HOLD = 0.7, FADE = 0.8;
const day = (...t) => ({ say: 'day', t, end: t[4] + 0.8 }), that = (...t) => ({ say: 'song', t, end: t[4] + 0.75 });
export const LINES = [
  day(0.2, 1.1, 2.0, 2.85, 3.5), that(4.9, 6.45, 7.3, 8.5, 8.7),
  { say: 'shoe', t: [10.1, 10.9, 11.45, 12.4, 13.45, 13.9], end: 14.5 }, { say: 'plan', t: [15.0, 16.7, 17.4, 19.1], end: 19.9 },
  day(20.4, 22.15, 22.9, 24.25, 24.8), that(26.0, 27.3, 28.5, 29.8, 30.0),
  { say: 'clouds', t: [31.65, 32.25, 32.65, 34.0, 35.1, 35.4], end: 35.95 }, { say: 'milk', t: [36.9, 37.7, 37.95, 39.3, 40.2, 40.65], end: 41.35 },
  day(42.2, 43.8, 44.6, 45.5, 46.15), that(47.6, 49.1, 49.9, 51.15, 51.35),
  day(74.45, 75.8, 76.5, 77.5, 78.15), that(79.5, 81.1, 81.9, 83.15, 83.35),
];

export function lineAt(s) {
  for (let i = LINES.length - 1; i >= 0; i--) {
    const l = LINES[i];
    if (s < l.t[0] - LEAD) continue;
    if (s > l.end + HOLD) return null;
    let word = -1;
    while (word + 1 < l.t.length && s >= l.t[word + 1]) word++;
    return { i, word };
  }
  return null;
}

const SPEAKER = '<svg class="spk" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9.5v5h3.6L11.5 19V5L6.6 9.5z" fill="currentColor"/>' +
  '<g class="waves" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14.8 9.2a4 4 0 0 1 0 5.6"/><path d="M17.6 6.6a7.6 7.6 0 0 1 0 10.8"/></g>' +
  '<path class="cross" d="M15.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const NOTE = '♪';

export function createMenuSong({ doc = globalThis.document, words, audio = () => new globalThis.Audio(SONG), muted = () => false, setMuted = () => {},
  raf = f => globalThis.requestAnimationFrame(f) } = {}) {
  const el = doc.createElement('button'), text = doc.createElement('span');
  el.type = 'button'; el.className = 'song';
  el.innerHTML = SPEAKER;
  text.className = 'said'; el.append(text);
  let a = null, now = muted() ? 'off' : 'waiting', over = false, asking = false, shown = null, lit = -2;

  function say(key) {
    if (shown === key) return;
    shown = key; lit = -2;
    text.classList.toggle('sung', typeof key === 'number');
    if (typeof key !== 'number') { text.textContent = key; return; }
    const line = words.lines[LINES[key].say], split = line.split(' '), each = split.length === LINES[key].t.length ? split : [line];
    text.replaceChildren(...each.flatMap((w, i) => {
      const s = doc.createElement('span');
      s.textContent = w;
      return i ? [' ', s] : [s];
    }));
  }
  function light(word) {
    if (lit === word) return;
    lit = word;
    const all = text.children;
    for (let i = 0; i < all.length; i++) all[i].classList.toggle('lit', all.length === 1 || i <= word);
  }
  function show() {
    el.classList.toggle('playing', now === 'playing'); el.classList.toggle('off', now === 'off');
    el.setAttribute('aria-label', now === 'playing' ? words.off : words.on);
    if (now !== 'playing') { say(words.hint); return; }
    const at = lineAt(a.currentTime);
    if (!at) { say(NOTE); return; }
    say(at.i); light(at.word);
  }
  function frame() { if (now !== 'playing' || over) return; show(); raf(frame); }
  function begin() {
    if (over || asking || now === 'playing' || muted() || doc.hidden) return;
    try { if (!a) { a = audio(); if (a) { a.loop = true; a.onpause = paused; } } } catch { a = null; }
    if (!a) return;
    asking = true;
    const yes = () => {
      asking = false;
      if (over || muted() || doc.hidden) { a.pause(); return; }
      if (now !== 'playing') { now = 'playing'; frame(); }
    }, no = () => { asking = false; };
    try { const p = a.play(); if (p && p.then) p.then(yes, no); else yes(); } catch { no(); }
  }
  function paused() { if (!over && now === 'playing') { now = muted() ? 'off' : 'waiting'; show(); } }
  function hidden() { if (over) return; if (doc.hidden) { if (a) a.pause(); } else begin(); }
  el.addEventListener('click', () => {
    if (over) return;
    if (now === 'playing') { setMuted(true); now = 'off'; if (a) a.pause(); show(); return; }
    if (muted()) setMuted(false);
    now = 'waiting'; show(); begin();
  });
  doc.addEventListener('visibilitychange', hidden);
  show();
  begin();
  return {
    el, step: show, state: () => now,
    wake() { if (now === 'waiting') begin(); },
    stop() {
      if (over) return;
      over = true;
      doc.removeEventListener('visibilitychange', hidden);
      if (!a) return;
      const from = a.volume, t0 = Date.now(), end = () => { a.pause(); a.removeAttribute && a.removeAttribute('src'); a = null; };
      if (now !== 'playing') { end(); return; }
      const down = () => {
        const k = 1 - (Date.now() - t0) / (FADE * 1000);
        if (k <= 0) { end(); return; }
        a.volume = from * k;
        if (a.volume === from && k < 0.8) { end(); return; }
        setTimeout(down, 40);
      };
      down();
    },
  };
}
