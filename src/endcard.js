import { rate } from './rating.js?v=0da81a3';
import { callsLine } from './calls.js?v=0da81a3';
import { skippedShort } from './skip.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { lang, overlay } from './lang.js?v=0da81a3';
import * as G from './zh/grammar.js?v=0da81a3';
import * as ZH from './zh/endcard.js?v=0da81a3';
import { addShare, canShare } from './share.js?v=0da81a3';
import { shareCard } from './draw/sharecard.js?v=0da81a3';

export const RATING_NAMES_EN = { happy: 'Happy', calm: 'Calm', tired: 'Tired out', home: 'House jobs' };
const RATING_NAMES = overlay(RATING_NAMES_EN, ZH.RATINGS);
export const RATINGS = Object.keys(RATING_NAMES).map(k => [k, RATING_NAMES[k]]);
export const END_EN = { title: "Peanut's day", did: 'What you did', again: 'Play again', paws: '{n} of 5',
  diary: "Peanut's diary",
  picture: 'The house at dusk, Peanut asleep on the couch',
  share: 'Share', shot: 'Screenshot this', shareTitle: "Peanut's Day" };
export const END = overlay(END_EN, ZH.END);

const STYLE = `
.end-dim { position: fixed; inset: 0; z-index: 40; background: rgba(8, 11, 15, 0.42); pointer-events: auto; touch-action: none; }
.end-card { position: fixed; left: 50%; top: 50%; z-index: 41; width: min(320px, calc(100% - 48px)); box-sizing: border-box;
  transform: translate(-50%, -50%); max-height: calc(100% - 24px); overflow-y: auto; padding: 20px 20px 18px; border-radius: 22px; color: #fff;
  font: 600 13px/1.3 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; user-select: none; -webkit-user-select: none;
  background: rgba(18, 22, 26, 0.5); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 10px 34px rgba(0, 0, 0, 0.32); text-align: center; }
.end-card .picture { display: block; width: 100%; aspect-ratio: 8 / 5; margin: -4px 0 8px; border-radius: 14px; object-fit: cover;
  background: rgba(255, 196, 120, 0.14); }
.end-card .title { font-size: 13px; opacity: 0.75; letter-spacing: 0.02em; margin-bottom: 12px; }
.end-card .title.day { font-size: 19px; font-weight: 800; opacity: 1; letter-spacing: 0; margin-bottom: 8px; }
.end-card .dayline { font-size: 13px; font-weight: 700; opacity: 0.8; margin: -2px 0 8px; }
.end-card .story-head { font-size: 11px; font-weight: 700; opacity: 0.6; margin: 2px 0 2px; }
.end-card .story { font-size: 13.5px; font-style: italic; opacity: 0.9; margin: 0 0 6px; }
.end-card .story + .rows { margin-top: 12px; }   /* (the last story line's gap above the paws: it is no :last-of-type, the later divs count) */
.end-card .rows { display: flex; flex-direction: column; gap: 8px; text-align: left; }
.end-card .row { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 15px; }
.end-card .row .paws { font-size: 19px; letter-spacing: 2px; white-space: nowrap; }
.end-card .row .paws .on { filter: brightness(0) invert(1) sepia(1) saturate(6) hue-rotate(5deg) drop-shadow(0 1px 5px rgba(255, 186, 40, 0.5)); }
.end-card .row .paws .off { opacity: 0.22; filter: brightness(0) invert(1); }
.end-card .funny { margin-top: 14px; font-size: 14px; }
.end-card .did { margin-top: 10px; }
.end-card .did .head { font-size: 12px; opacity: 0.7; margin-bottom: 2px; }
.end-card .did .line { font-size: 13.5px; }
.end-card .work { margin-top: 8px; font-size: 13px; }
.end-card .tried { margin-top: 6px; font-size: 12.5px; opacity: 0.8; }
.end-card .finds { margin-top: 5px; font-size: 13.5px; font-weight: 800; color: #ffd98a; }
.end-card .finds div + div { margin-top: 2px; font-size: 12.5px; font-weight: 600; color: #fff; opacity: 0.85; }
.end-card button { margin-top: 16px; width: 100%; height: 48px; border-radius: 24px; border: 1.5px solid rgba(255, 255, 255, 0.75);
  background: rgba(62, 207, 142, 0.6); color: #fff; font: inherit; font-size: 16px; font-weight: 800; cursor: pointer;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.end-card button:active { transform: scale(0.97); }
.end-card .btns { display: flex; gap: 10px; margin-top: 16px; }
.end-card .btns button { margin-top: 0; }
.end-card button.share { flex: 0 0 36%; width: auto; background: rgba(255, 255, 255, 0.12); font-size: 15px; font-weight: 700; }
/* (Language Switch) Chinese: no faux italic, no letter-spacing, and the body text's 800 at 700 (heavy CJK at this size blots) */
.end-card .story:lang(zh) { font-style: normal; }
.end-card .title:lang(zh) { letter-spacing: 0; }
.end-card button:lang(zh) { font-weight: 700; }
`;

