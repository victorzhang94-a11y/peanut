import * as THREE from 'three';
import { box, hipRoof, blob, flat } from './batch.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

const F = TUNE.farStreet, [, Z0, , Z1] = F.rect, WEST = 35, EAST = -26.5, SIDE = 125, BACK = -165, NEAR = Z1 + 5, Y = 0.045;
const GROUND = [[EAST - SIDE, BACK, WEST + SIDE, Z0 - 0.02], [WEST, Z0 - 0.02, WEST + SIDE, NEAR], [EAST - SIDE, Z0 - 0.02, EAST, NEAR]];
export const covers = (x, z) => z <= BACK || Math.abs(x) > SIDE + 20 || GROUND.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);

const WALL = ['#d9cba6', '#c9b59a', '#e4ded0', '#b98f73', '#c4cbc8', '#d3b08c', '#e9e2d4', '#a9b6b8'], ROOF = ['#7a4a3a', '#5f5a55', '#a5583f', '#66574c', '#4f5a5c', '#8a6b58', '#747c80'];
const LAWN = ['#93b05f', '#9ab464', '#a3ad68', '#88a558'], LEAF = ['#5d7a49', '#6d8c4a', '#7f9a62', '#8ea27a', '#4f6b3e'], TRUNK = '#7d6a55', PALING = ['#9b8263', '#927a5c', '#a48b6c'], GLASS = '#3a464f', WARM = '#ffc56b';
const vary = (a, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const pick = (list, v) => list[Math.floor(v * list.length) % list.length];

export function painter(haze, back = false) {
  const pos = [], col = [], k = [], c = new THREE.Color(), n = new THREE.Vector3();
  const add = (g, colour, { lit = 0, far = null } = {}) => {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position;
    q.computeVertexNormals();
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(q.attributes.normal, i);
      c.set(colour).multiplyScalar(0.8 + 0.2 * n.y + 0.06 * n.z + 0.05 * n.x);
      const x = p.getX(i), z = p.getZ(i);
      pos.push(x, p.getY(i), back ? -z : z); col.push(c.r, c.g, c.b); k.push(far ?? haze(x, z), lit);
    }
    q.dispose();
  };
  const ground = (r, colour, y, cut = 12) => {
    const g = new THREE.PlaneGeometry(r[2] - r[0], r[3] - r[1], Math.max(1, Math.ceil((r[2] - r[0]) / cut)), Math.max(1, Math.ceil((r[3] - r[1]) / cut))).rotateX(-Math.PI / 2).translate((r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2);
    add(g, colour);
  };
  const tree = (x, z, s) => {
    const h = (2.6 + 2.6 * vary(x, z)) * s, w = (1.5 + 1.3 * vary(z, x)) * s;
    add(box(x - 0.12, 0, z - 0.12, x + 0.12, h, z + 0.12), TRUNK);
    add(new THREE.CircleGeometry(w * 0.95, 7).rotateX(-Math.PI / 2).translate(x + 0.4, Y + 0.03, z + 0.2), '#76894f');
    add(blob(x, h + w * 0.35, z, w, w * 0.75, w, 1), pick(LEAF, vary(x + 3, z)));
    if (s > 0.8 && vary(x, 7) > 0.4) add(blob(x + w * 0.5, h - 0.1, z + w * 0.35, w * 0.65, w * 0.5, w * 0.65, 0), pick(LEAF, vary(x, z + 5)));
  };
  const house = (x, z, w, d, i) => {
    const h = 2.6 + (vary(i, 2) > 0.8 ? 2.4 : 0), e = 0.45, front = z + d / 2, r = pick(ROOF, vary(i, 3));
    add(box(x - w / 2, 0, z - d / 2, x + w / 2, h, front), pick(WALL, vary(i, 4)));
    add(hipRoof(x - w / 2 - e, z - d / 2 - e, x + w / 2 + e, front + e, h, 1.3 + 0.8 * vary(i, 5)), r);
    if (vary(i, 6) > 0.6) add(box(x + w * 0.2, h + 0.4, z - 0.4, x + w * 0.2 + 0.6, h + 2.4, z + 0.2), '#9a5a45');
    for (let j = 0; j < 3; j++) { const a = x - w / 2 + w * (0.2 + 0.3 * j), lit = vary(i * 3 + j, 8) > 0.8 ? 0.95 : 0; add(new THREE.PlaneGeometry(1.3, 1.1).translate(a, h - 1.2, front + 0.03), GLASS, { lit }); }
  };
  const fence = (x0, z0, x1, z1) => {
    const m = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 7));
    for (let i = 0; i < m; i++) { const ax = x0 + (x1 - x0) * i / m, az = z0 + (z1 - z0) * i / m, bx = x0 + (x1 - x0) * (i + 1) / m, bz = z0 + (z1 - z0) * (i + 1) / m; add(box(Math.min(ax, bx) - 0.04, 0, Math.min(az, bz) - 0.04, Math.max(ax, bx) + 0.04, 1.65 + 0.1 * vary(i, x0), Math.max(az, bz) + 0.04), pick(PALING, vary(i + z0, x0))); }
  };
  const pole = (x, z, turn) => {
    add(box(x - 0.13, 0, z - 0.13, x + 0.13, 8.6, z + 0.13), '#6d5b48');
    for (const y of [7.6, 8.2]) add(turn ? box(x - 0.07, y, z - 1, x + 0.07, y + 0.14, z + 1) : box(x - 1, y, z - 0.07, x + 1, y + 0.14, z + 0.07), '#6d5b48');
  };

  const lots = (from, to, z, depth, seed, small) => {
    for (let x = from, i = 0; x < to - 6; i++) {
      const w = 11.5 + 4 * vary(seed, i), q = seed * 40 + i;
      ground([x, z - depth, x + w, z], pick(LAWN, vary(q, 1)), Y + 0.012, 30);
      fence(x, z - depth, x, z);
      house(x + w / 2, z - depth * 0.58, w - 3 - 1.5 * vary(q, 9), 7 + vary(q, 10), q);
      if (!small || i % 2) tree(x + 1.6 + (w - 3.2) * vary(q, 11), z - depth * (0.08 + 0.16 * vary(q, 12)), small ? 1 : 0.85);
      if (vary(q, 13) > 0.4) tree(x + 2 + (w - 4) * vary(q, 14), z - depth * 0.95, 1.1);
      x += w;
    }
    fence(from, z, to, z);
  };
  const street = (from, to, z) => { ground([from, z - 7, to, z], '#8b929a', Y + 0.02); ground([from, z - 9.5, to, z - 8.1], '#d8d3c8', Y + 0.02); ground([from, z + 1, to, z + 2.2], '#d8d3c8', Y + 0.02); };
  const mesh = name => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: PAINT_V, fragmentShader: PAINT_F, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12,
      uniforms: { uHaze: { value: new THREE.Color(TUNE.haze.colour) }, uSky: { value: new THREE.Color('#86bfe8') }, uLight: { value: new THREE.Color(1, 1, 1) }, uWarm: { value: new THREE.Color(WARM) }, uGlow: { value: 0 } } }));
    m.name = name;
    m.visible = false;
    return m;
  };
  return { add, ground, tree, house, fence, pole, lots, street, pos, col, k, mesh };
}

