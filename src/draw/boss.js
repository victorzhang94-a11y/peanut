import * as THREE from 'three';
import { Batch, box } from './batch.js?v=0da81a3';
import { makePerson, posePerson } from './person.js?v=0da81a3';
import { makeStars, poseStars, mud } from './people.js?v=0da81a3';
import { bossOn, limping, stained } from '../boss.js?v=0da81a3';
import { YARD, windOf, thongAt, lidLane, inReach } from '../bossfight.js?v=0da81a3';
import { PLACES } from '../dodgyhouse.js?v=0da81a3';
import { TUNE } from '../tune.js?v=0da81a3';
import { spring } from '../ease.js?v=0da81a3';
import { goonPiece, drawGoons, goonPoses, hideGoons, GOON_PIECES } from './bossgoons.js?v=0da81a3';

const LAM = new THREE.MeshLambertMaterial({ vertexColors: true });
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const HOT = '#ff5a2e', WET = '#38a6ff', NEAR = TUNE.camHeight;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler(), _c = new THREE.Color(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const show = (m, on) => { if (m && m.visible !== on) m.visible = on; return on; };


const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
const SHAPES = {
  thong: b => { b.add(box(-0.065, 0, -0.15, 0.065, 0.028, 0.16), '#2fae7a').add(box(-0.066, 0.006, -0.151, 0.066, 0.014, 0.161), '#1f7f58'); for (const s of [-1, 1]) b.add(box(-0.012, 0, -0.07, 0.012, 0.016, 0.07).rotateY(s * 0.55).translate(s * 0.03, 0.035, 0.02), '#f4d03f'); },
  phone: b => { b.add(box(-0.05, -0.1, -0.011, 0.05, 0.1, 0.011), '#1f2228').add(box(-0.042, -0.086, 0.011, 0.042, 0.086, 0.0135), '#7fd0ff').add(box(-0.042, 0.03, 0.0135, 0.042, 0.062, 0.015), '#ffffff'); },
  cord: b => { b.add(cyl(0.02, 0.02, 0.9, 7).rotateZ(Math.PI / 2).translate(0, 0.02, 0), '#efe4bb').add(cyl(0.035, 0.02, 0.09, 7).rotateZ(Math.PI / 2).translate(0.47, 0.02, 0), '#d8c98f').add(cyl(0.02, 0.035, 0.09, 7).rotateZ(Math.PI / 2).translate(-0.47, 0.02, 0), '#d8c98f'); },
  ends: b => { for (const s of [-1, 1]) b.add(cyl(0.018, 0.018, 0.42, 6).translate(0, -0.21, 0).rotateZ(s * 0.22), '#efe4bb').add(cyl(0.02, 0.034, 0.08, 6).translate(0, -0.45, 0).rotateZ(s * 0.22), '#d8c98f'); b.add(box(-0.05, -0.04, -0.025, 0.05, 0.04, 0.03), '#efe4bb'); },
  lid: b => { b.add(cyl(0.4, 0.4, 0.05, 18), '#aab3b5').add(cyl(0.34, 0.34, 0.066, 18), '#8f999c').add(cyl(0.4, 0.4, 0.02, 18).translate(0, 0.02, 0), '#c5ccce').add(box(-0.1, 0.03, -0.025, 0.1, 0.09, 0.025), '#5c6366'); },
  wheel: b => { b.add(new THREE.TorusGeometry(0.36, 0.035, 6, 20).rotateX(Math.PI / 2), '#26282b').add(cyl(0.05, 0.05, 0.09, 8), '#c9cdd1'); for (let i = 0; i < 6; i++) b.add(box(-0.34, -0.008, -0.008, 0.34, 0.008, 0.008).rotateY(i * Math.PI / 6), '#c9cdd1'); },
  nozzle: b => { b.add(cyl(0.03, 0.045, 0.22, 8).rotateX(Math.PI / 2).translate(0, 0, 0.08), '#e0b12f').add(cyl(0.05, 0.05, 0.05, 8).rotateX(Math.PI / 2).translate(0, 0, -0.04), '#3a3c3e'); },
  arrow: b => { b.add(new THREE.ConeGeometry(0.2, 0.3, 4).rotateX(Math.PI), '#ffc23c').add(box(-0.07, 0.12, -0.07, 0.07, 0.4, 0.07), '#ffc23c'); },
  paper: b => { b.add(cyl(0.045, 0.05, 0.52, 10).translate(0, -0.2, 0), '#efece2').add(cyl(0.047, 0.047, 0.03, 10).translate(0, -0.1, 0), '#c8402f'); for (const y of [-0.24, -0.3, -0.36]) b.add(cyl(0.0505, 0.0505, 0.012, 10).translate(0, y, 0), '#8d8f8c'); },
  slap: b => { b.add(box(-0.07, -0.42, -0.016, 0.07, -0.06, 0.016), '#2fae7a').add(box(-0.071, -0.421, -0.006, 0.071, -0.059, 0.006), '#1f7f58').add(box(-0.05, -0.2, 0.016, 0.05, -0.17, 0.05), '#f4d03f'); },
  slipper: b => { b.add(box(-0.062, 0, -0.14, 0.062, 0.03, 0.155), '#f3d9e0').add(new THREE.SphereGeometry(0.075, 9, 6, 0, TAU, 0, Math.PI / 2).scale(0.92, 0.95, 1.05).translate(0, 0.022, 0.075), '#f08fb0').add(new THREE.SphereGeometry(0.026, 6, 5).translate(0, 0.095, 0.1), '#ffffff'); },
  bin: b => { b.add(cyl(0.44, 0.34, 0.92, 4).rotateY(Math.PI / 4).scale(0.92, 1, 1).translate(0, 0.54, 0), '#3f6a52').add(box(-0.33, 0.99, -0.36, 0.33, 1.06, 0.36), '#d8a32c').add(box(-0.3, 1.02, -0.46, 0.3, 1.06, -0.36), '#2f5140').add(cyl(0.12, 0.12, 0.09, 12).rotateZ(Math.PI / 2).translate(-0.3, 0.12, -0.28), '#26282b').add(cyl(0.12, 0.12, 0.09, 12).rotateZ(Math.PI / 2).translate(0.3, 0.12, -0.28), '#26282b').add(box(-0.13, 0.5, 0.29, 0.13, 0.7, 0.31), '#f3efe2'); },
  whisk: b => { b.add(cyl(0.018, 0.022, 0.2, 7).translate(0, -0.02, 0), '#2b2d31'); for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.075, 0.007, 5, 16).scale(1, 1.75, 1).translate(0, 0.2, 0).rotateY(i * Math.PI / 4), '#dfe5e8'); },
  bent: b => { b.add(cyl(0.018, 0.022, 0.2, 7).translate(0, -0.02, 0), '#2b2d31'); for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.075, 0.007, 5, 16).scale(1.25 - 0.2 * i, 1.35, 1).translate(0, 0.14, 0).rotateY(i * 0.95).rotateX(1.25 + 0.16 * i).translate(0, 0.08, 0), '#dfe5e8'); },
  leaf: b => { b.add(new THREE.SphereGeometry(0.075, 7, 5).scale(1, 0.12, 0.55).rotateY(0.5), '#5f9a3a').add(box(-0.006, 0.002, -0.006, 0.1, 0.012, 0.006).rotateY(0.5), '#7a5a34').add(new THREE.SphereGeometry(0.035, 6, 4).scale(1, 0.2, 0.5).translate(-0.06, 0.0, 0.07), '#c98f3a'); },
  grass: b => { for (const [x, y, r, c, f] of [[-0.08, 0.4, 0.075, 0, -1], [0.02, 0.35, 0.06, 1, -1], [0.1, 0.42, 0.045, 0, -1], [-0.02, 0.23, 0.045, 1, -1], [0.09, 0.03, 0.07, 0, -1], [-0.01, 0.0, 0.055, 1, -1], [0.11, 0.3, 0.05, 0, 1], [0.05, 0.25, 0.04, 1, 1], [-0.12, 0.12, 0.045, 0, 1]]) b.add(new THREE.CircleGeometry(r, 7).scale(1.15, 0.8, 1).rotateZ(x * 20).rotateY(f < 0 ? Math.PI : 0).translate(x, y, f * (0.1125 + c * 0.0015)), c ? '#8fbf3c' : '#6fa030'); },
  knee: b => { for (const [x, y, r, c] of [[0, -0.02, 0.055, 0], [0.025, -0.06, 0.035, 1], [-0.03, -0.09, 0.03, 0]]) b.add(new THREE.CircleGeometry(r, 7).scale(1, 0.85, 1).translate(x, y, 0.08 + c * 0.0015), c ? '#8fbf3c' : '#6fa030'); },
  band: b => { b.add(new THREE.TorusGeometry(0.125, 0.02, 6, 20).rotateX(Math.PI / 2).scale(1, 1, 1.12), '#f3e9c4'); for (const s of [-1, 1]) b.add(cyl(0.015, 0.02, 0.26, 6).translate(0, -0.13, 0).rotateX(0.7).rotateZ(s * 0.35).translate(0, 0, -0.14), '#f3e9c4').add(cyl(0.02, 0.032, 0.06, 6).translate(0, -0.27, 0).rotateX(0.7).rotateZ(s * 0.35).translate(0, 0, -0.14), '#d8c98f'); },
  bow: b => { b.add(box(-0.02, -0.01, -0.02, 0.02, 0.03, 0.02), '#d8c98f'); for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.05, 0.014, 5, 12).rotateX(Math.PI / 2).translate(s * 0.06, 0.015, 0), '#f3e9c4').add(cyl(0.012, 0.018, 0.16, 6).rotateZ(s * 1.1).translate(s * 0.08, 0.0, -0.06), '#f3e9c4'); },
  pow: b => { for (const [r, c, y] of [[0.62, '#ff8a1f', 0], [0.44, '#fff3b0', 0.01]]) { const sh = new THREE.Shape(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, q = (i % 2 ? 0.55 : 1) * r * (i % 4 === 0 ? 1.12 : 1); if (i) sh.lineTo(Math.sin(a) * q, Math.cos(a) * q); else sh.moveTo(0, q); } b.add(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(0, y, 0), c); } },
  door: b => { b.add(box(0, 0.04, -0.02, 0.86, 2.06, 0.02), '#7d8f6a').add(box(0.1, 1.1, 0.02, 0.76, 1.85, 0.03), '#6d7e5c').add(box(0.1, 0.2, 0.02, 0.76, 0.95, 0.03), '#6d7e5c').add(box(0.74, 0.98, 0.02, 0.8, 1.04, 0.07), '#d9cfb4'); },
};
const made = new Map();
const geo = k => { let g = made.get(k); if (!g) { const b = new Batch(); SHAPES[k](b); made.set(k, g = b.geometry()); } return g; };

