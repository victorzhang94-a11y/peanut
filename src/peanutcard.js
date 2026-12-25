import { CARD, funnyLine, chaosLine, wantsLine, moodLine, momentsLine, walkLine, stashLine, parkLine } from './peanutwords.js?v=49f6089';
import { skippedShort } from './skip.js?v=49f6089';
import { pictureOf, findsBlock, END } from './endcard.js?v=49f6089';
import { addShare, canShare } from './share.js?v=49f6089';
import { shareCard } from './draw/sharecard.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';
import { SNIFF, hudSniff } from './hud.js?v=49f6089';
import { lang, overlay, overlayLabels } from './lang.js?v=49f6089';
import * as ZH from './zh/peanutcard.js?v=49f6089';

const BAR_TOP = { plain: 142, tug: 203 }, BAR_GAP = 8;
const ASK = TUNE.asPeanut.wants.ask;
const DIM = 0.45;
const SHORT = 720, TIGHT = { slot: 78, gap: 4 };
const STYLE = `
.as-peanut .hud-btn.pat, .as-peanut .hud-btn.treat, .as-peanut .hud-btn.sit, .as-peanut .hud-btn.pull, .as-peanut .hud-btn.bag:not(.beside) { display: none !important; }
.hud-btn.bite.drop { background: rgba(140, 150, 160, 0.6); }
.hud-btn.bite.dim { opacity: ${DIM}; }   /* (Playtest HUD clutter, finding 25) on the lead, not now: still there */
.pea-plan { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(72px + env(safe-area-inset-top));
  max-width: calc(100% - 24px); padding: 4px 10px; border-radius: 11px; font-size: 12px; font-weight: 600; white-space: nowrap;
  overflow: hidden; text-overflow: ellipsis; color: #e9f3ff; opacity: 0; transform: translateY(-4px);
  transition: opacity 0.25s ease, transform 0.25s ease; }
.pea-plan.on { opacity: 1; transform: none; }
/* (Teach today's depth, Task 2) his home chain's job: amber, its time left a bar along the bottom (--k, 1 to 0) */
.pea-plan.chain { background-color: rgba(176, 112, 20, 0.85); color: #fff6e3;
  background-image: linear-gradient(#ffd27a, #ffd27a); background-repeat: no-repeat; background-position: left bottom;
  background-size: calc(var(--k, 1) * 100%) 3px; }
.hud-btn.pea { display: none; }
.as-peanut .hud-btn.pea { display: flex; }
.as-peanut .hud-btn.pea.off { display: none; }
.hud-btn.whine { background: rgba(236, 112, 160, 0.5); }
/* (Victor's notes, 2026-12-19) her second button (hud.js's top slot: Hop out, Hop up) in PULL's blue (no PULL as her), not Whine's pink
   (and not the context button's dark glass: its 🐾 is lost on it); on a
   short phone (a 640 px one) the column's slots close up while it shows, so its six stay clear of the line under the clock */
.as-peanut .hud-btn.bag.beside { background: rgba(56, 189, 248, 0.55); }
.hud.as-peanut { container-type: size; }   /* (the HUD's own box: the screen, fixed and full) */
@container (max-height: ${SHORT}px) { .as-peanut .hud-col:has(.hud-btn.bag.beside) { gap: ${TIGHT.gap}px; }
  .as-peanut .hud-col:has(.hud-btn.bag.beside) .hud-slot { height: ${TIGHT.slot}px; }
  .as-peanut .hud-col:has(.hud-btn.bag.beside) ~ .hud-btn.sniff { bottom: calc(${SNIFF.bottom - (88 - TIGHT.slot) / 2}px + env(safe-area-inset-bottom)); } }
.hud-btn.whine.ask { animation: pea-ask ${ASK.pulse}s ease-in-out infinite; }   /* (her want rings: she asks, Whine pulses) */
@keyframes pea-ask { 0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(236, 112, 160, 0); }
  50% { transform: scale(${1 + ASK.grow}); box-shadow: 0 0 ${ASK.glow}px ${ASK.glow * ASK.glowSpread}px rgba(236, 112, 160, ${ASK.glowAlpha}); } }
.hud-btn.bite { background: rgba(245, 120, 60, 0.55); }
.hud-btn.need { background: rgba(150, 112, 70, 0.6); }
.hud-btn.sprint { position: relative; background: rgba(62, 207, 142, 0.5); }
.hud-btn.sprint::before { content: ''; position: absolute; inset: -5px; border-radius: 50%; pointer-events: none;
  background: conic-gradient(#fff calc(var(--k, 1) * 360deg), rgba(255, 255, 255, 0.18) 0);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 3px)); }
.hud-btn.sprint.go { background: rgba(255, 211, 77, 0.7); }
/* (A dog's senses) her Sniff, held: its own place left of Sprint, level with it, out of the column (no slot to spare), clear of the corner
   map on a 360 px phone (hud.js keeps its edge arrows off it too: SNIFF) */
.hud-btn.sniff { position: absolute; right: calc(${SNIFF.right}px + env(safe-area-inset-right)); bottom: calc(${SNIFF.bottom}px + env(safe-area-inset-bottom));
  width: ${SNIFF.size}px; height: ${SNIFF.size}px; font-size: 11px; background: rgba(40, 150, 160, 0.55); }
.hud-btn.sniff .i { font-size: 20px; }
.hud-btn.sniff.held { background: rgba(255, 211, 77, 0.7); transform: scale(0.94); box-shadow: 0 0 14px 3px rgba(255, 220, 120, 0.55); }
.hud-btn.sprint.low { opacity: 0.6; }
.pea-bar { position: absolute; left: 50%; top: calc(${BAR_TOP.plain}px + env(safe-area-inset-top)); width: 230px; margin-left: -115px;
  padding: 21px 10px 7px; border-radius: 16px; box-sizing: border-box; display: flex; align-items: center; gap: 7px; opacity: 0;   /* (Fix looks: its words inside the glass, over the track) */
  transform: translateY(-4px); transition: opacity 0.25s ease, transform 0.25s ease; }
.tug-on .pea-bar { top: calc(${BAR_TOP.tug}px + env(safe-area-inset-top)); }   /* (a tug match's rope bar in its place: hud.js TUG_TOP) */
.pea-bar.on { opacity: 1; transform: none; }
.pea-bar .end { font-size: 15px; line-height: 1; }
.pea-bar .track { position: relative; flex: 1; height: 10px; border-radius: 5px; background: rgba(255, 255, 255, 0.22); }
.pea-bar .fill { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; border-radius: 5px; background: #38bdf8;
  transform-origin: left center; transform: scaleX(0); transition: transform 0.12s linear; }
.pea-bar .knot { position: absolute; top: 50%; left: 0; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35); transition: transform 0.12s linear; }
.pea-bar .label { position: absolute; left: 0; right: 0; top: -17px; text-align: center; font-size: 11px; font-weight: 800;
  letter-spacing: 0.04em; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5); }
.pea-bar.won .fill { background: #ffd34d; }
.pea-bar.wriggle .fill { background: #f5783c; }   /* (Peanut's Loop, Task 3) the wriggle: Bite's orange */
/* (Victor's note, 2026-12-20: "The wriggle to get out isn't obvious enough") his grab on: a big prompt in the bar's place, its fill,
   and Bite pulsing */
.pea-free { position: absolute; left: 50%; top: calc(${BAR_TOP.plain - 30}px + env(safe-area-inset-top)); width: min(320px, calc(100% - 32px));
  transform: translate(-50%, -6px) scale(0.96); padding: 12px 16px 14px; border-radius: 20px; box-sizing: border-box; text-align: center;
  color: #fff; font: 800 21px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
  background: rgba(170, 64, 20, 0.62); opacity: 0; pointer-events: none; transition: opacity 0.2s ease, transform 0.2s ease; }
.pea-free.on { opacity: 1; transform: translate(-50%, 0) scale(1); }
.pea-free .track { display: block; position: relative; height: 12px; margin-top: 10px; border-radius: 6px; background: rgba(255, 255, 255, 0.25); overflow: hidden; }
.pea-free .fill { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; background: #ffd34d; transform-origin: left center;
  transform: scaleX(0); transition: transform 0.12s linear; }
.hud-btn.bite.pulse { animation: pea-free 0.5s ease-in-out infinite; }
@keyframes pea-free { 0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(245, 120, 60, 0); }
  50% { transform: scale(1.14); box-shadow: 0 0 16px 6px rgba(245, 120, 60, 0.75); } }
.pea-dim { position: fixed; inset: 0; z-index: 40; background: rgba(8, 11, 15, 0.42); touch-action: none; }
.pea-card { position: fixed; left: 50%; top: 50%; z-index: 41; width: min(330px, calc(100% - 32px)); box-sizing: border-box;
  transform: translate(-50%, -46%); opacity: 0; transition: opacity 0.35s ease, transform 0.35s ease;
  max-height: calc(100% - 24px); overflow-y: auto; padding: 20px 20px 18px; border-radius: 22px; color: #fff; text-align: center;
  font: 600 13px/1.3 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; user-select: none; -webkit-user-select: none;
  background: rgba(18, 22, 26, 0.5); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 10px 34px rgba(0, 0, 0, 0.32); }
.pea-card.on { opacity: 1; transform: translate(-50%, -50%); }
.pea-card .picture { display: block; width: 100%; aspect-ratio: 8 / 5; margin: -4px 0 12px; border-radius: 14px; object-fit: cover;
  background: rgba(255, 196, 120, 0.14); }
.pea-card .diary { display: flex; flex-direction: column; gap: 3px; margin: 0 0 12px; text-align: left; font-size: 13px; font-weight: 500; }
.pea-card .diary b { font-weight: 800; color: #ffd34d; margin-right: 6px; }
.pea-card .title { font-size: 13px; opacity: 0.75; }
.pea-card .dayline { margin: 2px 0 4px; font-size: 13px; font-weight: 700; opacity: 0.8; }
.pea-card .label { margin-top: 6px; font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.7; }
.pea-card .total { margin: 0 0 2px; font-size: 54px; line-height: 1.05; font-weight: 800; color: #ffd34d;
  text-shadow: 0 2px 14px rgba(255, 186, 40, 0.45); }
.pea-card .chaos { margin: 0 0 6px; font-size: 14px; font-weight: 700; }
.pea-card .stash { margin: -2px 0 8px; font-size: 13px; font-weight: 600; opacity: 0.9; }
.pea-card .walk, .pea-card .park { margin: -2px 0 8px; font-size: 13px; font-weight: 600; opacity: 0.9; }
.pea-card .wants { margin-top: 8px; font-size: 17px; font-weight: 800; }
.pea-card .mood { margin: 0 0 12px; font-size: 13px; }
.pea-card .moments { margin-top: 10px; font-size: 13px; }
.pea-card .rows { display: flex; flex-direction: column; gap: 4px; text-align: left; font-size: 13px; margin-top: 4px; }
.pea-card .row::before { content: '🏅 '; }
.pea-card .row.none { opacity: 0.6; text-align: center; }
.pea-card .row.none::before { content: ''; }
.pea-card .funny { margin-top: 12px; font-size: 14px; }
/* (Language Switch) Chinese: no letter-spacing, and the body text's 800 at 700 (heavy CJK at this size blots); the big Chaos
   number keeps its 800 */
.pea-bar .label:lang(zh), .pea-card .label:lang(zh) { letter-spacing: 0; font-weight: 700; }
.pea-card .diary b:lang(zh), .pea-card .wants:lang(zh), .pea-card button:lang(zh) { font-weight: 700; }
.pea-card .finds { margin-top: 10px; font-size: 13.5px; font-weight: 800; color: #ffd98a; }
.pea-card .finds div + div { margin-top: 2px; font-size: 12.5px; font-weight: 600; color: #fff; opacity: 0.85; }
.pea-card button { margin-top: 14px; width: 100%; height: 48px; border-radius: 24px; border: 1.5px solid rgba(255, 255, 255, 0.75);
  background: rgba(245, 165, 36, 0.6); color: #fff; font: inherit; font-size: 16px; font-weight: 800; cursor: pointer;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.pea-card .btns { display: flex; gap: 10px; margin-top: 14px; }
.pea-card .btns button { margin-top: 0; }
.pea-card button.share { flex: 0 0 36%; width: auto; background: rgba(255, 255, 255, 0.12); font-size: 15px; font-weight: 700; }
`;
export const BUTTONS_EN = { whine: ['🥺', 'Whine'], bite: ['🦷', 'Bite'], drop: ['⬇️', 'Drop'], sprint: ['💨', 'Sprint'], wee: ['💧', 'Wee'],
  poo: ['💩', 'Poo'], sniff: ['👃', 'Sniff'] };
