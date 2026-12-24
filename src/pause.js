export function createPause() { return { on: false, why: null }; }

export function setPause(p, on, why = null) {
  p.on = !!on;
  p.why = p.on ? why : null;
  return p;
}

export function pauseByButton(p, w) { setPause(p, true, 'button'); letSleep(w); return p; }

export const stepsWhile = p => !p.on;

export function watchAway(p, doc, { live = () => true, back = () => {} } = {}) {
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) { if (live() && !p.on) setPause(p, true, 'away'); }
    else back();
  });
}

export function createWakeLock(nav) { return { nav, sentinel: null, want: false, ask: 0 }; }

export function holdAwake(w) {
  w.want = true;
  drop(w);
  const n = ++w.ask;
  try {
    const api = w.nav && w.nav.wakeLock;
    if (!api || typeof api.request !== 'function') return;
    const got = api.request('screen');
    if (got && typeof got.then === 'function') got.then(s => keep(w, n, s), () => {});
    else keep(w, n, got);
  } catch {  }
}

export function letSleep(w) {
  w.want = false;
  w.ask++;
  drop(w);
}

function keep(w, n, sentinel) {
  if (!sentinel) return;
  if (n !== w.ask || !w.want) { release(sentinel); return; }
  w.sentinel = sentinel;
}
function drop(w) {
  const s = w.sentinel;
  w.sentinel = null;
  if (s) release(s);
}
function release(s) {
  try { const r = s.release && s.release(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch {  }
}
