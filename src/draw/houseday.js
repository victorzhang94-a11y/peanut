import { TUNE } from '../tune.js?v=dc17f8a';

const C = {
  plate: '#f4f2ec', bowl: '#e6d6b4', mug: '#3f7fb8', pan: '#8d9399', handle: '#2b2c2e', food: '#b98b4e', rack: '#c9ccce',
  sheet: '#f2efe8', doona: '#4d6b8e', fold: '#6683a4', pillow: '#f6f4ef',
  clothes: ['#3d4e6a', '#e3b7bd', '#6f9fd8', '#f1efe8', '#9aa86a'], folded: ['#6f9fd8', '#e9a23b', '#f1efe8', '#e3b7bd'],
  you: '#30363f', them: '#e9e5dc', sole: '#f6f5f1', letter: ['#f7f5ef', '#e8dcc0', '#cfe0ef', '#f2f0ea', '#e9d7a8'],
};
const KINDS = ['bowl', 'mug', 'plate', 'pan'];

export function houseSig(L) {
  if (!L) return 0;
  let h = 7;
  for (const k of L.sink) h = (h * 31 + 1 + KINDS.indexOf(k)) % 1e9;
  h = (h * 31 + 97) % 1e9;
  for (const k of L.rack) h = (h * 31 + 1 + KINDS.indexOf(k)) % 1e9;
  h = (h * 31 + (L.bed === 'made' ? 2 : L.bed === 'unmade' ? 1 : 0)) % 1e9;
  h = (h * 31 + L.basket * 3 + (L.folded ? 1 : 0)) % 1e9;
  h = (h * 31 + (L.shoes.you ? 1 : 0) + (L.shoes.them ? 2 : 0) + L.mail * 4) % 1e9;
  return h;
}

export function houseLooks(B, L, kit, ranges) {
  if (!L) return;
  const K = TUNE.houseDay.look, k = K.k, big = { ...kit, at: (x, y, z, rx, ry, rz, sx, sy, sz) => kit.at(x, y, z, rx, ry, rz, sx * k, sy * k, sz * k), k }, mark = (id, from) => ranges.set('house:' + id, [from, B.n]);
  let f = B.n; sink(B, L.sink, K.sink, big); mark('sink', f);
  f = B.n; rack(B, L.rack, K.rack, big); mark('rack', f);
  f = B.n; if (L.bed === 'unmade') unmade(B, K.bed, kit); mark('bed', f);
  f = B.n; if (L.folded) folded(B, K.folded, kit); mark('folded', f);
  f = B.n; basket(B, L.basket, K.basket, kit); mark('basket', f);
  f = B.n;
  if (L.shoes.you) pair(B, K.shoes[0], C.you, kit);
  if (L.shoes.them) pair(B, K.shoes[1], C.them, kit);
  mark('shoes', f);
  f = B.n; mail(B, L.mail, K.mail, big); mark('mail', f);
}

function dish(B, k, x, y, z, tilt, yaw, dirty, { at, S, col, k: m = 1 }) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  if (k === 'plate') {
    at(x, y + 0.008 * m, z, tilt, yaw, 0, 0.11, 0.016, 0.11); B.put(S.bowl, col(C.plate));
    if (dirty) { at(x + 0.02 * m, y + (0.018 + Math.abs(tilt) * 0.02) * m, z, tilt, yaw, 0, 0.05, 0.006, 0.035); B.put(S.blob, col(C.food)); }
  } else if (k === 'bowl') {
    at(x, y + 0.025 * m, z, tilt, yaw, 0, 0.075, 0.05, 0.075); B.put(S.bowl, col(C.bowl));
    if (dirty) { at(x, y + 0.051 * m, z, tilt, yaw, 0, 0.05, 0.004, 0.05); B.put(S.disc, col(C.food)); }
  } else if (k === 'mug') {
    at(x, y + 0.045 * m, z, tilt, yaw, 0, 0.042, 0.09, 0.042); B.put(S.bowl, col(C.mug));
    at(x + 0.05 * m * c, y + 0.045 * m, z - 0.05 * m * s, tilt, yaw, 0, 0.02, 0.05, 0.012); B.put(S.box, col(C.mug));
  } else {
    at(x, y + 0.025 * m, z, tilt, yaw, 0, 0.12, 0.05, 0.12); B.put(S.bowl, col(C.pan));
    at(x + 0.19 * m * c, y + 0.045 * m, z - 0.19 * m * s, 0, yaw, 0, 0.16, 0.02, 0.03); B.put(S.box, col(C.handle));
    if (dirty) { at(x, y + 0.051 * m, z, 0, yaw, 0, 0.09, 0.004, 0.09); B.put(S.disc, col(C.food)); }
  }
}

