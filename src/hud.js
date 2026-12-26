import { CONTEXT } from './context.js?v=0da81a3';
import { PLACES } from './statusline.js?v=0da81a3';
import { TUNE } from './tune.js?v=0da81a3';
import { overlay, overlayLabels, labelLen } from './lang.js?v=0da81a3';
import * as ZH from './zh/hud.js?v=0da81a3';
import { ease } from './ease.js?v=0da81a3';
import { MAP } from './draw/minimap.js?v=0da81a3';
import { createWorkPanel, renderWork } from './workpanel.js?v=0da81a3';

export { PLACES } from './statusline.js?v=0da81a3';
export const HUD_EN = {
  soundOn: 'Sound on', soundOff: 'Sound off', pause: 'Pause', skip: 'Skip ahead', jump: 'Jump to', hint: 'Jump to any part of the day',
  pat: 'Pat her', treat: 'Throw treat', pull: 'PULL', block: 'BLOCK', sit: 'Sit', call: 'Sit!',
  you: 'You', tugTap: 'Tap {button} fast!',
};
export const HUD = overlay(HUD_EN, ZH.HUD);
const BTN = 30, BTN_GAP = 6;
const CLOCK_W = 86;
const TUG_TOP = { you: 68, her: 142 }, TUG_H = 36;
const TUG_SAY = 12;
const THOUGHT = { w: 190, gap: 30, edge: 10, fade: 0.35 };
const HIT = { size: 26, gap: 8, edge: 10 };
const TALK = { w: 200, gap: 4, tail: 8, edge: 10, apart: 6, rounds: 25, fade: 0.3, ptr: 9, ptrW: 12, pull: 0.15, pulls: 6, tries: 20 };
const WAIT = { size: 30, gap: 6, len: 75.4, fade: 0.35, done: 0.95 };
const BESIDE_FIRST = [1, 2, 0, 3];
const SKIP_R = 12 + CLOCK_W + 2 * BTN + 3 * BTN_GAP;
const JUMP = { w: 76, list: 224, row: 44, time: 60, timeZh: 70 };
const LOW = { top: 9 + BTN + 3, health: 104 };
const MAPR = MAP.left + MAP.w + 8;
const ROOM = `calc(100% - ${MAPR + 12}px - env(safe-area-inset-left) - env(safe-area-inset-right))`;

