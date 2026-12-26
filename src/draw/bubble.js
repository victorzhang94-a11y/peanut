import { screenPoint } from './characters.js?v=dc17f8a';
import { ease } from '../ease.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';
import { HUD } from '../hud.js?v=dc17f8a';
import { statusIcon } from '../hermoments.js?v=dc17f8a';
import { ICONS, bubbleFor } from '../hints.js?v=dc17f8a';

export { ICONS, bubbleFor };
export const TELL = '💩💢';
export const CALL = HUD.call;
const STYLE = `
.bubbles { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 0; }
.bubble { position: absolute; left: 0; top: 0; width: 46px; height: 46px; margin: -54px 0 0 -23px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 24px; line-height: 1;
  background: rgba(255, 255, 255, 0.34); -webkit-backdrop-filter: blur(9px); backdrop-filter: blur(9px);
  border: 1px solid rgba(255, 255, 255, 0.6); box-shadow: 0 3px 12px rgba(0, 0, 0, 0.18); opacity: 0; will-change: transform, opacity; }
.bubble::after { content: ''; position: absolute; left: 50%; bottom: -7px; width: 9px; height: 9px; margin-left: -5px;
  border-radius: 50%; background: rgba(255, 255, 255, 0.34); border: 1px solid rgba(255, 255, 255, 0.6);
  -webkit-backdrop-filter: blur(9px); backdrop-filter: blur(9px); }
.bubble.tick { color: #2fb344; font-size: 30px; font-weight: 700; }
.bubble.say { width: auto; height: auto; margin: 0; padding: 4px 9px; border-radius: 14px; font-size: 21px; white-space: nowrap;
  background: #fff; border: 1px solid rgba(0, 0, 0, 0.12); -webkit-backdrop-filter: none; backdrop-filter: none; }
.bubble.say.call { padding: 6px 14px; border-radius: 18px; font-size: 32px; font-weight: 800; color: #2a2a2a; }
.bubble.loop { width: auto; height: auto; margin: 0; padding: 5px 11px 5px 8px; border-radius: 16px; gap: 5px; white-space: nowrap;
  font: 700 15px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #2a2016; background: rgba(255, 246, 225, 0.86);
  border: 2px solid rgba(240, 160, 40, 0.95); box-shadow: 0 3px 12px rgba(0, 0, 0, 0.22); }
.bubble.loop .i { font-size: 18px; }
.bubble.loop::after { bottom: -8px; width: 8px; height: 8px; background: rgba(255, 246, 225, 0.86); border: 2px solid rgba(240, 160, 40, 0.95); }
.bubble.loop:lang(zh) { font-weight: 700; }
.bubble.say::after { left: 50%; bottom: -8px; width: 0; height: 0; margin-left: -7px; border-radius: 0; background: none;
  border: 8px solid transparent; border-top-color: #fff; border-bottom: 0; -webkit-backdrop-filter: none; backdrop-filter: none; }
`;
const WHO = ['dog', 'owner'];
const MID = 31;
const LAYERS = new WeakMap();
const _p = { x: 0, y: 0, behind: false };

function layer(view, root) {
  let L = LAYERS.get(view);
  if (L && L.root === root) return L;
  if (L) { L.el.remove(); L.off(); }
  const doc = root.ownerDocument;
  if (!doc.getElementById('bubble-style')) {
    const st = doc.createElement('style');
    st.id = 'bubble-style';
    st.textContent = STYLE;
    doc.head.appendChild(st);
  }
  const el = doc.createElement('div');
  el.className = 'bubbles';
  root.insertBefore(el, root.firstChild);
  L = { root, el, items: {}, shown: [], w: 0, h: 0, sized: false, off: () => {} };
  const stale = () => { L.sized = false; }, win = doc.defaultView;
  const ro = win && win.ResizeObserver ? new win.ResizeObserver(stale) : null;
  if (ro) ro.observe(root);
  if (win) win.addEventListener('resize', stale);
  L.off = () => { if (ro) ro.disconnect(); if (win) win.removeEventListener('resize', stale); };
  for (const who of WHO) {
    const b = doc.createElement('div'), icon = doc.createElement('span');
    b.className = 'bubble';
    b.append(icon);
    el.appendChild(b);
    L.items[who] = { el: b, icon, kind: null, a: 0, on: false, x: 0, y: 0, text: '', style: '', op: '',
      rec: { who, kind: '', x: 0, y: 0, feet: { x: 0, y: 0 }, mid: { x: 0, y: 0 } } };
  }
  const t = doc.createElement('div');
  t.className = 'bubble say';
  t.textContent = TELL;
  el.appendChild(t);
  L.tell = { el: t, body: null, a: 0, on: false, style: '', op: '', w: 0, h: 0 };
  const c = doc.createElement('div');
  c.className = 'bubble say call';
  c.textContent = CALL;
  el.appendChild(c);
  L.call = { el: c, body: null, a: 0, on: false, style: '', op: '', w: 0, h: 0 };
  const b = doc.createElement('div'), bi = doc.createElement('span');
  b.className = 'bubble busy';
  b.appendChild(bi);
  el.appendChild(b);
  L.busy = { el: b, icon: bi, text: '', a: 0, on: false, style: '', op: '', mid: { x: 0, y: 0 } };
  const lp = doc.createElement('div'), li = doc.createElement('span'), lt = doc.createElement('span');
  lp.className = 'bubble loop'; li.className = 'i';
  lp.append(li, lt);
  el.appendChild(lp);
  L.loop = { el: lp, icon: li, words: lt, text: '', a: 0, on: false, style: '', op: '', w: 0, h: 0,
    rec: { who: 'dog', kind: 'loop', hw: 0, hh: 0, x: 0, y: 0, feet: { x: 0, y: 0 }, mid: { x: 0, y: 0 } } };
  LAYERS.set(view, L);
  return L;
}

