import { BOSS } from './bosswords.js?v=dc17f8a';
import { bossOn, skipShows } from './boss.js?v=dc17f8a';
import { needOf, inReach } from './bossfight.js?v=dc17f8a';
import { aim, open } from './bossgoons.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const HEART = '<svg viewBox="0 0 22 20"><path d="M11 18.6C4.6 14 1.2 10.7 1.2 6.6 1.2 3.6 3.5 1.4 6.3 1.4c1.9 0 3.7 1 4.7 2.7 1-1.7 2.8-2.7 4.7-2.7 2.8 0 5.1 2.2 5.1 5.2 0 4.1-3.4 7.4-9.8 12z"/></svg>';
const ICONS = ['🩴', '🩴', '📱', '📱', '🪢'];
const STYLE = `
.hud > .boss { display: none; }
.hud.bossing > *:not(.boss):not(.hud-pause):not(.hud-fade) { visibility: hidden !important; pointer-events: none !important; transition: none !important; }
.hud.bossing > *:not(.boss):not(.hud-pause) * { visibility: hidden !important; pointer-events: none !important; }
.hud.bossing > .hud-pause { opacity: 0.85; background-color: rgba(18, 22, 26, 0.62); right: calc(12px + env(safe-area-inset-right)); top: calc(52px + env(safe-area-inset-top)); }
.hud.bossing > .boss { display: block; position: absolute; inset: 0; pointer-events: none; color: #fff; font: 700 14px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
.boss .bars { position: absolute; left: calc(12px + env(safe-area-inset-left)); right: calc(12px + env(safe-area-inset-right)); top: calc(10px + env(safe-area-inset-top)); display: flex; justify-content: space-between; align-items: center;
  opacity: 0; transform: translateY(-14px); transition: opacity 0.3s ease, transform 0.4s cubic-bezier(0.2, 1.3, 0.4, 1); }
.boss.on .bars { opacity: 1; transform: none; }
.boss .pill { background: rgba(18, 22, 26, 0.62); border: 1px solid rgba(255, 255, 255, 0.24); border-radius: 18px; padding: 6px 12px; }
.boss .things { font-size: 21px; line-height: 1; letter-spacing: 3px; white-space: nowrap; }
.boss .things span { display: inline-block; transition: opacity 0.3s ease, filter 0.3s ease, transform 0.3s cubic-bezier(0.2, 1.8, 0.4, 1); }
.boss .things .loose { transform: rotate(24deg) scale(1.12); }
.boss .things .gone { opacity: 0.45; filter: grayscale(1); transform: scale(0.8); }
.boss .things span { position: relative; }
.boss .things i { position: absolute; left: -6px; right: -6px; bottom: -9px; font-style: normal; font-size: 0; letter-spacing: 0; text-align: center; white-space: nowrap; }
.boss .things i b { display: inline-block; width: 6px; height: 6px; margin: 0 1.5px; border-radius: 50%; background: #ffd24a; box-shadow: 0 0 0 1px rgba(60, 40, 0, 0.55); }
.boss .things.pop { animation: boss-pop 0.26s ease-out; }
@keyframes boss-pop { 0% { transform: none; } 35% { transform: scale(1.16) rotate(-3deg); } 100% { transform: none; } }
.boss .pill.things { padding-bottom: 13px; background: rgba(246, 238, 218, 0.8); border-color: rgba(255, 255, 255, 0.7); }
.boss .me { display: flex; align-items: center; gap: 7px; font-size: 13px; }
.boss .me .hearts { display: flex; gap: 5px; }
.boss .me svg { display: block; width: 22px; height: 20px; overflow: visible; fill: #ff4d5e; stroke: rgba(255, 255, 255, 0.9); stroke-width: 1.4; }
.boss .me svg.gone { fill: rgba(255, 255, 255, 0.1); stroke: rgba(255, 255, 255, 0.35); }
.boss .me svg.pop { animation: boss-heart 0.5s ease-out; }
.boss .me svg.last { animation: boss-last 0.5s ease-in-out infinite alternate; }
@keyframes boss-heart { 0% { fill: #fff; transform: scale(1); } 25% { fill: #ff4d5e; stroke: #fff; transform: scale(1.9) rotate(-12deg); } 60% { fill: #ff4d5e; transform: scale(1.5) rotate(10deg); opacity: 0.6; } 100% { transform: none; } }
@keyframes boss-last { from { transform: scale(0.94); } to { transform: scale(1.26); } }
.boss .me.hurt { animation: boss-hurt 0.32s linear; }
@keyframes boss-hurt { 0%, 100% { transform: none; } 20% { transform: translateX(-7px); } 45% { transform: translateX(6px); } 70% { transform: translateX(-4px); } }
.boss .goes { font-size: 11px; opacity: 0.85; letter-spacing: 1px; }
.boss .line { position: absolute; left: 50%; top: calc(62px + env(safe-area-inset-top)); transform: translate(-50%, -6px); width: max-content; max-width: min(320px, 78%); text-align: center; padding: 8px 14px 9px; border-radius: 16px;
  background: rgba(255, 255, 255, 0.95); color: #22262b; font-size: 16px; line-height: 1.25; opacity: 0; transition: opacity 0.12s ease, transform 0.16s ease; }
.boss .line.up { opacity: 1; transform: translate(-50%, 0); }
.boss .line b { display: block; font-size: 11px; font-weight: 800; letter-spacing: 0.02em; margin-bottom: 1px; color: #a2452e; }
.boss .line.handy b { color: #1f7f78; } .boss .line.other b { color: #5b6470; }
.boss .title { position: absolute; left: 0; right: 0; top: 62%; padding: 0 14px; box-sizing: border-box; text-align: center; font-weight: 900; font-size: 52px; line-height: 1; letter-spacing: 0.01em; opacity: 0; text-shadow: 0 4px 0 rgba(120, 30, 14, 0.85), 0 8px 26px rgba(0, 0, 0, 0.55); }
.boss .title small { display: block; margin-top: 12px; font-size: 19px; font-weight: 800; letter-spacing: 0; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.75); }
.boss .title.up { opacity: 1; animation: boss-slam 0.34s cubic-bezier(0.2, 1.5, 0.4, 1); }
/* (who's won: up over his roof, clear of what's going on; and the first knockout's) */
.boss .title.end { top: 17%; font-size: 40px; } .boss .title.end small { font-size: 18px; margin-top: 9px; }
.boss .title.won { font-size: 34px; text-shadow: 0 4px 0 rgba(16, 92, 52, 0.9), 0 8px 26px rgba(0, 0, 0, 0.55); }
.boss .title.out { top: 26%; font-size: 44px; }
.boss.over .line { top: calc(17% + 82px); }   /* (close under them: his sign goes up lower down) */
.boss .title .prize { display: none; margin-top: 7px; color: #ffe9a8; } .boss.first .title .prize { display: block; }
.boss.over.first .line { top: calc(17% + 112px); }
.boss .skip { width: auto !important; height: 36px !important; bottom: calc(24px + env(safe-area-inset-bottom)); padding: 0 16px; border-radius: 18px; border-width: 1.5px; background: rgba(18, 22, 26, 0.6); font-size: 14px; font-weight: 800; }
.boss .skip.up { opacity: 1; transform: none; pointer-events: auto; }
@keyframes boss-slam { 0% { opacity: 0; transform: scale(2.1) rotate(-4deg); } 100% { opacity: 1; transform: none; } }
.boss button { position: absolute; right: calc(16px + env(safe-area-inset-right)); padding: 0; margin: 0; border-radius: 50%; border: 2.5px solid rgba(255, 255, 255, 0.92); color: #fff; font: 900 20px/1 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  pointer-events: none; touch-action: none; outline: none; -webkit-tap-highlight-color: transparent; opacity: 0; transform: scale(0.7); transition: opacity 0.2s ease, transform 0.12s ease, background-color 0.15s ease; }
.boss.fight button:not(.skip) { opacity: 1; transform: none; pointer-events: auto; }
.boss button:active { transform: scale(0.9); }
.boss .dodge { width: 118px; height: 118px; bottom: calc(26px + env(safe-area-inset-bottom)); background: rgba(38, 122, 196, 0.86); }
.boss .hit { width: 94px; height: 94px; bottom: calc(158px + env(safe-area-inset-bottom)); right: calc(28px + env(safe-area-inset-right)); background: rgba(214, 112, 34, 0.86); font-size: 18px; }
.boss .dodge.wait { background: rgba(38, 74, 104, 0.6); }
.boss.fight .hit.now { background: #ff9a1f; transform: scale(1.34) translate(-8px, -6px); font-size: 24px; animation: boss-beat 0.42s ease-in-out infinite alternate; }
@keyframes boss-beat { from { box-shadow: 0 0 0 5px rgba(255, 214, 80, 0.75), 0 0 20px 8px rgba(255, 204, 70, 0.55); } to { box-shadow: 0 0 0 13px rgba(255, 214, 80, 0.6), 0 0 38px 20px rgba(255, 204, 70, 0.65); } }
.boss .glow { box-shadow: 0 0 0 9px rgba(255, 204, 70, 0.6), 0 0 30px 13px rgba(255, 204, 70, 0.65); animation: boss-glow 0.5s ease-in-out infinite alternate; }
@keyframes boss-glow { from { box-shadow: 0 0 0 5px rgba(255, 204, 70, 0.65), 0 0 18px 8px rgba(255, 204, 70, 0.5); } to { box-shadow: 0 0 0 13px rgba(255, 204, 70, 0.55), 0 0 36px 18px rgba(255, 204, 70, 0.6); } }
.boss.tug .dodge { opacity: 0 !important; pointer-events: none !important; transform: scale(0.6); }
.boss.fight.tug .hit { width: 142px; height: 142px; bottom: calc(40px + env(safe-area-inset-bottom)); right: calc(18px + env(safe-area-inset-right)); font-size: 27px; background: #e2562c; }
.boss.fight.tug .hit:active { transform: scale(0.88); }
.boss .rope { position: absolute; left: 14%; right: 14%; top: calc(150px + env(safe-area-inset-top)); height: 26px; border-radius: 13px; background: rgba(18, 22, 26, 0.62); border: 1px solid rgba(255, 255, 255, 0.24); opacity: 0; transition: opacity 0.2s ease; }
.boss.tug .rope { opacity: 1; }
.boss .rope i { position: absolute; left: 12px; right: 12px; top: 11px; height: 4px; border-radius: 2px; background: linear-gradient(90deg, #ff5a5f, #efe4bb 45%, #efe4bb 55%, #3ecf8e); }
.boss .rope b { position: absolute; top: 3px; width: 20px; height: 20px; margin-left: -10px; border-radius: 50%; background: #fff7dc; box-shadow: 0 1px 5px rgba(0, 0, 0, 0.5); left: 50%; }
.boss .rope.warn { animation: boss-hurt 0.16s linear infinite; }
.boss .title:lang(zh), .boss button:lang(zh) { font-weight: 800; letter-spacing: 0; }
.boss .line:lang(zh) { font-size: 17px; }
`;