const STYLE = `
.hud { position: fixed; inset: 0; pointer-events: none; touch-action: none; z-index: 10; color: #fff;
  font: 600 13px/1.25 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; user-select: none; -webkit-user-select: none; }
.hud-glass { background: rgba(18, 22, 26, 0.38); -webkit-backdrop-filter: blur(9px); backdrop-filter: blur(9px);
  border: 1px solid rgba(255, 255, 255, 0.28); box-shadow: 0 3px 12px rgba(0, 0, 0, 0.18); }
.hud-status { position: absolute; left: 12px; top: calc(10px + env(safe-area-inset-top)); padding: 5px 11px;
  border-radius: 12px; font-size: 12px; opacity: 0; transition: opacity 0.25s ease; box-sizing: border-box;
  max-width: calc(100% - 12px - ${12 + CLOCK_W + BTN_GAP + 3 * (BTN + BTN_GAP)}px - env(safe-area-inset-left) - env(safe-area-inset-right)); }
.hud-status span { display: inline-block; white-space: nowrap; }   /* (stops short of the skip button; a long one wraps between the place and the lead) */
.hud-status span + span { white-space: normal; }   /* (Playtest A) the what wraps inside the pill on a narrow phone (360 px), the place and its dot stay whole */
.hud-status.on { opacity: 1; }
.hud-status.wrapped span + span { display: block; }   /* (playtest 2026-12-19: wrapped, the what on its own line, no dot) */
.hud-clock { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(10px + env(safe-area-inset-top));
  padding: 5px 11px; border-radius: 12px; font-size: 13px; font-variant-numeric: tabular-nums; white-space: nowrap;
  min-width: ${CLOCK_W}px; box-sizing: border-box; text-align: center;
  opacity: 0; transition: opacity 0.25s ease; }
.hud-clock.on { opacity: 1; }
.hud-clock:lang(zh) { padding: 5px 8px; }   /* (Language Switch) 上午11:30 in the chip's ${CLOCK_W} px: it never grows */
.hud-mute { position: absolute; right: calc(${12 + CLOCK_W + 6}px + env(safe-area-inset-right)); top: calc(9px + env(safe-area-inset-top));
  width: 30px; height: 30px; padding: 0; margin: 0; border-radius: 50%; color: #fff; display: flex; align-items: center;
  justify-content: center; pointer-events: auto; touch-action: none; cursor: pointer; outline: none;
  -webkit-tap-highlight-color: transparent; transition: opacity 0.25s ease, transform 0.2s ease; }
.hud-mute:active { transform: scale(0.9); }
.hud-mute svg { width: 16px; height: 16px; display: block; }
.hud-mute .wave, .hud-mute .cross { transition: opacity 0.25s ease; }
.hud-mute .cross { opacity: 0; }
.hud-mute.off .wave { opacity: 0; }
.hud-mute.off .cross { opacity: 1; }
.hud-mute.off { opacity: 0.75; }
.hud-pause { position: absolute; right: calc(${12 + CLOCK_W + 6 + 30 + 6}px + env(safe-area-inset-right)); top: calc(9px + env(safe-area-inset-top));
  width: 30px; height: 30px; padding: 0; margin: 0; border-radius: 50%; color: #fff; display: flex; align-items: center;
  justify-content: center; pointer-events: auto; touch-action: none; cursor: pointer; outline: none;
  -webkit-tap-highlight-color: transparent; transition: opacity 0.25s ease, transform 0.2s ease; }
.hud-pause:active { transform: scale(0.9); }
.hud-pause svg { width: 14px; height: 14px; display: block; }
.hud-skip { position: absolute; right: calc(${12 + CLOCK_W + 6 + 30 + 6 + 30 + 6}px + env(safe-area-inset-right));
  top: calc(9px + env(safe-area-inset-top)); height: 30px; min-width: 30px; padding: 0; margin: 0; border-radius: 15px;
  color: #fff; display: flex; align-items: center; justify-content: center; gap: 6px; pointer-events: none;
  touch-action: none; cursor: pointer; outline: none; -webkit-tap-highlight-color: transparent; opacity: 0;
  font: 700 12px/1 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; white-space: nowrap;
  transition: opacity 0.25s ease, transform 0.2s ease, background-color 0.2s ease; }
.hud-skip.on { opacity: 1; pointer-events: auto; }
.hud-skip:active { transform: scale(0.94); }
.hud-skip svg { width: 15px; height: 15px; display: block; flex: none; }
.hud-skip .t { display: none; }
.hud-skip.armed { padding: 0 10px 0 12px; background: rgba(255, 196, 61, 0.42); }
.hud-skip.armed .t { display: inline; }
.hud.skipping .hud-status { opacity: 0; }
.hud-skip .j { display: none; }
.hud-skip.jump { width: ${JUMP.w}px; padding: 0 8px; gap: 4px; font-size: 11px; }
.hud-skip.jump svg { width: 13px; height: 13px; }
.hud-skip.jump .j { display: inline; }
.hud-skip.jump.open { background: rgba(255, 255, 255, 0.24); }
/* (fix round 1) Beside the label the chip is two lines at most: the place (and its dot), then the what, each cut with an
   ellipsis inside the pill when too long for it, never running under the button */
.hud.jumpy .hud-status { max-width: calc(100% - ${12 + SKIP_R + JUMP.w + BTN_GAP}px - env(safe-area-inset-left) - env(safe-area-inset-right));
  padding: 5px 9px; font-size: 11px; }
.hud.jumpy .hud-status span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: top; }
/* (final fix wave) when a part would be cut beside the label, the chip takes its own row under the top bar instead: one line,
   left of the health bar's column, the what in full and only the room cut if even that's too narrow */
.hud.jumpy .hud-status.low { top: calc(${LOW.top}px + env(safe-area-inset-top)); padding: 4px 9px; display: flex; gap: 4px;
  max-width: calc(100% - ${24 + LOW.health + BTN_GAP}px - env(safe-area-inset-left) - env(safe-area-inset-right)); }
.hud.jumpy .hud-status.low span { flex: none; }
.hud.jumpy .hud-status.low span:first-child:not(:last-child) { flex: 0 1 auto; min-width: 0; }
/* (the list right-aligned under the button; on a phone too narrow for that, moved right till it's 12 px in from the left) */
.hud-jump { position: absolute; top: calc(${9 + BTN + BTN_GAP}px + env(safe-area-inset-top));
  right: max(calc(12px + env(safe-area-inset-right)), min(calc(${SKIP_R}px + env(safe-area-inset-right)), calc(100% - ${JUMP.list + 12}px - env(safe-area-inset-left))));
  width: min(${JUMP.list}px, calc(100% - 24px - env(safe-area-inset-left) - env(safe-area-inset-right))); box-sizing: border-box; padding: 3px; border-radius: 14px; display: flex; flex-direction: column; overflow: hidden; z-index: 3;
  opacity: 0; visibility: hidden; transform: translateY(-4px); pointer-events: none; touch-action: none;
  transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s; }
.hud-jump.on { opacity: 1; visibility: visible; transform: none; pointer-events: auto; }
.hud-jump button { display: flex; align-items: center; min-height: ${JUMP.row}px; padding: 0 12px; margin: 0; border: 0;
  border-radius: 11px; background: transparent; color: #fff; font: 600 13px/1.2 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  text-align: left; white-space: pre; cursor: pointer; touch-action: none; outline: none; -webkit-tap-highlight-color: transparent; }
.hud-jump button + button { box-shadow: 0 -1px 0 rgba(255, 255, 255, 0.14); }
.hud-jump button:active { background: rgba(255, 255, 255, 0.18); }
.hud-jump .w { display: inline-block; min-width: ${JUMP.time}px; opacity: 0.75; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hud-jump .w:lang(zh) { min-width: ${JUMP.timeZh}px; }
.hud-hint { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(44px + env(safe-area-inset-top));
  padding: 4px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; white-space: nowrap; pointer-events: none;
  opacity: 0; transform: translateY(-4px); transition: opacity 0.3s ease, transform 0.3s ease, top 0.3s ease; }
.hud-hint.on { opacity: 1; transform: none; }
.hud-health.on ~ .hud-hint { top: calc(72px + env(safe-area-inset-top)); }
.hud-fade { position: absolute; inset: 0; background: #0b0f14; opacity: 0; pointer-events: none; }
.hud-hurt { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.35s ease-out;
  background: radial-gradient(ellipse at center, rgba(220, 38, 38, 0) 45%, rgba(220, 38, 38, 0.55) 100%); }
.hud-hurt.on { opacity: 1; transition: opacity 0.04s linear; }
.hud-msg { position: absolute; left: 50%; top: calc(106px + env(safe-area-inset-top)); max-width: calc(100% - 48px);
  padding: 6px 13px; border-radius: 14px; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  opacity: 0; transform: translate(-50%, -6px); transition: opacity 0.25s ease, transform 0.25s ease; }
.hud-msg.on { opacity: 1; transform: translate(-50%, 0); }
/* (Map top left) beside the map when it fits there (mapCover: .side), centred in the room right of it; the texts' pill and his line
   (peanutcard.js .pea-plan) kept to that room unless their words need more (.wide: the map fades under them instead) */
.hud.has-map .hud-msg.side { left: calc((100% + ${MAPR - 12}px + env(safe-area-inset-left) - env(safe-area-inset-right)) / 2); max-width: ${ROOM}; }
.hud.has-map .hud-text:not(.wide) { max-width: min(250px, ${ROOM}); }
.hud.has-map .pea-plan:not(.wide) { max-width: ${ROOM}; }
/* (Playtest 4 fixes, C: review 4, item 4) with the map, his line wraps to two lines in that room before it needs more (.wide), so a
   countdown a few px long doesn't fade the map (or blink it with the number) */
.hud.has-map .pea-plan { white-space: normal; line-height: 1.25; text-align: left; box-sizing: border-box; display: -webkit-box;
  -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; }
.hud-col { position: absolute; right: calc(10px + env(safe-area-inset-right)); bottom: calc(22px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column; gap: 8px; }
.hud-slot { width: 88px; height: 88px; display: flex; align-items: center; justify-content: center; }
.hud-btn { pointer-events: auto; touch-action: none; width: 72px; height: 72px; border-radius: 50%; padding: 0; margin: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; color: #fff;
  font: inherit; font-size: 12px; font-weight: 700; outline: none; -webkit-tap-highlight-color: transparent; cursor: pointer;
  border: 1.5px solid rgba(255, 255, 255, 0.75);
  transition: opacity 0.2s ease, transform 0.2s ease;
  transition: opacity 0.2s ease, transform 0.2s ease, display 0.2s allow-discrete; }
@starting-style { .hud-btn { opacity: 0; transform: scale(0.8); } }
.hud-btn.off { display: none; opacity: 0; transform: scale(0.8); pointer-events: none; }
.hud-btn:active { transform: scale(0.92); }
.hud-btn .i { font-size: 22px; line-height: 1; }
.hud-btn .t { white-space: nowrap; }
.hud-btn .t.long { white-space: normal; max-width: 64px; font-size: 10.5px; line-height: 1.1; text-align: center; }
.hud-btn.ctx { background: rgba(18, 22, 26, 0.45); position: relative; }
.hud-btn.ctx.paw .i { filter: brightness(0) invert(1); }   /* (Fix looks) the 🐾 is near black: white on this dark glass (Sit, Hop up, Practise ...) */
.hud-btn .ring { position: absolute; left: -1.5px; top: -1.5px; width: 72px; height: 72px; transform: rotate(-90deg); pointer-events: none;
  display: none; overflow: visible; }
.hud-btn.hold .ring { display: block; }
.hud-btn .ring circle { fill: none; stroke-width: 3.5; }
.hud-btn .ring .track { stroke: rgba(255, 255, 255, 0.22); }
.hud-btn .ring .fill { stroke: #fff; stroke-linecap: round; }
.hud-btn .swipes { position: absolute; left: 50%; bottom: 5px; width: 26px; height: 10px; margin-left: -13px; display: none;
  pointer-events: none; }
.hud-btn.swipe .swipes { display: block; }
.hud-btn.pat { background: rgba(236, 112, 160, 0.55); }
.hud-btn.treat { background: rgba(245, 165, 36, 0.55); }
.hud-btn.pull { width: 84px; height: 84px; background: rgba(56, 189, 248, 0.55); font-size: 15px; letter-spacing: 0.04em; }
.hud-btn.sit { background: rgba(62, 207, 142, 0.55); }
.hud-btn.bag { background: rgba(150, 112, 70, 0.6); }
.hud-slot.bagslot.off { display: none; }
.hud-btn.bag.beside { background: rgba(236, 112, 160, 0.55); }
.hud-slot.gone { display: none; }
.hud-arrow { position: absolute; left: 0; top: 0; width: 36px; height: 36px; margin: -18px 0 0 -18px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 17px; opacity: 0; transition: opacity 0.2s ease; }
.hud-arrow.on { opacity: 1; }
.hud-arrow i { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
.hud-arrow i::after { content: ''; position: absolute; left: 19px; top: -6px; border: 6px solid transparent;
  border-left: 9px solid #fff; border-right: 0; }
.as-peanut .hud-arrow.lead { width: 40px; height: 40px; margin: -20px 0 0 -20px; box-sizing: border-box; font-size: 22px; background: ${TUNE.jarGlow.badge.disc}; border: 3px solid ${TUNE.jarGlow.badge.rim}; }   /* (Victor, 2026-12-26) as Peanut, the lead's in its badge's look (draw/world.js badgeTexture) */
.as-peanut .hud-arrow.lead i::after { left: 18px; border-left-color: ${TUNE.jarGlow.badge.rim}; }
.hud-arrow.ear.on { animation: hud-ear 0.9s ease-out infinite; }   /* (A dog's senses) the sound arrow: a soft ring going out, as a sound */
@keyframes hud-ear { 0% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.55); } 100% { box-shadow: 0 0 0 12px rgba(255, 255, 255, 0); } }
.hud-arrow.want i::after { border-left-color: ${TUNE.wants.mark.rim}; filter: drop-shadow(0 0 1px ${TUNE.wants.mark.outline}); }
/* (Victor's note, 2026-12-19) a hint's icon over its place on screen (the lead's hook): v.spot */
.hud-spot { position: absolute; left: 0; top: 0; width: ${TUNE.hints.spot}px; height: ${TUNE.hints.spot}px; margin: -${TUNE.hints.spot / 2}px 0 0 -${TUNE.hints.spot / 2}px;
  border-radius: 50%; border-color: ${TUNE.wants.mark.rim}; border-width: 2px; display: flex; align-items: center; justify-content: center; font-size: ${Math.round(TUNE.hints.spot * 0.55)}px;
  opacity: 0; transition: opacity 0.2s ease; pointer-events: none; }
.hud-spot.on { opacity: 1; }
.hud-car { position: absolute; left: 0; top: 0; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 16px; opacity: 0;
  transition: opacity ${TUNE.cars.warn.fade}s ease; }
.hud-car.on { opacity: 1; }
.hud-car span { line-height: 1; }
.hud-bump { position: absolute; left: 50%; top: 21%; padding: 12px 22px 11px; border-radius: 18px; display: flex;
  flex-direction: column; align-items: center; gap: 3px; white-space: nowrap; opacity: 0; z-index: 2;
  transform: translate(-50%, 24px) scale(0.94); transition: opacity 0.3s ease, transform 0.35s cubic-bezier(0.2, 1.3, 0.4, 1); }
.hud-bump.on { opacity: 1; transform: translate(-50%, 0); }
.hud-bump .title { font-size: 19px; }
.hud-bump .sub { font-size: 12px; font-weight: 500; opacity: 0.85; }
.hud-tug { position: absolute; left: calc(12px + env(safe-area-inset-left)); right: calc(12px + env(safe-area-inset-right));
  top: calc(${TUG_TOP.you}px + env(safe-area-inset-top)); height: ${TUG_H}px; padding: 0 12px; border-radius: 18px; box-sizing: border-box; display: flex; align-items: center;
  gap: 10px; opacity: 0; transform: translateY(6px); pointer-events: none; transition: opacity 0.25s ease, transform 0.25s ease; }
.hud-tug.on { opacity: 1; transform: none; }
.hud-tug { padding-top: ${TUG_SAY}px; }   /* (finding 26) the rope down under its words */
.hud-tug .say { position: absolute; left: 0; right: 0; top: 2px; text-align: center; font-size: 11px; line-height: ${TUG_SAY}px;
  font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5); }
.hud-tug .end { font-size: 20px; line-height: 1; }
.hud-tug .rope { position: relative; flex: 1; height: 20px; }
.hud-tug .line { position: absolute; left: 0; right: 0; top: 50%; height: 4px; margin-top: -2px; border-radius: 2px;
  background: repeating-linear-gradient(115deg, #f1d9a6 0 5px, #c9a46a 5px 8px); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3); }
.hud-tug .knot { position: absolute; top: 50%; left: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
  background: #e2553f; border: 2px solid #fff; box-sizing: border-box; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  transition: left 0.08s linear; }
.hud-tug.warn .rope { animation: hud-tremble 0.07s linear infinite alternate; }
@keyframes hud-tremble { from { transform: translateY(calc(-0.5px - 2.5px * var(--w, 0))); }
  to { transform: translateY(calc(0.5px + 2.5px * var(--w, 0))); } }
.hud-health { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(44px + env(safe-area-inset-top));
  padding: 5px 9px 5px 8px; border-radius: 12px; display: flex; align-items: center; gap: 5px; opacity: 0;
  transform: translateY(-4px); transition: opacity 0.3s ease, transform 0.3s ease; }
.hud-health.on { opacity: 1; transform: none; }
.hud-text { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(72px + env(safe-area-inset-top)); max-width: 250px;
  padding: 5px 11px; border-radius: 12px; font-size: 12px; line-height: 1.25; text-align: left; box-sizing: border-box;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden;
  opacity: 0; transform: translateY(-4px); transition: opacity 0.3s ease, transform 0.3s ease; }
.hud-text.on { opacity: 1; transform: none; }
.hud-health.shake { animation: hud-hurt-shake 0.3s linear; }
@keyframes hud-hurt-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-5px); } 40% { transform: translateX(5px); }
  60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }
.hud-health .heart { font-size: 11px; line-height: 1; }
.hud-health .who { font-size: 11px; font-weight: 700; line-height: 1; }   /* (finding 21: the bar 46 px, was 64, so the pill keeps within LOW.health) */
.hud-health .bar { width: 46px; height: 7px; border-radius: 4px; background: rgba(255, 255, 255, 0.22); overflow: hidden; }
.hud-health .fill { display: block; width: 100%; height: 100%; border-radius: 4px; background: #ff6f7d;
  transform-origin: left center; transition: transform 0.25s ease; }
.hud-thought { position: absolute; left: 0; top: 0; max-width: ${THOUGHT.w}px; padding: 8px 13px; border-radius: 18px;
  box-sizing: border-box; background: rgba(255, 255, 255, 0.9); color: #2c2a28; font-size: 12.5px; font-weight: 600;
  line-height: 1.3; text-align: center; box-shadow: 0 3px 12px rgba(0, 0, 0, 0.2); opacity: 0; pointer-events: none;
  transition: opacity ${THOUGHT.fade}s ease; will-change: transform, opacity; }
.hud-thought.on { opacity: 1; }
.hud-thought::before, .hud-thought::after { content: ''; position: absolute; left: var(--tail, 50%); border-radius: 50%;
  background: rgba(255, 255, 255, 0.9); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15); }
.hud-thought::before { width: 12px; height: 12px; bottom: -15px; margin-left: -6px; }
.hud-thought::after { width: 7px; height: 7px; bottom: -25px; margin-left: -3.5px; }
.hud-thought .i { margin-right: 4px; }
.hud-thought .i:empty { display: none; }
.hud-hit { position: absolute; left: 0; top: 0; white-space: nowrap; font-size: ${HIT.size}px; font-weight: 800; line-height: 1;
  color: #fff; letter-spacing: 0.01em; -webkit-text-stroke: 4px rgba(24, 26, 30, 0.85); paint-order: stroke fill;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.35); opacity: 0; pointer-events: none; will-change: transform, opacity; }
/* (Language Switch) Chinese: no letter-spacing (the hit words keep their 800: big, outlined) */
.hud-hit:lang(zh), .hud-btn.pull:lang(zh) { letter-spacing: 0; }
/* (Funny all day, funny.js) an emoji reaction over a head: wordless, about a second, a little pop in */
.hud-emo { position: absolute; left: 0; top: 0; font-size: ${TUNE.funny.emojiDraw.px}px; line-height: 1; pointer-events: none; display: none;
  filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35)); }
.hud-emo.on { display: block; animation: hud-emo-pop ${TUNE.funny.emojiDraw.pop}s ease-out; }
@keyframes hud-emo-pop { from { opacity: 0; scale: 0.4; } to { opacity: 1; scale: 1; } }
.hud-talk { position: absolute; left: 0; top: 0; max-width: ${TALK.w}px; padding: 7px 12px; border-radius: 12px; box-sizing: border-box;
  font-size: 12.5px; font-weight: 600; line-height: 1.3; text-align: center; opacity: 0; pointer-events: none;
  transition: opacity ${TALK.fade}s ease; will-change: transform, opacity; }
.hud-talk.on { opacity: 1; }
.hud-talk::after { content: ''; position: absolute; left: var(--tail, 50%); bottom: -${TALK.tail + 1}px; width: 16px; height: ${TALK.tail}px;
  margin-left: -8px; background: rgba(18, 22, 26, 0.5); -webkit-backdrop-filter: blur(9px); backdrop-filter: blur(9px);
  clip-path: polygon(0 0, 100% 0, 50% 100%); }
/* (Victor's playtest note 14) pinned at the screen's edge towards them: no tail, a small pointer their way instead */
.hud-talk.edge::after { display: none; }
.hud-talk .ptr { position: absolute; left: 0; top: 0; width: 0; height: 0; margin-top: -${TALK.ptrW / 2}px; display: none;
  border-left: ${TALK.ptr}px solid rgba(18, 22, 26, 0.5); border-top: ${TALK.ptrW / 2}px solid transparent;
  border-bottom: ${TALK.ptrW / 2}px solid transparent; transform-origin: 0 50%; }
.hud-talk.edge .ptr { display: block; }
/* (Victor's playtest note 11) a wait under way: a ring over you filling, greyed as it fades if you walk off part way */
.hud-wait { position: absolute; left: 0; top: 0; width: ${WAIT.size}px; height: ${WAIT.size}px; margin: -${WAIT.size}px 0 0 -${WAIT.size / 2}px;
  opacity: 0; pointer-events: none; transition: opacity ${WAIT.fade}s ease; will-change: transform, opacity; }
.hud-wait.on { opacity: 1; }
.hud-wait svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
.hud-wait .track { fill: rgba(18, 22, 26, 0.45); stroke: rgba(255, 255, 255, 0.28); stroke-width: 3.5; }
.hud-wait .fill { fill: none; stroke: #fff; stroke-width: 3.5; stroke-linecap: round; transition: stroke 0.15s ease; }
.hud-wait.cancel .fill { stroke: rgba(255, 255, 255, 0.3); }
`;

