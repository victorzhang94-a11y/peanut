import { TUNE } from './tune.js?v=f075809';
import { pokeSpot, spotOf } from './touch.js?v=f075809';
import { keep, fxSlot, cue } from './react.js?v=f075809';
import { dateRand } from './parkwalk.js?v=f075809';
import { clearRun } from './things.js?v=f075809';

export const CHAINS = ['couch', 'bed', 'jar', 'desk', 'cat', 'ball'];
const RUNS = {
  couch: { start: 'living_side_table', next: ['couch', 'living_lamp', 'couch_chaise'], end: 'living_plant', out: 'leaves' },
  bed: { start: 'emily_stool', next: ['bed1_bedside', 'bed1_bed'], end: 'bed1_basket', out: 'sock' },
  jar: { start: 'dining_bench', next: ['dining_table'], end: 'treat_jar', out: 'biscuit' },
  desk: { start: 'desk', next: [], end: 'study_lamp', out: 'paper', from: 'desk' },
};
const KNOCKS = ['pad_plant_1', 'pad_plant_2'];
const SAY = { sock: 'chain:socks', paper: 'chain:papers', biscuit: 'chain:biscuit' };
const D = () => TUNE.dominoes;

function make(game) {
  const C = D(), dom = { clock: 0, cool: {}, len: {}, n: {}, runs: [], bolt: null, hit: [], moving: false };
  for (const id of CHAINS) {
    const r = dateRand(game.date, 'domino:' + id);
    dom.len[id] = C.cool[0] + (C.cool[1] - C.cool[0]) * r();
    dom.cool[id] = 0;
    if (id === 'bed') dom.n.sock = C.socks[0] + Math.floor(r() * (C.socks[1] - C.socks[0] + 1));
    if (id === 'desk') dom.n.paper = C.papers[0] + Math.floor(r() * (C.papers[1] - C.papers[0] + 1));
  }
  dom.n.biscuit = 1;
  return dom;
}
const domOf = game => game.touch && (game.touch.dom || (game.touch.dom = make(game)));
export const coolOf = (game, id) => { const dom = domOf(game); return dom ? dom.len[id] : 0; };

const off = (q, x, z) => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3]));
const toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

export function stepDominoes(game, dt) {
  const S = game.touch;
  if (!S || !(dt > 0)) return;
  const dom = domOf(game);
  dom.clock += dt;
  for (const id in dom.cool) if (dom.cool[id] > 0) dom.cool[id] = Math.max(0, dom.cool[id] - dt);
  for (let i = dom.runs.length - 1; i >= 0; i--) if (advance(game, dom, dom.runs[i], dt)) dom.runs.splice(i, 1);
  if (dom.bolt && boltOn(game, dom, dom.bolt, dt)) dom.bolt = null;
  rolling(game, dom);
  for (let i = 0; i < S.poked.length; i++) {
    const s = S.poked[i];
    rollOff(game, dom, s);
    if (s.by !== 'her' && s.by !== 'you') continue;
    for (const id in RUNS) if (RUNS[id].start === s.id && dom.cool[id] <= 0) begin(dom, id, s);
    if (s.area === 'yard' && !dom.bolt && dom.cool.cat <= 0) catBolt(game, dom, s);
  }
  lying(game, S, dt);
}

function begin(dom, id, s) {
  dom.cool[id] = dom.len[id];
  dom.runs.push({ id, t: 0, i: 0, from: s });
}

function advance(game, dom, run, dt) {
  const R = RUNS[run.id], C = D();
  run.t += dt;
  while (run.i <= R.next.length && run.t >= C.beat * (run.i + 1)) {
    const last = run.i === R.next.length, s = spotOf(game, last ? R.end : R.next[run.i]);
    run.i++;
    if (!s) continue;
    pokeSpot(game, s, TUNE.touch.hard, toward(run.from, s), run.id);
    run.from = s;
    if (last) payoff(game, dom, run.id, R, s);
  }
  return run.i > R.next.length;
}

function payoff(game, dom, id, R, s) {
  if (R.out === 'leaves') { leaves(game, s); say(game, s, 'chain:leaves'); }
  else spill(game, dom, id, R.out, spotOf(game, R.from || R.end) || s);
  startle(game, s);
}

