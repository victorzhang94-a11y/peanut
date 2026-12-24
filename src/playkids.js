import { sceneryLayout } from './scenery.js?v=e8f617c';
import { dateRand } from './parkwalk.js?v=e8f617c';
import { createPerson, comeBack, dropPerson, runHome, playGrownup, coupleAbout, WHO } from './people.js?v=e8f617c';
import { uproarLevel } from './parkuproar.js?v=e8f617c';
import { TUNE } from './tune.js?v=e8f617c';

const THERE = 0.15;
const ease = u => u * u * (3 - 2 * u);

function create(game) {
  const K = TUNE.playKids, { pit, benches } = sceneryLayout(game.world), q = pit.swing.seats[K.seat], [rx, rz] = pit.rider;
  const rand = dateRand(game.date, 'parkchaos:playkids'), [u, v] = K.sand;
  const spot = (id, x, z, dz, heading, how) => ({ id, x, z: z + dz, face: [x + Math.sin(heading), z + dz + Math.cos(heading)],
    at: [x, z], heading, how, amp: 0, ph: 0, a: 0, busy: false });
  const spots = [spot('swing:' + K.seat, q.x, q.z, K.off, 0, K.swing), spot('rider', rx, rz, K.off, Math.PI / 2, K.rider),
    spot('sand', pit.sand[0] + u, pit.sand[1] + v, 0, 0, null)];
  spots[0].bar = pit.swing.top - K.swing.under;
  const grown = playGrownup(game.world, benches[1]), first = Math.floor(rand() * spots.length);
  const kids = K.looks.map((look, i) => {
    const s = spots[(first + i) % spots.length], k = createPerson({ id: 'playKid' + 'AB'[i], name: WHO.aKid, kind: 'kid', look, x: s.x, z: s.z, spot: s });
    k.home = { x: grown.up[0] + (i ? 0.7 : -0.7), z: grown.up[1], face: null };
    k.on = 0; k.left = 0;
    return k;
  });
  return { kids, grown: [grown], spots, rand };
}

export function stepPlayKids(game, M, hour, dt) {
  const K = TUNE.playKids, S = M.play || (M.play = create(game)), open = hour >= K.hours[0] && hour < K.hours[1];
  coupleAbout(game, S.grown, hour, K.hours);
  for (const s of S.spots) { if (s.how) move(game, s, dt); s.busy = false; }
  for (const k of S.kids) kid(game, S, k, open, dt);
}

function move(game, s, dt) {
  const to = s.busy ? s.how.amp : 0;
  s.amp += (to - s.amp) * (1 - Math.exp(-s.how.ease * dt));
  if (!s.busy && s.amp < 0.004) { s.amp = 0; s.ph = 0; }
  s.ph = (s.ph + 2 * Math.PI * s.how.hz * dt) % (2 * Math.PI);
  s.a = s.amp ? s.amp * Math.sin(s.ph) : 0;
  if (game.touch) game.touch.rides[s.id] = s.a;
}

function kid(game, S, k, open, dt) {
  const K = TUNE.playKids, l = game.ladder, there = game.cast.includes(k);
  if (k.exit) return;
  if (!open) { if (there) { off(k); dropPerson(game, k); } return; }
  if (!there) {
    off(k);
    if (l && l.gone.some(e => e.p === k)) return;
    k.apart = false; k.left = 0;
    comeBack(game, { p: k, x: k.spot.x, z: k.spot.z, heading: k.spot.heading, line: null, leg: 0, dir: 1, spot: k.spot, dogs: [] });
    return;
  }
  const stirred = uproarLevel(game) > 0, down = k.downT > 0;
  if (stirred && k.phase === 'play' && !down) { off(k); runHome(game, k); }
  if (k.phase === 'home' && !k.leaving) {
    off(k);
    if ((k.playT -= dt) > 0 || stirred || k.uproar || down) return;
    k.phase = 'play'; k.goal = null;
  }
  if (k.enter || k.leaving || k.goal || down || k.stunT > 0) return off(k);
  if (!k.ride) {
    if (Math.hypot(k.x - k.spot.x, k.z - k.spot.z) > THERE) return;
    k.left = K.stay[0] + S.rand() * (K.stay[1] - K.stay[0]);
    k.ride = { id: k.spot.id, on: 0, y: 0, tilt: 0, swing: 0 };
    k.pause = k.still = true;
  }
  const s = k.spot, r = k.ride;
  k.left -= dt;
  r.on = Math.max(0, Math.min(1, r.on + (k.left > 0 ? dt : -dt) / K.mount));
  if (!(k.left > 0) && !(r.on > 0)) {
    off(k);
    k.spot = S.spots.find(q => S.kids.every(p => p.spot !== q)) || s;
    return;
  }
  s.busy = r.on === 1 && k.left > K.wind;
  hold(k, s, r, K);
}

function hold(k, s, r, K) {
  const e = ease(r.on), c = Math.cos(s.a), n = Math.sin(s.a);
  let x = s.at[0], z = s.at[1];
  if (s.bar) { const L = s.bar - K.swing.seat; z += L * n; r.y = s.bar - L * c; r.tilt = -s.a; }
  else if (s.how) { x += K.rider.seat * n - K.rider.back; r.y = K.rider.seat * c; r.tilt = s.a; }
  r.swing = s.how ? s.a / s.how.amp : 0;
  k.x = s.x + (x - s.x) * e; k.z = s.z + (z - s.z) * e;
  k.heading = s.heading;
}
function off(k) {
  if (!k.ride) return;
  k.ride = null; k.pause = k.still = false;
  k.x = k.spot.x; k.z = k.spot.z;
}