const MARKUP = `
<div class="hud-fade"></div>
<div class="hud-hurt"></div>
<div class="hud-status hud-glass"></div>
<div class="hud-clock hud-glass"></div>
<button type="button" class="hud-mute hud-glass" aria-label="${HUD.soundOn}" aria-pressed="false"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6h2.5l3.5-3v10l-3.5-3h-2.5z" fill="currentColor"/><path class="wave" d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.6a6 6 0 0 1 0 8.8"/><path class="cross" d="M11 6l4 4M15 6l-4 4"/></svg></button>
<button type="button" class="hud-pause hud-glass" aria-label="${HUD.pause}"><svg viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="2.5" width="3" height="11" rx="1"/><rect x="9.5" y="2.5" width="3" height="11" rx="1"/></svg></button>
<button type="button" class="hud-skip hud-glass" aria-label="${HUD.skip}"><span class="t"></span><svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 3.2v9.6L8.4 8z"/><path d="M8 3.2v9.6L14.4 8z"/><rect x="13.6" y="3.2" width="1.6" height="9.6" rx="0.6"/></svg><span class="j"></span></button>
<div class="hud-jump hud-glass" role="menu" aria-label="${HUD.jump}"></div>
<div class="hud-health hud-glass"><span class="who">${HUD.you}</span><span class="heart">❤️</span><span class="bar"><span class="fill"></span></span></div>
<div class="hud-hint hud-glass">${HUD.hint}</div>
<div class="hud-text hud-glass"></div>
<div class="hud-msg hud-glass"></div>
<div class="hud-thought"><span class="i"></span><span class="t"></span></div>
<div class="hud-talk hud-glass"><span class="t"></span><span class="ptr"></span></div>
${'<div class="hud-emo"></div>'.repeat(TUNE.funny.emojiDraw.pool)}
<div class="hud-wait"><svg viewBox="0 0 30 30"><circle class="track" cx="15" cy="15" r="12"/><circle class="fill" cx="15" cy="15" r="12"/></svg></div>
<div class="hud-hit"></div>
<div class="hud-bump hud-glass"><span class="title"></span><span class="sub"></span></div>
<div class="hud-arrow hud-glass lead"><span>🦮</span><i></i></div>
<div class="hud-arrow hud-glass dog"><span>🐶</span><i></i></div>
<div class="hud-arrow hud-glass poo"><span>💩</span><i></i></div>
<div class="hud-arrow hud-glass want"><span></span><i></i></div>
<div class="hud-arrow hud-glass ear"><span></span><i></i></div>
<div class="hud-spot hud-glass"></div>
${'<div class="hud-car hud-glass"><span>🚗</span></div>'.repeat(TUNE.cars.warn.most)}
<div class="hud-tug hud-glass"><span class="say"></span><span class="end"></span><span class="rope"><i class="line"></i><b class="knot"></b></span><span class="end"></span></div>
<div class="hud-col">
  <div class="hud-slot bagslot off"><button type="button" class="hud-btn hud-glass bag off" data-action="bag"><span class="i"></span><span class="t"></span></button></div>
  <div class="hud-slot"><button type="button" class="hud-btn hud-glass pat off" data-action="pat"><span class="i">🐾</span><span class="t">${HUD.pat}</span></button></div>
  <div class="hud-slot"><button type="button" class="hud-btn hud-glass ctx off" data-action="context"><svg class="ring" viewBox="0 0 72 72"><circle class="track" cx="36" cy="36" r="34"/><circle class="fill" cx="36" cy="36" r="34"/></svg><span class="i"></span><span class="t"></span><svg class="swipes" viewBox="0 0 26 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5h22M6 1.5L2 5l4 3.5M20 1.5L24 5l-4 3.5"/></svg></button></div>
  <div class="hud-slot"><button type="button" class="hud-btn hud-glass treat" data-action="treat"><span class="i">🦴</span><span class="t long">${HUD.treat} <b></b></span></button></div>
  <div class="hud-slot"><button type="button" class="hud-btn hud-glass pull off" data-action="pull"><span class="t">${HUD.pull}</span></button></div>
  <div class="hud-slot"><button type="button" class="hud-btn hud-glass sit off" data-action="sit"><span class="i">✋</span><span class="t">${HUD.sit}</span></button></div>
</div>`;

