import * as THREE from 'three';
import { ease, easeAngle, smoothstep } from '../ease.js?v=49f6089';
import { Batch, box, blob } from './batch.js?v=49f6089';
import { drawnBy } from './parts.js?v=49f6089';
import { ropeWobble } from './lead.js?v=49f6089';
import { thingsOf } from '../things.js?v=49f6089';
import { cupFill } from '../coffee.js?v=49f6089';
import { fridgeOpen } from '../household.js?v=49f6089';
import { lunchDoors } from '../cook.js?v=49f6089';
import { placeOf } from '../daily.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';
import { TV_SCREEN, fridgeLeaf, washerShape, kitFor, islandSpout, TAP_STREAM_R } from './furniture.js?v=49f6089';
import { showFridgeFront } from './world.js?v=49f6089';
import { WATER_Y } from './outdoor.js?v=49f6089';
import { PAL } from './palette.js?v=49f6089';
import { FIND_BALL } from './finds.js?v=49f6089';
import { CUDDLE, handAt } from './person.js?v=49f6089';

const RIPPLE_Y = WATER_Y + 0.01, FOLLOW = 8, GROW = 4;
const LOOKS = TUNE.rewardWorld.find.look;
const GONE = 0.01, FADE = 5, BALL_R = 0.065, SPRAY_N = 18, SPRAY_UP = 1.3, SPRAY_W = 0.11;
const TV_COLOURS = ['#7fd0ff', '#ffb36b', '#9bf08a', '#f7a1d8'].map(c => new THREE.Color(c));
const RAIN_N = 44, RAIN_LEN = 0.18, RAIN_FALL = 4.5, RAIN_TOP = 1.96, RAIN_R = [0.1, 0.3];
const PUDDLE_R = 0.36, PUDDLE_Y = 0.05;
const COVER_SIDE = 0.3, COVER_R = 0.42, COVER_SQUASH = 0.75, COVER_Y = 0.56, COVER_FROM = 0.6, COVER_FOLD = 0.14;
const COVER_CUDDLE = 1.15;
const HEART_N = 3, HEART_UP = 0.75, HEART_RISE = 2.4, HEART_Y = 1.05, HEART_Z = 0.55, HEART_X = 0.05, HEART_SWAY = 0.07;
const HEART_SIZE = [0.13, 0.22], HEART_TEX = 64;
const BENCH = 0.9;
const BASIN = 0.005, TAP_WATER = '#bfe6ff';
const FLOOD_Y = 0.01, FLOOD_A = 0.66, FLOOD_HZ = 1.3, FLOOD = '#62ade0';
const PAW_Y = 0.012, PAW_SEG = 8, PAW = new THREE.Color(TUNE.things.sink.paw.colour);
const PAW_COS = new Float32Array(PAW_SEG + 1), PAW_SIN = new Float32Array(PAW_SEG + 1);
for (let i = 0; i <= PAW_SEG; i++) { PAW_COS[i] = Math.cos(i / PAW_SEG * 2 * Math.PI); PAW_SIN[i] = Math.sin(i / PAW_SEG * 2 * Math.PI); }
const TRAY = 0.05, MUG_FOOT = 0.012, MUG = '#3fa7a0', MUG_IN = '#2f7f79', BREW_MIN = 0.02;
const OVER = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };
const TUG_SEG = 8, TUG_W = 0.045;
export const HAND2 = 0.36;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Color();

