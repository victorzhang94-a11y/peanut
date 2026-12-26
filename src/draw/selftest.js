import * as THREE from 'three';
import { makeDoors } from '../doors.js?v=f075809';
import { inRect } from '../geom.js?v=f075809';
import { drawWorld, syncDoors } from './world.js?v=f075809';
import { cratePose } from '../crate.js?v=f075809';
import { updateFade, drawnOpacity, GHOST, SEE } from './fade.js?v=f075809';
import { makeDog, poseDog, screenPoint } from './characters.js?v=f075809';
import { createPeanut } from '../peanut.js?v=f075809';
import { createRig, aim } from './rig.js?v=f075809';
import { stickToWorld } from '../cammath.js?v=f075809';
import { TUNE } from '../tune.js?v=f075809';

const finite = (...v) => v.every(Number.isFinite);

function pose(obj) {
  const out = [];
  obj.traverse(o => out.push([o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y,
    o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z].map(v => v.toFixed(4)).join(',')));
  return out.join(';');
}

function materialsOf(obj) {
  const out = [];
  obj.traverse(o => { if (o.material) out.push(o.material); });
  return out;
}

export function checkWorld(view, data, renderer) {
  const fails = [];
  const check = (name, fn) => {
    try { const why = fn(); if (why) fails.push(`${name}: ${why}`); }
    catch (e) { fails.push(`${name}: threw ${e && e.message || e}`); }
  };
  const doors = makeDoors(data.doors);
  const PARK_CAM = { x: data.street.park[0] + 2, z: data.street.park[1] + 6 };
  const setDoors = t => { for (const d of doors) { d.open = t > 0; d.t = t; } };

  check('fade eases, never swaps', () => {
    const park = PARK_CAM;
    updateFade(view, park, [], false, 10);
    const door = view.doorMeshes.get('entry-front');
    const items = [['a wall', view.wallMeshes[0]], ['a fence', view.fenceMeshes && view.fenceMeshes[0]],
      ['the roof', view.roofMeshes[0]], ['a door', door && door.userData.fader]];
    for (const [name, f] of items) if (!f) return `no ${name} to fade`;
    const kitchen = view.wallMeshes.find(w => w.part === 'low' && w.rooms.has('kitchen'));
    if (!kitchen) return 'no kitchen wall';
    const mats = materialsOf(door);
    const was = items.map(([, f]) => f.opacity);
    updateFade(view, park, [], true, 1 / 60, 'kitchen');
    for (let i = 0; i < items.length; i++) {
      const [name, f] = items[i], now = f.opacity;
      if (!(now < was[i] && now > GHOST)) return `${name} went ${was[i]} -> ${now} in one frame, not strictly between`;
      const drawn = drawnOpacity(view, f);
      if (!(Math.abs(drawn - now) < 1e-4)) return `${name} is drawn at ${drawn}, its fade is ${now}`;
    }
    const high = kitchen.high.opacity;
    if (!(high < 1 && high > 0)) return `a kitchen wall's high part went 1 -> ${high} in one frame, not strictly between`;
    if (Math.abs(drawnOpacity(view, kitchen.high) - high) > 1e-4) return `a kitchen wall's high part is drawn at ${drawnOpacity(view, kitchen.high)}, its fade is ${high}`;
    if (drawnOpacity(view, kitchen) !== 1) return `a kitchen wall's low part is drawn at ${drawnOpacity(view, kitchen)}, not solid`;
    const after = materialsOf(door);
    if (after.length !== mats.length || after.some((m, i) => m !== mats[i])) return 'the door swapped materials';
    updateFade(view, park, [], false, 10);
  });

  check('only what blocks the view fades', () => {
    const cam = { x: 2.5, z: 4.6 }, you = [2.5, 1.0];
    const front = view.wallMeshes.find(w => inRect(2.5, 2.1, w.rects[0]));
    const far = view.wallMeshes.find(w => inRect(15.8, 3, w.rects[0]));
    if (!front || !far) return 'cannot find bedroom 1\'s front wall or the garage\'s side wall';
    updateFade(view, cam, [you], false, 10);
    const roof = view.roofMeshes.find(r => inRect(cam.x, cam.z, r.rects[0]));
    const why = front.opacity > SEE + 1e-3 ? `the wall in the way is at ${front.opacity}`
      : far.opacity < 1 - 1e-3 ? `a wall out of the way is at ${far.opacity}`
      : !roof || roof.opacity > SEE + 1e-3 ? 'the roof over the camera\'s line didn\'t fade' : '';
    updateFade(view, PARK_CAM, [], false, 10);
    return why;
  });

  check('no mesh has a NaN position', () => {
    view.group.updateMatrixWorld(true);
    let bad = '';
    view.group.traverse(o => {
      if (bad) return;
      const q = o.quaternion;
      if (!finite(o.position.x, o.position.y, o.position.z, q.x, q.y, q.z, q.w, o.scale.x, o.scale.y, o.scale.z)) bad = `${o.type} ${o.name}`;
      const p = o.geometry && o.geometry.attributes.position;
      if (p && !p.array.every(Number.isFinite)) bad = `geometry of ${o.type} ${o.name}`;
    });
    return bad && `${bad} has a NaN`;
  });

  check('every door has a mesh, and it moves when the door opens', () => {
    const missing = doors.filter(d => {
      const m = view.doorMeshes.get(d.id);
      let up = m;
      while (up && up !== view.group) up = up.parent;
      return !m || !up;
    });
    if (missing.length) return `no mesh in the world for ${missing.map(d => d.id).join(', ')}`;
    setDoors(0); syncDoors(view, doors);
    const shut = doors.map(d => pose(view.doorMeshes.get(d.id)));
    setDoors(1); syncDoors(view, doors);
    const open = doors.map(d => pose(view.doorMeshes.get(d.id)));
    setDoors(0); syncDoors(view, doors);
    const still = doors.filter((d, i) => shut[i] === open[i]).map(d => d.id);
    if (still.length) return `${still.join(', ')} didn't move`;
    if (open.some(p => p.includes('NaN'))) return 'an open door has a NaN';
  });

  check('door fades render after the doors were drawn solid', () => {
    const fresh = drawWorld(new THREE.Scene(), data), park = PARK_CAM;
    const mats = ['entry-front', 'gate', 'garage-front', 'laundry-right-1'].flatMap(id => materialsOf(fresh.doorMeshes.get(id)))
      .filter(m => (m.userData.base ?? 1) === 1 && !m.userData.solid);
    const target = new THREE.WebGLRenderTarget(4, 4), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    scene.background = new THREE.Color('#ffffff');
    cam.position.z = 1;
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(4, 4));
    scene.add(quad);
    const px = new Uint8Array(4 * 4 * 4), was = renderer.getRenderTarget();
    const read = m => {
      quad.material = m;
      renderer.setRenderTarget(target);
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(target, 0, 0, 4, 4, px);
      renderer.setRenderTarget(was);
      return px[0];
    };
    updateFade(fresh, park, [], false, 10);
    const solid = mats.map(read);
    updateFade(fresh, park, [], true, 10);
    const faded = mats.map(read);
    target.dispose();
    if (mats.length < 4) return `only ${mats.length} door materials to try`;
    if (solid.some(v => v > 20)) return `solid doors drew ${solid.join(', ')} (want black)`;
    if (faded.some(v => Math.abs(v - 204) > 12)) return `faded doors drew ${faded.join(', ')} (want about 204, 20% black over white)`;
  });

  check('the drawn crate follows the shared crate pose, and its doors fold in as they open', () => {
    const crate = doors.find(d => d.id === 'crate'), obj = view.doorMeshes.get('crate');
    if (!crate || !obj) return 'no crate';
    const N = TUNE.crate.nudge, ends = obj.userData.doors || [];
    if (ends.length !== 2) return `${ends.length} crate doors drawn, not 2`;
    let why = '';
    for (const [t, angle] of [[0, 0], [0.5, -N / 2], [1, -N], [0.8, N], [1, N / 3]]) {
      crate.open = t > 0; crate.t = t; crate.angle = angle;
      syncDoors(view, doors);
      const q = cratePose(data, angle);
      obj.updateMatrixWorld(true);
      obj.updateMatrix();
      const k = new THREE.Vector3(data.crate.w / 2, 0, data.crate.d / 2).applyMatrix4(obj.matrix);
      if (Math.hypot(k.x - q.corners[0][0], k.z - q.corners[0][1]) > 1e-6) {
        why = why || `at ${(angle * 180 / Math.PI).toFixed(0)} deg its corner is drawn at ${k.x.toFixed(3)}, ${k.z.toFixed(3)}; the pose has ${q.corners[0].map(v => v.toFixed(3))}`;
      }
      for (const [i, p] of ends.entries()) {
        const far = obj.worldToLocal(p.localToWorld(new THREE.Vector3(0, 0.3, -0.5))), endX = (i ? 1 : -1) * data.crate.w / 2;
        const inward = (endX - far.x) * Math.sign(endX);
        if (t === 0 && Math.abs(inward) > 1e-6) why = why || `shut, crate door ${i} is ${inward.toFixed(3)} m off its end`;
        if (t === 1 && !(inward > 0.45 && far.z > data.crate.d / 2 - 0.1)) why = why || `open, crate door ${i} reaches ${far.x.toFixed(2)}, ${far.z.toFixed(2)}`;
      }
    }
    crate.angle = 0;
    setDoors(0); syncDoors(view, doors);
    return why;
  });

  check('from the street, the garage is right of bedroom 1', () => {
    const cam = new THREE.PerspectiveCamera(TUNE.cam.fov, 412 / 915, TUNE.cam.near, TUNE.cam.far);
    view.group.updateMatrixWorld(true);
    cam.position.copy(view.group.localToWorld(new THREE.Vector3(7.5, 2.5, -24)));
    cam.lookAt(view.group.localToWorld(new THREE.Vector3(7.5, 1.3, 4)));
    cam.updateMatrixWorld();
    const g = view.screenX('garage', cam), b = view.screenX('bed1', cam);
    if (g == null || b == null) return `screenX gave garage ${g}, bed1 ${b}`;
    if (!(g > b)) return `garage at ${g.toFixed(2)}, bedroom 1 at ${b.toFixed(2)}: the house is mirrored`;
    if (view.screenX('no-such-room', cam) !== null) return 'an unknown id should give null';
  });

  return fails;
}

