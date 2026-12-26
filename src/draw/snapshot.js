import * as THREE from 'three';
import { createWarm, renderWarm, warmAt } from './warm.js?v=f075809';
import { syncSky } from './sky.js?v=f075809';
import { HOUSE_LAMP, HOUSE_SUN } from './houselamp.js?v=f075809';
import { glintAt, marks } from './jobs.js?v=f075809';
import { animateWater } from './ground.js?v=f075809';
import { followSun } from './world.js?v=f075809';
import { updateFade, SEE } from './fade.js?v=f075809';
import { poseDog } from './dog.js?v=f075809';
import { followJoints } from './skin.js?v=f075809';
import { poseOwner } from './person.js?v=f075809';
import { mouthLook } from './chaos.js?v=f075809';
import { couchSeat, LAP } from '../owner.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';
import { roundBox } from './rounded.js?v=f075809';

const GLOW = '#ffb35c', LAMP_Y = 0.05;
const ASLEEP = { neck: 0.55, head: 0.35, turn: 0.6, tail: -0.9, round: -0.5 };

export function pictureCamera(view) {
  const P = TUNE.cozy.picture, cam = new THREE.PerspectiveCamera(P.fov, P.size[0] / P.size[1], 0.1, 300);
  view.group.updateWorldMatrix(true, false);
  cam.position.copy(view.group.localToWorld(new THREE.Vector3(...P.from)));
  cam.lookAt(view.group.localToWorld(new THREE.Vector3(...P.at)));
  cam.updateMatrixWorld();
  return cam;
}

export function crimeCamera(view, crime, walls = []) {
  const P = TUNE.cozy.picture, C = TUNE.asPeanut.crime, cam = new THREE.PerspectiveCamera(P.fov, P.size[0] / P.size[1], 0.1, 300);
  const { x, z } = crime.her, a = P.at, f = P.from, hl = Math.hypot(f[0] - a[0], f[2] - a[2]);
  const pitch = Math.min(Math.atan2(f[1] - a[1], hl) + C.tilt, 1.45), cp = Math.cos(pitch);
  const u = [(f[0] - a[0]) / hl * cp, Math.sin(pitch), (f[2] - a[2]) / hl * cp];
  const inWall = (px, pz) => walls.some(r => px >= r[0] - C.gap && px <= r[2] + C.gap && pz >= r[1] - C.gap && pz <= r[3] + C.gap);
  let s = C.dist;
  while (s > C.step && inWall(x + u[0] * s, z + u[2] * s)) s -= C.step;
  view.group.updateWorldMatrix(true, false);
  cam.position.copy(view.group.localToWorld(new THREE.Vector3(x + u[0] * s, C.aim + u[1] * s, z + u[2] * s)));
  cam.lookAt(view.group.localToWorld(new THREE.Vector3(x, C.aim, z)));
  cam.updateMatrixWorld();
  return cam;
}

