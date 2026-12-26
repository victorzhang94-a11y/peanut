import { TUNE } from './tune.js?v=0da81a3';
import { lang, overlay, langStore } from './lang.js?v=0da81a3';
import { START } from './zh/cards.js?v=0da81a3';
import { HOOKS } from './coachstore.js?v=0da81a3';

export const COPY_EN = {
  title: "Peanut's Day",
  intro: ['Your job: a happy, calm, tired dog by bedtime.'],
  names: { victor: 'Victor', emily: 'Emily', peanut: 'Peanut' },
  play: 'Play',
  peanutIntro: ['Be Peanut. Cause chaos.'],
  credits: 'Credits',
  language: 'Language',
  carry: 'Carry on your day',
  newDay: 'New day',
  lockedLine: 'Play as Victor or Emily first. Then be Peanut.',
  lockedPlay: 'Play as her human first',
  song: {
    hint: 'Best with sound on',
    on: 'Turn the sound on', off: 'Turn the sound off',
    lines: { day: "Peanut's day, all day long", song: "Peanut's day, that's the song", shoe: 'Wake up slow, tie the shoe', plan: "Nothing's planned, nothing new",
      clouds: 'Watch the clouds, stare at walls', milk: 'Spill the milk, phone that calls' },
  },
};
export const COPY = overlay(COPY_EN, START);
const CHOICES = [['en', 'English'], ['zh', '中文']];
export const KEY = 'peanutsDay.who';
export const pickOwner = (rand = Math.random) => (rand() < 0.5 ? 'victor' : 'emily');
export function whoFor(params, { card = false, last = 'victor', rand = Math.random } = {}) {
  const asked = params.get('who');
  if (asked === 'emily' || asked === 'victor') return asked;
  if (params.get('as') === 'peanut') return pickOwner(rand);
  return card ? last : 'victor';
}
export const AS_KEY = 'peanutsDay.as';
export { HOOKS };
const IDS = ['victor', 'emily', 'peanut'];
const T = TUNE.title, FADE = T.fade * 1000, GREEN = '#3ecf8e', WARM = '#FFF6E8';
const PICKED = '#1a8a5a';
const ROUNDED = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const PAW = '<svg class="paw" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
  '<ellipse class="toe" cx="19" cy="45" rx="10" ry="13" transform="rotate(-24 19 45)"/>' +
  '<ellipse class="toe" cx="38" cy="25" rx="10.5" ry="14" transform="rotate(-8 38 25)"/>' +
  '<ellipse class="toe" cx="62" cy="25" rx="10.5" ry="14" transform="rotate(8 62 25)"/>' +
  '<ellipse class="toe" cx="81" cy="45" rx="10" ry="13" transform="rotate(24 81 45)"/>' +
  '<path class="pad" d="M50 50C64 50 81 65 81 78C81 90 71 95 62 92C56 90 54 88 50 88C46 88 44 90 38 92C29 95 19 90 19 78C19 65 36 50 50 50Z"/></svg>';