const COL = { w: 88, h: 6 * 88 + 5 * 8, right: 10, bottom: 22 }, COL5 = 5 * 88 + 4 * 8;
const BTN_IN = (88 - 72) / 2;
export const SNIFF = { size: 64, gap: 4, right: 10 + 88 + 4, bottom: 22 + (88 - 64) / 2 };
let sniffOn = false;
export function hudSniff(hud, on) { hud.sniffOn = !!on; }
const ENDS = { you: ['🐶', '🧍'], her: ['🧍', '🐶'] };
let colH = COL5;
export const BAG_EN = { pickUp: ['🛍️', 'Pick up'], binIt: ['🗑️', 'Bin it'] };
export const BAG = overlayLabels(BAG_EN, ZH.BAG);
const RING = 2 * Math.PI * 34;
const LONG = 12;
let mapTop = MAP.top;
const EDGE = 26, TOP = 136;
const CLEAR = 60;
const PLACED = [];
let placed = 0;
let keep = null;

export function createHud(root) {
  const doc = root.ownerDocument;
  if (!doc.getElementById('hud-style')) {
    const style = doc.createElement('style');
    style.id = 'hud-style';
    style.textContent = STYLE;
    doc.head.appendChild(style);
  }
  root.classList.add('hud');
  root.innerHTML = MARKUP;
  const q = s => root.querySelector(s);
  const hud = {
    root, status: q('.hud-status'), msg: q('.hud-msg'), clock: q('.hud-clock'), text: q('.hud-text'),
    fade: q('.hud-fade'), hurt: q('.hud-hurt'), bump: q('.hud-bump'), bag: q('.bag'), pat: q('.pat'), ctx: q('.ctx'), treat: q('.treat'), pull: q('.pull'), pullT: q('.pull .t'), sit: q('.sit'),
    health: q('.hud-health'), healthFill: q('.hud-health .fill'), mute: q('.hud-mute'), pause: q('.hud-pause'), skip: q('.hud-skip'), skipText: q('.hud-skip .t'),
    jumpText: q('.hud-skip .j'), jump: q('.hud-jump'), hint: q('.hud-hint'), onJump: null, onJumpTouch: null, pressing: null,
    arrows: { lead: q('.hud-arrow.lead'), dog: q('.hud-arrow.dog'), poo: q('.hud-arrow.poo'), want: q('.hud-arrow.want'), ear: q('.hud-arrow.ear') }, spot: q('.hud-spot'), cars: [...root.querySelectorAll('.hud-car')],
    tug: q('.hud-tug'), tugKnot: q('.hud-tug .knot'), tugSay: q('.hud-tug .say'), healthWho: q('.hud-health .who'), tugEnds: [...root.querySelectorAll('.hud-tug .end')],
    thought: q('.hud-thought'), thinking: { on: false, text: '', icon: '', w: 0, h: 0, style: '', tail: '', left: 0, top: 0 },
    mapBox: { left: 0, top: 0, right: 0, bottom: 0 }, mapOn: false,
    hit: q('.hud-hit'), hitting: { word: '', w: 0, h: 0, style: '', op: '' },
    emo: [...root.querySelectorAll('.hud-emo')].map(el => ({ el, e: '', on: false, style: '' })),
    talk: q('.hud-talk'), talking: { on: false, text: '', w: 0, h: 0, style: '', tail: '', left: 0, top: 0, edge: false, ptr: '' },
    wait: q('.hud-wait'), waitFill: q('.hud-wait .fill'), waiting: { on: false, k: -1, style: '', dash: '', cancel: false },
    last: { how: null, prog: -1, bag: null, beside: false, patGone: false, pat: false, ctx: null, treats: null, treatOff: false, lead: false, block: false, sit: false, status: '', msg: '', room: undefined, what: undefined,
      clock: '', text: '', fade: 0, bump: null, health: 100, healthOn: false, hurt: false, shake: false,
      hookArrow: { on: false, x: NaN, y: NaN, turn: NaN }, dogArrow: { on: false, x: NaN, y: NaN, turn: NaN }, dogFade: '',
      pooArrow: { on: false, x: NaN, y: NaN, turn: NaN }, wantArrow: { on: false, x: NaN, y: NaN, turn: NaN, icon: '' }, earArrow: { on: false, x: NaN, y: NaN, turn: NaN, icon: '' }, spot: { on: false, x: NaN, y: NaN, icon: '' }, ctxText: '',
      mapTopKey: '', coverKey: '', hasMap: false, mapOff: false,
      cars: [], muted: false, tugSay: '', healthWho: '', skip: null, jumpOn: false, giving: false, jumpOpen: false, expanded: null, jumpRows: '', hint: false, low: false, lowKey: '', wrapKey: '', dot: '', tugOn: false, tugWho: null, tugX: NaN, tugW: 0 },
  };
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) hud.mute.addEventListener(type, e => e.stopPropagation());
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) hud.pause.addEventListener(type, e => e.stopPropagation());
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) hud.skip.addEventListener(type, e => e.stopPropagation());
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) hud.jump.addEventListener(type, e => e.stopPropagation());
  const touchJump = on => { if (hud.onJumpTouch) hud.onJumpTouch(on); };
  hud.jump.addEventListener('pointerdown', e => { hud.pressing = e.pointerId; touchJump(true); });
  hud.jump.addEventListener('wheel', () => { touchJump(true); if (hud.pressing === null) touchJump(false); }, { passive: true });
  for (const type of ['pointerup', 'pointercancel']) doc.defaultView.addEventListener(type, e => {
    if (hud.pressing === null || e.pointerId !== hud.pressing) return;
    hud.pressing = null; touchJump(false);
  }, true);
  hud.jump.addEventListener('click', e => {
    const row = e.target.closest ? e.target.closest('button[data-part]') : null;
    if (hud.pressing !== null) { hud.pressing = null; touchJump(false); }
    if (row && hud.onJump) hud.onJump(row.dataset.part);
  });
  for (let i = 0; i < hud.cars.length; i++) {
    hud.last.cars.push({ on: false, x: NaN, y: NaN, ex: NaN, ey: NaN, size: NaN, flip: false, bright: NaN });
  }
  hud.ctxIcon = hud.ctx.querySelector('.i');
  hud.ctxText = hud.ctx.querySelector('.t');
  hud.ctxFill = hud.ctx.querySelector('.ring .fill');
  hud.ctxFill.style.strokeDasharray = RING;
  hud.ctxFill.style.strokeDashoffset = RING;
  hud.treatN = hud.treat.querySelector('b');
  hud.bagIcon = hud.bag.querySelector('.i');
  hud.bagText = hud.bag.querySelector('.t');
  hud.work = createWorkPanel(root);
  return hud;
}

function freshen(el) {
  if (!el.animate) return;
  for (const a of el.getAnimations()) if (a.id === 'freshen') a.cancel();
  el.animate([{ opacity: 0.25, offset: 0 }], { duration: 220, easing: 'ease-out', id: 'freshen' });
}

