import { addDiscoveries, discoveriesOf } from './discoveries.js?v=dc17f8a';
import { addToys, toysOf } from './toys.js?v=dc17f8a';
import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js?v=dc17f8a';
import { ease } from '../ease.js?v=dc17f8a';
import { Batch, box, rectBox, openBox, post, blob, flat } from './batch.js?v=dc17f8a';
import { makeFader, fadingMeshes } from './fade.js?v=dc17f8a';
import { drawDoors, syncDoors, frameFaders, WALL_H } from './doormesh.js?v=dc17f8a';
import { wallRooms, roomSet } from '../wallrooms.js?v=dc17f8a';
import { drawDoorways } from './doorways.js?v=dc17f8a';
import { drawStreet, streetGround } from './street.js?v=dc17f8a';
import { addStreetBins, streetBinsOf } from './streetbins.js?v=dc17f8a';
import { ourOutside, neighbourGround, slatsOf } from './neighbours.js?v=dc17f8a';
import { shrubsOf } from './park.js?v=dc17f8a';
import { drawHaze } from './haze.js?v=dc17f8a';
import { makeHomeBackdrop, HOME_HAZE } from './homebackdrop.js?v=dc17f8a';
import { hisRoof } from './hisroof.js?v=dc17f8a';
import { addLoot, lootOf } from './homeloot.js?v=dc17f8a';
import { drawAreas } from './areas.js?v=dc17f8a';
import { leadRun, skipRun } from './blocks.js?v=dc17f8a';
import { drawThing, UP, FRIDGE_FRONT } from './furniture.js?v=dc17f8a';
import { floorMeshes, skirting, windows, gapCaps } from './surfaces.js?v=dc17f8a';
import { drawDecor, DINING_CHAIRS } from './decor.js?v=dc17f8a';
import { contactMap, contactShade } from './contact.js?v=dc17f8a';
import { grainOf, grained } from './grain.js?v=dc17f8a';
import { lawned, groundMeshes, groundDetail } from './ground.js?v=dc17f8a';
import { drawYard } from './yard.js?v=dc17f8a';
import { drawJobs, washOut } from './jobs.js?v=dc17f8a';
import { bowlFill } from '../jobs.js?v=dc17f8a';
import { foodPlace, foodFill } from '../feeding.js?v=dc17f8a';
import { PAL } from './palette.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';
import { binPose, placeOf } from '../daily.js?v=dc17f8a';

export { syncDoors };

const WALL = PAL.wall, MEMBRANE = '#cfd0cc', FASCIA = PAL.fascia, STEEL = PAL.steel;
const PLANT_STILL = new Set([PAL.soil, '#b9b8b0', '#cbcac3', '#8e9192']);
const GLASS_BASE = 0.28;
const ROOFS = [{ top: 2.6, colour: '#f3f1eb' }, { top: 3.0, colour: '#dcdcd7' }, { top: 2.7, colour: '#f3f1eb' }];
const PARAPET = 0.3, RIM = 0.12;
const HAIR = 0.003;
const SUN = [14, 30, -18];

const KIND = {
  bed: '#e4ded4', bedside: '#c2a47e', floor_mirror: '#c5d0d4', cabinet: '#f1efea', basket: '#c3a173', tub: '#9aa2a7',
  beanbag: '#7f8c6c', pillar: WALL, shower: '#d6e6ec', vanity: '#ebe8e1', toilet: '#f6f6f4', couch: '#8c9095',
  ottoman: '#8c9095', side_table: '#b48a5e', cube_shelf: '#d6c4a6', floor_lamp: '#2e2e2e', indoor_plant: '#4e7c3e',
  stick_vacuum: '#8f9499', robot_vacuum: '#2b2b2b', tv: '#1e2023', mattress: '#eee9df', wardrobe: '#ebe8e1',
  ball: '#9db4c8', desk: '#c3a37d', washer: '#f2f2f2', bench: '#e6e4de', round_table: '#c7a57b', oak_table: '#cda26b', x_bench: '#c68b55', shoe_bench: '#b08a5c',
  island: '#efefeb', dishwasher: '#cfd1d2', fridge: '#c8cbcd', oven: '#3a3c3f', standing_desk: '#1e1e20',
  fridge_white: '#f3f3f0', boxes: '#b5936a', loveseat: '#cdbb9b', dog_bed: '#7a6858', shoe_rack: '#6e6e6e',
  outdoor_shower: '#bcbcbc', plant: '#87a374', pool_cover_roller: '#9a9a9a', daybed: '#b28a59', clothes_airer: '#d9d9d9',
  pool_pump: '#4a4a4a', cartridge_filter: '#5a6e84', chlorinator: '#6a6a6a', hose_reel: '#3e7a3c', steps: '#cbc3b3',
  planter: '#8e9195', rack: '#898c8f', bbq: '#1f1f1f', bin: '#2a2a2a', bar_stool: '#3a3a3a', chest_freezer: '#f0f0ee',
  dog_bowl: '#c94a3a', mat: '#d4cdbf', trunk: '#8f8678', wall_unit: '#e9e9e4',
  coffee_machine: '#2d2d2f', microwave: '#e9e9e6', treat_jar: '#e8c48a', light_switch: '#f7f7f4', chime: '#f2f2ee',
  letterbox: '#3a3d40',
};

const BY_ID = {
  yoga_mat_1: '#a6dcc2', yoga_mat_2: '#a6dcc2', study_mat: '#3b3b3b', door_turf: '#5aa04a', bin_white: '#efefef',
  tv_sub: '#222222', garden_plant_3: '#7d9a5c', citrus_tree_trunk: '#6f5a44',
};

const rectOf = t => [t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2];