export function checkCharacters(view) {
  const fails = [];
  const model = makeDog(), dog = createPeanut([3.6, 8.3]), v = new THREE.Vector3(), w = new THREE.Vector3();
  view.group.add(model.root);
  try {
    for (const [vx, vz, check, want] of [[1.5, 0, (n, o) => n.x - o.x, 'world +x'], [0, 1.5, (n, o) => o.z - n.z, 'world -z']]) {
      Object.assign(dog, { state: 'follow', onLead: true, vx, vz, heading: Math.atan2(vx, vz) });
      for (let i = 0; i < 90; i++) poseDog(model, dog, i / 60, 1 / 60);
      const ahead = check(model.nose.getWorldPosition(v), model.root.getWorldPosition(w));
      if (!(ahead > 0.3)) fails.push(`Peanut faces the way she walks: walking (${vx}, ${vz}) in the house, her nose is ${ahead.toFixed(2)} m towards ${want}`);
    }
  } finally {
    view.group.remove(model.root);
  }
  return fails;
}

export function checkHelper(view, game) {
  const h = game.helper, fails = [];
  if (!h) return fails;
  const model = view.people && view.people.get(h.p);
  if (!model) return ['the helper has no model'];
  if (model.root.name !== h.p.look) fails.push(`the helper is drawn as ${model.root.name}, not ${h.p.look}`);
  if (h.p.inBed && !(model.pose.lie > 0.9 && model.root.position.y > 0.4)) {
    fails.push(`the helper is in bed but drawn lying ${model.pose.lie.toFixed(2)}, ${model.root.position.y.toFixed(2)} m up`);
  }
  return fails;
}