function spill(game, dom, id, what, s) {
  const P = D().spill[what], n = dom.n[what] || 1, x = s.x + P.off[0], z = s.z + P.off[1];
  if (game.fx) {
    for (let i = 0; i < n; i++) {
      const q = keep(game.fx, 'bits', x, z), u = n > 1 ? i / (n - 1) - 0.5 : 0, a = P.dir + u * P.spread;
      const v = P.speed[0] + (P.speed[1] - P.speed[0]) * ((i * 0.618 + 0.3) % 1);
      Object.assign(q, { on: true, x: x + u * 0.1, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, a: i * 1.9, va: (i % 2 ? 1 : -1) * 4, k: i, peg: false, what });
      game.touch.fallen.push({ what, x: q.x, z: q.z, from: id, t: 0, bit: q, kept: false });
    }
  }
  game.touch.at[0] = x; game.touch.at[1] = z;
  game.events.push(SAY[what]);
}

function leaves(game, s) {
  if (!game.fx) return;
  const L = D().leaves;
  for (let i = 0; i < L.n; i++) {
    const g = fxSlot(game.fx, 'grains'), a = s.dir + (i / L.n - 0.5) * 2.4, v = L.speed[0] + (L.speed[1] - L.speed[0]) * ((i * 0.381) % 1);
    Object.assign(g, { on: true, fleck: true, leaf: true, soil: false, grass: false, x: s.x, y: (s.h || 1) * L.top, z: s.z,
      vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: L.up[0] + (L.up[1] - L.up[0]) * ((i * 0.7548) % 1) });
  }
}

function say(game, at, e) { game.touch.at[0] = at.x; game.touch.at[1] = at.z; game.events.push(e); }

function startle(game, p) {
  const C = D(), d = game.dog, o = game.owner;
  if (d && d.state !== 'sleep' && !d.frenzy && Math.hypot(d.x - p.x, d.z - p.z) <= C.startle) { cue(d, 'binJump'); game.events.push('chain:yip'); }
  if (o && !o.inBed && Math.hypot(o.x - p.x, o.z - p.z) <= C.laugh) cue(o, 'laugh');
}

function catBolt(game, dom, s) {
  const c = game.calls && game.calls.list.cat, F = game.calls && game.calls.spots.fence;
  if (!c || !c.on || (c.phase !== 'walk' && c.phase !== 'sit') || !(c.along > 0)) return;
  if (Math.hypot(s.x - (F.x0 + c.along), s.z - F.z) > D().cat.reach) return;
  dom.cool.cat = dom.len.cat;
  dom.bolt = { t: 0, c, said: false, knocked: [] };
}
function boltOn(game, dom, b, dt) {
  const C = D().cat, c = b.c, F = game.calls.spots.fence;
  if (!c.on) return true;
  b.t += dt;
  if (!b.said) { b.said = true; game.events.push('chain:hiss'); }
  if (b.t < D().beat) return false;
  if (c.phase !== 'bolt') { c.phase = 'bolt'; c.dir = 1; }
  c.along += C.bolt * dt;
  c.x = F.x0 + c.along; c.z = F.z;
  for (const id of KNOCKS) {
    const s = spotOf(game, id);
    if (!s || b.knocked.includes(id) || c.x < s.x - C.knock) continue;
    b.knocked.push(id);
    pokeSpot(game, s, TUNE.touch.hard, Math.PI, 'cat');
    leaves(game, s);
    startle(game, s);
  }
  if (c.along < F.x1 - F.x0 - C.end) return false;
  c.phase = 'hiss'; c.t = 0;
  return true;
}