export function drawWorld(scene, data, opts = {}) {
  const group = new THREE.Group();
  group.name = 'world';
  group.scale.z = -1;
  scene.add(group);
  const view = {
    group, doorMeshes: new Map(), wallMeshes: [], fenceMeshes: [], roofMeshes: [], leadMark: null, camera: null,
    sun: null, faders: [], fadeBatches: [],
    screenX: (id, camera = view.camera) => screenX(view, data, id, camera),
  };
  const fader = (rects, opts) => { const f = makeFader(rects, opts); view.faders.push(f); return f; };
  const b = { ground: new Batch(), stuff: new Batch(), fading: new Batch(), roof: new Batch(), glass: new Batch(), props: new Batch(), cloth: new Batch(), bowl: new Batch() };
  b.stuff.grainOf = b.props.grainOf = grainOf;
  b.thingRuns = {}; b.touchRuns = {};

  lights(scene, view);
  const floors = floorMeshes(data);
  const yard = groundMeshes(data, [...neighbourGround(data), ...streetGround(data), ...(data.areas || []).flatMap(a => a.ground || [])]);
  for (const m of [...floors.meshes, ...yard.meshes]) group.add(m);
  view.water = yard.water;
  const DB = TUNE.detail.blobs;
  view.contact = contactMap(data, DINING_CHAIRS);
  for (const m of floors.meshes) contactShade(m.material, DB.in, view.contact);
  for (const m of yard.meshes) if (m !== yard.water) contactShade(m.material, DB.out, view.contact);
  for (const f of data.floors) if (!floors.done.has(f) && !yard.done.has(f)) b.ground.add(flat([f.x, f.z, f.x + f.w, f.z + f.d], 0), f.colour);
  groundDetail(b, data);
  walls(b, data, view, fader);
  const wallAt = (x, z) => wallFader(view, x, z);
  skirting(b, data, wallAt);
  view.gapCaps = gapCaps(b, data, wallAt);
  windows(b, data, wallAt);
  drawDecor(b, data, wallAt);
  drawYard(b, data, wallAt);
  roofs(b, data, view, fader);
  things(b, data, view, fader, wallAt);
  hisShoes(b, data, view);
  laundryBed(b);
  fences(b, data, view, fader);
  drawDoors(view, data, b.fading);
  drawDoorways(b, data, d => frameFaders(view, data, d));
  drawStreet(b, data, fader, opts);
  ourOutside(b, data, fader);
  view.frontHose = opts.handsOn ? hoseCoil(b, data.frontHose) : null;
  view.leadMark = leadMark(group, (opts.leadOut ? data.leadShown : data.leadIn) || data.leadHook);
  view.puddle = puddle(group);
  view.meal = meal(group, data);
  view.bowlWater = waterIn(group, data);
  view.jarGlow = jarGlow(group, data);
  view.haze = drawHaze(group, data.bounds, data.street.open ? [TUNE.parkEdges.road.clear, data.street.road[1], data.street.road[3]] : null, data.street.open ? HOME_HAZE : null);
  drawJobs(b, data, view);

  const named = (m, name) => { m.name = name; return m; };
  const from = b.props.count;
  b.props.append(b.cloth);
  const props = named(b.props.mesh({ cast: false, sway: TUNE.daily.sway.cloth }), 'props');
  grained(props.material);
  view.washing = props.userData.washing = { mesh: props, from, to: b.props.count };
  if (b.washerBasket) view.meal.fold = basketOf(props, b.washerBasket);
  if (view.meal.tub) view.meal.basket = view.meal.fold;
  const binParts = addStreetBins(b.stuff, b.eastBins);
  const discParts = addDiscoveries(b.stuff);
  const toyParts = addToys(b.stuff);
  const lootParts = data.street.open ? addLoot(b.stuff) : null;
  const bowlFrom = b.stuff.count;
  b.stuff.append(b.bowl);
  const stuff = named(b.stuff.mesh({ sway: TUNE.daily.sway.plant }), 'stuff');
  view.streetBins = streetBinsOf(stuff, binParts, data);
  grained(stuff.material);
  view.discoveries = discoveriesOf(stuff, discParts);
  view.toys = toysOf(stuff, toyParts);
  view.frontPanes = b.front || [];
  view.xmas = b.xmas || null;
  view.loot = lootParts && lootOf(stuff, lootParts);
  view.homeBowl = { mesh: stuff, from: bowlFrom, to: b.stuff.count };
  view.slats = slatsOf(stuff, b.slatRun);
  view.shrubs = shrubsOf(stuff, b.shrubRuns);
  if (b.thingRuns.fridge) {
    const to = b.thingRuns.fridge.props[1];
    view.fridgeFront = [[to - FRIDGE_FRONT, to], b.fridgePhotos].filter(Boolean).map(([f, e]) => basketOf(props, { from: f, to: e }));
  }
  view.thingRuns = b.thingRuns; view.touchRuns = b.touchRuns;
  const ground = named(b.ground.mesh({ cast: false }), 'ground');
  lawned(ground.material);
  contactShade(ground.material, DB.out, view.contact);
  group.add(ground, stuff, props);
  const glass = new THREE.Mesh(b.glass.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false }));
  group.add(named(glass, 'glass'));
  for (const [batch, shadows, name] of [[b.fading, true, 'fading'], [b.roof, false, 'roof']]) {
    const fb = fadingMeshes(batch, { shadows, sway: TUNE.daily.sway.crown });
    view.fadeBatches.push(fb);
    group.add(named(fb.solid, name), named(fb.ghost, name + ':ghost'));
    if (name === 'fading') view.fadingMesh = fb.solid;
  }
  for (const f of view.wallMeshes) if (f.high) f.top = f.high.top = Math.max(f.top ?? -Infinity, f.high.top ?? -Infinity);
  for (const [batch, ...ms] of [[b.stuff, stuff], [b.props, props], [b.fading, view.fadeBatches[0].solid, view.fadeBatches[0].ghost]]) { const run = leadRun(batch); for (const m of ms) skipRun(m, run); }
  drawAreas(group, data, view, fader, { ground: ground.material, stuff: stuff.material, props: props.material }, opts);
  if (data.street.open) group.add(view.homeBack = makeHomeBackdrop());
  followSun(view, 7.5, 7);
  return view;
}

