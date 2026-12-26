import * as THREE from 'three';
import { ease, easeAngle } from '../ease.js?v=f075809';
import { part, shape, hem, roundBox, joint, seal, sealOne, drawnBy, place, newFollow, strideSwing, strideAt, JUMP, withLiteRounds } from './parts.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';
import { outfitsOf } from '../outfits.js?v=f075809';
import { feelPose } from './feelings.js?v=f075809';
import { ballPose } from './ballplay.js?v=f075809';
import { inOut, settle, placeBody, turnBody, leanIn, legSwing, stance, swingTo, jumped, springTo, unblend, crossfade, cueKey } from './smooth.js?v=f075809';

const SKIN_ = '#d9ae87', SHOE_ = '#ecebe6';
const LOOKS = {
  victor: { height: 1.75, hip: 0.83, width: 0.42, top: '#675c39', sleeve: 'long', legs: '#30333a', hair: '#151515', hood: true },
  emily: { height: 1.70, hip: 0.8, width: 0.36, top: '#a2a3a0', sleeve: 'short', legs: '#3d4e6a', shorts: true, hair: '#3a2619',
    ponytail: true, glasses: '#d2a640' },
  walker1: { height: 1.78, hip: 0.85, width: 0.42, top: '#2f4f7a', sleeve: 'short', legs: '#a8986f', hair: '#a7a7a2', skin: '#e2b896' },
  walker2: { height: 1.66, hip: 0.79, width: 0.35, top: '#d9668f', sleeve: 'long', legs: '#24262c', hair: '#c9a45c', ponytail: true,
    skin: '#f0c9a8' },
  walker3: { height: 1.74, hip: 0.84, width: 0.4, top: '#4f8a4a', sleeve: 'short', legs: '#3a3f47', shorts: true, hair: '#2a1d14',
    skin: '#8d5a3b' },
  dogWalker: { height: 1.76, hip: 0.84, width: 0.42, top: '#a5532f', sleeve: 'long', legs: '#3c5677', hair: '#2b2622', skin: '#e9c3a0' },
  dogOwner: { height: 1.68, hip: 0.8, width: 0.38, top: '#e8c23a', sleeve: 'long', legs: '#6e7074', hair: '#8a5a33', ponytail: true,
    skin: '#d9a57f' },
  jogger: { height: 1.72, hip: 0.84, width: 0.38, top: '#ff7a3d', sleeve: 'short', legs: '#1d1f24', shorts: true, hair: '#6b4a2e',
    skin: '#c58e66' },
  kid: { height: 1.66, hip: 0.8, width: 0.4, top: '#d9483b', sleeve: 'short', legs: '#2f5fa8', shorts: true, hair: '#5a3a22',
    skin: '#e8bd98', scale: TUNE.people.kid },
  parent: { height: 1.8, hip: 0.86, width: 0.44, top: '#59616b', sleeve: 'long', legs: '#3b4a66', hair: '#1b1b1b', hood: true,
    skin: '#c99a76' },
  parent2: { height: 1.67, hip: 0.8, width: 0.37, top: '#3f8f8a', sleeve: 'long', legs: '#2c2f38', hair: '#5b3a24', ponytail: true,
    skin: '#e0b08c' },
  wilson: { height: 1.78, hip: 0.85, width: 0.43, top: '#1f2d44', sleeve: 'short', legs: '#2f3d57', hair: '#121212', skin: '#d6a77f' },
  mum: { height: 1.6, hip: 0.76, width: 0.38, top: '#9b6b8a', sleeve: 'long', legs: '#c8bfae', hair: '#4a4644', skin: '#e3b48e' },
  sho: { height: 1.72, hip: 0.82, width: 0.4, top: '#e0a03a', sleeve: 'short', legs: '#2d2f33', hair: '#0f0f0f', skin: '#e0b48c' },
  abby: { height: 1.65, hip: 0.79, width: 0.35, top: '#f1efe8', sleeve: 'short', legs: '#6c87a8', hair: '#7a4b2a', ponytail: true,
    skin: '#f2cba9' },
  lina: { height: 1.62, hip: 0.77, width: 0.35, top: '#2f8f8a', sleeve: 'long', legs: '#1e1f24', hair: '#1a1210', ponytail: true,
    skin: '#c08a66' },
  tradie: { height: 1.8, hip: 0.86, width: 0.46, top: '#f2a516', sleeve: 'short', legs: '#24324f', shorts: true, hair: '#5a4330',
    skin: '#d9a27a', shoe: '#5b4128' },
  courier: { height: 1.75, hip: 0.84, width: 0.42, top: '#2d4f8f', sleeve: 'short', legs: '#2b2d31', hair: '#1c1c1c', skin: '#b98563' },
  postie: { height: 1.74, hip: 0.84, width: 0.42, top: '#f47a1f', sleeve: 'short', legs: '#1f2a44', shorts: true, hair: '#3b2a1e',
    skin: '#d39b74' },
  cyclist: { height: 1.76, hip: 0.85, width: 0.4, top: '#2b7de0', sleeve: 'short', legs: '#1d1f24', shorts: true, hair: '#4a3324',
    skin: '#e0ae88', helmet: '#f4cf3a' },
  gardener: { height: 1.7, hip: 0.81, width: 0.42, top: '#7c9a6a', sleeve: 'long', legs: '#b9a47a', shorts: true, hair: '#c9c7c0',
    skin: '#e6b994' },
  kid2: { height: 1.66, hip: 0.8, width: 0.4, top: '#f2c230', sleeve: 'short', legs: '#3d3f46', shorts: true, hair: '#1b1410',
    skin: '#c58e66', scale: TUNE.people.kid },
  kid3: { height: 1.66, hip: 0.8, width: 0.4, top: '#8a5cc4', sleeve: 'short', legs: '#2f5fa8', shorts: true, hair: '#d8b25a',
    ponytail: true, skin: '#f0c9a8', scale: TUNE.people.kid },
  kid4: { height: 1.66, hip: 0.8, width: 0.4, top: '#2aa198', sleeve: 'short', legs: '#5b4a3a', shorts: true, hair: '#2a1d14',
    skin: '#8d5a3b', scale: TUNE.people.kid },
  playkid1: { height: 1.66, hip: 0.8, width: 0.4, top: '#f28a2e', sleeve: 'short', legs: '#3b5a7a', shorts: true, hair: '#6b4526',
    skin: '#e8bd98', scale: TUNE.people.kid },
  playkid2: { height: 1.66, hip: 0.8, width: 0.4, top: '#58b4e8', sleeve: 'long', legs: '#4a4f58', hair: '#1b1410', ponytail: true,
    skin: '#a8714e', scale: TUNE.people.kid },
  minder: { height: 1.68, hip: 0.8, width: 0.38, top: '#7d4a6e', sleeve: 'long', legs: '#39465c', hair: '#8c8680', skin: '#d9a884' },
  kid5: { height: 1.66, hip: 0.8, width: 0.4, top: '#8cc63f', sleeve: 'short', legs: '#24303f', shorts: true, hair: '#3a2617',
    skin: '#d9a47e', scale: TUNE.people.kid },
  kid6: { height: 1.66, hip: 0.8, width: 0.4, top: '#f07aa8', sleeve: 'short', legs: '#e9e4d8', shorts: true, hair: '#14100c',
    ponytail: true, skin: '#a8714e', scale: TUNE.people.kid },
  gown: { height: 1.77, hip: 0.84, width: 0.46, top: '#35607a', sleeve: 'long', legs: '#35607a', shorts: true, hair: '#6f5a48', skin: '#dba985', gown: '#d8cfa8', thongs: '#3a8a5a', one: true, lite: true },
  boss1: { height: 1.77, hip: 0.84, width: 0.46, top: '#35607a', sleeve: 'long', legs: '#35607a', shorts: true, hair: '#6f5a48', skin: '#dba985', gown: '#d8cfa8', barefoot: true, scale: 1.14, one: true, lite: true },
  boss2: { height: 1.77, hip: 0.84, width: 0.46, top: '#35607a', sleeve: 'long', legs: '#35607a', shorts: true, hair: '#6f5a48', skin: '#e2805f', gown: '#d8cfa8', barefoot: true, wild: 4, scale: 1.17, one: true, lite: true },
  boss3: { height: 1.77, hip: 0.84, width: 0.46, top: '#35607a', sleeve: 'long', legs: '#35607a', shorts: true, hair: '#6f5a48', skin: '#e0553f', gown: '#d8cfa8', barefoot: true, wild: 8, scale: 1.2, one: true, lite: true },
  boss4: { height: 1.77, hip: 0.84, width: 0.42, top: '#f1ede2', sleeve: 'none', legs: '#ffc9d6', shorts: true, hair: '#6f5a48', skin: '#e2a184', barefoot: true, hearts: '#e8384f', wild: 8, scale: 1.14, one: true, lite: true },
  goon1: { height: 1.7, hip: 0.8, width: 0.44, top: '#8a3f52', sleeve: 'long', legs: '#8a3f52', shorts: true, hair: '#3a2c22', skin: '#c98f6a', gown: '#efe0c0', barefoot: true, scale: 1, one: true, lite: true },
  goon2: { height: 1.6, hip: 0.72, width: 0.6, top: '#8a3f52', sleeve: 'long', legs: '#8a3f52', shorts: true, hair: '#c9a35a', skin: '#e6b08c', gown: '#efe0c0', barefoot: true, scale: 0.86, one: true, lite: true },
  goon3: { height: 1.92, hip: 0.96, width: 0.37, top: '#8a3f52', sleeve: 'long', legs: '#8a3f52', shorts: true, hair: '#8d3f22', skin: '#dda07c', gown: '#efe0c0', barefoot: true, scale: 1.12, one: true, lite: true },
  handyman: { height: 1.73, hip: 0.83, width: 0.39, top: '#2f8d86', sleeve: 'short', legs: '#a08c5c', shorts: true, hair: '#c08a3e', skin: '#c98f68', shoe: '#5b4128', belt: '#7a4e2a', one: true, lite: true },
  darren: { height: 1.82, hip: 0.86, width: 0.46, top: '#1f5fd0', sleeve: 'long', legs: '#1f5fd0', hair: '#2a2320', skin: '#e3b592', shoe: '#f4f4f0', stripe: '#f6f4ee', chain: '#f0c02c', tache: '#2a2320', mullet: true, one: true, lite: true },
  shouter: { height: 1.66, hip: 0.79, width: 0.38, top: '#e8418c', sleeve: 'long', legs: '#e8418c', hair: '#ecc869', skin: '#efc6a6', shoe: '#f4f4f0', stripe: '#f6f4ee', bun: true, shades: '#15161a', bag: '#c79a4a', spots: '#4a3218', one: true, lite: true },
  officer: { height: 1.79, hip: 0.86, width: 0.43, top: '#26375f', sleeve: 'short', legs: '#1c2744', hair: '#4a3626', skin: '#b87f5c', shoe: '#17181b', belt: '#15171c', one: true, lite: true },
  mateA: { height: 1.77, hip: 0.84, width: 0.45, top: '#9aa1ab', sleeve: 'long', legs: '#2f3b57', hair: '#1d1815', skin: '#d4a07a', shoe: '#c9ff3d', hoodUp: true, shades: '#15161a', sash: '#c9ff3d', one: true, lite: true },
  mateB: { height: 1.7, hip: 0.8, width: 0.42, top: '#a8814f', sleeve: 'long', legs: '#2c2f38', hair: '#7a4a30', skin: '#a9704c', shoe: '#1c1d21', coat: '#6b4f2c', bucket: '#d9482f', shades: '#15161a', one: true, lite: true },
  mateC: { height: 1.74, hip: 0.82, width: 0.54, top: '#1f8a55', sleeve: 'long', legs: '#1f8a55', hair: '#5a5148', skin: '#dba985', shoe: '#f4f4f0', stripe: '#ffd23f', cap: '#c9c2b0', chain: '#f0c02c', tache: '#5a5148', one: true, lite: true },
  mateD: { height: 1.88, hip: 0.9, width: 0.4, top: '#ff8a2a', sleeve: 'short', legs: '#e9e2cf', shorts: true, hair: '#c9a35a', skin: '#e2a184', shoe: '#26282d', loud: ['#17a5a0', '#fff1c9'], visor: '#17a5a0', shades: '#15161a', socks: '#f6f4ee', chain: '#f0c02c', one: true, lite: true },
  retiree: { height: 1.72, hip: 0.82, width: 0.44, top: '#a8977a', sleeve: 'long', legs: '#5d574e', hair: '#dcd8cf', skin: '#e4b99a',
    shoe: '#4a3526', cap: '#6e5b44', stoop: 0.035, one: true },
  picnicMum: { height: 1.64, hip: 0.78, width: 0.37, top: '#d9a53a', sleeve: 'long', legs: '#3f5a84', hair: '#2e2019', ponytail: true,
    skin: '#d8a27c', lite: true },
  picnicDad: { height: 1.76, hip: 0.84, width: 0.43, top: '#4f7fb8', sleeve: 'short', legs: '#b8a57c', shorts: true, hair: '#b48a55',
    skin: '#f0c4a0', lite: true },
  picnicKid: { height: 1.66, hip: 0.8, width: 0.4, top: '#5cae4a', sleeve: 'short', legs: '#c0433a', shorts: true, hair: '#2e2019',
    skin: '#d8a27c', scale: TUNE.people.kid, lite: true },
};
const ROBE = { cloth: LOOKS.gown.top, cord: LOOKS.gown.gown };
const ANKLE = 0.08, HEAD = 0.22, CAP = 0.03;
const ROUND = 0.035, HEAD_ROUND = 0.056;
const block = (parent, colour, w, h, d, x, y, z, r = ROUND) => shape(parent, colour, roundBox(w, h, d, r).translate(x, y, z));
const blockRod = (parent, colour, w, d, a, b) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), L = dir.length() + w / 2, M = A.add(B).multiplyScalar(0.5);
  shape(parent, colour, roundBox(w, L, d, ROUND).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()))
    .translate(M.x, M.y, M.z));
};
const UPPER = 0.3, FOREARM = 0.345, THIGH = 0.48, OVER = 0.03;
const SHOULDER = { w: 0.1, d: 0.08, out: 0.02, up: 0.003, down: 0.05 };
const MOVE = 5, LEAN = 8, TURN = 10;
const HAUL = -0.22, DRAGGED = 0.28;
const BEND = 0.5, REACH = 0.8, PATS = 2.2, PAT = 0.12;
const SEAT = 0.45, BACK = 0.11;
const FLOOR_SEAT = 0.1;
const SCOOT = { deck: 0.08, arm: -0.75, fore: -0.45, kick: 0.6, push: -0.85, pushFore: -0.5 };
const RIDE_SEAT = 0.7;
const MATTRESS = 0.66;
const MAKEUP = 0.5, CHANGE_RATE = 0.5;
const SCRUB = 0.035, DAB = 0.012;
const CROSS_SEAT = 0.55, CROSS_KNEE = [0.22, -0.08, 0.3], CROSS_ANKLE = [-0.2, -0.12, 0.25], CROSS_OVER = 0.035;
const COUCH_SEAT = 0.45, FOOT = 0.3, IN = 0.12;
const GROUND = { hip: 0.12, thigh: 2.25, lean: 0.42, head: 0.5, hand: [0.07, 0.1, 0.16] };
const FEND_KNEE = 1.0, FEND_SHIN = 1.3, FEND_ARMS = 1.15, FEND_LEAN = 0.12, FEND_RATE = 4;
const CALL_HAND = [0.16, 0.24, 0.2], FINGER = [0.026, 0.08, 0.028], CALL_RATE = 14;
const FLINCH = -0.32, KNEE = 1.1, ARMS = 0.96, FLINCH_RATE = 5;
const SINK = 1.2, SWIM_LEAN = 0.35;
const HUG_REACH = 1.3, HUG_WRAP = 0.33, HUG_LEAN = 0.12;
const COLLAR = { stoop: 0.35, tilt: 0.12, knee: 0.25 };
const WIPE = { deep: 1.4, bend: 0.55, tilt: 0.08, rub: 0.05, rubHz: 2, out: 0.4, ahead: 0.2, low: 0.42, squeeze: 0.5, press: 0.04, towel: 0.02 };
const HAND_ON = { lap: 0.27, knee: 0.62 };
export const CUDDLE = { roll: Math.PI / 2, in: 0.22, arm: 1.25, elbow: 0.45 };
const FUR = '#d9a466';
const STROKE = 1.4, STROKE_SWING = 0.3, STROKES = 0.9;
const CARRY_HANDS = [0.17, 0.12, 0.33], CARRY_LEAN = 0.06;
const BOWL_HANDS = [0.13, 0.08, 0.3];
export const HELD_HANDS = { basket: [[0.21, 0.04, 0.3], [-0.21, 0.04, 0.3]], lunch: [[0.13, 0.08, 0.3], [-0.13, 0.08, 0.3]],
  bins: [[0.17, 0.12, 0.32], [-0.17, 0.12, 0.32]], mop: [null, [-0.24, -0.12, 0.1]], pan: [null, [-0.19, -0.3, 0.2]] };
