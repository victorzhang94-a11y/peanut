import * as THREE from 'three';
import { ease, spring } from '../ease.js?v=49f6089';
import { moodColour } from '../mood.js?v=49f6089';
import { part, joint, seal, sealOne, drawnBy, place, newFollow, strideSwing, strideAt, JUMP } from './parts.js?v=49f6089';
import { loadRig, bindRig, followJoints, restOf } from './skin.js?v=49f6089';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js?v=49f6089';
import { Batch } from './batch.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';
import { ringOf } from '../peanut/frenzy.js?v=49f6089';
import { robeDog } from './doggown.js?v=49f6089';

export const COATS = {
  peanut: { coat: '#c98d52', back: '#b47942', mask: '#231a15', fade: '#4a3324', smudge: '#7a5233', bib: '#f2eee6',
    socks: '#f2eee6', ear: '#a66f3e', earTip: '#5a3822', nose: '#111111', eye: '#b8792a', tip: '#35271d', collar: '#ff5fa2',
    tag: '#f5d130' },
  grey: { coat: '#9a9c9e', back: '#86888a', mask: '#8d8f91', fade: '#929496', smudge: '#8a8c8e', bib: '#c4c6c7',
    socks: '#b3b5b6', ear: '#838587', earTip: '#6f7173', nose: '#4a4446', eye: '#c9a14a', tip: '#a6a8aa', collar: '#2f6fd1',
    tag: '#d8d8d8' },
  black: { coat: '#2b2725', back: '#1e1b1a', mask: '#1e1b1a', fade: '#252120', smudge: '#34302d', bib: '#ece7dc',
    socks: '#a06a3a', ear: '#252221', earTip: '#151312', nose: '#0d0d0d', eye: '#6b4424', tip: '#ece7dc', collar: '#d83a2e',
    tag: '#d8d8d8' },
  white: { coat: '#eeece7', back: '#c9cbcc', mask: '#dcdad5', fade: '#e4e2dd', smudge: '#d2d0cb', bib: '#f7f6f2',
    socks: '#f2f1ec', ear: '#4b4a49', earTip: '#2e2d2c', nose: '#1a1a1a', eye: '#5a3a22', tip: '#f7f6f2', collar: '#2f9a4e',
    tag: '#d8d8d8' },
  daisy: { coat: '#5a3825', back: '#4a2d1d', mask: '#5f3b27', fade: '#5c3a26', smudge: '#6a4430', bib: '#f1ece2',
    socks: '#efe9de', ear: '#3f271a', earTip: '#33200f', nose: '#141010', eye: '#2b1a10', tip: '#f1ece2', collar: '#f2c230',
    tag: '#d8d8d8', floppy: true, one: true },
};
const RATE = 12, RING_RATE = 6;
const HIP_Z = -0.22;

const STAND = { y: 0.44, pitch: 0, roll: 0, lean: 0, fu: 0, fl: 0, hu: 0.12, hk: -0.25, neck: 0, head: 0, tail: -0.8,
  wag: 0.4, chew: 0, twitch: 0, breathe: 0, wiggle: 0, hop: 0, rock: 0, kick: 0, wobble: 0, bounce: 0, curl: 0, turn: 0, droop: 0, lively: true };
const SNIFF = { ...STAND, pitch: 0.25, fu: 0.535, fl: -1.57, hu: 0, hk: -0.1, neck: 1.05, head: 0.4, tail: -0.6, wag: 0.2,
  twitch: 0.06, lively: false };
const POSES = {
  stand: STAND,
  come: { ...STAND, neck: -0.15, tail: -0.5, wag: 0.55 },
  bolt: { ...STAND, neck: -0.1, tail: -0.45, wag: 0.3 },
  sit: { ...STAND, y: 0.14, pitch: -0.64, fu: 0.64, fl: 0, hu: -0.55, hk: -0.2, neck: 0.54, tail: 0.29, wag: 0, lively: false,
    sat: true },
  resist: { ...STAND, y: 0.13, pitch: -0.78, fu: 0.95, fl: 0, hu: -0.55, hk: -0.2, neck: 0.3, tail: 0.29, wag: 0, lively: false,
    sat: true },
  sleep: { ...STAND, y: 0.15, roll: 1.35, fu: -0.4, fl: 0.15, hu: 0.45, hk: 0, neck: 0.3, head: 0.1, tail: -0.05, wag: 0,
    breathe: 0.05, lively: false },
  plant: { ...STAND, y: 0.34, pitch: -0.08, fu: -0.42, fl: 0, hu: 0.7, hk: -1.45, neck: 0.35, head: -0.3, tail: -0.02,
    wag: 0, lively: false },
  hide: { ...STAND, y: 0.32, pitch: 0.05, fu: 0.75, fl: -1.6, hu: 0.75, hk: -1.5, neck: 0.45, head: -0.15, tail: -1.45,
    wag: 0, lively: false },
  sniff: SNIFF,
  munch: { ...SNIFF, chew: 0.08, twitch: 0, wag: 0.35 },
  hi: { ...STAND, neck: -0.2, tail: -0.35, wag: 0.85, wiggle: 0.22 },
  pat: { ...STAND, neck: -0.3, head: -0.1, tail: -0.35, wag: 0.9, wiggle: 0.08 },
  lunge: { ...STAND, y: 0.4, pitch: 0.06, neck: 0.12, head: -0.15, tail: -0.25, wag: 0.15 },
  rear: { ...STAND, y: 0.5, pitch: -0.95, fu: -1.25, fl: 0.55, hu: 0.85, hk: -0.6, neck: 0.25, head: 0, tail: -0.4, wag: 0.8, lively: false },
  strain: { ...STAND, y: 0.42, pitch: -0.28, fu: -0.6, fl: 0.3, hu: 0.45, hk: -0.8, neck: -0.2, tail: -0.25, wag: 0.45, lively: false },
  hello: { ...STAND, neck: -0.35, head: -0.12, tail: -0.35, wag: 0.85, wiggle: 0.1 },
  look: { ...STAND, neck: -0.3, head: -0.05, tail: -0.2, wag: 0.12 },
  bark: { ...STAND, y: 0.42, pitch: -0.06, fu: -0.18, neck: -0.2, head: -0.1, tail: -0.15, wag: 0.25 },
  lock: { ...STAND, y: 0.38, pitch: -0.1, fu: -0.55, fl: 0, hu: 0.5, hk: -0.15, neck: 0.1, head: -0.15, tail: 0,
    wag: 0, twitch: 0.012, lively: false },
  freeze: { ...STAND, neck: -0.35, head: -0.05, tail: -0.05, wag: 0, lively: false },
  growl: { ...STAND, y: 0.29, pitch: 0.1, fu: -0.3, fl: 0, hu: 0.8, hk: -1.5, neck: 0.5, head: -0.55, tail: -0.05, wag: 0,
    twitch: 0.03, lively: false },
  frenzy: { ...STAND, y: 0.38, pitch: 0.1, neck: 0.3, head: -0.15, tail: 0.2, wag: 0.7, hop: 0.22 },
  squat: { ...STAND, y: 0.27, pitch: -0.42, fu: 0.42, fl: 0, hu: -0.25, hk: -0.95, neck: 0.2, head: 0, tail: 0.55, wag: 0,
    lively: false },
  graze: { ...SNIFF, neck: 1.2, head: 0.5, chew: 0.07, twitch: 0, wag: 0.3 },
  roll: { ...STAND, y: 0.17, roll: Math.PI, fu: -0.6, fl: 1.1, hu: 0.5, hk: -1.1, neck: -0.5, head: -0.3, tail: 0.1, wag: 0.5,
    rock: 0.28, kick: 0.35, lively: false },
  fuss: { ...STAND, neck: 0.7, head: 0.3, tail: -0.95, wag: 0.15, twitch: 0.05 },
};
POSES.wait = { ...POSES.sit, neck: 0.3, head: 0.05, wag: 0.3, wobble: TUNE.home.wobble[0] };
POSES.breakfast = { ...POSES.graze, neck: 1.15, head: 0.55, chew: 0.09, wag: 0.45 };
POSES.puzzle = { ...POSES.graze, neck: 1.1, head: 0.5, chew: 0.03, twitch: 0.05, wag: 0.25 };
POSES.rest = { ...STAND, y: 0.17, pitch: 0.02, fu: -1.45, fl: 0.1, hu: 1.3, hk: -2.35, neck: -0.15, head: 0.15, tail: -0.1,
  wag: 0.2, breathe: 0.03, lively: false };
POSES.tug = { ...POSES.strain, y: 0.38, pitch: -0.25, neck: 0.45, head: 0.25, twitch: 0.08, wag: 0.6 };
POSES.tugMatch = { ...POSES.tug, y: 0.33, pitch: -0.15, fu: -0.2, fl: 0, hu: 1.0, hk: -2.3, neck: 0.5, head: 0.2, tail: 0.4,
  wag: 0.3, twitch: 0.04 };