function lights(scene, view) {
  view.hemi = new THREE.HemisphereLight('#d6eaff', '#a39272', 1.35);
  scene.add(view.hemi);
  const sun = new THREE.DirectionalLight('#fff0d6', 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(TUNE.cozy.warm.shadowMap, TUNE.cozy.warm.shadowMap);
  sun.shadow.radius = TUNE.cozy.warm.shadowRadius;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 90 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  view.sun = sun;
}

const _sun = new THREE.Vector3(), _at = new THREE.Vector3(), _ax = new THREE.Vector3(), _ay = new THREE.Vector3(), _az = new THREE.Vector3();
const SUN_FAR = Math.hypot(...SUN), _o = [0, 0, 0];
export function hangWashing(w, on) {
  if (washingShown(w) !== on) w.mesh.geometry.setDrawRange(0, on ? Infinity : w.from);
}
export const washingShown = w => w.mesh.geometry.drawRange.count > w.from;

export function followSun(view, x, z) {
  view.group.updateWorldMatrix(true, false);
  const d = view.sunDir, o = d ? (_o[0] = d[0] * SUN_FAR, _o[1] = d[1] * SUN_FAR, _o[2] = d[2] * SUN_FAR, _o) : SUN;
  const sun = view.sun, shadow = sun.shadow, cam = shadow.camera;
  view.group.localToWorld(_at.set(x, 0, z));
  view.group.localToWorld(_sun.set(x + o[0], o[1], z + o[2])).sub(_at);
  _az.copy(_sun).normalize();
  _ax.crossVectors(cam.up, _az);
  if (_ax.lengthSq() > 1e-12) {
    _ax.normalize(); _ay.crossVectors(_az, _ax);
    const tx = (cam.right - cam.left) / shadow.mapSize.x, ty = (cam.top - cam.bottom) / shadow.mapSize.y;
    const u = _at.dot(_ax), v = _at.dot(_ay);
    _at.addScaledVector(_ax, Math.round(u / tx) * tx - u).addScaledVector(_ay, Math.round(v / ty) * ty - v);
  }
  sun.target.position.copy(_at);
  sun.position.copy(_at).add(_sun);
}

function walls(b, data, view, fader) {
  const W = TUNE.walls, rooms = wallRooms(data);
  data.walls.forEach((r, i) => {
    const set = roomSet(data, rooms[i]), part = p => fader([r], { part: p, rooms: set });
    const low = part('low'), high = part('high'), cap = part('cap'), line = part('line');
    Object.assign(low, { high, cap, line });
    view.wallMeshes.push(low, high);
    b.fading.add(openBox(r, 0, W.waist, 'top'), WALL, low);
    b.fading.add(flat(r, W.waist - W.lid), W.lidColour, cap);
    b.fading.add(flat(footLine(r, W.line.w), W.line.y), W.line.colour, line);
    b.fading.add(openBox(r, W.waist, WALL_H, 'bottom'), WALL, high);
  });
  for (const [x, z, w, d] of data.roof) b.fading.add(flat([x, z, x + w, z + d], W.line.under), WALL, fader([[x, z, x + w, z + d]], { part: 'line' }));
}

function footLine(r, w) {
  const k = Math.max(0, (Math.min(r[2] - r[0], r[3] - r[1]) - w) / 2);
  return r[2] - r[0] > r[3] - r[1] ? [r[0], r[1] + k, r[2], r[3] - k] : [r[0] + k, r[1], r[2] - k, r[3]];
}

export function wallFader(view, x, z) {
  let best = null, bd = Infinity;
  for (const f of view.wallMeshes) {
    if (f.part !== 'low') continue;
    const r = f.rects[0], g = 0.12;
    if (x < r[0] - g || x > r[2] + g || z < r[1] - g || z > r[3] + g) continue;
    const d = Math.max(r[0] - x, 0, x - r[2]) + Math.max(r[1] - z, 0, z - r[3]);
    if (d < bd) { bd = d; best = f; }
  }
  return best;
}

function roofs(b, data, view, fader) {
  const faders = data.roof.map(([x, z, w, d], i) => {
    const r = [x, z, x + w, z + d], { top, colour } = ROOFS[i % ROOFS.length], f = fader([r]);
    f.roof = true;
    view.roofMeshes.push(f);
    b.roof.add(box(r[0] + RIM, top - 0.14, r[1] + RIM, r[2] - RIM, top, r[3] - RIM), MEMBRANE, f);
    const y1 = top + PARAPET;
    b.roof.add(box(r[0], WALL_H, r[1], r[2], y1, r[1] + RIM), colour, f).add(box(r[0], WALL_H, r[3] - RIM, r[2], y1, r[3]), colour, f)
      .add(box(r[0], WALL_H, r[1] + RIM, r[0] + RIM, y1, r[3] - RIM), colour, f).add(box(r[2] - RIM, WALL_H, r[1] + RIM, r[2], y1, r[3] - RIM), colour, f);
    const C = 0.018, cy = y1 + 0.03;
    b.roof.add(box(r[0] - C, y1, r[1] - C, r[2] + C, cy, r[1] + RIM + C), PAL.capping, f).add(box(r[0] - C, y1, r[3] - RIM - C, r[2] + C, cy, r[3] + C), PAL.capping, f)
      .add(box(r[0] - C, y1, r[1] + RIM + C, r[0] + RIM + C, cy, r[3] - RIM - C), PAL.capping, f).add(box(r[2] - RIM - C, y1, r[1] + RIM + C, r[2] + C, cy, r[3] - RIM - C), PAL.capping, f);
    b.roof.add(box(r[0] - 0.01, top - 0.1, r[1] - 0.03, r[2] + 0.01, top + 0.1, r[1]), FASCIA, f);
    if (colour !== ROOFS[0].colour) {
      for (let x = r[0] + 1.2; x < r[2] - 0.3; x += 1.2) b.roof.add(box(x - 0.006, WALL_H, r[1] - 0.006, x + 0.006, y1 - HAIR, r[1] + HAIR), PAL.panelJoint, f);
    }
    return f;
  });
  if (data.street.open) hisRoof(b, data, faders, data.roof.map((_, i) => ROOFS[i % ROOFS.length].top));
  const alf = data.rooms.alfresco;
  const gi = alf ? data.roof.findIndex(([x, z, w, d]) => x <= alf[0] + 0.01 && z <= alf[1] + 0.01 && x + w >= alf[2] - 0.01 && z + d >= alf[3] - 0.01) : -1;
  if (gi >= 0) {
    const gr = data.roof[gi], [x, , w] = gr, back = gr[1] + gr[3], f = faders[gi];
    f.over = alf;
    for (const px of [x + 0.06, x + w / 2, x + w - 0.06]) b.stuff.add(box(px - 0.06, 0, back - 0.12, px + 0.06, WALL_H, back), WALL);
    const y = WALL_H - 0.02;
    b.roof.add(box(alf[0] + HAIR, y, alf[1] + HAIR, alf[2] - HAIR, WALL_H - HAIR, alf[3] - HAIR), PAL.ceilingTimber, f);
    for (let z = alf[1] + 0.11; z < alf[3] - 0.05; z += 0.11) b.roof.add(box(alf[0], y - 0.004, z - 0.006, alf[2], y, z + 0.006), PAL.ceilingJoint, f);
  }
  const posts = [];
  for (const t of data.things.filter(t => t.kind === 'pergola')) {
    const r = rectOf(t), f = fader([r]);
    view.roofMeshes.push(f);
    for (let x = r[0] + 0.12; x < r[2] - 0.06; x += 0.33) b.fading.add(box(x - 0.035, 2.46, r[1] - 0.05, x + 0.035, 2.6, r[3]), PAL.batten, f);
    b.fading.add(box(r[0], 2.27, r[1] + 0.04, r[2], 2.46, r[1] + 0.06), STEEL, f)
      .add(box(r[0], 2.25, r[1], r[2], 2.27, r[1] + 0.1), STEEL, f).add(box(r[0], 2.44, r[1], r[2], 2.46, r[1] + 0.1), STEEL, f);
    for (const px of [r[0] + 0.05, r[2] - 0.05]) {
      if (posts.some(p => Math.abs(p - px) < 0.3)) continue;
      posts.push(px);
      b.stuff.add(box(px - 0.05, 0, r[1], px + 0.05, 2.25, r[1] + 0.1), STEEL);
    }
  }
}

function things(b, data, view, fader, wallAt) {
  let canopy = null, cur = null, onWall = [];
  const reach = TUNE.walls.waist + TUNE.walls.sill;
  const flush = () => {
    const up = onWall.some(([g]) => g.boundingBox.max.y > reach);
    for (const [g, c, f] of onWall) b.fading.add(g, c, up && f && f.high ? f.high : f);
    onWall = [];
  };
  const S = TUNE.daily.sway, swayOf = c => (cur && ((cur.kind === 'plant' || cur.kind === 'planter') && !PLANT_STILL.has(c) || cur.id === 'front_path') ? 1 : 0);
  const sink = (g, c, layer) => {
    if (layer === 'solid') b.stuff.add(g, c, null, 1, swayOf(c));
    else if (layer === 'clear') b.glass.add(g, c);
    else if (layer === 'canopy') {
      if (!canopy) canopy = fader([rectOf(cur)], { indoors: false });
      b.fading.add(g, c, canopy, 1, 1);
    } else if (layer === 'glass' || layer === 'wall') {
      g.computeBoundingBox();
      const m = g.boundingBox, f = wallAt((m.min.x + m.max.x) / 2, (m.min.z + m.max.z) / 2);
      if (layer === 'glass') b.fading.add(g, c, f || fader([[m.min.x, m.min.z, m.max.x, m.max.z]]), GLASS_BASE);
      else onWall.push([g, c, f]);
    } else if (layer === 'cloth') b.cloth.add(g, c, null, 1, 1);
    else if (layer === 'bowl') b.bowl.add(g, c);
    else b.props.add(g, c, null, 1, swayOf(c) * S.plant / S.cloth);
  };
  for (const t of data.things) {
    flush();
    cur = t; canopy = null;
    if (t.id === 'bin_black') { view.binBlack = solo(t, view); continue; }
    if (t.kind === 'wheelie_bins') { wheelie(t, sink, view); continue; }
    const s0 = b.stuff.count, p0 = b.props.count;
    if (drawThing(t, sink)) { b.thingRuns[t.id] = { stuff: [s0, b.stuff.count], props: [p0, b.props.count] }; continue; }
    const r = rectOf(t), c = BY_ID[t.id] || KIND[t.kind] || '#bbbbbb';
    switch (t.kind) {
      case 'dog_crate': case 'pergola': case 'slat_fence': break;
      case 'robot_vacuum': case 'toy_ball': case 'tug_toy': break;
      default: b.stuff.add(rectBox(r, 0, t.h), c);
    }
  }
  flush();
}

const LIDS = [PAL.lidRed, PAL.lidYellow, PAL.lidGreen];
function wheelie(t, sink, view) {
  const pieces = [], hexes = LIDS.map(c => new THREE.Color(c).getHex()), grip = new THREE.Color('#253629').getHex();
  const along = t.d >= t.w ? 'z' : 'x';
  drawThing(t, (g, c, layer) => {
    g.computeBoundingBox();
    pieces.push({ g, c, layer, hex: new THREE.Color(c).getHex(), mid: g.boundingBox.getCenter(new THREE.Vector3()) });
  });
  const lidAt = hexes.map(h => { const p = pieces.find(q => q.hex === h); return p ? p.mid[along] : NaN; });
  const slotOf = p => { let best = 0; for (let i = 1; i < 3; i++) if (Math.abs(p.mid[along] - lidAt[i]) < Math.abs(p.mid[along] - lidAt[best])) best = i; return best; };
  const stand = { world: { things: [t] }, daily: null }, home = [0, 1].map(i => binPose(stand, i, {}));
  const bodies = [new Batch(), new Batch()], lids = [new Batch(), new Batch()], handles = [[], []];
  for (const p of pieces) {
    const i = slotOf(p);
    if (i === 2) { sink(p.g, p.c, p.layer); continue; }
    p.g.translate(-home[i].x, 0, -home[i].z);
    p.mid.x -= home[i].x; p.mid.z -= home[i].z;
    if (p.hex === hexes[i]) { lids[i].add(p.g, p.c); continue; }
    if (p.hex === grip) handles[i].push([p.mid.x, p.mid.z]);
    bodies[i].add(p.g, p.c);
  }
  const L = TUNE.daily.look, all = new Batch(), parts = [];
  view.bins = [0, 1].map(i => {
    const group = new THREE.Group(), tip = new THREE.Group(), inner = new THREE.Group(), side = i === 0 ? -1 : 1;
    group.name = i === 0 ? 'redBin' : 'yellowBin';
    group.position.set(home[i].x, 0, home[i].z);
    tip.position.z = side * L.tip; inner.position.z = -side * L.tip;
    group.add(tip); tip.add(inner);
    const geo = lids[i].geometry();
    geo.computeBoundingBox();
    const box3 = geo.boundingBox, c = box3.getCenter(new THREE.Vector3()), size = box3.getSize(new THREE.Vector3());
    let back = new THREE.Vector3(0, 0, -1), best = Infinity;
    for (const [hx, hz] of handles[i]) {
      const dx = hx - c.x, dz = hz - c.z, r = Math.hypot(dx, dz);
      if (r < best) { best = r; back = Math.abs(dx) > Math.abs(dz) ? new THREE.Vector3(Math.sign(dx), 0, 0) : new THREE.Vector3(0, 0, Math.sign(dz)); }
    }
    const hinge = new THREE.Vector3(c.x + back.x * size.x / 2, box3.max.y, c.z + back.z * size.z / 2);
    const pivot = new THREE.Group(), lidMesh = new THREE.Mesh(geo.translate(-hinge.x, -hinge.y, -hinge.z));
    lidMesh.name = i === 0 ? 'wheelieLid' : 'wheelieLidYellow'; lidMesh.visible = false;
    pivot.position.copy(hinge); pivot.add(lidMesh); inner.add(pivot);
    view.group.add(group);
    const q = { group, tip, body: inner, lid: { pivot, axis: back.clone().negate().cross(UP_Y).normalize(), angle: 0 }, lidMesh, side };
    for (const [b, lid] of [[bodies[i], false], [lids[i], true]]) {
      for (const part of b.parts) {
        const pos = part.g.attributes.position.array, nrm = part.g.attributes.normal.array;
        parts.push({ bin: q, lid, start: all.count, n: part.n, pos: lid ? pos.map((v, k) => v - hinge.getComponent(k % 3)) : pos, nrm });
        all.add(part.g, new THREE.Color().fromArray(part.rgb));
      }
    }
    return q;
  });
  const mesh = new THREE.Mesh(all.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'wheelieBins'; mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.tag = 'thin';
  view.group.add(mesh);
  view.binsMesh = mesh; view.binParts = parts;
  poseBins(view);
  const red = view.bins[0];
  view.wheelie = { lid: red.lidMesh, pivot: red.lid.pivot, axis: red.lid.axis, handles: handles[0].map(([x, z]) => [x + home[0].x, z + home[0].z]) };
}
const UP_Y = new THREE.Vector3(0, 1, 0), _bm = new THREE.Matrix4(), _lm = new THREE.Matrix4(), _nm = new THREE.Matrix3(), _ln = new THREE.Matrix3();
const _p = new THREE.Vector3();
export function poseBins(view) {
  const m = view.binsMesh;
  if (!m) return;
  for (const q of view.bins) { q.group.updateMatrix(); q.tip.updateMatrix(); q.body.updateMatrix(); q.lid.pivot.updateMatrix(); }
  const pos = m.geometry.attributes.position, nrm = m.geometry.attributes.normal, P = pos.array, N = nrm.array;
  let last = null;
  for (const part of view.binParts) {
    if (part.bin !== last) {
      const q = part.bin;
      last = q;
      _bm.multiplyMatrices(q.group.matrix, q.tip.matrix).multiply(q.body.matrix);
      _lm.multiplyMatrices(_bm, q.lid.pivot.matrix);
      _nm.getNormalMatrix(_bm); _ln.getNormalMatrix(_lm);
    }
    const M = part.lid ? _lm : _bm, NM = part.lid ? _ln : _nm;
    for (let v = 0; v < part.n; v++) {
      const k = v * 3, o = (part.start + v) * 3;
      _p.fromArray(part.pos, k).applyMatrix4(M).toArray(P, o);
      _p.fromArray(part.nrm, k).applyMatrix3(NM).normalize().toArray(N, o);
    }
  }
  pos.needsUpdate = nrm.needsUpdate = true;
  m.geometry.computeBoundingSphere();
  m.geometry.computeBoundingBox();
}

const SHOE = { sole: [0.27, 0.028, 0.085], upper: [0.19, 0.06, 0.075], shift: 0.03 };
function hisShoes(b, data, view) {
  view.shoes = [];
  const at = new Set();
  const games = [{ world: data, daily: null }, { world: data, daily: { places: { shoes: 'rack' } } }, { world: data, daily: { places: { shoes: 'bench' } } }];
  for (const g of games) for (const id of ['shoeRack', 'shoeBench']) {
    let p;
    try { p = placeOf(g, id); } catch (e) { continue; }
    const key = p.map(v => v.toFixed(4)).join();
    if (at.has(key)) continue;
    at.add(key);
    const [x, z, y] = p, own = data.things.find(t => t.id === ((g.daily ? g.daily.places.shoes : id === 'shoeRack' ? 'rack' : 'bench') === 'rack' ? 'shoe_rack' : 'shoe_bench'));
    if (!own) continue;
    const acrossX = own.w < own.d;
    const f = makeFader([[x - 0.15, z - 0.15, x + 0.15, z + 0.15]]);
    f.opacity = 0;
    const piece = ([l, h, w], dy, dl) => (acrossX ? box(x + dl - l / 2, y + dy - h / 2, z - w / 2, x + dl + l / 2, y + dy + h / 2, z + w / 2)
      : box(x - w / 2, y + dy - h / 2, z + dl - l / 2, x + w / 2, y + dy + h / 2, z + dl + l / 2));
    b.roof.add(piece(SHOE.sole, -0.02, 0), '#f2f0ea', f).add(piece(SHOE.upper, 0.02, SHOE.shift), '#3f7fd6', f);
    view.shoes.push({ x, y, z, fader: f });
  }
}
const BED_TOP = 0.8;
function laundryBed(b) {
  const [x, z, w, d] = TUNE.asPeanut.pen.bed;
  drawThing({ id: 'laundry_dog_bed', kind: 'dog_bed', x, z, w, d, h: TUNE.asPeanut.pen.bedUp / BED_TOP, rot: 0 }, (g, c) => b.props.add(g, c));
}

function solo(t, view) {
  const outer = new THREE.Group(), inner = new THREE.Group(), mats = new Map();
  outer.name = t.id;
  outer.position.set(t.x, 0, t.z);
  outer.add(inner);
  drawThing(t, (g, c) => {
    if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
    const m = new THREE.Mesh(g.translate(-t.x, 0, -t.z), mats.get(c));
    m.receiveShadow = true;
    inner.add(m);
  });
  view.group.add(outer);
  return outer;
}

function fences(b, data, view, fader) {
  const yard = data.rooms.front_yard;
  for (const r of data.fences) {
    const f = fader([r]);
    view.fenceMeshes.push(f);
    const vertical = r[3] - r[1] > r[2] - r[0];
    const cut = (z0, z1) => [r[0], Math.max(r[1], z0), r[2], Math.min(r[3], z1)];
    const parts = vertical ? [[cut(-Infinity, yard[3]), 'slats'], [cut(yard[3], Infinity), 'colorbond']] : [[r, 'colorbond']];
    for (const [p, look] of parts) {
      if (p[3] - p[1] < 0.01 || p[2] - p[0] < 0.01) continue;
      if (look === 'slats') { slatFence(b, p, f); if (vertical) ivy(b, f, 'v', p[2] + 0.01, p[1] + 0.1, Math.min(p[3], p[1] + 1.4)); }
      else colorbond(b, p, vertical, f);
    }
  }
  for (const t of data.things.filter(t => t.kind === 'slat_fence')) {
    const f = fader([rectOf(t)]), r = rectOf(t);
    view.fenceMeshes.push(f);
    slatFence(b, r, f);
    if (r[0] <= yard[0] + 0.05) ivy(b, f, 'h', r[3] + 0.01, r[0] + 0.1, r[0] + 1.6);
  }
}

const FENCE_H = TUNE.fence.h, CAP = TUNE.fence.cap;
function colorbond(b, p, vertical, f) {
  b.fading.add(rectBox(p, 0, FENCE_H), PAL.colorbond, f);
  const len = vertical ? p[3] - p[1] : p[2] - p[0], s0 = vertical ? p[1] : p[0];
  for (let a = 0.12; a < len - 0.12; a += 0.25) {
    const s = s0 + a;
    b.fading.add(vertical ? box(p[0] - 0.008, 0.02, s - 0.02, p[2] + 0.008, FENCE_H - 0.03, s + 0.02)
      : box(s - 0.02, 0.02, p[1] - 0.008, s + 0.02, FENCE_H - 0.03, p[3] + 0.008), PAL.colorbondRib, f);
  }
  const cap = vertical ? [p[0] - 0.02, p[1], p[2] + 0.02, p[3]] : [p[0], p[1] - 0.02, p[2], p[3] + 0.02];
  b.fading.add(rectBox(cap, FENCE_H, FENCE_H + CAP), PAL.colorbondCap, f);
  const n = Math.max(1, Math.round(len / 2.4));
  for (let k = 0; k <= n; k++) {
    const x = vertical ? (p[0] + p[2]) / 2 : p[0] + (p[2] - p[0]) * k / n, z = vertical ? p[1] + (p[3] - p[1]) * k / n : (p[1] + p[3]) / 2;
    b.fading.add(box(x - 0.045, 0, z - 0.045, x + 0.045, FENCE_H + 0.05, z + 0.045), PAL.fencePost, f);
  }
}

function slatFence(b, r, f) {
  const along = r[2] - r[0] >= r[3] - r[1], len = along ? r[2] - r[0] : r[3] - r[1];
  const c = along ? (r[1] + r[3]) / 2 : (r[0] + r[2]) / 2, s0 = along ? r[0] : r[1];
  const piece = (a0, a1, y0, y1, h0, h1, colour) =>
    b.fading.add(along ? box(s0 + a0, y0, c + h0, s0 + a1, y1, c + h1) : box(c + h0, y0, s0 + a0, c + h1, y1, s0 + a1), colour, f);
  piece(0, len, 0, 0.55, -0.11, 0.11, PAL.render);
  piece(HAIR, len - HAIR, 0.55, 0.58, -0.125, 0.125, PAL.renderGrey);
  const n = Math.max(1, Math.ceil(len / 2.6)), P = 0.18;
  const at = k => P + (len - 2 * P) * k / n;
  for (let k = 0; k <= n; k++) {
    piece(at(k) - P, at(k) + P, 0, 1.5, -P, P, PAL.render);
    piece(at(k) - P - 0.02, at(k) + P + 0.02, 1.5, 1.54, -P - 0.02, P + 0.02, PAL.renderGrey);
  }
  for (let k = 0; k < n; k++) {
    for (let y = 0.62; y + 0.095 < 1.42; y += 0.125) piece(at(k) + P, at(k + 1) - P, y, y + 0.095, -0.015, 0.015, PAL.jarrah);
    for (const q of [1 / 3, 2 / 3]) { const m = at(k) + P + (at(k + 1) - at(k) - 2 * P) * q; piece(m - 0.025, m + 0.025, 0.58, 1.42, 0.015, 0.05, '#5e2f22'); }
  }
}

function ivy(b, f, o, c, s0, s1) {
  let seed = 11;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 16; i++) {
    const s = s0 + r() * (s1 - s0), y = 0.15 + Math.pow(r(), 1.4) * 1.15, rad = 0.12 + r() * 0.12 * (1.3 - y / 1.3);
    const col = i % 3 ? PAL.ivy : '#3c6c34';
    b.fading.add(o === 'h' ? blob(s, y, c + 0.04, rad, rad * 0.8, 0.05, 0) : blob(c + 0.04, y, s, 0.05, rad * 0.8, rad, 0), col, f);
  }
}

function leadMark(group, [x, z]) {
  const g = new THREE.Group();
  g.name = 'leadMark';
  g.position.set(x, 0, z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ff8fab', transparent: true, opacity: 0.85, depthWrite: false }));
  ring.position.y = 0.56;
  ring.renderOrder = 2;
  ring.onBeforeRender = () => { const s = 1 + 0.12 * Math.sin(performance.now() * 0.004); ring.scale.set(s, 1, s); };
  const L = TUNE.leadHook, mat = new THREE.MeshLambertMaterial({ color: LEAD_ORANGE });
  mat.emissive.set(LEAD_ORANGE).multiplyScalar(L.glow);
  const coil = new THREE.Mesh(hangingLead(), mat);
  const s = TUNE.jarGlow.badge.size, badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture('🦮'), color: '#e6e6e6', transparent: true, depthTest: false, depthWrite: false, fog: false }));
  badge.name = 'leadBadge'; badge.scale.set(s, s, 1); badge.renderOrder = 20; badge.visible = false; badge.position.y = L.badgeY;
  g.add(ring, coil, badge);
  Object.assign(g.userData, { coil, ring, badge });
  placeOnHook(coil);
  group.add(g);
  return g;
}
const LEAD_ORANGE = '#f5a524';
let HANGING = null, LOOP = null;
function hangingLead() {
  if (HANGING) return HANGING;
  const L = TUNE.leadHook, parts = [], T = L.tube, flat = (r, t, x, y, z, n) => new THREE.TorusGeometry(r, t, 6, n).rotateX(-Math.PI / 2).translate(x, y, z);
  L.loops.forEach(([[x, z], r], i) => parts.push(flat(r, T, x, T * (1 + 1.5 * i), z, 22)));
  parts.push(flat(L.handle[0], L.handle[1], 0.07, T * (1 + 1.5 * L.loops.length), -0.08, 14));
  const from = L.loops[0][1], [long, r] = L.end;
  parts.push(new THREE.CylinderGeometry(r, r, long, 5).rotateX(Math.PI / 2).translate(0.06, r, from + long / 2 - 0.06));
  parts.push(new THREE.BoxGeometry(...L.clip).translate(0.06, L.clip[1] / 2, from + long - 0.06 + L.clip[2] / 2));
  HANGING = mergeGeometries(parts);
  return HANGING;
}
const loopGeo = () => LOOP || (LOOP = new THREE.TorusGeometry(0.09, 0.018, 6, 16));
function placeOnHook(coil) {
  const L = TUNE.leadHook;
  coil.geometry = hangingLead();
  coil.position.set(...L.at);
  coil.rotation.set(0, L.face * Math.PI / 180, 0);
  coil.scale.setScalar(1);
}
const COIL = { mouth: [0, -0.03, 0.09], floorY: 0.02, mouthK: 1.4 };
export function placeLeadCoil(view, mouth, where, x = 0, z = 0) {
  const coil = view.leadMark && view.leadMark.userData.coil;
  if (!coil) return;
  const to = where === 'mouth' ? mouth : where === 'floor' ? view.group : view.leadMark;
  if (coil.parent !== to) {
    to.add(coil);
    if (where === 'hook') placeOnHook(coil);
    else {
      coil.geometry = loopGeo();
      coil.rotation.set(-Math.PI / 2, 0, 0);
      coil.scale.setScalar(where === 'mouth' ? COIL.mouthK : 1);
      if (where === 'mouth') coil.position.set(...COIL.mouth);
    }
  }
  if (where === 'floor') coil.position.set(x, COIL.floorY, z);
}

