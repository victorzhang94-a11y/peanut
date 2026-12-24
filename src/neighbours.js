import { TUNE } from './tune.js?v=e8f617c';

const E_WALL = { w: 0.2, h: 1.8, end: 5.96 };
const E_DRIVE = [0.8, 3.8];
const E_HOUSE = { from: 4.4, in: 1.5, z0: 1.5, z1: 14 };
const E_BED_X = [0.04, 0.8];
const E_CAR = { x: 2.3, z: 9, colour: 1 };
const E_LETTERBOX = [4.3, 0.4];
const E_SIDE = { z: 13.5, gate: [15, 16] }, E_REEL = 0.9;
const REEL_SIZE = [0.25, 0.26];
const E_BINS = [[4.1, 15.3], [4.1, 15.9]];
const E_TREES = [{ x: 9, z: 1, h: 3.1, canopy: 1.25 }, { x: 14, z: 0.2, h: 3, canopy: 1.2 }, { x: 11, z: 19, h: 4.5, canopy: 1.5 }];
const W_CARPORT = { w: 3.2, z0: 0.5, z1: 7.5, h: 2.4 };
const W_SMALL = { from: 8.2, to: 3.2, z0: 1.5, z1: 12 };
const W_WHITE_IN = 2.8;
const W_SLATS = { h: 1.2, gate: [0, 2.8] };
const W_INSET = 0.5;
const W_CAR = { x: 1.6, z: 4, colour: 3 };
const W_TREES = [{ x: 7.5, z: 0.4, h: 3.2, canopy: 1.15 }, { x: 12, z: 18, h: 5, canopy: 1.8 }];
const W_SHED = { x0: 4, x1: 2.2, z0: 14, z1: 16, h: 2.2 };
const E_TREE_BED = { x: 0.45, z: 15, h: 4.6, canopy: 1.6 };
const BACK_TREES = [{ x: 12.8, z: 18.6, h: 4.2, canopy: 1.3 }];
const POLE_SPACING = 20, POLE_COUNT = 3, POLE_R = 0.12;
const DRAIN_X = { near: [-11, 3, 27], far: [-8, 23] }, DRAIN_OFF = 0.55;
const BEHIND = { house: [1, 19.5, 14, 30], storeys: 2 };
const BACK_WEST = { rect: [-18, 17.5, 1, 31.5], house: [-13.5, 20.5, -2, 28.5],
  trees: [{ x: -0.4, z: 18.8, h: 3.4, canopy: 1, kind: 'shade' }, { x: -15.6, z: 19.3, h: 5, canopy: 1.8, kind: 'gum' }, { x: -8, z: 30.3, h: 4.2, canopy: 1.5, kind: 'shade' }],
  fence: [[-18, 17.5, -1, 17.6], [0.9, 18.2, 1, 19.5], [0.9, 30, 1, 31.5]] };
const BACK_EAST = { rect: [14, 17.5, 33, 31.5], house: [17.5, 20.5, 29.5, 28.5],
  trees: [{ x: 15.4, z: 19, h: 4, canopy: 1.3, kind: 'shade' }, { x: 31.4, z: 23.5, h: 5.2, canopy: 1.9, kind: 'gum' }],
  fence: [[16.08, 17.5, 33, 17.6], [14, 18.2, 14.1, 19.5], [14, 30, 14.1, 31.5]] };
const PERCH = { x: 0.1, z: 0.35, y: 1.8 };

const E_POT = 2.6, S_POT = 1.85, POT_IN = 0.35;
const STAND = 0.7;
const FRONT_BEDS = { east: { in: 0.2, deep: 0.75, gaps: [[2.2, 4.8]] }, small: { in: 0.1, deep: 0.7, gaps: [[1.7, 3.6]] }, white: { in: 0.1, deep: 0.7, gaps: [[2.2, 4.2]] } };

const memo = new WeakMap();
const r2 = v => Math.round(v * 100) / 100;

export const POLE_RADIUS = POLE_R;

