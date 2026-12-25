import { TUNE } from '../tune.js?v=49f6089';

const SLANT = 0.22;
const tile = (w, h, strokes, len, width, alpha) => {
  let d = '';
  for (const [x, y] of strokes) d += `M${x} ${y}l${(-len * SLANT).toFixed(1)} ${len}`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><path d='${d}' stroke='rgba(225,233,242,${alpha})' stroke-width='${width}' stroke-linecap='round'/></svg>`)}")`;
};
const NEAR = tile(170, 230, [[20, 10], [95, 60], [150, 130], [55, 160], [120, 200], [30, 95]], 30, 1.6, 0.7);
const FAR = tile(90, 120, [[10, 8], [50, 30], [80, 70], [30, 90], [65, 5], [15, 55], [70, 105]], 14, 1, 0.5);

export function makeRain(host, group) {
  let el = null;
  if (host && host.ownerDocument) {
    el = host.ownerDocument.createElement('div');
    el.className = 'rain';
    Object.assign(el.style, { position: 'absolute', inset: '0', pointerEvents: 'none', opacity: '0', display: 'none',
      backgroundImage: `${NEAR}, ${FAR}`, backgroundRepeat: 'repeat, repeat' });
    host.appendChild(el);
  }
  const grounds = [];
  if (group) group.traverse(o => { if (o.isMesh && (o.name === 'ground' || o.name.startsWith('ground:')) && o.material && o.material.color) grounds.push(o); });
  return { el, grounds, op: 0, k: 1, y: [0, 0], shown: false };
}

export function syncRain(rv, rain, wet, indoors, dt) {
  const L = TUNE.shower.look;
  const k = Math.round((1 - (1 - L.ground) * Math.min(1, Math.max(0, wet))) * 100) / 100;
  if (k !== rv.k) { rv.k = k; for (const m of rv.grounds) m.material.color.setScalar(k); }
  const want = L.streaks * Math.min(1, Math.max(0, rain)) * (indoors ? L.indoor : 1);
  rv.op = dt > 0 ? rv.op + (want - rv.op) * Math.min(1, L.ease * dt) : want;
  if (want === 0 && rv.op < 0.005) rv.op = 0;
  if (!rv.el) return;
  const on = rv.op > 0;
  if (on !== rv.shown) { rv.shown = on; rv.el.style.display = on ? 'block' : 'none'; }
  if (!on) return;
  rv.y[0] += L.fall[0] * dt; rv.y[1] += L.fall[1] * dt;
  const s = rv.el.style, at = (y, w, h) => `${(-(SLANT * y) % w).toFixed(1)}px ${(y % h).toFixed(1)}px`;
  s.opacity = rv.op.toFixed(3);
  s.backgroundPosition = `${at(rv.y[0], 170, 230)}, ${at(rv.y[1], 90, 120)}`;
}