const PUDDLE = 0.34, PUDDLE_RATE = 4, PUDDLE_Y = 0.008;
function puddle(group) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(PUDDLE / 2, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#e6d27a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2 }));
  m.name = 'puddle';
  m.scale.set(1, 1, 0.7);
  m.position.y = PUDDLE_Y;
  m.visible = false;
  m.userData.k = 0;
  group.add(m);
  return m;
}

export function syncPuddle(view, p, dt) {
  const m = view.puddle;
  if (!m) return;
  const k = m.userData.k = ease(m.userData.k, p ? 1 : 0, PUDDLE_RATE, dt);
  if (p) { m.position.x = p.x; m.position.z = p.z; }
  m.visible = k > 0.01;
  m.material.opacity = 0.75 * k;
  const s = 0.4 + 0.6 * k;
  m.scale.set(s, 1, 0.7 * s);
}

const MEAL_RATE = 6, FOOD_RATE = 4;
const BOWL_H = 0.065, FEEDER_H = 0.035;
const FOOD = { bowl: { r: 0.085, h: 0.02, y: 0.062 }, puzzle: { r: 0.13, h: 0.012, y: FEEDER_H + 0.004 } };
function meal(group, data) {
  const mesh = (geo, colour, name) => {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: colour }));
    m.name = name; m.visible = false;
    group.add(m);
    return m;
  };
  const bowl = mesh(new THREE.CylinderGeometry(0.11, 0.085, BOWL_H, 20).rotateY(-Math.PI / 2).translate(0, BOWL_H / 2, 0), '#a7afb6', 'foodBowl');
  nameBowl(bowl.material);
  const feeder = mesh(new THREE.CylinderGeometry(0.17, 0.18, FEEDER_H, 24).translate(0, FEEDER_H / 2, 0), '#2f9e8f', 'puzzleFeeder');
  const food = mesh(new THREE.CylinderGeometry(1, 1, 1, 16), FOOD_COLOUR, 'food');
  const biscuits = new Batch();
  lumpy(biscuits, TUNE.feed.look.biscuits.colour);
  return { bowl, feeder, food, flat: food.geometry, lumpy: biscuits.geometry(), tub: biscuitTub(group, data && data.biscuitTub), basket: null,
    fold: null, k: 0, f: 0, inFeeder: false };
}
export const BOWL_NAME = 'PEANUT';
function nameBowl(mat) {
  if (typeof document === 'undefined') return;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width, 0); g.scale(-1, 1);
  g.fillStyle = '#2f3a46'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const u of [0.25, 0.75]) g.fillText(BOWL_NAME, c.width * u, c.height * 0.5);
  mat.map = new THREE.CanvasTexture(c);
  mat.map.colorSpace = THREE.SRGBColorSpace;
  mat.map.anisotropy = 4;
  mat.userData.name = BOWL_NAME;
}
const FOOD_COLOUR = '#8b5a2b', BISCUIT = new THREE.Color(TUNE.feed.look.biscuits.colour), KIBBLE = new THREE.Color(FOOD_COLOUR);
function lumpy(B, colour) {
  const K = TUNE.feed.look.biscuits, lump = (x, z) => new THREE.IcosahedronGeometry(1, 1).scale(K.size / 2, K.dome, K.size / 2).translate(x, 0.5, z);
  B.add(new THREE.CylinderGeometry(1, 1, 1, 16), colour);
  B.add(lump(0, 0), colour);
  for (let i = 0; i < K.lumps; i++) { const a = i / K.lumps * Math.PI * 2; B.add(lump(Math.cos(a) * K.ring, Math.sin(a) * K.ring), colour); }
}
function biscuitTub(group, at) {
  if (!at) return null;
  const L = TUNE.feed.look, R = L.r + L.lip, top = L.h + L.lidH;
  const shape = open => {
    const B = new Batch();
    B.add(new THREE.CylinderGeometry(L.r, L.foot, L.h, 20).translate(0, L.h / 2, 0), L.tub);
    const hinge = g => (open ? g.translate(0, -L.h, -R).rotateX(L.open).translate(0, L.h, R) : g);
    B.add(hinge(new THREE.CylinderGeometry(R, R, L.lidH, 20).translate(0, L.h + L.lidH / 2, 0)), L.lid);
    const k = L.boneL / 2 - L.knob, y = top + L.boneH / 2;
    B.add(hinge(new THREE.BoxGeometry(2 * k, L.boneH, L.boneW).translate(0, y, 0)), L.bone);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.add(hinge(new THREE.CylinderGeometry(L.knob, L.knob, L.boneH, 12).translate(sx * k, y, sz * L.knobOff)), L.bone);
    }
    if (open) {
      const K = L.biscuits, r = L.r - K.wall, h = K.pile, inner = new Batch();
      lumpy(inner, K.colour);
      B.add(inner.geometry().scale(r, h, r).translate(0, L.h - K.inTub - h / 2, 0), K.colour);
    }
    return B.mesh({ cast: false });
  };
  const tub = shape(false), open = shape(true);
  tub.name = 'biscuitTub'; tub.visible = false;
  tub.userData.shut = tub.geometry; tub.userData.open = open.geometry;
  open.material.dispose();
  tub.position.set(at.x, at.h, at.z);
  group.add(tub);
  return tub;
}
function basketOf(props, at) {
  const pos = props.geometry.attributes.position;
  return { pos, from: at.from, to: at.to, was: pos.array.slice(at.from * 3, at.to * 3), on: true };
}
export function showFridgeFront(view, on) { if (view.fridgeFront) for (const B of view.fridgeFront) showBasket(B, on); }
function showBasket(B, on) {
  if (!B || B.on === on) return;
  const a = B.pos.array, o = B.from * 3;
  if (on) a.set(B.was, o);
  else for (let i = o; i < B.to * 3; i += 3) { a[i] = B.was[0]; a[i + 1] = B.was[1]; a[i + 2] = B.was[2]; }
  B.pos.needsUpdate = true;
  B.on = on;
}

