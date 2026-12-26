import { TUNE } from './tune.js?v=0da81a3';

const F = TUNE.farStreet, [X0, Z0, X1, Z1] = F.rect;
const r2 = v => Math.round(v * 100) / 100;
const sq = (x, z, r) => [r2(x - r), r2(z - r), r2(x + r), r2(z + r)];
const WAY = 5.33;

function layout() {
  const [rz0, rz1] = F.road, [fz0, fz1] = F.foot, verge = [rz0, fz1], H = F.hedge;
  const hedges = [], cuts = [...H.at.map(x => [x - H.gap / 2, x + H.gap / 2]), [WAY - H.path, WAY + H.path]].sort((a, b) => a[0] - b[0]);
  let from = X0 + 0.34;
  for (const [a, b] of [...cuts, [X1 - 0.16, 0]]) { hedges.push([r2(from), H.z[0], r2(a), H.z[1]]); from = b; }
  const stumps = [], S = F.stumps;
  for (let x = WAY + S.path; x < F.end - 0.5; x += S.every) stumps.push([r2(x), S.z]);
  for (let x = WAY - S.path; x > X0 + 0.9; x -= S.every) stumps.push([r2(x), S.z]);
  const lots = F.lots.map((l, i) => ({ n: i + 1, x: l.x, house: [l.house[0], r2(l.front - F.deep), l.house[1], l.front], front: l.front, door: { x: l.door, z: l.front }, back: r2(l.front - F.back) }));
  const [one, two, three, four] = lots, line = fz0 - 0.3;
  const t = 0.1, wall = (x, a, b) => [r2(x - t / 2), Math.min(a, b), r2(x + t / 2), Math.max(a, b)];
  const [g0, g1] = F.gate, fz = r2(line);
  const fences = [
    { kind: 'picket', h: 0.95, rect: wall(one.x[0], line, two.back + 0.07) }, { kind: 'paling', h: 1.55, rect: wall(two.x[0], line, three.back + 0.07) },
    { kind: 'mesh', h: 1.7, rect: wall(three.x[0], line, three.back + 0.07) }, { kind: 'paling', h: 1.55, rect: wall(four.x[0] + 0.05, line, four.back + 0.07) },
    { kind: 'picket', h: 0.95, rect: wall(one.x[1] - 0.06, line, one.back + 0.07) },
    ...lots.flatMap(l => [...(l.n === 3 ? [] : [[l.x[0] + 0.07, l.house[0]]]), [l.house[2], l.x[1] - 0.07]].map(([a, b]) => ({ kind: 'paling', h: l.n === 3 ? 1.75 : 1.6, rect: [r2(a), r2(l.back - t / 2), r2(b), r2(l.back + t / 2)] }))),
    { kind: 'gappy', h: 1.15, rect: [three.x[0], r2(fz - t / 2), g0, r2(fz + t / 2)] }, { kind: 'gappy', h: 1.15, rect: [g1, r2(fz - t / 2), three.x[1], r2(fz + t / 2)] },
    { kind: 'gate', h: 1.1, rect: [r2(g1 + 0.02), r2(fz - 0.29), r2(g1 + g1 - g0 + 0.02), r2(fz - t / 2)] },
  ];
  const Q = F.lane, [lz0, lz1] = Q.z, lx = three.x[0] + 0.05, wide = Q.x[0];
  fences.push({ kind: 'paling', h: 1.7, rect: [r2(lx + 0.02), r2(lz0 - t / 2), Q.gate[0], r2(lz0 + t / 2)] }, { kind: 'paling', h: 1.7, rect: [Q.gate[1], r2(lz0 - t / 2), Q.x[1], r2(lz0 + t / 2)] }, { kind: 'paling', h: 1.9, rect: [r2(three.x[0] - t / 2), r2(lz1 - 0.05), r2(three.x[0] + t / 2), r2(three.back + 0.07)] });
  const lane = { x: Q.x, z: Q.z, gate: Q.gate, door: { x: Q.door, z: lz1 }, room: Q.room, end: [three.x[0], Z0, Q.x[1], lz1],
    pallets: [lx, r2(lz0 - 1.5), wide, r2(lz0 - 0.12)], fridges: [0, 1, 2].map(i => [lx, r2(lz0 - 2.32 - 0.68 * i), wide, r2(lz0 - 1.7 - 0.68 * i)]), doors: [lx, r2(lz0 - 5.75), wide - 0.05, r2(lz0 - 3.75)], phone: [lx, r2(lz0 - 6.72), wide + 0.03, r2(lz0 - 5.85)] };
  const f1 = one.front, pots = [[19.2, f1 + 0.5, 1.1], [19.9, f1 + 0.62, 0.8], [20.55, f1 + 0.48, 1.25], [21.3, f1 + 0.6, 0.9], [22, f1 + 0.5, 1], [22.7, f1 + 0.6, 1.3], [23.5, f1 + 0.52, 0.85],
    [27.3, f1 + 0.75, 1.15], [18.3, -63.9, 0.9], [18.35, -63.1, 1.15], [18.25, -62.2, 0.8], [18.4, -61.3, 1], [18.3, -60.4, 1.2], [26.7, -59.5, 1], [24.1, -59.3, 1.1]];
  const chair = { x: 20.6, z: -63.1, rect: [20.3, -63.4, 20.9, -62.8] };
  const bins = [[26.2, f1 + 0.4], [16.4, two.front + 0.4], [-7.25, four.front + 0.4]];
  const cars = F.cars.map(([kind, colour, x, len, wide], i) => {
    const z = r2(rz0 + 0.2 + wide / 2);
    return { id: 'far-car-' + i, kind, colour, side: 'right', x, z, nose: i ? 1 : -1, nosed: true, len, wide, rect: [r2(x - len / 2), r2(z - wide / 2), r2(x + len / 2), r2(z + wide / 2)], at: [r2(x + (i ? -1 : 1) * len * 0.31), r2(rz0 - 0.2)] };
  });
  const wreck = { id: 'far-wreck', kind: 'van', colour: '#c3bda9', side: 'front', x: 5.75, z: -63.7, nose: 1, nosed: true, len: 4.1, wide: 1.7, up: 0.2, rect: [4.9, -65.75, 6.6, -61.65] };
  const couch = [4.5, -60.75, 6.6, -59.85], goods = [-6.15, -61.3, -5.05, -58.95], row = { z: -56.35, rect: [-6.45, -56.68, -2.45, -56.02], bins: [[-6.15, '14'], [-5.47, '7'], [-4.79, '23'], [-4.11, '9A'], [-3.43, '31'], [-2.75, '88']] };
  const mess = { tyres: [-6.22, -65.66, -5.64, -64.88], engine: [5.92, -61.42, 6.72, -60.86], crates: [4.02, -67.08, 4.46, -66.62], trolley: [5.05, -56.75, 6.2, -56.08], tramp: [-1.92, -57.02, -0.58, -55.72] };
  const junk = [{ kind: 'washer', rect: [-6.05, -62.3, -5.35, -61.6] }, { kind: 'bike', rect: [-6, -64.6, -5.5, -63.2] }, { kind: 'mower', rect: [-6.05, -62.98, -5.6, -62.58] }, { kind: 'drum', rect: [5.05, -61.3, 5.75, -60.8] }];
  const f4 = four.front, scaffold = { rect: [-16.5, f4 + 0.15, -11.9, f4 + 1.15], posts: [-16.4, -14.2, -12].flatMap(x => [[x, r2(f4 + 0.25)], [x, r2(f4 + 1.05)]]), h: 4.4 };
  const sand = { rect: [-12.4, -62.2, -9.4, -59.7], mound: [-11.5, -61.4, 0.55] };
  const tiles = [-7.9, -62.5, -7, -61.8], bath = [-16.4, -61.1, -14.8, -60.35], timber = [-16.6, -63.5, -14.4, -62.8];
  const trees = [[15.9, -62.4, 0.13, 3.9, 1.7, 'shade'], [8.9, -56.4, 0.12, 3.4, 1.5, 'gum'], [26, -60.9, 0.11, 2.6, 1.3, 'shade'], [16, -56.4, 0.12, 3.8, 1.6, 'gum'], [-15.4, -56.4, 0.12, 3.6, 1.5, 'gum']]
    .map(([x, z, trunk, h, canopy, kind]) => ({ x, z, trunk, h, canopy, kind }));
  const spot = (id, kind, x, z, extra) => ({ id: 'far-' + id, kind, x: r2(x), z: r2(z), where: 'far', ...extra });
  const spots = [spot('couch', 'bench', 4.2, -60.25, { say: 'couch' }), spot('bins1', 'bin', 26.5, f1 + 1.1), spot('bins2', 'bin', 16.7, two.front + 1.1), spot('bins3', 'bin', -2.15, -56.35), spot('bins4', 'bin', -6.95, four.front + 1.1),
    spot('goods', 'post', -4.75, -60.1), spot('brick', 'post', 4.6, -62.7), spot('gate', 'post', 4.35, -58.15), spot('fence', 'post', -4.6, -58.2), spot('pile', 'post', -13.9, -62.3), spot('tiles', 'post', -7.45, -61.35), spot('pots', 'post', 18.95, -62.6),
    spot('lane', 'post', -4.9, -67.4, { say: 'lane' }), spot('fridges', 'post', -5.3, -69.9), spot('phone', 'post', -5.3, -72.6), spot('stump', 'post', r2(stumps[2][0] + 0.45), S.z), spot('tree', 'tree', 16.5, -56.1), ...cars.map((c, i) => spot('car' + i, 'post', ...c.at))];
  const fronts = lots.map(l => [l.door.x, r2(l.front + (l.n === 3 ? 1.75 : 0.7))]);
  return { road: [r2(X0 + 0.03), rz0, F.end, rz1], foot: [X0, fz0, F.end, fz1], verge: [X0, verge[1], F.bay[0], verge[0]], hedges, stumps, stumpR: TUNE.parkEdges.stump.r, rail: [F.end, fz0, r2(F.end + 0.12), Z1],
    board: [r2(X0 + 0.02), fz0, r2(X0 + 0.22), rz0], boom: [r2(X0 + 0.05), rz0, r2(X0 + 0.19), rz1], bay: [F.bay[0], F.bay[1], F.end, rz0], kerb: [r2(X0 + 0.025), rz1, r2(X0 + 0.325), Z1 + 0.6], lots, fences, pots, chair, bins, cars, wreck, couch, goods, row, mess, lane, junk, scaffold, sand, tiles, bath, timber, trees, spots, fronts, yard: F.yard };
}

