import { bins, BIN_LIDS } from './details.js?v=49f6089';
import { neighbourLayout } from '../neighbours.js?v=49f6089';
import { dateRand } from '../parkwalk.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

const HOUSES = ['east', 'small', 'white'];

function draws(date) {
  const r = dateRand(date, 'streetbins'), T = TUNE.streetBins;
  const green = r() < T.green, houses = HOUSES.map(house => ({ house, out: r() < T.odds, turn: (r() * 2 - 1) * T.turn }));
  return { green, houses };
}
export const binDay = game => !!(game.daily && game.daily.twist === 'bin');

export function streetBins(game) {
  const T = TUNE.streetBins, lay = neighbourLayout(game.world), kerb = game.world.street.road[3], home = lay.east.bins[0];
  const atHome = { house: 'east', x: home[0], z: home[1], rot: -Math.PI / 2, kerb: false };
  if (!binDay(game)) return [atHome];
  const out = [];
  for (const h of draws(game.daily.date).houses) {
    const A = T.at[h.house];
    if (h.out) out.push({ house: h.house, x: A.x, z: kerb + (A.side ? T.inSide : T.in), rot: h.turn + (A.side ? -Math.PI / 2 : 0), kerb: true });
    else if (h.house === 'east') out.push(atHome);
  }
  return out;
}


const SLOTS = 3;
const FOLD = [0, -1, 0];

export function addStreetBins(stuff, home = null) {
  const parts = { home, yellow: [], green: [] };
  for (const [kind, lid] of [['yellow', BIN_LIDS.yellow], ['green', BIN_LIDS.green]]) {
    for (let k = 0; k < SLOTS; k++) {
      const start = stuff.count;
      bins(stuff, 0, 0, 0, lid);
      parts[kind].push({ start, n: stuff.count - start });
    }
  }
  return parts;
}

export function streetBinsOf(mesh, parts, world) {
  const pos = mesh.geometry.attributes.position, nrm = mesh.geometry.attributes.normal;
  const piece = ({ start, n }) => ({ start, n, rest: pos.array.slice(start * 3, (start + n) * 3), nrm: nrm.array.slice(start * 3, (start + n) * 3), on: true });
  const sb = { mesh, pos, nrmAttr: nrm, home: parts.home ? piece(parts.home) : null, yellow: parts.yellow.map(piece), green: parts.green.map(piece), placed: [] };
  placeStreetBins(sb, { world, daily: null });
  return sb;
}

function place(sb, p, on, x = 0, z = 0, a = 0) {
  const P = sb.pos.array, N = sb.nrmAttr.array, R = p.rest, M = p.nrm, o = p.start * 3, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < R.length; i += 3) {
    if (!on) { P[o + i] = FOLD[0]; P[o + i + 1] = FOLD[1]; P[o + i + 2] = FOLD[2]; continue; }
    P[o + i] = x + R[i] * c + R[i + 2] * s; P[o + i + 1] = R[i + 1]; P[o + i + 2] = z - R[i] * s + R[i + 2] * c;
    N[o + i] = M[i] * c + M[i + 2] * s; N[o + i + 1] = M[i + 1]; N[o + i + 2] = -M[i] * s + M[i + 2] * c;
  }
  p.on = on;
}

export function placeStreetBins(sb, game) {
  if (!sb) return;
  const at = streetBins(game), green = binDay(game) && draws(game.daily.date).green;
  const use = { yellow: 0, green: 0 }, placed = [];
  let home = false;
  for (const p of at) {
    if (!p.kerb) {
      if (!sb.home) continue;
      place(sb, sb.home, true);
      home = true;
      placed.push({ ...p, kind: 'home' });
      continue;
    }
    const kind = green ? 'green' : 'yellow', piece = sb[kind][use[kind]++];
    if (!piece) continue;
    place(sb, piece, true, p.x, p.z, p.rot);
    placed.push({ ...p, kind });
  }
  if (sb.home && !home) place(sb, sb.home, false);
  for (const kind of ['yellow', 'green']) for (let i = use[kind]; i < sb[kind].length; i++) place(sb, sb[kind][i], false);
  sb.placed = placed;
  for (const attr of [sb.pos, sb.nrmAttr]) attr.needsUpdate = true;
}