export function renderHud(hud, v) {
  const last = hud.last;

  const hand = !!v.carrying;
  const pat = !!v.pat && !hand;
  if (pat !== last.pat) { hud.pat.classList.toggle('off', !pat); last.pat = pat; }

  const poo = BAG[v.bag] ? v.bag : null;
  const side = !poo && CONTEXT[v.beside] ? v.beside : null;
  const bag = poo || side, label = poo ? BAG[poo] : side ? (v.besideLabel ? [CONTEXT[side][0], v.besideLabel] : CONTEXT[side]) : null;
  if (bag !== last.bag) {
    if (bag) { hud.bagIcon.textContent = label[0]; hud.bagText.textContent = label[1]; hud.bagText.classList.toggle('long', labelLen(label[1]) > LONG); if (last.bag) freshen(hud.bag); }
    if (!bag !== !last.bag) { hud.bag.classList.toggle('off', !bag); hud.bag.parentElement.classList.toggle('off', !bag); }
    last.bag = bag;
  }
  if (!!side !== last.beside) { hud.bag.classList.toggle('beside', !!side); last.beside = !!side; }
  const gone = !!side && !pat && !hud.peanut;
  if (gone !== last.patGone) { hud.pat.parentElement.classList.toggle('gone', gone); last.patGone = gone; }
  colH = bag && !gone ? COL.h : COL5;

  const ctx = CONTEXT[v.context] && !(hand && v.context === 'use:ball') ? v.context : null;
  const word = ctx ? v.word || CONTEXT[ctx][1] : '';
  if (ctx !== last.ctx || word !== last.ctxText) {
    last.ctxText = word;
    if (ctx) {
      hud.ctx.classList.toggle('paw', CONTEXT[ctx][0] === '🐾');
      hud.ctxIcon.textContent = CONTEXT[ctx][0];
      hud.ctxText.textContent = word;
      hud.ctxText.classList.toggle('long', labelLen(word) > LONG);
      if (last.ctx) freshen(hud.ctx);
    }
    if (!ctx !== !last.ctx) hud.ctx.classList.toggle('off', !ctx);
    last.ctx = ctx;
  }

  const how = ctx && (v.how === 'hold' || v.how === 'swipe') ? v.how : null;
  if (how !== last.how) {
    hud.ctx.classList.toggle('hold', how === 'hold');
    hud.ctx.classList.toggle('swipe', how === 'swipe');
    last.how = how;
  }
  const prog = how === 'hold' ? Math.round(Math.min(1, Math.max(0, v.progress || 0)) * 200) / 200 : 0;
  if (prog !== last.prog) { hud.ctxFill.style.strokeDashoffset = RING * (1 - prog); last.prog = prog; }

  const treats = Math.max(0, v.treats | 0);
  if (treats !== last.treats) {
    hud.treatN.textContent = '×' + treats;
    if (last.treats !== null) freshen(hud.treat);
    last.treats = treats;
  }
  const treatOff = hand || treats <= 0;
  if (treatOff !== last.treatOff) { hud.treat.classList.toggle('off', treatOff); last.treatOff = treatOff; }

  const block = !v.match && !v.fence && !!v.frenzy;
  const lead = !!v.onLead || !!v.match || !!v.frenzy;
  if (lead !== last.lead) { hud.pull.classList.toggle('off', !lead); last.lead = lead; }
  if (lead && block !== last.block) { hud.pullT.textContent = block ? HUD.block : HUD.pull; last.block = block; }

  const sit = !!v.sit;
  if (sit !== last.sit) { hud.sit.classList.toggle('off', !sit); last.sit = sit; }

  if (v.room !== last.room || v.what !== last.what) {
    const place = PLACES[v.room] || '', where = v.what || '';
    const status = place && where ? `${place} · ${where}` : place || where;
    if (status !== last.status) {
      last.dot = place && where ? where : '';
      if (status) {
        hud.status.textContent = '';
        hud.status.classList.remove('wrapped');
        const parts = place && where ? [place, `· ${where}`] : [status];
        parts.forEach((t, i) => {
          const sp = hud.status.ownerDocument.createElement('span'); sp.textContent = t;
          if (i) hud.status.append(' ');
          hud.status.append(sp);
        });
        if (last.status) freshen(hud.status);
      }
      if (!status !== !last.status) hud.status.classList.toggle('on', !!status);
      last.status = status;
    }
    last.room = v.room; last.what = v.what;
  }

  const msg = v.msg || '';
  if (msg !== last.msg) {
    if (msg) { hud.msg.textContent = msg; if (last.msg) freshen(hud.msg); }
    if (!msg !== !last.msg) hud.msg.classList.toggle('on', !!msg);
    last.msg = msg;
  }

  day(hud, v, last);
  rope(hud, v.match || null, last);
  renderWork(hud.work, v.bump ? null : v.work || null);
  hud.workEnd = workEnd(hud);

  const mute = !!v.muted;
  if (mute !== last.muted) {
    hud.mute.classList.toggle('off', mute);
    hud.mute.setAttribute('aria-label', mute ? HUD.soundOff : HUD.soundOn);
    hud.mute.setAttribute('aria-pressed', String(mute));
    last.muted = mute;
  }

  const jump = v.jump || null, skip = jump ? null : v.skip === undefined ? null : v.skip, open = !!(jump && jump.open);
  if (skip !== last.skip || !!jump !== last.jumpOn) {
    hud.skip.classList.toggle('on', skip !== null || !!jump);
    hud.skip.classList.toggle('armed', !!skip);
    hud.skip.classList.toggle('jump', !!jump);
    hud.root.classList.toggle('jumpy', !!jump);
    hud.skipText.textContent = skip || '';
    hud.jumpText.textContent = jump ? HUD.jump : '';
    hud.skip.setAttribute('aria-label', jump ? HUD.jump : skip || HUD.skip);
    last.skip = skip; last.jumpOn = !!jump;
  }
  const giving = !!skip || open;
  if (giving !== last.giving) { hud.root.classList.toggle('skipping', giving); last.giving = giving; }
  const expanded = jump ? String(open) : null;
  if (expanded !== last.expanded) {
    if (expanded) hud.skip.setAttribute('aria-expanded', expanded); else hud.skip.removeAttribute('aria-expanded');
    last.expanded = expanded;
  }
  if (open) {
    const rows = jump.rows || [], key = rows.map(r => r.key + '\t' + r.text).join('\n');
    if (key !== last.jumpRows && hud.pressing === null) { jumpRows(hud, rows); last.jumpRows = key; }
  }
  if (!open) hud.pressing = null;
  if (open !== last.jumpOpen) { hud.jump.classList.toggle('on', open); hud.skip.classList.toggle('open', open); last.jumpOpen = open; }
  const lowKey = last.jumpOn ? last.status : '', wrapKey = last.dot ? last.status + '|' + last.jumpOn : '';
  if (wrapKey !== last.wrapKey || lowKey !== last.lowKey) {
    const [a, b] = hud.status.children;
    hud.status.classList.remove('low', 'wrapped');
    if (b) b.textContent = '· ' + last.dot;
    const wrapped = !!b && b.offsetTop > a.offsetTop + 1;
    if (wrapped) { b.textContent = last.dot; hud.status.classList.add('wrapped'); }
    let low = false;
    if (lowKey) for (const sp of hud.status.children) if (sp.scrollWidth > sp.clientWidth + 0.5) low = true;
    if (low) { hud.status.classList.remove('wrapped'); hud.status.classList.add('low'); if (b) b.textContent = '· ' + last.dot; }
    last.low = low; last.lowKey = lowKey; last.wrapKey = wrapKey;
  }
  const hint = !!v.jumpHint && !open && !last.text && !last.low;
  if (hint !== last.hint) { hud.hint.classList.toggle('on', hint); last.hint = hint; }
  mapPlace(hud, last);
  mapCover(hud, last);

  placed = 0;
  keep = v.keep || null;
  sniffOn = !!hud.peanut && !!hud.sniffOn;
  arrow(hud.arrows.lead, last.hookArrow, (v.leadAt === 'hook' || v.leadDown) && !v.hookOff ? v.hook : null, null, !!hud.peanut);
  arrow(hud.arrows.dog, last.dogArrow, !v.onLead ? v.dog : null);
  const fade = last.dogArrow.on && Number.isFinite(v.dogFade) ? String(Math.round(v.dogFade * 100) / 100) : '';
  if (fade !== last.dogFade) { hud.arrows.dog.style.opacity = fade; last.dogFade = fade; }
  arrow(hud.arrows.poo, last.pooArrow, v.poo || null);
  const icon = v.want && v.wantIcon ? v.wantIcon : '';
  if (icon && icon !== last.wantArrow.icon) { hud.arrows.want.firstChild.textContent = icon; last.wantArrow.icon = icon; }
  arrow(hud.arrows.want, last.wantArrow, icon ? v.want : null, v.wantBubble || null);
  const ear = v.ear && v.earIcon ? v.earIcon : '';
  if (ear && ear !== last.earArrow.icon) { hud.arrows.ear.firstChild.textContent = ear; last.earArrow.icon = ear; }
  arrow(hud.arrows.ear, last.earArrow, ear ? v.ear : null);
  spot(hud.spot, last.spot, v.spot && v.spotIcon ? v.spot : null, v.spotIcon);
  const dt = v.dt === undefined ? Infinity : v.dt;
  for (let i = 0; i < hud.cars.length; i++) carMarker(hud.cars[i], last.cars[i], v.cars ? v.cars[i] : null, dt);
}

function jumpRows(hud, rows) {
  const doc = hud.root.ownerDocument;
  hud.jump.textContent = '';
  for (const r of rows) {
    const b = doc.createElement('button'), w = doc.createElement('span'), i = r.text.indexOf('  ');
    b.type = 'button'; b.dataset.part = r.key; b.setAttribute('role', 'menuitem');
    w.className = 'w'; w.textContent = i < 0 ? '' : r.text.slice(0, i);
    b.append(w, i < 0 ? r.text : r.text.slice(i));
    hud.jump.append(b);
  }
}