export function createBossHud(hud) {
  const root = hud.root, doc = root.ownerDocument;
  if (!doc.getElementById('boss-style')) { const s = doc.createElement('style'); s.id = 'boss-style'; s.textContent = STYLE; doc.head.appendChild(s); }
  const el = doc.createElement('div'); el.className = 'boss';
  el.innerHTML = `<div class="bars"><div class="pill things">${ICONS.map(i => `<span>${i}<i></i></span>`).join('')}</div><div class="pill me"><span class="who"></span><span class="hearts">${HEART.repeat(TUNE.boss.hp)}</span></div></div>
<div class="line"><b></b><span></span></div><div class="title"><span>${BOSS.name}</span><small>${BOSS.goal}</small><small class="prize"></small></div><div class="rope"><i></i><b></b></div>
<button type="button" class="dodge" data-action="dodge">${BOSS.dodge}</button><button type="button" class="hit" data-action="bossGrab">${BOSS.hit}</button><button type="button" class="skip" data-action="bossSkip">${BOSS.skip}</button>`;
  root.appendChild(el);
  const q = s => el.querySelector(s);
  const bh = { root, el, things: [...el.querySelectorAll('.things span')], pips: [...el.querySelectorAll('.things i')], box: q('.things'), name: q('.title span'), goal: q('.title small'), prize: q('.prize'), skip: q('.skip'), me: q('.me'), who: q('.me .who'), hearts: [...el.querySelectorAll('.me svg')], line: q('.line'), by: q('.line b'), words: q('.line span'), title: q('.title'), rope: q('.rope'), knot: q('.rope b'), dodge: q('.dodge'), hit: q('.hit'),
    last: { on: false, fight: false, tug: false, does: '', items: -1, loose: -1, hp: -1, say: '', title: '', pips: '', skip: false, over: false, knot: '', warn: false, wait: false, now: false, glow: '', hits: 0, side: '' } };
  return bh;
}
const canGet = B => { const g = B.phase === 'goons' && B.down <= 0 ? aim(B) : null; return !!g && open(B, g); };
const set = (el, k, on) => el.classList.toggle(k, on);