export const FAR = layout();


const L = FAR, pair = ([x, z]) => [r2(x - 0.27), r2(z - 0.31), r2(x + 0.87), r2(z + 0.31)];
const closed = [...L.lots.map(l => [l.n === 3 ? L.lane.x[1] : l.x[0], Z0, l.x[1], l.back]), L.lane.end], houses = L.lots.map(l => l.house);
export const VERANDAH = { deep: 1.35, posts: [-3.75, -1.5, 1.9, 6] };
const posts = VERANDAH.posts.map(x => sq(x, L.lots[2].front + VERANDAH.deep - 0.1, 0.07));
const barriers = [L.rail, L.board, L.boom, L.kerb], [mx, mz, mr] = L.sand.mound;

function open(st) {
  const kept = st.edges.filter(e => !(e.kind === 'hedge' && e.rect[1] <= Z1 + 0.1 && e.rect[3] - e.rect[1] < 1 && e.rect[2] - e.rect[0] > 20));
  const road = st.open && [st.open.road[0], F.road[1], st.open.road[2], st.open.road[3]];
  return { ...st, edges: [...kept, ...L.hedges.map(rect => ({ kind: 'hedge', rect }))], farstreet: [X0, F.foot[0], F.end, F.road[1]], ...(st.open ? { open: { ...st.open, road } } : {}) };
}

