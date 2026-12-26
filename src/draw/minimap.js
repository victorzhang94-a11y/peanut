import { sceneryLayout, PATH_W, LOOP_W } from '../scenery.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';
import { doorways, exitSpot, placeAt } from '../doorways.js?v=0da81a3';
import { labelLen } from '../lang.js?v=0da81a3';
import { areaAt } from '../areas.js?v=0da81a3';
import WORLD, { MAPNAMES, MAPNAME_AT } from '../worlddata.js?v=0da81a3';

const GD = TUNE.asPeanut.goalDot;
const M = TUNE.map;

export const MAP = { w: 150, h: 175, left: 10, top: 45, below: 6, pad: 4 };
const D = Math.ceil(Math.hypot(MAP.w, MAP.h) + 2 * M.drift);
export const LAYER = { size: D, x: (MAP.w - D) / 2, y: (MAP.h - D) / 2 };
const CX = MAP.w / 2, CY = MAP.h / 2;

const STYLE = `
.hud-map { position: absolute; left: calc(${MAP.left}px + env(safe-area-inset-left)); top: var(--map-top, calc(${MAP.top}px + env(safe-area-inset-top)));
  width: ${MAP.w}px; height: ${MAP.h}px; box-sizing: border-box; border-radius: 14px; overflow: hidden; pointer-events: none;
  transition: opacity ${M.fade}s ease, top ${M.fade}s ease; }
/* (Map top left) faded out while a card across the top sits on its place (hud.js mapCover: .map-off on the HUD), back when it goes */
.hud.map-off .hud-map { opacity: 0; }
/* (Task 8) the frosted card's edge (hud.js .hud-glass) drawn inside it, not as a border: a border would shift everything in
   the card a pixel and cut a pixel off its right and bottom, so nothing would sit where the turn puts it. (Fix round 1) An inset
   ring on a cover over the map (on the card itself it would lie under the map), which keeps to the rounded corners on every
   Safari (an outline is square before Safari 16.4) */
.hud-map.hud-glass { border: 0; }
.hud-map::after { content: ''; position: absolute; inset: 0; z-index: 2; border-radius: inherit; pointer-events: none;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28); }
.hud-map .layer { position: absolute; z-index: 0; left: ${LAYER.x}px; top: ${LAYER.y}px; width: ${D}px; height: ${D}px; opacity: 0.92; }
.hud-map canvas { position: absolute; left: 0; top: 0; width: ${D}px; height: ${D}px; transform-origin: 50% 50%; }
.hud-map canvas.off { visibility: hidden; }
.hud-map canvas.fine { z-index: 1; }
.hud-map .pins { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.hud-map .name { position: absolute; left: 0; top: 0; font: 600 ${M.font}px/1 system-ui, -apple-system, 'PingFang SC', sans-serif; color: #2b2620;
  white-space: nowrap; text-shadow: 0 0 2px rgba(255, 255, 255, 0.95), 0 0 3px rgba(255, 255, 255, 0.8); }
.hud-map .name.small { font-size: ${M.fontSmall}px; }
.hud-map .exit { position: absolute; left: 0; top: 0; font-size: ${M.exit}px; line-height: 1; }
.hud-map .hint { position: absolute; z-index: 0; left: 0; top: 0; width: ${M.halo}px; height: ${M.halo}px; margin: -${M.halo / 2}px 0 0 -${M.halo / 2}px;
  font-size: ${M.icon}px; line-height: ${M.halo}px; text-align: center; will-change: transform; }
.hud-map .hint::before { content: ''; position: absolute; inset: 0; z-index: -1; border-radius: 50%; background: ${M.amber};
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35), 0 0 6px 2px ${M.amber}; animation: hint-pulse ${M.pulse}s ease-in-out infinite; }
@keyframes hint-pulse { 0%, 100% { opacity: 0.95; } 50% { opacity: ${M.low}; } }
.hud-map .dot { position: absolute; left: 0; top: 0; width: ${M.dot}px; height: ${M.dot}px; margin: -${M.dot / 2}px 0 0 -${M.dot / 2}px; border-radius: 50%;
  box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.45); will-change: transform; }
.hud-map .dot.you { background: #fff; }
.hud-map .dot.her { background: #ff5fa2; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; }
.hud-map .dot.mk { width: 4px; height: 4px; margin: -2px 0 0 -2px; background: rgba(255, 255, 255, 0.9); box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35); }
.hud-map .dot.mk.g { width: ${GD.px}px; height: ${GD.px}px; margin: -${GD.px / 2}px 0 0 -${GD.px / 2}px; background: #ffc93d;
  box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.45), 0 0 5px 2px rgba(255, 201, 61, 0.9); animation: goal-pulse ${GD.pulse}s ease-in-out infinite; }
@keyframes goal-pulse { 0%, 100% { opacity: 1; box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.45), 0 0 6px 3px rgba(255, 201, 61, 0.95); }
  50% { opacity: ${GD.low}; box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.45), 0 0 2px 0 rgba(255, 201, 61, 0.5); } }
.hud-map .dot.off, .hud-map .hint.off, .hud-map .name.off, .hud-map .exit.off { display: none; }
`;