export function drawThings(view, data) {
  const group = view.group, list = thingsOf(data), by = id => data.things.find(t => t.id === id);
  const spot = id => (list.find(t => t.id === id) || {}).spots || [];
  const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; group.add(m); return m; };
  const glowMat = (colour, add = false) => new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false,
    side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, ...(add ? OVER : {}) });
  const fx = { view, ripples: [], rippleK: 0, rx: 0, rz: 0, k: {} };

  const ring = new THREE.RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2);
  for (let i = 0; i < 2; i++) {
    const m = mesh(ring, glowMat('#ffffff'), 'ripple');
    m.position.y = RIPPLE_Y; m.renderOrder = 2; m.visible = false;
    fx.ripples.push(m);
  }

  const vb = new Batch();
  vb.add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20).translate(0, 0.045, 0), '#2b2b2b')
    .add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12).translate(0, 0.09, 0.07), '#9fd3c7');
  fx.vac = mesh(vb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), 'robotVacuum');
  fx.vac.castShadow = true;
  fx.ball = mesh(new THREE.SphereGeometry(BALL_R, 14, 10), new THREE.MeshLambertMaterial({ color: '#d4e84a' }), 'herBall');
  fx.ball.castShadow = true;
  fx.parkBall = mesh(fx.ball.geometry, new THREE.MeshLambertMaterial({ color: FIND_BALL.colour }), 'parkBall');
  fx.parkBall.scale.setScalar(FIND_BALL.r / BALL_R);
  fx.parkBall.castShadow = true;
  fx.parkBall.visible = false;
  const tug = by('tug_toy');
  fx.tug = mesh(new THREE.BoxGeometry(1, 1, 1, 1, 1, TUG_SEG), new THREE.MeshLambertMaterial({ color: '#d1495b' }), 'tugToy');
  fx.tugBase = fx.tug.geometry.attributes.position.array.slice();
  fx.tugHome = tug ? [tug.x, tug.z, tug.w, TUG_Y] : [0, 0, 0.35, TUG_Y];
  fx.tugAt = tug ? [tug.x, tug.z] : [0, 0]; fx.tugFor = null;
  fx.tugK = 0; fx.tugWobble = 0; fx.tugBent = 0; fx.tugPh = 0;

  const tv = by('tv'), S = TV_SCREEN;
  fx.screen = mesh(new THREE.PlaneGeometry(S.w, S.y1 - S.y0), glowMat('#7fd0ff'), 'tvScreen');
  if (tv) fx.screen.position.set(tv.x, (S.y0 + S.y1) / 2, tv.z - tv.d / 2 + S.v + 0.004);
  const lv = data.rooms.living;
  fx.lights = mesh(new THREE.PlaneGeometry(lv[2] - lv[0], lv[3] - lv[1]).rotateX(-Math.PI / 2), glowMat('#ffcf7a', true), 'livingLights');
  fx.lights.position.set((lv[0] + lv[2]) / 2, 0.02, (lv[1] + lv[3]) / 2);
  const sb = new Batch();
  for (const [x, y, z, r] of [[0, 0, 0, 0.09], [0.07, 0.13, 0.03, 0.08], [-0.05, 0.24, -0.02, 0.1], [0.03, 0.36, 0.04, 0.07]]) sb.add(blob(x, y, z, r, r, r), '#ffffff');
  fx.steam = mesh(sb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }), 'steam');
  fx.glow = mesh(fridgeGlow(by('fridge')), glowMat('#ffd98a', true), 'glow');
  fx.glow.material.vertexColors = true;
  const fr = by('fridge');
  fx.door = new THREE.Group();
  fx.door.name = 'fridgeDoor';
  if (fr) {
    fx.door.position.set(fr.x - fr.w / 2, 0, fr.z - fr.d / 2);
    const b = new Batch(), n = [];
    for (const side of [-1, 1]) { fridgeLeaf(fr, side, TUNE.ownerDay.look.door, (g, c) => b.add(g, c)); n.push(b.count); }
    const leaf = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })), G = leaf.geometry.attributes;
    G.position.setUsage(THREE.DynamicDrawUsage); G.normal.setUsage(THREE.DynamicDrawUsage);
    leaf.frustumCulled = false;
    fx.door.add(leaf);
    fx.leaves = { leaf, split: n[0], d: fr.d, was: G.position.array.slice(), wasN: G.normal.array.slice(), a: -1 };
  }
  fx.door.visible = false;
  group.add(fx.door);
  fx.fridge = fr;
  const wa = by('washer'), wb = new Batch();
  if (wa) for (const [g, c] of washerShape(wa)) wb.add(g, c);
  else wb.add(new THREE.BoxGeometry(1, 1, 1), '#f4f4f4');
  fx.wash = mesh(wb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), 'washShake');
  if (wa) { fx.wash.scale.set(1.03, 1.01, 1.03); fx.wash.userData.at = [wa.x, 0, wa.z]; }
  const pos = new Float32Array((SPRAY_N + 1) * 2 * 3), idx = [];
  for (let i = 0; i < SPRAY_N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setIndex(idx);
  fx.spray = mesh(sg, glowMat('#9fdcff'), 'hoseWater');
  fx.spray.frustumCulled = false;
  const cm = by('coffee_machine'), CL = TUNE.ownerDay.coffee.look;
  const tray = cm ? kitFor(cm, () => {}).at(0, cm.d * 0.8) : [0, 0];
  fx.at = {
    coffee: cm ? [cm.x, BENCH + cm.h + 0.05, cm.z] : [0, 0, 0],
    shower: spot('shower').map(s => [s.look[0], 1.15, s.look[1]]),
    tray: [tray[0], BENCH + TRAY, tray[1]],
    back: cm ? [cm.x + CL.back[0], BENCH, cm.z + CL.back[1]] : [0, BENCH, 0],
  };
  const [mw, mh] = TUNE.ownerDay.look.mug, mk = CL.tray, mr = mw / 2 * mk, cb = new Batch();
  cb.add(new THREE.CylinderGeometry(mr, mr * 0.9, mh * mk, 14, 1, true).translate(0, mh * mk / 2, 0), MUG)
    .add(new THREE.CircleGeometry(mr * 0.9, 14).rotateX(-Math.PI / 2).translate(0, MUG_FOOT, 0), MUG_IN)
    .add(new THREE.BoxGeometry(mw * 0.3 * mk, mh * 0.5 * mk, mh * 0.2 * mk).translate(mr * 1.05, mh * mk / 2, 0), MUG);
  fx.cup = mesh(cb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true }), 'coffeeMug');
  fx.cup.castShadow = true;
  fx.brew = mesh(new THREE.CircleGeometry(mr * 0.94, 14).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: CL.brew, transparent: true }), 'coffeeBrew');
  fx.cupH = mh * mk;
  const F = TUNE.things.fit;
  fx.at.rain = data.things.filter(t => t.kind === 'shower').map(t => {
    const [x, z] = kitFor(t, () => {}).at(0, (F.showerBack[t.id] || 0) + F.headOut);
    return [x, RAIN_TOP, z];
  });
  fx.rainCone = mesh(new THREE.CylinderGeometry(RAIN_R[0], RAIN_R[1], RAIN_TOP, 18, 1, true).translate(0, -RAIN_TOP / 2, 0), glowMat('#9fd6f2'), 'showerCone');
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 2 * 3), 3));
  fx.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#7fc4ea', transparent: true, opacity: 0, depthWrite: false }));
  fx.rain.name = 'showerRain'; fx.rain.frustumCulled = false;
  fx.puddle = mesh(new THREE.CircleGeometry(PUDDLE_R, 24).rotateX(-Math.PI / 2), glowMat('#8fd0f0'), 'showerPuddle');
  const isl = by('island');
  const sp = isl ? islandSpout(isl) : null, fall = sp ? sp[1] - isl.h + BASIN : 0.3;
  fx.tapAt = sp;
  fx.tapWater = mesh(new THREE.CylinderGeometry(TAP_STREAM_R, TAP_STREAM_R, fall, 10, 1, true), glowMat(TAP_WATER), 'tapWater');
  if (sp) fx.tapWater.position.set(sp[0], sp[1] - fall / 2, sp[2]);
  fx.flood = mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: FLOOD, transparent: true, opacity: 0,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'kitchenFlood');
  fx.flood.position.y = FLOOD_Y;
  const n = (TUNE.things.sink.prints * 5 + TUNE.roasts.prints + TUNE.roasts.drops) * PAW_SEG * 3, pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
  pg.setDrawRange(0, 0);
  fx.paws = mesh(pg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...OVER }), 'wetPaws');
  fx.paws.frustumCulled = false;
  group.add(fx.rain);
  fx.rainSeed = [];
  for (let i = 0; i < RAIN_N; i++) fx.rainSeed.push([i * 2.399, 0.35 + 0.65 * ((i * 0.618) % 1), (i * 0.377) % 1]);
  makeStove(fx, data, mesh, sb.geometry());
  for (const m of [fx.screen, fx.lights, fx.steam, fx.glow, fx.wash, fx.spray, fx.rainCone, fx.rain, fx.puddle, fx.cup, fx.brew, fx.tapWater, fx.flood, fx.paws,
    fx.pan, fx.flame, fx.smoke, fx.alarmLight, fx.towel]) m.visible = false;
  const tb = new Batch(), TAN = '#e2b06f';
  tb.add(box(-0.06, 0, -0.014, 0.06, 0.026, 0.014), TAN);
  for (const [x, z] of [[-0.066, -0.019], [-0.066, 0.019], [0.066, -0.019], [0.066, 0.019]]) tb.add(blob(x, 0.015, z, 0.022, 0.016, 0.022), TAN);
  const treatGeo = tb.geometry().scale(1.6, 1.6, 1.6), treatMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  fx.treats = [];
  for (let i = 0; i < TUNE.treat.most + 1; i++) {
    const m = mesh(treatGeo, treatMat, 'treat');
    m.visible = false; m.castShadow = true; m.userData = { k: 0, n: 0, spin: 0 };
    fx.treats.push(m);
  }
  const bed = data.bed, coverMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  fx.covers = [];
  if (bed) for (const side of [1, -1]) {
    const z0 = bed.z - bed.d / 2 + COVER_FROM, z1 = bed.z + bed.d / 2 - 0.03, hump = (r, a, b) =>
      new THREE.CylinderGeometry(r, r, b - a, 22, 1).rotateX(Math.PI / 2).scale(1, COVER_SQUASH, 1).translate(0, COVER_Y, (a + b) / 2);
    const cb = new Batch().add(hump(COVER_R, z0, z1), PAL.doona).add(hump(COVER_R + 0.015, z0 - 0.01, z0 + COVER_FOLD), PAL.doonaFold);
    const m = mesh(cb.geometry(), coverMat, 'covers');
    m.position.x = bed.x + side * COVER_SIDE;
    m.visible = false; m.castShadow = true; m.receiveShadow = true;
    fx.covers.push(m);
  }
  fx.hearts = [];
  const heart = heartTexture();
  for (let i = 0; i < HEART_N; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: heart, color: heart ? '#ffffff' : '#ff6f91', transparent: true,
      opacity: 0, depthWrite: false, fog: false }));
    sp.name = 'heart'; sp.visible = false; sp.renderOrder = 3;
    group.add(sp);
    fx.hearts.push(sp);
  }
  return fx;
}

function heartTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'), n = HEART_TEX;
  c.width = c.height = n;
  const g = c.getContext('2d');
  g.beginPath();
  g.moveTo(n / 2, n * 0.86);
  g.bezierCurveTo(n * 0.1, n * 0.58, n * 0.04, n * 0.3, n * 0.27, n * 0.18);
  g.bezierCurveTo(n * 0.4, n * 0.12, n * 0.48, n * 0.2, n / 2, n * 0.3);
  g.bezierCurveTo(n * 0.52, n * 0.2, n * 0.6, n * 0.12, n * 0.73, n * 0.18);
  g.bezierCurveTo(n * 0.96, n * 0.3, n * 0.9, n * 0.58, n / 2, n * 0.86);
  g.closePath();
  g.fillStyle = '#ff6f91'; g.strokeStyle = 'rgba(160, 30, 70, 0.6)'; g.lineWidth = 3;
  g.fill(); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function syncThings(fx, game, dt, t, drip = null) {
  ripples(fx, game.owner, dt, t);
  if (fx.covers.length) {
    const h = game.helper && game.helper.p;
    fx.covers[0].visible = !!game.owner.inBed;
    fx.covers[1].visible = !!(h && h.inBed);
  }
  hearts(fx, game, dt, t);
  const u = game.use, id = u ? u.id : null;
  const v = game.vac;
  fx.vac.position.set(v.x, 0, v.z);
  fx.vac.rotation.y = fx.vac.userData.fresh === false ? easeAngle(fx.vac.rotation.y, v.heading, 10, dt) : v.heading;
  fx.vac.userData.fresh = false;
  ball(fx.ball, game.ball, BALL_R, game, dt);
  fx.parkBall.visible = !!game.parkBall;
  if (game.parkBall) {
    const L = LOOKS[game.parkBall.look] || LOOKS.ball, m = fx.parkBall;
    if (m.userData.look !== L) { m.userData.look = L; m.material.color.set(L.colour); m.scale.set(L.r / BALL_R, L.h / BALL_R, L.r / BALL_R); }
    ball(m, game.parkBall, L.h, game, dt);
  }
  treats(fx, game, dt);
  tugToy(fx, game, dt);
  const tvK = fade(fx, 'tv', !!game.on.tv, dt);
  fx.screen.visible = tvK > GONE;
  if (fx.screen.visible) {
    const ph = (t * 0.7) % TV_COLOURS.length, a = TV_COLOURS[Math.floor(ph)], b = TV_COLOURS[(Math.floor(ph) + 1) % TV_COLOURS.length];
    fx.screen.material.color.copy(_c.copy(a).lerp(b, smooth(ph % 1)));
    fx.screen.material.opacity = tvK * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7));
  }
  const lk = fade(fx, 'lights', !!game.on.lights, dt);
  fx.lights.visible = lk > GONE;
  fx.lights.material.opacity = 0.2 * lk;
  const steamAt = id === 'coffee' ? fx.at.coffee : id === 'shower' ? fx.at.shower[u.thing.spots.indexOf(u.spot)] || null : null;
  if (steamAt) fx.steamAt = steamAt;
  const sk = fade(fx, 'steam', !!steamAt, dt);
  fx.steam.visible = sk > GONE && !!fx.steamAt;
  if (fx.steam.visible) {
    const big = fx.steamAt === fx.at.coffee ? 1 : 3, rise = (t * 0.35) % 0.3;
    fx.steam.position.set(fx.steamAt[0], fx.steamAt[1] + rise * big, fx.steamAt[2]);
    fx.steam.scale.setScalar(big * (0.8 + rise));
    fx.steam.material.opacity = 0.55 * sk * (1 - rise / 0.4);
  }
  rain(fx, u, id, dt, t);
  cup(fx, game);
  const fk = fade(fx, 'fridge', id === 'fridge' || fridgeOpen(game) || lunchDoors(game), dt), fr = fx.fridge;
  fx.glow.visible = fk > GONE && !!fr;
  if (fx.glow.visible) {
    fx.glow.material.opacity = 0.45 * fk;
  }
  fx.door.visible = fk > GONE;
  if (fr) {
    if (fx.shutK !== fx.door.visible) { fx.shutK = fx.door.visible; showFridgeFront(fx.view, !fx.door.visible); }
    const a = TUNE.ownerDay.look.swing * fk;
    if (fx.door.visible) swingDoors(fx.leaves, a);
  }
  const wk = fade(fx, 'washer', id === 'washer', dt), wa = fx.wash.userData.at;
  fx.wash.visible = wk > GONE && !!wa;
  if (fx.wash.visible) fx.wash.position.set(wa[0] + 0.012 * wk * Math.sin(t * 31), wa[1], wa[2] + 0.01 * wk * Math.sin(t * 27 + 1));
  spray(fx, game, dt);
  sink(fx, game, dt, t, drip);
  stove(fx, game, dt, t);
}