function rollOff(game, dom, s) {
  const b = game.ball, B = D().ball;
  if (!b || b.state !== 'lying' || dom.cool.ball > 0 || s.area === 'park' || off(s.rect, b.x, b.z) > B.near) return;
  let hx = b.x - s.x, hz = b.z - s.z, l = Math.hypot(hx, hz);
  if (l < 1e-6) { hx = Math.sin(s.dir); hz = Math.cos(s.dir); l = 1; }
  hx /= l; hz /= l;
  const far = clearRun(game, b.x, b.z, hx, hz, B.roll);
  if (far < 0.2) return;
  Object.assign(b, { state: 'rolling', ex: b.x + hx * far, ez: b.z + hz * far, y: 0, px: null, pz: null });
  dom.cool.ball = dom.len.ball;
  dom.hit.length = 0; dom.hit.push(s.id); dom.moving = true;
  say(game, b, 'chain:roll');
}
function rolling(game, dom) {
  const b = game.ball, B = D().ball;
  const moving = !!b && (b.state === 'rolling' || (b.state === 'flying' && b.y < B.low));
  if (moving && !dom.moving) dom.hit.length = 0;
  dom.moving = moving;
  if (!moving) return;
  const dir = Math.atan2(b.ex - b.x, b.ez - b.z);
  for (const s of game.touch.spots) {
    if (s.gone || s.t >= 0 || s.cool > 0 || s.area === 'park' || dom.hit.includes(s.id) || off(s.rect, b.x, b.z) > B.reach) continue;
    dom.hit.push(s.id);
    pokeSpot(game, s, 1, dir, 'ball');
  }
  const w = bowlOf(game.world);
  if (w && Math.hypot(b.x - w.x, b.z - w.z) <= B.bowl) {
    Object.assign(b, { state: 'lying', x: w.x, z: w.z, ex: w.x, ez: w.z, y: 0 });
    dom.moving = false;
    if (game.fx) {
      const P = TUNE.touch.splash;
      for (let i = 0; i < P.n; i++) {
        const q = fxSlot(game.fx, 'wets'), a = i / P.n * 2 * Math.PI;
        Object.assign(q, { on: true, x: w.x + Math.sin(a) * P.r, z: w.z + Math.cos(a) * P.r, a: i * 1.7, r: 0.3 + 0.1 * (i % 3), t: 0, lie: false });
      }
    }
    say(game, w, 'chain:plop');
    startle(game, w);
  }
}
const BOWL = new WeakMap();
function bowlOf(world) {
  let w = BOWL.get(world);
  if (w === undefined) { w = world.things.find(t => t.id === 'water_bowl') || null; BOWL.set(world, w); }
  return w;
}

function lying(game, S, dt) {
  const C = D(), d = game.dog, F = S.fallen;
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i];
    f.t += dt;
    if (!f.bit.on || f.bit.what !== f.what) { F.splice(i, 1); continue; }
    f.x = f.bit.x; f.z = f.bit.z;
  }
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i];
    if (f.what === 'biscuit' && d && d.state !== 'sleep' && Math.hypot(d.x - f.x, d.z - f.z) <= C.eat) {
      off_(f); F.splice(i, 1);
      cue(d, 'lick');
      game.events.push('chain:crunch');
    }
  }
}
function off_(f) { f.bit.on = false; f.bit.what = ''; }

const HOOK = { couch: { me: [1, 0.3], other: [0.7, -0.15] }, bed: { me: [0.75, 1.4], other: [0.6, 2.1] }, jar: { me: [0.9, -0.8], other: [-0.8, -0.8] },
  desk: { me: [1.4, 1.6], other: [1.2, 0.2] } };
export function dominoHook(game, id) {
  const S = game.touch;
  if (!S || !CHAINS.includes(id)) return;
  const dom = domOf(game), me = game.asPeanut ? game.dog : game.owner, other = game.asPeanut ? game.owner : game.dog;
  const stand = (b, s, dx, dz) => Object.assign(b, { x: s.x + dx, z: s.z + dz, vx: 0, vz: 0, path: null, target: null });
  if (RUNS[id]) {
    const R = RUNS[id], s = spotOf(game, R.start), e = spotOf(game, R.end);
    const H = HOOK[id];
    stand(me, e, H.me[0], H.me[1]);
    stand(other, e, H.other[0], H.other[1]);
    pokeSpot(game, s, TUNE.touch.hard, Math.PI, 'hook');
    begin(dom, id, s);
  } else if (id === 'cat') {
    const c = game.calls && game.calls.list.cat, F = game.calls && game.calls.spots.fence, t = spotOf(game, 'yard_table');
    if (!c || !t) return;
    const along = t.x - F.x0 + 0.6;
    Object.assign(c, { on: true, t: 0, heard: false, loud: true, restT: 0, phase: 'sit', along, sit: along, y: TUNE.fence.h + TUNE.fence.cap,
      drop: 0, arch: 0, dir: 1, stride: 0, meowT: TUNE.calls.meowEvery });
    c.x = F.x0 + c.along; c.z = F.z;
    stand(me, spotOf(game, KNOCKS[0]) || t, -0.6, -0.9);
    stand(other, spotOf(game, KNOCKS[0]) || t, 0.4, -1);
    pokeSpot(game, t, TUNE.touch.hard, Math.PI, 'hook');
    catBolt(game, dom, { x: t.x, z: t.z });
  } else {
    const b = game.ball, w = bowlOf(game.world);
    if (!b || !w) return;
    Object.assign(b, { x: w.x + 1.2, z: w.z, y: 0, state: 'rolling', ex: w.x - 0.5, ez: w.z, px: null, pz: null });
    stand(me, w, 1.9, -0.4);
    stand(other, w, 0.9, 0.9);
  }
}