const EDGES = { hedge: '#3c6a33', mesh: '#7c8587', barrier: '#c8402f' };
const HOME_AREAS = ['house', 'block', 'park'];
const mapped = world => (world.areas || []).filter(a => a.map);
const areasOf = world => (mapped(world).length ? [...HOME_AREAS, 'far'] : HOME_AREAS);
const BLOCK = new Set(['front_yard', 'rear_yard', 'driveway', 'side_path', 'alfresco', 'pool_area', 'pool_pad', 'pool_path', 'turf', 'garden_bed', 'east_strip']);
const INDOOR = new Set(WORLD.indoor);
const FAR = new Set(['farstreet']);
export const mapArea = room => (INDOOR.has(room) ? 'house' : BLOCK.has(room) ? 'block' : FAR.has(room) ? 'far' : 'park');

const union = rects => rects.reduce((u, r) => [Math.min(u[0], r[0]), Math.min(u[1], r[1]), Math.max(u[2], r[2]), Math.max(u[3], r[3])], [Infinity, Infinity, -Infinity, -Infinity]);
const FITS = new WeakMap();
function fits(world) {
  let f = FITS.get(world);
  if (!f) {
    const rooms = ids => ids.filter(id => world.rooms[id]).map(id => world.rooms[id]), st = world.street, p = st.park;
    const bounds = {
      house: union(rooms(world.indoor)),
      block: union(rooms([...world.indoor, ...BLOCK])),
      park: union([p, [p[0], st.road[1], p[2], world.bounds.houseZFrom]]),
    };
    if (mapped(world).length) bounds.far = union(mapped(world).map(a => a.mapRect));
    f = {};
    for (const a of areasOf(world)) {
      const [x0, z0, x1, z1] = bounds[a], W = MAP.w - 2 * MAP.pad, H = MAP.h - 2 * MAP.pad;
      f[a] = { s: Math.min(W / (x1 - x0), H / (z1 - z0)), cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rect: bounds[a] };
    }
    FITS.set(world, f);
  }
  return f;
}

const toCard = (v, x, z, out) => { out.x = MAP.w / 2 + (v.cx - x) * v.s; out.y = MAP.h / 2 + (z - v.cz) * v.s; return out; };
export function mapPoint(world, x, z, out = { x: 0, y: 0 }, area = 'house') {
  return toCard(fits(world)[area] || fits(world).house, x, z, out);
}

