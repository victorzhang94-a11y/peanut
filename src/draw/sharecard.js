import { roundBox } from './rounded.js?v=dc17f8a';

const W = 1080, H = 1350;
const font = (weight, px) => `${weight} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
const LOOK = { you: ['#46b98a', '#1f7a5b'], peanut: ['#f2a03a', '#c25a1c'] };
const PHOTO = [832, 496];

export function fit(g, text, px, weight, max) {
  for (; px > 24; px -= 2) { g.font = font(weight, px); if (g.measureText(text).width <= max) break; }
  g.font = font(weight, px);
  return px;
}
export function lines(g, text, px, weight, max) {
  if (!text) return { px, rows: [] };
  const one = fit(g, text, px, weight, max);
  if (one >= px * 0.9) return { px: one, rows: [text] };
  const cuts = [];
  for (let i = 1; i < text.length; i++) if (text[i] === ' ' || (/[\u3000-\u9fff\uff00-\uffef]/.test(text[i - 1]) && !/[。，、！？：；”）]/.test(text[i]))) cuts.push(i);
  if (!cuts.length) return { px: one, rows: [text] };
  const wide = s => g.measureText(s).width, best = cuts.reduce((a, b) => (Math.max(wide(text.slice(0, b)), wide(text.slice(b))) < Math.max(wide(text.slice(0, a)), wide(text.slice(a))) ? b : a));
  const rows = [text.slice(0, best).trim(), text.slice(best).trim()];
  return { px: Math.min(...rows.map(r => fit(g, r, px, weight, max))), rows };
}
function words(g, text, x, y, px, { weight = 800, colour = '#fff', align = 'center', max = 960 } = {}) {
  if (!text) return;
  fit(g, text, px, weight, max);
  g.fillStyle = colour; g.textAlign = align;
  g.fillText(text, x, y, max);
}
function paw(g, x, y, s, colour) {
  g.fillStyle = colour;
  for (const [a, b, p, q, r] of [[0, 0.2, 0.3, 0.25, 0], [-0.34, -0.1, 0.12, 0.17, -0.4], [-0.13, -0.31, 0.125, 0.18, -0.1], [0.13, -0.31, 0.125, 0.18, 0.1], [0.34, -0.1, 0.12, 0.17, 0.4]]) {
    g.beginPath(); g.ellipse(x + a * s, y + b * s, p * s, q * s, r, 0, Math.PI * 2); g.fill();
  }
}
function pill(g, text, x, y, px) {
  if (!text) return;
  fit(g, text, px, 800, 800);
  const w = g.measureText(text).width + px * 1.6;
  g.fillStyle = 'rgba(0, 0, 0, 0.42)';
  g.beginPath(); roundBox(g, x - w / 2, y - px * 1.17, w, px * 1.75, px * 0.87); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(text, x, y);
}
async function load(photo) {
  try {
    const url = await photo;
    if (!url) return null;
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch { return null; }
}

export async function shareCard(day) {
  const canvas = drawCard(day, await load(day.photo));
  return new Promise((yes, no) => canvas.toBlob(b => (b ? yes(b) : no(new Error('the shared card: no picture'))), 'image/png'));
}

export function drawCard({ side = 'you', title = '', line = '', rows = [], chaos = null, label = '', counts = '', found = '', name = '' }, img = null) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d', { willReadFrequently: true }), [top, foot] = LOOK[side] || LOOK.you, sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, top); sky.addColorStop(1, foot);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  words(g, title, W / 2, 130, 74);
  if (chaos !== null) {
    words(g, String(chaos), W / 2, 400, 290, { weight: 900 });
    words(g, label, W / 2, 462, 46);
    words(g, counts, W / 2, 530, 40, { weight: 700 });
  } else rows.forEach(([row, k], i) => {
    const y = 240 + i * (rows.length > 3 ? 88 : 108);
    words(g, row, 110, y, 54, { align: 'left', max: 430 });
    for (let j = 0; j < 5; j++) paw(g, 590 + j * 94, y - 18, 62, j < k ? '#fff' : 'rgba(255, 255, 255, 0.25)');
  });
  const [pw, ph] = PHOTO;
  if (img) {
    g.save();
    g.translate(W / 2, 865); g.rotate(-0.025);
    g.shadowColor = 'rgba(0, 0, 0, 0.35)'; g.shadowBlur = 36; g.fillStyle = '#fff';
    g.fillRect(-440, -285, 880, 600);
    g.shadowBlur = 0;
    const k = Math.max(pw / img.width, ph / img.height), sw = pw / k, sh = ph / k;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, -pw / 2, -261, pw, ph);
    const cap = lines(g, line, 36, 600, 820);
    cap.rows.forEach((row, i) => words(g, row, 0, (cap.rows.length > 1 ? 270 : 288) + i * cap.px * 1.12, cap.px, { weight: 600, colour: '#333', max: 820 }));
    g.restore();
  } else words(g, line, W / 2, 880, 60, { weight: 700, max: 900 });
  pill(g, found, W / 2, 1254, 42);
  words(g, name, W / 2 + 18, 1322, 30, { weight: 700 });
  if (name) { g.font = font(700, 30); paw(g, W / 2 + 18 - g.measureText(name).width / 2 - 28, 1312, 30, '#fff'); }
  return canvas;
}
