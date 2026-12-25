import { TUNE } from './tune.js?v=49f6089';

export function dropLoading(doc) {
  const el = doc.getElementById('loading');
  if (!el || el.dataset.going) return false;
  el.dataset.going = '1';
  el.style.transition = `opacity ${TUNE.loading.fade}s ease-out`;
  el.style.opacity = '0';
  setTimeout(() => el.remove(), TUNE.loading.fade * 1000);
  return true;
}