const BOX_HANDS = [0.2, 0.1, 0.32], TORCH_HAND = [-0.16, 0.18, 0.34], TORCH = { body: [0.048, 0.15, 0.048], lens: [0.062, 0.022, 0.062], dark: '#2b2d31', glow: '#fff3c0' };
const LAZY = { out: 0.3, knee: 0.95 };
export const BIKE = { saddle: 0.9, seat: 0.93, bend: 0.3, bars: [0.22, 0.99, 0.6], bb: [0, 0.3, 0.12], crank: 0.17, cadence: 1.8 };

export function headOf(person) {
  const k = LOOKS[person.look] || LOOKS[person.id] || LOOKS.victor, s = k.scale || 1;
  if (person.pose === 'lie') return SEAT;
  const seat = person.onFloor ? FLOOR_SEAT : person.riding === 'bike' ? BIKE.seat : person.riding ? RIDE_SEAT : SEAT;
  return person.pose === 'sit' || person.riding ? k.height * s - (k.hip - seat) * s : k.height * s;
}

export function makePerson(who = 'victor', dress = null, key = '') {
  const kind = Object.hasOwn(LOOKS, who) ? who : 'victor';
  return LOOKS[kind].lite ? withLiteRounds(() => buildPerson(kind, dress, key)) : buildPerson(kind, dress, key);
}
function flash({ k, hips, head, legs, shins, arms, fores, torsoH }) {
  const T = k.hip * THIGH, low = k.hip - ANKLE - T, W = k.width / 2, top = HEAD + CAP, bit = (j, c, w, h, d, x, y, z) => shape(j, c, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  if (k.stripe) {
    [1, -1].forEach((side, i) => {
      for (const q of [-0.03, 0, 0.03]) {
        bit(arms[i], k.stripe, 0.012, UPPER + 0.02, 0.016, side * 0.052, -UPPER / 2, q); bit(fores[i], k.stripe, 0.012, FOREARM - 0.05, 0.016, side * 0.05, -(FOREARM - 0.05) / 2, q);
        bit(legs[i], k.stripe, 0.012, T, 0.018, side * 0.072, -T / 2, q * 1.25); bit(shins[i], k.stripe, 0.012, low - 0.01, 0.018, side * 0.07, -low / 2, q * 1.25);
        bit(hips, k.stripe, 0.16, 0.012, 0.018, side * (W - 0.02), torsoH - 0.024, q * 1.3);
      }
    });
    block(hips, k.stripe, 0.014, torsoH - 0.08, 0.014, 0, torsoH / 2 - 0.02, 0.112, 0.003); block(hips, k.top, 0.17, 0.07, 0.17, 0, torsoH - 0.005, -0.005, 0.02);
  }
  if (k.coat) {
    block(hips, k.coat, k.width + 0.05, 0.06, 0.26, 0, 0.1, 0, 0.015); for (const x of [-0.07, 0.07]) for (const y of [0.22, 0.36]) block(hips, k.coat, 0.03, 0.03, 0.016, x, y, 0.114, 0.006);
    for (const q of [-1, 1]) block(hips, k.top, 0.05, 0.16, 0.2, q * 0.115, torsoH + 0.03, -0.01, 0.015); block(hips, k.top, 0.24, 0.17, 0.05, 0, torsoH + 0.035, -0.105, 0.015);
    for (const q of [-1, 1]) block(hips, k.coat, 0.15, 0.022, 0.12, q * (W - 0.01), torsoH - 0.02, 0, 0.006);
  }
  if (k.loud) for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.05 + (torsoH - 0.12) * ((i * 0.618) % 1), f = i % 2 ? 1 : -1; bit(hips, k.loud[i % 2], 0.075, 0.065, 0.012, (W - 0.05) * Math.sin(a), y, f * 0.108); if (i < 8) bit(arms[i % 2], k.loud[i % 2], 0.012, 0.05, 0.06, (i % 2 ? -1 : 1) * 0.052, -0.04 - 0.035 * (i >> 1), 0.02 * f); if (i < 6) bit(hips, k.loud[i % 2], 0.08, 0.012, 0.07, (i - 2.5) * W * 0.36, torsoH - 0.03, 0.03 * f); }
  if (k.chain) {
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, x = 0.098 * Math.sin(a), z = 0.098 * Math.cos(a); bit(hips, k.chain, 0.044, 0.03, 0.03, x, torsoH - 0.012 - 0.055 * Math.max(0, Math.cos(a)), z + (Math.cos(a) > 0 ? 0.025 : 0)); }
    block(hips, k.chain, 0.085, 0.085, 0.022, 0, torsoH - 0.13, 0.122, 0.012);
  }
  if (k.sash) { shape(hips, k.sash, roundBox(0.05, k.width * 1.2, 0.018, 0.005).rotateZ(-0.85).translate(0, torsoH * 0.62, 0.113)); shape(hips, k.sash, roundBox(0.05, k.width * 1.2, 0.018, 0.005).rotateZ(0.85).translate(0, torsoH * 0.62, -0.113)); shape(hips, k.sash, roundBox(0.24, 0.12, 0.08, 0.03).rotateZ(0.72).translate(-0.02, torsoH * 0.6, 0.15)); }
  if (k.bag) {
    block(hips, k.bag, k.width + 0.04, 0.035, 0.25, 0, 0.05, 0, 0.01); block(hips, k.bag, 0.25, 0.13, 0.09, 0.03, 0.04, 0.15, 0.035);
    if (k.spots) for (const [x, y] of [[-0.05, 0.02], [0.02, 0.07], [0.08, 0.02], [0.12, 0.07], [-0.02, 0.06], [0.05, -0.005]]) bit(hips, k.spots, 0.028, 0.024, 0.01, x, y, 0.194);
  }
  if (k.shades) { block(head, k.shades, 0.2, 0.06, 0.03, 0, 0.125, 0.106, 0.012); for (const x of [-0.099, 0.099]) block(head, k.shades, 0.012, 0.022, 0.14, x, 0.135, 0.04, 0.004); }
  if (k.tache) { block(head, k.tache, 0.14, 0.035, 0.035, 0, 0.068, 0.112, 0.012); for (const x of [-0.07, 0.07]) block(head, k.tache, 0.032, 0.06, 0.03, x, 0.052, 0.108, 0.01); }
  if (k.bun) { shape(head, k.hair, new THREE.IcosahedronGeometry(0.085, 1).translate(0, top + 0.06, -0.03)); block(head, k.stripe || k.top, 0.09, 0.025, 0.09, 0, top + 0.005, -0.03, 0.01); }
  if (k.mullet) { block(head, k.hair, 0.2, 0.22, 0.06, 0, 0.02, -0.12, 0.02); block(head, k.hair, 0.17, 0.05, 0.14, 0, top + 0.015, 0.03, 0.02); }
  if (k.hoodUp) { block(head, k.top, 0.27, 0.12, 0.28, 0, top - 0.01, -0.025, 0.05); block(head, k.top, 0.27, 0.3, 0.1, 0, 0.1, -0.12, 0.04); for (const x of [-0.12, 0.12]) block(head, k.top, 0.045, 0.3, 0.22, x, 0.09, -0.02, 0.02); block(hips, k.top, 0.28, 0.09, 0.26, 0, torsoH, -0.02, 0.03); for (const x of [-0.045, 0.045]) bit(hips, '#f6f4ee', 0.014, 0.17, 0.014, x, torsoH - 0.12, 0.114); }
  if (k.bucket) { shape(head, k.bucket, new THREE.CylinderGeometry(0.115, 0.135, 0.12, 12).translate(0, top + 0.01, -0.005)); shape(head, k.bucket, new THREE.CylinderGeometry(0.135, 0.215, 0.07, 14, 1, false).translate(0, top - 0.07, -0.005)); shape(head, '#f6f4ee', new THREE.CylinderGeometry(0.137, 0.139, 0.025, 12).translate(0, top - 0.03, -0.005)); }
  if (k.visor) { block(head, k.visor, 0.225, 0.045, 0.245, 0, top - 0.035, -0.005, 0.015); block(head, k.visor, 0.2, 0.014, 0.14, 0, top - 0.045, 0.17, 0.006); block(head, k.hair, 0.15, 0.06, 0.15, 0, top + 0.01, -0.01, 0.03); }
  if (k.socks) for (const S of shins) { block(S, k.socks, 0.122, low - 0.05, 0.132, 0, -low / 2 - 0.02, 0, 0.02); block(S, k.top, 0.126, 0.025, 0.136, 0, -0.09, 0, 0.006); }
}
function buildPerson(kind, dress, key) {
  const root = new THREE.Group();
  const k = dress ? { ...LOOKS[kind], ...dress } : LOOKS[kind], SKIN = k.skin || SKIN_;
  if (dress && dress.bare) Object.assign(k, { top: SKIN, legs: SKIN, sleeve: 'short', shorts: true, hood: false });
  const own = { ...k }, over = !!(dress && dress.robe);
  if (over) Object.assign(k, { top: ROBE.cloth, sleeve: 'long', gown: ROBE.cord });
  const CLOTH = over ? ROBE.cloth : k.legs;
  const bare = !!(dress && dress.bare), SHOE = bare ? SKIN : k.shoe || SHOE_;
  root.name = kind;
  root.userData.character = true;
  root.scale.setScalar(k.scale || 1);
  const lean = joint(root, 0, 0, 0, 'lean');
  const hips = joint(lean, 0, k.hip, 0, 'hips');
  const headAt = k.height - HEAD - CAP, chest = headAt - 0.04;

  const legs = [], knees = [], shins = [];
  for (const side of [1, -1]) {
    const leg = joint(hips, side * 0.1, 0, 0, 'leg'), len = k.hip - ANKLE, T = k.hip * THIGH, low = len - T;
    const shin = joint(leg, 0, -T, 0, 'shin');
    shins.push(shin);
    if (k.cross) {
      const knee = [side * CROSS_KNEE[0], CROSS_KNEE[1], CROSS_KNEE[2]];
      const ankle = [side * CROSS_ANKLE[0], CROSS_ANKLE[1] + (side > 0 ? CROSS_OVER : 0), CROSS_ANKLE[2]];
      const up = ([x, y, z]) => [x, y + T, z];
      knees.push(knee);
      if (k.shorts) {
        const hem = knee.map(v => v * 0.6);
        blockRod(leg, CLOTH, over ? 0.18 : 0.15, over ? 0.19 : 0.17, [0, 0, 0], hem);
        blockRod(leg, SKIN, 0.11, 0.12, hem, knee);
        blockRod(shin, SKIN, 0.11, 0.12, up(knee), up(ankle));
      } else {
        blockRod(leg, CLOTH, over ? 0.17 : 0.14, over ? 0.18 : 0.16, [0, 0, 0], knee);
        blockRod(shin, k.legs, 0.13, 0.15, up(knee), up(ankle));
      }
      block(shin, SHOE, 0.27, ANKLE, 0.12, ankle[0] - side * 0.06, ankle[1] + T, ankle[2] - 0.02, 0.03);
      legs.push(leg);
      continue;
    }
    if (k.gown || k.coat) {
      block(leg, k.coat ? k.top : CLOTH, 0.19, T + 0.02, 0.21, side * 0.012, -(T + 0.02) / 2, 0);
      if (over) {
        hem(leg, -T - 0.02, -0.15);
        block(leg, ROBE.cord, 0.196, 0.024, 0.216, side * 0.012, -T - 0.004, 0, 0.008); hem(leg, -T - 0.02, -0.15);
      }
      if ((over && !own.shorts) || k.coat) block(shin, own.legs, 0.135, low + OVER, 0.155, 0, (OVER - low) / 2, 0);
      else block(shin, SKIN, 0.105, low + OVER, 0.115, 0, (OVER - low) / 2, 0);
    } else if (k.shorts) {
      block(leg, k.legs, 0.15, 0.24, 0.17, 0, -0.12, 0);
      if (!bare) hem(leg, -0.24, -0.1);
      block(leg, SKIN, 0.11, T + OVER - 0.22, 0.12, 0, -(0.22 + T + OVER) / 2, 0);
      block(shin, SKIN, 0.105, low + OVER, 0.115, 0, (OVER - low) / 2, 0);
    } else {
      block(leg, k.legs, 0.14, T + OVER, 0.16, 0, -(T + OVER) / 2, 0);
      block(shin, k.legs, 0.135, low + OVER, 0.155, 0, (OVER - low) / 2, 0);
    }
    if (k.barefoot) block(shin, SKIN, 0.105, ANKLE - 0.02, 0.24, 0, -(k.hip - T) + ANKLE / 2 - 0.008, 0.045, 0.02);
    else if (k.thongs) { block(shin, SKIN, 0.1, ANKLE - 0.02, 0.22, 0, -(k.hip - T) + ANKLE / 2 + 0.01, 0.04, 0.02); block(shin, k.thongs, 0.125, 0.022, 0.27, 0, -(k.hip - T) + 0.011, 0.045, 0.008); }
    else block(shin, SHOE, 0.12, ANKLE, 0.27, 0, -(k.hip - T) + ANKLE / 2, 0.04, 0.03);
    legs.push(leg);
  }
  const torsoH = chest - k.hip + 0.03;
  block(hips, k.top, k.width, torsoH, 0.22, 0, torsoH / 2 - 0.03, 0);
  if (!bare) hem(hips, -0.03, torsoH * 0.5);
  if (k.gown) {
    block(hips, over ? own.top : '#f1ede2', 0.12, torsoH * 0.55, 0.02, 0, torsoH * 0.68, 0.105, 0.005);
    if (over) {
      for (const q of [-1, 1]) shape(hips, ROBE.cord, roundBox(0.036, torsoH * 0.62, 0.026, 0.01).rotateZ(-q * 0.1).translate(q * 0.062, torsoH * 0.68, 0.112));
      block(hips, ROBE.cord, 0.17, 0.045, 0.036, 0, torsoH - 0.035, -0.095, 0.014);
      for (const q of [-1, 1]) block(hips, ROBE.cord, 0.036, 0.03, 0.2, q * 0.082, torsoH - 0.03, 0.008, 0.012);
    }
    block(hips, k.gown, k.width + 0.03, 0.05, 0.25, 0, 0.1, 0, 0.02);
    for (const x of [0.03, 0.08]) block(hips, k.gown, 0.028, 0.24 - x, 0.02, x, -0.02, 0.135, 0.008);
  }
  if (k.hearts) {
    block(hips, k.legs, k.width + 0.03, 0.09, 0.25, 0, 0.0, 0, 0.02);
    const heart = (j, x, y, z, h) => { for (const q of [-1, 1]) shape(j, k.hearts, roundBox(h * 1.05, h * 1.8, 0.014, 0.006).rotateZ(-q * 0.72).translate(x + q * h * 0.36, y, z)); };
    for (const f of [-1, 1]) { heart(hips, 0.1, 0.0, f * 0.128, 0.05); heart(hips, -0.1, 0.0, f * 0.128, 0.05); legs.forEach((l, i) => { heart(l, (i ? -1 : 1) * 0.012, -0.13, f * 0.088, 0.075); }); }
  }
  if (k.belt) block(hips, k.belt, k.width + 0.03, 0.07, 0.25, 0, 0.0, 0, 0.02);
  if (k.hood) block(hips, own.top, 0.28, 0.12, 0.08, 0, torsoH - 0.06, -0.13);
  block(hips, SKIN, 0.1, 0.07, 0.1, 0, torsoH + 0.005, 0, 0.02);

  const arms = [], fores = [];
  for (const side of [1, -1]) {
    const arm = joint(hips, side * (k.width / 2 + 0.05), torsoH - 0.07, 0, 'shoulder');
    block(hips, k.top, SHOULDER.w, SHOULDER.up + SHOULDER.down, SHOULDER.d, side * (k.width / 2 + SHOULDER.out), torsoH - 0.07 + (SHOULDER.up - SHOULDER.down) / 2, 0, 0);
    const fore = joint(arm, 0, -UPPER, 0, 'elbow');
    if (k.sleeve === 'none') {
      block(arm, SKIN, 0.088, UPPER + 0.01 + OVER, 0.096, 0, (0.01 - UPPER - OVER) / 2, 0);
      block(fore, SKIN, 0.08, FOREARM - 0.045 + OVER, 0.088, 0, (OVER - FOREARM + 0.045) / 2, 0);
    } else if (k.sleeve === 'short') {
      block(arm, k.top, 0.105, 0.2, 0.115, 0, -0.09, 0);
      if (!bare) hem(arm, -0.19, -0.05);
      block(arm, SKIN, 0.08, UPPER + OVER - 0.18, 0.09, 0, -(0.18 + UPPER + OVER) / 2, 0);
      block(fore, SKIN, 0.078, FOREARM - 0.045 + OVER, 0.088, 0, (OVER - FOREARM + 0.045) / 2, 0);
    } else {
      block(arm, k.top, 0.1, UPPER + 0.01 + OVER, 0.11, 0, (0.01 - UPPER - OVER) / 2, 0);
      block(fore, k.top, 0.097, FOREARM - 0.045 + OVER, 0.107, 0, (OVER - FOREARM + 0.045) / 2, 0);
    }
    if (over) block(fore, ROBE.cord, 0.112, 0.036, 0.122, 0, -FOREARM + 0.062, 0, 0.012);
    block(fore, SKIN, 0.08, 0.09, 0.09, 0, -FOREARM, 0);
    arms.push(arm); fores.push(fore);
  }
  const hand = joint(fores[1], 0, -FOREARM - 0.015, 0.02, 'leadHand');

  const head = joint(hips, 0, headAt - k.hip, k.stoop || 0, 'head');
  block(head, SKIN, 0.19, HEAD, 0.21, 0, HEAD / 2, 0, HEAD_ROUND);
  block(head, k.hair, 0.2, 0.07, 0.22, 0, HEAD + CAP - 0.035, -0.005);
  block(head, k.hair, 0.2, 0.13, 0.04, 0, HEAD - 0.085, -0.105, 0.019);
  if (k.ponytail) { block(head, k.hair, 0.07, 0.22, 0.07, 0, HEAD - 0.17, -0.145, 0.03); hem(head, HEAD - 0.28, HEAD - 0.08); }
  else if (k.helmet) {
    block(head, k.helmet, 0.235, 0.09, 0.27, 0, HEAD + CAP - 0.015, -0.012, 0.04);
    block(head, '#2b2d31', 0.03, 0.012, 0.2, 0, HEAD + CAP + 0.032, -0.012, 0.005);
  } else if (k.bucket || k.hoodUp || k.visor || k.bun || k.mullet) {
  } else if (k.cap) {
    block(head, k.cap, 0.218, 0.05, 0.215, 0, HEAD + CAP - 0.005, 0.012, 0.02);
    block(head, k.cap, 0.19, 0.016, 0.075, 0, HEAD + CAP - 0.03, 0.13, 0.007);
  } else block(head, k.hair, 0.09, 0.04, 0.06, 0.04, HEAD + CAP - 0.01, 0.065, 0.018);
  if (k.wild) for (let i = 0; i < k.wild; i++) {
    const a = i * 2.4 + 0.5, r = 0.055 + 0.03 * (i % 3), t = roundBox(0.045, 0.13 + 0.03 * (i % 2), 0.045, 0.012).translate(0, 0.055, 0).rotateX(0.55 * Math.cos(a) + 0.1).rotateZ(-0.75 * Math.sin(a));
    shape(head, k.hair, t.translate(Math.sin(a) * r, HEAD + CAP - 0.03, Math.cos(a) * r - 0.01));
  }
  if (k.stripe || k.chain || k.tache || k.shades || k.bag || k.sash || k.coat || k.loud) flash({ k, hips, head, legs, shins, arms, fores, torsoH });
  if (k.glasses) {
    block(head, k.glasses, 0.18, 0.012, 0.012, 0, 0.142, 0.108, 0);
    for (const x of [-0.045, 0.045]) block(head, k.glasses, 0.065, 0.008, 0.01, x, 0.108, 0.108, 0);
    for (const x of [-0.097, 0.097]) block(head, k.glasses, 0.008, 0.01, 0.12, x, 0.135, 0.05, 0);
  }
  const top = joint(head, 0, HEAD + CAP, 0, 'crown');
  const marks = kind === 'victor' || kind === 'emily' ? { knee: joint(legs[0], 0, 0, 0, 'kneeFur'), fur: [joint(legs[1], 0, 0, 0, 'lapFur')] } : null;
  if (marks && k.cross) {
    const [K, L] = knees, up = k.shorts ? 0.062 : 0.08;
    for (const [x, z, w, h] of [[-0.03, 0.02, 0.03, 0.012], [0.02, -0.01, 0.025, 0.01], [0, 0.035, 0.02, 0.008], [0.035, 0.03, 0.015, 0.01]]) part(marks.knee, FUR, w, 0.006, h, K[0] + x, K[1] + up, K[2] + z);
    for (const f of marks.fur) {
      for (const [x, t, w, h] of [[-0.03, 0.2, 0.03, 0.012], [0.025, 0.32, 0.03, 0.01], [0, 0.44, 0.025, 0.012], [-0.025, 0.56, 0.02, 0.01], [0.03, 0.6, 0.015, 0.01]]) part(f, FUR, w, 0.006, h, L[0] * t + x, L[1] * t + (k.shorts ? 0.089 : 0.084), L[2] * t);
    }
  } else if (marks) {
    const front = (k.shorts ? 0.06 : 0.08) + 0.004, kneeY = -(k.hip - ANKLE) / 2;
    for (const [x, y, w, h] of [[-0.03, 0.02, 0.03, 0.012], [0.02, -0.01, 0.025, 0.01], [0, 0.035, 0.02, 0.008], [0.035, 0.03, 0.015, 0.01]]) part(marks.knee, FUR, w, h, 0.006, x, kneeY + y, front);
    for (const f of marks.fur) {
      for (const [x, y, w, h] of [[-0.03, -0.08, 0.03, 0.012], [0.025, -0.13, 0.03, 0.01], [0, -0.18, 0.025, 0.012], [-0.025, -0.23, 0.02, 0.01], [0.03, -0.24, 0.015, 0.01]]) part(f, FUR, w, h, 0.006, x, y, k.shorts ? 0.089 : 0.084);
    }
  }
  if (k.one) sealOne(root, key ? `${kind}:${key}` : kind);
  else seal(root, key ? `${kind}:${key}` : kind);
  const meshOf = j => j.children.find(o => o.isMesh);
  const furOn = marks && { knee: [meshOf(marks.knee)], fur: marks.fur.map(meshOf) };
  if (furOn) for (const m of [...furOn.knee, ...furOn.fur]) m.visible = false;

  return { root, lean, hips, legs, shins, arms, fores, head, hand, top, furOn, pose: { lie: 1, lean: 0, gait: 0, arm: 0, bend: 0, sit: 0, swim: 0, hug: 0, hand: 0, ground: 0 }, phase: 0, swimPhase: 0,
    patPhase: 0, follow: newFollow(), fresh: true, leg: k.hip, hip: k.hip, height: k.height, scale: k.scale || 1, was: { x: 0, z: 0 },
    flinch: 0, bites: 0, thigh: k.hip * THIGH, width: k.width };
}

