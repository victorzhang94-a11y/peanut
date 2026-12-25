import { lang } from './lang.js?v=49f6089';
import { END } from './endcard.js?v=49f6089';

export function shareLink(loc) {
  return loc.origin + loc.pathname.replace(/index\.html$/, '');
}

export function shareText(line) {
  return line ? END.shareTitle + (lang() === 'zh' ? '：' : ': ') + line : END.shareTitle;
}

async function pictureFile(picture) {
  try {
    const url = await picture;
    if (!url) return null;
    const blob = await (await fetch(url)).blob();
    return new File([blob], 'peanuts-day.png', { type: 'image/png' });
  } catch { return null; }
}

export const canShare = nav => !!nav && typeof nav.share === 'function';
async function imageFile(image) {
  try { const blob = await image; return blob ? new File([blob], 'peanuts-day.png', { type: 'image/png' }) : null; } catch { return null; }
}

export function addShare(card, { line = '', image = null, picture = null, nav = globalThis.navigator, loc = globalThis.location, beside = null } = {}) {
  const doc = card.ownerDocument;
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'share';
  btn.textContent = END.share;
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    btn.addEventListener(type, e => e.stopPropagation());
  }
  let busy = false;
  btn.addEventListener('click', async () => {
    if (busy) return;
    if (!canShare(nav)) { btn.textContent = END.shot; return; }
    busy = true;
    const link = shareLink(loc), text = shareText(line), title = END.shareTitle;
    try {
      const file = (image && await imageFile(image)) || (picture ? await pictureFile(picture) : null);
      if (file && nav.canShare && nav.canShare({ files: [file] })) await nav.share({ title, text: text + ' ' + link, files: [file] });
      else await nav.share({ title, text, url: link });
    } catch {  }
    busy = false;
  });
  if (beside && beside.parentNode) {
    const row = doc.createElement('div');
    row.className = 'btns';
    beside.replaceWith(row);
    row.append(beside, btn);
  } else card.appendChild(btn);
  return btn;
}