POSES.tugCrouch = { ...POSES.tugMatch, y: 0.27, pitch: -0.05, fu: -0.85, fl: 0, hu: 1.2, hk: -2.4, neck: 0.62, head: 0.1 };
const CROUCH_KEYS = ['y', 'pitch', 'fu', 'fl', 'hu', 'hk', 'neck', 'head'];
POSES.snap = { ...POSES.rear, neck: -0.25, head: -0.1, wag: 0.9, twitch: 0.1, bounce: 0.18 };
POSES.chase = { ...STAND, y: 0.4, pitch: 0.06, neck: 0.1, head: -0.1, tail: 0.1, wag: 0.8, hop: 0.2 };
POSES.startle = { ...POSES.plant, neck: 0.3, head: -0.1, tail: -1.3, lively: true };
POSES.drink = { ...SNIFF, neck: 1.15, head: 0.55, chew: 0.05, twitch: 0, wag: 0.25 };
POSES.friend = { ...STAND, y: 0.43, pitch: -0.05, neck: -0.3, head: -0.05, tail: -0.2, wag: 0.9, wiggle: 0.06, lively: true };
POSES.pant = { ...POSES.rest, neck: -0.25, head: 0.05, breathe: 0.09, wag: 0.12 };
POSES.bow = { ...STAND, y: 0.4, pitch: 0.42, fu: -1.05, fl: 0.95, hu: 0.15, hk: -0.35, neck: -0.55, head: -0.2, tail: 0.35, wag: 0.95, lively: false };
POSES.slam = { ...STAND, y: 0.4, pitch: 0.14, lean: -0.35, fu: -0.35, fl: 0.2, hu: 0.4, hk: -0.8, neck: 0.15, head: -0.1, tail: 0.1, wag: 0.8, lively: false };
POSES.shoved = { ...STAND, y: 0.41, pitch: -0.05, lean: 0.3, fu: 0.2, hu: 0.3, hk: -0.5, neck: -0.2, head: -0.05, tail: -0.1, wag: 0.6, lively: false };
const WRESTLE = { box: POSES.rear, slam: POSES.slam, shoved: POSES.shoved, roll: POSES.roll, bow: POSES.bow, chase: POSES.chase };
POSES.knee = { ...POSES.sit, neck: 1.0, head: -0.45, tail: 0.25, wag: 0.22 };
POSES.doze = { ...POSES.sleep, roll: 1.5, droop: -0.15, fu: 0.35, fl: -1.1, hu: 0.75, hk: -1.5, neck: 0.4, head: 0.15, tail: -0.35, breathe: 0.07 };
POSES.curl = { ...POSES.rest, y: 0.16, roll: 0.45, curl: 1.5, fu: -1.2, hu: 1.0, hk: -2.2, neck: -0.3, head: 0.1, turn: 0.8, tail: -0.05, wag: 0 };
const MOMENT_POSES = { kneeHead: POSES.knee, lapCall: POSES.doze, couchCurl: POSES.curl };
POSES.lookback = { ...STAND, neck: -0.42, head: -0.05, tail: -0.62, wag: 0.3, lively: false };
POSES.stare = { ...STAND, y: 0.42, pitch: -0.08, fu: -0.12, neck: -0.62, head: -0.12, tail: -0.1, wag: 0, twitch: 0.006, lively: false };
POSES.shade = { ...POSES.sleep, neck: 0.22, wag: 0.12, breathe: 0.05 };
POSES.stickSit = { ...POSES.sit, neck: 0.12, head: -0.1, tail: 0.29, wag: 0.18 };
POSES.heel = { ...STAND, neck: -0.3, head: -0.06, tail: -0.25, wag: 0.65, hop: 0.09 };
POSES.sulk = { ...STAND, neck: 0.62, head: 0.22, tail: -1.3, wag: 0.05 };
POSES.benchLean = { ...POSES.sit, pitch: -0.5, neck: 0.85, head: -0.5, tail: 0.25, wag: 0.25, lean: 0.1 };
POSES.greet = { ...STAND, y: 0.42, pitch: 0.06, neck: 0.32, head: 0.12, tail: -0.3, wag: 0.8, wiggle: 0.08, twitch: 0.05, lively: false };
POSES.beg = { ...POSES.sit, neck: 0.18, head: -0.28, tail: 0.25, wag: 0.3 };
POSES.keep = { ...STAND, neck: -0.25, head: -0.05, tail: -0.3, wag: 0.75, wiggle: 0.06 };
POSES.splash = { ...SNIFF, pitch: 0.18, neck: 0.95, head: 0.35, tail: -0.35, wag: 0.55, twitch: 0, lively: false };
POSES.balk = { ...POSES.rest, neck: 0.62, head: 0.32, tail: -0.3, wag: 0.04, breathe: 0.02 };
POSES.held = { ...STAND, fu: 0.25, fl: 0.1, hu: 0.35, hk: -0.2, neck: -0.25, head: -0.05, tail: -1.1, wag: 0.25, lively: false };
POSES.zoom = { ...STAND, y: 0.4, pitch: 0.08, neck: 0.25, head: -0.1, tail: -0.1, wag: 0.2, hop: 0.32 };
POSES.creep = { ...STAND, y: 0.33, pitch: 0.1, fu: -0.3, fl: 0, hu: 0.85, hk: -1.7, neck: 0.55, head: 0.25, tail: -1.1, wag: 0.03 };
POSES.slink = { ...STAND, y: 0.4, pitch: 0.08, fu: 0.1, fl: 0.2, hu: 0.35, hk: -0.7, neck: 0.8, head: 0.3, tail: -2.3, wag: 0 };
POSES.flat = { ...POSES.sleep, y: 0.15, roll: 1.45, neck: 0.25, breathe: 0.06 };
POSES.trickSit = { ...POSES.sit, pitch: -0.74, neck: 0.06, head: -0.32, tail: 0.25, wag: 0.6 };
POSES.trickRoll = { ...POSES.roll, roll: 0, fu: -1.0, fl: 1.7, hu: 0.95, hk: -1.7, neck: 0.1, head: 0, wag: 0.3 };
POSES.circling = { ...STAND, y: 0.42, pitch: 0.06, neck: 0.55, head: 0.25, tail: -0.75, wag: 0.25, twitch: 0.04 };
POSES.backStretch = { ...STAND, y: 0.34, pitch: -0.16, fu: 0.3, fl: 0, hu: 0.95, hk: -0.05, neck: -0.35, head: -0.15, tail: -0.5, wag: 0.1, lively: false };
const HABIT_POSES = { circle: POSES.circling, zoomies: POSES.zoom, flop: POSES.shade };
const OVERLAID = new Set(['yawn', 'sniffAir', 'scratch']);
const HABIT_BLEND = 0.4, HABIT_EASE = 14;
const TRICK_TURN = 2 * Math.PI;
const SPLASH_PAW = 0.6, SPLASH_HZ = 2.2;
const HELD_LIFT = 0.61;
const LOOK_TILT = 0.28, TILT_RATE = 6;
const CLIMB_TO = 0.55;
const THUMP = 0.4, THUMP_HZ = 1.1;
const CURL_MID = 0.55, CURL_NECK = 0.75, CURL_TAIL = -0.9, CURL_LEGS = 0.45;
const BARK = 0.35, BARK_RATE = 10;
const REAR = 0.45;
const LOCK_TURN = 0.8;
const SLATS_STILL = 0.3;
const SNIFF_AT = { neck: 0.45, bob: 0.07, hz: 3.5 };
const PERK_EASE = 0.4;
const WIGGLE_WAG = 1.6;
const PAT_WAG = 2.4;
const PAT_LEAN = 0.22;
const SNAP = 0.45, SNAP_RATE = 9;
const TUG_EARS = 0.3, TUG_SHAKE = 0.3, TUG_HZ = 3.2, TUG_SNAP = 0.5;
const ROCK_HZ = 0.9, KICK_HZ = 1.6;
const BOUNCE_HZ = 1.8;
const LAP_SEAT = 0.45;
const KEYS = Object.keys(STAND).filter(k => k !== 'lively');
const EARS = { calm: [-1.0, 0.5], up: [-0.3, 0.25], back: [-1.65, 0.12], prick: [0.15, 0.08] };
EARS.low = [-1.3, 0.3];
const FEEL = { happy: { tail: 0.5, wag: 0.9, wagHz: 3, ears: EARS.up }, alert: { tail: 0.3, wag: 0.05, wagHz: -1, ears: EARS.prick },
  guilty: { tail: -2.2, wag: 0.04, wagHz: -1, ears: EARS.back }, sulky: { tail: -1.15, wag: 0.12, wagHz: -0.9, ears: EARS.low } };
const ALL = [...KEYS, 'earX', 'earZ', 'gait'];
const SLOW = new Set(['roll', 'droop', 'curl']);
const still = () => { const o = {}; for (const k of ALL) o[k] = 0; return o; };
const standing = () => {
  const o = { earX: EARS.calm[0], earZ: EARS.calm[1], gait: 0 };
  for (const k of KEYS) o[k] = STAND[k];
  return o;
};

const ramp = (u, dur, r) => Math.max(0, Math.min(1, u / r, (dur - u) / r));
const PAW_OUT = 1.1, PAW_HIGH = 2.1, DEAD_LEGS = 0.7;
const SCRATCH = { lift: 1.4, knee: -1.2, stroke: 0.4, tip: 0.5, neck: 0, pitch: 0 };
const at = dog => !!(dog.thing && dog.thing.at);
const tugging = (dog, match) => !!match && (dog.state === 'tug' ? at(dog) : dog.state === 'grab' && dog.grabbing === 'lead');