export function posePerson(model, person, dt = 1 / 60) {
  unblend(model);
  const p = model.pose, s = model.scale, lying = person.pose === 'lie', st = person.stretch || null;
  const ride = person.ride || null, onto = !!ride && ride.id !== 'sand';
  const sitting = st ? st === 'twist' : onto || person.pose === 'sit' || (!!person.riding && person.riding !== 'scooter');
  const w = model.was, step = model.fresh ? 0 : Math.hypot(person.x - w.x, person.z - w.z), moved = jumped(step, dt) ? 0 : step;
  w.x = person.x; w.z = person.z;
  const speed = dt > 0 ? moved / dt : 0, stride = strideAt(TUNE.gait.personStride * s, speed, TUNE.walk * s);
  const gait = moved > 0 && !lying && !sitting ? strideSwing(stride, model.leg * s) : 0, patting = !!person.patting && !lying;
  const k = model.fresh ? Infinity : dt;
  settle(model, 'lie', lying ? 1 : 0, dt); settle(model, 'sit', sitting ? 1 : 0, dt, true);
  p.gait = swingTo(model, p.gait, gait, LEAN, dt); settle(model, 'bend', patting ? 1 : 0, dt);
  p.hug = ease(p.hug, person.hug && !lying && !sitting ? 1 : 0, LEAN, k);
  p.swim = ease(p.swim, person.pose === 'swim' ? 1 : 0, MOVE, k);
  p.cuddle = ease(p.cuddle || 0, person.cuddle && person.inBed ? 1 : 0, MOVE, k);
  const lift = person.inBed ? MATTRESS - BACK * s : person.riding === 'scooter' ? SCOOT.deck : 0, seat = person.onFloor ? FLOOR_SEAT : person.riding === 'bike' ? BIKE.seat : person.riding ? RIDE_SEAT : onto ? ride.y / s : SEAT;
  placeBody(model, person.x, lift + BACK * s * p.lie - (model.hip - seat) * s * p.sit - SINK * s * p.swim, person.z, dt);
  turnBody(model, person.heading || 0, speed, !lying && !sitting && !st, dt);
  model.root.rotation.z = CUDDLE.roll * p.cuddle;
  model.lean.rotation.x = -Math.PI / 2 * p.lie + HUG_LEAN * p.hug + SWIM_LEAN * p.swim;
  model.phase = (model.phase + 2 * Math.PI * moved / stride) % (2 * Math.PI);
  if (patting) model.patPhase = (model.patPhase + 2 * Math.PI * PATS * dt) % (2 * Math.PI);
  const sw = p.gait * Math.sin(model.phase), bend = BEND * p.bend, legs = Math.PI / 2 * p.sit;
  const l0 = legSwing(model.phase, p.gait), l1 = legSwing(model.phase + Math.PI, p.gait);
  model.hips.rotation.x = bend;
  model.legs[0].rotation.x = l0 - bend - legs; model.legs[1].rotation.x = l1 - bend - legs;
  model.arms[0].rotation.x = (-0.6 * sw - p.bend * (REACH + PAT * Math.sin(model.patPhase))) * (1 - p.hug) - HUG_REACH * p.hug;
  model.arms[1].rotation.x = 0.6 * sw * (1 - p.hug) - HUG_REACH * p.hug;
  hugArms(model, p.hug);
  limbs(model, stance(model.phase, l0, l1), model.phase, springTo(model, 'kneeW', p.gait, TUNE.peopleMotion.knee, dt), p.sit, !person.onFloor, dt);
  if (p.swim > 1e-3) {
    model.swimPhase = (model.swimPhase + 2 * Math.PI * STROKES * dt) % (2 * Math.PI);
    const stroke = p.swim * (STROKE + STROKE_SWING * Math.sin(model.swimPhase));
    for (const A of model.arms) A.rotation.x = A.rotation.x * (1 - p.swim) - stroke;
    for (const F of model.fores) F.rotation.x += (-(0.25 + 0.7 * (0.5 + 0.5 * Math.cos(model.swimPhase))) - F.rotation.x) * p.swim;
  }
  model.fores[0].rotation.x += (-(PAT_ELBOW + PAT_FLICK * (0.5 + 0.5 * Math.sin(model.patPhase))) - model.fores[0].rotation.x) * p.bend;
  for (const F of model.fores) F.rotation.x += (-HUG_ELBOW - F.rotation.x) * p.hug;
  if (person.riding === 'bike') pedalling(model, moved);
  else if (person.riding === 'scooter') {
    model.arms[0].rotation.x = SCOOT.arm; model.arms[1].rotation.x = SCOOT.arm;
    model.fores[0].rotation.x = SCOOT.fore; model.fores[1].rotation.x = SCOOT.fore;
    model.legs[0].rotation.x = 0; model.shins[0].rotation.x = 0;
    model.legs[1].rotation.x = SCOOT.kick * Math.sin(model.phase) * p.gait - SCOOT.kick * 0.3;
  } else if (person.pushing) {
    model.arms[0].rotation.x = SCOOT.push; model.arms[1].rotation.x = SCOOT.push;
    model.fores[0].rotation.x = SCOOT.pushFore; model.fores[1].rotation.x = SCOOT.pushFore;
  } else if (person.riding) {
    model.arms[0].rotation.x = -1.1; model.arms[1].rotation.x = -1.1;
    model.fores[0].rotation.x = -0.35; model.fores[1].rotation.x = -0.35;
    model.legs[0].rotation.x = -1.05; model.legs[1].rotation.x = -1.05;
    model.shins[0].rotation.x = 1.25; model.shins[1].rotation.x = 1.25;
  } else if (p.sit > 1e-3) handsOnLap(model, person.onFloor ? 0.36 : 0.24, p.sit * (1 - p.hug));
  if (person.outfit !== undefined && (model.root.name === 'victor' || model.root.name === 'emily')) dressAs(model, person, null);
  cueing(model, person, null, dt);
  leanIn(model);
  p.hurry = ease(p.hurry || 0, person.hurry && !(person.cue && person.cue.kind) && !lying && !sitting ? 1 : 0, LEAN, k);
  if (p.hurry > 1e-3) { reachTo(model, 0, onHead(model, CROWN), p.hurry); model.head.rotation.x += 0.25 * p.hurry; model.lean.rotation.x += 0.08 * p.hurry; }
  gazing(model, person, dt);
  if (st || p.warrior > 1e-3 || p.dog > 1e-3 || p.child > 1e-3 || p.twist > 1e-3) { model.head.rotation.x = 0; stretching(model, st, k); }
  playing(model, ride, k, dt);
  ballPose(model, person, dt, KIT);
  crossfade(model, cueKey(model, person), dt, moved > 0);
  model.fresh = false;
}