export function syncMeal(view, game, dt) {
  const v = view.meal, m = game.meal;
  if (!v || !m) return;
  showBasket(v.fold, !game.feed && !washOut(game));
  if (v.tub) {
    v.tub.visible = !!game.feed;
    const g = game.feed && game.feed.at === 'tub' ? v.tub.userData.open : v.tub.userData.shut;
    if (v.tub.geometry !== g) v.tub.geometry = g;
  }
  if (game.feed) { byHand(v, game, m, dt); return; }
  foodAs(v, v.flat, KIBBLE);
  const kind = game.breakfast === 'puzzle' ? 'puzzle' : 'bowl', dish = kind === 'puzzle' ? v.feeder : v.bowl;
  const other = dish === v.bowl ? v.feeder : v.bowl;
  v.k = ease(v.k, m.down ? 1 : 0, MEAL_RATE, dt);
  v.f = ease(v.f, m.down ? m.left : 0, FOOD_RATE, dt);
  other.visible = false;
  dish.visible = v.k > 0.01;
  const s = 0.4 + 0.6 * v.k;
  dish.scale.setScalar(s);
  dish.position.set(m.x, 0, m.z);
  const F = FOOD[kind], f = v.f * v.k;
  v.food.visible = f > 0.01;
  const r = F.r * s * (0.3 + 0.7 * f);
  v.food.scale.set(r, F.h * s * f, r);
  v.food.position.set(m.x, F.y * s - F.h * s * (1 - f) / 2, m.z);
}
function byHand(v, game, m, dt) {
  const feeder = game.breakfast === 'puzzle' && m.down && m.left > 0 && m.which !== 'dinner';
  v.k = ease(v.k, feeder ? 1 : 0, MEAL_RATE, dt);
  const fill = foodFill(game), to = feeder ? m.left : fill !== null ? fill : m.down ? m.left : 0;
  v.f = feeder !== v.inFeeder ? to : ease(v.f, to, FOOD_RATE, dt);
  v.inFeeder = feeder;
  v.bowl.visible = !feeder;
  v.feeder.visible = feeder && v.k > 0.01;
  let s = 1, x = m.x, y = 0, z = m.z, F = FOOD.bowl, f = v.f;
  if (feeder) {
    s = 0.4 + 0.6 * v.k; F = FOOD.puzzle; f = v.f * v.k;
    v.feeder.scale.setScalar(s);
    v.feeder.position.set(x, 0, z);
  } else {
    const p = foodPlace(game);
    x = p.x; y = p.y; z = p.z;
    v.bowl.scale.setScalar(1);
    v.bowl.position.set(x, y, z);
  }
  foodAs(v, feeder ? v.flat : v.lumpy, feeder ? KIBBLE : BISCUIT);
  v.food.visible = f > 0.01;
  const r = F.r * s * (0.3 + 0.7 * f);
  v.food.scale.set(r, F.h * s * f, r);
  v.food.position.set(x, y + F.y * s - F.h * s * (1 - f) / 2, z);
}
function foodAs(v, geo, colour) {
  if (v.food.geometry !== geo) v.food.geometry = geo;
  if (!v.food.material.color.equals(colour)) v.food.material.color.copy(colour);
}