const ROUNDS = 25;
export function headLift(anchorY, headY) {
  return Math.max(0, anchorY - (THOUGHT.gap - ROUNDS) - (headY - TUNE.thoughtHead));
}
export function renderThought(hud, text, at, lift = 0, clear = 0, icon = null) {
  const el = hud.thought, th = hud.thinking, on = !!text && !!at && !at.behind, ic = icon || '';
  if (on && (text !== th.text || ic !== th.icon)) {
    el.firstChild.textContent = ic; el.lastChild.textContent = text; th.text = text; th.icon = ic;
    th.w = el.offsetWidth; th.h = el.offsetHeight;
  }
  if (on !== th.on) { el.classList.toggle('on', on); th.on = on; }
  if (!at || at.behind || !th.text) return;
  const W = window.innerWidth, H = window.innerHeight, E = THOUGHT.edge, w = th.w, h = th.h;
  const hx = (at.x + 1) / 2 * W, hy = (1 - at.y) / 2 * H;
  const rope = hud.last.tugOn ? TUG_TOP[hud.last.tugWho || 'you'] + TUG_H + E : 0;
  let top = Math.max(TOP, clear, rope, hud.workEnd ? hud.workEnd + E : 0, hy - THOUGHT.gap - lift - h);
  const colTop = H - COL.bottom - colH, beside = t => t + h > colTop - E;
  let right = beside(top) ? W - COL.right - COL.w - E : W - E;
  let left = Math.max(E, Math.min(right - w, hx - w / 2));
  const mb = hud.mapOn && hud.mapBox;
  if (mb && left < mb.right + E && mb.left - E < left + w && top < mb.bottom + E && mb.top - E < top + h + ROUNDS) {
    if (mb.right + E <= right - w) left = mb.right + E;
    else {
      top = mb.bottom + E; right = beside(top) ? W - COL.right - COL.w - E : W - E;
      left = Math.max(E, Math.min(right - w, hx - w / 2));
    }
  }
  const tail = Math.max(14, Math.min(w - 14, hx - left)).toFixed(0) + 'px';
  const style = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  if (style !== th.style) { el.style.transform = style; th.style = style; }
  th.left = left; th.top = top;
  if (tail !== th.tail) { el.style.setProperty('--tail', tail); th.tail = tail; }
}

const _avoid = [];
for (let i = 0; i < 7; i++) _avoid.push([0, 0, 0, 0]);
export function renderTalk(hud, text, at, bubbles = null, icon = null, clear = 0, pin = '') {
  const el = hud.talk, s = hud.talking, edge = !!pin && !!at && offScreen(at), words = edge ? pin : text;
  const want = !!words && !!at && (edge || !at.behind);
  if (edge !== s.edge) { el.classList.toggle('edge', edge); s.edge = edge; }
  if (want && words !== s.text) {
    el.firstChild.textContent = words; s.text = words;
    s.w = el.offsetWidth; s.h = el.offsetHeight;
  }
  const out = !!at && offScreen(at);
  if (want && !out) s.seen = words; else if (!want) s.seen = '';
  let on = want && !(out && !edge && s.seen === words);
  if (on && edge) on = pinTalk(hud, el, s, at, clear);
  else if (on) {
    const W = window.innerWidth, H = window.innerHeight, E = TALK.edge, w = s.w, h = s.h + TALK.tail, A = TALK.apart;
    const hx = (at.x + 1) / 2 * W, hy = (1 - at.y) / 2 * H, R = TUNE.ownerDay.hits.overBubble;
    let n = 0;
    const th = hud.thinking;
    if (th.on) n = box(n, th.left, th.top, th.left + th.w, th.top + th.h + TALK.rounds);
    for (let i = 0; bubbles && i < bubbles.length && n < _avoid.length; i++) {
      const { mid: m, hw = R, hh = R } = bubbles[i];
      n = box(n, m.x - hw, m.y - hh, m.x + hw, m.y + hh);
    }
    if (icon && n < _avoid.length) n = box(n, icon.x - R, icon.y - R, icon.x + R, icon.y + R);
    const mb = hud.mapOn && hud.mapBox;
    if (mb && n < _avoid.length) n = box(n, mb.left, mb.top, mb.right, mb.bottom);
    const rope = hud.last.tugOn ? TUG_TOP[hud.last.tugWho || 'you'] + TUG_H + E : 0, lo = Math.max(TOP, clear, rope, hud.workEnd ? hud.workEnd + E : 0);
    const colTop = H - COL.bottom - colH;
    let top = Math.max(lo, hy - TALK.gap - h), left = across(hx - w / 2, top, w, h, colTop, W), ok = fits(left, top, w, h, n, lo, colTop, W, H);
    for (let i = 0; !ok && i < n; i++) {
      const b = _avoid[i];
      for (let k = 0; k < 4 && !ok; k++) {
        const j = BESIDE_FIRST[k];
        const t = j === 0 ? b[1] - A - h : j === 3 ? b[3] + A : top, l = j === 1 ? b[2] + A : j === 2 ? b[0] - A - w : across(hx - w / 2, t, w, h, colTop, W);
        if (fits(l, t, w, h, n, lo, colTop, W, H)) { left = l; top = t; ok = true; }
      }
    }
    if (ok) {
      const tail = Math.max(12, Math.min(w - 12, hx - left)).toFixed(0) + 'px';
      const style = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      if (style !== s.style) { el.style.transform = style; s.style = style; }
      if (tail !== s.tail) { el.style.setProperty('--tail', tail); s.tail = tail; }
      s.left = left; s.top = top;
    }
    on = ok;
  }
  if (on !== s.on) { el.classList.toggle('on', on); s.on = on; }
}
const PIN = { x: 0, y: 0 };
function pinTalk(hud, el, s, at, clear) {
  const W = window.innerWidth, H = window.innerHeight, w = s.w, h = s.h;
  const cx = Math.min(W / 2, W - COL.right - COL.w - EDGE - CLEAR), cy = Math.min(H / 2, H - COL.bottom - colH - EDGE - CLEAR);
  let x = Math.max(-1e6, Math.min(1e6, at.x || 0)), y = Math.max(-1e6, Math.min(1e6, at.y || 0));
  if (at.behind) { x = -x; y = -y; }
  let dx = W / 2 + x * W / 2 - cx, dy = H / 2 - y * H / 2 - cy;
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) dy = 1;
  const lo = Math.max(TOP, clear, hud.workEnd ? hud.workEnd + TALK.edge : 0), hold = (v, a, b) => Math.max(a, Math.min(b, v));
  let left = 0, top = 0, ok = false;
  search: for (let k = 0; k <= TALK.tries; k++) {
    for (const sg of k ? [1, -1] : [1]) {
      const a = sg * k * TUNE.arrows.turn, c = Math.cos(a), sn = Math.sin(a);
      edgeOf(cx, cy, dx * c - dy * sn, dx * sn + dy * c, PIN);
      left = hold(PIN.x - w / 2, EDGE, W - EDGE - w); top = hold(PIN.y - h / 2, lo, H - EDGE - h);
      for (let i = 0; i < TALK.pulls && !(ok = roomy(left, top, w, h, cx, cy)); i++) {
        left += (cx - (left + w / 2)) * TALK.pull; top = Math.max(lo, top + (cy - (top + h / 2)) * TALK.pull);
      }
      if (ok) break search;
    }
  }
  if (!ok) return false;
  const a = Math.atan2(dy, dx), c = Math.cos(a), sn = Math.sin(a), k = Math.min(w / 2 / Math.max(Math.abs(c), 1e-6), h / 2 / Math.max(Math.abs(sn), 1e-6));
  const ptr = `translate(${(w / 2 + c * k).toFixed(1)}px, ${(h / 2 + sn * k).toFixed(1)}px) rotate(${a.toFixed(2)}rad)`;
  if (ptr !== s.ptr) { el.lastChild.style.transform = ptr; s.ptr = ptr; }
  const style = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  if (style !== s.style) { el.style.transform = style; s.style = style; }
  s.left = left; s.top = top;
  return true;
}
function roomy(l, t, w, h, cx, cy) {
  for (let i = 0; i < 4; i++) {
    const qx = i & 1 ? l + w : l, qy = i & 2 ? t + h : t;
    edgeOf(cx, cy, qx - cx, qy - cy, TRY);
    if (Math.hypot(TRY.x - cx, TRY.y - cy) < Math.hypot(qx - cx, qy - cy) - 0.5) return false;
  }
  return true;
}

export function renderWait(hud, k, at) {
  const el = hud.wait, s = hud.waiting, want = k >= 0 && !!at && !at.behind && !offScreen(at);
  if (want) {
    const W = window.innerWidth, H = window.innerHeight, px = Math.round((at.x + 1) / 2 * W), py = Math.round((1 - at.y) / 2 * H - WAIT.gap);
    const style = `translate(${px}px, ${py}px)`, dash = (WAIT.len * (1 - Math.min(1, k))).toFixed(1);
    if (style !== s.style) { el.style.transform = style; s.style = style; }
    if (dash !== s.dash) { hud.waitFill.style.strokeDasharray = String(WAIT.len); hud.waitFill.style.strokeDashoffset = dash; s.dash = dash; }
    if (s.cancel) { el.classList.remove('cancel'); s.cancel = false; }
    s.k = k;
  } else if (s.on && s.k < WAIT.done && !s.cancel) { el.classList.add('cancel'); s.cancel = true; }
  if (want !== s.on) { el.classList.toggle('on', want); s.on = want; }
}