const MARK_V = 'varying vec2 q; uniform vec2 size; void main() { q = position.xz * size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * size.x, position.y, position.z * size.y, 1.0); }';
const MARK_F = `varying vec2 q; uniform vec2 size; uniform float kind, k, t, lanes, gapAt, arc, side, now, fade, flash; uniform vec3 hot; uniform vec4 yard; uniform vec3 place;
float edge(float d, float w) { return 1.0 - smoothstep(w, w + 0.035, abs(d)); }
void main() {
  float a = 0.0, clear = 0.0;
  if (kind < 1.5) {
    float n = max(lanes, 1.0), x = q.x / size.x + 0.5, i = floor(clamp(x, 0.0, 0.9999) * n), w = size.x / n, u = (fract(clamp(x, 0.0, 0.9999) * n) - 0.5) * w, z = q.y;
    float in1 = 1.0 - smoothstep(w * 0.5 - 0.1, w * 0.5 - 0.06, abs(u)), full = step(z, size.y * k);
    float ch = smoothstep(0.42, 0.5, abs(fract(z * 0.8 - t * 1.6 + abs(u) * 0.9) - 0.5));             // arrows, running the way it'll come
    a = in1 * (0.2 + 0.34 * full + 0.22 * ch * full) + edge(abs(u) - (w * 0.5 - 0.09), 0.02) * 0.85;
    a *= smoothstep(0.0, 0.35, z) * (1.0 - smoothstep(size.y - 0.5, size.y, z));
  } else {
    float r = length(q), th = atan(q.x, q.y) * side, s = (th + arc) / (2.0 * arc);                       // 0 where it starts, 1 where it ends
    if (r > size.y || s < 0.0 || s > 1.0) discard;
    float full = step(s, k), ch = smoothstep(0.4, 0.5, abs(fract(s * 7.0 - t * 1.3 + r * 0.12) - 0.5));
    a = 0.2 + 0.26 * full + 0.2 * ch * full + edge(r - size.y + 0.06, 0.03) * 0.5 + (edge(s * r, 0.05) + edge((1.0 - s) * r, 0.05)) * 0.5;
    if (now >= 0.0) a = s < now ? 0.1 : 0.34 + 0.2 * ch;
    a *= smoothstep(0.35, 0.9, r);
  }
  if (kind > 0.5 && kind < 1.5) { float w0 = floor(clamp(q.x / size.x + 0.5, 0.0, 0.9999) * lanes); if (abs(w0 - gapAt) < 0.5) { clear = 1.0; a *= 0.62; } }
  float c = cos(place.z), n2 = sin(place.z); vec2 g = vec2(place.x + c * q.x + n2 * q.y, place.y - n2 * q.x + c * q.y);   // (nothing past his fences)
  if (g.x < yard.x || g.x > yard.z || g.y < yard.y || g.y > yard.w) discard;
  gl_FragColor = vec4(mix(mix(hot, vec3(0.12, 0.85, 0.42), clear), vec3(1.0), flash), clamp(a, 0.0, 1.0) * fade);
  #include <colorspace_fragment>
}`;

export function makeBoss(view, group) {
  const bv = { view, group, step: 0, all: [], on: false, models: [], now: null, look: -1, k: 0, cam: { x: 0, z: -61, far: 12, low: 0, v: { x: 0, z: 0, far: 0, low: 0 } }, bits: [], bitN: 0, seed: 7, items: [], drip: 0, puffT: 0, ringT: 0, shakeT: 0, roll: 0, warmed: 0, powT: 9, px: 0, pz: 0, days: null, flash: 0, hitT: 9, hits: 0 };
  return bv;
}
const r01 = bv => { bv.seed = (bv.seed * 1664525 + 1013904223) >>> 0; return bv.seed / 4294967296; };
function add(bv, m, name) { m.name = 'boss:' + name; m.visible = false; bv.group.add(m); bv.all.push(m); return m; }
const solid = (bv, k, shadow = true) => { const m = new THREE.Mesh(geo(k), LAM); m.castShadow = shadow; return add(bv, m, k); };
const many = (bv, g, mat, n, name) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) m.setColorAt(i, _c.set('#ffffff')); return add(bv, m, name); };

const BUILD = [
  bv => model(bv, 0), bv => model(bv, 1), bv => model(bv, 2), bv => model(bv, 3),
  bv => {
    bv.uniforms = { size: { value: new THREE.Vector2(1, 1) }, kind: { value: 0 }, k: { value: 0 }, t: { value: 0 }, lanes: { value: 1 }, gapAt: { value: -1 }, arc: { value: 1 }, side: { value: 1 }, now: { value: -1 }, fade: { value: 1 }, flash: { value: 0 },
      hot: { value: new THREE.Color(HOT) }, yard: { value: new THREE.Vector4(YARD[0] - 0.9, YARD[1] - 1.2, YARD[2] + 0.6, YARD[3] + 0.1) }, place: { value: new THREE.Vector3() } };
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    bv.mark = add(bv, new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: bv.uniforms, vertexShader: MARK_V, fragmentShader: MARK_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), 'mark');
    bv.mark.frustumCulled = false; bv.mark.renderOrder = 2;
    bv.laneGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5); bv.roundGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    bv.dots = many(bv, new THREE.CircleGeometry(0.12, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), 26 + BACK, 'dots'); for (let i = 0; i < 26 + BACK; i++) bv.dots.setColorAt(i, _c.set(i < 26 ? HOT : '#ffe2b8'));
    bv.homing = add(bv, new THREE.Mesh(new THREE.CircleGeometry(0.42, 3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe2b8', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })), 'homing');
    bv.ring = add(bv, new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })), 'ring');
    bv.feet = add(bv, new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide })), 'feet'); bv.feet.renderOrder = 3;
  },
  bv => {
    bv.things = ['thong', 'thong', 'phone', 'phone', 'cord'].map(k => solid(bv, k));
    bv.ends = solid(bv, 'ends'); bv.nozzle = solid(bv, 'nozzle'); bv.arrow = solid(bv, 'arrow', false); bv.paper = solid(bv, 'paper'); bv.slap = solid(bv, 'slap'); bv.pow = add(bv, new THREE.Mesh(geo('pow'), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: false })), 'pow'); bv.pow.renderOrder = 6; bv.whisk = solid(bv, 'whisk'); bv.bent = solid(bv, 'bent'); bv.wstars = add(bv, makeStars(), 'wstars'); bv.leaf = solid(bv, 'door'); bv.leaf.position.set(PLACES.door[0] - 0.43, 0, PLACES.door[1] - 0.29);
    bv.dark = add(bv, new THREE.Mesh(new THREE.PlaneGeometry(0.86, 2.02), new THREE.MeshBasicMaterial({ color: '#1c1613', side: THREE.DoubleSide })), 'dark'); bv.dark.position.set(PLACES.door[0], 1.05, PLACES.door[1] - 0.3);
  },
  bv => {
    bv.lids = many(bv, geo('lid'), LAM, 6, 'lids'); bv.wheels = many(bv, geo('wheel'), LAM, 3, 'wheels'); bv.lids.castShadow = bv.wheels.castShadow = true;
    bv.hose = many(bv, cyl(0.035, 0.035, 1, 6), new THREE.MeshLambertMaterial({ color: '#3f9d5b' }), 14, 'hose'); bv.water = many(bv, new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: '#d9f1ff', transparent: true, opacity: 0.85 }), 54, 'water');
    bv.puffs = many(bv, new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), 64, 'bits');
    for (let i = 0; i < 64; i++) bv.bits.push({ on: false, t: 0, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.1, fall: 0 });
    bv.rope = many(bv, cyl(0.042, 0.042, 1, 7), new THREE.MeshLambertMaterial({ color: '#f3e9c4' }), 9, 'rope');
  },
  ...Array.from({ length: GOON_PIECES }, (_, i) => bv => { bv.shape = geo; goonPiece(bv, i); }),
];
function model(bv, i) {
  const m = makePerson('boss' + (i + 1));
  m.root.rotation.order = 'YXZ'; m.root.visible = false; m.stars = makeStars(); m.root.add(m.stars); m.dizzy = 0; bv.group.add(m.root); bv.models[i] = m;
}
export function readyBoss(bv) { while (bv.step < BUILD.length) BUILD[bv.step++](bv); }