const COIL_SEG = 24;
function hoseCoil(b, h) {
  if (!h) return null;
  const from = b.stuff.count;
  const pts = [], n = h.turns * COIL_SEG, lift = h.tube + 0.003;
  for (let i = 0; i <= n; i++) {
    const f = i / n, a = f * h.turns * Math.PI * 2, r = h.r * (1 - 0.66 * f);
    pts.push(new THREE.Vector3(h.x + Math.cos(a) * r, lift + 0.6 * h.tube * Math.sin(a * 0.5) ** 2, h.z + Math.sin(a) * r));
  }
  b.stuff.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, h.tube, 6, false), PAL.hose);
  const [rx, rz] = h.reel, out = new THREE.Vector3(h.x + h.r, lift, h.z);
  const run = new THREE.CatmullRomCurve3([out, new THREE.Vector3((out.x + rx) / 2, lift, (out.z + rz) / 2 - 0.1), new THREE.Vector3(rx - 0.1, lift, rz),
    new THREE.Vector3(rx, 0.2, rz)]);
  b.stuff.add(new THREE.TubeGeometry(run, 12, h.tube * 0.9, 6, false), PAL.hose);
  return { from, to: b.stuff.count };
}

const WATER_RATE = 3;
function waterIn(group, data) {
  const b = data.things.find(t => t.id === 'water_bowl');
  if (!b) return null;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.006, 20), new THREE.MeshLambertMaterial({ color: '#4f9fd3' }));
  m.name = 'water'; m.visible = false;
  m.position.set(b.x, b.h + 0.003, b.z);
  group.add(m);
  return { mesh: m, r: b.w / 2 * 0.86, k: -1, home: m.position.clone() };
}
export function syncWater(view, game, dt) {
  const v = view.bowlWater, B = game.waterBowl;
  if (!v || !B) return;
  const W = TUNE.wants, u = game.use, now = B.left / W.bowlHolds, fill = bowlFill(game);
  const to = fill !== null ? now + (1 - now) * fill : u && u.id === 'water' ? now + (1 - now) * Math.min(1, u.t / Math.max(1e-6, u.thing.seconds)) : now;
  if (!B.held) v.mesh.position.copy(v.home);
  v.k = v.k < 0 ? to : ease(v.k, to, WATER_RATE, dt);
  v.mesh.visible = v.k > 0.03;
  const r = v.r * (0.35 + 0.65 * Math.max(0, v.k));
  v.mesh.scale.set(r, 1, r);
}