function across(l, t, w, h, colTop, W) {
  const E = TALK.edge, right = t + h > colTop - E ? W - COL.right - COL.w - E : W - E;
  return Math.max(E, Math.min(right - w, l));
}
function box(n, l, t, r, b) { const a = _avoid[n]; a[0] = l; a[1] = t; a[2] = r; a[3] = b; return n + 1; }
function fits(l, t, w, h, n, lo, colTop, W, H) {
  const E = TALK.edge, A = TALK.apart;
  if (t < lo - 0.5 || t + h > H - E + 0.5) return false;
  const right = t + h > colTop - E ? W - COL.right - COL.w - E : W - E;
  if (l < E - 0.5 || l + w > right + 0.5) return false;
  for (let i = 0; i < n; i++) { const b = _avoid[i]; if (l < b[2] + A && b[0] - A < l + w && t < b[3] + A && b[1] - A < t + h) return false; }
  return true;
}

export function renderHit(hud, hit, at, bubbles = null) {
  const el = hud.hit, h = hud.hitting, on = !!hit && !!at && !at.behind;
  const op = on ? (1 - hit.k * hit.k).toFixed(2) : '0';
  if (op !== h.op) { el.style.opacity = op; h.op = op; }
  if (!on) return;
  if (hit.word !== h.word) {
    el.textContent = hit.word; h.word = hit.word;
    h.w = el.offsetWidth; h.h = el.offsetHeight;
  }
  const W = window.innerWidth, H = window.innerHeight, E = HIT.edge, rise = 1 - (1 - hit.k) * (1 - hit.k);
  const hx = (at.x + 1) / 2 * W, hy = (1 - at.y) / 2 * H;
  let left = Math.max(E, Math.min(W - E - h.w, hx - h.w / 2));
  const up = TUNE.ownerDay.hits.lift, R = TUNE.ownerDay.hits.overBubble;
  let foot = hy - HIT.gap;
  const th = hud.thinking, n = bubbles ? bubbles.length : 0;
  for (let pass = 0; pass <= n; pass++) {
    const was = foot;
    if (th.on && crosses(left, h.w, foot - up - h.h, foot, th.left, th.w, th.top, th.top + th.h)) foot = Math.min(foot, th.top - HIT.gap);
    const tk = hud.talking;
    if (tk.on && crosses(left, h.w, foot - up - h.h, foot, tk.left, tk.w, tk.top, tk.top + tk.h + TALK.tail)) foot = Math.min(foot, tk.top - HIT.gap);
    for (let i = 0; i < n; i++) {
      const b = bubbles[i], bt = b.mid.y - R;
      if (crosses(left, h.w, foot - up - h.h, foot, b.mid.x - R, 2 * R, bt, b.mid.y + R)) foot = Math.min(foot, bt - HIT.gap);
    }
    if (foot === was) break;
  }
  const mb = hud.mapOn && hud.mapBox;
  if (mb && crosses(left, h.w, Math.max(TOP, foot - up - h.h), Math.max(TOP + h.h, foot), mb.left - E, mb.right - mb.left + 2 * E, mb.top - E, mb.bottom + E)) {
    left = Math.min(W - E - h.w, mb.right + E);
  }
  const top = Math.max(TOP, foot - rise * up - h.h);
  const style = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  if (style !== h.style) { el.style.transform = style; h.style = style; }
}

const crosses = (left, w, top0, foot, bx, bw, bt, bb) => left < bx + bw && bx < left + w && top0 < bb && bt < foot;

export function fadeShown(f) { const k = Math.min(1, Math.max(0, f)); return k * k * (3 - 2 * k); }

function workEnd(hud) {
  const w = hud.work, L = w.last;
  if (!L.on) return 0;
  const key = [L.text, L.choices, L.punch, L.line, hud.root.clientWidth].join('|');
  if (key !== hud.workKey) { hud.workKey = key; hud.workFoot = w.el.offsetTop + w.el.offsetHeight; }
  return hud.workFoot;
}

function day(hud, v, last) {
  const clock = v.clock || '';
  if (clock !== last.clock) {
    if (clock) { hud.clock.textContent = clock; if (last.clock) freshen(hud.clock); }
    if (!clock !== !last.clock) hud.clock.classList.toggle('on', !!clock);
    last.clock = clock;
  }

  const text = v.msg ? '' : v.text || '';
  if (text !== last.text) {
    if (text) hud.text.textContent = text;
    if (!text !== !last.text) hud.text.classList.toggle('on', !!text);
    last.text = text;
  }

  const bump = v.bump || null;
  if (bump !== last.bump) {
    if (bump) { hud.bump.firstChild.textContent = bump[0]; hud.bump.lastChild.textContent = bump[1]; }
    if (!bump !== !last.bump) hud.bump.classList.toggle('on', !!bump);
    last.bump = bump;
  }

  const fade = Math.round(fadeShown(v.fade || 0) * 100) / 100;
  if (fade !== last.fade) { hud.fade.style.opacity = String(fade); last.fade = fade; }

  const who = v.healthWho || HUD.you;
  if (who !== last.healthWho) { hud.healthWho.textContent = who; last.healthWho = who; }
  const health = Math.round(Math.min(100, Math.max(0, Number.isFinite(v.health) ? v.health : 100)));
  const on = !!v.frenzy || health < 100;
  if (health !== last.health) { hud.healthFill.style.transform = `scaleX(${health / 100})`; last.health = health; }
  if (on !== last.healthOn) { hud.health.classList.toggle('on', on); last.healthOn = on; }
  const F = TUNE.frenzy.feel, hurt = v.bitten < F.flash, shake = v.bitten < F.shake;
  if (hurt !== last.hurt) { hud.hurt.classList.toggle('on', hurt); last.hurt = hurt; }
  if (shake !== last.shake) { hud.health.classList.toggle('shake', shake); last.shake = shake; }
}

function mapPlace(hud, last) {
  const root = hud.root, key = last.status + '|' + hud.status.className + '|' + root.clientWidth + 'x' + root.clientHeight;
  if (key === last.mapTopKey) return;
  last.mapTopKey = key;
  const rt = root.getBoundingClientRect().top, bar = hud.pause.getBoundingClientRect().bottom - rt;
  const chip = last.status ? hud.status.getBoundingClientRect().bottom - rt : 0;
  const t = Math.round(Math.max(bar, chip) + MAP.below);
  root.style.setProperty('--map-top', t + 'px');
  mapTop = t;
}
const COVER = '.work-panel.on, .hud-tug.on, .hud-jump.on, .hud-bump.on, .coach-line.on, .hud-msg.on, .hud-text.on, .hud-hint.on, .hud-health.on, .pea-plan.on, .pea-bar.on, .pea-free.on';
const WORDY = new Set(['hud-msg', 'hud-text', 'pea-plan']);
function mapCover(hud, last) {
  const root = hud.root, map = hud.map || (hud.map = root.querySelector('.hud-map'));
  if (!map) return;
  if (!last.hasMap) { root.classList.add('has-map'); last.hasMap = true; }
  const up = root.querySelectorAll(COVER);
  let key = root.clientWidth + 'x' + root.clientHeight + '|' + mapTop;
  for (const el of up) { const c = el.classList[0]; key += '|' + c + (WORDY.has(c) ? ':' + el.textContent : ''); }
  if (key === last.coverKey) return;
  last.coverKey = key;
  const rr = root.getBoundingClientRect(), b = hud.mapBox;
  b.left = map.offsetLeft; b.top = mapTop; b.right = b.left + MAP.w; b.bottom = mapTop + MAP.h;
  const room = hud.clock.getBoundingClientRect().right - rr.left - (MAPR - MAP.left - MAP.w) - b.right;
  for (const el of up) {
    const c = el.classList[0];
    if (c === 'hud-msg') { el.classList.remove('side'); if (el.scrollWidth + 2 <= room) el.classList.add('side'); }
    else if (c === 'hud-text') { el.classList.remove('wide'); if (el.scrollHeight > el.clientHeight + 1) el.classList.add('wide'); }
    else if (c === 'pea-plan') { el.classList.remove('wide'); if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) el.classList.add('wide'); }
  }
  let off = false;
  for (const el of up) {
    const r = el.getBoundingClientRect(), l = r.left - rr.left, t = r.top - rr.top;
    if (r.width > 0 && l < b.right && b.left < l + r.width && t < b.bottom && b.top < t + r.height) { off = true; break; }
  }
  if (off !== last.mapOff) { root.classList.toggle('map-off', off); last.mapOff = off; }
  hud.mapOn = !off;
}

function rope(hud, m, last) {
  const on = !!m;
  if (on !== last.tugOn) { hud.tug.classList.toggle('on', on); hud.root.classList.toggle('tug-on', on); last.tugOn = on; }
  const who = m && m.player === 'her' ? 'her' : 'you';
  if (m && who !== last.tugWho) {
    hud.tugEnds[0].textContent = ENDS[who][0]; hud.tugEnds[1].textContent = ENDS[who][1];
    hud.tug.style.top = `calc(${TUG_TOP[who]}px + env(safe-area-inset-top))`; last.tugWho = who;
  }
  const say = m ? HUD.tugTap.replace('{button}', m.tap || HUD.pull) : last.tugSay;
  if (say !== last.tugSay) { hud.tugSay.textContent = say; last.tugSay = say; }
  if (m) {
    const k = Math.min(1, Math.max(-1, Number(m.knot) || 0)), x = Math.round((who === 'her' ? 1 - k : 1 + k) * 500) / 10;
    if (x !== last.tugX) { hud.tugKnot.style.left = x + '%'; last.tugX = x; }
  }
  const w = m && m.warn > 0 ? Math.max(0.1, Math.round(Math.min(1, m.warn) * 10) / 10) : 0;
  if (w !== last.tugW) { hud.tug.classList.toggle('warn', w > 0); hud.tug.style.setProperty('--w', String(w)); last.tugW = w; }
}