const howFar = how => how === 'try' ? 0.5 : how === 'closer' ? TUNE.ownerDay.trick.closer : 1;
function cueing(model, dog, t) {
  const hab = dog.habit && OVERLAID.has(dog.habit.kind) ? dog.habit : null;
  const c = dog.cue && dog.cue.kind && !(hab && dog.cue.kind === 'stare') ? dog.cue : dog.gesture || hab, L = model.legs;
  if (!c || !c.kind) return;
  const u = c.t, k = Math.max(0, 1 - u / Math.max(c.dur, 1e-6));
  switch (c.kind) {
    case 'binJump':
      if (u < 0.35) { const j = Math.sin(Math.PI * u / 0.35); model.body.position.y += 0.2 * j; model.body.rotation.x -= 0.45 * j; }
      else { model.neck.rotation.x += 0.7 * Math.min(1, (u - 0.35) / 0.25) * k + 0.1; model.tail.rotation.y = 0.9 * Math.sin(t * 30); }
      break;
    case 'shred':
      if (u < 1) { const s = (1 - u) * Math.sin(t * 34); model.head.rotation.y = 0.95 * s; model.neck.rotation.z = 0.35 * s; }
      else { model.neck.rotation.x -= 0.45 * k; model.tailBase.rotation.x += 0.6 * k; model.body.position.y += 0.05 * Math.abs(Math.sin(t * 9)) * k; }
      break;
    case 'dig': {
      const s = Math.sin(t * 26);
      model.body.rotation.x += 0.32; model.neck.rotation.x += 0.5;
      L.huL.rotation.x += 0.55 * s; L.huR.rotation.x -= 0.55 * s; L.hkL.rotation.x -= 0.5 * Math.max(0, s); L.hkR.rotation.x -= 0.5 * Math.max(0, -s);
      L.fuL.rotation.x -= 0.4 * Math.max(0, -s); L.fuR.rotation.x -= 0.4 * Math.max(0, s);
      model.tail.rotation.y = 0.7 * Math.sin(t * 20);
      break;
    }
    case 'roll': {
      const s = Math.sin(t * 14) * k;
      model.body.rotation.z += 0.18 * s; L.fuL.rotation.x += 0.4 * s; L.huR.rotation.x += 0.4 * s; L.fuR.rotation.x -= 0.4 * s; L.huL.rotation.x -= 0.4 * s;
      break;
    }
    case 'bounce':
      model.body.position.y += 0.22 * Math.abs(Math.sin(u * 9)) * k; model.root.rotation.y += 0.6 * Math.sin(u * 6) * k;
      model.tail.rotation.y = 0.9 * Math.sin(t * 28);
      break;
    case 'lean': case 'belly':
      model.tail.rotation.y = 0.95 * Math.sin(t * 24); model.tail.rotation.z = 0.6 * Math.cos(t * 24);
      break;
    case 'treat': {
      const how = c.how;
      if (u < 0.3 && how === 'catch') model.neck.rotation.x -= 0.55 * Math.sin(Math.PI * u / 0.3);
      else if (u < 0.5 && how === 'snuffle') { model.neck.rotation.x += 0.5; model.head.rotation.y = 0.4 * Math.sin(t * 16); }
      if (u < 0.45) { model.body.rotation.y += 0.22 * Math.sin(t * 30); model.body.position.y -= 0.12 * Math.sin(Math.PI * Math.min(1, u / 0.45)); }
      if (u > TUNE.peanut.munch) {
        const a = Math.atan2(c.lx - dog.x, c.lz - dog.z) - dog.heading, w = Math.atan2(Math.sin(a), Math.cos(a));
        model.head.rotation.y = Math.max(-0.8, Math.min(0.8, w)); model.neck.rotation.x -= 0.35 * Math.min(1, (u - TUNE.peanut.munch) / 0.3);
      }
      break;
    }
    case 'spin': {
      const s = Math.min(1, u / c.dur), e = s * s * (3 - 2 * s) * howFar(c.how);
      model.root.rotation.y += 2 * Math.PI * e; model.body.position.y += 0.08 * Math.sin(Math.PI * s);
      break;
    }
    case 'paw': case 'five': {
      const e = ramp(u, c.dur, 0.3) * howFar(c.how), hi = c.kind === 'five';
      L.fuR.rotation.x -= (hi ? PAW_HIGH : PAW_OUT) * e; L.flR.rotation.x += (hi ? 0.2 : 0.6) * e;
      if (hi) { model.neck.rotation.x -= 0.2 * e; model.head.rotation.x -= 0.15 * e; }
      model.body.rotation.z += (hi ? 0.08 : 0.04) * e;
      model.tail.rotation.y = 0.8 * Math.sin(t * 14);
      break;
    }
    case 'dead': {
      const e = ramp(u, c.dur, 0.3) * howFar(c.how);
      L.fuL.rotation.x -= DEAD_LEGS * e; L.fuR.rotation.x -= DEAD_LEGS * e; L.huL.rotation.x += 0.6 * e; L.huR.rotation.x += 0.6 * e;
      model.neck.rotation.x -= 0.5 * e; model.head.rotation.x -= 0.25 * e;
      model.tail.rotation.y = 0;
      break;
    }
    case 'circle': {
      const s = Math.min(1, u / c.dur), e = s * s * (3 - 2 * s);
      model.root.rotation.y += 2 * Math.PI * e; model.neck.rotation.x += 0.45 * Math.sin(Math.PI * s);
      model.tail.rotation.y = 0.5 * Math.sin(t * 18);
      break;
    }
    case 'lick':
      model.neck.rotation.x -= 0.18 * Math.sin(Math.PI * Math.min(1, u / c.dur));
      break;
    case 'sigh': {
      const s = Math.sin(Math.PI * Math.min(1, u / c.dur));
      model.body.position.y -= 0.06 * s; model.neck.rotation.x += 0.45 * s; model.tailBase.rotation.x -= 0.3 * s;
      break;
    }
    case 'grumpy':
      if (u < 0.6) { const s = (1 - u / 0.6) * Math.sin(t * 30); model.head.rotation.y = 0.5 * s; model.neck.rotation.z = 0.15 * s; }
      break;
    case 'stare': {
      const e = Math.min(1, u / 0.25) * Math.min(1, (c.dur - u) / 0.4 + 0.0001);
      const a = Math.atan2(c.lx - dog.x, c.lz - dog.z) - dog.heading, w = Math.atan2(Math.sin(a), Math.cos(a));
      const sniff = c.how === 'lost' ? SNIFF_AT.neck + SNIFF_AT.bob * Math.sin(t * SNIFF_AT.hz * 2 * Math.PI) : -0.25;
      model.head.rotation.y = Math.max(-0.9, Math.min(0.9, w)) * e; model.neck.rotation.x += sniff * e;
      model.tail.rotation.y = 0;
      break;
    }
    case 'shake': {
      const s = Math.sin(u * (46 - 18 * u)) * k;
      model.body.rotation.z += 0.32 * s; model.neck.rotation.z = -0.3 * s; model.head.rotation.y = 0.6 * s;
      model.tail.rotation.y = 0.8 * s;
      break;
    }
    case 'sneeze': {
      const S = TUNE.asPeanut.bodyDraw.snap, e = u < S ? Math.sin(0.5 * Math.PI * u / S) : Math.max(0, 1 - (u - S) / Math.max(c.dur - S, 1e-6)) ** 2;
      model.neck.rotation.x += 0.75 * e; model.head.rotation.x += 0.25 * e;
      model.ears[0].rotation.x += 0.6 * e; model.ears[1].rotation.x += 0.6 * e;
      break;
    }
    case 'scratch': {
      const e = ramp(u, c.dur, TUNE.asPeanut.bodyDraw.ease), s = Math.sin(u * TUNE.asPeanut.bodyDraw.scratchHz * 2 * Math.PI);
      L.huL.rotation.x -= SCRATCH.lift * e; L.hkL.rotation.x += (SCRATCH.knee + SCRATCH.stroke * s) * e;
      model.neck.rotation.z = -SCRATCH.tip * e; model.head.rotation.z += SCRATCH.tip * 0.5 * e; model.body.rotation.z += 0.08 * e;
      model.neck.rotation.x += SCRATCH.neck * e; model.body.rotation.x += SCRATCH.pitch * e;
      break;
    }
    case 'rear': {
      const e = Math.sin(Math.PI * Math.min(1, u / c.dur)), bark = Math.max(0, Math.sin(u * 14));
      model.body.rotation.x -= 0.85 * e; model.body.position.y += 0.16 * e;
      L.fuL.rotation.x -= 0.9 * e; L.fuR.rotation.x -= 0.9 * e; L.huL.rotation.x += 0.5 * e; L.huR.rotation.x += 0.5 * e;
      model.neck.rotation.x -= (0.35 + 0.15 * bark) * e;
      model.tail.rotation.y = 0.7 * Math.sin(t * 22);
      break;
    }
    case 'gift': case 'toy': {
      const e = Math.min(1, u / 0.3) * Math.min(1, (c.dur - u) / 0.4 + 0.0001);
      const a = Math.atan2(c.lx - dog.x, c.lz - dog.z) - dog.heading, w = Math.atan2(Math.sin(a), Math.cos(a));
      model.head.rotation.y = Math.max(-0.8, Math.min(0.8, w)) * e; model.neck.rotation.x -= 0.4 * e;
      model.tail.rotation.y = 0.6 * Math.sin(t * 9);
      break;
    }
    case 'wiggle': {
      const e = Math.min(1, u / 0.2) * Math.min(1, (c.dur - u) / 0.4 + 0.0001), s = Math.sin(t * 19);
      model.body.rotation.y += 0.32 * s * e; model.neck.rotation.x -= 0.25 * e; model.head.rotation.y = -0.25 * s * e;
      model.tail.rotation.y = 0.95 * Math.sin(t * 26); model.tail.rotation.z = 0.6 * Math.cos(t * 26);
      L.fuL.rotation.x -= 0.35 * Math.max(0, Math.sin(t * 13)) * e; L.fuR.rotation.x -= 0.35 * Math.max(0, -Math.sin(t * 13)) * e;
      break;
    }
    case 'strut': {
      const e = ramp(u, c.dur, 0.2);
      model.tail.rotation.y = 0.95 * Math.sin(t * 26); model.tail.rotation.z = 0.6 * Math.cos(t * 26);
      if (c.how === 'spin') {
        const s = Math.min(1, u / c.dur), w = s * s * (3 - 2 * s);
        model.root.rotation.y += 2 * Math.PI * w; model.body.position.y += 0.06 * Math.sin(Math.PI * s);
      } else {
        const st = Math.sin(t * 11);
        model.neck.rotation.x -= 0.35 * e; model.head.rotation.x -= 0.15 * e;
        L.fuL.rotation.x -= 0.6 * Math.max(0, st) * e; L.fuR.rotation.x -= 0.6 * Math.max(0, -st) * e;
        model.body.position.y += 0.05 * Math.abs(st) * e;
      }
      break;
    }
    case 'bump': {
      const s = Math.min(1, u / c.dur), back = Math.sin(Math.PI * Math.min(1, s / 0.4));
      model.body.rotation.x -= 0.22 * back; model.body.position.y += 0.03 * back; model.neck.rotation.x -= 0.5 * back;
      model.tailBase.rotation.x -= 0.3 * back;
      if (s > 0.4) model.head.rotation.y = 0.45 * Math.sin(t * 34) * (1 - s) / 0.6;
      break;
    }
    case 'lockOn':
      model.neck.rotation.x -= 0.35 * Math.sin(Math.PI * Math.min(1, u / c.dur));
      break;
    case 'letGo': {
      if (u < 0.35) { const h = Math.sin(Math.PI * u / 0.35); model.neck.rotation.x += 0.32 * h; model.body.rotation.z += 0.07 * Math.sin(t * 32) * h; }
      const e = Math.min(1, Math.max(0, (u - 0.3) / 0.25)) * Math.min(1, (c.dur - u) / 0.45 + 0.0001);
      const a = Math.atan2(c.lx - dog.x, c.lz - dog.z) - dog.heading, w = Math.atan2(Math.sin(a), Math.cos(a));
      const turn = Math.max(-1.2, Math.min(1.2, w)) * e;
      model.head.rotation.y = turn * 0.7; model.neck.rotation.y += turn * 0.45; model.neck.rotation.x -= 0.15 * e;
      model.tailBase.rotation.x += 0.35 * e; model.tail.rotation.y = 0.55 * Math.sin(t * 11) * e;
      break;
    }
    case 'nose': {
      const e = Math.min(1, u / 0.25) * Math.min(1, (c.dur - u) / 0.3 + 0.0001);
      const a = Math.atan2(c.lx - dog.x, c.lz - dog.z) - dog.heading, w = Math.atan2(Math.sin(a), Math.cos(a));
      model.head.rotation.y = Math.max(-0.9, Math.min(0.9, w)) * e;
      model.neck.rotation.x -= (0.45 + 0.08 * Math.sin(t * 24)) * e;
      model.tail.rotation.y = 0.5 * Math.sin(t * 12) * e;
      break;
    }
    case 'chew': {
      const e = Math.min(1, u / 0.2) * Math.min(1, (c.dur - u) / 0.3 + 0.0001), s = Math.sin(t * 26);
      model.neck.rotation.x += 0.6 * e; model.head.rotation.y = 0.6 * s * e; model.neck.rotation.z = 0.22 * s * e;
      model.tail.rotation.y = 0.4 * Math.sin(t * 12) * e;
      break;
    }
    case 'help': {
      const e = Math.min(1, u / 0.3) * Math.min(1, (c.dur - u) / 0.4 + 0.0001);
      if (c.how === 'weeds') {
        const s = Math.sin(t * 26);
        model.body.rotation.x += 0.32 * e; model.neck.rotation.x += 0.5 * e;
        L.fuL.rotation.x -= 0.45 * Math.max(0, -s) * e; L.fuR.rotation.x -= 0.45 * Math.max(0, s) * e;
      } else if (c.how === 'water') {
        const j = Math.abs(Math.sin(t * 7));
        model.body.position.y += 0.08 * j * e; model.neck.rotation.x -= (0.55 + 0.2 * j) * e; model.head.rotation.y = 0.35 * Math.sin(t * 9) * e;
      } else if (c.how === 'washing') {
        const s = Math.sin(t * 12);
        model.body.rotation.z += 0.25 * s * e; L.fuL.rotation.x += 0.4 * s * e; L.huR.rotation.x += 0.4 * s * e;
      } else {
        const s = Math.sin(t * 20);
        model.body.rotation.x += 0.3 * e; model.body.position.y -= 0.04 * e;
        model.head.rotation.y = 0.5 * s * e; model.neck.rotation.z = 0.15 * s * e;
      }
      model.tail.rotation.y = 0.9 * Math.sin(t * 26); model.tail.rotation.z = 0.5 * Math.cos(t * 26) * e;
      break;
    }
    case 'yawn': {
      const e = ramp(u, c.dur, TUNE.habits.draw.gape);
      model.neck.rotation.x -= 0.3 * e; model.head.rotation.x -= 0.32 * e;
      model.ears[0].rotation.x -= 0.4 * e; model.ears[1].rotation.x -= 0.4 * e;
      model.yawn = e;
      break;
    }
    case 'sniffAir': {
      const e = ramp(u, c.dur, 0.3), D = TUNE.habits.draw;
      model.neck.rotation.x -= 0.45 * e; model.head.rotation.x -= (0.22 + 0.05 * Math.sin(t * D.sniffHz * 2 * Math.PI)) * e;
      model.head.rotation.y += 0.35 * Math.sin(u * 1.7) * e;
      model.ears[0].rotation.x += 0.5 * e; model.ears[1].rotation.x += 0.5 * e;
      break;
    }
    case 'kick': {
      const s = Math.sin(u * 22) * k;
      L.huL.rotation.x -= 0.9 * Math.max(0, s); L.huR.rotation.x -= 0.9 * Math.max(0, -s);
      L.hkL.rotation.x += 0.6 * Math.max(0, s); L.hkR.rotation.x += 0.6 * Math.max(0, -s);
      model.body.rotation.x += 0.12 * k; model.neck.rotation.x -= 0.25 * k; model.tailBase.rotation.x += 0.5 * k;
      break;
    }
  }
}
function poseFor(dog, match) {
  if (dog.bowT > 0) return POSES.bow;
  const wr = dog.wrestle && dog.wrestle.phase;
  if (wr) return WRESTLE[wr === 'slam' && !dog.wrestle.slams ? 'shoved' : wr];
  const hb = dog.habit && HABIT_POSES[dog.habit.kind];
  if (hb) return hb;
  if (dog.moment && MOMENT_POSES[dog.moment] && (dog.moment !== 'kneeHead' || at(dog))) return MOMENT_POSES[dog.moment];
  if (dog.dizzy > 0 && !dog.wobble) return POSES.flat;
  if (dog.sniffing) return POSES.sniff;
  if (dog.crouch) return POSES.hide;
  switch (dog.state) {
    case 'sit': return dog.resist > 0 ? POSES.resist : dog.trick === 'sit' ? POSES.trickSit : POSES.sit;
    case 'hi': return dog.wiggling ? POSES.hi : POSES.come;
    case 'backdoor': return dog.backAt ? POSES.wait : POSES.come;
    case 'join': return dog.wiggling ? POSES.hi : POSES.come;
    case 'pat': return dog.belly ? POSES.roll : POSES.pat;
    case 'content': return POSES.rest;
    case 'flop': return POSES.sleep;
    case 'drink': case 'pdrink': return POSES.drink;
    case 'pant': return dog.want && dog.want.kind === 'hot' && !dog.want.at ? POSES.stand : POSES.pant;
    case 'ask': {
      const w = dog.want;
      if (!w || !w.at) return w && w.kind === 'play' && w.carry ? POSES.come : POSES.come;
      if (w.beg) return POSES.beg;
      return w.kind === 'play' ? POSES.bow : w.kind === 'company' ? POSES.hello : w.kind === 'bed' ? POSES.rest : POSES.wait;
    }
    case 'lookback': return POSES.lookback;
    case 'lean': return Math.hypot(dog.vx || 0, dog.vz || 0) > 0.2 ? POSES.come : POSES.benchLean;
    case 'greet': return POSES.greet;
    case 'climb': return POSES.rear;
    case 'lunge': case 'rush': case 'surge': return dog.strain ? POSES.strain : POSES.lunge;
    case 'lock': return POSES.lock;
    case 'slats': return Math.hypot(dog.vx || 0, dog.vz || 0) > SLATS_STILL ? (dog.strain ? POSES.strain : POSES.lunge) : POSES.rear;
    case 'jump': return dog.strain ? POSES.strain : dog.jumpT > TUNE.social.jumpEvery - REAR ? POSES.rear : POSES.lunge;
    case 'hello': return POSES.hello;
    case 'look': case 'bark': case 'friend': return POSES[dog.state];
    case 'startle': case 'freeze': return POSES[dog.state];
    case 'growl': return POSES.growl;
    case 'frenzy': return dog.tellT >= 0 ? POSES.growl : POSES.frenzy;
    case 'sleep': case 'plant': case 'munch': case 'come': case 'bolt': case 'hide': return POSES[dog.state];
    case 'comeOut': return POSES.come;
    case 'watch': return POSES.look;
    case 'comeSit': return !at(dog) ? POSES.come : dog.wiggling ? POSES.hi : POSES.sit;
    case 'wanderIn': return at(dog) ? (dog.perch && dog.perch.curl ? POSES.curl : dog.perch && dog.perch.sit ? POSES.sit : POSES.rest) : POSES.stand;
    case 'lap': return at(dog) ? POSES.rest : POSES.come;
    case 'tug': return at(dog) ? (match ? POSES.tugMatch : POSES.tug) : POSES.come;
    case 'snap': return !at(dog) ? POSES.come : !dog.thing.strain ? POSES.snap : dog.thing.lungeT > 0 ? POSES.lunge : POSES.strain;
    case 'chase': return POSES.chase;
    case 'romp': return dog.romp === 'bow' ? POSES.bow : dog.romp === 'pant' ? POSES.pant : POSES.chase;
    case 'fetch': case 'prance': return POSES.come;
    case 'leap': return dog.leapUp ? POSES.snap : POSES.sit;
    case 'beg': return POSES.beg;
    case 'raid': return dog.carry === 'sandwich' ? POSES.keep : POSES.chase;
    case 'splash': return POSES.splash;
    case 'bring': return at(dog) ? POSES.bow : POSES.come;
    case 'balk': return POSES.balk;
    case 'carried': return POSES.held;
    case 'homeLap': return dog.arrive && dog.arrive.phase === 'lap' ? POSES.zoom : POSES.come;
    case 'tiles': return dog.arrive && dog.arrive.down ? POSES.flat : POSES.come;
    case 'sniff': return POSES.sniff;
    case 'eat': return POSES.graze;
    case 'squat': case 'roll': return POSES[dog.state];
    case 'wait': case 'breakfast': case 'puzzle': return dog.atBowl ? POSES[dog.state] : POSES.come;
    case 'brace': return POSES.plant;
    case 'proll': return dog.trick ? POSES.trickRoll : POSES.roll;
    case 'clipped': return POSES.heel;
    case 'grab': return tugging(dog, match) ? POSES.tugMatch : POSES.tug;
    case 'bedJump': return POSES.rear;
    case 'scoff': return POSES.graze;
    case 'chew': return POSES.tug;
    case 'dig': return POSES.graze;
    case 'crash': return dog.stateT % 0.5 < 0.25 ? POSES.rear : POSES.lunge;
    case 'wreck': return dog.wrecking && dog.wrecking.target && (dog.wrecking.target.what === 'food' || dog.wrecking.clean) ? POSES.rear
      : POSES.tug;
    case 'keep': return POSES.keep;
    case 'trick': {
      const k = dog.trickDo && dog.trickDo.kind;
      return k === 'dead' ? POSES.flat : k === 'spin' ? STAND : POSES.trickSit;
    }
    case 'pflop': return POSES.flat;
    case 'snooze': return POSES.sleep;
    case 'hop': return POSES.lunge;
    case 'perch': return POSES.sit;
    case 'cookBeg': return dog.begging ? POSES.beg : POSES.come;
    case 'feet': return dog.feetOn ? POSES.rest : POSES.come;
    case 'callNap': return POSES.sleep;
    case 'tableLie': return dog.tableOn ? POSES.rest : POSES.come;
    case 'toiletWait': return dog.toiletSat ? POSES.sit : POSES.come;
    case 'doorHi': return dog.wiggling ? POSES.hi : POSES.come;
    case 'yap': return dog.yap && dog.yap.there ? (dog.yapRest ? POSES.rest : POSES.bark) : POSES.come;
    case 'nudge': return dog.nudging ? POSES.hello : POSES.come;
    case 'stare': return POSES.stare;
    case 'shade': return dog.shading ? POSES.shade : POSES.come;
    case 'stick': return dog.stickSit ? POSES.stickSit : POSES.heel;
    default: return dog.grazing ? POSES.graze
      : dog.player && dog.frenzy ? POSES.frenzy : dog.slinkT > 0 ? POSES.slink : dog.creep ? POSES.creep
      : dog.sprinting ? POSES.chase : dog.needy ? POSES.fuss
      : dog.headLow ? POSES.sulk : dog.heel ? POSES.heel
      : dog.puppy ? POSES.beg
      : dog.asking ? POSES.sit : POSES.stand;
  }
}