function makeStove(fx, data, mesh, puffs) {
  const ov = data.things.find(t => t.id === 'oven'), A = data.smokeAlarm, L = TUNE.things.stove.look, [pw, ph] = L.pan;
  fx.panAt = ov ? [ov.x + L.burner[0], ov.h, ov.z + L.burner[1]] : [0, 0, 0];
  const pb = new Batch();
  pb.add(new THREE.CylinderGeometry(pw / 2, pw / 2 * 0.9, ph, 20, 1, true).translate(0, ph / 2, 0), '#c4cacf')
    .add(new THREE.CircleGeometry(pw / 2 * 0.9, 20).rotateX(-Math.PI / 2).translate(0, 0.006, 0), '#4a4d52')
    .add(box(-pw / 2 - pw * 0.6, ph * 0.55, -0.017, -pw / 2 + 0.01, ph * 0.85, 0.017), '#25272b');
  fx.pan = mesh(pb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'stovePan');
  fx.pan.position.set(...fx.panAt);
  const fb = new Batch(), [fr, fh] = L.flame;
  for (let i = 0; i < L.tongues; i++) {
    const a = i / L.tongues * 2 * Math.PI;
    fb.add(new THREE.ConeGeometry(0.022, fh, 6).translate(Math.sin(a) * fr, fh / 2, Math.cos(a) * fr), '#2f6bff')
      .add(new THREE.ConeGeometry(0.011, fh * 0.6, 6).translate(Math.sin(a) * fr, fh * 0.3, Math.cos(a) * fr), '#a8d4ff');
  }
  fx.flame = mesh(fb.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, fog: false }), 'stoveFlame');
  fx.flame.position.set(fx.panAt[0], fx.panAt[1], fx.panAt[2]);
  const sm = new Batch(), [cy, cr, cx, cz] = SMOKE_CAP, lean = L.lean / L.puff;
  for (const [y, r] of SMOKE_COLUMN) sm.add(blob(0, y, -lean * y / cy, r, r, r), SMOKE_SHADE[0]);
  sm.add(blob(0, cy, -lean, cr, cr * 0.8, cr), SMOKE_SHADE[1]);
  for (let i = 0; i < SMOKE_RING; i++) {
    const a = (i + 0.5) / SMOKE_RING * 2 * Math.PI, r = cr * (0.8 + 0.15 * (i % 2));
    sm.add(blob(Math.sin(a) * cx, cy - 0.02 * (i % 2), -lean + Math.cos(a) * cz, r, r * 0.75, r), SMOKE_SHADE[i % 2]);
  }
  fx.smoke = mesh(sm.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, color: L.smokeCol, transparent: true, opacity: 0, depthWrite: false, fog: false }), 'stoveSmoke');
  fx.alarmAt = A ? [A.x, A.h, A.z] : null;
  const [ar, ad] = L.alarm;
  fx.alarmLight = mesh(new THREE.SphereGeometry(L.light, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff2a2a', transparent: true, depthWrite: false, fog: false }), 'alarmLight');
  if (A) fx.alarmLight.position.set(A.x + ar * 0.45, A.h + ad, A.z + ar * 0.2);
  const [tw, tl] = L.towel, tb = new Batch();
  tb.add(box(-tw / 2, -tl, -0.006, tw / 2, 0, 0.006), L.towelCol)
    .add(box(-tw / 2 - 0.001, -tl * 0.82, -0.007, tw / 2 + 0.001, -tl * 0.72, 0.007), L.stripe)
    .add(box(-tw / 2 - 0.001, -tl * 0.28, -0.007, tw / 2 + 0.001, -tl * 0.18, 0.007), L.stripe);
  fx.towel = mesh(tb.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'teaTowel');
  fx.towel.castShadow = true;
  fx.flame.renderOrder = fx.smoke.renderOrder = STOVE_TOP; fx.alarmLight.renderOrder = STOVE_TOP + 1;
}
const STOVE_TOP = 7;
const SMOKE_COLUMN = [[0, 0.05], [0.07, 0.06], [0.14, 0.07], [0.21, 0.08]];
const SMOKE_CAP = [0.31, 0.09, 0.17, 0.06], SMOKE_RING = 7, SMOKE_SHADE = ['#a8a8a8', '#ffffff'];
const TOWEL_FLAP = [0.9, 0.45];
function stove(fx, game, dt, t) {
  const S = game.stove, L = TUNE.things.stove.look;
  const on = !!S && S.on, sk = !!S && S.smoke > 0.01 ? S.smoke : 0;
  fx.pan.visible = on || sk > 0;
  const fk = fade(fx, 'flame', on, dt);
  fx.flame.visible = fk > GONE;
  if (fx.flame.visible) {
    fx.flame.scale.set(1, fk * (0.85 + 0.15 * Math.sin(t * 19) * Math.sin(t * 7)), 1);
    fx.flame.rotation.y = t * 0.8;
  }
  fx.smoke.visible = sk > 0;
  if (fx.smoke.visible) {
    const P = fx.panAt, u = (t / L.cycle) % 1, k = L.puff * (0.6 + 0.4 * sk);
    fx.smoke.position.set(P[0], P[1] + L.pan[1] + L.rise * (0.6 + 0.4 * Math.sin(u * 2 * Math.PI)), P[2]);
    const w = 1 + (L.wide - 1) * sk;
    fx.smoke.scale.set(k * w * (1 + 0.06 * Math.sin(t * 2.1)), k, k * (1 + 0.06 * Math.cos(t * 1.7)));
    fx.smoke.material.opacity = L.smokeA * sk;
  }
  fx.alarmLight.visible = !!fx.alarmAt && !!S && S.alarm && TUNE.things.stove.beepEvery - S.beepT < L.flash;
  const c = game.owner.cue, me = drawnBy.get(game.owner);
  fx.towel.visible = !!me && !!c && c.kind === 'waft' && c.how === 'towel' && c.t < c.dur;
  if (fx.towel.visible) {
    handAt(me, 1, _v);
    fx.towel.position.copy(_v);
    fx.towel.rotation.set(TOWEL_FLAP[0] + TOWEL_FLAP[1] * Math.sin(t * 16), me.root.rotation.y, 0.35 * Math.sin(t * 9));
  }
}

function sink(fx, game, dt, t, drip) {
  const F = game.flood, k = fade(fx, 'tap', !!F && F.on, dt);
  fx.tapWater.visible = k > GONE && !!fx.tapAt;
  if (fx.tapWater.visible) { fx.tapWater.material.opacity = 0.8 * k; fx.tapWater.scale.set(1, 1, 1); }
  fx.flood.visible = !!F && F.r > 0.02;
  if (fx.flood.visible) {
    fx.flood.position.x = F.x; fx.flood.position.z = F.z;
    fx.flood.scale.set(F.r, 1, F.r * TUNE.things.sink.squash);
    fx.flood.material.opacity = FLOOD_A * Math.min(1, F.r / 0.3) * (0.92 + 0.08 * Math.sin(t * FLOOD_HZ * 2 * Math.PI));
  }
  paws(fx, F, drip, game.owner, t);
}
function paws(fx, F, drip, o, t) {
  const g = fx.paws.geometry, pos = g.attributes.position.array, col = g.attributes.color.array, life = TUNE.things.sink.printsFor;
  const W = TUNE.things.sink.paw, pad = W.pad;
  let v = drips(pos, col, drip, o, t);
  const P = F ? F.prints : null, n = P ? P.length : 0;
  for (let i = 0; i < n; i++) {
    const p = P[i];
    if (!p.on) continue;
    const alpha = W.alpha * Math.max(0, 1 - p.t / life), hx = Math.sin(p.a), hz = Math.cos(p.a);
    const x = p.x + hz * W.side * p.side, z = p.z - hx * W.side * p.side;
    v = disc(pos, col, v, x, z, pad[0], pad[1], p.a, alpha);
    for (let k = 0; k < 4; k++) {
      const s = (k - 1.5) * 0.45;
      v = disc(pos, col, v, x + Math.sin(p.a + s) * W.toeOut, z + Math.cos(p.a + s) * W.toeOut, W.toe, W.toe, p.a, alpha);
    }
  }
  fx.paws.visible = v > 0;
  if (g.drawRange.count === 0 && v === 0) return;
  g.setDrawRange(0, v);
  g.attributes.position.needsUpdate = true;
  g.attributes.color.needsUpdate = true;
}
function drips(pos, col, D, o, t) {
  let v = 0;
  if (!D) return v;
  const R = TUNE.roasts, F = R.foot, a0 = TUNE.things.sink.paw.alpha;
  for (const p of D.prints) {
    if (!p.on) continue;
    const hx = Math.sin(p.a), hz = Math.cos(p.a);
    v = disc(pos, col, v, p.x + hz * F.side * p.side, p.z - hx * F.side * p.side, F.w, F.l, p.a, a0 * Math.max(0, 1 - p.t / R.printsFor));
  }
  if (!(D.wet > 0) || o.swimming) return v;
  const Dr = R.drop, alpha = a0 * Math.min(1, D.wet / Dr.fade);
  for (let i = 0; i < R.drops; i++) {
    const k = (t / R.dropFall + i / R.drops) % 1, ang = i * Dr.spread;
    v = disc(pos, col, v, o.x + Math.cos(ang) * Dr.out, o.z + Math.sin(ang) * Dr.out, Dr.r, Dr.r, 0, alpha, PAW_Y + R.dropFrom * (1 - k * k));
  }
  return v;
}
function disc(pos, col, v, x, z, rx, rz, a, alpha, y = PAW_Y) {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < PAW_SEG; i++) {
    v = vert(pos, col, v, x, z, alpha, y);
    v = vert(pos, col, v, x + PAW_COS[i] * rx * ca + PAW_SIN[i] * rz * sa, z - PAW_COS[i] * rx * sa + PAW_SIN[i] * rz * ca, alpha, y);
    v = vert(pos, col, v, x + PAW_COS[i + 1] * rx * ca + PAW_SIN[i + 1] * rz * sa, z - PAW_COS[i + 1] * rx * sa + PAW_SIN[i + 1] * rz * ca, alpha, y);
  }
  return v;
}
function vert(pos, col, v, x, z, alpha, y) {
  pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
  col[v * 4] = PAW.r; col[v * 4 + 1] = PAW.g; col[v * 4 + 2] = PAW.b; col[v * 4 + 3] = alpha;
  return v + 1;
}