export const tugTap = m => (!m ? null : m.player === 'her' ? 'bite' : 'pull');

const OUT = { x: 0, y: 0 };
const ON_X = 0.92, ON_Y = 0.85;
export const offScreen = p => !!p.behind || Math.abs(p.x || 0) > ON_X || Math.abs(p.y || 0) > ON_Y;
const UNDER = 8;
function hidden(last, x, y) {
  last.n = ((last.n || 0) + 1) % UNDER;
  if (last.n !== 1) return !!last.hid;
  const px = (1 + x) / 2 * window.innerWidth, py = (1 - y) / 2 * window.innerHeight, q = px > window.innerWidth - COL.right - COL.w ? document.elementFromPoint(px, py) : null;
  return last.hid = !!q && !!q.closest('[data-action]');
}
function arrow(el, last, p, avoid = null, under = false) {
  let on = false, x = 0, y = 0;
  if (p) {
    x = Math.max(-1e6, Math.min(1e6, p.x || 0)); y = Math.max(-1e6, Math.min(1e6, p.y || 0));
    if (p.behind) { x = -x; y = -y; }
    on = offScreen(p) || (under && hidden(last, x, y));
  }
  if (on) {
    const W = window.innerWidth, H = window.innerHeight, cx = W / 2, cy = H / 2;
    const left = W - COL.right - COL.w - EDGE, top = H - COL.bottom - colH - EDGE;
    const right = MAP.left + MAP.w + EDGE;
    const ox = Math.max(Math.min(cx, left - CLEAR), Math.min(right + CLEAR, (right + left) / 2)), oy = Math.min(cy, top - CLEAR);
    let dx = cx + x * cx - ox, dy = cy - y * cy - oy;
    if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) dy = 1;
    clearOf(ox, oy, dx, dy, OUT);
    if (onKeep(OUT.x, OUT.y) || (avoid && Math.hypot(OUT.x - avoid.x, OUT.y - avoid.y) < TUNE.hints.bubbleClear)) { on = false; placed--; }
    else {
      const px = Math.round(OUT.x), py = Math.round(OUT.y), turn = Math.round(Math.atan2(dy, dx) * 100) / 100;
      if (px !== last.x || py !== last.y) { el.style.transform = `translate(${px}px, ${py}px)`; last.x = px; last.y = py; }
      if (turn !== last.turn) { el.lastChild.style.transform = `rotate(${turn}rad)`; last.turn = turn; }
    }
  }
  if (on !== last.on) { el.classList.toggle('on', on); last.on = on; }
}

function spot(el, last, p, icon) {
  const on = !!p && !offScreen(p);
  if (on) {
    const W = window.innerWidth, H = window.innerHeight, px = Math.round(W / 2 + p.x * W / 2), py = Math.round(H / 2 - p.y * H / 2);
    if (px !== last.x || py !== last.y) { el.style.transform = `translate(${px}px, ${py}px)`; last.x = px; last.y = py; }
    if (icon !== last.icon) { el.textContent = icon; last.icon = icon; }
  }
  if (on !== last.on) { el.classList.toggle('on', on); last.on = on; }
}

function edgeOf(ox, oy, dx, dy, out) {
  const W = window.innerWidth, H = window.innerHeight;
  const left = W - COL.right - COL.w - EDGE, top = H - COL.bottom - colH - EDGE;
  ox = Math.min(Math.max(ox, EDGE), W - EDGE); oy = Math.min(Math.max(oy, TOP), H - EDGE);
  if (ox > left && oy > top) ox = Math.max(EDGE, left - CLEAR);
  const right = MAP.left + MAP.w + EDGE, mbot = mapTop + MAP.h + EDGE;
  if (ox < right && oy < mbot) oy = Math.min(H - EDGE, mbot);
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) dy = 1;
  let k = Math.min((dx > 0 ? W - EDGE - ox : ox - EDGE) / Math.max(Math.abs(dx), 1e-9),
    (dy < 0 ? oy - TOP : H - EDGE - oy) / Math.max(Math.abs(dy), 1e-9));
  const tx = ox >= left ? -Infinity : dx > 0 ? (left - ox) / dx : Infinity;
  const ty = oy >= top ? -Infinity : dy > 0 ? (top - oy) / dy : Infinity;
  const into = Math.max(tx, ty);
  if (into >= 0 && into < k) k = into;
  if (sniffOn) {
    const sl = W - SNIFF.right - SNIFF.size - EDGE, st = H - SNIFF.bottom - SNIFF.size - EDGE;
    const sx = ox >= sl ? -Infinity : dx > 0 ? (sl - ox) / dx : Infinity, sy = oy >= st ? -Infinity : dy > 0 ? (st - oy) / dy : Infinity;
    const inS = Math.max(sx, sy);
    if (inS >= 0 && inS < k) k = inS;
  }
  const mx = ox <= right ? -Infinity : dx < 0 ? (ox - right) / -dx : Infinity;
  const my = oy <= mbot ? -Infinity : dy < 0 ? (oy - mbot) / -dy : Infinity;
  const inMap = Math.max(mx, my);
  if (inMap >= 0 && inMap < k) k = inMap;
  out.x = ox + dx * k; out.y = oy + dy * k;
}

const TRY = { x: 0, y: 0 };
function clearOf(ox, oy, dx, dy, out) {
  edgeOf(ox, oy, dx, dy, out);
  const hit = clash(out.x, out.y);
  if (hit >= 0) {
    const bx = hit === KEPT ? keep.mid.x : PLACED[hit][0], by = hit === KEPT ? keep.mid.y : PLACED[hit][1], side = dx * (by - oy) - dy * (bx - ox) > 0 ? -1 : 1;
    const A = TUNE.arrows;
    search: for (let k = 1; k <= A.tries; k++) {
      for (const sg of [side, -side]) {
        const a = sg * k * A.turn, c = Math.cos(a), sn = Math.sin(a);
        edgeOf(ox, oy, dx * c - dy * sn, dx * sn + dy * c, TRY);
        if (clash(TRY.x, TRY.y) < 0) { out.x = TRY.x; out.y = TRY.y; break search; }
      }
    }
  }
  if (!PLACED[placed]) PLACED[placed] = [0, 0];
  PLACED[placed][0] = out.x; PLACED[placed][1] = out.y; placed++;
}
function clash(x, y) {
  if (onKeep(x, y)) return KEPT;
  for (let i = 0; i < placed; i++) if (Math.hypot(PLACED[i][0] - x, PLACED[i][1] - y) < TUNE.arrows.apart) return i;
  return -1;
}
const KEPT = 1e3;
const onKeep = (x, y) => !!keep && Math.abs(x - keep.mid.x) < keep.hw + TUNE.hints.keep && Math.abs(y - keep.mid.y) < keep.hh + TUNE.hints.keep;

function carMarker(el, last, s, dt) {
  const on = !!(s && s.on);
  if (on) {
    const W = window.innerWidth, H = window.innerHeight, cx = W / 2, cy = H / 2, w = TUNE.cars.warn;
    const near = Math.min(1, Math.max(0, s.near || 0)), dx = (s.dx || 0) * cx, dy = -(s.dy || 0) * cy;
    clearOf(cx + (s.ox || 0) * cx, cy - (s.oy || 0) * cy, dx, dy, OUT);
    if (!last.on || !Number.isFinite(last.ex)) { last.ex = OUT.x; last.ey = OUT.y; }
    else { last.ex = ease(last.ex, OUT.x, w.ease, dt); last.ey = ease(last.ey, OUT.y, w.ease, dt); }
    const px = Math.round(last.ex), py = Math.round(last.ey), flip = dx < 0;
    const size = Math.round((w.size[0] + (w.size[1] - w.size[0]) * near) * 100) / 100;
    const bright = Math.round((w.bright[0] + (w.bright[1] - w.bright[0]) * near) * 100) / 100;
    if (px !== last.x || py !== last.y || size !== last.size || flip !== last.flip) {
      el.style.transform = `translate(${px}px, ${py}px) scale(${flip ? -size : size}, ${size})`;
      last.x = px; last.y = py; last.size = size; last.flip = flip;
    }
    if (bright !== last.bright) { el.firstChild.style.opacity = String(bright); last.bright = bright; }
  }
  if (on !== last.on) { el.classList.toggle('on', on); last.on = on; }
}

export function renderEmoji(hud, list) {
  const W = window.innerWidth, H = window.innerHeight, half = TUNE.funny.emojiDraw.px / 2;
  for (let i = 0; i < hud.emo.length; i++) {
    const s = hud.emo[i], it = list[i], at = it && it.at;
    const on = !!at && !at.behind && Math.abs(at.x) <= 1 && Math.abs(at.y) <= 1;
    if (on) {
      if (it.e !== s.e) { s.el.textContent = it.e; s.e = it.e; }
      let x = (at.x + 1) / 2 * W - half; const y = (1 - at.y) / 2 * H - 2 * half;
      for (const b of [hud.talking, hud.thinking]) {
        if (b.on && x < b.left + b.w && b.left < x + 2 * half && y < b.top + b.h && b.top < y + 2 * half) x = b.left + b.w + 2 * half + 4 <= W ? b.left + b.w + 4 : Math.max(0, b.left - 2 * half - 4);
      }
      const style = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      if (style !== s.style) { s.el.style.transform = style; s.style = style; }
    }
    if (on !== s.on) { s.el.classList.toggle('on', on); s.on = on; }
  }
}