function jarGlow(group, data) {
  const jar = data.things.find(t => t.id === 'treat_jar');
  if (!jar) return null;
  const G = TUNE.jarGlow, c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d'), grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.45)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: G.colour, transparent: true, opacity: G.base,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sprite.name = 'jarGlow';
  sprite.scale.set(G.size, G.size, 1);
  sprite.position.set(jar.x, UP.treat_jar + jar.h / 2 + G.lift, jar.z);
  group.add(sprite);
  return { sprite, t: 0, k: -1, halo: tex, badge: badgeTexture('🦴'), y: sprite.position.y, on: false };
}
function badgeTexture(icon) {
  const b = document.createElement('canvas'), q = b.getContext('2d');
  b.width = b.height = 128;
  if (q && q.arc) {
    q.beginPath(); q.arc(64, 64, 56, 0, 7); q.fillStyle = TUNE.jarGlow.badge.disc; q.fill(); q.lineWidth = 9; q.strokeStyle = TUNE.jarGlow.badge.rim; q.stroke();
    q.font = '64px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(icon, 64, 69);
  }
  const badge = new THREE.CanvasTexture(b);
  badge.colorSpace = THREE.SRGBColorSpace;
  return badge;
}

export function syncLeadBadge(view, game, pointed = false, busy = false, hers = null) {
  const u = view.leadMark && view.leadMark.userData;
  if (!u || !u.badge) return false;
  const P = game.asPeanut, dog = !!game.parkChaosOn && !!P && !!P.chaos && !!P.chaos.lead, B = TUNE.jarGlow.badge, floor = dog && !!hers && hers.floor;
  const on = (dog ? !!hers : !!game.parkChaosOn && !P && game.leadAt === 'hook' && !!game.day && !game.day.ended && (game.day.walks === 0 || pointed)) && !busy && !view.leaning;
  u.badge.visible = on; u.ring.visible = !on && !dog && !view.leaning;
  const to = floor ? view.group : view.leadMark;
  if (u.badge.parent !== to) { to.add(u.badge); u.badge.position.set(0, 0, 0); }
  if (floor) { u.badge.position.x = hers.x; u.badge.position.z = hers.z; }
  if (on) u.badge.position.y = (floor ? B.lift : TUNE.leadHook.badgeY) + B.bob * Math.sin((view.jarGlow ? view.jarGlow.t : 0) / TUNE.jarGlow.period * 2 * Math.PI);
  return on;
}
export function syncJarGlow(view, game, dt) {
  const v = view.jarGlow;
  if (!v) return;
  const G = TUNE.jarGlow, want = game.pouch > 0 ? 0 : 1;
  v.sprite.visible = !view.leaning;
  v.k = v.k < 0 ? want : ease(v.k, want, G.ease, dt);
  v.t = (v.t + dt) % G.period;
  const on = !!game.parkChaosOn && !game.asPeanut && want === 1, m = v.sprite.material, B = G.badge, wave = Math.sin(v.t / G.period * 2 * Math.PI);
  if (on !== v.on) {
    v.on = on;
    m.map = on ? v.badge : v.halo; m.blending = on ? THREE.NormalBlending : THREE.AdditiveBlending; m.depthTest = !on; m.color.set(on ? '#e6e6e6' : G.colour);
    v.sprite.renderOrder = on ? 20 : 0;
    const s = on ? B.size : G.size;
    v.sprite.scale.set(s, s, 1);
  }
  v.sprite.position.y = on ? v.y + B.lift + B.bob * wave : v.y;
  m.opacity = on ? 1 : G.base + G.empty * v.k + G.pulse * wave;
}