const THINGS_UP = new Set(['watch', 'comeSit', 'chase', 'snap', 'fetch', 'tug', 'prance', 'beg', 'bring', 'splash', 'cookBeg', 'doorHi', 'yap', 'nudge']);
function interested(dog) {
  const t = dog.target && dog.target.kind;
  return THINGS_UP.has(dog.state) || dog.state === 'come' || dog.state === 'wait' || dog.state === 'hi' || dog.state === 'join' || dog.state === 'bolt' || dog.urge === 'dart' || (dog.state === 'roam' && t === 'you')
    || (dog.state === 'loose' && t === 'park') || dog.state === 'lunge' || dog.state === 'jump' || dog.state === 'hello'
    || dog.state === 'lock' || dog.state === 'rush' || dog.state === 'surge'
    || dog.state === 'lookback' || dog.state === 'greet' || dog.state === 'climb' || (dog.heel && dog.state === 'follow')
    || dog.trick === 'sit'
    || dog.state === 'look' || dog.state === 'bark' || dog.state === 'freeze' || dog.state === 'growl' || dog.heedT > 0;
}

const RING_GEO = new THREE.RingGeometry(0.45, 0.55, 40).rotateX(-Math.PI / 2);
export const TELL_ORANGE = new THREE.Color('#f0a040'), TELL_GREEN = new THREE.Color('#4cd07a'), TELL_GREY = new THREE.Color(TUNE.frenzy.whiff.colour);
const TELL_SEGS = 48;
export const TELL_OPACITY = 0.9, TELL_SPENT = TUNE.frenzy.whiff.opacity;
export function tellBand() {
  const g = new THREE.RingGeometry(0.5, 1, TELL_SEGS, 1).rotateX(-Math.PI / 2), p = g.attributes.position.array, n = p.length / 3;
  const dirs = new Float32Array(n * 2), outer = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = p[3 * i], z = p[3 * i + 2], l = Math.hypot(x, z);
    dirs[2 * i] = x / l; dirs[2 * i + 1] = z / l; outer[i] = l > 0.75 ? 1 : 0;
  }
  g.userData.dirs = dirs; g.userData.outer = outer;
  return g;
}
export function setBand(g, r, w) {
  const p = g.attributes.position.array, dirs = g.userData.dirs, outer = g.userData.outer, lo = Math.max(0, r - w / 2), hi = r + w / 2;
  for (let i = 0; i < outer.length; i++) {
    const R = outer[i] ? hi : lo;
    p[3 * i] = dirs[2 * i] * R; p[3 * i + 1] = 0; p[3 * i + 2] = dirs[2 * i + 1] * R;
  }
  g.attributes.position.needsUpdate = true;
}
const RING_COLOURS = new Map();
const ringColour = hex => { let c = RING_COLOURS.get(hex); if (!c) RING_COLOURS.set(hex, (c = new THREE.Color(hex))); return c; };