export function drawBubbles(view, game, dt = 0, root = typeof document !== 'undefined' ? document.body : null, loop = null, held = false, lapAt = null) {
  if (!root || !view.camera) return [];
  const L = layer(view, root), B = TUNE.wants.bubble;
  if (!L.sized) { L.w = root.clientWidth || innerWidth; L.h = root.clientHeight || innerHeight; L.sized = true; }
  const W = L.w, H = L.h;
  L.shown.length = 0;
  for (const who of WHO) {
    const body = who === 'dog' ? game.dog : game.owner, it = L.items[who], kind = body && !((loop || held) && who === 'dog') ? bubbleFor(body) : null;
    if (kind) it.kind = kind;
    it.a = dt > 0 ? ease(it.a, kind ? 1 : 0, B.pop, dt) : (kind ? 1 : 0);
    if (!kind && it.a < 0.02) it.a = 0;
    if (!(it.a > 0 && it.kind)) { hide(it); continue; }
    const spot = who === 'dog' && lapAt ? lapAt : body;
    screenPoint(view, spot.x, spot.z, B[who], view.camera, _p);
    if (_p.behind) { hide(it); continue; }
    it.x = (_p.x + 1) / 2 * W; it.y = (1 - _p.y) / 2 * H;
    const k = it.a, pop = k < 1 ? 0.6 + 0.4 * k + 0.12 * Math.sin(Math.PI * k) : 1;
    const style = `translate(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px) scale(${pop.toFixed(3)})`, op = k.toFixed(2);
    if (it.style !== style) { it.el.style.transform = style; it.style = style; }
    if (it.op !== op) { it.el.style.opacity = op; it.op = op; }
    const text = ICONS[it.kind];
    if (it.text !== text) { it.icon.textContent = text; it.text = text; it.el.classList.toggle('tick', it.kind === 'tick'); }
    if (!it.on) { it.el.classList.add('on'); it.on = true; }
    if (!kind) continue;
    const r = it.rec;
    screenPoint(view, spot.x, spot.z, 0, view.camera, _p);
    r.kind = kind; r.x = it.x; r.y = it.y; r.feet.x = (_p.x + 1) / 2 * W; r.feet.y = (1 - _p.y) / 2 * H;
    r.mid.x = it.x; r.mid.y = it.y - MID;
    L.shown.push(r);
  }
  tell(L, view, game, dt, W, H, B);
  call(L, view, game, dt, W, H, B);
  busy(L, view, game, dt, W, H, B);
  loopBubble(L, view, game, dt, W, H, B, loop);
  return L.shown;
}