export function neighbourLayout(world) {
  if (memo.has(world)) return memo.get(world);
  const [west, east] = world.street.neighbours, [wx0, wz0, wx1] = west, [ex0, ez0, ex1, ez1] = east;
  const col = i => TUNE.cars.colours[i];
  const drive = world.rooms.driveway;
  const smallX0 = r2(wx1 - W_SMALL.from), smallX1 = r2(wx1 - W_SMALL.to), whiteX0 = r2(wx0 + W_WHITE_IN);
  const gate = world.doors.find(d => d.id === 'gate'), kerb = world.street.road[3], far = world.street.road[1];
  const foot = world.street.footpath ? world.street.footpath[1] : kerb + 1, poleZ = r2((kerb + foot) / 2);
  const poleX = r2((gate.b + drive[0]) / 2);
  const poles = Array.from({ length: POLE_COUNT }, (_, k) => [r2(poleX + POLE_SPACING * k), poleZ]);
  const drains = [...DRAIN_X.near.map(x => [x, r2(kerb - DRAIN_OFF)]), ...DRAIN_X.far.map(x => [x, r2(far + DRAIN_OFF)])];
  const L = {
    east: {
      lot: east,
      wall: { rect: [ex0, ez0, r2(ex0 + E_WALL.w), E_WALL.end], h: E_WALL.h },
      drive: [r2(ex0 + E_DRIVE[0]), ez0, r2(ex0 + E_DRIVE[1]), ez1],
      bed: [r2(ex0 + E_BED_X[0]), E_WALL.end, r2(ex0 + E_BED_X[1]), ez1],
      house: [r2(ex0 + E_HOUSE.from), E_HOUSE.z0, r2(ex1 - E_HOUSE.in), E_HOUSE.z1],
      lawn: [r2(ex0 + E_DRIVE[1]), ez0, ex1, E_HOUSE.z0],
      letterbox: [r2(ex0 + E_LETTERBOX[0]), r2(ez0 + E_LETTERBOX[1])],
      bins: E_BINS.map(([x, z]) => [r2(ex0 + x), r2(ez0 + z)]),
      trees: [...E_TREES, E_TREE_BED].map(t => ({ ...t, x: r2(ex0 + t.x), z: r2(ez0 + t.z) })),
      car: { at: [r2(ex0 + E_CAR.x), E_CAR.z], colour: col(E_CAR.colour) },
      side: { x: r2(ex0 + E_DRIVE[1]), z0: E_SIDE.z, z1: ez1, back: r2(ex0 + E_HOUSE.from), gate: [...E_SIDE.gate] },
      reel: E_REEL,
    },
    west: {
      lot: west,
      carport: { rect: [r2(wx1 - W_CARPORT.w), W_CARPORT.z0, wx1, W_CARPORT.z1], h: W_CARPORT.h },
      small: { house: [smallX0, W_SMALL.z0, smallX1, W_SMALL.z1] },
      white: { house: [whiteX0, W_SMALL.z0, smallX0, W_SMALL.z1], drive: [wx0, wz0, whiteX0, W_SMALL.z1] },
      slats: { x0: wx0, x1: smallX0, z: wz0, h: W_SLATS.h, gate: [r2(wx0 + W_SLATS.gate[0]), r2(wx0 + W_SLATS.gate[1])],
        sides: [[wx0, wz0, W_SMALL.z1], [smallX0, wz0, W_SMALL.z0]] },
      run: [r2(wx0 + W_INSET), r2(smallX0 - W_INSET)],
      car: { at: [r2(wx1 - W_CAR.x), W_CAR.z], colour: col(W_CAR.colour) },
      trees: W_TREES.map(t => ({ ...t, x: r2(wx1 - t.x), z: r2(wz0 + t.z) })),
      shed: { rect: [r2(wx1 - W_SHED.x0), W_SHED.z0, r2(wx1 - W_SHED.x1), W_SHED.z1], h: W_SHED.h },
    },
    behind: BEHIND,
    backLots: [['backWest', BACK_WEST], ['backEast', BACK_EAST]].map(([name, l]) => ({ name, rect: [...l.rect], house: [...l.house], storeys: 1,
      trees: l.trees.map(t => ({ ...t })), fence: l.fence.map(r => [...r]) })),
    back: { trees: BACK_TREES.map(t => ({ ...t })) },
    poles, drains,
    mouths: [[drive[0], drive[2]], [r2(wx1 - W_CARPORT.w), wx1], [wx0, whiteX0], [r2(ex0 + E_DRIVE[0]), r2(ex0 + E_DRIVE[1])]],
    perch: [r2(ex0 + PERCH.x), PERCH.y, r2(ez0 + PERCH.z)],
  };
  const Y = TUNE.daily.yards, E = L.east, W = L.west, h = E.house, sm = W.small.house, wh = W.white.house;
  const bed = (hs, f) => [r2(hs[0] + f.in), r2(hs[1] - f.deep), r2(hs[2] - f.in), hs[1]];
  L.yards = {
    east: [[E.drive[2], ez0, r2(ex1 - Y.edge), h[1]], [E.drive[0], ez0, E.drive[2], ez1],
      [E.drive[2], h[1], h[0], E.side.z0], [E.wall.rect[2], ez0, E.drive[0], E.wall.rect[3]]],
    west: [[r2(smallX0 + Y.slat), wz0, r2(wx1 - Y.fence), W.carport.rect[1]], [r2(smallX0 + Y.slat), W.carport.rect[1], smallX1, sm[1]]],
  };
  L.beds = { east: [bed(h, FRONT_BEDS.east)], west: [bed(sm, FRONT_BEDS.small), bed(wh, FRONT_BEDS.white)] };
  L.bedGaps = { east: [FRONT_BEDS.east.gaps.map(g => g.map(v => r2(h[0] + v)))],
    west: [FRONT_BEDS.small.gaps.map(g => g.map(v => r2(sm[0] + v))), FRONT_BEDS.white.gaps.map(g => g.map(v => r2(wh[0] + v)))] };
  L.pots = [{ id: 'potEast', x: r2(h[0] + E_POT), z: r2(h[1] - POT_IN) }, { id: 'potSmall', x: r2(sm[0] + S_POT), z: r2(sm[1] - POT_IN) }];
  const eT = E.trees[0], wT = W.trees[0];
  L.spots = [{ id: 'yard-letterbox', kind: 'letterbox', x: E.letterbox[0], z: r2(E.letterbox[1] + STAND), where: 'yard' },
    { id: 'yard-treeE', kind: 'tree', x: eT.x, z: r2(eT.z + STAND), where: 'yard' },
    { id: 'yard-treeW', kind: 'tree', x: wT.x, z: r2(wT.z + STAND), where: 'yard' }];
  const inY = t => [...L.yards.east, ...L.yards.west].some(y => t.x > y[0] && t.x < y[2] && t.z > y[1] && t.z < y[3]), tr = TUNE.daily.yards.trunk;
  L.trunks = [...E.trees, ...W.trees].filter(inY).map(t => [r2(t.x - tr), r2(t.z - tr), r2(t.x + tr), r2(t.z + tr)]);
  L.solids = [...cut(east, L.yards.east), ...cut(west, L.yards.west)];
  const R = REEL_SIZE;
  L.fixtures = [[r2(h[0] - R[1]), r2(h[1] + E.reel - R[0]), h[0], r2(h[1] + E.reel + R[0])]];
  memo.set(world, L);
  return L;
}

function cut(lot, holes) {
  const xs = [...new Set([lot[0], lot[2], ...holes.flatMap(r => [r[0], r[2]])])].sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1];
    const cover = holes.filter(r => r[0] < b && r[2] > a).sort((p, q) => p[1] - q[1]);
    let z = lot[1];
    for (const r of cover) { if (r[1] > z) out.push([a, z, b, r[1]]); z = Math.max(z, r[3]); }
    if (z < lot[3]) out.push([a, z, b, lot[3]]);
  }
  return out;
}

export const lotSolids = world => neighbourLayout(world).solids;