export function makeDog({ coat = 'peanut', size = 1 } = {}) {
  const name = Object.hasOwn(COATS, coat) ? coat : 'peanut', c = COATS[name], her = name === 'peanut', root = new THREE.Group();
  root.name = her ? 'peanut' : 'dog:' + name;
  root.userData.character = true;
  root.scale.setScalar(size);
  let ring = null, tell = null;
  if (her) {
    ring = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ color: moodColour(0), transparent: true, opacity: 0.8,
      depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    ring.name = 'ring';
    ring.position.y = 0.012;
    ring.renderOrder = 1;
    root.add(ring);
    tell = new THREE.Mesh(tellBand(), new THREE.MeshBasicMaterial({ color: TELL_ORANGE, transparent: true, opacity: TELL_OPACITY,
      depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }));
    tell.name = 'tell';
    tell.position.y = 0.016;
    tell.renderOrder = 2;
    tell.visible = false;
    tell.frustumCulled = false;
    root.add(tell);
  }

  const body = joint(root, 0, STAND.y, HIP_Z, 'body');
  part(body, c.coat, 0.21, 0.21, 0.2, 0, 0.015, -0.02);
  part(body, c.coat, 0.19, 0.16, 0.26, 0, 0.03, 0.2);
  part(body, c.coat, 0.25, 0.27, 0.3, 0, 0.005, 0.46);
  part(body, c.back, 0.15, 0.012, 0.18, 0, 0.12, -0.02);
  part(body, c.back, 0.13, 0.012, 0.24, 0, 0.105, 0.2);
  part(body, c.back, 0.17, 0.012, 0.28, 0, 0.135, 0.46);
  part(body, c.bib, 0.17, 0.2, 0.016, 0, -0.02, 0.61);
  part(body, c.bib, 0.15, 0.014, 0.2, 0, -0.131, 0.5);

  const neck = joint(body, 0, 0.09, 0.57, 'neck');
  part(neck, c.coat, 0.15, 0.17, 0.15, 0, 0.06, 0.02);
  part(neck, c.collar, 0.165, 0.035, 0.165, 0, 0.03, 0.02);
  part(neck, c.tag, 0.03, 0.035, 0.012, 0, 0, 0.108);
  const collar = joint(neck, 0, 0.048, -0.04, 'leadClip');

  const head = joint(neck, 0, 0.15, 0.1, 'head');
  part(head, c.coat, 0.21, 0.165, 0.19, 0, 0.025, 0.015);
  part(head, c.smudge, 0.12, 0.012, 0.08, 0, 0.103, 0.05);
  part(head, c.mask, 0.13, 0.09, 0.1, 0, -0.02, 0.155);
  part(head, c.fade, 0.15, 0.05, 0.012, 0, 0.01, 0.112);
  part(head, c.nose, 0.055, 0.035, 0.02, 0, 0.01, 0.213);
  for (const x of [-0.05, 0.05]) part(head, c.eye, 0.026, 0.022, 0.012, x, 0.05, 0.111);
  const nose = joint(head, 0, 0, 0.225, 'noseTip');
  const mouth = joint(head, 0, -0.03, 0.235, 'mouth');
  const crown = joint(head, 0, 0.11, 0.02, 'crown');
  const ears = [], earTips = [];
  for (const side of [1, -1]) {
    const e = joint(head, side * 0.095, 0.09, -0.04, 'ear');
    if (c.floppy) {
      part(head, c.ear, 0.03, 0.15, 0.085, side * 0.118, -0.005, -0.01);
      part(head, c.earTip, 0.032, 0.03, 0.087, side * 0.118, -0.075, -0.01);
    } else {
      part(e, c.ear, 0.02, 0.07, 0.06, 0, 0.03, 0);
      part(e, c.earTip, 0.022, 0.025, 0.062, 0, 0.07, 0);
    }
    ears.push(e);
    earTips.push(joint(e, 0, 0.083, 0, 'earTip'));
  }

  const legs = [];
  for (const side of [1, -1]) {
    const up = joint(body, side * 0.085, -0.02, 0.5, 'shoulder');
    part(up, c.coat, 0.075, 0.2, 0.085, 0, -0.1, 0);
    const low = joint(up, 0, -0.2, 0, 'elbow');
    part(low, c.coat, 0.068, 0.1, 0.075, 0, -0.05, 0);
    part(low, c.socks, 0.07, 0.09, 0.078, 0, -0.145, 0);
    part(low, c.socks, 0.076, 0.03, 0.1, 0, -0.205, 0.012);
    legs.push(up, low);
  }
  for (const side of [1, -1]) {
    const up = joint(body, side * 0.085, 0, -0.03, 'hip');
    part(up, c.coat, 0.095, 0.24, 0.13, 0, -0.1, 0);
    const low = joint(up, 0, -0.22, 0.01, 'knee');
    part(low, c.coat, 0.062, 0.19, 0.07, 0, -0.095, 0);
    part(low, c.socks, 0.068, 0.03, 0.095, 0, -0.205, 0.018);
    legs.push(up, low);
  }

  const tailBase = joint(body, 0, 0.1, -0.12, 'tailBase');
  const tail = joint(tailBase, 0, 0, 0, 'tail');
  part(tail, c.coat, 0.036, 0.036, 0.25, 0, 0, -0.125);
  part(tail, c.tip, 0.028, 0.028, 0.13, 0, 0, -0.31);

  if (c.one) sealOne(root, 'dog:' + name);
  else seal(root, her ? 'dog' : 'dog:' + name);
  const [fuL, flL, fuR, flR, huL, hkL, huR, hkR] = legs, boxes = [];
  root.traverse(o => { if (o.isMesh && o !== ring && o !== tell) boxes.push(o); });
  let dirt = null;
  if (her) {
    dirt = makeDirt();
    dirt.position.set(...DIRT.blocky);
    body.add(dirt);
  }
  const model = {
    root, ring, tell, body, trunk: body.children.find(m => m.isMesh) || new THREE.Object3D(), neck, head, nose, mouth, crown, collar, ears, earTips, tail,
    tailBase, legs: { fuL, flL, fuR, flR, huL, hkL, huR, hkR }, boxes, parts: her ? makeParts(c) : null,
    joints: [root, body, neck, head, ...ears, fuL, flL, fuR, flR, huL, hkL, huR, hkR, tailBase, tail],
    pose: standing(), want: standing(), poseV: still(), gaitPhase: 0, wagPhase: 0, follow: newFollow(), fresh: true,
    was: { x: 0, z: 0 }, size, snap: 0, bites: 0, skin: null, dirt,
  };
  applyPose(model, model.pose, 0);
  if (her) model.rest = restOf(root);
  return model;
}

const COLLAR = { at: [-0.022, 0.563, 0.314], tilt: 0.935, r: 0.092, band: 0.026 };
const MOUTH = [-0.026, 0.508, 0.52], CROWN = [-0.015, 0.685, 0.42];
const HACKLES = { withers: [0, 0.612, 0.085], rump: [0, 0.652, -0.21], n: [6, 3], tuft: 0.055, wide: 0.05, rise: 0.05, rate: 12,
  colour: '#3e2614' };
const DIRT = { at: [0, 0.61, 0], blocky: [0, 0.125, 0.22], lift: 0.006, round: 0.11, wet: ['#3d2a1a', 0.55], specks: [[0.26, 1.5], [0.2, 2.2]], mid: 0.1,
  lobes: [7, 0.3],
  spots: [[0.025, 0.003, -0.02, 0, 1, 0], [-0.04, 0.042, -0.2, 0, 1, -0.15], [0.1, -0.05, -0.07, 1, 0.4, 0], [-0.08, -0.01, 0.09, -1, 0.6, 0],
    [0.03, -0.012, 0.17, 0, 1, 0.1], [-0.075, -0.005, -0.2, -1, 0.6, 0],
    [0.095, -0.03, 0.16, 1, 0.45, 0.1], [-0.06, -0.016, 0.02, -0.35, 1, 0]] };
const TONGUE = { at: [-0.026, 0.523, 0.47], turn: [0.2, 0, 0] };
const CLIP = [COLLAR.at[0], COLLAR.at[1] + Math.sin(COLLAR.tilt) * (COLLAR.r + 0.006), COLLAR.at[2] - Math.cos(COLLAR.tilt) * (COLLAR.r + 0.006)];
export const DOG_MAP = {
  rest: 100 / 30,
  mirror: ['L-', 'R-'],
  move: 'Pelvis',
  chains: [
    ['body', ['Pelvis', 0.25], ['Spine', 0.25], ['Spine1', 0.25], ['Spine2', 0.25]],
    ['neck', ['Neck', 1]],
    ['body', ['L-Clavicle', 1]], ['body', ['R-Clavicle', 1]],
    ['head', ['Head', 1]],
    ['ears.0', ['Ponytail2', 1]], ['ears.1', ['Ponytail1', 1]],
    ['legs.fuL', ['L-UpperArm', 1]], ['legs.flL', ['L-Forearm', 1], ['L-Hand', 0.5]],
    ['legs.fuR', ['R-UpperArm', 1]], ['legs.flR', ['R-Forearm', 1], ['R-Hand', 0.5]],
    ['legs.huL', ['L-Thigh', 1]], ['legs.hkL', ['L-Calf', 1], ['L-HorseLink', -1]],
    ['legs.huR', ['R-Thigh', 1]], ['legs.hkR', ['R-Calf', 1], ['R-HorseLink', -1]],
    ['tail', ['Tail', 0.25], ['Tail1', 0.25], ['Tail2', 0.25], ['Tail3', 0.25]],
  ],
  pins: [
    ['parts.collar', 'Neck', COLLAR.at, [COLLAR.tilt, 0, 0]],
    ['collar', 'Neck', CLIP],
    ['nose', 'Head', MOUTH], ['mouth', 'Head', MOUTH], ['crown', 'Head', CROWN],
    ['parts.tongue', 'D-jaw01-01', TONGUE.at, TONGUE.turn],
    ['parts.hackles', 'Spine2', HACKLES.withers], ['parts.rump', 'Pelvis', HACKLES.rump],
    ['dirt', 'Spine1', DIRT.at, [0, 0, 0]],
  ],
};