function gazing(model, b, dt) {
  const q = b.noticed;
  if (!q || (!q.at && !model.gaze && !model.nod)) return;
  const L = TUNE.notice.look;
  let yaw = 0, nod = 0;
  if (q.at) {
    const dx = q.at.x - b.x, dz = q.at.z - b.z;
    yaw = Math.atan2(dx, dz) - model.root.rotation.y - model.lean.rotation.y;
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    if (Math.abs(yaw) > 2.4 && yaw * (model.gaze || 0) < 0) yaw = -yaw;
    yaw = Math.max(-L.neck, Math.min(L.neck, yaw));
    if (q.low) nod = Math.min(L.down, Math.atan2(0.6 * model.height * model.scale, Math.hypot(dx, dz))) * Math.cos(yaw);
  }
  if (model.gaze === undefined) { springTo(model, 'gaze', 0, L.ease, 0); springTo(model, 'nod', 0, L.ease, 0); }
  springTo(model, 'gaze', yaw, L.ease, dt); springTo(model, 'nod', nod, L.ease, dt);
  if (!q.at && Math.abs(model.gaze) + Math.abs(model.nod) < 1e-3) model.gaze = model.nod = 0;
  model.head.rotation.y += model.gaze; model.head.rotation.x += model.nod;
}

const CHAIN = [0.32, 0.5, 0.05], HANDLE = [0.06, 0.24, 0.36], PUMP = 0.75, DIG = { bend: 0.5, at: [0.14, -0.12, 0.44], deep: 0.16, hz: 1.1 };
function playing(model, ride, k, dt) {
  const p = model.pose, r = model.root;
  if (ride) model.play = ride.id;
  p.play = ease(p.play || 0, ride ? 1 : 0, MOVE, k);
  if (ride && ride.id !== 'sand' && ride.tilt) {
    const up = model.hip * model.scale, h = r.rotation.y, back = up * Math.sin(ride.tilt);
    r.rotation.order = 'YXZ'; r.rotation.x = ride.tilt;
    r.position.x -= Math.sin(h) * back; r.position.z -= Math.cos(h) * back; r.position.y += up * (1 - Math.cos(ride.tilt));
  } else r.rotation.x = 0;
  if (!(p.play > 1e-3) || !model.play) return;
  if (model.play === 'sand') {
    model.digT = ((model.digT || 0) + dt) % (1 / DIG.hz);
    squat(model, p.play, DIG.bend);
    for (let i = 0; i < 2; i++) {
      const w = Math.sin(2 * Math.PI * DIG.hz * model.digT + i * Math.PI), [x, y, z] = DIG.at;
      reach(model, i, (i ? -x : x), y - DIG.deep * w, z - DIG.deep * w, p.play);
    }
    return;
  }
  const on = model.play === 'rider' ? HANDLE : CHAIN;
  for (let i = 0; i < 2; i++) reach(model, i, i ? -on[0] : on[0], on[1], on[2], p.play);
  if (ride && model.play !== 'rider') for (const S of model.shins) S.rotation.x -= PUMP * ride.swing * p.play;
}

const FINGERED = new WeakMap(), FINGERS = new WeakSet();
function fingerUp(model, up) {
  if (model.foreMesh === undefined) model.foreMesh = model.fores[0].children.find(o => o.isMesh) || null;
  const m = model.foreMesh;
  if (!m) return;
  if (!FINGERS.has(m.geometry)) model.foreShape = m.geometry;
  const own = model.foreShape;
  let want = own;
  if (up) {
    want = FINGERED.get(own);
    if (!want) {
      const look = LOOKS[model.root.name] || LOOKS.victor;
      const [w, h, d] = FINGER, f = new THREE.BoxGeometry(w, h, d).translate(0, -FOREARM - 0.045 - h / 2 + 0.01, 0.02).toNonIndexed();
      want = withPart(own, f, look.skin || SKIN_);
      FINGERED.set(own, want); FINGERS.add(want);
    }
  }
  if (m.geometry !== want) m.geometry = want;
}
function withPart(g, f, colour) {
  const n = g.attributes.position.count, m = f.attributes.position.count, k = g.attributes.color.itemSize;
  const pos = new Float32Array((n + m) * 3), nrm = new Float32Array((n + m) * 3), col = new Float32Array((n + m) * k), c = new THREE.Color(colour);
  pos.set(g.attributes.position.array); pos.set(f.attributes.position.array, n * 3);
  nrm.set(g.attributes.normal.array); nrm.set(f.attributes.normal.array, n * 3);
  col.set(g.attributes.color.array);
  for (let i = n; i < n + m; i++) { col[i * k] = c.r; col[i * k + 1] = c.g; col[i * k + 2] = c.b; if (k === 4) col[i * k + 3] = 1; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, k));
  out.userData.finger = n;
  return out;
}

const DRESSED = new Map();
function dressAs(model, owner, posed) {
  const kind = model.root.name, list = outfitsOf(kind), bare = !!(posed && posed.act === 'shower');
  const cross = !!(posed && posed.act === 'makeup'), at = ((owner.outfit || 0) % list.length + list.length) % list.length;
  const robe = !!owner.gown && !bare && !owner.inBed && !owner.swimming && !(posed && posed.act === 'dress');
  const want = bare ? 'bare' : String(at) + (cross ? 'x' : '') + (robe ? 'g' : '');
  const plain = !bare && !cross && !robe && Object.keys(list[at]).length === 0;
  if (model.dressed === want || (model.dressed === undefined && plain)) return;
  const key = `${kind}:${want}`;
  let shapes = DRESSED.get(key);
  if (!shapes) {
    const t = plain ? makePerson(kind) : makePerson(kind, bare ? { bare: true } : { ...list[at], ...(cross ? { cross: true } : {}), ...(robe ? { robe: true } : {}) }, want);
    shapes = [];
    t.root.traverse(o => { if (o.isMesh) shapes.push(o.geometry); });
    DRESSED.set(key, shapes);
  }
  let i = 0;
  model.root.traverse(o => { if (o.isMesh && i < shapes.length) o.geometry = shapes[i++]; });
  model.dressed = want;
}