function sink(B, list, K, kit) {
  list.forEach((k, i) => {
    const [dx, dz, tilt] = K.slots[i % K.slots.length];
    dish(B, k, K.at[0] + dx, K.at[1] + i * K.stack, K.at[2] + dz, tilt, i * 1.3, true, kit);
  });
}
function rack(B, list, K, kit) {
  if (!list.length) return;
  const { at, S, col } = kit, m = kit.k || 1, [x, y, z] = K.at, [w, d] = [K.size[0] / m, K.size[1] / m];
  at(x, y + 0.006 * m, z, 0, 0, 0, w, 0.012, d); B.put(S.box, col(C.rack));
  for (const u of [-1, 1]) { at(x + u * (w / 2 - 0.01) * m, y + 0.05 * m, z, 0, 0, 0, 0.01, 0.09, d); B.put(S.box, col(C.rack)); }
  list.forEach((k, i) => {
    const u = x + (-w / 2 + 0.05 + (i % 4) * ((w - 0.1) / 3)) * m, v = z + (i >= 4 ? 0.05 : -0.03) * m;
    if (k === 'plate') { at(u, y + 0.12 * m, v, Math.PI / 2, Math.PI / 2, 0, 0.11, 0.016, 0.11); B.put(S.bowl, col(C.plate)); }
    else if (k === 'pan') { at(u, y + 0.13 * m, v, Math.PI / 2, Math.PI / 2, 0, 0.12, 0.05, 0.12); B.put(S.bowl, col(C.pan)); }
    else dish(B, k, u, y + 0.012 * m, v, Math.PI, 0, false, kit);
  });
}
function unmade(B, K, { at, S, col }) {
  const [x, z] = K.at, y = K.top;
  at(x + K.sheet[0], y + 0.004, z + K.sheet[1], 0, 0, 0, K.sheet[2], 0.012, K.sheet[3]); B.put(S.box, col(C.sheet));
  at(x + K.ridge[0], y + 0.04, z + K.ridge[1], 0, 0.08, 0, K.ridge[2] / 2, 0.06, 0.12); B.put(S.puff, col(C.fold));
  K.heap.forEach(([dx, dz, rx, ry, rz], i) => { at(x + dx, y + ry * 0.6, z + dz, 0, i * 0.7, 0, rx, ry, rz); B.put(S.puff, col(C.doona)); });
  at(x + K.pillow[0], y + 0.06, z + K.pillow[1], 0.15, K.pillow[2], 0, 0.24, 0.06, 0.14); B.put(S.puff, col(C.pillow));
}
function folded(B, K, { at, S, col }) {
  C.folded.forEach((c, i) => { at(K.at[0], K.at[1] + 0.02 + i * 0.04, K.at[2], 0, (i % 2) * 0.08 - 0.04, 0, K.size[0], 0.04, K.size[1]); B.put(S.box, col(c)); });
}
function basket(B, n, K, { at, S, col }) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = i ? 0.07 : 0;
    at(K.at[0] + Math.cos(a) * r, K.at[1] + 0.03 + i * 0.03, K.at[2] + Math.sin(a) * r, 0.2 * (i % 2), a, 0, 0.13, 0.05, 0.1);
    B.put(S.puff, col(C.clothes[i % C.clothes.length]));
  }
}
function pair(B, [x, z, yaw], c, { at, S, col }) {
  const cx = Math.cos(yaw), sz = Math.sin(yaw);
  for (const s of [-1, 1]) {
    const px = x + s * 0.06 * cx, pz = z - s * 0.06 * sz;
    at(px, 0.012, pz, 0, yaw, 0, 0.09, 0.022, 0.26); B.put(S.box, col(C.sole));
    at(px, 0.045, pz + 0.02 * Math.cos(yaw), 0, yaw, 0, 0.045, 0.04, 0.11); B.put(S.puff, col(c));
  }
}
function mail(B, n, K, kit) {
  const { at, S, col } = kit;
  for (let i = 0; i < n; i++) {
    at(K.at[0] + (i % 2) * 0.02, K.at[1] + (0.003 + i * 0.005) * (kit.k || 1), K.at[2] - (i % 3) * 0.015, 0, (i * 0.37) % 0.6 - 0.3, 0, 0.16, 0.004, 0.11);
    B.put(S.box, col(C.letter[i % C.letter.length]));
  }
}