function bit(bv, x, y, z, vx, vy, vz, size, life, colour, fall = 5) {
  const i = bv.bitN++ % bv.bits.length, q = bv.bits[i];
  q.on = true; q.t = 0; q.life = life; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.size = size; q.fall = fall;
  bv.puffs.setColorAt(i, _c.set(colour)); bv.puffs.instanceColor.needsUpdate = true;
}
function burst(bv, x, y, z, n, speed, colour, size = 0.16, life = 0.55, fall = 5, up = 1.6) { for (let i = 0; i < n; i++) { const a = (i + r01(bv)) / n * TAU, s = speed * (0.6 + 0.7 * r01(bv)); bit(bv, x, y, z, Math.sin(a) * s, up * (0.5 + r01(bv)), Math.cos(a) * s, size * (0.7 + 0.6 * r01(bv)), life * (0.8 + 0.5 * r01(bv)), colour, fall); } }
function drawBits(bv, dt) {
  let top = 0;
  for (let i = 0; i < bv.bits.length; i++) {
    const q = bv.bits[i];
    if (q.on && (q.t += dt) >= q.life) q.on = false;
    if (!q.on) { bv.puffs.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
    q.vy -= q.fall * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(0.03, q.y + q.vy * dt); if (q.fall < 1) { q.vx *= Math.exp(-3 * dt); q.vz *= Math.exp(-3 * dt); }
    const u = q.t / q.life, s = q.size * (q.fall < 1 ? 0.6 + 1.2 * Math.sqrt(u) : 1) * (1 - u * u);
    bv.puffs.setMatrixAt(i, _m.compose(_p.set(q.x, q.y, q.z), _q.identity(), _s.set(s, s, s))); top = i + 1;
  }
  bv.puffs.count = top; show(bv.puffs, top > 0); bv.puffs.instanceMatrix.needsUpdate = true;
}


let ON = null;
function arms(x0, x1, z0, z1, k) { const A = ON.arms, a = A[0].rotation, b = A[1].rotation; a.x += (x0 - a.x) * k; b.x += (x1 - b.x) * k; a.z += (z0 - a.z) * k; b.z += (z1 - b.z) * k; }
function elbows(p, q, k) { const F = ON.fores, a = F[0].rotation, b = F[1].rotation; a.x += (p - a.x) * k; b.x += (q - b.x) * k; }

function poseHim(bv, M, B, C, t, dt, S) {
  const A = M.arms, L = M.legs, K = M.shins, u = windOf(B), e = sm(u * 1.35), mad = B.round;
  A[0].rotation.z = A[1].rotation.z = 0; M.lean.rotation.z = 0; M.lean.rotation.y = 0; M.root.rotation.x = 0;
  ON = M;
  if (!C && (B.phase === 'goons' || (B.phase === 'out' && B.goons.sat))) {
    const h = Math.sin(t * 6.5); if (B.goons.sat) { arms(-0.5, -0.5, 1.15, -1.15, 1); elbows(-0.3, -0.3, 1); M.lean.rotation.x -= 0.2 + 0.06 * h; M.head.rotation.x -= 0.35; } else { arms(-0.4, -0.4, 0.2, -0.2, 0.8); M.lean.rotation.x += 0.35 + 0.05 * h; } return;
  }
  if (C) {
    if (C.name === 'enter' || C.name === 'short') { const w = Math.sin(t * 13); arms(-2.3 + 0.3 * w, -2.3 - 0.3 * w, 0.3, -0.3, 0.75); elbows(-0.7, -0.7, 1); M.lean.rotation.x += 0.14; }
    else if (C.name === 'won') {
      const E = TUNE.boss.scene.won, shy = sm((C.t - 0.7) / 0.5) * (1 - sm((C.t - E.turn) / 0.5)), proud = sm((C.t - E.turn) / 0.5);
      arms(-0.75, -0.75, -0.62, 0.62, shy); elbows(-0.55, -0.55, shy); M.head.rotation.x += 0.4 * shy - 0.28 * proud; M.lean.rotation.x -= 0.08 * proud;
    } else if (S.side === 'peanut') { const k = Math.max(C.swing, sm((C.t - 0.6) / 0.5) * (C.t < TUNE.boss.scene.lost.land ? 1 : 0)); arms(-1.5, -1.5, -0.1, 0.1, k); elbows(-0.05, -0.05, k); M.lean.rotation.x -= 0.16 * k; M.head.rotation.x -= 0.2 * k; }
    else { const k = C.swing, back = sm((C.t - TUNE.boss.scene.lost.lift) / 0.7); arms(-2.95 + 0.25 * back, -2.95 + 0.25 * back, 0.12, -0.12, k); elbows(-0.15, -0.15, k); M.lean.rotation.x -= 0.12 * k; const f = sm((C.t - TUNE.boss.scene.lost.fly) / 0.12) * (1 - sm((C.t - TUNE.boss.scene.lost.fly - 0.3) / 0.4)); arms(-1.1, -1.1, 0.1, -0.1, f); M.lean.rotation.x += 0.6 * f; }
    if (C.name === 'lost' && C.busy > 0) { const j = 0.12 * Math.sin(t * 23); arms(-1.25 + j, -1.25 - j, -0.25, 0.25, C.busy); elbows(-0.55, -0.55, C.busy); M.lean.rotation.x += 0.35 * C.busy; M.head.rotation.x += 0.3 * C.busy; return; }
    if (C.name === 'lost' && C.t > TUNE.boss.scene.lost.stay && C.t < TUNE.boss.scene.lost.clunk + 0.5 && C.swing < 0.05) { arms(-0.2, -1.55, 0.5, 0, 1); elbows(-1.6, -0.05, 1); }
    return;
  }
  if (B.phase === 'wind') {
    const shake = Math.sin(t * 58) * 0.014 * e * (0.6 + 0.4 * mad), side = B.sign.side;
    if (B.kind === 'charge') { arms(1.75, 1.75, 0.42, -0.42, e); elbows(-0.1, -0.1, e); M.lean.rotation.x += 0.62 * e; M.head.rotation.x -= 0.35 * e; L[1].rotation.x += -0.75 * Math.max(0, Math.sin(t * 15)) * e; K[1].rotation.x += 0.9 * Math.max(0, Math.sin(t * 15)) * e; }
    else if (B.kind === 'fake') {
      const showT = TUNE.boss.fake.show * TUNE.boss.slow[B.side] * TUNE.boss.hot[B.round - 1], a = sm(B.pt / 0.22), b = sm((B.pt - showT) / 0.2), w = side * a * (1 - 2 * b), back = sm((B.pt - showT - 0.2) / 0.18);
      arms(0, 0, 1.6 * w, 1.6 * w, 1 - back); elbows(0, 0, 1 - back); M.lean.rotation.z = -0.3 * w * (1 - back);
      arms(1.75, 1.75, 0.42, -0.42, back); M.lean.rotation.x += 0.2 * a + 0.42 * back;
    } else if (B.kind === 'thong') { arms(-0.5, -3.15, 0.35, -0.2, e); elbows(-0.2, -0.55, e); M.lean.rotation.x -= 0.3 * e; L[0].rotation.x -= 0.95 * e; K[0].rotation.x += 0.7 * e; }
    else if (B.kind === 'lids') { squat(M, e); arms(-0.15, -0.15, 1.5, -1.5, e); elbows(-0.05, -0.05, e); }
    else if (B.kind === 'hose') { const j = Math.max(0, u - 0.25) * 0.16 * Math.sin(t * 41); M.root.rotation.y -= side * 1.25 * e; arms(-1.25 + j, -1.45 - j, 0.05, 0.45, e); elbows(-0.35, -0.15, e); M.lean.rotation.x -= 0.16 * e; }
    M.root.position.x += shake;
  } else if (B.phase === 'go') {
    if (B.kind === 'charge' || B.kind === 'fake') { arms(1.55, 1.55, 0.35, -0.35, 1); M.lean.rotation.x += 0.66; M.head.rotation.x -= 0.4; M.root.position.y += 0.07 * Math.abs(Math.sin(t * 17)); }
    else if (B.kind === 'thong') { const f = sm(B.pt / 0.12); arms(-0.4, -3.1 + 2.2 * f, 0.5, -0.25, B.thong.back ? 0.6 : 1); if (B.thong.back) { arms(-1.4, -1.4, 0.3, -0.3, sm((B.pt - 0.9) / 0.5)); } M.lean.rotation.x += 0.35 * f * (1 - sm((B.pt - 0.2) / 0.4)); L[0].rotation.x -= 0.5; K[0].rotation.x += 0.8; M.root.position.y += 0.05 * Math.abs(Math.sin(t * 9)); }
    else if (B.kind === 'lids') { const f = sm(B.pt / 0.18); squat(M, 1 - 0.6 * f); arms(-1.7 * f, -1.7 * f, 1.4 * (1 - f) + 0.15, -1.4 * (1 - f) - 0.15, 1); M.lean.rotation.x += 0.35 * f; }
    else { const j = 0.09 * Math.sin(t * 47); arms(-1.3 + j, -1.42 - j, 0.05, 0.35, 1); elbows(-0.3, -0.12, 1); M.lean.rotation.x -= 0.2; }
  } else if (B.phase === 'stumble') {
    if (B.handy.st === 'down' && B.handy.t < 0.5) { const q = Math.min(1, B.pt / 0.42), y = Math.sin(Math.PI * q); M.root.position.y += 0.95 * y; M.root.rotation.x = 1.25 * y; arms(-2.9, -2.9, 0.5, -0.5, 1); L[0].rotation.x = 0.7 * y; L[1].rotation.x = 0.3 * y; return; }
    const w = Math.sin(t * 7.5), k = 1 - sm((B.pt - B.wait + 0.3) / 0.3);
    M.lean.rotation.x += (0.62 + 0.14 * w) * k; M.lean.rotation.z = 0.26 * Math.sin(t * 5.1) * k; arms(-0.7 + 1.1 * w, -0.7 - 1.1 * w, 0.9, -0.9, k); L[0].rotation.x -= 0.35 * Math.max(0, w) * k; L[1].rotation.x -= 0.35 * Math.max(0, -w) * k;
  } else if (B.phase === 'tug') {
    const y = B.match.her, w = B.match.her.warn, k = B.match.her.surge.yank > 0 ? 1 : 0;
    M.lean.rotation.x -= 0.34 + 0.18 * k - 0.4 * w; arms(-0.95, -0.95, -0.3, 0.3, 1); elbows(-0.75, -0.75, 1); L[0].rotation.x -= 0.45; L[1].rotation.x -= 0.15; K[0].rotation.x += 0.35; K[1].rotation.x += 0.4; M.root.position.x += 0.012 * Math.sin(t * 50) * (0.3 + w); if (!y) return;
  } else if (B.phase === 'out') { arms(0.3, 0.3, 1.05, -1.05, 1); elbows(-1.9, -1.9, 1); M.lean.rotation.x -= 0.18 + 0.06 * Math.sin(t * 11); }
  else if (B.phase === 'break') {
    const p = sm(B.pt / 0.35) * (1 - sm((B.pt - B.wait + 0.3) / 0.3)), w = Math.sin(t * (14 + 3 * mad)); arms(-2.7 + 0.3 * w, -2.7 - 0.3 * w, 0.35, -0.35, p); elbows(-0.6, -0.6, p); M.lean.rotation.x += (0.1 + 0.1 * w) * p; M.root.position.y += (mad - 1) * 0.09 * Math.abs(Math.sin(t * 8)) * p;
  } else if (B.phase === 'rest') {
    if (B.hop > 0) M.root.position.y += 0.32 * Math.sin(Math.PI * clamp(1 - B.hop / TUNE.boss.prowl.hop[1], 0, 1));
    const w = Math.sin(t * (6 + 2 * mad)); if (mad > 1) { arms(-0.4, -2.2 + 0.35 * w, 0.35, -0.25, 0.8); elbows(-1.3, -1.1, 0.8); } else { arms(-0.35, -0.35, 0.5, -0.5, 0.6); elbows(-1.2, -1.2, 0.6); }
    M.lean.rotation.x += 0.08 * mad; M.lean.rotation.z = 0.04 * mad * w;
  }
}
function squat(M, e) { M.hips.position.y -= 0.36 * M.hip * e; for (let i = 0; i < 2; i++) { M.legs[i].rotation.x -= 1.05 * e; M.shins[i].rotation.x += 1.9 * e; M.legs[i].rotation.z = (i ? -0.35 : 0.35) * e; } M.lean.rotation.x += 0.22 * e; }


function poseYou(bv, S, B, C, t, dt, game, me, pea) {
  const mine = S.side === 'you', M = mine ? me : pea, r = M.root, D = B.dodge, b = B.me;
  if (r.rotation.order !== 'YXZ') r.rotation.order = 'YXZ';
  r.rotation.x = 0; r.rotation.z = 0;
  r.position.x = C ? C.me.x : b.x; r.position.z = C ? C.me.z : b.z;
  if (C) {
    const m = C.me;
    if (m.held || m.y > 0.01) { r.position.y = m.y; if (mine) { r.rotation.x = -Math.PI / 2 * Math.min(1, m.tip) - Math.max(0, m.tip - 1) * 3.6; r.rotation.y = m.h; const w = Math.sin(t * 19); for (let i = 0; i < 2; i++) { M.arms[i].rotation.x = -2.2 + (i ? w : -w); M.legs[i].rotation.x = (i ? -w : w) * 0.7; } } else { r.rotation.y = m.h; r.rotation.z = 0; r.rotation.x = -0.12; } }
    return;
  }
  const secs = TUNE.boss.dodge.secs, u = D.t / secs;
  r.rotation.y = b.h;
  if (u < 1 && B.down <= 0) {
    const e = Math.sin(Math.PI * u), k = D.tired ? 0.5 : 1;
    if (mine) {
      const a = TAU * sm(u) * (D.tired ? 0 : 1), h = 0.55; r.rotation.x = a + 0.5 * e * (D.tired ? 1 : 0);
      r.position.y = h * (1 - Math.cos(a)) * 0.62 + 0.12 * e; r.position.x -= Math.sin(b.h) * Math.sin(a) * h; r.position.z -= Math.cos(b.h) * Math.sin(a) * h;
      for (let i = 0; i < 2; i++) { M.legs[i].rotation.x -= 1.5 * e * k; M.shins[i].rotation.x += 1.9 * e * k; M.arms[i].rotation.x = -1.7 * e; }
      M.hips.rotation.x += 0.5 * e * k;
    } else { r.position.y = 0.16 * e * k; r.rotation.x = (u < 0.5 ? -0.3 : 0.28) * e; r.scale.set(1 - 0.08 * e, 1 - 0.18 * e, 1 + 0.2 * e); }
  } else if (!mine && r.scale.y !== M.size) r.scale.setScalar(M.size || 1);
  if (B.down > 0 && !mine) { const e = sm((T().down - B.down) / 0.16) * sm(B.down / 0.2); r.rotation.z = 1.45 * e; r.position.y += 0.1 * e; }
  const W = B.swing;
  if (B.down <= 0 && (W.on || W.t < 0.34)) {
    if (W.on) { const k = sm(W.t / W.secs); if (mine) { M.arms[1].rotation.x = -2.9 * Math.min(1, k * 2.5); M.arms[1].rotation.z = -0.25; M.fores[1].rotation.x = -0.5; M.arms[0].rotation.x = -0.7; M.lean.rotation.x += 0.12; r.position.y += 0.16 * Math.sin(Math.PI * k); } else { r.position.y += 0.42 * Math.sin(Math.PI * Math.min(1, k * 0.7)); r.rotation.x = -0.6 * k; } }
    else { const down = sm(W.t / 0.08), back = 1 - sm((W.t - 0.2) / 0.14); if (mine) { M.arms[1].rotation.x = (-2.9 + 2.15 * down) * back + M.arms[1].rotation.x * (1 - back); M.fores[1].rotation.x = -0.12; M.lean.rotation.x += 0.42 * down * back; M.legs[0].rotation.x -= 0.55 * down * back; } else { r.position.y += 0.3 * (1 - down) + 0.1 * Math.sin(Math.PI * clamp(W.t / 0.3, 0, 1)); r.rotation.x = -0.6 * (1 - down) + 0.35 * down * back; } }
  }
  if (mine && !W.on && W.t > 0.2 && B.down <= 0 && u >= 1) for (let i = 0; i < 4; i++) if (bv.items[i].state === 'held') { const k = sm(bv.items[i].t / 0.25); M.arms[0].rotation.x += (-2.95 - M.arms[0].rotation.x) * k; M.arms[0].rotation.z *= 1 - k; M.fores[0].rotation.x *= 1 - k; }
  if (B.phase === 'tug') {
    const k = clamp(1 - (B.tapped ?? 9) / 0.12, 0, 1);
    if (mine) { M.lean.rotation.x = 0.1 - 0.24 * k; M.hips.rotation.x = 0.12; M.hips.position.y -= 0.12; for (const A of M.arms) A.rotation.x = -1.2 + 0.25 * k; for (const F of M.fores) F.rotation.x = -0.15 - 0.55 * k; M.legs[0].rotation.x -= 0.75; M.shins[0].rotation.x += 0.7; M.legs[1].rotation.x += 0.2; M.shins[1].rotation.x += 0.45; }  else { r.rotation.x = -0.2 - 0.08 * k; r.position.y += 0.02; r.rotation.z = 0.07 * Math.sin(t * 21); }
  }
  r.visible = !(B.safe > 0 && B.down <= 0 && Math.floor(t * 15) % 2 && B.phase !== 'tug');
}
const T = () => TUNE.boss;


const WS = { dizzy: 0 };
function workman(bv, S, B, C, t, dt, game) {
  const H = B.handy, p = game.dodgy.handy, M = bv.view.people && bv.view.people.get(p);
  if (!M) { show(bv.whisk, false); show(bv.bent, false); show(bv.wstars, false); return; }
  const r = M.root, A = M.arms, F = M.fores, L = M.legs, K = M.shins, asks = !!C && C.name === 'won' && !!S.say && S.say.key === 'whisk', cheer = !!C && C.name === 'lost' && C.t > TUNE.boss.scene.lost.laugh;
  const both = (x0, x1, z0, z1, e) => { A[0].rotation.x = x0; A[1].rotation.x = x1; A[0].rotation.z = z0; A[1].rotation.z = z1; F[0].rotation.x = F[1].rotation.x = e; };
  r.position.x = H.x; r.position.z = H.z; r.rotation.y = H.h;
  if (r.rotation.order !== 'YXZ') r.rotation.order = 'YXZ'; r.rotation.x = 0;
  const w = Math.sin(t * 17);
  if (asks) { both(-0.2, -2.3 + 0.12 * w, 0.1, -0.1, -0.25); }
  else if (H.st === 'walk') { A[1].rotation.x = -0.9; F[1].rotation.x = -0.5; }
  else if (cheer) {  }
  else if (H.st === 'fix') {
    const j = sm(H.flinch / 0.18) * (H.flinch > 0 ? 1 : 0), up = H.look > 0 ? 1 : 0, e = 1 - 0.55 * j;
    squat(M, 0.92 * e); both(-1.15 + 0.16 * w * (1 - up), -1.15 - 0.16 * w * (1 - up), -0.12, 0.12, -0.55); M.lean.rotation.x += 0.22 * e; M.head.rotation.x += up ? -0.35 : 0.35;
    if (j) { both(-2.6 * j, -2.6 * j, 0.35, -0.35, -1.5 * j); r.position.y += 0.22 * Math.sin(Math.PI * Math.min(1, H.flinch / 0.6)); M.lean.rotation.x -= 0.3 * j; }
  } else if (H.st === 'dash') { both(-0.9 + 0.9 * w, -2.9, 0.1, -0.1, -0.4); M.lean.rotation.x += 0.3; r.position.y += 0.06 * Math.abs(w); }
  else if (H.st === 'between') { const k = B.phase === 'wind' ? 1 : 0; both(-0.3, k ? -1.6 : -2.9 + 0.3 * w, 1.1, -0.1, -0.1); L[0].rotation.x -= 0.35; L[1].rotation.x += 0.35; M.lean.rotation.x -= 0.1 + 0.16 * k; if (k) M.lean.rotation.z = 0.04 * Math.sin(t * 40); }
  else if (H.st === 'down') {
    const u = Math.min(1, H.t / 0.35); r.position.y -= (M.hip - 0.13) * sm(u); r.rotation.y += (1 - sm(u)) * 5; for (let i = 0; i < 2; i++) { L[i].rotation.x = -1.42 * u; L[i].rotation.z = (i ? -0.28 : 0.28) * u; K[i].rotation.x = 0.12; }
    both(0.45, -1.35, 0.3, -0.1, -0.35); M.lean.rotation.x += 0.1; M.lean.rotation.z = 0.16 * Math.sin(t * 3.4) * u; M.head.rotation.x = 0.25 + 0.1 * Math.sin(t * 3.4 + 1);
  } else {
    const s = Math.sin(t * 9); r.position.y -= M.hip - 0.42; M.hips.rotation.x += 1.25; M.lean.rotation.x += 0; for (let i = 0; i < 2; i++) { const q = i ? s : -s; L[i].rotation.x = -1.2 + 0.3 * q; K[i].rotation.x = 1.55; A[i].rotation.x = -1.35 - 0.35 * q; F[i].rotation.x = -0.05; } M.head.rotation.x = -0.75;
  }
  const holds = asks || H.st === 'dash' || H.st === 'between' || H.st === 'down' || H.st === 'crawl' || H.st === 'walk';
  if (M.hand && bv.whisk.parent !== M.hand) M.hand.add(bv.whisk, bv.bent);
  show(bv.whisk, holds && !H.bent); show(bv.bent, holds && H.bent); for (const m of [bv.whisk, bv.bent]) { m.position.set(0, 0, 0.02); m.rotation.set(H.st === 'between' && B.phase === 'wind' ? 1.5 : Math.PI, 0, 0); m.scale.setScalar(1.7); }
  r.updateMatrixWorld(true); if (M.top) { M.top.getWorldPosition(_w); bv.group.worldToLocal(_w); } else _w.set(H.x, 1, H.z);
  poseStars(bv.wstars, WS, H.st === 'down' ? 1 : 0, 0, 0, dt); bv.wstars.position.set(_w.x, _w.y + 0.12, _w.z);
}


function wear(bv, M, B, S, t, C) {
  const got = S.items, thongLift = B.kind === 'thong' && (B.phase === 'go' || (B.phase === 'wind' && windOf(B) > 0.35)) ? got : -1, gone4 = bv.look === 3;
  for (let i = 0; i < 5; i++) {
    const m = bv.things[i], it = bv.items[i];
    if (i < got && it.state === 'on') { it.state = 'held'; it.t = 0; it.sx = (C ? C.he : B.he).x; it.sz = (C ? C.he : B.he).z; }
    else if (i >= got && it.state !== 'on') it.state = 'on';
    if (it.state === 'on') {
      if (i === 4) { show(m, false); continue; }
      const at = i < 2 ? M.shins[i] : M.hips;
      if (m.parent !== at) at.add(m);
      if (i < 2) { const off = i === got && B.loose > 0 && !C ? 1 : 0; m.position.set(0, -(M.hip - M.thigh) - 0.004 + 0.05 * off, 0.045 + 0.07 * off); m.rotation.set(0, 0, 0); if (off) m.rotation.set(0.55 + 0.3 * Math.sin(t * 13), 0.5, 0.25); m.scale.setScalar(off ? 1.25 : 1); }  else {
        const s = i === 2 ? 1 : -1, ringing = B.round === 2 && !C && Math.floor(t * 1.4 + i * 0.5) % 2 === 0; const off = i === got && B.loose > 0 && !C ? 1 : 0; m.position.set(s * (M.width / 2 + 0.035 + 0.09 * off), 0.06 + 0.07 * off, 0.03 + 0.05 * off); m.rotation.set(-0.1, s * Math.PI / 2, (ringing ? 0.22 * Math.sin(t * 60) : 0) + off * s * (0.9 + 0.35 * Math.sin(t * 9))); m.scale.setScalar(ringing || off ? 1.6 : 1.4);
      }
      show(m, thongLift !== i);
    }
  }
  if (bv.ends.parent !== M.hips) M.hips.add(bv.ends);
  const loose = B.round === 3 ? B.loose / TUNE.boss.takes[2][0] : 0;
  bv.ends.position.set(0.05, 0.1, 0.15); bv.ends.rotation.set(-0.12, 0, 0.12 * Math.sin(t * 6)); bv.ends.scale.set(1.1 + 0.5 * loose, 1 + 1.0 * loose, 1.1);
  show(bv.ends, !gone4 && B.phase !== 'tug');
}
function had(bv, S, B, C, t, dt, me, pea) {
  const mine = S.side === 'you', b = C ? C.me : B.me;
  for (let i = 0; i < 5; i++) {
    const it = bv.items[i], m = bv.things[i];
    if (!it || it.state === 'on') continue;
    if (m.parent !== bv.group) bv.group.add(m);
    it.t += dt; show(m, true); m.scale.setScalar(i === 4 ? 1.15 : 1.35);
    const px = GATE_PILE[0] + (i % 3) * 0.42, pz = GATE_PILE[1] + Math.floor(i / 3) * 0.3;
    if (it.state === 'held') {
      const h = b.h, f = mine ? 0.1 : 0.5, side = mine ? me.arms[0].position.x : 0; it.x = b.x + Math.sin(h) * f + Math.cos(h) * side; it.y = mine ? 2.12 : 0.5; it.z = b.z + Math.cos(h) * f - Math.sin(h) * side;
      const u = clamp(it.t / 0.34, 0, 1);
      m.position.set(it.sx + (it.x - it.sx) * u, (1 + (it.y - 1) * u) + 1.7 * u * (1 - u) * 2 + (b.y || 0), it.sz + (it.z - it.sz) * u); m.rotation.set(mine ? 0.5 : 0, h + Math.PI / 2, mine ? 0 : 0.25 * Math.sin(t * 16));
      if (it.t > (i === 4 ? 1e9 : 1.5)) { it.state = 'fly'; it.t = 0; it.fx = it.x; it.fy = it.y; it.fz = it.z; }
      if (i === 4 && C && C.name === 'won' && C.t > 9) {  }
    } else if (it.state === 'fly') {
      const u = Math.min(1, it.t / 0.7); m.position.set(it.fx + (px - it.fx) * u, it.fy * (1 - u) + 5.2 * u * (1 - u) + 0.03, it.fz + (pz - it.fz) * u); m.rotation.set(u * 9, u * 5, 0); if (u >= 1) it.state = 'pile';
    } else { m.position.set(px, i === 2 || i === 3 ? 0.03 : 0.02, pz); m.rotation.set(i === 2 || i === 3 ? -Math.PI / 2 : 0, i * 1.3, 0); }
  }
}
const GATE_PILE = [0.9, PLACES.yard[3] + 0.42];


const BACK = 16, RET = { sign: null, thong: { back: true, sx: 0, sz: 0, ax: 0, az: 0, mx: 0, mz: 0 } };

const TH = { x: 0, y: 0, z: 0 }, LN = { x: 0, z: 0, off: 0 };
function signs(bv, B, t, dt) {
  const U = bv.uniforms, S = B.sign, k = windOf(B), wind = B.phase === 'wind', go = B.phase === 'go', lane = B.kind === 'charge' || B.kind === 'fake', m = bv.mark;
  bv.flash = Math.max(0, bv.flash - dt * 4);
  let on = false;
  if ((wind || go) && lane) {
    on = true; if (m.geometry !== bv.laneGeo) m.geometry = bv.laneGeo;
    U.kind.value = 0; U.lanes.value = 1; U.size.value.set(TUNE.boss.charge.wide * 2 + 0.25, go ? 12 : Math.min(12, S.far + TUNE.boss.charge.past + 0.6)); U.hot.value.set(HOT); U.k.value = go ? 1 : B.kind === 'fake' ? (S.swung ? sm((B.pt - (B.windFor - TUNE.boss.fake.then * TUNE.boss.slow[B.side] * TUNE.boss.hot[B.round - 1])) / (TUNE.boss.fake.then * TUNE.boss.slow[B.side] * TUNE.boss.hot[B.round - 1])) : 0.3) : k; U.fade.value = go ? 0.75 : Math.min(1, k * 7);
    place(m, U, go ? B.he.x : S.x, go ? B.he.z : S.z, go ? B.he.h : S.h);
  } else if ((wind || (go && B.pt < 0.5)) && B.kind === 'lids') {
    on = true; if (m.geometry !== bv.laneGeo) m.geometry = bv.laneGeo;
    const L = TUNE.boss.lids; U.kind.value = 1; U.lanes.value = L.n; U.gapAt.value = S.gapAt; U.size.value.set(L.n * L.gap, 9.5); U.hot.value.set(HOT); U.k.value = go ? 1 : k; U.fade.value = go ? 1 - B.pt * 1.6 : Math.min(1, k * 6);
    const c = Math.cos(S.h), s = Math.sin(S.h); place(m, U, S.x + c * S.shift, S.z - s * S.shift, S.h);
  } else if ((wind || go) && B.kind === 'hose') {
    on = true; if (m.geometry !== bv.roundGeo) m.geometry = bv.roundGeo;
    const H = TUNE.boss.hose; U.kind.value = 2; U.size.value.set(H.far, H.far); U.hot.value.set(WET); U.k.value = go ? 1 : k; U.now.value = go ? B.pt / H.secs : -1; U.arc.value = H.arc; U.side.value = S.side; U.fade.value = go ? 0.85 : Math.min(1, k * 6); place(m, U, S.x, S.z, S.h);
  }
  U.t.value = t; U.flash.value = bv.flash;
  show(m, on);
  const arc = B.kind === 'thong' && (wind || (go && B.thong.on)), D = bv.dots;
  if (show(D, arc)) {
    if (wind) { const Q = B.thong; Q.back = false; Q.sx = B.he.x; Q.sz = B.he.z; const dx = B.me.x - Q.sx, dz = B.me.z - Q.sz, d = Math.hypot(dx, dz) || 1, q = (d + TUNE.boss.thong.past) / d; Q.ax = clamp(Q.sx + dx * q, YARD[0] - 0.4, YARD[2] + 0.4); Q.az = clamp(Q.sz + dz * q, YARD[1] - 0.2, YARD[3] + 0.6); Q.mx = B.me.x; Q.mz = B.me.z; }
    const n = 26, from = go ? B.thong.u : 0; D.material.opacity = 0.85;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; thongAt(B, u, TH); const s = u < from ? 0 : (wind ? (u < k ? 1.25 : 0.55) : 1.1) * (0.75 + 0.45 * u); D.setMatrixAt(i, _m.compose(_p.set(TH.x, 0.03, TH.z), _q.identity(), _s.set(s, 1, s))); }
    const Q = B.thong, back = !Q.back, R = RET.thong; let m = n;
    if (back) {
      RET.sign = B.sign; R.sx = Q.ax; R.sz = Q.az; R.ax = B.he.x; R.az = B.he.z; R.mx = B.me.x; R.mz = B.me.z; const e = wind ? sm(k * 2 - 0.5) : 1;
      for (let i = 0; i < BACK; i++) { const u = 0.04 + 0.84 * i / BACK; thongAt(RET, u, TH); const s = e * (0.5 + 0.4 * Math.max(0, Math.sin(i * 0.9 - t * 11))); D.setMatrixAt(m++, _m.compose(_p.set(TH.x, 0.028, TH.z), _q.identity(), _s.set(s, 1, s))); }
      thongAt(RET, 0.86, TH); const x = TH.x, z = TH.z; thongAt(RET, 0.9, TH); bv.homing.position.set(x, 0.032, z); bv.homing.rotation.y = Math.atan2(TH.x - x, TH.z - z); bv.homing.scale.setScalar(Math.max(0.01, e));
    }
    show(bv.homing, back); D.count = m; D.instanceMatrix.needsUpdate = true;
  } else show(bv.homing, false);
  const fl = bv.things[Math.min(1, B.got)], Q = B.thong;
  if (B.kind === 'thong' && B.round === 1 && (go && Q.on)) { if (fl.parent !== bv.group) bv.group.add(fl); show(fl, true); fl.position.set(Q.x, 0.8, Q.z); fl.rotation.set(0.25, t * 26, 0.2); fl.scale.setScalar(1.7); }
  else if (B.kind === 'thong' && B.round === 1 && wind && k > 0.35 && bv.now) { if (fl.parent !== bv.now.hand) { bv.now.hand.add(fl); } fl.position.set(0, -0.12, 0.02); fl.rotation.set(1.2, 0, 0); fl.scale.setScalar(1.3); show(fl, true); }
  lidsAndWheels(bv, B, t, wind, go, k);
}
function place(m, U, x, z, h) { m.position.set(x, 0.035, z); m.rotation.y = h; U.place.value.set(x, z, h); }
function lidsAndWheels(bv, B, t, wind, go, k) {
  const on = B.kind === 'lids' && (wind || go); let a = 0, w = 0;
  if (on) for (let i = 0; i < TUNE.boss.lids.n; i++) {
    const q = B.lids[i], wheel = i % 3 === 1; let x, z, up = 1, roll = 0;
    if (wind) { if (i === B.sign.gapAt) continue; lidLane(B, i, LN); x = LN.x; z = LN.z; if (x < YARD[0] - 0.2 || x > YARD[2] + 0.2 || z < YARD[1] - 0.6 || z > YARD[3]) continue; up = sm((k - 0.06 * i) * 3.2); roll = 0.35 * Math.sin(t * 9 + i); } else { if (!q.on) continue; x = q.x; z = q.z; roll = -B.pt * TUNE.boss.lids.speed / 0.4; }
    if (up <= 0) continue;
    _q.setFromEuler(_e.set(0, B.sign.h, 0)).multiply(_q2.setFromEuler(_e.set(-roll, 0, Math.PI / 2, 'XYZ')));
    (wheel ? bv.wheels : bv.lids).setMatrixAt(wheel ? w++ : a++, _m.compose(_p.set(x, 0.4 * up + (go ? 0.05 * Math.abs(Math.sin(B.pt * 16 + i)) : 0), z), _q, _s.set(up, up, up)));
  }
  bv.lids.count = a; bv.wheels.count = w; if (show(bv.lids, a > 0)) bv.lids.instanceMatrix.needsUpdate = true; if (show(bv.wheels, w > 0)) bv.wheels.instanceMatrix.needsUpdate = true;
}
const _q2 = new THREE.Quaternion();