const OWN_JUMP = TUNE.peopleMotion.place.you;
export function poseOwner(model, owner, taut, dragged, dt = 1 / 60, dog = null) {
  unblend(model);
  const p = model.pose, bed = owner.bed, inBed = !!(owner.inBed && bed), seat = owner.seat, ground = owner.couch === 'lie' && !!owner.ground;
  const couch = owner.couch === 'lie' && !!seat && !ground;
  const down0 = inBed || couch || ground, posed = !down0 && owner.posed ? owner.posed : null;
  const floor = !!(posed && posed.act === 'stretch' && posed.pose === 'twist');
  const seated = (owner.couch === 'sit' && !!seat) || !!(posed && posed.sit) || floor;
  const cross = !!(posed && posed.act === 'makeup');
  if (model.root.name === 'victor' || model.root.name === 'emily') dressAs(model, owner, posed);
  const lazy = !!(posed && posed.act === 'lazy');
  const down = inBed || couch || ground || lazy, dizzy = !down && owner.dizzy > 0;
  const holding = !!(dog && dog.onLead) && !down, tight = holding && taut, patting = !!(dog && dog.state === 'pat') && !down;
  const w = model.was, step = model.fresh || down ? 0 : Math.hypot(owner.x - w.x, owner.z - w.z), moved = jumped(step, dt, OWN_JUMP) ? 0 : step;
  w.x = owner.x; w.z = owner.z;
  const speed = dt > 0 ? moved / dt : 0, stride = strideAt(TUNE.gait.personStride, speed, TUNE.walk);
  const tug = posed && posed.act === 'tug' ? posed : null;
  const lie = inBed || couch || dizzy || lazy ? 1 : 0, lean = tight && !tug ? (dragged ? DRAGGED : HAUL) : 0, gait = moved > 0 ? strideSwing(stride, model.leg) : 0;
  const bites = owner.bites || 0;
  model.flinch = bites !== model.bites && !model.fresh ? 1 : ease(model.flinch, 0, FLINCH_RATE, dt);
  model.bites = bites;
  const f = down ? 0 : model.flinch;
  const fends = owner.fends || 0;
  model.fend = fends !== (model.fends || 0) && !model.fresh ? 1 : ease(model.fend || 0, 0, FEND_RATE, dt);
  model.fends = fends;
  const fe = down ? 0 : model.fend;
  const arm = holding ? (tight ? -0.9 : -0.45) : 0;
  const k = model.fresh ? Infinity : dt;
  settle(model, 'lie', lie, dt); p.lean = ease(p.lean, lean, LEAN, k);
  p.gait = swingTo(model, p.gait, gait, LEAN, dt); p.arm = ease(p.arm, arm, LEAN, k); settle(model, 'bend', patting ? 1 : 0, dt);
  p.swim = ease(p.swim, owner.swimming && !down ? 1 : 0, MOVE, k);
  settle(model, 'sit', seated ? 1 : 0, dt, true);
  settle(model, 'ground', ground ? 1 : 0, dt, true);
  p.hug = ease(p.hug, owner.hug && !down && !owner.swimming ? 1 : 0, LEAN, k);
  p.cuddle = ease(p.cuddle || 0, inBed && owner.cuddling ? 1 : 0, MOVE, k);
  model.swimPhase = (model.swimPhase + 2 * Math.PI * STROKES * dt * (0.35 + 0.65 * Math.min(1, speed / (TUNE.walk * TUNE.swim.speed)))) % (2 * Math.PI);
  if (inBed) placeBody(model, bed.x + 0.3 - CUDDLE.in * p.cuddle, MATTRESS, bed.z + 0.85, dt, OWN_JUMP);
  else if (couch) placeBody(model, seat.x + seat.w / 2 - FOOT, COUCH_SEAT + BACK, seat.z - IN, dt, OWN_JUMP);
  else if (lazy) {
    const out = model.hip + LAZY.out, h = posed.heading;
    placeBody(model, posed.x + Math.sin(h) * out, BACK, posed.z + Math.cos(h) * out, dt, OWN_JUMP);
  } else placeBody(model, posed ? posed.x : owner.x, (dizzy ? BACK : 0) - SINK * p.swim - (model.hip - (cross ? CROSS_SEAT : floor ? FLOOR_SEAT : COUCH_SEAT)) * p.sit, posed ? posed.z : owner.z, dt, OWN_JUMP);
  const face = inBed ? 0 : couch ? Math.PI / 2 : posed ? posed.heading : tight || patting ? Math.atan2(dog.x - owner.x, dog.z - owner.z) : owner.heading || 0;
  turnBody(model, face, speed, !down && !dizzy && !seated && !posed && !(p.swim > 0.5), dt);
  model.root.rotation.z = CUDDLE.roll * p.cuddle;
  model.lean.rotation.x = (p.lean + FLINCH * f + SWIM_LEAN * p.swim + HUG_LEAN * p.hug) * (1 - p.lie) - Math.PI / 2 * p.lie;

  model.phase = (model.phase + 2 * Math.PI * moved / stride) % (2 * Math.PI);
  if (patting) model.patPhase = (model.patPhase + 2 * Math.PI * PATS * dt) % (2 * Math.PI);
  const s = p.gait * Math.sin(model.phase), bend = BEND * p.bend;
  const l0 = legSwing(model.phase, p.gait), l1 = legSwing(model.phase + Math.PI, p.gait);
  model.hips.rotation.x = bend;
  const legs = cross ? 0 : Math.PI / 2 * p.sit;
  model.legs[0].rotation.x = l0 - bend - KNEE * f - FEND_KNEE * fe - legs; model.legs[1].rotation.x = l1 - bend - legs;
  const stroke = p.swim * (STROKE + STROKE_SWING * Math.sin(model.swimPhase));
  model.arms[0].rotation.x = (-0.6 * s - p.bend * (REACH + PAT * Math.sin(model.patPhase)) - ARMS * f) * (1 - p.swim) - stroke;
  model.arms[1].rotation.x = (p.arm + 0.6 * s * (1 - Math.min(1, -p.arm / 0.45)) - ARMS * f) * (1 - p.swim) - stroke;
  model.arms[0].rotation.x -= FEND_ARMS * fe; model.arms[1].rotation.x -= FEND_ARMS * fe;
  model.arms[0].rotation.x = model.arms[0].rotation.x * (1 - p.hug) - HUG_REACH * p.hug;
  model.arms[1].rotation.x = model.arms[1].rotation.x * (1 - p.hug) - HUG_REACH * p.hug;
  hugArms(model, p.hug);
  const chaise = owner.couch === 'sit' && !!seat && !posed;
  const ch = settle(model, 'chaise', chaise ? 1 : 0, dt);
  limbs(model, stance(model.phase, l0, l1), model.phase, springTo(model, 'kneeW', p.gait, TUNE.peopleMotion.knee, dt), p.sit, cross || floor ? 0 : 1 - ch, dt);
  for (const S of model.shins) S.rotation.x += 0.25 * p.sit * ch;
  model.shins[0].rotation.x += FLINCH_SHIN * f + FEND_SHIN * fe;
  model.lean.rotation.x += FEND_LEAN * fe * (1 - p.lie);
  const leadW = Math.min(1, -p.arm / 0.45), tightW = Math.max(0, Math.min(1, (-p.arm - 0.45) / 0.45));
  model.fores[1].rotation.x += (-(LEAD_ELBOW - LEAD_STRAIGHT * tightW) - model.fores[1].rotation.x) * leadW;
  model.fores[0].rotation.x += (-(PAT_ELBOW + PAT_FLICK * (0.5 + 0.5 * Math.sin(model.patPhase))) - model.fores[0].rotation.x) * p.bend;
  for (const F of model.fores) F.rotation.x += (-HUG_ELBOW - F.rotation.x) * p.hug;
  for (const F of model.fores) F.rotation.x += (-(0.25 + 0.7 * (0.5 + 0.5 * Math.cos(model.swimPhase))) - F.rotation.x) * p.swim;
  const act = posed ? posed.act : null, handUp = act === 'brush' || act === 'makeup';
  p.brush = ease(p.brush || 0, handUp ? 1 : 0, LEAN, k);
  p.change = ease(p.change || 0, act === 'dress' ? 1 : 0, LEAN, k);
  if (handUp) model.handAct = act;
  const rate = 2 * Math.PI * TUNE.things.fit.brushRate * dt;
  model.brushPhase = ((model.brushPhase || 0) + rate) % (2 * Math.PI);
  model.dabPhase = ((model.dabPhase || 0) + rate * MAKEUP) % (2 * Math.PI);
  model.changePhase = ((model.changePhase || 0) + rate * CHANGE_RATE) % (2 * Math.PI);
  if (p.sit > 1e-3 && ch < 1 - 1e-3) handsOnLap(model, cross ? 0.2 : floor ? 0.36 : 0.24, p.sit * (1 - ch) * (1 - p.brush) * (1 - p.hug));
  if (p.brush > 1e-3) {
    if (model.handAct === 'makeup') {
      reachTo(model, 0, onHead(model, CHEEK, 0, 0, DAB * Math.sin(model.dabPhase)), p.brush);
      reach(model, 1, -0.05, model.head.position.y - 0.17, 0.3, p.brush);
    } else reachTo(model, 0, onHead(model, MOUTH, SCRUB * Math.sin(model.brushPhase)), p.brush);
  }
  if (p.change > 1e-3) {
    const e = 0.5 - 0.5 * Math.cos(model.changePhase), up = model.head.position.y + 0.36;
    for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * (0.09 * e - 0.07 * (1 - e)), -0.02 * (1 - e) + up * e, 0.17 * (1 - e) + 0.04 * e, p.change);
  }
  p.carry = ease(p.carry || 0, owner.carrying && !down ? 1 : 0, LEAN, k);
  if (p.carry > 1e-3) {
    for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * CARRY_HANDS[0], CARRY_HANDS[1], CARRY_HANDS[2], p.carry);
    model.lean.rotation.x -= CARRY_LEAN * p.carry;
  }
  p.bowl = ease(p.bowl || 0, (owner.bowl || owner.food) && !down ? 1 : 0, LEAN, k);
  if (p.bowl > 1e-3) for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * BOWL_HANDS[0], BOWL_HANDS[1], BOWL_HANDS[2], p.bowl);
  if (owner.hands && HELD_HANDS[owner.hands]) model.heldHands = owner.hands;
  p.hands = ease(p.hands || 0, owner.hands && HELD_HANDS[owner.hands] && !owner.bowl && !owner.food && !down ? 1 : 0, LEAN, k);
  if (p.hands > 1e-3 && model.heldHands) {
    const H = HELD_HANDS[model.heldHands];
    for (let i = 0; i < 2; i++) if (H[i]) reach(model, i, H[i][0], H[i][1], H[i][2], p.hands);
  }
  p.box = ease(p.box || 0, model.box && !down ? 1 : 0, LEAN, k);
  if (p.box > 1e-3) for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * BOX_HANDS[0], BOX_HANDS[1], BOX_HANDS[2], p.box);
  p.torch = ease(p.torch || 0, model.torch && !down ? 1 : 0, LEAN, k);
  if (p.torch > 1e-3) reach(model, 1, TORCH_HAND[0], TORCH_HAND[1], TORCH_HAND[2], p.torch);
  torchUp(model, p.torch > 0.5);
  p.call = ease(p.call || 0, owner.callT > 0 && !down ? 1 : 0, CALL_RATE, k);
  if (p.call > 1e-3) reach(model, 0, CALL_HAND[0], model.head.position.y + HEAD + CAP + CALL_HAND[1], CALL_HAND[2], p.call);
  fingerUp(model, p.call > 0.5);
  p.hand = ease(p.hand, owner.handOn && dog && !down ? 1 : 0, LEAN, k);
  if (p.hand > 1e-3 && dog) handOn(model, dog, p);
  if (model.furOn) {
    const m = owner.marks || NO_MARKS;
    for (const f of model.furOn.knee) f.visible = !!m.knee;
    for (const f of model.furOn.fur) f.visible = !!m.fur;
  }
  cueing(model, owner, dog, dt);
  leanIn(model);
  p.doze = ease(p.doze || 0, owner.dozing ? 1 : 0, MOVE, k);
  if (p.doze > 1e-3) leanBack(model, p.doze);
  p.game = ease(p.game || 0, owner.gaming && !down ? 1 : 0, MOVE, k);
  if (p.game > 1e-3) gaming(model, p.game);
  p.collar = ease(p.collar || 0, !!(dog && dog.collar) && !down ? 1 : 0, LEAN, k);
  if (p.collar > 1e-3 && dog) atCollar(model, dog, p.collar);
  stretching(model, posed && posed.act === 'stretch' ? posed.pose : null, k);
  sitGround(model, p.ground);
  p.lazy = ease(p.lazy || 0, lazy ? 1 : 0, MOVE, k);
  lazying(model, p.lazy);
  tugging(model, tug, k, dt);
  cuddling(model, p.cuddle);
  crossfade(model, cueKey(model, owner), dt, moved > 0);
  drawnBy.set(owner, model);
  model.fresh = false;
}

function pedalling(model, moved) {
  const B = BIKE, b = B.bend, T = model.thigh, Ls = model.hip - T, cb = Math.cos(b), sb = Math.sin(b);
  model.pedal = ((model.pedal || 0) + moved * B.cadence) % (2 * Math.PI);
  model.hips.rotation.x = b;
  for (let i = 0; i < 2; i++) {
    const a = model.pedal + i * Math.PI, dy = B.bb[1] + B.crank * Math.cos(a) - B.seat, dz = B.bb[2] + B.crank * Math.sin(a);
    const D = Math.min(T + Ls - 1e-3, Math.max(Math.abs(T - Ls) + 1e-3, Math.hypot(dy, dz)));
    const down = Math.atan2(dz, -dy), up = Math.acos(Math.max(-1, Math.min(1, (T * T + D * D - Ls * Ls) / (2 * T * D))));
    const knee = Math.acos(Math.max(-1, Math.min(1, (T * T + Ls * Ls - D * D) / (2 * T * Ls))));
    model.legs[i].rotation.x = -(down + up) - b;
    model.shins[i].rotation.x = Math.PI - knee;
  }
  const [bx, by, bz] = B.bars, y = by - B.seat;
  for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * bx, y * cb + bz * sb, -y * sb + bz * cb);
  model.head.rotation.x = -b * 0.8;
}

function lazying(model, e) {
  if (!(e > 1e-3)) return;
  const a = LAZY.knee, knee = a + Math.PI / 2;
  for (let i = 0; i < 2; i++) {
    model.legs[i].rotation.x += (-a - model.legs[i].rotation.x) * e;
    model.shins[i].rotation.x += (knee - model.shins[i].rotation.x) * e;
  }
  reachTo(model, 0, onHead(model, NAPE), e); reachTo(model, 1, onHead(model, [-NAPE[0], NAPE[1], NAPE[2]]), e);
  model.head.rotation.x = -0.15 * e;
}

const TORCHED = new WeakMap(), TORCHES = new WeakSet();
function torchUp(model, up) {
  if (model.torchMesh === undefined) model.torchMesh = model.fores[1].children.find(o => o.isMesh) || null;
  const m = model.torchMesh;
  if (!m) return;
  if (!TORCHES.has(m.geometry)) model.torchShape = m.geometry;
  const own = model.torchShape;
  let want = own;
  if (up) {
    want = TORCHED.get(own);
    if (!want) {
      const [w, h, d] = TORCH.body, [lw, lh, ld] = TORCH.lens, y = -FOREARM - 0.02 - h / 2;
      const body = new THREE.BoxGeometry(w, h, d).translate(0, y, 0.035).toNonIndexed();
      const lens = new THREE.BoxGeometry(lw, lh, ld).translate(0, y - h / 2 - lh / 2, 0.035).toNonIndexed();
      want = withPart(withPart(own, body, TORCH.dark), lens, TORCH.glow);
      TORCHED.set(own, want); TORCHES.add(want);
    }
  }
  if (m.geometry !== want) m.geometry = want;
}