export function createMinimap(root, world) {
  const doc = root.ownerDocument;
  if (!doc.getElementById('minimap-style')) {
    const st = doc.createElement('style');
    st.id = 'minimap-style';
    st.textContent = STYLE;
    doc.head.appendChild(st);
  }
  const div = (cls, parent) => { const d = doc.createElement('div'); d.className = cls; parent.appendChild(d); return d; };
  const el = doc.createElement('div');
  el.className = 'hud-map hud-glass';
  const layer = div('layer', el), ratio = Math.min(2, doc.defaultView.devicePixelRatio || 1), F = fits(world), canvases = {}, areas = areasOf(world);
  for (const a of areas) {
    const c = doc.createElement('canvas');
    c.width = c.height = Math.round(D * ratio); c.className = 'off';
    layer.appendChild(c);
    paint(c.getContext('2d'), world, ratio, F[a]);
    canvases[a] = c;
  }
  const label = (cls, text) => { const d = div(cls + ' off', el); d.textContent = text; return d; };
  const exits = doorways(world).filter(d => d.exit && false).map(d => {
    const [x, z] = exitSpot(world, d);
    return { id: d.id, el: label('exit', d.exit === 'sun' ? '☀️' : '🌳'), x, z, half: [M.exit * M.exitHalf, M.exit * M.exitHalf], last: { on: false, x: NaN, y: NaN } };
  });
  const names = Object.keys(MAPNAMES).filter(id => world.rooms[id] || world.street[id]).map(id => {
    const r = world.rooms[id] || world.street[id], text = MAPNAMES[id];
    const [x, z] = MAPNAME_AT[id] || [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
    return { id, area: mapArea(id), el: label('name', text), x, z, room: r, half: [labelLen(text) * M.font * M.nameW, M.font * M.nameH],
      last: { on: false, x: NaN, y: NaN }, miss: 0, missed: false, key: 0, wait: 0, hx: NaN, hz: NaN };
  });
  const marksBox = div('pins', el), hintsBox = div('pins', el);
  const map = { el, layer, canvases, areas, world, names, exits, marks: [], marksBox, hints: [], hintsBox, div,
    dots: { her: div('dot off her', el), you: div('dot off you', el) },
    last: { you: { on: false, x: NaN, y: NaN }, her: { on: false, x: NaN, y: NaN } },
    area: null, next: null, held: 0, from: null, t: 1, v0: { s: 1, cx: 0, cz: 0 }, view: { s: 1, cx: 0, cz: 0 }, aim: null,
    turn: { yaw: null, c: 1, s: 0, ox: 0, oy: 0, tf: '' },
    shown: Object.fromEntries(areas.map(a => [a, { on: false, fine: false, tf: '', op: '' }])) };
  root.appendChild(el);
  const measure = t => {
    t.el.classList.remove('off');
    const w = t.el.offsetWidth, h = t.el.offsetHeight;
    t.el.classList.add('off');
    if (w && h) t.half = [w / 2, h / 2];
  };
  for (const t of [...names, ...exits]) measure(t);
  for (const nm of names) {
    const s = F[nm.area].s, r = nm.room, room = [(r[2] - r[0]) * s, (r[3] - r[1]) * s];
    const over = () => 2 * nm.half[0] > room[0] || 2 * nm.half[1] > room[1];
    if (over()) { nm.el.classList.add('small'); measure(nm); }
    nm.fits = !over();
  }
  return map;
}

const P = { x: 0, y: 0 };
export function renderMinimap(map, you, her, hints = null, marks = null, area = null, yaw = 0, dt, aim = you || her) {
  const step = dt === undefined ? Infinity : Math.max(0, dt);
  zoom(map, area || map.area || whereIs(map.world, you || her), step);
  map.aim = aim || null;
  turn(map, aim, Number.isFinite(yaw) ? yaw : 0, step);
  for (const e of map.exits) put(map, e.el, e.last, !OPEN.has(map.area) && onMap(map, e.x, e.z) ? e.x : NaN, e.z, e.half);
  const hs = hints || [];
  for (let i = 0; i < Math.max(hs.length, map.hints.length); i++) {
    if (!map.hints[i]) map.hints.push({ el: map.div('hint off', map.hintsBox), icon: '', last: { on: false, x: NaN, y: NaN } });
    const h = map.hints[i], m = hs[i], at = m && onMap(map, m.at[0], m.at[1]) ? m.at : null;
    if (at && m.icon !== h.icon) { h.el.textContent = m.icon; h.icon = m.icon; }
    place(map, h.el, h.last, at ? at[0] : NaN, at ? at[1] : NaN);
  }
  if (marks) {
    while (map.marks.length < marks.length) {
      const i = map.marks.length;
      map.marks.push({ el: map.div('dot off mk' + (marks[i].gold ? ' g' : ''), map.marksBox), last: { on: false, x: NaN, y: NaN } });
    }
    for (let i = 0; i < marks.length; i++) {
      const m = marks[i], d = map.marks[i], on = m.on && (m.gold || onMap(map, m.x, m.z));
      place(map, d.el, d.last, on ? m.x : NaN, on ? m.z : NaN, !!m.gold);
    }
  }
  place(map, map.dots.you, map.last.you, you ? you.x : NaN, you ? you.z : NaN, true);
  place(map, map.dots.her, map.last.her, her ? her.x : NaN, her ? her.z : NaN, true);
  let n = 0;
  const ob = (last, hw, hh) => { if (last.on) { const o = OBS[n] || (OBS[n] = [0, 0, 0, 0]); o[0] = last.x; o[1] = last.y; o[2] = hw; o[3] = hh; n++; } };
  for (const e of map.exits) ob(e.last, e.half[0], e.half[1]);
  for (const nm of map.names) {
    putName(map, nm, n, step);
    ob(nm.last, nm.half[0], nm.half[1]);
  }
}
const OBS = [];

const onMap = (map, x, z) => { toTurned(map, x, z, P); const i = M.inset; return P.x >= i && P.x <= MAP.w - i && P.y >= i && P.y <= MAP.h - i; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const Q = { x: 0, y: 0 }, OPEN = new Set(['park', 'far']);
function turn(map, aim, yaw, step) {
  const T = map.turn, c = Math.cos(yaw), s = Math.sin(yaw);
  if (T.yaw !== null && yaw !== T.yaw && aim && !OPEN.has(map.area) && Number.isFinite(step)) {
    toCard(map.view, aim.x, aim.z, Q);
    const dx = clamp(Q.x, 0, MAP.w) - CX, dy = clamp(Q.y, 0, MAP.h) - CY;
    T.ox += (T.c - c) * dx - (T.s - s) * dy;
    T.oy += (T.s - s) * dx + (T.c - c) * dy;
  }
  const k = Number.isFinite(step) ? Math.exp(-step / M.settle) : 0;
  T.ox *= k; T.oy *= k;
  const r = Math.hypot(T.ox, T.oy);
  if (r > M.drift) { T.ox *= M.drift / r; T.oy *= M.drift / r; } else if (r < M.snap) { T.ox = 0; T.oy = 0; }
  T.yaw = yaw; T.c = c; T.s = s;
  const a = ((yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const tf = `translate(${T.ox.toFixed(2)}px, ${T.oy.toFixed(2)}px) rotate(${a.toFixed(4)}rad)`;
  if (tf !== T.tf) { map.layer.style.transform = tf; T.tf = tf; }
}
function toTurned(map, x, z, out) {
  toCard(map.view, x, z, out);
  const T = map.turn, dx = out.x - CX, dy = out.y - CY;
  out.x = CX + T.ox + T.c * dx - T.s * dy; out.y = CY + T.oy + T.s * dx + T.c * dy;
  return out;
}
function unturn(map, x, y, out) {
  const T = map.turn, dx = x - CX - T.ox, dy = y - CY - T.oy;
  out.x = CX + T.c * dx + T.s * dy; out.y = CY - T.s * dx + T.c * dy;
  return out;
}
const whereIs = (world, p) => (p ? mapArea((areaAt(world, p.x, p.z) || {}).place || placeAt(world, p.x, p.z)) : 'house');
const smooth = t => t * t * (3 - 2 * t);

function zoom(map, want, step) {
  const F = fits(map.world);
  if (!F[want]) want = 'park';
  if (!map.area) { map.area = want; map.t = 1; Object.assign(map.view, F[want]); }
  else if (want !== map.area) {
    map.held = want === map.next ? map.held + step : step; map.next = want;
    if (map.held >= M.hold && map.t >= 1) { map.from = map.area; map.area = want; map.t = 0; Object.assign(map.v0, map.view); map.next = null; map.held = 0; }
  } else { map.next = null; map.held = 0; }
  if (map.t < 1) {
    map.t = Math.min(1, map.t + step / M.ease);
    const e = smooth(map.t), a = map.v0, b = F[map.area];
    map.view.s = a.s * Math.pow(b.s / a.s, e); map.view.cx = a.cx + (b.cx - a.cx) * e; map.view.cz = a.cz + (b.cz - a.cz) * e;
  }
  const v = map.view, easing = map.t < 1, e = smooth(map.t);
  const fine = !easing ? null : F[map.from].s > F[map.area].s ? map.from : map.area;
  for (const k of map.areas) {
    const c = map.canvases[k], s = map.shown[k], on = k === map.area || (easing && k === map.from), over = k === fine;
    if (on !== s.on) { c.classList.toggle('off', !on); s.on = on; }
    if (over !== s.fine) { c.classList.toggle('fine', over); s.fine = over; }
    if (!on) continue;
    const f = F[k], tf = `translate(${((v.cx - f.cx) * v.s).toFixed(2)}px, ${((f.cz - v.cz) * v.s).toFixed(2)}px) scale(${(v.s / f.s).toFixed(4)})`;
    if (tf !== s.tf) { c.style.transform = tf; s.tf = tf; }
    const op = over ? (k === map.area ? e : 1 - e).toFixed(2) : '';
    if (op !== s.op) { c.style.opacity = op; s.op = op; }
  }
}

function place(map, el, last, x, z, keep = false) {
  const on = Number.isFinite(x) && Number.isFinite(z);
  if (on) {
    toTurned(map, x, z, P);
    const px = Math.round(keep ? Math.min(MAP.w, Math.max(0, P.x)) : P.x), py = Math.round(keep ? Math.min(MAP.h, Math.max(0, P.y)) : P.y);
    if (px !== last.x || py !== last.y) { el.style.transform = `translate(${px}px, ${py}px)`; last.x = px; last.y = py; }
  }
  if (on !== last.on) { el.classList.toggle('off', !on); last.on = on; }
}

function put(map, el, last, x, z, half) {
  const on = Number.isFinite(x);
  if (on) {
    toTurned(map, x, z, P);
    const px = Math.round(clamp(P.x, half[0] + 1, MAP.w - half[0] - 1)), py = Math.round(clamp(P.y, half[1] + 1, MAP.h - half[1] - 1));
    move(el, last, px, py);
  }
  if (on !== last.on) { el.classList.toggle('off', !on); last.on = on; }
}
const move = (el, last, px, py) => { if (px !== last.x || py !== last.y) { el.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`; last.x = px; last.y = py; } };

const HELD = { x: 0, y: 0 };
const inRoom = (map, x, y, room) => { const v = map.view;
  return inBox(map, x, y, CX + (v.cx - room[2]) * v.s, CY + (room[1] - v.cz) * v.s, CX + (v.cx - room[0]) * v.s, CY + (room[3] - v.cz) * v.s); };
function putName(map, nm, n, step) {
  const last = nm.last, el = nm.el;
  if (nm.area !== map.area || map.t < 1 || !nm.fits) { nm.miss = 0; nm.missed = false; if (last.on) { el.classList.add('off'); last.on = false; } return; }
  toTurned(map, nm.x, nm.z, P);
  const px = Math.round(clamp(P.x, nm.half[0] + 1, MAP.w - nm.half[0] - 1)), py = Math.round(clamp(P.y, nm.half[1] + 1, MAP.h - nm.half[1] - 1));
  let key = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(px, 0x85ebca6b) ^ Math.imul(py, 0xc2b2ae35);
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) key = Math.imul(key ^ Math.round(OBS[i][j] * 4), 0x01000193);
  if (nm.missed && !last.on && key === nm.key && nm.wait < M.nameRecheck) { nm.wait += step; return; }
  const q = clearSpot(map, px, py, nm.half, n, nm.room);
  let on = true, x = px, y = py;
  if (q) {
    x = q.x; y = q.y; nm.miss = 0; nm.missed = false;
    unturn(map, x, y, HELD); nm.hx = map.view.cx - (HELD.x - CX) / map.view.s; nm.hz = map.view.cz + (HELD.y - CY) / map.view.s;
  } else {
    nm.miss += step;
    if (!last.on || nm.miss >= M.nameHold || !Number.isFinite(nm.hx)) { on = false; nm.missed = true; nm.key = key; nm.wait = 0; }
    else { toTurned(map, nm.hx, nm.hz, HELD); x = Math.round(clamp(HELD.x, nm.half[0] + 1, MAP.w - nm.half[0] - 1)); y = Math.round(clamp(HELD.y, nm.half[1] + 1, MAP.h - nm.half[1] - 1)); }
    if (on && !inRoom(map, x, y, nm.room)) { on = false; nm.missed = true; nm.key = key; nm.wait = 0; }
  }
  if (on) move(el, last, x, y);
  if (on !== last.on) { el.classList.toggle('off', !on); last.on = on; }
}

const NEAR = [];
for (let dx = -M.nameReach; dx <= M.nameReach; dx += M.nameStep) for (let dy = -M.nameReach; dy <= M.nameReach; dy += M.nameStep) NEAR.push([dx, dy]);
NEAR.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
const U = { x: 0, y: 0 };
const inBox = (map, x, y, b0, b1, b2, b3) => { unturn(map, x, y, U); return U.x >= b0 && U.x <= b2 && U.y >= b1 && U.y <= b3; };
function clearSpot(map, px, py, half, n, room) {
  const g = M.nameGap, v = map.view, hits = (x, y) => {
    for (let i = 0; i < n; i++) { const o = OBS[i]; if (Math.abs(o[0] - x) < o[2] + half[0] + g && Math.abs(o[1] - y) < o[3] + half[1] + g) return true; }
    return false;
  };
  const b0 = CX + (v.cx - room[2]) * v.s, b2 = CX + (v.cx - room[0]) * v.s, b1 = CY + (room[1] - v.cz) * v.s, b3 = CY + (room[3] - v.cz) * v.s;
  const x0 = half[0] + 1, x1 = MAP.w - half[0] - 1, y0 = half[1] + 1, y1 = MAP.h - half[1] - 1;
  for (const [dx, dy] of NEAR) {
    const x = px + dx, y = py + dy;
    if (x < x0 || x > x1 || y < y0 || y > y1 || !inBox(map, x, y, b0, b1, b2, b3)) continue;
    if (map.area === 'house' && (!inBox(map, x - half[0], y - half[1], b0 - 1, b1 - 1, b2 + 1, b3 + 1) || !inBox(map, x + half[0], y - half[1], b0 - 1, b1 - 1, b2 + 1, b3 + 1)
      || !inBox(map, x - half[0], y + half[1], b0 - 1, b1 - 1, b2 + 1, b3 + 1) || !inBox(map, x + half[0], y + half[1], b0 - 1, b1 - 1, b2 + 1, b3 + 1))) continue;
    if (!hits(x, y)) { P.x = x; P.y = y; return P; }
  }
  return null;
}

function paint(g, world, ratio, fit) {
  const st = world.street, lay = sceneryLayout(world), open = st.open, s = fit.s, a = { x: 0, y: 0 }, b = { x: 0, y: 0 };
  g.setTransform(ratio, 0, 0, ratio, -LAYER.x * ratio, -LAYER.y * ratio);
  const pt = (x, z) => toCard(fit, x, z, a);
  const rect = (r, colour) => {
    toCard(fit, r[0], r[1], a); toCard(fit, r[2], r[3], b);
    g.fillStyle = colour;
    g.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  };
  const line = pts => { g.beginPath(); pts.forEach(([x, z], i) => { const c = pt(x, z); if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y); }); g.stroke(); };
  g.fillStyle = '#c9c08a'; g.fillRect(LAYER.x, LAYER.y, D, D);
  rect(open ? open.lawn : st.park, '#8cc35e');
  for (const m of lay.mulch || []) rect(m, '#8a5a3e');
  for (const d of lay.beds) if (!d.band) { const c = pt(d.x, d.z); g.fillStyle = d.kind === 'mulch' ? '#8a5a3e' : '#e2d8bc'; g.beginPath(); g.arc(c.x, c.y, d.r * s, 0, 7); g.fill(); }
  g.strokeStyle = '#ece2c6'; g.lineWidth = Math.max(1, PATH_W * s); g.lineJoin = 'round';
  line(lay.path);
  if (!open) { g.strokeStyle = '#dcd9d2'; g.lineWidth = Math.max(1, LOOP_W * s); }
  for (const loop of lay.loops) line(loop);
  rect(lay.shelter.roof, '#6f7f74');
  rect(st.playground, '#f6efdc');
  if (st.court) rect(lay.pad, '#6f7378');
  for (const r of open ? open.paved : [st.path]) rect(r, '#e3dfd5');
  if (open) rect(open.road, '#5c6066');
  rect(st.road, '#5c6066');
  if (st.footpath) rect(st.footpath, '#e3dfd5');
  for (const n of st.neighbours) rect(n, '#a9b97a');
  for (const [id, r] of Object.entries(world.rooms)) {
    if (world.indoor.includes(id)) continue;
    rect(r, id === 'driveway' || id === 'alfresco' || id === 'side_path' ? '#cfcac0' : '#9cc26a');
  }
  for (const f of world.floors) if (world.indoor.includes(f.place)) rect([f.x, f.z, f.x + f.w, f.z + f.d], '#f4f1ea');
  for (const t of world.things) if (t.kind === 'pool') rect([t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2], '#4cc0ee');
  for (const q of mapped(world)) for (const [r, colour] of q.map) rect(r, colour);
  for (const e of st.edges || []) rect(e.rect, EDGES[e.kind] || '#f3f2ee');
  if (open) for (const [x, z] of lay.bollards) { const c = pt(x, z); g.fillStyle = '#7d6248'; g.fillRect(c.x - 0.75, c.y - 0.75, 1.5, 1.5); }
  g.fillStyle = TUNE.walls.lidColour;
  for (const r of world.walls) {
    toCard(fit, r[0], r[1], a); toCard(fit, r[2], r[3], b);
    let x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    if (w >= h && h < M.wall) { y -= (M.wall - h) / 2; h = M.wall; }
    if (h > w && w < M.wall) { x -= (M.wall - w) / 2; w = M.wall; }
    g.fillRect(x, y, w, h);
  }
  for (const bin of lay.bins) {
    const c = pt(bin.x, bin.z);
    g.fillStyle = '#f4f1ea'; g.fillRect(c.x - 2.5, c.y - 2.5, 5, 5);
    g.fillStyle = '#1f4a2c'; g.fillRect(c.x - 1.5, c.y - 1.5, 3, 3);
  }
}