const PIPE = { tx: 0, tz: 0, hx: 0, hz: 0, cx: 0, cz: 0 };
function pipe(u, o) { const P = PIPE, a = 1 - u; o.x = a * a * a * P.tx + 3 * a * a * u * (P.tx + 0.8) + 3 * a * u * u * P.cx + u * u * u * P.hx; o.z = a * a * a * P.tz + 3 * a * a * u * (P.tz + 1.6) + 3 * a * u * u * P.cz + u * u * u * P.hz; o.y = 0.05 + 0.5 * Math.pow(a, 12) + 0.97 * Math.pow(u, 5); }
function hosing(bv, B, M, t, dt, S) {
  const on = !S.scene && B.kind === 'hose' && (B.phase === 'wind' || B.phase === 'go' || (B.phase === 'stumble' && B.pt < 0.5));
  show(bv.nozzle, on);
  if (show(bv.hose, on)) {
    const h = B.phase === 'wind' ? M.root.rotation.y : B.he.h, hx = B.he.x + Math.sin(h) * 0.5, hz = B.he.z + Math.cos(h) * 0.5, tx = 1.7, tz = PLACES.window[1] + 0.2, n = 14;
    bv.nozzle.position.set(hx, 1.02, hz); bv.nozzle.rotation.set(0, h, 0); bv.nozzle.scale.setScalar(1.5);
    PIPE.tx = tx; PIPE.tz = tz; PIPE.hx = hx; PIPE.hz = hz; PIPE.cx = hx - Math.sin(h) * 1.5 + 0.35 * Math.sin(t * 5); PIPE.cz = hz - Math.cos(h) * 1.5;
    for (let i = 0; i < n; i++) { pipe(i / n, _v); pipe((i + 1) / n, _w); stick(bv.hose, i, _v, _w); }
    bv.hose.count = n; bv.hose.instanceMatrix.needsUpdate = true;
  }
  const spray = !S.scene && B.kind === 'hose' && B.phase === 'go', dribble = on && B.phase === 'wind' && windOf(B) > 0.3;
  if (show(bv.water, spray || dribble)) {
    const H = TUNE.boss.hose, a = spray ? B.jet : M.root.rotation.y, n = spray ? 54 : 10, ox = B.he.x + Math.sin(a) * 0.7, oz = B.he.z + Math.cos(a) * 0.7;
    for (let i = 0; i < n; i++) {
      const u = (i / n + t * (spray ? 2.6 : 1.7)) % 1, d = u * (spray ? H.far - 0.7 : 0.9), lag = spray ? B.sign.side * -0.1 * u : 0, b = a + lag, w = (0.05 + 0.32 * u) * Math.sin(i * 2.4), y = spray ? 1.02 + 0.5 * u - 1.4 * u * u : 1.02 - 1.0 * u, s = spray ? 0.13 + 0.2 * u : 0.09;
      _q.setFromAxisAngle(Y, b); bv.water.setMatrixAt(i, _m.compose(_p.set(ox + Math.sin(b) * d + Math.cos(b) * w, Math.max(0.05, y + 0.08 * Math.cos(i * 1.7)), oz + Math.cos(b) * d - Math.sin(b) * w), _q, _s.set(s, s, s * (spray ? 2.6 : 1.4))));
    }
    bv.water.count = n; bv.water.instanceMatrix.needsUpdate = true;
    if (spray && (bv.drip += dt) > 0.05) { bv.drip = 0; const d = 2.5 + 4 * r01(bv); bit(bv, ox + Math.sin(a) * d, 0.1, oz + Math.cos(a) * d, (r01(bv) - 0.5) * 2, 1.4, (r01(bv) - 0.5) * 2, 0.1, 0.4, '#e4f5ff'); }
  }
}
function stick(mesh, i, a, b) { _p.copy(a).add(b).multiplyScalar(0.5); const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1e-4; _q.setFromUnitVectors(Y, _s.set(dx / l, dy / l, dz / l)); mesh.setMatrixAt(i, _m.compose(_p, _q, _s.set(1, l * 1.06, 1))); }
function roping(bv, B, M, S, t, me, pea) {
  if (!show(bv.rope, !S.scene && B.phase === 'tug')) return;
  const h = B.he.h, n = 9, m = B.me, mine = S.side === 'you', w = 0.05 * (1 + (B.match ? B.match.her.warn : 0)); _v.set(B.he.x + Math.sin(h) * 0.24, 0.98, B.he.z + Math.cos(h) * 0.24);
  const ex = m.x + Math.sin(m.h) * (mine ? 0.5 : 0.52), ey = mine ? 1.0 : 0.5, ez = m.z + Math.cos(m.h) * (mine ? 0.5 : 0.52), sx = _v.x, sy = _v.y, sz = _v.z;
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; _v.set(sx + (ex - sx) * u, sy + (ey - sy) * u + w * Math.sin(u * 9 + t * 44) * Math.sin(Math.PI * u), sz + (ez - sz) * u); _w.set(sx + (ex - sx) * v, sy + (ey - sy) * v + w * Math.sin(v * 9 + t * 44) * Math.sin(Math.PI * v), sz + (ez - sz) * v); stick(bv.rope, i, _v, _w); }
  bv.rope.count = n; bv.rope.instanceMatrix.needsUpdate = true;
}