export function syncPlaceBadge(view, at, slot = 'placeBadge') {
  let u = view[slot];
  if (!u) {
    if (!at) return;
    const s = TUNE.jarGlow.badge.size, sprite = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#e6e6e6', transparent: true, depthTest: false, depthWrite: false, fog: false }));
    sprite.name = slot; sprite.scale.set(s, s, 1); sprite.renderOrder = 20;
    view.group.add(sprite);
    u = view[slot] = { sprite, maps: new Map(), icon: '' };
  }
  u.sprite.visible = !!at && !view.leaning;
  if (!u.sprite.visible) return;
  if (u.icon !== at.icon) {
    if (!u.maps.has(at.icon)) u.maps.set(at.icon, badgeTexture(at.icon));
    u.icon = at.icon; u.sprite.material.map = u.maps.get(at.icon); u.sprite.material.needsUpdate = true;
  }
  const B = TUNE.jarGlow.badge;
  u.sprite.position.set(at.x, at.y + B.lift + B.bob * Math.sin((view.jarGlow ? view.jarGlow.t : 0) / TUNE.jarGlow.period * 2 * Math.PI), at.z);
}

const _v = new THREE.Vector3();
function screenX(view, data, id, camera) {
  const room = data.rooms[id], door = !room && data.doors.find(d => d.id === id), thing = !room && !door && data.things.find(t => t.id === id);
  const at = room ? [(room[0] + room[2]) / 2, (room[1] + room[3]) / 2]
    : door ? (door.o === 'h' ? [(door.a + door.b) / 2, door.c] : [door.c, (door.a + door.b) / 2])
      : thing ? [thing.x, thing.z] : null;
  if (!at || !camera) return null;
  view.group.updateWorldMatrix(true, false);
  camera.updateMatrixWorld();
  view.group.localToWorld(_v.set(at[0], 1.2, at[1])).applyMatrix4(camera.matrixWorldInverse);
  if (_v.z >= 0) return null;
  _v.applyMatrix4(camera.projectionMatrix);
  return (_v.x + 1) / 2;
}