export function makeBackdrop() {
  const B = F.backdrop;
  const haze = (x, z) => {
    const d = Math.hypot(Math.max(EAST - x, 0, x - WEST), Math.max(Z0 - z, 0)), u = Math.min(1, Math.max(0, (d - B.haze[0]) / (B.haze[1] - B.haze[0]))), edge = Math.min(1, Math.max(0, (z - (NEAR - 6)) / 6));
    return Math.max(B.least + (B.most - B.least) * Math.pow(u, 0.8), edge);
  };
  const { add, ground, tree, fence, pole, lots, street, pos, col, k, mesh } = painter(haze);
  for (const r of GROUND) ground(r, '#9daa66', Y);
  const W0 = EAST - SIDE + 4, W1 = WEST + SIDE - 4;
  fence(-26, -78.4, 35, -78.4);
  lots(-66, 78, -82.5, 15, 1, false); lots(-100, 110, -111, 16, 2, false); lots(W0, W1, -137, 15, 3, true);
  street(W0, W1, -98.5); street(W0, W1, -127.5);
  for (let i = 0; i < 9; i++) pole(-60 + i * 17, -108.6, false);
  for (let i = 0; i < 46; i++) tree(W0 + 6 + i * 5.9 + 3 * vary(i, 20), -154.5 - 5 * vary(i, 21), 1.35);
  lots(37, 118, -60, 17.5, 4, false); lots(44, 118, -44.5, 13, 5, true);
  const [r0, r1] = F.road, [f0, f1] = F.foot;
  ground([EAST - SIDE + 2, r0, EAST, r1], '#6b727b', Y + 0.02); ground([EAST - SIDE + 2, f0, EAST, f1], '#d3cec2', Y + 0.02);
  lots(-112, EAST - 1, f0 - 0.2, 16.5, 6, false); lots(-112, EAST - 1, -43, 7, 7, true);
  for (let i = 0; i < 5; i++) pole(-31 - i * 17, f1 + 0.7, false);
  for (let i = 0; i < 9; i++) tree(-33 - i * 9.3, r0 - 0.75, 0.8);

  for (const [z, y, far, seed] of [[BACK + 4, 9, 0.84, 1], [BACK + 1, 15, 0.93, 2]]) {
    const s = new THREE.BufferGeometry(), v = [], up = x => y * (0.62 + 0.24 * Math.sin(x * 0.021 + seed * 2) + 0.14 * Math.sin(x * 0.057 + seed));
    for (let x = W0 - 60; x < W1 + 60; x += 7) v.push(x, 0, z, x + 7, 0, z, x + 7, up(x + 7), z, x, 0, z, x + 7, up(x + 7), z, x, up(x), z);
    s.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    add(s, '#6f8a78', { far });
  }
  const sky = new THREE.PlaneGeometry(SIDE * 2 + 260, 70, 1, 6).translate(5, 34, BACK).toNonIndexed(), p = sky.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = Math.min(1, Math.max(0, (p.getY(i) - 6) / 45)); pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(u, u, u); k.push(2, 0); }

  return mesh('backdrop:farstreet');
}

