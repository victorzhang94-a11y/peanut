import { TUNE } from './tune.js?v=49f6089';
import { overlay } from './lang.js?v=49f6089';
import * as ZH from './zh/coach.js?v=49f6089';
import { fillWho } from './peanutwords.js?v=49f6089';
import { cardIn, cardOut } from './cardease.js?v=49f6089';

export const THUMBS_EN = { title: 'Use two thumbs', left: 'Drag anywhere on the left to walk', right: 'Tap the buttons on the right', ok: 'Got it',
  jumpTitle: '⏭ Jump to', jump: 'The clock runs by itself, and doing jobs or work moves it on. Tap here to jump ahead to any part.',
  goal: 'Keep her happy, calm and tired out by 7 pm.', bubbles: 'Her bubbles show what she wants.' };
export const THUMBS = overlay(THUMBS_EN, ZH.THUMBS);
export const HER_THUMBS_EN = { title: 'How to play Peanut', chaos: 'Cause chaos: grab, tip, knock things over.',
  free: 'Get free from {him}: bite the lead and win the tug.', card: 'At 7 pm, see how much trouble you caused.',
  skipTitle: 'Skip ahead', skip: 'Your day runs 7 am to 7 pm, and each part brings something new. Tap here, then again, to skip to the next part.' };
export const HER_THUMBS = overlay(HER_THUMBS_EN, ZH.HER_THUMBS);

const C = TUNE.coach.thumbs, HOW = TUNE.coach.her;
const STYLE = `
.thumbs-dim { position: fixed; inset: 0; z-index: 44; background: rgba(8, 11, 15, 0.42); pointer-events: auto; touch-action: none; }
.thumbs-card { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom) + 24px); z-index: 45; transform: translateX(-50%);
  width: min(380px, calc(100% - 24px)); box-sizing: border-box; padding: 18px 14px 14px; border-radius: 24px; color: #fff;
  display: flex; flex-direction: column; align-items: stretch; gap: 12px; text-align: center;
  font: 600 15px/1.3 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; user-select: none; -webkit-user-select: none;
  background: rgba(18, 22, 26, 0.52); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 10px 34px rgba(0, 0, 0, 0.32); touch-action: none; }
.thumbs-card h2 { margin: 0; font: 800 26px/1.1 ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; letter-spacing: -0.01em;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.3); }
.thumbs-card h2:lang(zh) { letter-spacing: 0; }
.thumbs-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.thumbs-side { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.thumbs-side svg { display: block; width: ${C.thumb}px; height: ${C.thumb}px; overflow: hidden; }
.thumbs-side .line { max-width: 100%; overflow-wrap: anywhere; text-wrap: balance; }
.thumbs-how { display: flex; flex-direction: column; gap: ${HOW.howGap}px; padding: 10px 12px; border-radius: 16px;
  background: rgba(255, 255, 255, 0.1); font-size: ${HOW.howFont}px; text-align: left; }
.thumbs-how .line { overflow-wrap: anywhere; }
/* (Victor 2026-12-19) the skip callout and the ring round the button, over the dim */
.thumbs-skip { position: fixed; z-index: 46; box-sizing: border-box; padding: 10px 12px; border-radius: 14px; color: #fff; pointer-events: none;
  font: 600 14px/1.3 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; text-align: left;
  background: rgba(18, 22, 26, 0.86); border: 1.5px solid rgba(255, 196, 61, 0.95); box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35); }
.thumbs-skip .title { font-weight: 800; font-size: 15px; color: #ffd36b; margin-bottom: 2px; }
.thumbs-skip .tip { position: absolute; top: -${C.skip.arrow}px; width: 0; height: 0; transform: translateX(-50%);
  border-left: ${C.skip.arrow}px solid transparent; border-right: ${C.skip.arrow}px solid transparent; border-bottom: ${C.skip.arrow}px solid rgba(255, 196, 61, 0.95); }
.thumbs-ring { position: fixed; z-index: 46; box-sizing: border-box; border-radius: 999px; pointer-events: none;
  border: 2.5px solid rgba(255, 196, 61, 0.95); box-shadow: 0 0 10px 2px rgba(255, 196, 61, 0.6); animation: thumbs-ring 1.2s ease-in-out infinite; }
@keyframes thumbs-ring { 50% { box-shadow: 0 0 2px 0 rgba(255, 196, 61, 0.3); } }
.thumbs-card .ring { fill: rgba(255, 255, 255, 0.08); stroke: rgba(255, 255, 255, 0.55); stroke-width: 2; stroke-dasharray: 5 5; }
.thumbs-card .arrow { fill: none; stroke: rgba(255, 255, 255, 0.75); stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; }
.thumbs-card .btn { fill: rgba(255, 196, 61, 0.9); stroke: rgba(255, 255, 255, 0.7); stroke-width: 2; }
.thumbs-card .btn.small { fill: rgba(255, 255, 255, 0.35); }
.thumbs-card .ping { fill: none; stroke: rgba(255, 220, 140, 0.9); stroke-width: 2.5; }
.thumbs-card .skin { fill: #f1c39b; stroke: #b9805a; stroke-width: 2; }
.thumbs-card .nail { fill: #fbe2cc; stroke: #d9a27c; stroke-width: 1.2; }
.thumbs-card .drag { animation: thumbs-drag ${C.dragFor}s ease-in-out infinite; }
.thumbs-card .tap { animation: thumbs-tap ${C.tapFor}s ease-in-out infinite; }
.thumbs-card .ping { transform-box: fill-box; transform-origin: center; animation: thumbs-ping ${C.tapFor}s ease-out infinite; }
@keyframes thumbs-drag { 0%, 100% { transform: translateX(-${C.drag}px); } 50% { transform: translateX(${C.drag}px); } }
@keyframes thumbs-tap { 0%, 30%, 100% { transform: translateY(5px); } 15% { transform: translateY(0); } }
@keyframes thumbs-ping { 0%, 12% { opacity: 0; transform: scale(1); } 20% { opacity: 1; } 60%, 100% { opacity: 0; transform: scale(1.5); } }
.thumbs-card button.ok { display: block; width: 100%; height: 56px; margin: 2px 0 0; border: 0; border-radius: 28px; cursor: pointer;
  background: linear-gradient(#3fd291, #22a96e); color: #fff; font: 800 20px/1 ui-rounded, 'SF Pro Rounded', system-ui, sans-serif;
  text-shadow: 0 1px 2px rgba(0, 60, 30, 0.35); box-shadow: 0 8px 22px rgba(12, 70, 40, 0.38), inset 0 -3px 0 rgba(0, 0, 0, 0.12);
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; outline: none; }
.thumbs-card button.ok:active { transform: scale(0.97); }
@media (max-height: 640px) {
  .thumbs-card { bottom: calc(env(safe-area-inset-bottom) + 16px); gap: 10px; padding-top: 16px; }
  .thumbs-side svg { width: ${C.thumbSmall}px; height: ${C.thumbSmall}px; }
}
@media (prefers-reduced-motion: reduce) {
  .thumbs-card .drag, .thumbs-card .tap, .thumbs-card .ping { animation: none; }
}
`;

