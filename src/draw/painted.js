import * as THREE from 'three';

const FACE = '"Marker Felt", "Comic Sans MS", "Chalkboard SE", "PingFang SC", "Noto Sans CJK SC", sans-serif', PX = 4;
export function paintedOn(b, text, { w, h, colour = '#b3261e', fader = null, place = g => g, rows = 26, tilt = 0, pad = 0.06 }) {
  if (typeof document === 'undefined') return 0;
  const lines = text.split('\n'), lh = h / lines.length, c = document.createElement('canvas'), H = rows * PX, W = Math.round(H * w / lh), g = c.getContext('2d', { willReadFrequently: true });
  c.width = W; c.height = H;
  let most = 0;
  lines.forEach((line, k) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    let size = H * 0.98; do { size -= 2; g.font = `900 ${size}px ${FACE}`; } while (size > 10 && g.measureText(line).width > W * (1 - 2 * pad));
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(W / 2, H * 0.53); g.rotate(tilt * (k % 2 ? -1 : 1)); g.fillText(line, 0, 0);
    most = Math.max(most, g.measureText(line).width / W * w);
    const d = g.getImageData(0, 0, W, H).data, cols = Math.floor(W / PX), on = (i, j) => { let n = 0; for (let y = 1; y < PX; y += 2) for (let x = 1; x < PX; x += 2) n += d[((j * PX + y) * W + i * PX + x) * 4 + 3]; return n > 430; };
    const cell = lh / rows, top = h / 2 - k * lh, pos = [], open = new Map();
    const put = ([i0, i1, j0], j1) => { const xa = w / 2 - i0 * cell, xb = w / 2 - i1 * cell, ya = top - j0 * cell, yb = top - j1 * cell; pos.push(xb, yb, 0, xa, yb, 0, xa, ya, 0, xb, yb, 0, xa, ya, 0, xb, ya, 0); };
    for (let j = 0; j <= rows; j++) {
      const now = new Set();
      if (j < rows) for (let i = 0; i < cols; i++) if (on(i, j)) { const i0 = i; while (i < cols && on(i, j)) i++; const key = i0 + ':' + i; now.add(key); if (!open.has(key)) open.set(key, [i0, i, j]); }
      for (const [key, r] of open) if (!now.has(key)) { put(r, j); open.delete(key); }
    }
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    b.add(place(geo), colour, fader);
  });
  return most;
}