function answer(bv, S, B, C, e) {
  const he = C ? C.he : B.he, me = C ? C.me : B.me, fx = Math.sin(he.h), fz = Math.cos(he.h);
  if (e === 'boss:dodge') burst(bv, me.x, 0.12, me.z, 6, 1.5, '#d9cba8', 0.24, 0.45, 0.5, 0.6);
  else if (e === 'boss:late') burst(bv, me.x, 0.7, me.z, 9, 3.4, '#ffe680', 0.12, 0.4, 2, 1.4);
  else if (e === 'boss:hit') { burst(bv, me.x, 0.8, me.z, 12, 4, '#fff3c4', 0.2, 0.45, 5, 2.2); bv.flash = 1; }
  else if (e.startsWith('boss:go:charge') || e === 'boss:go:fake') burst(bv, he.x - fx * 0.4, 0.1, he.z - fz * 0.4, 8, 1.6, '#d9cba8', 0.32, 0.6, 0.5, 0.8);
  else if (e === 'boss:crash') burst(bv, he.x + fx * 0.4, 0.5, he.z + fz * 0.4, 12, 2.4, '#c4bba9', 0.22, 0.6, 5, 2.4);
  else if (e === 'boss:stumble' || e === 'boss:junk') burst(bv, he.x, 0.1, he.z, 9, 1.8, '#d9cba8', 0.3, 0.6, 0.5, 0.7);
  else if (e === 'boss:bonk' || e.startsWith('boss:take')) { const big = e !== 'boss:bonk'; bv.powT = 0; bv.px = (he.x + me.x) / 2 + (he.x - me.x) * 0.25; bv.pz = (he.z + me.z) / 2 + (he.z - me.z) * 0.25; bv.powS = big ? 1.35 : 1; burst(bv, he.x, 1.2, he.z, big ? 14 : 8, big ? 3.8 : 2.8, big ? '#ffd24a' : '#ffffff', big ? 0.17 : 0.12, 0.5, 6, 2.6); }
  else if (e === 'boss:whiff') burst(bv, me.x + Math.sin(me.h) * 0.7, 0.9, me.z + Math.cos(me.h) * 0.7, 3, 0.9, '#ffffff', 0.1, 0.25, 0.3, 0.3);
  else if (e === 'boss:cheer') { burst(bv, me.x, 1.6, me.z, 22, 4.6, '#ffd24a', 0.16, 1, 5, 4.4); burst(bv, me.x, 1.6, me.z, 14, 3.4, '#3ecf8e', 0.15, 1, 5, 4); }
  else if (e === 'boss:lock') burst(bv, 3.2, 0.7, PLACES.yard[3], 6, 1.6, '#ffe680', 0.1, 0.35, 5, 1.6);
  else if (e === 'boss:won') { burst(bv, he.x, 1, he.z, 20, 4.4, '#ff6f91', 0.2, 0.9, 5, 3.4); }
  else if (e.startsWith('boss:round')) burst(bv, he.x, 1.7, he.z, 14, 2.2, '#f4f1ea', 0.36, 0.9, -0.6, 1.2);
  else if (e === 'boss:bang') burst(bv, PLACES.door[0], 0.6, PLACES.door[1] + 0.2, 12, 2.6, '#e4dcc8', 0.3, 0.7, 0.4, 1.2);
  else if (e === 'boss:gate' || e === 'boss:clunk') burst(bv, 3.2, 0.4, PLACES.yard[3], 7, 1.4, '#d9cba8', 0.24, 0.5, 0.5, 0.8);
  else if (e === 'boss:thud') burst(bv, me.x, 0.1, me.z, 14, 2.6, '#a9c97a', 0.24, 0.7, 5, 2.4);
  else if (e === 'boss:goon' || e === 'boss:pile' || e === 'boss:clang') {
    const want = e === 'boss:clang' ? 'creep' : 'spin'; for (const g of B.goons.list) if (g.on && g.st === want && g.t < 0.05) { const clang = want === 'creep'; bv.powT = 0; bv.powS = clang ? 0.6 : 1.1; bv.px = g.x + (clang ? Math.sin(g.h) * 0.8 : 0); bv.pz = g.z + (clang ? Math.cos(g.h) * 0.8 : 0); burst(bv, bv.px, 1, bv.pz, clang ? 5 : 11, clang ? 2 : 3.4, clang ? '#ffffff' : '#ffd24a', 0.14, 0.45, 6, 2.4); }
  } else if (e === 'boss:lane') burst(bv, B.goons.gate[0], 0.5, B.goons.gate[1], 12, 2.4, '#d9cba8', 0.28, 0.6, 0.5, 1.2);
  else if (e === 'boss:gorun') { for (const g of B.goons.list) if (g.on && g.st === 'run' && g.t < 0.05) burst(bv, g.x, 0.1, g.z, 6, 1.5, '#d9cba8', 0.26, 0.5, 0.5, 0.7); }
  else if (e === 'boss:handy') { const q = B.handy; bv.powT = 0; bv.powS = 1.2; bv.px = q.x; bv.pz = q.z; burst(bv, q.x, 1, q.z, 14, 3.4, '#ffd24a', 0.18, 0.6, 5, 2.6); burst(bv, q.x, 0.1, q.z, 8, 2, '#d9cba8', 0.3, 0.6, 0.5, 0.8); }
  else if (e === 'boss:dash') burst(bv, B.handy.x, 0.1, B.handy.z, 8, 1.8, '#d9cba8', 0.3, 0.6, 0.5, 0.8);
}