const STYLE = `
.start-dim { position: fixed; inset: 0; z-index: 50; touch-action: none; transition: opacity ${FADE}ms ease-out;
  background: linear-gradient(rgba(34, 22, 10, 0.4), rgba(34, 22, 10, 0) 30%, rgba(34, 22, 10, 0) 72%, rgba(34, 22, 10, 0.3)); }
.start-dim.going { opacity: 0; }
.start-card { position: fixed; inset: 0; z-index: 51; box-sizing: border-box; display: flex; flex-direction: column;
  align-items: center; justify-content: space-between; text-align: center; color: ${WARM}; pointer-events: none;
  padding: calc(env(safe-area-inset-top) + 7vh) 12px calc(env(safe-area-inset-bottom) + 30px);
  font: 600 15px/1.35 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; user-select: none; -webkit-user-select: none;
  touch-action: none; transition: opacity ${FADE}ms ease-out; }
.start-card > * { pointer-events: auto; }
.start-card.going { opacity: 0; }
.start-top { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.start-card h1 { margin: 0; font: 800 clamp(40px, 12vw, 64px)/1.05 ${ROUNDED}; color: ${WARM}; letter-spacing: -0.01em;
  text-shadow: 0 2px 3px rgba(42, 26, 12, 0.5), 0 4px 22px rgba(42, 26, 12, 0.45); }
.start-card h1 .last { white-space: nowrap; }
.start-card .paw { display: inline-block; width: 0.6em; height: 0.6em; margin-left: 0.12em; vertical-align: 0.38em;
  fill: ${WARM}; transform: rotate(16deg); filter: drop-shadow(0 2px 2px rgba(42, 26, 12, 0.5)) drop-shadow(0 3px 12px rgba(42, 26, 12, 0.35)); }
.start-card .intro { font-size: 15px; font-weight: 650; opacity: 0.97;
  text-shadow: 0 1px 2px rgba(42, 26, 12, 0.65), 0 2px 12px rgba(42, 26, 12, 0.5); }
/* (menusong.js) the song's row: the hint quiet, its speaker breathing till it plays; a sung line bigger, each word lit as it comes. One height, so nothing moves */
.start-card .song { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 26px; margin: 0; padding: 0 12px; border: 0;
  border-radius: 13px; background: rgba(34, 22, 10, 0.26); color: ${WARM}; font: 650 13px/26px ${ROUNDED}; white-space: nowrap; cursor: pointer;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.start-card .song::before { content: ''; position: absolute; inset: -4px -6px -14px; }
.start-card .song .spk { width: 17px; height: 17px; flex: none; }
.start-card .song .cross, .start-card .song.off .waves { display: none; }
.start-card .song.off .cross { display: inline; }
.start-card .song .waves { animation: start-breathe 1.8s ease-in-out infinite; }
.start-card .song.playing .waves { animation-duration: 0.9s; }
.start-card .song .sung { font-size: 15px; font-weight: 750; }
.start-card .song .sung span { opacity: 0.55; transition: opacity 0.12s linear; }
.start-card .song .sung .lit { opacity: 1; }
@keyframes start-breathe { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.start-foot { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; }
.start-card .strip { display: flex; gap: 10px; padding: 10px 12px 5px; border-radius: 18px;
  background: rgba(255, 255, 255, 0.55); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.65); box-shadow: 0 8px 26px rgba(30, 20, 10, 0.22); }
.start-card .pick { --p: ${T.portrait}px; display: flex; flex-direction: column; align-items: center; gap: 4px; margin: 0;
  padding: 0; border: 0; background: none; color: #2b231c; font: 800 13px/16px ${ROUNDED}; cursor: pointer;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.start-card .face { display: block; width: var(--p); height: var(--p); border-radius: 24%; overflow: hidden;
  background: radial-gradient(circle at 50% 40%, #fffaf2 0%, #f3e6d2 62%, #e6d3b8 100%);
  box-shadow: 0 0 0 1px rgba(90, 64, 40, 0.14); transition: transform 0.2s ease-out, box-shadow 0.2s ease-out; }
.start-card .face canvas, .start-card .face img { display: block; width: 100%; height: 100%; }
.start-card .pick.on .face { transform: translateY(-${T.lift}px); box-shadow: 0 0 0 3px ${GREEN}, 0 7px 14px rgba(30, 20, 10, 0.25); }
/* (Taste calls, playtest finding 23) every name under its tile, so a newcomer sees who each is; the picked one's in green */
.start-card .pick .name { opacity: 0.6; transition: opacity 0.2s ease-out; }
.start-card .pick.on .name, .start-card.plain .pick .name { opacity: 1; }
.start-card .pick.on .name { color: ${PICKED}; }
.start-card .pick.on[data-who="peanut"] canvas, .start-card .pick.on[data-who="peanut"] img {
  transform-origin: 50% 80%; animation: start-wag ${1 / T.wagHz}s ease-in-out infinite; }
@keyframes start-wag { 0%, 100% { transform: rotate(${-T.wag}deg); } 50% { transform: rotate(${T.wag}deg); } }
.start-card .play { width: min(320px, 100%); height: 58px; border-radius: 29px; border: 0; cursor: pointer;
  background: linear-gradient(#3fd291, #22a96e); color: #fff; font: 800 21px/1 ${ROUNDED}; letter-spacing: 0.01em;
  text-shadow: 0 1px 2px rgba(0, 60, 30, 0.35); box-shadow: 0 8px 22px rgba(12, 70, 40, 0.38), inset 0 -3px 0 rgba(0, 0, 0, 0.12);
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
/* (QoL 4) with a day kept: Carry on your day the green button, New day under it, plainer and shorter */
.start-card .play.off { background: rgba(120, 116, 110, 0.85); box-shadow: none; opacity: 0.85; cursor: default; }
.start-card .play.second { height: 44px; background: rgba(255, 255, 255, 0.14); border: 2px solid rgba(255, 255, 255, 0.75);
  box-shadow: none; font-size: 17px; }
.start-card button:active { transform: scale(0.97); }
.start-card .langs { position: absolute; right: 8px; bottom: calc(env(safe-area-inset-bottom) + 4px); display: flex; gap: 2px; }
.start-card .langs button { margin: 0; padding: 3px 8px; border: 0; border-radius: 11px; background: none; color: ${WARM}; cursor: pointer;
  font: 600 12px/16px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; opacity: 0.75; text-shadow: 0 1px 3px rgba(42, 26, 12, 0.7);
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.start-card .langs button.on { opacity: 1; font-weight: 700; background: rgba(255, 255, 255, 0.2); }
/* Touch areas 44 px tall from 4 px above the words (Play's bottom edge: never over Play) down, past the screen's edge when
   there's no home-bar inset; the words drawn as small as ever. */
.start-card .langs button { position: relative; }
.start-card .langs button::before, .start-card .credits::before { content: ''; position: absolute; left: -1px; right: -1px; top: -4px; height: 44px; }
.start-card h1:lang(zh), .start-card .play:lang(zh) { letter-spacing: 0; }
.start-card .credits { position: absolute; left: 10px; bottom: calc(env(safe-area-inset-bottom) + 6px); padding: 3px 6px;
  font-size: 11px; line-height: 14px; font-weight: 600; color: ${WARM}; opacity: 0.8; text-decoration: none;
  text-shadow: 0 1px 3px rgba(42, 26, 12, 0.7); -webkit-tap-highlight-color: transparent; }
@media (max-height: 640px) {
  .start-card { padding-top: calc(env(safe-area-inset-top) + 5vh); padding-bottom: calc(env(safe-area-inset-bottom) + 28px); }
  .start-top { gap: 4px; }
  .start-card .intro { font-size: 14px; }
  .start-foot { gap: 8px; }
  .start-card .strip { gap: 8px; padding: 9px 10px 3px; }
  .start-card .pick { --p: ${T.portraitSmall}px; gap: 2px; font-size: 12px; line-height: 14px; }
  .start-card .play { height: 56px; }
  .start-card .play.second { height: 40px; }
  /* (Language Switch, Task 3) here Play's bottom edge is 2 px above the words: the touch areas start there, never over it */
  .start-card .langs button::before, .start-card .credits::before { top: -2px; }
}
@media (prefers-reduced-motion: reduce) {
  .start-card .pick.on[data-who="peanut"] canvas, .start-card .pick.on[data-who="peanut"] img { animation: none; }
  .start-card .song .waves { animation: none; }
}
`;
export function wantCard(params) {
  if (params.get('start') === '1' || params.has('title') || params.has('glide')) return true;
  for (const k of HOOKS) if (params.has(k)) return false;
  return true;
}