export function renderBoss(bh, game) {
  const L = bh.last, S = game.boss, on = bossOn(game) && !!S.B;
  if (on !== L.on) { set(bh.root, 'bossing', on); L.on = on; if (!on) { set(bh.el, 'on', false); set(bh.el, 'fight', false); set(bh.el, 'tug', false); L.fight = L.tug = false; set(bh.line, 'up', false); set(bh.title, 'up', false); L.say = ''; L.title = ''; } }
  if (!on) return;
  const B = S.B, C = S.scene, fight = !C, tug = fight && B.phase === 'tug', goons = fight && (B.phase === 'goons' || (B.phase === 'out' && B.goons.st !== '')), does = tug ? 'pull' : goons ? (S.side === 'peanut' ? 'bark' : 'throw') : 'hit';
  if (fight !== L.fight) { set(bh.el, 'on', fight || (C && C.name === 'won')); set(bh.el, 'fight', fight); L.fight = fight; }
  if (tug !== L.tug) { set(bh.el, 'tug', tug); L.tug = tug; }
  if (does !== L.does) { bh.hit.textContent = BOSS[does]; L.does = does; }
  if (S.side !== L.side) { bh.who.textContent = S.side === 'peanut' ? BOSS.her : BOSS.you; L.side = S.side; }
  const n = S.items, loose = fight && B.loose > 0 ? n : -1;
  if (n !== L.items || loose !== L.loose) { bh.things.forEach((e, i) => { set(e, 'gone', i < n); set(e, 'loose', i === loose); }); L.items = n; L.loose = loose; }
  const need = fight ? needOf(B) : 0, pips = need ? n + ':' + need : '';
  if (pips !== L.pips) { bh.pips.forEach((e, i) => { const h = i === n && need ? '<b></b>'.repeat(need) : ''; if (e.innerHTML !== h) e.innerHTML = h; }); if (L.pips) { bh.box.classList.remove('pop'); void bh.box.offsetWidth; bh.box.classList.add('pop'); } L.pips = pips; }
  if (B.hp !== L.hp) { bh.hearts.forEach((e, i) => { const gone = i >= B.hp; if (gone !== e.classList.contains('gone')) { set(e, 'gone', gone); set(e, 'pop', gone); } set(e, 'last', !i && B.hp === 1); }); L.hp = B.hp; }
  if (B.stats.hits !== L.hits) { if (B.stats.hits > L.hits) { bh.me.classList.remove('hurt'); void bh.me.offsetWidth; bh.me.classList.add('hurt'); } L.hits = B.stats.hits; }
  const say = S.say ? S.say.key : '';
  if (say !== L.say) { if (say) { bh.by.textContent = S.say.name; bh.words.textContent = S.say.text; set(bh.line, 'handy', S.say.who === 'handy'); set(bh.line, 'other', S.say.who !== 'handy' && S.say.who !== 'bloke'); } set(bh.line, 'up', !!say); L.say = say; }
  const title = C ? (C.title ? (C.name === 'won' || C.name === 'lost' ? C.name : 'name') : '') : '';
  if (title !== L.title) {
    if (title) {
      const w = title === 'won' || title === 'lost' ? BOSS[title] : null;
      bh.name.textContent = w ? w[0] : BOSS.name;
      bh.goal.textContent = w ? w[1] : BOSS.goal;
      set(bh.title, 'end', !!w); set(bh.title, 'won', title === 'won'); { const first = title === 'won' && !S.short; set(bh.el, 'first', first); bh.prize.textContent = first ? BOSS.prize : ''; }
    }
    set(bh.title, 'up', false); void bh.title.offsetWidth; set(bh.title, 'up', !!title); L.title = title;
  }
  const over = title === 'won' || title === 'lost', skip = skipShows(S);
  if (over !== L.over) { set(bh.el, 'over', over); L.over = over; }
  if (skip !== L.skip) { set(bh.skip, 'up', skip); L.skip = skip; }
  if (tug) {
    const k = (50 + 44 * B.match.knot).toFixed(1) + '%', w = B.match.her.warn > 0 || B.match.her.surge.yank > 0;
    if (k !== L.knot) { bh.knot.style.left = k; L.knot = k; } if (w !== L.warn) { set(bh.rope, 'warn', w); L.warn = w; }
  }
  const D = B.dodge, wait = fight && (B.down > 0 || D.t < (D.tired ? TUNE.boss.dodge.tired[2] : TUNE.boss.dodge.again)), near = fight && (goons ? canGet(B) : inReach(B) && !B.swing.on), glow = fight ? B.glow : '';
  if (wait !== L.wait) { set(bh.dodge, 'wait', wait); L.wait = wait; }
  if (near !== L.now) { set(bh.hit, 'now', near); L.now = near; }
  if (glow !== L.glow) { set(bh.dodge, 'glow', glow === 'dodge'); set(bh.hit, 'glow', glow === 'hit'); L.glow = glow; }
}