const C_DOWN = new THREE.Vector3(0, -Math.cos(COLLAR.tilt), Math.sin(COLLAR.tilt));
const C_FRONT = new THREE.Vector3(0, Math.sin(COLLAR.tilt), Math.cos(COLLAR.tilt));
const BUCKLE_AT = 0.9;
const BONE_TAG = (() => {
  const end = () => new THREE.CylinderGeometry(0.0068, 0.0068, 0.004, 10).rotateX(Math.PI / 2);
  return mergeGeometries([new THREE.BoxGeometry(0.03, 0.012, 0.004),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, y]) => end().translate(x * 0.016, y * 0.0055, 0))]);
})();
const TONGUE_LEN = 0.08, TONGUE_GEO = (() => {
  const BEND = 0.45, CURL = 1.1, g = new THREE.SphereGeometry(1, 12, 8).scale(0.023, 0.006, TONGUE_LEN / 2).translate(0, 0, TONGUE_LEN / 2);
  const p = g.attributes.position, z0 = BEND * TONGUE_LEN;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (z <= z0) continue;
    const a = CURL * (z - z0) / (TONGUE_LEN - z0), r = z - z0, y = p.getY(i);
    p.setY(i, y * Math.cos(a) - r * Math.sin(a)); p.setZ(i, z0 + y * Math.sin(a) + r * Math.cos(a));
  }
  g.computeVertexNormals();
  return g;
})();
const HACKLE_TUFT = new THREE.BoxGeometry(HACKLES.wide, HACKLES.rise, HACKLES.tuft);
function makeParts(c) {
  const { r, band } = COLLAR, lambert = col => new THREE.MeshLambertMaterial({ color: col });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, band, 28, 1, true),
    new THREE.MeshLambertMaterial({ color: c.collar, side: THREE.DoubleSide }));
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.03, band + 0.006, 0.008), lambert('#1c1b1d'));
  buckle.position.set((r + 0.003) * Math.cos(BUCKLE_AT), 0, (r + 0.003) * Math.sin(BUCKLE_AT));
  buckle.rotation.y = -BUCKLE_AT - Math.PI / 2;
  const clip = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.0026, 6, 14), lambert(c.tag));
  clip.position.set(0, 0, r).addScaledVector(C_DOWN, 0.012);
  const tag = new THREE.Mesh(BONE_TAG, lambert('#c8ccd2'));
  tag.position.set(0, 0, r).addScaledVector(C_DOWN, 0.03);
  clip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), C_FRONT);
  tag.quaternion.copy(clip.quaternion);
  collar.add(buckle, clip, tag);
  collar.castShadow = true;
  const tongue = new THREE.Mesh(TONGUE_GEO, lambert('#e3758e'));
  tongue.visible = false;
  const ridge = n => {
    const g = new THREE.Group(), mat = lambert(HACKLES.colour);
    for (let i = 0; i < n; i++) {
      const t = new THREE.Mesh(HACKLE_TUFT, mat);
      t.position.set(0, HACKLES.rise / 2, (i - (n - 1) / 2) * HACKLES.tuft * 0.9);
      t.rotation.x = i % 2 ? 0.25 : -0.25;
      t.castShadow = true;
      g.add(t);
    }
    g.visible = false; g.scale.y = 0.01;
    return g;
  };
  const hackles = ridge(HACKLES.n[0]), rump = ridge(HACKLES.n[1]);
  for (const [k, m] of Object.entries({ collar, buckle, clip, tag, tongue, hackles, rump })) m.name = k;
  return { collar, buckle, clip, tag, tongue, hackles, rump };
}
function dirtShape() {
  const L = TUNE.hands.hose.look, r = L.size, b = new Batch(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion();
  const [lobes, reach] = DIRT.lobes;
  const splat = (rad, k, lift) => {
    const g = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), e = Math.hypot(x, z);
      const w = rad * e * (1 + reach * Math.max(0, Math.sin(lobes * a + k)) ** 3 + 0.12 * Math.sin(3 * a + 2 * k));
      const px = Math.cos(a) * w, pz = Math.sin(a) * w;
      p.setXYZ(i, px, lift - px * px / (2 * DIRT.round), pz);
    }
    g.computeVertexNormals();
    return g;
  };
  DIRT.spots.slice(0, L.patches).forEach(([x, y, z, nx, ny, nz], i) => {
    n.set(nx, ny, nz).normalize();
    q.setFromUnitVectors(up, n);
    const place = (g, along) => g.translate(0, 0, along).applyQuaternion(q).translate(x, y, z);
    b.add(place(splat(r, i * 1.7, DIRT.lift), 0), L.dirt);
    b.add(place(splat(r * DIRT.wet[1], i * 2.3 + 1, DIRT.lift + 0.002), 0), DIRT.wet[0]);
    const inward = Math.abs(z) < DIRT.mid ? 0 : -Math.sign(z);
    DIRT.specks.forEach(([k, far], j) => b.add(place(splat(r * k, i + far, DIRT.lift), far * r * (inward || (j % 2 ? -1 : 1))), L.dirt));
  });
  dirtLook = { geometry: b.geometry(), material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) };
  return dirtLook;
}
let dirtLook = null;
function makeDirt() {
  const { geometry, material } = dirtLook || dirtShape();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'dirtBlobs';
  const g = new THREE.Group();
  g.name = 'dirt';
  g.add(mesh);
  g.visible = false;
  return g;
}

export const PEANUT_GLB = new URL('../../models/peanut.glb', import.meta.url).href;

let warned = false;
export function dressDog(model, url = PEANUT_GLB) {
  return loadRig(url).then(rig => { bindRig(model, rig, DOG_MAP); return true; }).catch(e => {
    if (!warned) { warned = true; console.warn("Peanut's real model didn't load; she stays blocky:", e && e.message || e); }
    return false;
  });
}

function applyPose(model, p, t) {
  const g = p.gait, s = Math.sin(model.gaitPhase), c = Math.cos(model.gaitPhase), L = model.legs;
  model.body.position.set(-p.y * Math.sin(p.lean), p.y + (0.04 + p.hop) * g * Math.abs(c) + p.bounce * Math.abs(Math.sin(t * BOUNCE_HZ * Math.PI)), HIP_Z);
  model.body.rotation.set(p.pitch, -p.wiggle * Math.sin(model.wagPhase),
    p.roll + p.lean + p.rock * Math.sin(t * ROCK_HZ * 2 * Math.PI) + p.wobble * Math.sin(t * TUNE.home.wobble[1] * 2 * Math.PI));
  L.fuL.rotation.x = p.fu + g * s; L.flL.rotation.x = p.fl + 0.8 * g * Math.max(0, c);
  L.fuR.rotation.x = p.fu - g * s; L.flR.rotation.x = p.fl + 0.8 * g * Math.max(0, -c);
  L.huL.rotation.x = p.hu - g * s; L.hkL.rotation.x = p.hk - 0.6 * g * Math.max(0, -c);
  L.huR.rotation.x = p.hu + g * s; L.hkR.rotation.x = p.hk - 0.6 * g * Math.max(0, c);
  if (p.kick > 1e-3) {
    const k = p.kick * Math.sin(t * KICK_HZ * 2 * Math.PI);
    L.fuL.rotation.x += k; L.huR.rotation.x += k; L.fuR.rotation.x -= k; L.huL.rotation.x -= k;
  }
  model.neck.rotation.x = p.neck; model.neck.rotation.y = CURL_NECK * p.curl;
  L.huL.rotation.z = CURL_LEGS * p.curl + p.droop; L.huR.rotation.z = CURL_LEGS * p.curl + p.droop;
  L.fuL.rotation.z = p.droop; L.fuR.rotation.z = p.droop;
  model.head.rotation.x = p.head + p.chew * Math.sin(t * 14) + p.twitch * Math.sin(t * 11) + SNAP * model.snap;
  model.ears[0].rotation.set(p.earX, 0, -p.earZ);
  model.ears[1].rotation.set(p.earX, 0, p.earZ);
  model.tailBase.rotation.x = p.tail;
  model.tail.rotation.y = p.wag * Math.sin(model.wagPhase) + CURL_TAIL * p.curl;
  model.trunk.scale.y = 1 + p.breathe * Math.sin(t * 2.4);
}

const PERCH_RATE = 6;
POSES.sniffWalk = { ...STAND, y: 0.43, pitch: 0.05, neck: 1.1, head: 0.45, tail: -0.6, wag: 0.2, twitch: 0.06 };
const NOSE_DOWN = new Set([POSES.sniff, POSES.munch, POSES.graze, POSES.drink, POSES.breakfast, POSES.puzzle, POSES.splash]);
const UPPER = ['neck', 'head', 'tail', 'wag', 'twitch', 'chew', 'turn', 'wiggle'];
const WALKING = new Map();
function onTheMove(base) {
  if (NOSE_DOWN.has(base)) return POSES.sniffWalk;
  let w = WALKING.get(base);
  if (!w) {
    w = { ...STAND };
    for (const k of UPPER) w[k] = base[k];
    WALKING.set(base, w);
  }
  return w;
}
const herself = (dog, match) => !(dog.wrestle && dog.wrestle.phase) && !dog.carried && !dog.perch && !(dog.dizzy > 0 && !dog.wobble) && !(dog.resist > 0) && !(dog.state === 'lap' && at(dog))
  && !(dog.state === 'climb' && dog.mark) && !tugging(dog, match);