export function snapshot(renderer, scene, view, dog, { couch, warm = null, sky = null, hide = [], jobs = null, onError = null,
  crime = null, owner = null, outfit = 0, gown = false, mouth = null, walls = [], close = null } = {}) {
  const P = TUNE.cozy.picture, [w, h] = P.size, hour = crime ? crime.at : TUNE.day.end;
  let look = null, own = false, out = null, inset = null, fades = null, url = null, water = null, big = null, near2 = null;
  const kept = [], added = [];
  let unmouth = null;
  try {
    own = !warm; look = warm || createWarm(renderer, { x: w, y: h });
    out = new THREE.WebGLRenderTarget(w, h);
    out.texture.colorSpace = THREE.SRGBColorSpace;
    const cam = crime ? crimeCamera(view, crime, walls) : pictureCamera(view), px = new Uint8Array(w * h * 4), hidden = [view.leadMark, ...hide].filter(Boolean);
    fades = view.faders.map(f => f.opacity);
    if (view.water) {
      const w0 = view.water, was = w0.onBeforeRender, off = w0.material.map && w0.material.map.offset.clone();
      w0.onBeforeRender = () => animateWater(w0, P.water);
      water = () => { w0.onBeforeRender = was; if (off) w0.material.map.offset.copy(off); };
    }
    if (sky) kept.push(keep(skyParts(sky, view, scene)));
    kept.push(keep([[view.sun.position], [view.sun.target.position], [look.mat.uniforms.contrast, 'value'],
      ...hidden.map(o => [o, 'visible'])]));
    const parts = [];
    dog.root.traverse(o => parts.push([o.position], [o.quaternion], [o.scale], [o, 'visible']));
    parts.push([dog, 'full']);
    if ((crime || gown) && owner) owner.root.traverse(o => parts.push([o.position], [o.quaternion], [o.scale], [o, 'visible']));
    kept.push(keep(parts));
    const roofs = new Set(view.roofMeshes);
    for (const f of view.faders) f.opacity = roofs.has(f) || f.part === 'cap' || f.part === 'line' ? 0 : f.indoors ? SEE : 1;
    updateFade(view, { x: 0, z: 0 }, [], false, 0);
    if (sky) { sky.tuck = 1; syncSky(sky, view, scene, hour, false, 0); }
    followSun(view, crime ? crime.her.x : P.at[0], crime ? crime.her.z : P.at[2]);
    for (const o of hidden) o.visible = false;
    let hx, hz, lamp;
    const sleep = () => {
      [hx, hz] = asleep(dog, couch);
      lamp = glow(added, P.lamp[0], P.lamp[1], false);
      lamp.position.y = LAMP_Y; lamp.visible = false;
      dog.root.add(lamp);
    };
    if (crime) {
      dog.full = !!crime.her.carry;
      momentOf(dog, owner, outfit, crime, gown);
      if (mouth) unmouth = mouthLook(mouth, crime.her.carry, cam.position);
    } else { cues(view, jobs, added); sleep(); if (gown && owner) besideHer(owner, couch, outfit); }
    warmAt(look, hour);
    renderWarm(look, renderer, scene, cam, out);
    renderer.readRenderTargetPixels(out, 0, 0, w, h, px);
    const closeUp = c => {
      const [cw, ch] = close, cpx = new Uint8Array(cw * ch * 4);
      c.aspect = cw / ch; c.updateProjectionMatrix();
      big = new THREE.WebGLRenderTarget(cw, ch); big.texture.colorSpace = THREE.SRGBColorSpace;
      try {
        renderWarm(look, renderer, scene, c, big);
        renderer.readRenderTargetPixels(big, 0, 0, cw, ch, cpx);
        near2 = plainURL(cpx, cw, ch, P.quality);
      } catch (e) { near2 = null; if (onError) onError(e); else console.error('the shared card\'s photo:', e); }
    };
    if (close && crime) { cam.fov = P.closeCrime; closeUp(cam); }
    if (crime) {
      if (unmouth) unmouth();
      unmouth = null; if (owner) owner.root.visible = false; dog.full = false;
      if (sky) { sky.tuck = 1; syncSky(sky, view, scene, TUNE.day.end, false, 0); }
      followSun(view, P.at[0], P.at[2]);
      warmAt(look, TUNE.day.end);
      sleep();
    }
    const I = P.inset, [iw, ih] = I.size, near = insetCamera(view, hx, hz, !crime && gown), ipx = new Uint8Array(iw * ih * 4);
    lamp.visible = true;
    inset = new THREE.WebGLRenderTarget(iw, ih);
    inset.texture.colorSpace = THREE.SRGBColorSpace;
    renderWarm(look, renderer, scene, near, inset);
    renderer.readRenderTargetPixels(inset, 0, 0, iw, ih, ipx);
    if (close && !crime) {
      const folk = [gown ? null : owner, ...(view.people ? view.people.values() : [])].filter(q => q && q.root).map(q => [q.root, 'visible']);
      kept.push(keep(folk));
      for (const [root] of folk) root.visible = false;
      near.fov = gown ? P.closeGown.fov : P.closeFov;
      dog.root.updateWorldMatrix(true, true);
      const mid = dog.head.getWorldPosition(new THREE.Vector3()).add(dog.tailBase.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
      if (gown && owner) mid.lerp(owner.arms[0].getWorldPosition(new THREE.Vector3()).add(owner.arms[1].getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5), P.closeGown.you);
      near.lookAt(mid);
      near.updateMatrixWorld();
      closeUp(near);
    }
    url = toURL(px, w, h, P.quality, ipx);
  } catch (e) {
    url = null;
    if (onError) onError(e); else console.error('the 7 pm picture:', e);
  } finally {
    if (unmouth) unmouth();
    for (const m of added) { m.removeFromParent(); m.material.dispose(); }
    if (added.length) added[0].geometry.dispose();
    if (water) water();
    if (fades) { view.faders.forEach((f, i) => { f.opacity = fades[i]; }); updateFade(view, { x: 0, z: 0 }, [], false, 0); }
    for (const k of kept) back(k);
    dog.fresh = true;
    if ((crime || gown) && owner) owner.fresh = true;
    if (out) out.dispose();
    if (inset) inset.dispose();
    if (big) big.dispose();
    if (own && look) { look.target.dispose(); look.mat.dispose(); look.post.children[0].geometry.dispose(); }
  }
  return url === null ? null : Promise.resolve(close ? { url, close: near2 } : url);
}

function glow(added, radius, opacity, over) {
  const m = new THREE.Mesh(added.length ? added[0].geometry : discGeo(), new THREE.MeshBasicMaterial({ color: GLOW,
    vertexColors: true, transparent: true, opacity, depthWrite: false, depthTest: !over, blending: THREE.AdditiveBlending,
    fog: false, side: THREE.DoubleSide }));
  m.scale.set(radius, 1, radius);
  m.renderOrder = over ? 6 : 2;
  added.push(m);
  return m;
}
function discGeo() {
  const pos = [0, 0, 0], col = [1, 1, 1, 1], idx = [], N = 32;
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2;
    pos.push(Math.cos(a), 0, Math.sin(a)); col.push(1, 1, 1, 0);
    if (i) idx.push(0, i, i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

function cues(view, jobs, added) {
  const C = TUNE.cozy.picture.cue;
  for (const j of jobs || []) {
    if (j.state === 'done' || !marks(j) || j.kind === 'parkTap') continue;
    const [x, z] = glintAt(view.jobs, j), m = glow(added, C[0], C[1], true);
    m.position.set(x, 0.05, z);
    view.group.add(m);
  }
}

function keep(list) {
  return list.filter(([o]) => o).map(([o, k]) => {
    const v = k ? o[k] : o;
    return [o, k, v && v.clone ? v.clone() : v];
  });
}
function back(kept) {
  for (const [o, k, v] of kept) {
    if (!k) o.copy(v);
    else if (v && v.clone) o[k].copy(v);
    else o[k] = v;
  }
}
function skyParts(sky, view, scene) {
  const list = [[sky, 'tuck'], [HOUSE_LAMP, 'k'], [HOUSE_SUN, 'k'], [view, 'sunDir'], [view.sun, 'color'], [view.sun, 'intensity'], [scene, 'background'],
    [scene.fog, 'color'], [view.haze && view.haze.material, 'color']];
  if (view.hemi) list.push([view.hemi, 'color'], [view.hemi, 'groundColor'], [view.hemi, 'intensity']);
  for (const m of sky.house) list.push([m, 'visible'], [m.material, 'opacity']);
  for (const m of sky.heads) list.push([m.material, 'color']);
  for (const m of sky.pools) list.push([m, 'visible'], [m.material, 'opacity']);
  if (sky.parkLamps) list.push([sky.parkLamps.material, 'color'], [sky.parkPools, 'visible'], [sky.parkPools.material, 'opacity']);
  return list;
}

function asleep(dog, couch) {
  const seat = couchSeat(couch), x = seat[0] + LAP, z = seat[1];
  const her = { x, z, vx: 0, vz: 0, heading: -Math.PI / 2, state: 'lap', moment: 'couchCurl', zoom: 0, bites: dog.bites || 0,
    thing: { at: true, lapX: x, lapZ: z }, gown: !!dog.robed };
  dog.fresh = true;
  poseDog(dog, her, 0, 0);
  dog.neck.rotation.x = ASLEEP.neck; dog.head.rotation.x = ASLEEP.head; dog.head.rotation.y = ASLEEP.turn;
  dog.tailBase.rotation.x = ASLEEP.tail; dog.tail.rotation.y = ASLEEP.round;
  followJoints(dog);
  if (dog.ring) dog.ring.visible = false;
  return [x, z];
}

function momentOf(dog, owner, outfit, crime, gown) {
  const c = crime.her;
  dog.fresh = true;
  poseDog(dog, { x: c.x, z: c.z, vx: 0, vz: 0, heading: c.heading, state: c.state, zoom: 0, bites: dog.bites || 0, gown: !!dog.robed }, 0, 0);
  followJoints(dog);
  if (dog.ring) dog.ring.visible = false;
  if (!owner) return;
  const o = crime.him;
  owner.fresh = true;
  poseOwner(owner, { x: o.x, z: o.z, vx: 0, vz: 0, heading: o.heading, outfit, gown, bites: owner.bites || 0 }, 0, false, 0, null);
}

function besideHer(owner, couch, outfit) {
  const seat = couchSeat(couch);
  owner.fresh = true;
  poseOwner(owner, { x: seat[0], z: seat[1], vx: 0, vz: 0, heading: Math.PI, couch: 'sit', seat: couch, outfit, gown: true, bites: owner.bites || 0 }, 0, false, 0, null);
  owner.root.visible = true;
}

function insetCamera(view, x, z, gown = false) {
  const I = TUNE.cozy.picture.inset, cam = new THREE.PerspectiveCamera(gown ? I.gown.fov : I.fov, I.size[0] / I.size[1], 0.05, 60);
  cam.position.copy(view.group.localToWorld(new THREE.Vector3(x + I.from[0], I.from[1], z + I.from[2])));
  cam.lookAt(view.group.localToWorld(new THREE.Vector3(x + (gown ? I.gown.to : 0), gown ? I.gown.look : I.look, z)));
  cam.updateMatrixWorld();
  return cam;
}

export function insetRect() {
  const I = TUNE.cozy.picture.inset;
  return [I.margin, I.margin, I.size[0], I.size[1]];
}

function plainURL(px, w, h, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d');
  g.putImageData(flipped(g, px, w, h), 0, 0);
  return canvas.toDataURL('image/jpeg', quality);
}
function toURL(px, w, h, quality, ipx) {
  const doc = document, canvas = doc.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d');
  g.putImageData(flipped(g, px, w, h), 0, 0);
  const [x, y, iw, ih] = insetRect(), I = TUNE.cozy.picture.inset, small = doc.createElement('canvas');
  small.width = iw; small.height = ih;
  const sg = small.getContext('2d');
  sg.putImageData(flipped(sg, ipx, iw, ih), 0, 0);
  g.save();
  g.shadowColor = 'rgba(20, 10, 0, 0.55)'; g.shadowBlur = I.round; g.fillStyle = '#000';
  g.beginPath(); roundBox(g, x, y, iw, ih, I.round); g.fill();
  g.restore();
  g.save();
  g.beginPath(); roundBox(g, x, y, iw, ih, I.round); g.clip();
  g.drawImage(small, x, y);
  g.restore();
  g.lineWidth = I.border; g.strokeStyle = 'rgba(255, 236, 205, 0.9)';
  g.beginPath(); roundBox(g, x, y, iw, ih, I.round); g.stroke();
  return canvas.toDataURL('image/jpeg', quality);
}
function flipped(g, px, w, h) {
  const img = g.createImageData(w, h), row = w * 4;
  for (let r = 0; r < h; r++) img.data.set(px.subarray((h - 1 - r) * row, (h - r) * row), r * row);
  return img;
}