function sitGround(model, e) {
  if (!(e > 1e-3)) return;
  const T = model.thigh, L = model.hip - T, a = GROUND.thigh, lean = GROUND.lean;
  const knee = GROUND.hip - T * Math.cos(a), b = a - Math.acos(Math.max(-1, Math.min(1, knee / L)));
  model.lean.position.y -= (model.hip - GROUND.hip) * e;
  model.hips.rotation.x += lean * e;
  for (let i = 0; i < 2; i++) {
    model.legs[i].rotation.x += (-a - lean - model.legs[i].rotation.x) * e;
    model.shins[i].rotation.x += (b - model.shins[i].rotation.x) * e;
  }
  const bow = GROUND.head * e, [hx, hy, hz] = GROUND.hand, c = Math.cos(bow), s = Math.sin(bow);
  model.head.rotation.x += bow;
  for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * hx, model.head.position.y + hy * c - hz * s, hy * s + hz * c, e);
}

const STRETCH_RATE = 3;
const WARRIOR = { front: 0.6, knee: 0.9, back: 0.45, drop: 0.1, arm: 0.85 };
const DOG = { lean: 0.65, hips: 1.75, arms: -3.1, elbow: 0.2 };
const CHILD = { hipY: 0.24, knee: 0.06, fold: 1.7, shin: 1.5 };
const TWIST = 0.95;
function stretching(model, pose, k) {
  const p = model.pose;
  for (const key of ['warrior', 'dog', 'child', 'twist']) p[key] = ease(p[key] || 0, pose === key ? 1 : 0, STRETCH_RATE, k);
  const { warrior, dog, child, twist } = p, A = model.arms, L = model.legs, S = model.shins, F = model.fores;
  for (const leg of L) leg.rotation.order = twist > 1e-3 ? 'YXZ' : 'XYZ';
  model.hips.rotation.y = TWIST * twist;
  for (const leg of L) leg.rotation.y = -TWIST * twist;
  if (!(warrior > 1e-3 || dog > 1e-3 || child > 1e-3 || twist > 1e-3)) return;
  if (dog > 1e-3) {
    model.lean.rotation.x += DOG.lean * dog;
    model.hips.rotation.x += DOG.hips * dog;
    for (let i = 0; i < 2; i++) { L[i].rotation.x -= DOG.hips * dog; A[i].rotation.x += (DOG.arms - A[i].rotation.x) * dog; F[i].rotation.x -= DOG.elbow * dog; }
    model.head.rotation.x -= 0.5 * dog;
  }
  if (child > 1e-3) {
    const hipY = CHILD.hipY, T = model.thigh, a = Math.acos(Math.min(1, Math.max(0, (hipY - CHILD.knee) / T)));
    model.lean.position.y = -(model.hip - hipY) * child;
    model.hips.rotation.x += CHILD.fold * child;
    for (let i = 0; i < 2; i++) {
      L[i].rotation.x -= (a + CHILD.fold) * child; S[i].rotation.x += (Math.PI / 2 + a - 0.1) * child;
      A[i].rotation.x += (-Math.PI / 2 - CHILD.fold - A[i].rotation.x) * child;
    }
  }
  if (warrior > 1e-3) {
    const W = WARRIOR, w = warrior;
    model.lean.position.y -= W.drop * w;
    L[0].rotation.x -= W.front * w; S[0].rotation.x += W.knee * w; L[1].rotation.x += W.back * w;
    for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * W.arm, A[i].position.y, 0, w);
  }
  if (twist > 1e-3) {
    reach(model, 0, -0.35, 0.0, 0.14, twist);
    reach(model, 1, 0.4, -0.05, 0.1, twist);
  }
}

const TUG = { lean: 0.32, hunch: 0.35, knee: 0.3, skid: 0.4, judder: 0.06, hz: 6, grip: [-0.03, 0.14, 0.34], fore: [-0.01, 0.02, 0.48] },
  SKID_RATE = 10;
function tugging(model, tug, k, dt) {
  const p = model.pose;
  p.tug = ease(p.tug || 0, tug ? 1 : 0, LEAN, k);
  p.tugLean = ease(p.tugLean || 0, tug ? tug.lean : 0, LEAN, k);
  p.skid = ease(p.skid || 0, tug && tug.skid ? 1 : 0, SKID_RATE, k);
  const w = p.tug, L = model.legs, S = model.shins;
  if (!(w > 1e-3)) return;
  model.skidPhase = ((model.skidPhase || 0) + 2 * Math.PI * TUG.hz * dt) % (2 * Math.PI);
  const hunch = TUG.hunch * Math.max(0, (p.tugLean - TUNE.tug.lean) / (1 - TUNE.tug.lean)), judder = TUG.judder * p.skid * Math.sin(model.skidPhase);
  model.lean.rotation.x -= TUG.lean * p.tugLean * w;
  model.hips.rotation.x += hunch * w;
  model.head.rotation.x += 0.5 * hunch * w;
  for (let i = 0; i < 2; i++) {
    L[i].rotation.x -= (hunch + TUG.knee + TUG.skid * p.skid) * w + (i ? judder : -judder);
    S[i].rotation.x += 2 * TUG.knee * w;
  }
  reach(model, 1, TUG.grip[0], TUG.grip[1], TUG.grip[2], w);
  reach(model, 0, TUG.fore[0], TUG.fore[1], TUG.fore[2], w);
}

const WALK_KNEE = 1.5, KNEE_REST = 0.04, BOB = 0.7;
const LEAD_ELBOW = 0.6, LEAD_STRAIGHT = 0.4;
const PAT_ELBOW = 0.1, PAT_FLICK = 0.25;
const HUG_ELBOW = 0.8, FLINCH_SHIN = 1.6;
const SQUAT = [1.0, 1.9];
const ELBOW = 0.14, ELBOW_SWING = 0.55;
const BREATH_HZ = 0.25, BREATH = 0.03;
function limbs(model, s, phase, gait, sit, hangShins, step) {
  const knee = WALK_KNEE * gait, c = Math.cos(phase);
  model.shins[0].rotation.set(KNEE_REST + knee * Math.max(0, -c) + +hangShins * Math.PI / 2 * sit, 0, 0);
  model.shins[1].rotation.set(KNEE_REST + knee * Math.max(0, c) + +hangShins * Math.PI / 2 * sit, 0, 0);
  model.hips.position.y = model.hip - BOB * model.hip * (1 - Math.cos(s)) * (1 - sit);
  for (let i = 0; i < 2; i++) {
    const A = model.arms[i];
    A.rotation.y = 0;
    model.fores[i].rotation.set(-ELBOW - ELBOW_SWING * Math.max(0, -A.rotation.x), 0, 0);
  }
  model.breathT = ((model.breathT || 0) + (step || 0)) % (1 / BREATH_HZ);
  model.breath = Math.sin(2 * Math.PI * BREATH_HZ * model.breathT) * Math.max(0, 1 - gait / 0.15) * (1 - sit);
}

const _u = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _z = new THREE.Vector3();
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _M = new THREE.Matrix4(), _Q = new THREE.Quaternion();
function reach(model, i, x, y, z, w = 1) {
  if (!(w > 1e-3)) return;
  const A = model.arms[i], F = model.fores[i], side = i === 0 ? 1 : -1, L1 = UPPER, L2 = FOREARM;
  _u.set(x, y, z).sub(A.position);
  const d = _u.length(), D = Math.min(L1 + L2 - 1e-3, Math.max(Math.abs(L1 - L2) + 1e-3, d));
  _u.divideScalar(d || 1);
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _n.set(side * 0.7, -1, -0.5); _n.addScaledVector(_u, -_n.dot(_u)).normalize();
  _e.copy(_u).multiplyScalar(a).addScaledVector(_n, h).divideScalar(L1);
  _f.copy(_u).multiplyScalar(D).addScaledVector(_e, -L1).divideScalar(L2);
  const bend = Math.acos(Math.max(-1, Math.min(1, _e.dot(_f))));
  _z.copy(_f).addScaledVector(_e, -_e.dot(_f));
  if (_z.lengthSq() < 1e-8) _z.copy(_n).negate().addScaledVector(_e, _e.dot(_n));
  _z.normalize();
  _y.copy(_e).negate(); _x.crossVectors(_y, _z);
  _Q.setFromRotationMatrix(_M.makeBasis(_x, _y, _z));
  A.quaternion.slerp(_Q, Math.min(1, w));
  F.rotation.x += (-bend - F.rotation.x) * Math.min(1, w);
  F.rotation.y *= 1 - Math.min(1, w); F.rotation.z *= 1 - Math.min(1, w);
}
function handsOnLap(model, ahead, w) {
  for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * 0.13, 0.1, ahead, w);
}
function squat(model, e, bend) {
  const T = model.thigh, L = model.hip - T;
  model.hips.rotation.x += bend * e;
  for (let i = 0; i < 2; i++) { model.legs[i].rotation.x += -(SQUAT[0] + bend) * e; model.shins[i].rotation.x += SQUAT[1] * e; }
  model.lean.position.y = -(model.hip - T * Math.cos(SQUAT[0] * e) - L * Math.cos((SQUAT[1] - SQUAT[0]) * e));
}
const MOUTH = [0, 0.075, 0.165], EAR = [0.125, 0.115, 0.0], CHEEK = [0.075, 0.12, 0.15], CHEST = [0, -0.2, 0.16];
const BROW = [0.03, 0.2, 0.17], NAPE = [0.09, 0.17, -0.12];
const VISOR = [0.03, 0.23, 0.26];
const CROWN = [0.02, 0.33, 0.03];
const onHead = (model, [x, y, z], dx = 0, dy = 0, dz = 0) => [x + dx, model.head.position.y + y + dy, z + dz];
function reachTo(model, i, at, w = 1) { reach(model, i, at[0], at[1], at[2], w); }
function leanBack(model, e) {
  model.lean.rotation.x += -0.22 * e;
  reachTo(model, 0, onHead(model, NAPE), e); reachTo(model, 1, onHead(model, [-NAPE[0], NAPE[1], NAPE[2]]), e);
  model.head.rotation.x = -0.25 * e;
}

