import { TUNE } from './tune.js?v=e8f617c';

export function pressFrames() {
  const P = TUNE.feel.press;
  return [{ scale: '1', offset: 0 }, { scale: String(1 - P.depth), offset: 0.3 }, { scale: String(1 + P.over), offset: 0.7 }, { scale: '1', offset: 1 }];
}

export function wirePress(target, onPress = () => {}) {
  if (!target || !target.addEventListener) return () => {};
  const frames = pressFrames(), opts = { duration: TUNE.feel.press.ms, easing: 'ease-out' };
  const down = e => {
    const b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b || b.disabled) return;
    try { if (b.animate) b.animate(frames, opts); } catch (err) {  }
    try { onPress(b); } catch (err) {  }
  };
  target.addEventListener('pointerdown', down, { capture: true, passive: true });
  return () => target.removeEventListener('pointerdown', down, { capture: true });
}