const smooth = x => x * x * (3 - 2 * x);
function cup(fx, game) {
  const c = game.cup, st = c && c.state, at = st === 'filling' ? fx.at.tray : st === 'back' ? fx.at.back : null, f = cupFill(game);
  const CL = TUNE.ownerDay.coffee.look;
  fx.cup.visible = !!at;
  fx.brew.visible = !!at && f !== null && f > BREW_MIN;
  if (!at) return;
  const over = st === 'filling', k = over ? 1 : 1 / CL.tray;
  if (fx.cup.material.depthTest === over) onTop(fx, over);
  fx.cup.position.set(at[0], at[1], at[2]);
  fx.cup.scale.setScalar(k);
  if (!fx.brew.visible) return;
  const up = MUG_FOOT + 0.002 + (fx.cupH * CL.rim - MUG_FOOT) * f;
  fx.brew.position.set(at[0], at[1] + up, at[2]);
  fx.brew.scale.setScalar((0.9 + 0.1 * up / fx.cupH) / 0.94);
  fx.brew.material.opacity = CL.brewFrom + (1 - CL.brewFrom) * f;
}
const ON_TOP = 7;
function onTop(fx, on) {
  for (const m of [fx.cup, fx.brew]) {
    m.material.depthTest = m.material.depthWrite = !on;
    m.renderOrder = on ? ON_TOP + (m === fx.brew ? 1 : 0) : 0;
  }
}
function rain(fx, u, id, dt, t) {
  const at = id === 'shower' ? fx.at.rain[u.thing.spots.indexOf(u.spot)] || null : null;
  if (at) fx.rainAt = at;
  const k = fade(fx, 'rain', !!at, dt), on = k > GONE && !!fx.rainAt;
  fx.rain.visible = fx.rainCone.visible = fx.puddle.visible = on;
  if (!on) return;
  const x = fx.rainAt[0], y = fx.rainAt[1], z = fx.rainAt[2], p = fx.rain.geometry.attributes.position.array;
  fx.rainCone.position.set(x, y, z);
  fx.rainCone.material.opacity = 0.4 * k;
  fx.puddle.position.set(x, PUDDLE_Y, z);
  fx.puddle.material.opacity = k * (0.45 + 0.1 * Math.sin(t * 11));
  fx.rain.position.set(x, 0, z);
  fx.rain.material.opacity = 0.85 * k;
  for (let i = 0; i < RAIN_N; i++) {
    const sd = fx.rainSeed[i], a = sd[0], r = sd[1], ph = sd[2], f = (ph + t * RAIN_FALL / y) % 1, top = y * (1 - f), bot = Math.max(0, top - RAIN_LEN);
    const r0 = r * (RAIN_R[0] + (RAIN_R[1] - RAIN_R[0]) * f), r1 = r * (RAIN_R[0] + (RAIN_R[1] - RAIN_R[0]) * (1 - bot / y));
    const j = i * 6, sa = Math.sin(a), ca = Math.cos(a);
    p[j] = sa * r0; p[j + 1] = top; p[j + 2] = ca * r0; p[j + 3] = sa * r1; p[j + 4] = bot; p[j + 5] = ca * r1;
  }
  fx.rain.geometry.attributes.position.needsUpdate = true;
}
function fade(fx, key, on, dt) { return (fx.k[key] = ease(fx.k[key] || 0, on ? 1 : 0, FADE, dt)); }

