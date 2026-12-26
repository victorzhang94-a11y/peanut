import { TUNE } from './tune.js?v=dc17f8a';

export function createBuzz(win = globalThis.window, doc = globalThis.document) {
  const nav = win && win.navigator, bz = { how: '', nav, label: null, wantAt: -Infinity, ticks: 0 };
  try {
    if (nav && typeof nav.vibrate === 'function') { bz.how = 'vibrate'; return bz; }
    if (!doc || !doc.createElement || !doc.body) return bz;
    const input = doc.createElement('input');
    input.type = 'checkbox';
    if (!('switch' in input)) return bz;
    input.setAttribute('switch', '');
    const label = doc.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
    label.appendChild(input);
    doc.body.appendChild(label);
    bz.label = label; bz.how = 'switch';
    const fire = () => {
      if (performance.now() / 1000 - bz.wantAt > TUNE.feel.buzz.late) return;
      bz.wantAt = -Infinity;
      try { label.click(); bz.ticks++; } catch (e) {  }
    };
    win.addEventListener('pointerup', fire, true);
    win.addEventListener('touchend', fire, true);
  } catch (e) { bz.how = ''; }
  return bz;
}

export function buzz(bz, pattern, muted = false, now = performance.now() / 1000) {
  if (!bz || !pattern || muted) return '';
  try {
    if (bz.how === 'vibrate') { bz.nav.vibrate(pattern); return 'vibrate'; }
    if (bz.how === 'switch') { bz.wantAt = now; return 'queued'; }
  } catch (e) {  }
  return '';
}
