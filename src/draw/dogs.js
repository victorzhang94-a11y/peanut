import * as THREE from 'three';
import { makeDog, poseDog } from './dog.js?v=dc17f8a';
import { drawLead } from './lead.js?v=dc17f8a';
import { TUNE } from '../tune.js?v=dc17f8a';

const LEAD = new THREE.Color('#2f6fd1');

export function syncDogs(view, game, t, dt) {
  const all = view.dogs || (view.dogs = new Map()), parks = game.parkDogs || [], fence = game.fenceDog;
  for (let i = 0; i < parks.length; i++) {
    const d = parks[i], e = drawn(view, all, d, true);
    poseDog(e.model, d, t, dt);
    if (d.onLead) drawLead(e.leash, d.owner, d, TUNE.dogs.lead, false, false, dt, LEAD);
    else if (e.leash && e.leash.lead) e.leash.lead.mesh.visible = false;
    if (d.ball) ball(view, e, d);
  }
  if (fence) poseDog(drawn(view, all, fence, false).model, fence, t, dt);
  if (all.size > parks.length + (fence ? 1 : 0)) {
    for (const [d, e] of all) {
      if (d === fence || parks.includes(d)) continue;
      e.model.root.removeFromParent();
      if (e.ball) e.ball.removeFromParent();
      if (e.leash && e.leash.lead) e.leash.lead.mesh.removeFromParent();
      all.delete(d);
    }
  }
}

function drawn(view, all, d, onLead) {
  let e = all.get(d);
  if (!e) {
    const model = makeDog({ coat: d.coat, size: d.size });
    view.group.add(model.root);
    e = { model, leash: onLead ? { group: view.group, lead: null } : null };
    all.set(d, e);
  }
  return e;
}

const BALL_R = 0.033, BALL = new THREE.SphereGeometry(BALL_R, 10, 8), BALL_MAT = new THREE.MeshLambertMaterial({ color: '#d4e94a' });
const _at = new THREE.Vector3();
function ball(view, e, d) {
  const b = d.ball;
  if (!e.ball) { e.ball = new THREE.Mesh(BALL, BALL_MAT); view.group.add(e.ball); }
  const held = b.state === 'held' && view.people && view.people.get(d.owner), mouth = b.state === 'mouth' && e.model.mouth;
  if (held && held.hand) { held.hand.getWorldPosition(_at); view.group.worldToLocal(_at); e.ball.position.copy(_at); }
  else if (mouth) { mouth.getWorldPosition(_at); view.group.worldToLocal(_at); e.ball.position.copy(_at); }
  else e.ball.position.set(b.x, BALL_R + (b.y || 0), b.z);
}
