import * as THREE from 'three';
import { Batch } from './batch.js?v=0da81a3';

export const FIND_BALL = { r: 0.034, colour: '#e0483c' };
export const FIND_STICK = { len: 0.42, h: 0.028, w: 0.03, wood: '#7a5434', twig: '#8a6440' };
const BALL_R = FIND_BALL.r, STICK = [FIND_STICK.len, FIND_STICK.h, FIND_STICK.w], CHIP = [0.075, 0.016, 0.016];
const COLOURS = { ball: FIND_BALL.colour, stick: FIND_STICK.wood, twig: FIND_STICK.twig, chip: '#e8b84a', bread: '#e7c98d', filling: '#7fb24a' };
const KINDS = {
  ball: () => [[new THREE.SphereGeometry(BALL_R, 10, 8).translate(0, BALL_R, 0), COLOURS.ball]],
  stick: () => [[new THREE.BoxGeometry(...STICK).translate(0, STICK[1] / 2, 0), COLOURS.stick],
    [new THREE.BoxGeometry(0.12, 0.018, 0.018).rotateY(0.6).translate(0.07, 0.012, 0.045), COLOURS.twig]],
  sandwich: () => [[new THREE.BoxGeometry(0.11, 0.014, 0.09).translate(0, 0.007, 0), COLOURS.bread],
    [new THREE.BoxGeometry(0.116, 0.01, 0.096).translate(0, 0.019, 0), COLOURS.filling],
    [new THREE.BoxGeometry(0.11, 0.014, 0.09).translate(0, 0.031, 0), COLOURS.bread]],
  chip: () => [[0, 0, 0, 0.3], [0.03, 0.02, 0.006, -0.5], [-0.02, 0.015, 0.012, 1.2], [0.005, -0.025, 0.004, 0.9]]
    .map(([x, z, y, a]) => [new THREE.BoxGeometry(...CHIP).rotateY(a).translate(x, CHIP[1] / 2 + y, z), COLOURS.chip]),
};
const CARRY = ['ball', 'stick', 'sandwich'];
const HALF = { ball: BALL_R, stick: STICK[1] / 2, sandwich: 0.019 };
const MOUTH_DOWN = 0.02;
const _v = new THREE.Vector3();

export function makeFinds(group) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'finds';
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);
  return { group, mesh, pieces: [], of: null, rest: null, nrm: null };
}

function build(f, finds, spots) {
  const b = new Batch(), pieces = [];
  const add = (id, kind, x, z, a) => {
    const start = b.count;
    for (const [g, c] of KINDS[kind]()) b.add(g, c);
    pieces.push({ id, kind, x, z, a, on: false, start, n: b.count - start });
  };
  for (const [id, kind] of finds) {
    const s = spots.find(q => q.id === id);
    if (s && KINDS[kind]) add(id, kind, s.x, s.z, (id.length * 1.7) % (2 * Math.PI));
  }
  for (const kind of CARRY) add('carry:' + kind, kind, 0, 0, 0);
  const g = b.geometry();
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  f.rest = g.attributes.position.array.slice();
  f.nrm = g.attributes.normal.array.slice();
  f.mesh.geometry.dispose();
  f.mesh.geometry = g;
  f.pieces = pieces;
  f.of = finds;
  for (const p of pieces) put(f, p, false, 0, 0, 0, 0);
}

function put(f, p, on, x, y, z, a, sx = 1) {
  const pos = f.mesh.geometry.attributes.position, nrm = f.mesh.geometry.attributes.normal, P = pos.array, N = nrm.array, R = f.rest, M = f.nrm;
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = p.start * 3, end = (p.start + p.n) * 3; i < end; i += 3) {
    if (!on) { P[i] = x; P[i + 1] = -1; P[i + 2] = z; continue; }
    P[i] = x + R[i] * sx * c + R[i + 2] * s; P[i + 1] = y + R[i + 1]; P[i + 2] = z - R[i] * sx * s + R[i + 2] * c;
    N[i] = M[i] * c + M[i + 2] * s; N[i + 1] = M[i + 1]; N[i + 2] = -M[i] * s + M[i + 2] * c;
  }
  pos.needsUpdate = true; nrm.needsUpdate = true;
  p.on = on;
}

export function syncFinds(f, game, pea = null) {
  const w = game.walk, d = game.dog;
  if (!w || !w.finds) { f.mesh.visible = false; return; }
  if (w.finds !== f.of) build(f, w.finds, game.spots || []);
  let any = false;
  for (const p of f.pieces) {
    if (p.id.startsWith('carry:')) {
      const tug = p.kind === 'stick' && !!game.match && game.match.kind === 'stick';
      const mine = d.carry === p.kind || (p.kind === 'sandwich' && !!game.asPeanut && !!game.asPeanut.carry &&
        game.asPeanut.carry.what === 'sandwich');
      const on = !!pea && !!pea.mouth && mine && !tug;
      if (on) {
        pea.mouth.getWorldPosition(_v);
        f.group.worldToLocal(_v);
        put(f, p, true, _v.x, _v.y - MOUTH_DOWN - HALF[p.kind], _v.z, pea.root.rotation.y, p.kind === 'stick' ? stickLen(w, d) / STICK[0] : 1);
      } else if (p.on) put(f, p, false, 0, 0, 0, 0);
      any = any || on;
      continue;
    }
    const on = !w.found.has(p.id);
    if (on !== p.on) put(f, p, on, p.x, 0, p.z, p.a);
    any = any || on;
  }
  f.mesh.visible = any;
}
export function stickLen(w, d) {
  const list = w && w.sticks;
  for (let i = 0; list && d.carryId && i < list.length; i++) if (list[i].id === d.carryId) return list[i].len;
  return STICK[0];
}
