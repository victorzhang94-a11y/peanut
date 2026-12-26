import * as THREE from 'three';
import { Batch } from './batch.js?v=dc17f8a';
import { leadRun, skipRun } from './blocks.js?v=dc17f8a';
import { grainOf } from './grain.js?v=dc17f8a';
import { fadingMeshes } from './fade.js?v=dc17f8a';
import { Y } from './street.js?v=dc17f8a';
import { drawFarStreet } from './farstreet.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const DRAWN = { farstreet: drawFarStreet };

export function drawAreas(group, data, view, fader, mats, opts = {}) {
  for (const a of data.areas || []) {
    const draw = DRAWN[a.id] || a.draw;
    if (!draw) continue;
    const b = { ground: new Batch(), stuff: new Batch(), props: new Batch(), fading: new Batch() };
    b.stuff.grainOf = b.props.grainOf = grainOf;
    const done = draw(b, { data, fader, Y, opts }), meshes = {};
    for (const k of ['ground', 'stuff', 'props']) {
      if (!b[k].count) continue;
      const m = new THREE.Mesh(b[k].geometry(), mats[k]);
      m.castShadow = k === 'stuff';
      m.receiveShadow = true;
      m.name = `${k}:${a.id}`;
      group.add(skipRun(m, leadRun(b[k], -Infinity)));
      meshes[k] = m;
    }
    if (done) done(view, group, meshes);
    if (!b.fading.count) continue;
    const fb = fadingMeshes(b.fading, { sway: TUNE.daily.sway.crown });
    view.fadeBatches.push(fb);
    fb.solid.name = 'fading:' + a.id; fb.ghost.name = `fading:${a.id}:ghost`;
    const run = leadRun(b.fading, -Infinity);
    group.add(skipRun(fb.solid, run), skipRun(fb.ghost, run));
  }
}