function thumb() {
  return '<g class="thumb"><rect class="skin" x="-15" y="-4" width="30" height="96" rx="15"/>' +
    '<rect class="nail" x="-9.5" y="0" width="19" height="17" rx="8"/></g>';
}
function picture(side) {
  const svg = side === 'left'
    ? '<circle class="ring" cx="50" cy="44" r="27"/>' +
      '<path class="arrow" d="M14 44l-7 0M12 37l-7 7 7 7"/><path class="arrow" d="M86 44l7 0M88 37l7 7-7 7"/>' +
      `<g class="drag"><g transform="translate(50 44) rotate(22)">${thumb()}</g></g>`
    : '<circle class="btn small" cx="28" cy="22" r="11"/><circle class="btn" cx="58" cy="38" r="17"/>' +
      '<circle class="ping" cx="58" cy="38" r="17"/>' +
      `<g class="tap"><g transform="translate(60 48) rotate(-22)">${thumb()}</g></g>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${svg}</svg>`;
}

export function showThumbs(root, onDone = () => {}, { side = 'owner', who = 'victor' } = {}) {
  const her = side === 'peanut';
  const doc = root.ownerDocument;
  if (!doc.getElementById('thumbs-style')) {
    const style = doc.createElement('style');
    style.id = 'thumbs-style';
    style.textContent = STYLE;
    doc.head.appendChild(style);
  }
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const dim = el('div', 'thumbs-dim'), card = el('div', 'thumbs-card'), sides = el('div', 'thumbs-sides');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', her ? HER_THUMBS.title : THUMBS.title);
  for (const node of [dim, card]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    node.addEventListener(type, e => e.stopPropagation());
  }
  for (const side of ['left', 'right']) {
    const s = el('div', `thumbs-side ${side}`);
    s.insertAdjacentHTML('beforeend', picture(side));
    s.append(el('div', 'line', THUMBS[side]));
    sides.append(s);
  }
  const go = el('button', 'ok', THUMBS.ok);
  go.type = 'button';
  let gone = false;
  go.addEventListener('click', e => {
    e.stopPropagation(); e.preventDefault();
    if (gone) return;
    gone = true;
    cardOut(card, dim);
    onDone();
  });
  card.append(el('h2', null, her ? HER_THUMBS.title : THUMBS.title), sides);
  const how = el('div', 'thumbs-how');
  if (her) for (const k of ['chaos', 'free', 'card']) how.append(el('div', 'line', fillWho(HER_THUMBS[k], who)));
  else for (const k of ['goal', 'bubbles']) how.append(el('div', 'line', THUMBS[k]));
  card.append(how);
  card.append(go);
  root.append(dim, card);
  const callout = el('div', 'thumbs-skip'), tip = el('div', 'tip'), ring = el('div', 'thumbs-ring');
  callout.append(tip, el('div', 'title', her ? HER_THUMBS.skipTitle : THUMBS.jumpTitle), el('div', 'line', her ? HER_THUMBS.skip : THUMBS.jump));
  root.append(ring, callout);
  const K = C.skip, win = doc.defaultView;
  const place = () => {
    const b = doc.querySelector('.hud-skip'), r = b && b.getBoundingClientRect(), vw = win.innerWidth;
    const box = r && r.width > 0 ? r : { left: vw - K.slotRight - K.slot, top: K.slotTop, width: K.slot, height: K.slot };
    const mid = box.left + box.width / 2, w = Math.min(K.w, vw - 2 * K.edge), left = Math.min(Math.max(K.edge, mid - w / 2), vw - K.edge - w);
    Object.assign(ring.style, { left: `${box.left - K.ring}px`, top: `${box.top - K.ring}px`, width: `${box.width + 2 * K.ring}px`, height: `${box.height + 2 * K.ring}px` });
    Object.assign(callout.style, { left: `${left}px`, top: `${box.top + box.height + K.gap + K.arrow}px`, width: `${w}px` });
    tip.style.left = `${mid - left}px`;
  };
  place();
  const each = () => { if (gone) return; place(); win.requestAnimationFrame(each); };
  win.requestAnimationFrame(each);
  go.addEventListener('click', () => { ring.remove(); callout.remove(); });
  if (dim.animate) dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: C.fadeIn * 1000, easing: 'ease-out' });
  cardIn(card, null);
  return card;
}
