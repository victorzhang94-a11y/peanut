import * as THREE from 'three';
import { Batch, box, blob, post } from './batch.js?v=0da81a3';

const made = new Map();
const once = (key, make) => () => { let g = made.get(key); if (!g) { const b = new Batch(); make(b); made.set(key, g = b.geometry()); } return g; };
const cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n);
const mango = (b, x, y, z, a = 0) => b.add(blob(0, 0, 0, 0.055, 0.05, 0.075, 1).rotateY(a).translate(x, y, z), ['#f2a51d', '#ee8b2c', '#e8b52e'][Math.abs(Math.round(x * 40 + z * 23)) % 3]);

export const DODGY_LOOKS = {
  mango: once('mango', b => mango(b, 0, 0.05, 0)),
  oneShoe: once('oneShoe', b => { b.add(box(-0.05, 0, -0.14, 0.05, 0.03, 0.15), '#f4f1e8').add(box(-0.045, 0.03, -0.135, 0.045, 0.12, 0.0), '#d8402f').add(box(-0.043, 0.03, 0, 0.043, 0.075, 0.14), '#d8402f').add(box(-0.02, 0.075, 0.0, 0.02, 0.085, 0.09), '#ffffff'); }),
  telly: once('telly', b => {
    b.add(box(-0.3, 0.05, -0.18, 0.3, 0.5, 0.14), '#4a4038').add(box(-0.26, 0.1, 0.139, 0.12, 0.46, 0.152), '#26313a').add(box(0.15, 0.1, 0.139, 0.27, 0.46, 0.15), '#8a7a62');
    for (const y of [0.38, 0.27]) b.add(cyl(0.028, 0.028, 0.03).rotateX(Math.PI / 2).translate(0.21, y, 0.16), '#d9cfb4');
    for (const x of [-0.24, 0.24]) b.add(box(x - 0.03, 0, -0.12, x + 0.03, 0.05, 0.1), '#2b2622');
    for (const s of [-1, 1]) b.add(cyl(0.007, 0.007, 0.42, 5).translate(0, 0.21, 0).rotateZ(s * -0.5).translate(s * 0.02, 0.5, -0.04), '#b9bfc2');
  }),
  gnome: once('gnome', b => {
    b.add(cyl(0.09, 0.12, 0.2).translate(0, 0.14, 0), '#3f6fae').add(blob(0, 0.3, 0, 0.075, 0.075, 0.075, 1), '#e6b48f').add(blob(0, 0.25, 0.05, 0.07, 0.09, 0.05, 1), '#f3f1ea')
      .add(new THREE.ConeGeometry(0.085, 0.24, 10).translate(0, 0.45, 0), '#c8402f').add(box(-0.09, 0, -0.03, -0.01, 0.06, 0.1), '#4a3a2c').add(box(0.01, 0, -0.03, 0.09, 0.06, 0.1), '#4a3a2c')
      .add(cyl(0.1, 0.1, 0.03).translate(0, 0.14, 0), '#2b2622');
  }),
  fish: once('fish', b => {
    b.add(box(-0.3, 0, -0.03, 0.3, 0.3, 0.0), '#7a5130').add(box(-0.27, 0.03, 0, 0.27, 0.27, 0.008), '#8f6440').add(blob(0, 0.15, 0.04, 0.19, 0.07, 0.045, 1), '#6f9a5a').add(blob(0.02, 0.135, 0.055, 0.15, 0.04, 0.04, 1), '#d9d2a4')
      .add(new THREE.ConeGeometry(0.075, 0.12, 4).rotateZ(-Math.PI / 2).translate(-0.22, 0.15, 0.04), '#5d8a4a').add(box(0.12, 0.17, 0.075, 0.145, 0.195, 0.09), '#1c1c1e').add(new THREE.ConeGeometry(0.05, 0.08, 4).translate(0, 0.23, 0.04), '#5d8a4a');
  }),
  part: once('part', b => { b.add(cyl(0.09, 0.09, 0.035, 12).translate(0, 0.02, 0), '#8f979b').add(cyl(0.035, 0.035, 0.09, 8).translate(0, 0.05, 0), '#c9cdd1'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.add(box(-0.018, 0, -0.018, 0.018, 0.034, 0.018).translate(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1), '#7a8286'); } }),
  hat: once('hat', b => { b.add(cyl(0.12, 0.105, 0.07, 14).translate(0, 0.065, 0), '#26375f').add(cyl(0.107, 0.107, 0.03, 14).translate(0, 0.02, 0), '#f1f1ec').add(box(-0.075, 0.005, 0.07, 0.075, 0.018, 0.165), '#15171c').add(box(-0.018, 0.045, 0.1, 0.018, 0.085, 0.122), '#d8b948'); }),
  spanner: once('spanner', b => { b.add(box(-0.012, 0, -0.12, 0.012, 0.014, 0.12), '#b4babd'); for (const z of [-0.135, 0.135]) b.add(box(-0.034, 0, z - 0.03, -0.012, 0.016, z + 0.03), '#b4babd').add(box(0.012, 0, z - 0.03, 0.034, 0.016, z + 0.03), '#b4babd').add(box(-0.03, 0, z - 0.03 * Math.sign(z) - 0.012, 0.03, 0.015, z - 0.03 * Math.sign(z) + 0.012), '#b4babd'); }),
  snags: once('snags', b => { for (let i = 0; i < 4; i++) b.add(new THREE.CapsuleGeometry(0.022, 0.12, 3, 7).rotateX(Math.PI / 2).rotateY(0.1 * (i - 1.5)).translate((i - 1.5) * 0.052, 0.022, 0), ['#8a4a2c', '#96532f', '#7f4328', '#91502e'][i]); }),
};
export const CRATE = once('crate', b => {
  for (const z of [-0.2, 0.2]) for (const y of [0.02, 0.13]) b.add(box(-0.3, y, z - 0.012, 0.3, y + 0.085, z + 0.012), '#c79f62');
  for (const x of [-0.3, 0.3]) for (const y of [0.02, 0.13]) b.add(box(x - 0.012, y, -0.2, x + 0.012, y + 0.085, 0.2), '#b98f54');
  b.add(box(-0.29, 0.01, -0.19, 0.29, 0.03, 0.19), '#a98049');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) mango(b, -0.21 + i * 0.14, 0.19 + 0.02 * ((i + j) % 2), -0.12 + j * 0.12, i * 1.7 + j);
});
const LAM = new THREE.MeshLambertMaterial({ vertexColors: true });
const prop = (key, make, turn) => { const geo = once('tool:' + key, make); return () => { const m = new THREE.Mesh(geo(), LAM); if (turn) m.rotation.x = turn; return m; }; };
export const TOOL_PROPS = {
  spatula: prop('spatula', b => { b.add(cyl(0.011, 0.011, 0.26, 6).translate(0, -0.05, 0), '#2b2d31').add(box(-0.045, 0.08, -0.004, 0.045, 0.2, 0.004), '#c9cdd1'); }, 1.2),
  racquet: prop('racquet', b => { b.add(cyl(0.014, 0.014, 0.2, 6).translate(0, 0, 0), '#26282b').add(new THREE.TorusGeometry(0.12, 0.011, 5, 18).translate(0, 0.24, 0), '#d8402f'); for (const k of [-0.06, 0, 0.06]) b.add(box(k - 0.002, 0.13, -0.002, k + 0.002, 0.35, 0.002), '#f1f1ec').add(box(-0.11, 0.24 + k - 0.002, -0.002, 0.11, 0.24 + k + 0.002, 0.002), '#f1f1ec'); }, 1.2),
  plunger: prop('plunger', b => { b.add(cyl(0.012, 0.012, 0.36, 6).translate(0, 0.08, 0), '#c79f62').add(cyl(0.03, 0.075, 0.075, 10).translate(0, 0.28, 0).rotateX(0), '#b5402f'); }, 1.2),
  envelope: prop('envelope', b => { b.add(box(-0.055, -0.04, -0.004, 0.055, 0.04, 0.004), '#efe6cf').add(box(-0.05, 0.004, 0.004, 0.05, 0.008, 0.0055), '#cbbf9f'); }, 0),
  hat: () => { const m = new THREE.Mesh(DODGY_LOOKS.hat(), LAM); m.rotation.x = 1.3; return m; },
};
