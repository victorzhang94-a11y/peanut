import * as THREE from 'three';
import { makePerson, posePerson } from './person.js?v=49f6089';
import { makeDog, poseDog, dressDog } from './dog.js?v=49f6089';
import { TUNE } from '../tune.js?v=49f6089';

export function drawPortraits(renderer, size) {
  const F = TUNE.title.face, px = Math.round(size * Math.max(F.density, renderer.getPixelRatio()));
  const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = px; return c; };
  const out = { victor: canvas(), emily: canvas(), peanut: canvas() };
  for (const who of ['victor', 'emily']) {
    const model = person(who);
    try { paint(renderer, out[who], model.root, model.top, F[who]); } finally { free([model.root], [makePerson(who).root]); }
  }
  const blocky = dog();
  try { paint(renderer, out.peanut, blocky.root, blocky.crown, F.dog); } finally { freeDog(blocky); }
  out.redrawPeanut = async (dress = dressDog) => {
    let her = null;
    try {
      her = dog();
      if (!(await dress(her))) return false;
      sit(her);
      paint(renderer, out.peanut, her.root, her.crown, F.dog);
      return true;
    } catch (e) {
      console.warn("Peanut's portrait stays blocky:", e && e.message || e);
      return false;
    } finally { if (her) freeDog(her); }
  };
  return out;
}

function person(who) {
  const model = makePerson(who);
  posePerson(model, { x: 0, z: 0, heading: 0, pose: 'stand' }, 0);
  return model;
}
function dog() {
  const model = makeDog();
  model.root.remove(model.ring, model.tell);
  model.ring = null; model.tell = null;
  sit(model);
  return model;
}
function sit(model) {
  model.fresh = true;
  poseDog(model, { x: 0, z: 0, vx: 0, vz: 0, heading: 0, state: 'sit', zoom: 0 }, 0, 0);
}

export function portraitCamera(crown, at) {
  const aim = crown.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -at.drop, 0));
  const yaw = THREE.MathUtils.degToRad(at.yaw), pitch = THREE.MathUtils.degToRad(at.pitch);
  const cam = new THREE.PerspectiveCamera(TUNE.title.face.fov, 1, 0.05, 20);
  cam.position.set(aim.x + at.dist * Math.cos(pitch) * Math.sin(yaw), aim.y + at.dist * Math.sin(pitch), aim.z + at.dist * Math.cos(pitch) * Math.cos(yaw));
  cam.lookAt(aim);
  cam.updateMatrixWorld();
  return cam;
}

function paint(renderer, canvas, root, crown, at) {
  const F = TUNE.title.face, n = canvas.width, scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(F.sky, F.ground, F.hemi), key = new THREE.DirectionalLight(F.key, F.sun);
  key.position.set(...F.from);
  scene.add(hemi, key, root);
  root.updateMatrixWorld(true);
  const cam = portraitCamera(crown, at);
  const target = new THREE.WebGLRenderTarget(n, n, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const was = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  const pixels = new Uint8Array(n * n * 4);
  try {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, n, n, pixels);
  } finally {
    renderer.setRenderTarget(was);
    renderer.setClearColor(clear, alpha);
    target.dispose();
    scene.remove(root);
    key.dispose(); hemi.dispose();
  }
  const g = canvas.getContext('2d'), img = g.createImageData(n, n), row = n * 4;
  for (let r = 0; r < n; r++) img.data.set(pixels.subarray((n - 1 - r) * row, (n - r) * row), r * row);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a > 0 && a < 255) for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[i + k] * 255 / a));
  }
  g.clearRect(0, 0, n, n);
  g.putImageData(img, 0, 0);
}

function things(roots) {
  const all = new Set();
  for (const root of roots) root.traverse(o => {
    if (o.geometry) all.add(o.geometry);
    for (const m of [].concat(o.material || [])) { all.add(m); for (const v of Object.values(m)) if (v && v.isTexture) all.add(v); }
  });
  return all;
}
function free(roots, same) {
  const shared = things(same);
  for (const root of roots) root.traverse(o => { if (o.skeleton) o.skeleton.dispose(); });
  for (const x of things(roots)) if (!shared.has(x) || x.isBufferGeometry) x.dispose();
}
function freeDog(model) {
  const fresh = makeDog();
  free([model.root, ...Object.values(model.parts || {})], [fresh.root, ...Object.values(fresh.parts || {})]);
}