const MOOD_TILT = 0.1;
const STARE_NECK = 1.1;
const BLOCK = { ahead: 0.45, apart: 0.32, drop: 0.9 };
const FILM = 0.08;
const TOWEL_UP = 0.42;
const HELD = 6;
const GLANCE_IN = 0.12;
const SLOW_TURN = 0.8, TURN_BODY = 0.5;
const PAD = { x: 0.1, drop: 0.38, ahead: 0.3 };
function holding(model, kind, e, ph, hy) {
  if (kind === 'stir') {
    reach(model, 0, 0.06 + 0.07 * Math.cos(ph * 5), hy - 0.52, 0.34 + 0.07 * Math.sin(ph * 5), e);
    model.head.rotation.x += 0.3 * e;
    model.lean.rotation.x += 0.05 * e;
  } else {
    const lift = 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.6);
    reach(model, 1, -0.12 + 0.1 * lift, hy - 0.3 + 0.37 * lift, 0.27 - 0.1 * lift, e);
    model.head.rotation.x += (0.15 - 0.3 * lift) * e;
  }
}
function gaming(model, e) {
  const ph = model.cuePh || 0, hy = model.head.position.y;
  for (const [i, side, off] of [[0, 1, 0], [1, -1, 1.7]]) reach(model, i, side * PAD.x + 0.004 * Math.sin(ph * 17 + off), hy - PAD.drop + 0.007 * Math.sin(ph * 13 + off), PAD.ahead + 0.004 * Math.sin(ph * 11 + off), e);
  model.lean.rotation.x += -0.07 * e;
  model.head.rotation.x += -0.1 * e;
}
function cueing(model, b, dog = null, dt = 1 / 60) {
  const c = b.cue, A = model.arms, Fo = model.fores, hy = model.head.position.y;
  model.head.rotation.x = -MOOD_TILT * (b.moodLook || 0) + 0.4 * BREATH * (model.breath || 0);
  model.head.rotation.y = 0;
  model.lean.rotation.z = 0.3 * BREATH * (model.breath || 0);
  model.lean.rotation.y = 0;
  model.wipe = null;
  const ph = model.cuePh = (model.cuePh || 0) + dt, held = c && (c.kind === 'stir' || c.kind === 'eat') ? c.kind : '';
  if (held) { model.heldK = held; model.heldE = Math.min(1, (model.heldE || 0) + HELD * dt); }
  else model.heldE = Math.max(0, (model.heldE || 0) - HELD * dt);
  if (model.heldE > 1e-3) holding(model, model.heldK, model.heldE, ph, hy);
  const stumbling = !!c && c.kind === 'stumble';
  if (stumbling) model.stumbleK = Math.max(0, 1 - c.t / Math.max(c.dur, 1e-6));
  springTo(model, 'stumbleE', stumbling ? 1 : 0, 1.4 * TUNE.leadFeel.stumbleEase, dt);
  if (model.stumbleE > 1e-3) {
    const to = -2.6 * (model.stumbleK || 0) - 0.4;
    for (const arm of A) arm.rotation.x += (to - arm.rotation.x) * model.stumbleE;
  }
  if (!c || !c.kind) { model.lean.position.y = 0; return; }
  const u = c.t, k = Math.max(0, 1 - u / Math.max(c.dur, 1e-6));
  model.lean.position.y = 0;
  switch (c.kind) {
    case 'clap': {
      const s = Math.sin(u * 16), gap = 0.03 + 0.07 * (0.5 + 0.5 * s);
      reach(model, 0, gap, hy - 0.22, 0.3); reach(model, 1, -gap, hy - 0.22, 0.3);
      if (u < 0.35) model.lean.position.y = 0.12 * Math.sin(Math.PI * u / 0.35);
      model.head.rotation.x = -0.2;
      break;
    }
    case 'folded': case 'lookout': case 'huddle': case 'freeze': case 'hide': case 'shifty': {
      const e = inOut(u, c.dur, c.kind === 'freeze' ? 0.08 : 0.35, 0.3), side = c.how === 'left' ? 1 : c.how === 'right' ? -1 : 0;
      if (c.kind === 'folded') { reach(model, 0, -0.1, hy - 0.3, 0.17, e); reach(model, 1, 0.1, hy - 0.25, 0.2, e); model.lean.rotation.z -= side * 0.13 * e; model.legs[side > 0 ? 1 : 0].rotation.x -= 0.22 * e; model.head.rotation.y = 0.5 * Math.sin(u * 0.55) * e; }
      if (c.kind === 'lookout') { const y = 1.15 * Math.sin(u * 1.35); model.head.rotation.y = y * e; model.lean.rotation.y = 0.28 * y * e; reachTo(model, 0, onHead(model, BROW), e); A[1].rotation.x = 0.1 * e; }
      if (c.kind === 'huddle') { model.lean.rotation.x += 0.2 * e; model.head.rotation.x = 0.22 * e; reach(model, 0, -0.02, hy - 0.06, 0.2, e); model.head.rotation.y = 0.25 * Math.max(0, Math.sin(u * 1.9)) * e; }
      if (c.kind === 'shifty') { const y = 1.3 * Math.sin(u * 2.85); model.head.rotation.y = y * e; model.lean.rotation.y = 0.2 * y * e; model.lean.rotation.x += 0.1 * e; }
      if (c.kind === 'freeze') { A[0].rotation.z = 0.16 * e; A[1].rotation.z = -0.16 * e; Fo[0].rotation.x = Fo[1].rotation.x = -0.35 * e; model.head.rotation.x = -0.1 * e; model.lean.rotation.x -= 0.05 * e; }
      if (c.kind === 'hide') { reach(model, 0, 0.06, hy - 0.2, 0.2, e); reach(model, 1, -0.05, hy - 0.16, 0.24, e); model.head.rotation.x = 0.35 * e; model.lean.rotation.x += 0.12 * e; model.head.rotation.y = 0.55 * Math.max(0, Math.sin(u * 1.1 - 0.6)) * e; }
      break;
    }
    case 'clutch':
      A[0].rotation.x = -2.2 - 0.3 * Math.sin(u * 14); A[1].rotation.x = -2.0 + 0.3 * Math.sin(u * 14);
      A[0].rotation.z = -0.35; A[1].rotation.z = 0.35;
      model.lean.rotation.x += -0.22 * k;
      break;
    case 'windmill': {
      const s = u * 15;
      A[0].rotation.x = s; A[1].rotation.x = -s + Math.PI;
      model.lean.rotation.x += -0.3 * k;
      break;
    }
    case 'crouch': {
      const e = inOut(u, c.dur, 0.3, 0.3);
      squat(model, e, 0.25);
      break;
    }
    case 'wipe': {
      const e = inOut(u, c.dur, 0.3, 0.3);
      squat(model, WIPE.deep * e, WIPE.bend / WIPE.deep);
      wiping(model, b, c, u, e);
      model.head.rotation.x = 0.4 * e;
      break;
    }
    case 'block': {
      const e = inOut(u, c.dur, 0.08, 0.2);
      for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * BLOCK.apart, hy - BLOCK.drop, BLOCK.ahead, e);
      model.lean.rotation.x += 0.12 * e;
      break;
    }
    case 'stumble':
      model.lean.rotation.x += 0.4 * Math.sin(Math.PI * Math.min(1, u / c.dur));
      break;
    case 'toss':
      A[1].rotation.x = -1.6 * Math.sin(Math.PI * Math.min(1, u / c.dur));
      break;
    case 'bag': {
      const e = inOut(u, c.dur, 0.3, 0.25), tie = u > c.dur - 0.45 ? Math.sin((u - c.dur + 0.45) * 30) : 0;
      squat(model, e, 0.45);
      A[0].rotation.x = -0.9 * e - 0.3 * Math.max(0, tie); A[0].rotation.z = 0.25 * tie; Fo[0].rotation.x = -0.1 * e;
      model.head.rotation.x = 0.35 * e;
      break;
    }
    case 'drop':
      A[0].rotation.x = -1.7 * Math.sin(Math.PI * Math.min(1, u / c.dur)); A[0].rotation.z = 0;
      break;
    case 'point':
      if (c.how === 'at') {
        const h = model.root.rotation.y, dx = c.lx - b.x, dz = c.lz - b.z, r = Math.hypot(dx, dz) || 1;
        const lx = (dx * Math.cos(h) - dz * Math.sin(h)) / r, lz = (dx * Math.sin(h) + dz * Math.cos(h)) / r, i = lx >= 0 ? 0 : 1;
        const S = A[i].position, jab = 0.04 * Math.sin(u * 9);
        reach(model, i, S.x + lx * (0.7 + jab), S.y - 0.12, S.z + lz * (0.7 + jab));
        model.head.rotation.x = -0.06 + 0.05 * Math.sin(u * 7);
        break;
      }
      A[0].rotation.x = -1.45 + 0.08 * Math.sin(u * 5); A[0].rotation.z = 0; Fo[0].rotation.x = -0.05;
      model.head.rotation.x = 0.12;
      break;
    case 'wag':
      A[0].rotation.x = -2.1; A[0].rotation.z = 0.2; Fo[0].rotation.set(-0.7, 0, 0.35 * Math.sin(u * 16));
      A[1].rotation.x = 0.15; A[1].rotation.z = -0.45;
      model.head.rotation.x = -0.05 * Math.sin(u * 8);
      break;
    case 'hips':
      for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * (model.width / 2 + 0.03), -0.02, 0.03);
      model.lean.rotation.x += -0.08;
      model.head.rotation.x = 0.1 * Math.sin(u * 3);
      break;
    case 'nod':
      model.head.rotation.x = 0.4 * Math.abs(Math.sin(u * 6)) * k;
      A[0].rotation.z = 0; A[1].rotation.z = 0;
      break;
    case 'shake':
      model.head.rotation.y = 0.45 * Math.sin(u * 13) * Math.min(1, (c.dur - u) / 0.4 + 0.0001);
      model.head.rotation.x = 0.1;
      break;
    case 'phone': {
      const e = inOut(u, c.dur, 0.3, 0.3);
      reachTo(model, 0, onHead(model, EAR), e);
      model.head.rotation.x = 0.12 * e;
      break;
    }
    case 'wince': {
      const e = inOut(u, c.dur, 0.15, 0.3);
      reachTo(model, 0, onHead(model, CHEEK, -0.02, 0, 0.01), e);
      reachTo(model, 1, onHead(model, [-CHEEK[0], CHEEK[1], CHEEK[2]], 0.02, 0, 0.01), e);
      model.head.rotation.x = 0.35 * e;
      model.lean.rotation.x += -0.08 * e;
      break;
    }
    case 'squint': {
      const e = inOut(u, c.dur, 0.2, 0.3);
      reachTo(model, 0, onHead(model, VISOR), e);
      model.head.rotation.x = 0.18 * e; model.head.rotation.y = 0.12 * e;
      model.lean.rotation.x += 0.04 * e;
      break;
    }
    case 'yawn': {
      const e = Math.sin(Math.PI * Math.min(1, u / c.dur));
      A[0].rotation.x = -3.0 * e; A[1].rotation.x = -3.0 * e; A[0].rotation.z = 0.2 * e; A[1].rotation.z = -0.2 * e;
      Fo[0].rotation.x = Fo[1].rotation.x = -0.6 * e;
      model.head.rotation.x = -0.35 * e;
      model.lean.rotation.x += -0.06 * e;
      break;
    }
    case 'sip': {
      const e = inOut(u, c.dur, 0.3, 0.3), lift = Math.abs(Math.sin(Math.PI * 2 * u / c.dur));
      reach(model, 1, -0.12 + 0.1 * lift, hy - 0.3 + 0.37 * lift, 0.27 - 0.1 * lift, e);
      model.head.rotation.x = -0.15 * lift * e;
      break;
    }
    case 'wave': {
      const e = Math.sin(Math.PI * Math.min(1, u / c.dur));
      A[0].rotation.x = -2.6 * e; A[0].rotation.z = 0.35 * e;
      Fo[0].rotation.set(-0.35 * e, 0, 0.5 * Math.sin(u * 14) * e);
      model.head.rotation.x = -0.1 * e;
      break;
    }
    case 'ruffle': {
      const e = inOut(u, c.dur, 0.3, 0.3);
      squat(model, e, 0.35);
      A[0].rotation.x = (-0.85 + 0.15 * Math.sin(u * 18)) * e; A[0].rotation.z = 0.12 * Math.sin(u * 14) * e;
      model.head.rotation.x = 0.3 * e;
      break;
    }
    case 'laugh': {
      model.head.rotation.x = (-0.28 - 0.08 * Math.sin(u * 16)) * k;
      model.lean.position.y = 0.025 * Math.abs(Math.sin(u * 16)) * k;
      model.lean.rotation.x += -0.08 * k;
      break;
    }
    case 'aww': {
      const e = inOut(u, c.dur, 0.4, 0.5);
      model.head.rotation.x = 0.45 * e;
      reachTo(model, 0, [0.03, hy + CHEST[1], CHEST[2]], e);
      break;
    }
    case 'spin': {
      const s = Math.min(1, u / c.dur), e = s * s * (3 - 2 * s);
      model.lean.rotation.y = 2 * Math.PI * e;
      model.lean.position.y = 0.04 * Math.sin(Math.PI * s);
      break;
    }
    case 'smile': {
      const e = Math.sin(Math.PI * Math.min(1, u / c.dur));
      model.head.rotation.x = (-0.2 + 0.06 * Math.sin(u * 14)) * e;
      model.lean.position.y = 0.03 * Math.abs(Math.sin(u * 10)) * e;
      break;
    }
    case 'sigh': {
      const e = Math.sin(Math.PI * Math.min(1, u / c.dur));
      model.head.rotation.x = 0.42 * e;
      model.lean.rotation.x += 0.1 * e; model.lean.position.y = -0.04 * e;
      A[0].rotation.x = 0.12 * e; A[1].rotation.x = 0.12 * e; A[0].rotation.z = 0; A[1].rotation.z = 0;
      Fo[0].rotation.x = Fo[1].rotation.x = -0.03;
      break;
    }
    case 'stagger': {
      const e = inOut(u, c.dur, 0.2, 0.4);
      model.lean.rotation.z = 0.2 * Math.sin(u * 7) * e;
      model.lean.rotation.x += -0.14 * e;
      A[0].rotation.x = -0.55 * e; A[1].rotation.x = -0.55 * e; A[0].rotation.z = 1.0 * e; A[1].rotation.z = -1.0 * e;
      model.head.rotation.x = 0.18 * Math.sin(u * 5) * e;
      break;
    }
    case 'rub': {
      const e = inOut(u, c.dur, 0.3, 0.3);
      reach(model, 0, 0.05 + 0.03 * Math.sin(u * 13), hy + 0.2, -0.1, e);
      model.head.rotation.x = (u < c.dur * 0.45 ? 0.3 : -0.08) * e;
      break;
    }
    case 'shout': {
      const e = inOut(u, c.dur, 0.15, 0.25);
      reachTo(model, 1, onHead(model, MOUTH, -0.03, 0, 0.02), e);
      A[0].rotation.x = -2.8 * e; A[0].rotation.z = (0.35 + 0.3 * Math.sin(u * 12)) * e; Fo[0].rotation.x = -0.25 * e;
      model.head.rotation.x = -0.18 * e;
      model.lean.rotation.x += 0.08 * e;
      break;
    }
    case 'yuck': {
      const e = inOut(u, c.dur, 0.12, 0.35);
      model.lean.rotation.x += -0.2 * e;
      A[0].rotation.x = (-1.2 + 0.2 * Math.sin(u * 22)) * e; A[0].rotation.z = 0.35 * e; Fo[0].rotation.x = (-0.9 + 0.4 * Math.sin(u * 22)) * e;
      A[1].rotation.x = -1.0 * e; A[1].rotation.z = -0.3 * e; Fo[1].rotation.x = -0.9 * e;
      model.head.rotation.x = -0.2 * e;
      break;
    }
    case 'waft': {
      const e = inOut(u, c.dur, 0.2, 0.3);
      if (c.how === 'towel') {
        reach(model, 1, -0.12 + 0.16 * Math.sin(u * 9), hy + TOWEL_UP, 0.16, e);
        reach(model, 0, 0.04, 0.02, 0.17, e);
        model.head.rotation.x = -0.35 * e;
        break;
      }
      reach(model, 1, -0.04 + 0.08 * Math.sin(u * 16), hy + 0.1, 0.24, e);
      reach(model, 0, 0.02, 0.02, 0.17, e);
      model.head.rotation.x = 0.22 * e;
      model.lean.rotation.x += -0.1 * e;
      break;
    }
    case 'clip': {
      const sn = Math.sin(u * 9);
      reach(model, 0, 0.1, hy - 0.33, 0.44 + 0.04 * sn); reach(model, 1, -0.1, hy - 0.33, 0.44 - 0.04 * sn);
      model.head.rotation.x = -0.12;
      break;
    }
    case 'hose': {
      const e = inOut(u, c.dur, 0.2, 0.25), s = Math.sin(u * 3);
      reach(model, 1, -0.08 + 0.05 * s, hy - 0.42, 0.4, e); reach(model, 0, 0.06, hy - 0.62, 0.24, e);
      model.head.rotation.x = 0.15 * e;
      break;
    }
    case 'broom': case 'mop': {
      const e = inOut(u, c.dur, 0.2, 0.25);
      const s = c.kind === 'broom' ? Math.sin(u * 7) : 0, push = c.kind === 'mop' ? Math.sin(Math.PI * Math.min(1, u / c.dur)) : 0;
      reach(model, 1, -0.02 + 0.1 * s, hy - 0.45, 0.28 + 0.12 * push, e); reach(model, 0, 0.04 + 0.16 * s, hy - 0.7, 0.36 + 0.16 * push, e);
      model.lean.rotation.x += (0.12 + 0.1 * push) * e;
      model.head.rotation.x = 0.3 * e;
      break;
    }
    case 'net': {
      const e = inOut(u, c.dur, 0.2, 0.25), s = Math.sin(u * 2.5);
      reach(model, 1, -0.05 + 0.08 * s, hy - 0.3, 0.42, e); reach(model, 0, 0.06 + 0.08 * s, hy - 0.5, 0.34, e);
      model.lean.rotation.x += 0.1 * e;
      model.head.rotation.x = 0.25 * e;
      break;
    }
    case 'peg': {
      const e = inOut(u, c.dur, 0.2, 0.25), s = Math.sin(u * 8);
      reach(model, 0, 0.12, hy - 0.02 + 0.05 * s, 0.3, e); reach(model, 1, -0.12, hy - 0.02 - 0.05 * s, 0.3, e);
      model.head.rotation.x = -0.2 * e;
      break;
    }
    case 'weed': {
      const e = inOut(u, c.dur, 0.15, 0.2), k1 = Math.min(1, u / c.dur);
      squat(model, e, 0.5);
      A[1].rotation.x = -(0.55 + 0.9 * Math.max(0, Math.sin(Math.PI * (k1 - 0.45) / 0.55))) * e; A[1].rotation.z = 0;
      Fo[1].rotation.x = -0.15 * e;
      model.head.rotation.x = 0.4 * e;
      break;
    }
    case 'bowl': {
      const e = inOut(u, c.dur, 0.25, 0.25);
      squat(model, e, 0.45);
      for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * 0.13, hy - 0.72, 0.36, e);
      model.head.rotation.x = 0.45 * e;
      break;
    }
    case 'sink': {
      const e = inOut(u, c.dur, 0.2, 0.25);
      for (const [i, side] of [[0, 1], [1, -1]]) reach(model, i, side * 0.13, hy - 0.42, 0.5, e);
      model.lean.rotation.x += 0.14 * e;
      model.head.rotation.x = 0.4 * e;
      break;
    }
    case 'pour': {
      const e = inOut(u, c.dur, 0.25, 0.25);
      squat(model, 0.6 * e, 0.3);
      reach(model, 1, -0.06, hy - 0.5, 0.34, e);
      model.head.rotation.x = 0.35 * e;
      break;
    }
    case 'type': {
      const e = inOut(u, c.dur, 0.15, 0.2);
      reach(model, 0, 0.13, hy - 0.56 + 0.03 * Math.abs(Math.sin(u * 31)), 0.34, e);
      reach(model, 1, -0.13, hy - 0.56 + 0.03 * Math.abs(Math.sin(u * 27 + 1)), 0.34, e);
      model.head.rotation.x = 0.32 * e;
      model.lean.rotation.x += 0.08 * e;
      break;
    }
    case 'facepalm': {
      const e = inOut(u, c.dur, 0.2, 0.3);
      reachTo(model, 0, onHead(model, BROW), e);
      model.head.rotation.x = 0.4 * e;
      model.lean.rotation.x += 0.06 * e;
      break;
    }
    case 'headdesk': {
      const down = Math.min(1, u / 0.35), e = down * down * Math.min(1, (c.dur - u) / 0.35 + 0.0001);
      const bump = u > 0.35 && u < 0.5 ? 0.04 * Math.sin(Math.PI * (u - 0.35) / 0.15) : 0;
      model.lean.rotation.x += (0.62 - bump) * e;
      model.head.rotation.x = 0.55 * e;
      reach(model, 0, 0.2, hy - 0.5, 0.42, e); reach(model, 1, -0.2, hy - 0.5, 0.42, e);
      break;
    }
    case 'taichi': {
      const e = inOut(u, c.dur, 0.6, 0.6), w = Math.sin(Math.PI * Math.min(1, u / c.dur));
      A[0].rotation.x = -1.4 * w * e; A[1].rotation.x = -1.4 * w * e;
      A[0].rotation.z = 0.55 * w * w * e; A[1].rotation.z = -0.55 * w * w * e;
      Fo[0].rotation.x = Fo[1].rotation.x = -0.35 * e;
      model.head.rotation.x = 0.06 * e;
      break;
    }
    case 'armsUp': {
      const e = inOut(u, c.dur, 0.4, 0.5);
      A[0].rotation.x = -3.0 * e; A[1].rotation.x = -3.0 * e; A[0].rotation.z = 0.15 * e; A[1].rotation.z = -0.15 * e;
      Fo[0].rotation.x = Fo[1].rotation.x = -0.25 * e;
      model.lean.rotation.x += -0.14 * e;
      model.head.rotation.x = -0.32 * e;
      break;
    }
    case 'checkPhone': {
      const e = inOut(u, c.dur, 0.35, 0.35);
      reach(model, 0, 0.05, hy + CHEST[1] - 0.08 + 0.01 * Math.sin(u * 9), CHEST[2] + 0.1, e);
      model.head.rotation.x = 0.45 * e;
      model.lean.rotation.x += 0.04 * e;
      break;
    }
    case 'headScratch': {
      const e = inOut(u, c.dur, 0.3, 0.3);
      reachTo(model, 0, onHead(model, NAPE, 0.012 * Math.sin(u * 22), 0, 0.008 * Math.sin(u * 17)), e);
      model.head.rotation.x = 0.1 * e; model.head.rotation.z = 0.12 * e;
      break;
    }
    case 'highFive': {
      const e = inOut(u, c.dur, 0.25, 0.25);
      A[0].rotation.x = -2.6 * e; A[0].rotation.z = 0.1 * e; Fo[0].rotation.x = -0.12 * e;
      model.head.rotation.x = -0.1 * e;
      break;
    }
    case 'film': {
      const e = inOut(u, c.dur, 0.3, 0.3);
      reach(model, 0, 0.07, hy + FILM, 0.4, e); reach(model, 1, -0.07, hy + FILM, 0.4, e);
      model.head.rotation.x = -0.05 * e;
      break;
    }
    case 'stare': {
      if (c.how === 'catch' && dog) {
        const s = Math.min(1, u / SLOW_TURN), e = s * s * (3 - 2 * s), out = Math.min(1, (c.dur - u) / 0.4 + 0.0001);
        const a = Math.atan2(dog.x - b.x, dog.z - b.z) - model.root.rotation.y, to = Math.atan2(Math.sin(a), Math.cos(a));
        const aim = (to * e + (to >= 0 ? -1 : 1) * TUNE.ownerDay.look.glance * (1 - e) * Math.min(1, u / GLANCE_IN)) * out;
        const body = aim * TURN_BODY, head = Math.max(-STARE_NECK, Math.min(STARE_NECK, aim - body));
        model.lean.rotation.y = body; model.head.rotation.y = head; model.head.rotation.x = -0.12 * e * out;
        A[0].rotation.z = 0; A[1].rotation.z = 0;
        break;
      }
      const e = inOut(u, c.dur, 0.4, 0.4);
      let turn = 0.7;
      if (c.how === 'her' && dog) {
        const a = Math.atan2(dog.x - b.x, dog.z - b.z) - model.root.rotation.y - model.lean.rotation.y;
        turn = Math.max(-STARE_NECK, Math.min(STARE_NECK, Math.atan2(Math.sin(a), Math.cos(a))));
      }
      model.head.rotation.y = turn * e; model.head.rotation.x = -0.12 * e;
      A[0].rotation.x = 0.05 * e; A[1].rotation.x = 0.05 * e; A[0].rotation.z = 0; A[1].rotation.z = 0;
      model.lean.position.y = -0.015 * e;
      break;
    }
    case 'leanback':
      leanBack(model, inOut(u, c.dur, 0.6 * c.dur, 0.3));
      break;
    case 'reach': {
      const e = inOut(u, c.dur, 0.1, 0.12);
      squat(model, e, 0.45);
      reach(model, 0, 0.1, hy - 0.62, 0.5, e); reach(model, 1, -0.1, hy - 0.62, 0.5, e);
      model.head.rotation.x = 0.35 * e;
      break;
    }
    case 'fiddle': {
      const e = inOut(u, c.dur, 0.2, 0.2), j = 0.035 * Math.sin(u * 11);
      reach(model, 0, 0.11 + j, hy - 0.4, 0.4, e); reach(model, 1, -0.11 + j, hy - 0.4 - j, 0.4, e);
      model.head.rotation.x = 0.3 * e;
      break;
    }
    case 'handle': {
      const e = inOut(u, c.dur, 0.15, 0.2);
      reach(model, 1, -0.12, hy - 0.42, 0.42 - 0.08 * Math.max(0, (u - 0.15) / Math.max(c.dur - 0.15, 1e-6)), e);
      break;
    }
    case 'hold': {
      const e = inOut(u, c.dur, 0.25, 0.3), shake = 0.03 * Math.sin(u * 14);
      reach(model, 0, 0.17, hy + 0.36 + shake, 0.1, e); reach(model, 1, -0.17, hy + 0.36 - shake, 0.1, e);
      model.head.rotation.x = -0.25 * e;
      break;
    }
    case 'raise': {
      const e = inOut(u, c.dur, 0.35, 0.5);
      reach(model, 1, -0.2, hy + 0.2, 0.3, e); model.head.rotation.x = -0.2 * e; model.lean.rotation.x += -0.06 * e;
      break;
    }
    case 'holdup': {
      const e = inOut(u, c.dur, 0.3, 0.3), hop = 0.03 * Math.abs(Math.sin(u * 7));
      reach(model, 0, 0.1, hy - 0.1 + hop, 0.42, e); reach(model, 1, -0.1, hy - 0.1 + hop, 0.42, e);
      model.head.rotation.x = -0.1 * e;
      model.lean.rotation.x += -0.05 * e;
      break;
    }
    default: feelPose(model, b, c, u, KIT);
  }
}
const KIT = { reach, reachTo, squat, onHead, CHEST, BROW };