const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const named = (who, names) => (lang() === 'zh' ? (who && ((names && names[who]) || G.NAMED[who])) || G.SOMEONE
  : !who ? 'someone' : (names && names[who]) || who[0].toUpperCase() + who.slice(1));

export function findsBlock(doc, { line, hint }) {
  const f = doc.createElement('div');
  f.className = 'finds';
  for (const text of [line, hint]) if (text) { const d = doc.createElement('div'); d.textContent = text; f.append(d); }
  return f;
}

export function showEnd(root, day, { again = () => location.reload(), picture = null, story = null, trick = '', dayText = null, did = [], notices = [], left = '', compact = false, finds = null, close = null, nav = globalThis.navigator, loc } = {}) {
  const doc = root.ownerDocument;
  if (!doc.getElementById('end-style')) {
    const style = doc.createElement('style');
    style.id = 'end-style';
    style.textContent = STYLE;
    doc.head.appendChild(style);
  }
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const dim = el('div', 'end-dim'), card = el('div', 'end-card');
  card.setAttribute('role', 'dialog');
  if (picture) card.append(pictureOf(doc, picture, 'picture'));
  card.append(story ? el('div', 'title day', story.title) : el('div', 'title', END.title));
  if (dayText) card.append(el('div', 'dayline', dayText));
  if (story && story.lines.length) card.append(el('div', 'story-head', END.diary));
  if (story) for (const line of story.lines) card.append(el('div', 'story', line));
  const r = rate(day.stats), rows = el('div', 'rows');
  for (const [key, name] of RATINGS) {
    if (!Number.isFinite(r[key])) continue;
    const row = el('div', 'row ' + key), paws = el('span', 'paws');
    for (let i = 0; i < 5; i++) paws.append(el('span', i < r[key] ? 'on' : 'off', '🐾'));
    paws.setAttribute('aria-label', END.paws.replace('{n}', r[key]));
    row.append(el('span', 'name', name), paws);
    rows.append(row);
  }
  card.append(rows);
  const funny = funniest(day.stats, day.names);
  if (funny) card.append(el('div', 'funny', funny));
  if (did && did.length) {
    const block = el('div', 'did');
    block.append(el('div', 'head', END.did));
    for (const line of did) block.append(el('div', 'line', line));
    card.append(block);
  }
  if (notices) for (const line of notices) card.append(el('div', 'tried', line));
  if (left && !finds) card.append(el('div', 'tried left', left));
  const work = workLine(day.stats && day.stats.work);
  if (work) card.append(el('div', 'work', work));
  if (trick && !compact) card.append(el('div', 'work trick', trick));
  const heel = compact ? '' : heelLine(day.stats);
  if (heel) card.append(el('div', 'work heel', heel));
  const fetched = compact ? '' : fetchLine(day.stats);
  if (fetched) card.append(el('div', 'work fetch', fetched));
  const calls = callsLine(day.stats && day.stats.calls);
  if (calls) card.append(el('div', 'work calls', calls));
  const moments = compact || finds ? '' : momentsLine(
    day.stats && day.stats.moments);
  if (moments) card.append(el('div', 'work moments', moments));
  const tried = !compact && !finds && day.stats && day.stats.things > 0 ? triedLine(day.stats.tried || 0, day.stats.things) : '';
  if (tried) card.append(el('div', 'tried', tried));
  const skipped = skippedShort(day.stats && day.stats.skipped);
  if (skipped) card.append(el('div', 'tried', skipped));
  if (finds) card.append(findsBlock(doc, finds));
  const btn = el('button', null, END.again);
  btn.type = 'button';
  for (const node of [dim, card]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    node.addEventListener(type, e => e.stopPropagation());
  }
  let done = false;
  const go = () => { if (!done) { done = true; again(); } };
  btn.addEventListener('pointerup', go);
  btn.addEventListener('click', go);
  card.append(btn);
  const image = canShare(nav) ? shareCard({ side: 'you', title: story ? story.title : END.title, line: funny || (story && story.lines[story.lines.length - 1]) || '', found: finds && finds.card, name: END.shareTitle, photo: close,
    rows: RATINGS.filter(([k]) => Number.isFinite(r[k])).map(([k, name]) => [name, r[k]]) }) : null;
  if (image) image.catch(() => {});
  addShare(card, { line: funny, image, picture, nav, loc, beside: btn });

  root.append(dim, card);
  if (dim.animate) dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });
  if (card.animate) {
    card.animate([{ opacity: 0, transform: 'translate(-50%, -30%)' }, { opacity: 1, transform: 'translate(-50%, -50%)' }],
      { duration: 480, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  }
  return card;
}

export function pictureOf(doc, picture, cls) {
  const img = doc.createElement('img');
  img.className = cls;
  img.alt = END.picture;
  img.draggable = false;
  if (typeof picture === 'string') img.src = picture;
  else Promise.resolve(picture).then(url => { if (url) img.src = url; }, () => {});
  return img;
}

export function workLine(w) {
  if (!w) return '';
  const parts = [], zh = lang() === 'zh';
  for (const [s, name] of [['meeting', 'Meeting'], ['call', 'Call']]) {
    const late = w[s + 'Late'] || 0, missed = late >= Math.round(TUNE.work[s][1] * 60);
    if (w[s] && late > 0) parts.push(zh ? G.late(s, late, missed) : `${name}: ${missed ? 'missed' : `${late} min late`}.`);
  }
  if (w.punch) parts.push(w.punch);
  return parts.join(zh ? '' : ' ');
}

export const triedLine = (n, of) => (!(n > 0) ? '' : lang() === 'zh' ? G.tried(n, of) : `Tried ${n} of ${of} things around the house`);

export function heelLine(stats) {
  const D = TUNE.day, n = Math.floor(((stats && stats.heelT) || 0) * (D.end - D.start) * 60 / D.length + 1e-9);
  if (!(n >= 1)) return '';
  return lang() === 'zh' ? G.heel(n) : `Model citizen for ${n} minute${n === 1 ? '' : 's'}`;
}

export function fetchLine(stats) {
  const m = (stats && stats.fetchBest) || 0;
  if (!(m > 0)) return '';
  return lang() === 'zh' ? G.fetch(m) : `Best fetch: ${m} m`;
}

export function cardMoments(stats) {
  const m = stats && stats.moments;
  return m && Object.values(m).some(Boolean) ? momentsLine(m) : '';
}

export function momentsLine(seen) {
  if (!seen) return '';
  const ids = Object.keys(seen), n = ids.filter(id => seen[id]).length;
  if (!n) return '';
  if (lang() === 'zh') return G.moments(n, ids.length);
  return `Special moments: ${n} of ${ids.length}`;
}

export function funniest(stats, names) {
  if (!stats) return '';
  let who = null, most = 0;
  for (const [id, n] of Object.entries(stats.jumps || {})) if (n > most) { who = id; most = n; }
  const rolls = stats.rolls || 0, walks = stats.walks || 0, left = stats.pooLeft || 0, binned = stats.binned || 0;
  const ripped = stats.ripped || 0, knocked = stats.knocked || 0, chases = stats.chases || 0, cleared = stats.cleared || 0;
  if (lang() === 'zh') {
    return G.funniest({ cleared, chases, knocked, ripped, left, binned, most, who: named(who, names), rolls, escapes: stats.escapes || 0,
      accidents: stats.accidents || 0, late: stats.bedtime === 'late', bedLate: G.hourText(Math.floor(TUNE.day.end), 0), walks });
  }
  if (cleared > 0) return cleared === 1 ? 'Cleared the park' : `Cleared the park ${times(cleared)}`;
  if (chases > 0) return chases === 1 ? 'Chased a dog round the park' : `Chased dogs round the park ${times(chases)}`;
  if (knocked >= 2) return `Knocked over ${knocked} people`;
  if (ripped >= 2) return `Lost the lead ${ripped} times`;
  if (left > 0) return binned > 0 ? `Binned ${binned}, left ${left} for the neighbours` : `Left ${left} for the neighbours`;
  if (most >= 2) return `Jumped on ${named(who, names)} ${times(most)}${rolls > 0 ? `, rolled ${times(rolls)}` : ''}`;
  if (rolls >= 3) return `Rolled ${times(rolls)}. Grass in everything.`;
  if (stats.escapes > 0) return `Got out ${times(stats.escapes)}`;
  if (stats.accidents > 0) return stats.accidents === 1 ? 'One little accident inside' : `${stats.accidents} little accidents inside`;
  if (stats.bedtime === 'late') return 'Still up at 7 pm';
  if (binned > 0) return binned === 1 ? 'Bagged and binned 1. Model citizen.' : `Bagged and binned ${binned}. Model citizen.`;
  if (knocked === 1) return 'Knocked someone flat';
  if (ripped === 1) return 'Lost the lead once';
  if (most === 1) return `Jumped on ${named(who, names)} once`;
  if (rolls > 0) return `Rolled ${times(rolls)}`;
  if (walks > 0) return walks === 1 ? 'One walk to the park' : `${walks} walks to the park`;
  return '';
}