export function checkControls(view, camera) {
  const fails = [], p = { x: 0, y: 0, behind: false }, q = { x: 0, y: 0, behind: false };
  if (camera.near !== TUNE.cam.near || camera.far !== TUNE.cam.far) fails.push(`the camera's near and far are ${camera.near}, ${camera.far}, not TUNE.cam's ${TUNE.cam.near}, ${TUNE.cam.far}`);
  const was = [camera.position.clone(), camera.quaternion.clone()];
  try {
    for (const yaw of [0, Math.PI / 2, Math.PI, -2.3]) {
      aim(createRig(view, camera, 5, 5, yaw));
      camera.updateMatrixWorld();
      screenPoint(view, 5, 5, 0.5, camera, p);
      for (const [sx, sy, name, dx, dy] of [[1, 0, 'right', 1, 0], [0, -1, 'up', 0, 1]]) {
        const m = stickToWorld(sx, sy, yaw);
        screenPoint(view, 5 + m.x, 5 + m.z, 0.5, camera, q);
        const ax = q.x - p.x, ay = q.y - p.y, along = ax * dx + ay * dy, across = Math.abs(ax * dy - ay * dx);
        if (!(along > 0.05 && across < 0.2 * along)) {
          fails.push(`the stick moves you the way you push it: ${name} at yaw ${yaw.toFixed(2)} moves you ${ax.toFixed(3)}, ${ay.toFixed(3)} on screen`);
        }
      }
    }
  } finally {
    camera.position.copy(was[0]); camera.quaternion.copy(was[1]); camera.updateMatrixWorld();
  }
  return fails;
}