function hearts(fx, game, dt, t) {
  const o = game.owner, bed = o.bed, k = fade(fx, 'cuddle', !!(o.inBed && o.cuddling), dt);
  if (fx.covers.length && bed) {
    fx.covers[0].position.x = bed.x + COVER_SIDE - CUDDLE.in * k;
    fx.covers[0].scale.y = fx.covers[1].scale.y = 1 + (COVER_CUDDLE - 1) * k;
  }
  for (let i = 0; i < fx.hearts.length; i++) {
    const sp = fx.hearts[i];
    sp.visible = k > GONE && !!bed;
    if (!sp.visible) continue;
    const u = (t / HEART_RISE + i / HEART_N) % 1, size = HEART_SIZE[0] + (HEART_SIZE[1] - HEART_SIZE[0]) * u;
    sp.position.set(bed.x + HEART_X + HEART_SWAY * Math.sin((u + i) * 2 * Math.PI), HEART_Y + HEART_UP * u, bed.z - HEART_Z);
    sp.scale.set(size, size, 1);
    sp.material.opacity = k * Math.sin(Math.PI * u);
  }
}

function ripples(fx, o, dt, t) {
  const R = TUNE.swim.ripple, on = !!o.swimming;
  if (on && fx.rippleK < GONE) { fx.rx = o.x; fx.rz = o.z; }
  fx.rippleK = ease(fx.rippleK, on ? 1 : 0, GROW, dt);
  if (on) { fx.rx = ease(fx.rx, o.x, FOLLOW, dt); fx.rz = ease(fx.rz, o.z, FOLLOW, dt); }
  for (let i = 0; i < fx.ripples.length; i++) {
    const m = fx.ripples[i], ph = ((t / R.period) + i / fx.ripples.length) % 1, k = fx.rippleK;
    m.visible = k > GONE;
    if (!m.visible) continue;
    const r = R.from + (R.to - R.from) * ph;
    m.scale.set(r, 1, r);
    m.position.x = fx.rx; m.position.z = fx.rz;
    m.material.opacity = R.alpha * k * (1 - ph) * Math.min(1, ph * 6);
  }
}

