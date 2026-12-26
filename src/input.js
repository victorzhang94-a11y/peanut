import { TUNE } from './tune.js?v=dc17f8a';

const WAY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
const SPACE = ['dodge', 'bossGrab', 'context', 'pull'], SIDE = ['bossGrab', 'bag', 'pat'];

const STICK_RADIUS = 55;

export function createInput(root) {
  const stick = { x: 0, y: 0, push: 0 };
  const handlers = {}, swipes = {}, taps = {}, down = {}, pressed = {}, forgets = [];
  let id = null, ox = 0, oy = 0;

  for (const el of root.querySelectorAll('[data-action]')) {
    const name = el.dataset.action;
    let sid = null, sx = 0, sy = 0, ox0 = 0, oy0 = 0, swiped = false;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      sid = e.pointerId; sx = ox0 = e.clientX; sy = oy0 = e.clientY; swiped = false;
      down[name] = true; pressed[name] = true;
      try { el.setPointerCapture(e.pointerId); } catch (err) {  }
      for (const fn of handlers[name] || []) fn(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== sid) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) < TUNE.cozy.jobs.swipePx || Math.abs(dx) < Math.abs(dy)) return;
      sx = e.clientX; sy = e.clientY; swiped = true;
      for (const fn of swipes[name] || []) fn(e);
    });
    const lift = (e) => {
      if (e.pointerId !== sid) return;
      sid = null; down[name] = false;
      try { if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (err) {  }
      if (e.type === 'pointerup' && !swiped && Math.hypot(e.clientX - ox0, e.clientY - oy0) < TUNE.cozy.jobs.swipePx) {
        for (const fn of taps[name] || []) fn(e);
      }
    };
    const drop = (e) => { if (e.pointerId === sid) { sid = null; down[name] = false; } };
    el.addEventListener('pointerup', lift);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('lostpointercapture', drop);
    forgets.push(() => { sid = null; down[name] = false; pressed[name] = false; });
  }
  const release = () => { for (const f of forgets) f(); };
  window.addEventListener('blur', release);
  root.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId; ox = e.clientX; oy = e.clientY;
    stick.x = 0; stick.y = 0; stick.push = 0;
    try { root.setPointerCapture(e.pointerId); } catch (err) {  }
  });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let dx = (e.clientX - ox) / STICK_RADIUS, dy = (e.clientY - oy) / STICK_RADIUS;
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    stick.x = dx; stick.y = dy; stick.push = Math.min(1, Math.max(0, (l - 1) / (TUNE.jog.reach - 1)));
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null; stick.x = 0; stick.y = 0; stick.push = 0;
    try { if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId); } catch (err) {  }
  };
  const keys = new Set(), byKey = {};
  let shift = false;
  const steer = () => {
    if (id !== null) return;
    let x = 0, y = 0;
    for (const k of keys) { x += WAY[k][0]; y += WAY[k][1]; }
    const l = Math.hypot(x, y) || 1;
    stick.push = keys.size && shift ? 1 : 0;
    stick.x = Math.max(-1, Math.min(1, x)) / Math.max(1, l); stick.y = Math.max(-1, Math.min(1, y)) / Math.max(1, l);
  };
  forgets.push(() => { id = null; stick.x = 0; stick.y = 0; stick.push = 0; });
  forgets.push(() => { if (keys.size) { keys.clear(); steer(); } });
  const showing = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.2 && s.pointerEvents !== 'none'; };
  const press = (el, type) => el.dispatchEvent(new PointerEvent(type, { pointerId: 900, bubbles: true, cancelable: true }));
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === 'Shift') { shift = true; steer(); return; }
    if (WAY[k]) { keys.add(k); steer(); e.preventDefault(); return; }
    if ((k !== ' ' && k !== 'x') || e.repeat) return;
    const el = (k === ' ' ? SPACE : SIDE).map(n => root.querySelector(`[data-action="${n}"]`)).find(b => b && showing(b));
    if (!el) return;
    e.preventDefault();
    byKey[k] = el; press(el, 'pointerdown');
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Shift') { shift = false; steer(); }
    if (keys.delete(k)) steer();
    if (byKey[k]) { press(byKey[k], 'pointerup'); byKey[k] = null; }
  });
  window.addEventListener('blur', () => { keys.clear(); shift = false; steer(); for (const k in byKey) if (byKey[k]) { press(byKey[k], 'pointercancel'); byKey[k] = null; } });
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);

  return {
    stick,
    onAction(name, fn) { (handlers[name] || (handlers[name] = [])).push(fn); },
    onTap(name, fn) { (taps[name] || (taps[name] = [])).push(fn); },
    release,
    onSwipe(name, fn) { (swipes[name] || (swipes[name] = [])).push(fn); },
    held(name) { const on = !!(down[name] || pressed[name]); pressed[name] = false; return on; },
  };
}