export function syncBoss(bv, game, t, dt, { me, pea }) {
  const S = game.boss, on = bossOn(game) && !!S.B, D = game.dodgy;
  if (bv.step < BUILD.length && D && D.yard && (D.yard.n > 0 || D.yard.doorT > 0 || bossOn(game))) BUILD[bv.step++](bv);
  if (on) readyBoss(bv);
  if (!on) {
    keepsake(bv, S, game, pea, dt); dayAfter(bv, game, me, pea, t, dt);
    if (bv.on) { bv.on = false; for (const m of bv.all) show(m, false); for (const m of bv.models) if (m) m.root.visible = false; hideGoons(bv); bv.items.length = 0; me.root.visible = pea.root.visible = true; me.root.rotation.x = pea.root.rotation.x = 0; me.root.rotation.z = pea.root.rotation.z = 0; pea.root.scale.setScalar(pea.size || 1); me.fresh = pea.fresh = true; keepsake(bv, S, game, pea, 0); }
    return;
  }
  if (!bv.on) for (let i = 0; i < 5; i++) bv.items[i] = { state: i < S.items ? 'pile' : 'on', t: 9, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0 };
  bv.on = true;
  const B = S.B, C = S.scene, he = C ? C.he : B.he, look = C && C.name === 'won' ? 3 : B.round - 1;
  if (look !== bv.look) { if (bv.models[bv.look]) bv.models[bv.look].root.visible = false; bv.look = look; bv.models[look].fresh = true; }
  const M = bv.now = bv.models[look];
  M.root.visible = !C || C.he.on;
  const hold = !C && B.freeze > 0 ? 0 : dt;
  posePerson(M, D.bloke, hold || 1e-6);
  M.root.position.x = he.x; M.root.position.z = he.z; M.root.rotation.y = he.h;
  poseHim(bv, M, B, C, t, dt, S);
  poseYou(bv, S, B, C, t, dt, game, me, pea);
  if (!C) goonPoses(B, S.side, me, pea, t);
  if (pea.ring) pea.ring.visible = false;
  wear(bv, M, B, S, t, C);
  if (C) { show(bv.mark, false); show(bv.dots, false); show(bv.homing, false); show(bv.lids, false); show(bv.wheels, false); } else signs(bv, B, t, dt);
  had(bv, S, B, C, t, dt, me, pea);
  drawGoons(bv, S, B, C, t, dt);
  workman(bv, S, B, C, t, dt, game);
  hosing(bv, B, M, t, dt, S); roping(bv, B, M, S, t, me, pea);
  const open = !C && B.phase === 'stumble', near = !C && inReach(B);
  if (show(bv.ring, open)) { const s = 1 + 0.08 * Math.sin(t * 10) + (near ? 0.12 : 0), left = clamp((B.wait - B.pt) / 0.4, 0, 1); bv.ring.position.set(he.x, 0.04, he.z); bv.ring.scale.set(s, 1, s); bv.ring.material.opacity = (near ? 1 : 0.6) * left; }
  if (show(bv.feet, !C && B.phase !== 'out' && B.down <= 0)) bv.feet.position.set(B.me.x, 0.045, B.me.z);
  if (show(bv.arrow, open && B.glow === 'hit')) { bv.arrow.position.set(he.x, 2.5 + 0.16 * Math.sin(t * 7), he.z); bv.arrow.rotation.y = t * 2; }
  bv.powT += dt;
  if (show(bv.pow, !C && bv.powT < 0.2)) { const u = bv.powT / 0.2, s = bv.powS * (0.6 + 0.75 * sm(u * 2.2)) * (1 - sm((u - 0.7) / 0.3)); bv.pow.position.set(bv.px, 1.75, bv.pz); bv.pow.rotation.set(0.5, bv.px * 9, 0, 'YXZ'); bv.pow.scale.setScalar(Math.max(0.01, s)); }
  { const q = !C && bv.powT < 0.24 ? Math.sin(Math.PI * bv.powT / 0.24) : 0, k = M.scale; M.root.scale.set(k * (1 + 0.14 * q), k * (1 - 0.24 * q), k * (1 + 0.14 * q)); if (q) M.head.rotation.x += 0.5 * q; }
  const bat = S.side === 'you' && !C && B.phase !== 'tug' && B.down <= 0 && !(B.phase === 'goons' && B.goons.shot.on), own = S.items > 0;
  if (bat && bv.paper.parent !== me.hand) me.hand.add(bv.paper, bv.slap);
  show(bv.paper, bat && !own); show(bv.slap, bat && own);
  if (bat) { const m = own ? bv.slap : bv.paper, live = B.swing.on || B.swing.t < 0.3; m.position.set(0, -0.02, 0.02); m.rotation.set(live ? 0.1 : -1.1, 0, 0); m.scale.setScalar(1.25); }
  const door = C ? C.door : 0;
  if (show(bv.leaf, door > 0.01)) bv.leaf.rotation.y = 1.9 * door; show(bv.dark, door > 0.01);
  if (C && C.curtain > 0) D.yard.curtainT = C.curtain / 1.4 * TUNE.dodgy.yard.curtain; else D.yard.curtainT = 0;
  if (!C && B.round > 1 && (bv.puffT -= dt) <= 0) { bv.puffT = B.round === 3 ? 0.13 : 0.34; const s = r01(bv) < 0.5 ? 1 : -1; if (B.round === 3) bit(bv, he.x + s * 0.13, 1.95, he.z, s * 1.5, 0.7, -0.3, 0.075, 0.38, '#ffffff', 0.2); else bit(bv, he.x + s * 0.15, 1.9, he.z, s * 1.3, 1.3, (r01(bv) - 0.5), 0.07, 0.5, '#bfe6ff'); }
  if (!C && B.phase === 'go' && (B.kind === 'charge' || B.kind === 'fake') && (bv.roll += dt) > 0.045) { bv.roll = 0; bit(bv, he.x - Math.sin(he.h) * 0.3, 0.1, he.z - Math.cos(he.h) * 0.3, (r01(bv) - 0.5), 0.5, (r01(bv) - 0.5), 0.3, 0.5, '#d9cba8', 0.4); }
  if (bv.seen !== S.n) { bv.seen = S.n; for (let i = 0; i < S.ev.length; i++) answer(bv, S, B, C, S.ev[i]); }
  M.root.updateMatrixWorld(true); M.root.worldToLocal(M.top.getWorldPosition(_w));
  poseStars(M.stars, M, !C && B.phase === 'stumble' ? 1 : 0, _w.y, 0, dt); M.stars.position.x = _w.x; M.stars.position.z = _w.z;
  drawBits(bv, dt);
  if (bv.warmed < 3) warmUp(bv);
}
function warmUp(bv) {
  const on = bv.warmed++ === 0;
  if (bv.warmed > 2) return;
  for (let i = 0; i < bv.all.length; i++) {
    const m = bv.all[i];
    if (on) { m.userData.was = [m.visible, m.frustumCulled, m.scale.x, m.scale.y, m.scale.z, m.count]; if (!m.visible) { m.visible = true; m.frustumCulled = false; m.scale.setScalar(1e-4); if (m.isInstancedMesh) m.count = 1; } } else { const w = m.userData.was; m.frustumCulled = w[1]; m.scale.set(w[2], w[3], w[4]); }
  }
  for (let i = 0; i < bv.models.length; i++) { const m = bv.models[i]; if (on) m.stars.visible = true; if (i !== bv.look) { m.root.visible = on; m.root.position.set(0, -6, -62); } }
  if (bv.goons) for (const m of bv.goons.models) { m.root.visible = on; m.stars.visible = on; m.root.position.set(0, -6, -62); }
}
function dayAfter(bv, game, me, pea, t, dt) {
  const f = game.flags.boss, won = !!f && f.done === 'won', dirty = stained(game);
  if (!bv.days && !won && !dirty) return;
  const Q = bv.days || (bv.days = { leaf: solid(bv, 'leaf', false), band: solid(bv, 'band', false), bow: solid(bv, 'bow', false), grass: solid(bv, 'grass', false), knee: solid(bv, 'knee', false) }), P = !!game.asPeanut;
  if (Q.leaf.parent !== me.top) { me.top.add(Q.leaf); Q.leaf.position.set(0.03, 0.012, 0.01); Q.leaf.scale.setScalar(1.35); me.head.add(Q.band); Q.band.position.set(0, 0.17, 0); pea.collar.add(Q.bow); Q.bow.position.set(0, 0.02, -0.02); }
  if (Q.grass.parent !== me.hips) { me.hips.add(Q.grass); me.shins[0].add(Q.knee); }
  show(Q.leaf, dirty); show(Q.grass, dirty); show(Q.knee, dirty); show(Q.band, won && !P); show(Q.bow, won && P);
  if (dirty || me.mud) mud(me, dirty, dt, '#6d8f35', 0.2);
  if (limping(game)) { const s = Math.sin(me.phase || 0), k = Math.min(1, (me.pose.gait || 0) * 5); me.lean.rotation.z += 0.15 * k * s; me.hips.position.y -= 0.035 * k * (1 + s); me.shins[0].rotation.x *= 1 - 0.75 * k; me.arms[0].rotation.x = -0.5 * k + me.arms[0].rotation.x * (1 - k); me.lean.rotation.x += 0.1; }
}
function keepsake(bv, S, game, pea, dt) {
  const m = bv.things && bv.things[0], on = !!m && !!S && S.keepT > 0 && !(game.asPeanut && game.asPeanut.carry);
  if (S && S.keepT > 0) S.keepT -= dt;
  if (on && m.parent !== pea.mouth) { pea.mouth.add(m); m.position.set(0, -0.01, 0.03); m.rotation.set(0, Math.PI / 2, 0); m.scale.setScalar(1); }
  if (m && m.visible !== on) m.visible = on;
}
export function bossDraws(bv) { let n = 0; for (const m of bv.all) if (m.visible && (!bv.days || (!Object.values(bv.days).includes(m)))) n++; for (const m of bv.models) if (m && m.root.visible) n++; if (bv.goons) for (const m of bv.goons.models) if (m && m.root.visible) n++; return n; }