export function poseDog(model, dog, t, dt, match = null) {
  const F = TUNE.leadFeel, jump = dt > 0 ? Math.min(JUMP, F.reelJump + F.reelSpeed * dt) : JUMP;
  const was = model.was, step = model.fresh ? 0 : Math.hypot(dog.x - was.x, dog.z - was.z), moved = step > JUMP ? 0 : step;
  was.x = dog.x; was.z = dog.z;
  const going = dt > 0 ? moved / dt : 0, G = TUNE.gait.glide;
  model.going = going > G.on || (!!model.going && going > G.off);
  let base = poseFor(dog, match);
  if (model.going && !base.lively && herself(dog, match)) base = onTheMove(base);
  const w = model.want, p = model.pose, zoom = Math.min(100, Math.max(0, dog.zoom || 0));
  for (let i = 0; i < KEYS.length; i++) w[KEYS[i]] = base[KEYS[i]];
  const short = dog.state === 'trick' && base === POSES.flat && dog.cue ? 1 - howFar(dog.cue.how) : 0;
  for (let i = 0; short > 0 && i < KEYS.length; i++) w[KEYS[i]] += (STAND[KEYS[i]] - w[KEYS[i]]) * short;
  if (base.sat && model.skin) w.hk = TUNE.model.sitKnee;
  if (dog.state === 'pat') w.lean = -PAT_LEAN * (dog.leanTo || 0);
  const tug = tugging(dog, match), ai = tug && match.player === 'you' ? match.her : null, warn = ai ? ai.warn : 0;
  for (let i = 0; warn > 0 && i < CROUCH_KEYS.length; i++) { const k = CROUCH_KEYS[i]; w[k] += (POSES.tugCrouch[k] - w[k]) * warn; }
  const hs = dog.habit && dog.habit.kind === 'scratch' ? dog.habit : null;
  const gest = !(dog.cue && dog.cue.kind) ? dog.gesture || hs : hs && dog.cue.kind === 'stare' ? hs : null;
  const low = base === POSES.creep || base === POSES.slink;
  const ears = warn > TUG_EARS || low ? EARS.back : dog.state === 'lock' || dog.state === 'stare' || dog.perkT > 0 ? EARS.prick : dog.zoom > 75 || dog.frenzy || dog.state === 'hide' || dog.state === 'startle' || dog.hiding || dog.crouch || dog.grumpyT > 0 || dog.headLow || base === POSES.zoom ? EARS.back
    : interested(dog) ? EARS.up : EARS.calm;
  w.earX = ears[0]; w.earZ = ears[1];
  if (dog.grumpyT > 0 && base.lively) { w.tail -= 0.35; w.wag *= 0.3; }
  const FL = dog.feel && base.lively && !low && !dog.frenzy && base !== POSES.growl ? FEEL[dog.feel] : null;
  if (FL) {
    w.tail = FL.tail; w.wag = FL.wag;
    if (!(dog.zoom > 75)) { w.earX = FL.ears[0]; w.earZ = FL.ears[1]; }
  }
  if (dog.breeze > 0) { const e = Math.min(1, dog.breeze * TUNE.gusts.ears); w.earX += (EARS.back[0] - w.earX) * e; w.earZ += (EARS.back[1] - w.earZ) * e; }
  const gTo = gest && gest.kind === 'scratch' ? POSES.sit : gest && gest.kind === 'bow' ? POSES.bow : null;
  if (gTo) {
    const e = ramp(gest.t, gest.dur, TUNE.asPeanut.bodyDraw.ease);
    for (let i = 0; i < KEYS.length; i++) { const k = KEYS[i], to = k === 'hk' && gTo.sat && model.skin ? TUNE.model.sitKnee : gTo[k]; w[k] += (to - w[k]) * e; }
  }
  const hab = dog.habit;
  if (hab && hab.kind === 'stretch') {
    const S = TUNE.habits.stretch, e = ramp(hab.t, hab.dur, TUNE.asPeanut.bodyDraw.ease * 2), b = Math.max(0, Math.min(1, (hab.t / hab.dur - S.bow) / 0.2 + 0.5));
    for (let i = 0; i < KEYS.length; i++) { const k = KEYS[i], to = POSES.bow[k] + (POSES.backStretch[k] - POSES.bow[k]) * b; w[k] += (to - w[k]) * e; }
  }
  const atSlats = dog.friend ? dog.face || 0 : 0, FN = TUNE.daily.fence, wr = !!(dog.wrestle && dog.wrestle.phase);
  if (atSlats > 0 && !wr) { w.pitch += FN.pitch * atSlats; w.neck += FN.neck * atSlats; }
  const k = model.size || 1, speed = dt > 0 ? moved / dt : 0, stride = strideAt(TUNE.gait.dogStride * k, speed, TUNE.dogTrot * k);
  w.gait = base.lively && moved > 0 && !(gest && gest.kind === 'scratch') ? strideSwing(stride, STAND.y * k) * (low ? TUNE.asPeanut.bodyDraw.gaitK : 1) : 0;
  if (base.lively) w.tail += zoom / 100 * 0.45;
  const barked = Math.min(dog.state === 'bark' ? dog.barked ?? Infinity : Infinity, wr ? dog.wrestle.bark : Infinity);
  if (barked < Infinity) w.neck -= BARK * Math.exp(-BARK_RATE * barked);
  if (dog.wobble && dog.dizzy > 0) w.wobble = Math.max(w.wobble, TUNE.frenzy.wobble);
  const M = TUNE.motion, hop = dog.state === 'hop' && dog.hop ? dog.hop : null;
  const floor = !hop && !(dog.up > 0) && base.lively && herself(dog, match) && !dog.frenzy;
  const bend = floor ? Math.max(-M.lean.max, Math.min(M.lean.max, -M.lean.k * (model.yawV || 0) * going)) : 0;
  w.lean += bend;
  const rawAcc = model.fresh || !floor ? 0 : Math.max(-M.surge.cap, Math.min(M.surge.cap, (going - (model.goingWas || 0)) / Math.max(dt, 1e-6)));
  model.goingWas = going;
  model.acc = model.fresh ? 0 : ease(model.acc || 0, rawAcc, M.surge.ease, dt);
  w.pitch += Math.max(-M.surge.max, Math.min(M.surge.max, -M.surge.k * model.acc));
  if (hop) w.gait = 0;
  const pv = model.poseV;
  for (let i = 0; i < ALL.length; i++) { const k = ALL[i]; if (model.fresh) { p[k] = w[k]; pv[k] = 0; } else spring(p, pv, k, w[k], SLOW.has(k) ? M.over : M.pose, dt); }
  const bites = dog.bites || 0;
  model.snap = bites !== model.bites && !model.fresh ? 1 : ease(model.snap, 0, SNAP_RATE, dt);
  model.bites = bites;
  const yank = !!ai && ai.surge.yank > 0;
  model.yankK = yank && !model.yanking && !model.fresh ? 1 : ease(model.yankK || 0, 0, SNAP_RATE, dt);
  model.yanking = yank;
  model.tug = model.fresh ? (tug ? 1 : 0) : ease(model.tug || 0, tug ? 1 : 0, RATE, dt);

  const lapping = dog.state === 'lap' && at(dog), th = dog.thing;
  model.lap = model.fresh ? (lapping ? 1 : 0) : ease(model.lap || 0, lapping ? 1 : 0, 4 / TUNE.things.hop, dt);
  const lk = th ? model.lap : 0;
  if (dog.perch) model.perchAt = dog.perch;
  model.perchK = model.fresh ? (dog.perch ? 1 : 0) : ease(model.perchK || 0, dog.perch ? 1 : 0, PERCH_RATE, dt);
  const up = dog.state === 'climb' && !!dog.mark;
  if (up) {
    const m = dog.mark, g = Math.hypot(dog.x - m.x, dog.z - m.z) || 1, k = Math.max(0, g - CLIMB_TO) / g, c = model.climbAt || (model.climbAt = { x: 0, z: 0 });
    c.x = (m.x - dog.x) * k; c.z = (m.z - dog.z) * k;
  }
  model.climbK = model.fresh ? (up ? 1 : 0) : ease(model.climbK || 0, up ? 1 : 0, PERCH_RATE, dt);
  const ck = model.climbAt ? model.climbK : 0;
  const nest = !!(dog.crouch && dog.crouchAt);
  if (nest) { const c = model.nestAt || (model.nestAt = { x: 0, z: 0 }); c.x = dog.crouchAt.x - dog.x; c.z = dog.crouchAt.z - dog.z; }
  model.nestK = model.fresh ? (nest ? 1 : 0) : ease(model.nestK || 0, nest ? 1 : 0, TUNE.asPeanut.uproar.swell.nest, dt);
  const nk = model.nestAt ? model.nestK : 0;
  model.held = model.fresh ? (dog.carried ? 1 : 0) : ease(model.held || 0, dog.carried ? 1 : 0, PERCH_RATE, dt);
  const HP = M.hop, pen = TUNE.asPeanut.pen;
  let hx = 0, hz = 0, hk = -1, gather = 0, liftTo = dog.up || 0;
  if (hop) {
    const k = Math.min(1, hop.t / pen.hopFor), A = HP.crouch[0], B = HP.crouch[1], E = HP.crouch[2];
    hk = k < A ? 0 : (k - A) / (1 - A);
    gather = k < B ? Math.sin(0.5 * Math.PI * k / B) ** 2 : k < E ? Math.cos(0.5 * Math.PI * (k - B) / (E - B)) ** 2 : 0;
    hx = hop.x0 + (hop.x1 - hop.x0) * hk - dog.x; hz = hop.z0 + (hop.z1 - hop.z0) * hk - dog.z;
    liftTo = hop.up0 + (hop.up1 - hop.up0) * hk + pen.arc * 4 * hk * (1 - hk);
  }
  const landed = !!model.hopWas && model.hopWas !== hop;
  const touched = landed && model.hopWas.t >= pen.hopFor - 1e-9;
  model.hopWas = hop;
  model.landT = model.fresh ? Infinity : landed ? 0 : (model.landT ?? Infinity) + dt;
  const pk = model.perchAt ? model.perchK : 0, px = hx + dog.x + (lk ? (th.lapX - dog.x) * lk : 0) + (ck ? model.climbAt.x * ck : 0) + (nk ? model.nestAt.x * nk : 0),
    pz = hz + dog.z + (lk ? (th.lapZ - dog.z) * lk : 0) + (ck ? model.climbAt.z * ck : 0) + (nk ? model.nestAt.z * nk : 0) - FN.push * atSlats;
  place(model, pk ? px + (model.perchAt.x - px) * pk : px, LAP_SEAT * lk + (pk ? model.perchAt.y * pk : 0) + HELD_LIFT * model.held, pk ? pz + (model.perchAt.z - pz) * pk : pz, RATE, dt, jump);
  const LF = model.lifted || (model.lifted = { y: liftTo }), LV = model.liftV || (model.liftV = { y: 0 });
  if (model.fresh || hop) { LV.y = model.fresh || !(dt > 0) ? 0 : (liftTo - LF.y) / dt; LF.y = liftTo; }
  else if (touched) { LF.y = liftTo; LV.y = 0; }
  else { if (landed) LV.y = 0; spring(LF, LV, 'y', liftTo, M.lift, dt); }
  const lift = LF.y;
  model.root.position.y += lift;
  if (model.ring) model.ring.position.y = 0.012 - HELD_LIFT * model.held - lift;
  const face = dog.heading + (dog.carried ? Math.PI / 2 : 0), MT = M.turn;
  if (model.fresh || model.yaw === undefined) { model.yaw = face; model.yawV = 0; }
  else {
    const left = Math.atan2(Math.sin(face - model.yaw), Math.cos(face - model.yaw));
    model.yawV = ease(model.yawV, Math.max(-MT.max, Math.min(MT.max, MT.rate * left)), MT.ease, dt);
    model.yaw += model.yawV * dt;
  }
  model.root.rotation.y = model.yaw - CURL_MID * p.curl;
  const dw = model.drawnWas || (model.drawnWas = { x: model.root.position.x, z: model.root.position.z });
  const drawnStep = model.fresh || moved === 0 ? 0 : Math.min(M.stepMax * dt, Math.hypot(model.root.position.x - dw.x, model.root.position.z - dw.z));
  dw.x = model.root.position.x; dw.z = model.root.position.z;
  model.gaitPhase = (model.gaitPhase + 2 * Math.PI * drawnStep / stride) % (2 * Math.PI);
  const happy = (FL ? FL.wagHz : 0) + (dog.wiggling ? WIGGLE_WAG : 0) + (dog.state === 'pat' || dog.state === 'hello' ? PAT_WAG : 0) + (dog.friend && dog.state === 'friend' ? FN.wag : 0);
  model.wagPhase = (model.wagPhase + dt * 2 * Math.PI * (1.5 + 0.035 * zoom + happy)) % (2 * Math.PI);

  applyPose(model, p, t);

  hopBody(model, gather, hk, model.landT, HP);
  const ahead = floor ? Math.max(-M.look.max, Math.min(M.look.max, M.look.k * Math.atan2(Math.sin(face - model.yaw), Math.cos(face - model.yaw)))) : 0;
  model.look = model.fresh ? ahead : ease(model.look || 0, ahead, M.look.ease, dt);
  model.head.rotation.y = p.turn + model.look; model.neck.rotation.z = 0; model.tail.rotation.z = 0;
  const tilted = dog.state === 'lookback' || !!dog.puppy;
  model.tilt = model.fresh ? (tilted ? 1 : 0) : ease(model.tilt || 0, tilted ? 1 : 0, TILT_RATE, dt);
  model.head.rotation.z = LOOK_TILT * model.tilt;
  const TL = TUNE.habits.tilt, tk = dog.tiltT > 0 ? 1 - dog.tiltT / TL.for : 1, tiltTo = tk < 0.88 ? (tk < TL.swap ? 1 : -1) * (dog.tiltSide || 1) * TL.angle : 0;
  model.headTilt = model.fresh ? tiltTo : ease(model.headTilt || 0, tiltTo, TILT_RATE * 1.5, dt);
  model.head.rotation.z += model.headTilt;
  if (model.tug > 1e-3) {
    model.head.rotation.y += TUG_SHAKE * model.tug * Math.sin(t * TUG_HZ * 2 * Math.PI);
    model.neck.rotation.x -= TUG_SNAP * model.yankK;
  }
  if ((dog.state === 'lock' || dog.state === 'stare') && dog.lockOn) {
    const a = Math.atan2(dog.lockOn.x - dog.x, dog.lockOn.z - dog.z) - dog.heading, w = Math.atan2(Math.sin(a), Math.cos(a));
    model.head.rotation.y = Math.max(-LOCK_TURN, Math.min(LOCK_TURN, w));
  }
  if (dog.perkT > 0 && dog.perkAt) {
    const a = Math.atan2(dog.perkAt[0] - dog.x, dog.perkAt[1] - dog.z) - dog.heading, w = Math.atan2(Math.sin(a), Math.cos(a));
    model.head.rotation.y = Math.max(-LOCK_TURN, Math.min(LOCK_TURN, w)) * Math.min(1, dog.perkT / PERK_EASE);
  }
  model.yawn = 0;
  if (dog.slurp) model.neck.rotation.x += TUNE.habits.slurp.bob * Math.sin(t * TUNE.habits.slurp.hz * 2 * Math.PI);
  if (dog.moment === 'couchCurl') model.tailBase.rotation.x += THUMP * Math.max(0, Math.sin(t * THUMP_HZ * 2 * Math.PI));
  const N = model.neck.rotation, Hd = model.head.rotation, E0 = model.ears[0].rotation, E1 = model.ears[1].rotation;
  const nx0 = N.x, hx0 = Hd.x, hy0 = Hd.y, ex0 = E0.x, ex1 = E1.x;
  cueing(model, dog, t);
  model.habNear = dog.habit && OVERLAID.has(dog.habit.kind) ? HABIT_BLEND : Math.max(0, (model.habNear || 0) - dt);
  const ov = model.over || (model.over = [0, 0, 0, 0, 0]), now = [N.x - nx0, Hd.x - hx0, Hd.y - hy0, E0.x - ex0, E1.x - ex1];
  for (let i = 0; i < 5; i++) ov[i] = model.habNear > 0 && !model.fresh ? ease(ov[i], now[i], HABIT_EASE, dt) : now[i];
  N.x = nx0 + ov[0]; Hd.x = hx0 + ov[1]; Hd.y = hy0 + ov[2]; E0.x = ex0 + ov[3]; E1.x = ex1 + ov[4];
  const cued = !!dog.cue && !!dog.cue.kind && dog.cue.t < dog.cue.dur;
  if (dog.nose > 0 && !cued) model.neck.rotation.x += (SNIFF_AT.neck + SNIFF_AT.bob * Math.sin(t * SNIFF_AT.hz * 2 * Math.PI)) * dog.nose;
  if (dog.state === 'proll' && dog.trick) {
    const u = Math.min(1, Math.max(0, (dog.stateT || 0) / TUNE.asPeanut.roll));
    model.body.rotation.z += TRICK_TURN * u * u * (3 - 2 * u);
  }
  if (base === POSES.splash) model.legs.fuL.rotation.x -= SPLASH_PAW * (0.5 + 0.5 * Math.sin(t * SPLASH_HZ * 2 * Math.PI));

  if (model.ring) {
    const col = model.ring.material.color, to = ringColour(moodColour(zoom));
    if (model.fresh) col.copy(to);
    else { col.r = ease(col.r, to.r, RING_RATE, dt); col.g = ease(col.g, to.g, RING_RATE, dt); col.b = ease(col.b, to.b, RING_RATE, dt); }
  }
  if (model.tell) {
    const r = ringOf(dog, TUNE.frenzy), on = !!r, m = model.tell.material;
    if (on !== model.tell.visible) model.tell.visible = on;
    if (on) {
      if (r.r !== model.tellR) { setBand(model.tell.geometry, r.r, TUNE.frenzy.band); model.tellR = r.r; }
      m.color.copy(r.spent ? TELL_GREY : r.green ? TELL_GREEN : TELL_ORANGE);
      m.opacity = r.spent ? TELL_SPENT : TELL_OPACITY;
    }
  }
  const moodOff = !!dog.frenzy || !!dog.player;
  if (model.ring && model.ring.visible === moodOff) model.ring.visible = !moodOff;

  drawnBy.set(dog, model);
  if (model.parts) robeDog(model, dog.gown);
  followJoints(model);
  if (model.parts) { mouthFor(model, dog, t, dt); hackles(model, dog, dt); }
  model.fresh = false;
}