export const TWIST_KEY = 'peanutsDay.twist';
const TWIST_NAMES = ['bin', 'wind', 'hot', 'grey'];
export function lastTwist(store) {
  try { const v = (store === undefined ? globalThis.localStorage : store).getItem(TWIST_KEY); return TWIST_NAMES.includes(v) ? v : null; }
  catch { return null; }
}
export function saveTwist(twist, store) {
  try { (store === undefined ? globalThis.localStorage : store).setItem(TWIST_KEY, twist); } catch {  }
}

export function lastWho(store) {
  try {
    const s = store === undefined ? globalThis.localStorage : store;
    const v = s.getItem(KEY);
    return v === 'emily' || v === 'victor' ? v : 'victor';
  } catch {
    return 'victor';
  }
}

export function saveWho(who, store) {
  try { (store === undefined ? globalThis.localStorage : store).setItem(KEY, who); } catch {  }
}

export function lastAs(store) {
  try { return (store === undefined ? globalThis.localStorage : store).getItem(AS_KEY) === 'peanut' ? 'peanut' : null; }
  catch { return null; }
}
export function saveAs(as, store) {
  try { (store === undefined ? globalThis.localStorage : store).setItem(AS_KEY, as === 'peanut' ? 'peanut' : ''); } catch {  }
}