const _eye = new THREE.Vector3(), _look = new THREE.Vector3(), _day = new THREE.Vector3(), _dayAt = new THREE.Vector3(), _dir = new THREE.Vector3();
export function bossCam(bv, rig, game, dt) {
  const S = game.boss, on = bossOn(game) && !!S.B, K = TUNE.boss.cam, c = bv.cam;
  if (on && bv.k === 0 && Math.abs(wrap(rig.yaw)) > 1) bv.k = 1;
  bv.k = clamp(bv.k + (on ? dt / K.blend[0] : -dt / K.blend[1]), 0, 1);
  if (bv.k <= 0) { c.fresh = true; return; }
  const camera = rig.camera, g = rig.view.group;
  if (on) {
    const C = S.scene, B = S.B, m = C ? C.me : B.me, h = C ? C.he : B.he, sc = C ? K.scene[C.name === 'short' ? 'enter' : C.name] : 0;
    let x0 = Math.min(m.x, h.x), x1 = Math.max(m.x, h.x), z0 = Math.min(m.z, h.z), z1 = Math.max(m.z, h.z);
    if (C && C.name === 'won' && C.t > TUNE.boss.scene.won.shut) { x0 = Math.min(x0, h.x); z0 = Math.min(z0, h.z); }
    if (!C && (B.kind === 'charge' || B.kind === 'fake') && (B.phase === 'wind' || B.phase === 'go')) {
      const go = B.phase === 'go', a = go ? h.h : Math.atan2(m.x - h.x, m.z - h.z), l = go ? Math.max(0, B.run - B.gone) : Math.min(13, Math.hypot(m.x - h.x, m.z - h.z) + TUNE.boss.charge.past), ex = clamp(h.x + Math.sin(a) * l, YARD[0], YARD[2]), ez = clamp(h.z + Math.cos(a) * l, YARD[1], YARD[3]);
      x0 = Math.min(x0, ex); x1 = Math.max(x1, ex); z0 = Math.min(z0, ez); z1 = Math.max(z1, ez);
    }
    if (!C && B.phase === 'goons' && B.goons.lane) {
      x0 = m.x - 1.4; x1 = m.x + 1.4; z0 = m.z - 1.6; z1 = m.z + 0.8; for (const g of B.goons.list) if (g.on && g.st !== 'home' && g.st !== 'spin' && (g.st !== 'idle' || B.goons.st === 'call')) { x0 = Math.min(x0, g.x); x1 = Math.max(x1, g.x); z0 = Math.min(z0, g.z); z1 = Math.max(z1, g.z); }
    }
    if (!C && B.kind === 'lids' && (B.phase === 'wind' || B.phase === 'go')) { const S2 = B.sign, o = (S2.gapAt - (TUNE.boss.lids.n - 1) / 2) * TUNE.boss.lids.gap + S2.shift, gx = S2.x + Math.cos(S2.h) * o + Math.sin(S2.h) * S2.far; x0 = Math.min(x0, gx - 0.3); x1 = Math.max(x1, gx + 0.3); }
    const tall = 2 * Math.tan(TUNE.cam.fov * Math.PI / 360), far = clamp(Math.max((x1 - x0 + K.room[0]) / (tall * 0.9 * camera.aspect), (z1 - z0 + K.room[1]) / (tall * 0.62), sc), sc || K.near, K.most) * TUNE.camHeight / NEAR;
    const low = C && ((C.name === 'enter' && C.t < TUNE.boss.scene.enter.title - 0.2) || (C.name === 'short' && C.t < TUNE.boss.scene.short.line) || (C.name === 'won' && C.t > TUNE.boss.scene.won.turn - 1 && C.t < TUNE.boss.scene.won.end - 1)) ? 1 : 0;
    const tx = (x0 + x1) / 2 - far * K.shift[0], tz = (z0 + z1) / 2 + far * K.shift[1];
    if (c.fresh) { c.fresh = false; c.x = tx; c.z = tz; c.far = far; c.low = low; c.v.x = c.v.z = c.v.far = c.v.low = 0; }
    spring(c, c.v, 'low', low, 4, dt);
    spring(c, c.v, 'x', tx, 2 * K.follow, dt); spring(c, c.v, 'z', tz, 2 * K.follow, dt); spring(c, c.v, 'far', far, 2 * (far > c.far ? K.out : K.in), dt);
    bv.shakeT = C ? Math.max(0, bv.shakeT - dt) : B.shake;
    for (let i = 0; i < S.ev.length; i++) if (S.ev[i] === 'boss:bang' || S.ev[i] === 'boss:thud') bv.shakeT = 0.3;
  } else bv.shakeT = 0;
  const up = K.up + (K.low[0] - K.up) * c.low, back = K.back + (K.low[1] - K.back) * c.low;
  const k = sm(bv.k), sh = dt > 0 ? bv.shakeT * 0.55 : 0, q = bv.k < 1 ? 0 : sh, w = performance.now() / 1000;
  g.localToWorld(_look.set(c.x, 0.4, c.z)); g.localToWorld(_eye.set(c.x + q * Math.sin(w * 71), up * c.far + q * 0.5 * Math.sin(w * 53), c.z + back * c.far + q * Math.cos(w * 63)));
  if (k < 1) {
    const P = rig.pose; g.localToWorld(_day.set(P.eye.x, P.eye.y, P.eye.z)); g.localToWorld(_dayAt.set(P.target.x, P.target.y, P.target.z));
    _eye.lerpVectors(_day, _eye, k); _look.lerpVectors(_dayAt, _look, k);
  }
  camera.position.copy(_eye); camera.lookAt(_look);
  rig.eye.x += (c.x - rig.eye.x) * k; rig.eye.z += (c.z + back * c.far - rig.eye.z) * k;
}
