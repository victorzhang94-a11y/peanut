import { TUNE } from './tune.js?v=e8f617c';
import { HUD } from './hud.js?v=e8f617c';
import { CONTEXT } from './context.js?v=e8f617c';
import { BUTTONS } from './peanutcard.js?v=e8f617c';

const V = TUNE.coach.view, M = TUNE.wants.mark;
const LABELS = { block: () => HUD.block, pull: () => HUD.pull, sit: () => HUD.sit, treat: () => HUD.treat,
  bite: () => BUTTONS.bite[1], sprint: () => BUTTONS.sprint[1], grab: () => CONTEXT.pGrab[1] };
const fill = line => line.replace(/\{(\w+)\}/g, (m, k) => (LABELS[k] ? LABELS[k]() : m));
const amber = a => `rgba(${[1, 3, 5].map(i => parseInt(M.rim.slice(i, i + 2), 16)).join(', ')}, ${a})`;
const STYLE = `
.coach-line { position: absolute; left: calc(${V.side}px + env(safe-area-inset-left)); right: calc(${V.side}px + env(safe-area-inset-right));
  top: 52px; z-index: 2; display: flex; align-items: center; gap: 8px; padding: ${V.pad - 2}px ${V.pad + 4}px;
  border-radius: 16px; box-sizing: border-box; opacity: 0; transform: translateY(-4px); pointer-events: none;
  transition: opacity 0.3s ease, transform 0.3s ease; }
.coach-line.on { opacity: 1; transform: none; }
.coach-line .t { flex: 1; min-width: 0; font-size: ${V.font}px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
.hud.coaching .hud-msg, .hud.coaching .hud-health, .hud.coaching .hud-text { top: calc(var(--coach-bottom, 106px) + ${V.below}px); }
.hud.coaching .hud-health.on ~ .hud-text { top: calc(var(--coach-bottom, 106px) + ${V.below + V.health}px); }
.hud.coaching .hud-hint { display: none; }
.hud.coaching .pea-plan.on { opacity: 0; transform: translateY(-4px); }   /* (Playtest HUD clutter, finding 2: her lesson has the row to itself) */
.coach-point { position: absolute; left: 0; top: 0; width: ${V.point}px; height: ${V.pointW}px; pointer-events: none; opacity: 0;
  transition: opacity 0.2s ease; }
.coach-point.on { opacity: 1; }
.coach-point i { position: absolute; inset: 0; animation: coach-bob ${V.bobFor}s ease-in-out infinite;
  filter: drop-shadow(0 0 1px ${M.outline}) drop-shadow(0 0 1px ${M.outline}) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.45)); }
.coach-point i::before { content: ''; position: absolute; inset: 0; background: ${M.rim}; clip-path: polygon(0 0, 100% 50%, 0 100%, 28% 50%); }
@keyframes coach-bob { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(${V.bob}px); } }
.hud-btn.coach-ask, .hud-skip.coach-ask { border-color: ${M.rim}; animation: coach-ask ${V.pulseFor}s ease-out infinite; }
@keyframes coach-ask { 0% { box-shadow: 0 0 0 0 ${amber(0.9)}, 0 0 14px ${amber(0.55)}; }
  100% { box-shadow: 0 0 0 14px ${amber(0)}, 0 0 14px ${amber(0.55)}; } }
@media (prefers-reduced-motion: reduce) {
  .coach-point i { animation: none; }
  .hud-btn.coach-ask, .hud-skip.coach-ask { animation: none; box-shadow: 0 0 0 3px ${amber(0.9)}, 0 0 14px ${amber(0.55)}; }
}
`;

export function createCoachHud(hud) {
  const root = hud.root, doc = root.ownerDocument;
  if (!doc.getElementById('coach-style')) {
    const style = doc.createElement('style');
    style.id = 'coach-style';
    style.textContent = STYLE;
    doc.head.appendChild(style);
  }
  const el = (tag, cls) => { const e = doc.createElement(tag); e.className = cls; return e; };
  const line = el('div', 'coach-line hud-glass'), text = el('span', 't');
  line.append(text);
  const point = el('div', 'coach-point');
  point.append(el('i', ''));
  root.append(line, point);
  return { hud, root, line, text, point, btn: null, glows: [],
    last: { line: null, button: null, px: NaN, py: NaN, point: false, key: '', top: NaN, bottom: NaN } };
}

export function renderCoach(ch, v, glow = null) {
  const last = ch.last, line = v.line || null;
  let fresh = false;
  if (line !== last.line) {
    if (line) ch.text.textContent = fill(line);
    if (!line !== !last.line) { ch.line.classList.toggle('on', !!line); ch.root.classList.toggle('coaching', !!line); }
    last.line = line; fresh = !!line;
  }
  const own = !!v.button, list = Array.isArray(v.button);
  const bkey = list ? v.button.join(',') : own ? v.button : glow ? 'hint:' + glow : null;
  if (bkey !== last.button) {
    for (const b of ch.glows) b.classList.remove('coach-ask');
    ch.glows.length = 0;
    for (const id of list ? v.button : own ? [v.button] : glow ? [glow] : []) {
      const b = id === 'jump' ? ch.hud.skip : ch.root.querySelector(`[data-action="${id}"]`);
      if (b) { b.classList.add('coach-ask'); ch.glows.push(b); }
    }
    ch.btn = own && !list && v.button !== 'jump' ? ch.glows[0] || null : null;
    last.button = bkey;
  }
  let point = false;
  if (ch.btn) {
    const r = ch.btn.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      point = true;
      const px = Math.round(r.left - V.tip - V.point), py = Math.round(r.top + r.height / 2 - V.pointW / 2);
      if (px !== last.px || py !== last.py) { ch.point.style.transform = `translate(${px}px, ${py}px)`; last.px = px; last.py = py; }
    }
  }
  if (point !== last.point) { ch.point.classList.toggle('on', point); last.point = point; }
  if (!line) return;
  const H = ch.hud, win = ch.root.ownerDocument.defaultView;
  const key = `${H.status.className}|${H.status.textContent}|${ch.root.className}|${win.innerWidth}x${win.innerHeight}`;
  if (key !== last.key || fresh) {
    last.key = key;
    const top = Math.round(Math.max(H.status.getBoundingClientRect().bottom, H.clock.getBoundingClientRect().bottom,
      H.mute.getBoundingClientRect().bottom) + V.gap);
    if (top !== last.top) { ch.line.style.top = top + 'px'; last.top = top; }
    const bottom = top + ch.line.offsetHeight;
    if (bottom !== last.bottom) { ch.root.style.setProperty('--coach-bottom', bottom + 'px'); last.bottom = bottom; }
  }
}