function at(group, joint) {
  joint.getWorldPosition(_v);
  return group.worldToLocal(_v);
}

const _g = new THREE.Vector3();
function ball(m, b, r, game, dt = 0) {
  const group = m.parent, me = drawnBy.get(game.owner), her = drawnBy.get(game.dog), u = m.userData, M = TUNE.between;
  const on = b.state === 'hand' && me ? 'hand' : b.state === 'mouth' && her ? 'mouth' : 'free';
  if (on === 'hand') at(group, me.hand); else if (on === 'mouth') at(group, her.nose); else _v.set(b.x, r + (b.y || 0), b.z);
  if (!u.gap) { u.gap = new THREE.Vector3(); u.k = 1; }
  if (u.on && u.on !== on && dt > 0) {
    _g.subVectors(m.position, _v);
    if (_g.length() < M.far) { u.gap.copy(_g); u.k = 0; }
  }
  u.on = on;
  u.k = Math.min(1, u.k + (dt > 0 ? dt / M.carry : 1));
  m.position.copy(_v).addScaledVector(u.gap, 1 - smoothstep(u.k));
}

const HAND = 1.0, TURNS = 6;
function treats(fx, game, dt) {
  const list = game.treats ? game.treats.list : null, T = TUNE.treat;
  for (let i = 0; i < fx.treats.length; i++) {
    const m = fx.treats[i], u = m.userData, s = list && list[i];
    if (s && s.on && s.n !== u.n) { u.n = s.n; u.k = 0; u.spin = (s.n * 2.4) % (2 * Math.PI); }
    u.k = ease(u.k, s && s.on ? 1 : 0, FADE, dt);
    m.visible = !!s && u.k > GONE;
    if (!m.visible) continue;
    const f = s.on ? Math.min(1, s.t / T.flight) : 1;
    m.position.set(s.sx + (s.x - s.sx) * f, HAND * (1 - f) + T.arc * 4 * f * (1 - f), s.sz + (s.z - s.sz) * f);
    m.rotation.set(0, u.spin + (1 - f) * TURNS, 0);
    m.scale.setScalar(u.k);
  }
}

