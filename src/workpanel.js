const STYLE = `
.work-panel { position: absolute; left: calc(12px + env(safe-area-inset-left)); right: calc(12px + env(safe-area-inset-right));
  top: calc(142px + env(safe-area-inset-top)); max-width: 440px; margin: 0 auto; box-sizing: border-box; padding: 10px 12px 12px;
  border-radius: 18px; color: #fff; font: 600 13px/1.3 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  background: rgba(18, 22, 26, 0.42); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 6px 22px rgba(0, 0, 0, 0.22);
  pointer-events: none; touch-action: none; user-select: none; -webkit-user-select: none;
  opacity: 0; transform: translateY(-8px); transition: opacity 0.25s ease, transform 0.25s ease; }
.work-panel.on { opacity: 1; transform: none; pointer-events: auto; }
.work-head { display: flex; align-items: center; gap: 7px; font-size: 12px; }
.work-head .icon { font-size: 15px; line-height: 1; }
.work-head .title { flex: 1; opacity: 0.8; letter-spacing: 0.02em; }
.work-panel button { font: inherit; color: #fff; cursor: pointer; outline: none; -webkit-tap-highlight-color: transparent;
  touch-action: none; margin: 0; transition: transform 0.15s ease, opacity 0.2s ease; }
.work-panel button:active { transform: scale(0.96); }
.work-leave { height: 28px; padding: 0 11px; border-radius: 14px; font-size: 12px; background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.55); }
.work-text { margin: 8px 2px 10px; font-size: 14.5px; line-height: 1.3; }
.work-choices { display: flex; flex-direction: column; gap: 6px; }
.work-choices:empty { display: none; }
.work-choice { min-height: 36px; padding: 6px 14px; border-radius: 18px; text-align: left; font-size: 13.5px; line-height: 1.25;
  white-space: normal; background: rgba(56, 189, 248, 0.42); border: 1.5px solid rgba(255, 255, 255, 0.7); }
.work-punch { display: none; margin: 0 2px; font-size: 14.5px; line-height: 1.3; color: #ffe08a; }
.work-punch.on { display: block; animation: work-punch 0.3s ease; }
@keyframes work-punch { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
.work-line { display: none; margin-top: 8px; font-size: 12.5px; color: #ffe08a; }
.work-line.on { display: block; }
/* (Language Switch) Chinese: the title not spaced out */
.work-head .title:lang(zh) { letter-spacing: 0; }
`;
import { WORK } from './thingwords.js?v=f075809';

const MOST = 3;
const STOP = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];

export function createWorkPanel(root) {
  const doc = root.ownerDocument;
  if (!doc.getElementById('work-style')) {
    const st = doc.createElement('style');
    st.id = 'work-style'; st.textContent = STYLE;
    doc.head.appendChild(st);
  }
  const el = doc.createElement('div');
  el.className = 'work-panel';
  el.innerHTML = '<div class="work-head"><span class="icon"></span><span class="title"></span>' +
    `<button type="button" class="work-leave" data-work="leave">${WORK.leave}</button></div>` +
    '<div class="work-text"></div><div class="work-choices"></div><div class="work-punch"></div><div class="work-line"></div>';
  root.appendChild(el);
  const q = s => el.querySelector(s);
  const panel = { el, icon: q('.icon'), title: q('.title'), text: q('.work-text'), list: q('.work-choices'), punch: q('.work-punch'),
    line: q('.work-line'), leave: q('.work-leave'), choices: [], onTap: null,
    last: { on: false, icon: '', title: '', text: '', choices: '', punch: '', line: '', leave: '' } };
  for (let i = 0; i < MOST; i++) {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'work-choice'; b.dataset.work = String(i);
    panel.choices.push(b);
  }
  for (const type of STOP) el.addEventListener(type, e => e.stopPropagation());
  for (const b of [q('.work-leave'), ...panel.choices]) {
    b.addEventListener('pointerdown', e => {
      e.stopPropagation();
      if (panel.onTap && panel.el.classList.contains('on')) panel.onTap(b.dataset.work);
    });
  }
  return panel;
}

export function renderWork(panel, v) {
  const last = panel.last, on = !!(v && v.on);
  if (on !== last.on) { panel.el.classList.toggle('on', on); last.on = on; }
  if (!on) return;
  if (v.icon !== last.icon) { panel.icon.textContent = v.icon || ''; last.icon = v.icon; }
  if (v.title !== last.title) { panel.title.textContent = v.title || ''; last.title = v.title; }
  if (v.say !== last.text) { panel.text.textContent = v.say || ''; last.text = v.say; }
  const leave = v.leave || '';
  if (leave !== last.leave) {
    if (leave) panel.leave.textContent = leave;
    panel.leave.style.visibility = leave ? '' : 'hidden';
    last.leave = leave;
  }
  const choices = v.choices.join('\n');
  if (choices !== last.choices) {
    const n = Math.min(MOST, v.choices.length);
    panel.list.replaceChildren(...panel.choices.slice(0, n));
    for (let i = 0; i < n; i++) panel.choices[i].textContent = v.choices[i];
    last.choices = choices;
  }
  const punch = v.punch || '';
  if (punch !== last.punch) {
    if (punch) panel.punch.textContent = punch;
    panel.punch.classList.toggle('on', !!punch);
    last.punch = punch;
  }
  const line = v.line || '';
  if (line !== last.line) {
    if (line) panel.line.textContent = line;
    panel.line.classList.toggle('on', !!line);
    last.line = line;
  }
}
