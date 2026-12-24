import { TUNE } from './tune.js?v=e8f617c';

export function cardFrames(dir) {
  const C = TUNE.feel.card, from = { opacity: 0, translate: `0 ${C.rise}px`, scale: String(C.scale) }, to = { opacity: 1, translate: '0 0', scale: '1' };
  return dir === 'in' ? { card: [from, to], dim: [{ opacity: 0 }, { opacity: 1 }] }
    : { card: [to, { ...from, translate: `0 ${C.sink}px` }], dim: [{ opacity: 1 }, { opacity: 0 }] };
}

export function cardIn(card, dim) {
  const C = TUNE.feel.card, F = cardFrames('in');
  try {
    if (dim && dim.animate) dim.animate(F.dim, { duration: C.in, easing: 'ease-out' });
    if (card && card.animate) card.animate(F.card, { duration: C.in, easing: C.easeIn });
  } catch (e) {  }
}

export function cardOut(card, dim, done = () => {}) {
  const C = TUNE.feel.card, F = cardFrames('out'), nodes = [dim, card].filter(Boolean);
  let over = false;
  const end = () => { if (over) return; over = true; for (const n of nodes) n.remove(); done(); };
  for (const n of nodes) { n.style.pointerEvents = 'none'; n.classList.add('going'); n.removeAttribute('role'); }
  try {
    const a = card && card.animate ? card.animate(F.card, { duration: C.out, easing: C.easeOut, fill: 'forwards' }) : null;
    if (dim && dim.animate) dim.animate(F.dim, { duration: C.out, easing: 'ease-in', fill: 'forwards' });
    if (!a) { end(); return; }
    a.finished.then(end, end);
  } catch (e) { end(); return; }
  setTimeout(end, C.out + 150);
}