const LAST_MATCH = new WeakMap();
export function lastMatchKind(game) {
  if (game.match) LAST_MATCH.set(game, game.match.kind);
  return LAST_MATCH.get(game) || null;
}
export const keepHold = game => !!(game.asPeanut && game.asPeanut.walk && game.asPeanut.walk.keep && game.asPeanut.walk.keep.phase === 'hold');
const TUG_Y = 0.03;
function tugToy(fx, game, dt) {
  const m = fx.tug, group = m.parent, u = game.use, o = game.owner, me = drawnBy.get(o), her = drawnBy.get(game.dog), d = game.dog;
  const toy = game.asPeanut && game.asPeanut.chaos && game.asPeanut.chaos.toy, held = !!toy && toy.state === 'carried';
  const prancing = !!her && ((d.state === 'prance' && d.carry !== 'stick') || (held && !(u && u.id === 'tug')));
  const last = lastMatchKind(game);
  const hold = !!me && !prancing && last !== 'stick' && !keepHold(game) && !!o.cue && o.cue.kind === 'hold' && o.cue.t < o.cue.dur;
  const on = !!(u && u.id === 'tug' && me) || prancing || hold;
  const taut = on && !prancing && !hold && !!her && d.state === 'tug' && d.thing.at;
  fx.tugK = ease(fx.tugK, on ? 1 : 0, FADE, dt);
  if (fx.tugFor !== game) {
    fx.tugFor = game;
    const p = game.daily ? placeOf(game, 'toy') : null;
    fx.tugHome[0] = p ? p[0] : fx.tugAt[0]; fx.tugHome[1] = p ? p[1] : fx.tugAt[1]; fx.tugHome[3] = p ? p[2] : TUG_Y;
  }
  const [x0, z0, len, y0] = fx.tugHome, lying = !!toy && toy.state === 'lying', hx = lying ? toy.x : x0, hz = lying ? toy.z : z0;
  let ax = hx - len / 2, ay = y0, az = hz, bx = hx + len / 2, by = y0, bz = hz;
  if (fx.tugK > GONE && (me || prancing)) {
    at(group, prancing ? her.nose : me.hand);
    const k = fx.tugK, px = _v.x, py = _v.y, pz = _v.z;
    let qx = px, qy = 0.1, qz = pz + 0.01;
    if (prancing) { qx = px + Math.cos(d.heading) * 0.12; qy = Math.max(0.03, py - 0.2); qz = pz - Math.sin(d.heading) * 0.12; }
    else if (hold) { group.worldToLocal(me.fores[0].localToWorld(_w.set(0, -HAND2, 0.02))); qx = _w.x; qy = _w.y; qz = _w.z; }
    else if (taut) { at(group, her.nose); qx = _v.x; qy = _v.y; qz = _v.z; }
    ax += (px - ax) * k; ay += (py - ay) * k; az += (pz - az) * k;
    bx += (qx - bx) * k; by += (qy - by) * k; bz += (qz - bz) * k;
  }
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.max(0.05, Math.hypot(dx, dy, dz));
  m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  m.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ');
  m.scale.set(TUG_W, TUG_W, l);
  m.visible = !(game.garden && game.garden.toy === 'buried');
  fx.tugWobble = taut && game.match ? ropeWobble(game.match) : 0;
  bendTug(fx, fx.tugWobble * fx.tugK, dt);
}
function bendTug(fx, amp, dt) {
  if (amp <= 0 && fx.tugBent === 0) return;
  fx.tugPh = (fx.tugPh + 2 * Math.PI * TUNE.tug.wobbleHz * dt) % (2 * Math.PI);
  const pos = fx.tug.geometry.attributes.position, p = pos.array, b = fx.tugBase, k = amp / TUG_W * Math.sin(fx.tugPh);
  for (let i = 0; i < p.length; i += 3) p[i] = b[i] + k * Math.sin(Math.PI * (b[i + 2] + 0.5));
  pos.needsUpdate = true;
  fx.tugBent = amp > 0 ? 1 : 0;
}

function spray(fx, game, dt) {
  const k = fade(fx, 'hose', !!game.on.hose, dt), m = fx.spray, me = drawnBy.get(game.owner), s = game.spray;
  m.visible = k > GONE && !!me;
  if (!m.visible) return;
  at(m.parent, me.hand);
  const x0 = _v.x, y0 = _v.y, z0 = _v.z, x1 = s.x1, z1 = s.z1, p = m.geometry.attributes.position.array;
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1, nx = -dz / len * SPRAY_W / 2, nz = dx / len * SPRAY_W / 2;
  for (let i = 0; i <= SPRAY_N; i++) {
    const f = i / SPRAY_N * k, x = x0 + dx * f, z = z0 + dz * f, y = y0 * (1 - f) + SPRAY_UP * 4 * f * (1 - f) * Math.min(1, len / 2), o = i * 6;
    p[o] = x - nx; p[o + 1] = y; p[o + 2] = z - nz; p[o + 3] = x + nx; p[o + 4] = y; p[o + 5] = z + nz;
  }
  m.geometry.attributes.position.needsUpdate = true;
  m.material.opacity = 0.85 * k;
}

function fridgeGlow(fr) {
  if (!fr) return new THREE.PlaneGeometry(1, 1);
  const x = fr.x - fr.w / 2, y0 = 0.1, y1 = fr.h - 0.05, z0 = fr.z - fr.d / 2 + 0.05, z1 = fr.z + fr.d / 2 - 0.05, g = new THREE.BufferGeometry();
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...quad([x - 0.9, 0.025, fr.z - 0.4], [x - 0.9, 0.025, fr.z + 0.4], [x, 0.025, fr.z + 0.4], [x, 0.025, fr.z - 0.4]),
    ...quad([x + 0.04, y0, z0], [x + 0.04, y1, z0], [x + 0.04, y1, z1], [x + 0.04, y0, z1])], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...Array(18).fill(1), ...Array(18).fill(0.24)], 3));
  return g;
}

function swingDoors(L, a) {
  if (Math.abs(a - L.a) < 1e-4) return;
  L.a = a;
  const P = L.leaf.geometry.attributes.position, N = L.leaf.geometry.attributes.normal, p = P.array, m = N.array;
  for (let v = 0; v < P.count; v++) {
    const one = v < L.split, th = one ? -a : a, c = Math.cos(th), s = Math.sin(th), i = v * 3;
    const x = L.was[i], z = L.was[i + 2], nx = L.wasN[i], nz = L.wasN[i + 2];
    p[i] = x * c + z * s - 0.02; p[i + 2] = -x * s + z * c + (one ? 0 : L.d);
    m[i] = nx * c + nz * s; m[i + 2] = -nx * s + nz * c;
  }
  P.needsUpdate = N.needsUpdate = true;
  L.leaf.geometry.boundingBox = null;
}
