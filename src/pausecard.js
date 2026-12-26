import { overlay } from './lang.js?v=f075809';
import { PAUSE } from './zh/cards.js?v=f075809';
import { cardIn, cardOut } from './cardease.js?v=f075809';

export const COPY_EN = { title: 'Paused', carryOn: 'Carry on', howTo: 'How to play', menu: 'Main menu', leaveQ: "Leave this day? It won't be saved.",
  leave: 'Leave', stay: 'Stay' };
export const COPY = overlay(COPY_EN, PAUSE);

const STYLE = `
.pause-dim { position: fixed; inset: 0; z-index: 42; background: rgba(8, 11, 15, 0.42); pointer-events: auto; touch-action: none; }
.pause-card { position: fixed; left: 50%; top: 50%; z-index: 43; width: min(240px, calc(100% - 48px)); box-sizing: border-box;
  transform: translate(-50%, -50%); padding: 20px 20px 18px; border-radius: 22px; color: #fff; text-align: center;
  font: 600 13px/1.3 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; user-select: none; -webkit-user-select: none;
  background: rgba(18, 22, 26, 0.5); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 10px 34px rgba(0, 0, 0, 0.32); touch-action: none; }
.pause-card.away, .pause-dim.away { display: none; }
.pause-card h2 { margin: 0 0 14px; font-size: 20px; font-weight: 700; overflow-wrap: anywhere; }
.pause-card button { display: block; width: 100%; padding: 12px 0; border: 0; border-radius: 14px; color: #fff; cursor: pointer;
  font: 700 16px/1 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: rgba(255, 196, 61, 0.55);
  -webkit-tap-highlight-color: transparent; outline: none; }
.pause-card button + button { margin-top: 10px; }
.pause-card button.quiet { background: rgba(255, 255, 255, 0.16); }
.pause-card button:active { transform: scale(0.97); }
`;

export function showPaused(root, { carryOn = () => {}, howTo = back => back(), leave = () => {} } = {}) {
  const doc = root.ownerDocument;
  if (!doc.getElementById('pause-style')) {
    const style = doc.createElement('style');
    style.id = 'pause-style';
    style.textContent = STYLE;
    doc.head.appendChild(style);
  }
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const button = (cls, text, on) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); if (!gone) on(); });
    return b;
  };
  const dim = el('div', 'pause-dim'), card = el('div', 'pause-card');
  card.setAttribute('role', 'dialog');
  for (const node of [dim, card]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    node.addEventListener(type, e => e.stopPropagation());
  }
  let gone = false;
  const press = () => {
    if (gone) return;
    gone = true;
    cardOut(card, dim);
    carryOn();
  };
  const go = el('button', null, COPY.carryOn);
  go.type = 'button';
  go.addEventListener('pointerup', press);
  go.addEventListener('click', press);
  const paused = () => card.replaceChildren(el('h2', null, COPY.title), go,
    button('how quiet', COPY.howTo, () => {
      for (const n of [dim, card]) n.classList.add('away');
      howTo(() => { if (!gone) for (const n of [dim, card]) n.classList.remove('away'); });
    }),
    button('menu quiet', COPY.menu, () => card.replaceChildren(el('h2', null, COPY.leaveQ),
      button('leave', COPY.leave, () => { gone = true; leave(); }), button('stay quiet', COPY.stay, paused))));
  paused();
  root.append(dim, card);
  cardIn(card, dim);
  return card;
}