export const BUTTONS = overlayLabels(BUTTONS_EN, ZH.BUTTONS);
export const BAR_EN = { won: 'Won the pull!', pull: 'Tug of war', wriggle: 'Wriggle! Tap Bite!', free: 'Wriggle free! Tap Bite fast!' };
export const BAR = overlay(BAR_EN, ZH.BAR);
const WON = BAR.won, PULL = BAR.pull, WRIGGLE = BAR.wriggle, FREE = BAR.free;
const BITE = BUTTONS.bite, DROP = BUTTONS.drop;
const NEED = { wee: BUTTONS.wee, poo: BUTTONS.poo };

function style(doc) {
  if (doc.getElementById('pea-style')) return;
  const s = doc.createElement('style');
  s.id = 'pea-style'; s.textContent = STYLE;
  doc.head.appendChild(s);
}

export function peanutHud(hud) {
  const doc = hud.root.ownerDocument, slot = b => b.parentElement;
  style(doc);
  const button = (cls, action, icon, text) => {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = `hud-btn hud-glass pea ${cls} off`; b.dataset.action = action;
    b.innerHTML = `<span class="i">${icon}</span><span class="t">${text}</span>`;
    return b;
  };
  const whine = button('whine', 'whine', ...BUTTONS.whine), bite = button('bite', 'bite', ...BITE);
  const sprint = button('sprint', 'sprint', ...BUTTONS.sprint), need = button('need', 'go', NEED.poo[0], NEED.poo[1]);
  slot(hud.pat).appendChild(whine); slot(hud.treat).appendChild(bite); slot(hud.sit).appendChild(sprint);
  slot(hud.pull).appendChild(need);
  const sniff = button('sniff', 'sniff', ...BUTTONS.sniff);
  hud.root.appendChild(sniff);
  const bar = doc.createElement('div');
  bar.className = 'pea-bar hud-glass';
  bar.innerHTML = '<span class="end">🧍</span><span class="track"><span class="fill"></span><span class="knot"></span>' +
    '<span class="label"></span></span><span class="end">🐶</span>';
  hud.root.appendChild(bar);
  const plan = doc.createElement('div');
  plan.className = 'pea-plan hud-glass';
  hud.root.append(plan);
  const free = doc.createElement('div');
  free.className = 'pea-free';
  free.innerHTML = '<span class="w"></span><span class="track"><span class="fill"></span></span>';
  free.querySelector('.w').textContent = FREE;
  hud.root.append(free);
  const ph = { hud, whine, bite, sprint, need, sniff, sniffHeld: false, whineHeld: false, needIcon: need.querySelector('.i'), needText: need.querySelector('.t'), held: false, bar, fill: bar.querySelector('.fill'), knot: bar.querySelector('.knot'),
    label: bar.querySelector('.label'), track: bar.querySelector('.track'), plan, free, freeFill: free.querySelector('.fill'),
    biteIcon: bite.querySelector('.i'), biteText: bite.querySelector('.t'),
    last: { on: false, bite: null, dim: false, drop: null, whine: null, bar: false, k: -1, kind: '', sprint: null, sk: -1, go: null, low: null, plan: '',
      need: null, ask: null, chain: -1, sniff: null, sniffing: null, free: false, fk: -1 } };
  let finger = null;
  sprint.addEventListener('pointerdown', e => { finger = e.pointerId; ph.held = true; });
  let paw = null;
  whine.addEventListener('pointerdown', e => { paw = e.pointerId; ph.whineHeld = true; });
  let nose = null;
  sniff.addEventListener('pointerdown', e => { nose = e.pointerId; ph.sniffHeld = true; });
  const up = e => {
    if (e.pointerId === finger) { finger = null; ph.held = false; }
    if (e.pointerId === nose) { nose = null; ph.sniffHeld = false; }
    if (e.pointerId === paw) { paw = null; ph.whineHeld = false; }
  };
  const win = doc.defaultView || globalThis;
  win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up);
  win.addEventListener('blur', () => { nose = null; ph.sniffHeld = false; paw = null; ph.whineHeld = false; });
  return ph;
}