export function reloadIn(l, kept = true, loc = location) {
  const u = new URL(loc.href);
  if (kept && !u.searchParams.has('lang')) { loc.reload(); return; }
  u.searchParams.set('lang', l);
  loc.replace(u.href);
}
export function homeHref(href) {
  const u = new URL(href), keep = ['lang', 'look'].map(k => [k, u.searchParams.get(k)]);
  u.search = ''; u.hash = '';
  for (const [k, v] of keep) if (v) u.searchParams.set(k, v);
  return u.href;
}
export function reloadHome(loc = location) {
  const h = homeHref(loc.href);
  if (h === loc.href) loc.reload(); else loc.replace(h);
}
const localStore = () => { try { return globalThis.localStorage; } catch { return null; } };

export function showStart(root, { who = 'victor', as = null, pick: swap = () => {}, play = () => {}, tap = () => {}, rand = Math.random,
  portraits = null, onPortraitsUpdate = null, store = undefined, reload = reloadIn, carry = null, her = true, song = null } = {}) {
  const doc = root.ownerDocument;
  if (!doc.getElementById('start-style')) {
    const style = doc.createElement('style');
    style.id = 'start-style';
    style.textContent = STYLE;
    doc.head.appendChild(style);
  }
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const dim = el('div', 'start-dim'), card = el('div', 'start-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', COPY.title);
  for (const node of [dim, card]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    node.addEventListener(type, e => e.stopPropagation());
  }
  const press = (b, fn) => { b.addEventListener('pointerup', fn); b.addEventListener('click', fn); };
  const top = el('div', 'start-top'), h1 = el('h1'), words = COPY.title.split(' '), last = el('span', 'last', words.pop());
  last.insertAdjacentHTML('beforeend', PAW);
  if (words.length) h1.append(words.join(' ') + ' ');
  h1.append(last);
  const intro = el('div', 'intro');
  for (const line of COPY.intro) intro.append(el('div', null, line));
  top.append(h1, intro);
  const tune = song ? song(COPY.song) : null;
  if (tune) {
    top.append(tune.el);
    const wake = e => { if (!gone && !(e.target.closest && e.target.closest('.song, .play, .credits, .langs'))) tune.wake(); };
    for (const node of [dim, card]) for (const type of ['pointerup', 'click']) node.addEventListener(type, wake);
  }
  let pick = who === 'emily' ? 'emily' : 'victor', asP = as === 'peanut' ? 'peanut' : null;
  const strip = el('div', 'strip picks'), buttons = {}, faces = {};
  for (const id of IDS) {
    const b = el('button', 'pick');
    b.type = 'button'; b.dataset.who = id;
    b.setAttribute('aria-label', COPY.names[id]);
    faces[id] = el('span', 'face');
    b.append(faces[id], el('span', 'name', COPY.names[id]));
    press(b, () => { if (!gone) (id === 'peanut' ? beDog() : (asP = null, choose(id))); });
    buttons[id] = b;
    strip.append(b);
  }
  function setPortraits(p) {
    card.classList.toggle('plain', p === null);
    for (const id of IDS) {
      const v = p && p[id];
      if (!v) continue;
      let node = v;
      if (typeof v === 'string') { node = el('img'); node.src = v; node.alt = ''; }
      faces[id].replaceChildren(node);
    }
  }
  if (portraits) setPortraits(portraits);
  if (onPortraitsUpdate) onPortraitsUpdate(setPortraits);
  function beDog() { if (asP) return; asP = 'peanut'; choose(pickOwner(rand)); }
  let shown = pick, ready = false, gone = false;
  function choose(id) {
    pick = id;
    for (const k in buttons) {
      const on = asP ? k === 'peanut' : k === id;
      buttons[k].classList.toggle('on', on); buttons[k].setAttribute('aria-pressed', String(on));
    }
    const lines = asP ? (her ? COPY.peanutIntro : [COPY.lockedLine]) : COPY.intro;
    for (let i = 0; i < lines.length; i++) intro.children[i].textContent = lines[i];
    if (ready) { settle(); playable(); }
  }
  function playable() {
    if (her) return;
    go.classList.toggle('off', !!asP); go.setAttribute('aria-disabled', String(!!asP));
    go.textContent = asP ? COPY.lockedPlay : COPY.play;
  }
  function settle() { if (shown !== pick) { shown = pick; swap(shown); } }
  choose(asP ? pickOwner(rand) : pick);
  ready = true;
  setTimeout(settle, 0);
  const go = el('button', carry ? 'play second' : 'play', carry ? COPY.newDay : COPY.play), foot = el('div', 'start-foot');
  go.type = 'button';
  const keep = carry ? el('button', 'play carry', COPY.carry) : null;
  if (keep) {
    keep.type = 'button';
    press(keep, () => {
      if (gone) return;
      asP = carry.as === 'peanut' ? 'peanut' : null;
      choose(carry.who === 'emily' ? 'emily' : 'victor');
      start(true);
    });
  }
  press(go, () => { if (her || !asP) start(false); });
  playable();
  function start(carrying) {
    if (gone) return;
    gone = true;
    if (tune) tune.stop();
    tap();
    for (const b of Object.values(buttons)) b.disabled = true;
    settle();
    const begun = carrying ? play(shown, asP, true) : play(shown, asP);
    dim.classList.add('going'); card.classList.add('going');
    let faded = false, on = !!(begun && typeof begun.then === 'function');
    const lift = () => { if (faded && !on) dim.remove(); };
    if (on) begun.then(() => { on = false; lift(); }, () => { on = false; lift(); });
    const remove = () => { if (faded) return; faded = true; card.remove(); lift(); };
    card.addEventListener('transitionend', e => { if (e.target === card && e.propertyName === 'opacity') remove(); });
    setTimeout(remove, FADE + 150);
  }
  foot.append(strip, ...(keep ? [keep] : []), go);
  const credits = el('a', 'credits', COPY.credits);
  credits.href = lang() === 'zh' ? 'credits.html?lang=zh' : 'credits.html';
  const now = lang(), langs = el('div', 'langs');
  let switching = false;
  langs.setAttribute('role', 'group');
  langs.setAttribute('aria-label', COPY.language);
  for (const [l, word] of CHOICES) {
    const b = el('button', l === now ? 'on' : null, word);
    b.type = 'button'; b.lang = l === 'zh' ? 'zh-Hans' : 'en';
    b.setAttribute('aria-pressed', String(l === now));
    press(b, () => {
      if (gone || switching || l === now) return;
      switching = true;
      if (!asP) saveWho(pick, store);
      saveAs(asP, store);
      const st = store === undefined ? localStore() : store;
      langStore.set(l, st);
      reload(l, langStore.get(st) === l);
    });
    langs.append(b);
  }
  card.append(top, foot, credits, langs);
  root.append(dim, card);
  if (card.animate) card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  return card;
}