export const FARSTREET = {
  id: 'farstreet', rect: F.rect, place: 'farstreet', roam: true, look: F.look, open,
  solids: [...closed, ...houses, ...barriers, ...L.fences.map(f => f.rect), ...L.stumps.map(([x, z]) => sq(x, z, L.stumpR)), ...L.cars.map(c => c.rect), L.wreck.rect, L.couch, L.goods, L.row.rect, ...Object.values(L.mess), L.lane.pallets, ...L.lane.fridges, L.lane.doors, L.lane.phone, ...L.junk.map(j => j.rect),
    ...L.pots.map(([x, z, s]) => sq(x, z, 0.2 * s)), L.chair.rect, ...L.bins.map(pair), ...L.scaffold.posts.map(([x, z]) => sq(x, z, 0.06)), sq(mx, mz, mr), L.tiles, L.bath, L.timber, ...posts,
    ...L.trees.map(t => sq(t.x, t.z, t.trunk)), sq(12.2, -59.1, 0.12), sq(24.9, -59.1, 0.12), sq(1.95, -58.42, 0.1)],
  letterboxes: [[24.9, -59.1], [12.2, -59.1], [1.95, -58.42]],
  walls: houses,
  catches: [...closed, ...houses, L.rail, L.board, L.boom, ...L.fences.map(f => f.rect)],
  ground: [
    { kind: 'aggregate', rect: L.road, y: -0.03, tint: '#6f7680', scale: 1.6 },
    { kind: 'aggregate', rect: L.bay, y: -0.03, tint: '#6f7680', scale: 1.6 },
    { kind: 'aggregate', rect: [X0 - 13, F.road[0], r2(X0 + 0.03), F.road[1]], y: -0.03, tint: '#6f7680', scale: 1.6 }, { kind: 'aggregate', rect: [X0 - 13, F.foot[0], X0, F.foot[1]], y: -0.03, tint: '#efece4', scale: 1 },
    { kind: 'aggregate', rect: [X0, F.foot[0], F.end, F.foot[1]], y: -0.03, tint: '#efece4', scale: 1 },
    { kind: 'dry', rect: [L.lots[3].x[0], L.lots[3].back - 0.2, L.lots[3].x[1], F.foot[0]], y: -0.04, tint: '#bdb48c', scale: 2.2 },
    ...L.lots.map(l => ({ kind: 'dry', rect: [l.x[0], Z0, l.x[1], l.back - 0.2], y: -0.04, tint: '#b4c98a' })), ...[[L.lots[0].x[1], Z0, X1, F.foot[0]], [F.end, F.foot[0], X1, F.road[1]], [X1, Z0 - 7, X1 + 13, -53], [X0 - 19, Z0 - 7, X0, F.road[0]], [X0, Z0 - 7, X1, Z0]].map(rect => ({ kind: 'dry', rect, y: -0.041, tint: '#b4c98a' })),
    { kind: 'aggregate', rect: [24.85, L.lots[0].front, 25.95, F.foot[0]], y: -0.03, tint: '#e3cdb4', scale: 1 }, { kind: 'aggregate', rect: [9.35, L.lots[1].front, 10.45, F.foot[0]], y: -0.03, tint: '#e6e4de', scale: 1 },
    { kind: 'aggregate', rect: [L.lots[2].x[0], L.lane.z[1], L.lane.x[1], L.lane.z[0] + 0.9], y: -0.03, tint: '#7f7a70', scale: 1.1 },
    { kind: 'aggregate', rect: [4.3, L.lots[2].front, 7.05, F.foot[0]], y: -0.03, tint: '#b8b2a4', scale: 1.2 }, { kind: 'aggregate', rect: [-10.2, L.lots[3].front, -7.3, L.lots[3].front + 2.4], y: -0.03, tint: '#cfcdc6', scale: 1.2 },
  ],
  spots: L.spots, toilet: [L.verge],
  wrecks: [
    { id: 'farSand', what: 'sand', place: 'street', x: -10.6, z: -60.5, rect: L.sand.rect },
    { id: 'farBath', what: 'water', place: 'street', x: (L.bath[0] + L.bath[2]) / 2, z: (L.bath[1] + L.bath[3]) / 2, rect: L.bath, lap: true },
    { id: 'farTiles', what: 'tiles', place: 'street', x: (L.tiles[0] + L.tiles[2]) / 2, z: (L.tiles[1] + L.tiles[3]) / 2, rect: L.tiles },
  ],
  map: [[[X0, F.mulch, X1, Z1], '#8a5a3e'], [[X0, F.road[1], X1, F.mulch], '#8cc35e'], [[X0, F.foot[0], F.end, F.road[1]], '#a9b97a'], [[X0, F.road[0], F.end, F.road[1]], '#5c6066'], [L.bay, '#5c6066'], [[X0, F.foot[0], F.end, F.foot[1]], '#e3dfd5'],
    [[F.end, F.rect[1], X1 + 2, Z1], '#5d8a4a'], ...L.lots.map(l => [[l.x[0], Z0, l.x[1], F.foot[0]], ['#a9b97a', '#9cc26a', '#bfb184', '#c4b28e'][l.n - 1]]), ...L.lots.map(l => [l.house, ['#a9c0c4', '#d9cba6', '#cfa27f', '#b9b7b2'][l.n - 1]]),
    ...L.fences.map(f => [f.rect, '#f3f2ee']), [L.sand.rect, '#efe0b4'], [L.wreck.rect, L.wreck.colour], [L.couch, '#a8583f'], ...L.cars.map(c => [c.rect, c.colour]), [L.board, '#c8402f'], [L.rail, '#f3f2ee']],
  mapRect: [X0, -70.5, X1, -44],
};

export function lapAt(x, z) {
  const b = FAR.bath, px = Math.min(b[2] - 0.2, Math.max(b[0] + 0.2, x)), pz = Math.min(b[3] - 0.1, Math.max(b[1] + 0.1, z));
  return Math.hypot(px - x, pz - z) <= TUNE.parkwalk.tap.reach + 1e-9 ? [px, pz] : null;
}