const CROUCH = { y: 1, pitch: -0.08, fu: 0.3, fl: -0.6, hu: 0.45, hk: -0.7, neck: 0.12 };
const RISE = { y: 0, pitch: -0.28, fu: -1.0, fl: 1.0, hu: 0.7, hk: 0.15, neck: -0.15 };
const FALL = { y: 0, pitch: 0.14, fu: -0.55, fl: 0.15, hu: -0.35, hk: -0.9, neck: 0.1 };
function hopBody(model, gather, hk, landT, HP) {
  const settle = landT < HP.settle ? Math.sin(Math.PI * landT / HP.settle) * HP.land / HP.dip : 0;
  const c = gather + settle, air = hk > 0 ? Math.sin(Math.PI * hk) * HP.stretch : 0, m = hk * hk * (3 - 2 * hk);
  if (!(c > 1e-4) && !(air > 1e-4)) return;
  const at = key => CROUCH[key] * c + air * (RISE[key] * (1 - m) + FALL[key] * m), L = model.legs;
  model.body.position.y -= HP.dip * at('y');
  model.body.rotation.x += at('pitch'); model.neck.rotation.x += at('neck');
  L.fuL.rotation.x += at('fu'); L.fuR.rotation.x += at('fu'); L.flL.rotation.x += at('fl'); L.flR.rotation.x += at('fl');
  L.huL.rotation.x += at('hu'); L.huR.rotation.x += at('hu'); L.hkL.rotation.x += at('hk'); L.hkR.rotation.x += at('hk');
}

function hackles(model, dog, dt) {
  const P = model.parts, up = dog.state === 'lock' ? 1 : 0;
  model.hackle = model.fresh ? up : ease(model.hackle || 0, up, HACKLES.rate, dt);
  for (const g of [P.hackles, P.rump]) { g.visible = model.hackle > 0.02 && !model.robed; g.scale.y = Math.max(0.01, model.hackle); }
}

export const mouthFull = game => !!((game.ball && game.ball.state === 'mouth') || (game.parkBall && game.parkBall.state === 'mouth') || (game.asPeanut && game.asPeanut.carry) || (game.dog && game.dog.carry) || (game.dog && game.dog.holds)
  || (game.use && game.use.id === 'tug') || (game.dog && game.dog.state === 'prance') || (game.match && game.match.kind === 'lead'));

const TONGUE_OUT = new Set(['pant', 'play', 'trot', 'chase', 'fetch', 'snap', 'frenzy', 'hi', 'join', 'romp', 'homeLap']);
const _jaw = new THREE.Quaternion(), JAW_AXIS = new THREE.Vector3(0, 0, 1);
function mouthFor(model, dog, t, dt) {
  const k = model.skin, P = model.parts, M = TUNE.model;
  const lick = !!dog.cue && dog.cue.kind === 'lick' && dog.cue.t < dog.cue.dur * 0.7;
  const hot = !!dog.want && dog.want.kind === 'hot';
  const out = !!k && !model.full && (TONGUE_OUT.has(dog.state) || lick || hot || dog.panting || dog.puffT > 0 || (dog.wrestle && dog.wrestle.phase) || model.pose.gait >= M.trotTongue
    || dog.slurp || model.yawn > 0.3);
  model.tongue = model.fresh ? (out ? 1 : 0) : ease(model.tongue || 0, out ? 1 : 0, M.tongueRate, dt);
  P.tongue.visible = !!k && model.tongue > 0.02;
  if (!k) return;
  let jaw = k.jaw;
  if (!jaw) {
    const pin = k.pins.find(p => p.o === P.tongue);
    jaw = k.jaw = { b: pin.b, q0: pin.q0, at: new THREE.Vector3().setFromMatrixPosition(pin.local),
      out: new THREE.Vector3(0, 0, TONGUE_LEN).applyMatrix3(new THREE.Matrix3().setFromMatrix4(pin.local)) };
  }
  const HD = TUNE.habits, lap = dog.slurp ? 0.55 + 0.45 * Math.max(0, Math.sin(t * HD.slurp.hz * 2 * Math.PI)) : 1;
  P.tongue.position.copy(jaw.at).addScaledVector(jaw.out, model.tongue * lap - 1);
  const open = Math.max(model.tongue * M.pant * (1 + M.flutter * Math.sin(t * M.pantHz * 2 * Math.PI)), (model.yawn || 0) * HD.draw.jaw);
  jaw.b.quaternion.copy(jaw.q0).multiply(_jaw.setFromAxisAngle(JAW_AXIS, open));
}
