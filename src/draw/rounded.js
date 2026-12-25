export function roundBox(g, x, y, w, h, r) { if (typeof g.roundRect === 'function') g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