const NO_MARKS = { knee: false, fur: false };
function handOn(model, dog, p) {
  const up = dog.state === 'lap' && dog.thing, x = up ? dog.thing.lapX : dog.x, z = up ? dog.thing.lapZ : dog.z;
  const r = model.root, h = r.rotation.y, dx = x - r.position.x, dz = z - r.position.z;
  const lx = dx * Math.cos(h) - dz * Math.sin(h), lz = dx * Math.sin(h) + dz * Math.cos(h);
  const y = (up ? COUCH_SEAT + HAND_ON.lap : HAND_ON.knee) - (r.position.y + model.hips.position.y);
  reach(model, lx >= 0 ? 0 : 1, lx, y, lz, p.hand);
}

const _w = new THREE.Vector3();
function inHips(model, x, y, z, out) {
  const r = model.root;
  r.updateWorldMatrix(true, true);
  out.set(x, y, z);
  if (r.parent) r.parent.localToWorld(out);
  return model.hips.worldToLocal(out);
}
export function handAt(model, i, out = new THREE.Vector3()) {
  model.root.updateWorldMatrix(true, true);
  model.fores[i].localToWorld(out.set(0, -FOREARM - 0.015, 0.02));
  return model.root.parent ? model.root.parent.worldToLocal(out) : out;
}
const _c = new THREE.Vector3();
function atCollar(model, dog, w) {
  const her = drawnBy.get(dog), r = model.root;
  if (her && her.collar) {
    r.updateWorldMatrix(true, false);
    her.collar.getWorldPosition(_c);
    if (r.parent) r.parent.worldToLocal(_c);
  } else _c.set(dog.x + Math.sin(dog.heading || 0) * 0.3, 0.6, dog.z + Math.cos(dog.heading || 0) * 0.3);
  const h = r.rotation.y, dx = _c.x - r.position.x, dz = _c.z - r.position.z, side = dx * Math.cos(h) - dz * Math.sin(h) >= 0 ? 1 : -1;
  squat(model, COLLAR.knee * w, COLLAR.stoop / COLLAR.knee);
  model.lean.rotation.z += -COLLAR.tilt * w * side;
  inHips(model, _c.x, _c.y, _c.z, _w);
  reach(model, side > 0 ? 0 : 1, _w.x, _w.y, _w.z, w);
}
function wiping(model, b, c, u, e) {
  const r = model.root, h = r.rotation.y, fx = Math.sin(h), fz = Math.cos(h), sx = Math.cos(h), sz = -Math.sin(h);
  const lx = (c.lx - b.x) * sx + (c.lz - b.z) * sz, near = lx >= 0 ? 0 : 1, far = 1 - near, fs = near === 0 ? -1 : 1;
  const a = 2 * Math.PI * WIPE.rubHz * u, press = (u % WIPE.squeeze) / WIPE.squeeze < 0.25 ? WIPE.press : 0;
  model.lean.rotation.z += -WIPE.tilt * e * (near === 0 ? 1 : -1);
  const tx = c.lx + WIPE.rub * Math.cos(a), tz = c.lz + WIPE.rub * Math.sin(a);
  inHips(model, tx, WIPE.towel, tz, _w);
  reach(model, near, _w.x, _w.y, _w.z, e);
  inHips(model, b.x + fx * WIPE.ahead + sx * fs * WIPE.out, WIPE.low - press, b.z + fz * WIPE.ahead + sz * fs * WIPE.out, _w);
  reach(model, far, _w.x, _w.y, _w.z, e);
  const W = model.wipeHands || (model.wipeHands = { near: 0, far: 1, tx: 0, tz: 0 });
  W.near = near; W.far = far; W.tx = tx; W.tz = tz; model.wipe = W;
}

function cuddling(model, c) {
  if (c < 1e-3) return;
  model.arms[0].rotation.x += (-CUDDLE.arm - model.arms[0].rotation.x) * c;
  model.arms[0].rotation.z *= 1 - c;
  model.fores[0].rotation.x += (-CUDDLE.elbow - model.fores[0].rotation.x) * c;
}

function hugArms(model, h) {
  model.arms[0].rotation.z = -HUG_WRAP * h;
  model.arms[1].rotation.z = HUG_WRAP * h;
}