const PAINT_V = 'attribute vec3 color; attribute vec2 aK; varying vec3 vC; varying vec2 vK; void main() { vC = color; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const PAINT_F = `uniform vec3 uHaze, uSky, uLight, uWarm; uniform float uGlow; varying vec3 vC; varying vec2 vK;
void main() {
  vec3 c = vK.x > 1.5 ? mix(uHaze, uSky, vC.r) : mix(mix(vC * uLight, uWarm, vK.y * uGlow), uHaze, vK.x);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const srgb = (c, [r, g, b]) => c.setRGB(r, g, b, THREE.SRGBColorSpace), _s = new THREE.Color(), _h = new THREE.Color();
export function syncBackdrop(view, s, at, indoors = false) {
  const m = view.far && view.far.back, home = view.homeBack;
  if (m && (m.visible = !!at && at.z < F.look.z[0])) paint(m, s);
  if (home && (home.visible = !!at && at.z > TUNE.homeStreet.backdrop.till && !indoors)) paint(home, s);
}
function paint(m, s) {
  const u = m.material.uniforms, sun = s.sunPower * (0.25 + 0.6 * Math.max(0, s.sun[1])) / Math.PI, sky = s.hemiPower * 0.8 / Math.PI;
  srgb(u.uHaze.value, s.haze); srgb(u.uSky.value, s.background);
  srgb(_s, s.sunColour); srgb(_h, s.sky);
  u.uLight.value.setRGB(_s.r * sun + _h.r * sky, _s.g * sun + _h.g * sky, _s.b * sun + _h.b * sky);
  u.uGlow.value = s.glow;
}