function tell(L, view, game, dt, W, H, B) {
  const it = L.tell, cast = game.cast || [];
  let who = null;
  for (let i = 0; i < cast.length; i++) if (cast[i].tellingOff) { who = cast[i]; break; }
  if (who) it.body = who;
  it.a = dt > 0 ? ease(it.a, who ? 1 : 0, B.pop, dt) : (who ? 1 : 0);
  if (!who && it.a < 0.02) it.a = 0;
  place(it, view, it.a > 0 ? it.body : null, TUNE.poo.see.bubbleUp, W, H);
}
function call(L, view, game, dt, W, H, B) {
  const it = L.call, o = game.owner, on = !!(o && o.callT > 0);
  if (on) it.body = o;
  it.a = dt > 0 ? ease(it.a, on ? 1 : 0, B.pop, dt) : (on ? 1 : 0);
  if (!on && it.a < 0.02) it.a = 0;
  place(it, view, it.a > 0 ? it.body : null, B.owner, W, H, L.items.owner.on ? MID * 2 : 0);
}
function busy(L, view, game, dt, W, H, B) {
  const it = L.busy, d = game.dog, icon = d ? statusIcon(game) : '';
  if (icon && it.text !== icon) { it.icon.textContent = icon; it.text = icon; }
  it.a = dt > 0 ? ease(it.a, icon ? 1 : 0, B.pop, dt) : (icon ? 1 : 0);
  if (!icon && it.a < 0.02) it.a = 0;
  if (!(it.a > 0) || !d) { hideBusy(it); return; }
  screenPoint(view, d.x, d.z, B.dog, view.camera, _p);
  if (_p.behind) { hideBusy(it); return; }
  const x = (_p.x + 1) / 2 * W, y = (1 - _p.y) / 2 * H, k = it.a, pop = k < 1 ? 0.6 + 0.4 * k + 0.12 * Math.sin(Math.PI * k) : 1;
  const style = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${pop.toFixed(3)})`, op = k.toFixed(2);
  if (it.style !== style) { it.el.style.transform = style; it.style = style; }
  if (it.op !== op) { it.el.style.opacity = op; it.op = op; }
  if (!it.on) { it.el.classList.add('on'); it.on = true; }
  it.mid.x = x; it.mid.y = y - MID;
}
function hideBusy(it) {
  it.a = 0;
  if (!it.on) return;
  it.el.classList.remove('on'); it.el.style.opacity = '0'; it.op = '0'; it.style = ''; it.on = false;
}

function loopBubble(L, view, game, dt, W, H, B, loop) {
  const it = L.loop, d = game.dog, text = loop ? loop.icon + ' ' + loop.text : '';
  if (loop && it.text !== text) { it.icon.textContent = loop.icon; it.words.textContent = loop.text; it.text = text; it.w = 0; }
  it.a = dt > 0 ? ease(it.a, loop ? 1 : 0, B.pop, dt) : (loop ? 1 : 0);
  if (!loop && it.a < 0.02) it.a = 0;
  if (!(it.a > 0) || !d) { hideLoop(it); return; }
  screenPoint(view, d.x, d.z, B.dog, view.camera, _p);
  if (_p.behind) { hideLoop(it); return; }
  if (!it.on) { it.el.classList.add('on'); it.on = true; }
  if (!it.w) { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; }
  const cx = (_p.x + 1) / 2 * W, top = (1 - _p.y) / 2 * H - it.h - 8, k = it.a;
  const x = Math.max(4, Math.min(W - it.w - 4, cx - it.w / 2));
  const pop = k < 1 ? 0.6 + 0.4 * k + 0.12 * Math.sin(Math.PI * k) : 1;
  const style = `translate(${x.toFixed(1)}px, ${top.toFixed(1)}px) scale(${pop.toFixed(3)})`, op = k.toFixed(2);
  if (it.style !== style) { it.el.style.transform = style; it.style = style; }
  if (it.op !== op) { it.el.style.opacity = op; it.op = op; }
  if (!loop) return;
  const r = it.rec;
  r.x = cx; r.y = top + it.h; r.mid.x = x + it.w / 2; r.mid.y = top + it.h / 2; r.hw = it.w / 2; r.hh = it.h / 2;
  screenPoint(view, d.x, d.z, 0, view.camera, _p);
  r.feet.x = (_p.x + 1) / 2 * W; r.feet.y = (1 - _p.y) / 2 * H;
  L.shown.push(r);
}
function hideLoop(it) {
  it.a = 0;
  if (!it.on) return;
  it.el.classList.remove('on'); it.el.style.opacity = '0'; it.op = '0'; it.style = ''; it.on = false;
}

export function busyMid(view) {
  const L = LAYERS.get(view);
  return L && L.busy.on ? L.busy.mid : null;
}

function place(it, view, body, up, W, H, lift = 0) {
  if (!body) { hideTell(it); return; }
  screenPoint(view, body.x, body.z, up, view.camera, _p);
  if (_p.behind) { hideTell(it); return; }
  if (!it.on) { it.el.style.opacity = '0'; it.el.classList.add('on'); it.on = true; it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; }
  const x = (_p.x + 1) / 2 * W - it.w / 2, y = (1 - _p.y) / 2 * H - it.h - 8 - lift, k = it.a;
  const pop = k < 1 ? 0.6 + 0.4 * k + 0.12 * Math.sin(Math.PI * k) : 1;
  const style = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${pop.toFixed(3)})`, op = k.toFixed(2);
  if (it.style !== style) { it.el.style.transform = style; it.style = style; }
  if (it.op !== op) { it.el.style.opacity = op; it.op = op; }
}
function hideTell(it) {
  if (!it.on) { it.a = 0; return; }
  it.el.classList.remove('on'); it.el.style.opacity = '0'; it.op = '0'; it.style = ''; it.on = false; it.a = 0; it.body = null;
}

function hide(it) {
  if (!it.on) return;
  it.el.classList.remove('on'); it.el.style.opacity = '0'; it.op = '0'; it.on = false; it.a = 0; it.kind = null;
}