export function setPeanut(ph, on) {
  ph.hud.root.classList.toggle('as-peanut', !!on);
  ph.hud.peanut = !!on;
  ph.last.on = !!on;
}

export function renderPeanutHud(ph, b, plan = '', chain = -1) {
  const last = ph.last;
  if (!last.on) return;
  const dim = !b.bite && !!b.biteDim, bite = !!b.bite || dim, whine = !!b.whine, drop = !!b.drop;
  if (bite !== last.bite) { ph.bite.classList.toggle('off', !bite); last.bite = bite; }
  if (dim !== last.dim) { ph.bite.classList.toggle('dim', dim); last.dim = dim; }
  if (drop !== last.drop) {
    const w = drop ? DROP : BITE;
    ph.biteIcon.textContent = w[0]; ph.biteText.textContent = w[1];
    ph.bite.classList.toggle('drop', drop); last.drop = drop;
  }
  if (plan !== last.plan) {
    if (plan) {
      const end = / (\S+ \d+ s)$/.exec(plan);
      ph.plan.textContent = end ? plan.slice(0, -end[1].length) : plan;
      if (end) { const s = ph.plan.ownerDocument.createElement('span'); s.style.whiteSpace = 'nowrap'; s.textContent = end[1]; ph.plan.append(s); }
    }
    if (!plan !== !last.plan) ph.plan.classList.toggle('on', !!plan);
    last.plan = plan;
  }
  const ck = chain >= 0 ? Math.round(chain * 50) / 50 : -1;
  if (ck !== last.chain) {
    if ((ck >= 0) !== (last.chain >= 0)) ph.plan.classList.toggle('chain', ck >= 0);
    if (ck >= 0) ph.plan.style.setProperty('--k', String(ck));
    last.chain = ck;
  }
  if (whine !== last.whine) { ph.whine.classList.toggle('off', !whine); last.whine = whine; }
  const ask = !!b.ask;
  if (ask !== last.ask) { ph.whine.classList.toggle('ask', ask); last.ask = ask; }
  const need = NEED[b.go] ? b.go : null;
  if (need !== last.need) {
    if (need) { ph.needIcon.textContent = NEED[need][0]; ph.needText.textContent = NEED[need][1]; }
    if (!need !== !last.need) ph.need.classList.toggle('off', !need);
    last.need = need;
  }
  const sp = !!b.sprint, sk = Math.round(Math.min(1, Math.max(0, b.sprintK)) * 40) / 40, go = !!b.sprinting, low = sk < 0.25 && !go;
  if (sp !== last.sprint) { ph.sprint.classList.toggle('off', !sp); last.sprint = sp; }
  if (sk !== last.sk) { ph.sprint.style.setProperty('--k', String(sk)); last.sk = sk; }
  if (go !== last.go) { ph.sprint.classList.toggle('go', go); last.go = go; }
  if (low !== last.low) { ph.sprint.classList.toggle('low', low); last.low = low; }
  const sn = !!b.sniff, sning = sn && !!b.sniffing;
  if (sn !== last.sniff) { ph.sniff.classList.toggle('off', !sn); hudSniff(ph.hud, sn); last.sniff = sn; }
  if (sning !== last.sniffing) { ph.sniff.classList.toggle('held', sning); last.sniffing = sning; }
  const kind = b.wriggle >= 0 ? 'wriggle' : b.won ? 'won' : 'pull', k = kind === 'won' ? 1 : kind === 'wriggle' ? b.wriggle : b.bar;
  const free = kind === 'wriggle';
  if (free !== last.free) { ph.free.classList.toggle('on', free); ph.bite.classList.toggle('pulse', free); last.free = free; }
  const fk = free ? Math.round(Math.min(1, Math.max(0, k)) * 50) / 50 : -1;
  if (fk !== last.fk) { if (free) ph.freeFill.style.transform = `scaleX(${fk})`; last.fk = fk; }
  const on = kind === 'won' || (kind === 'pull' && k > 0.02);
  if (on !== last.bar) { ph.bar.classList.toggle('on', on); last.bar = on; }
  if (kind !== last.kind) {
    ph.bar.classList.toggle('won', kind === 'won');
    ph.bar.classList.toggle('wriggle', kind === 'wriggle');
    ph.label.textContent = kind === 'won' ? WON : kind === 'wriggle' ? WRIGGLE : PULL;
    last.kind = kind;
  }
  const q = Math.round(Math.min(1, Math.max(0, k)) * 50) / 50;
  if (q !== last.k) {
    ph.fill.style.transform = `scaleX(${q})`;
    ph.knot.style.transform = `translateX(${Math.round(q * (ph.track.clientWidth || 150))}px)`;
    last.k = q;
  }
}

export function peanutClear(ph) {
  if (!ph.last.on || !ph.last.bar) return 0;
  const h = ph.barH || (ph.barH = ph.bar.offsetHeight);
  return (ph.hud.root.classList.contains('tug-on') ? BAR_TOP.tug : BAR_TOP.plain) + h + BAR_GAP;
}

export function showPeanutCard(root, score, owner, { again = () => location.reload(), picture = null, dayText = null, finds = null, close = null, nav = globalThis.navigator, loc } = {}) {
  const doc = root.ownerDocument;
  style(doc);
  const dim = doc.createElement('div'), card = doc.createElement('div');
  dim.className = 'pea-dim'; card.className = 'pea-card';
  for (const node of [dim, card]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    node.addEventListener(type, e => e.stopPropagation());
  }
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  if (picture) card.appendChild(pictureOf(doc, picture, 'picture'));
  if (score.diary && score.diary.length) {
    const diary = el('div', 'diary');
    for (const l of score.diary) {
      const row = el('div', 'line', (lang() === 'zh' ? '' : ' ') + l.text), at = el('b', '', l.at);
      row.prepend(at);
      diary.appendChild(row);
    }
    card.appendChild(diary);
  }
  card.appendChild(el('div', 'title', CARD.title));
  if (dayText) card.appendChild(el('div', 'dayline', dayText));
  const wants = score.wants ? wantsLine(score.wants.got.length, score.wants.of) : '';
  if (wants) card.appendChild(el('div', 'wants', wants));
  card.appendChild(el('div', 'label', CARD.chaos));
  card.appendChild(el('div', 'total', String(score.chaos.total)));
  const counts = chaosLine(score.chaos);
  if (counts) card.appendChild(el('div', 'chaos', counts));
  const stash = stashLine(score.stash, score.who);
  if (stash) card.appendChild(el('div', 'stash', stash));
  const walk = walkLine(score.walk, owner);
  if (walk) card.appendChild(el('div', 'walk', walk));
  const park = parkLine(score.park);
  if (park) card.appendChild(el('div', 'park', park));
  if (score.boss) card.appendChild(el('div', 'park', score.boss));
  if (Number.isFinite(score.mood)) card.appendChild(el('div', 'mood', moodLine(owner, score.mood)));
  card.appendChild(el('div', 'label', CARD.badges));
  const rows = el('div', 'rows');
  for (const name of score.badges) rows.appendChild(el('div', 'row', name));
  if (!score.badges.length) rows.appendChild(el('div', 'row none', CARD.none));
  card.append(rows);
  const moments = finds ? '' : momentsLine(score.moments);
  if (moments) card.appendChild(el('div', 'moments', moments));
  if (skippedShort(score.skipped)) card.appendChild(el('div', 'moments', skippedShort(score.skipped)));
  const funny = funnyLine(score, owner);
  card.append(el('div', 'funny', funny));
  if (finds) card.append(findsBlock(doc, finds));
  const btn = el('button', '', CARD.again);
  btn.type = 'button';
  btn.addEventListener('click', () => again());
  card.appendChild(btn);
  const image = canShare(nav) ? shareCard({ side: 'peanut', title: CARD.title, line: funny, chaos: score.chaos.total, label: CARD.chaos, counts, found: finds && finds.card, name: END.shareTitle, photo: close }) : null;
  if (image) image.catch(() => {});
  addShare(card, { line: funny, image, picture, nav, loc, beside: btn });
  root.appendChild(dim); root.appendChild(card);
  requestAnimationFrame(() => card.classList.add('on'));
  return card;
}
