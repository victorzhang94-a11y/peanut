import { TUNE } from './tune.js?v=0da81a3';
import { addJob, messGone, dropJob } from './jobs.js?v=0da81a3';
import { clockHours } from './day.js?v=0da81a3';
import { keep } from './react.js?v=0da81a3';
import { spotOf } from './touch.js?v=0da81a3';

const M = () => TUNE.mess;
const HER = new Set(['chewed', 'mud', 'spill', 'repot']);
const NOT_MESS = new Set(['lead', 'tug', 'sandwich', 'food', 'cloth']);
const r2 = v => Math.round(v * 100) / 100;

const _p = [0, 0];
function pegsDown(game) {
  const fx = game.fx;
  let n = 0, x = 0, z = 0;
  if (fx) for (const b of fx.bits) if (b.on && b.peg) { n++; x += b.x; z += b.z; }
  if (n) { _p[0] = x / n; _p[1] = z / n; }
  return n;
}
function standBy(rect, x, z) {
  const g = M().stand;
  if (!rect || x < rect[0] - g || x > rect[2] + g || z < rect[1] - g || z > rect[3] + g) return [r2(x), r2(z)];
  const d = [x - (rect[0] - g), rect[2] + g - x, z - (rect[1] - g), rect[3] + g - z], k = d.indexOf(Math.min(...d));
  return k === 0 ? [r2(rect[0] - g), r2(z)] : k === 1 ? [r2(rect[2] + g), r2(z)] : k === 2 ? [r2(x), r2(rect[1] - g)] : [r2(x), r2(rect[3] + g)];
}
const groupOf = f => (f && Number.isFinite(f.x) && Number.isFinite(f.z) && !(f.bit && !f.bit.on) ? 'fallen:' + (f.from ?? f.what) : null);
const fallenOf = game => (game.touch && Array.isArray(game.touch.fallen) ? game.touch.fallen : null);
const openJob = (game, what) => (game.jobs && game.jobs.list.find(j => j.kind === 'tidy' && j.what === what && j.state !== 'done')) || null;

export function messList(game, out = []) {
  out.length = 0;
  if (!game.parkChaosOn) return out;
  const airer = spotOf(game, 'clothes_airer');
  if (pegsDown(game)) out.push({ id: 'pegs', what: 'peg', x: _p[0], z: _p[1], tidy: airer ? [airer.x, airer.z] : [_p[0], _p[1]], job: openJob(game, 'pegs') });
  const F = fallenOf(game);
  if (F) for (const f of F) {
    const key = groupOf(f);
    if (!key || out.some(m => m.id === key)) continue;
    out.push({ id: key, what: f.what, x: f.x, z: f.z, tidy: [f.x, f.z], job: openJob(game, key) });
  }
  const J = game.jobs;
  if (J) for (const j of J.list) {
    if (!HER.has(j.kind) || !j.spot || j.made === false || messGone(j)) continue;
    out.push({ id: 'job:' + j.id, what: j.kind, x: j.spot.look[0], z: j.spot.look[1], tidy: j.spot.at, job: j });
  }
  const C = game.asPeanut && game.asPeanut.chaos;
  if (C) hers(game, C, out);
  return out;
}

function hers(game, C, out) {
  const fx = game.fx;
  let tp = false;
  const ids = new Set();
  for (const w of C.wrecks) {
    if (!w.done || (w.place && w.place !== 'home')) continue;
    if (w.what === 'bin' && fx && fx.bin && fx.bin.t < 0) continue;
    if (w.what === 'tp') { if (tp || !(C.tp && C.tp.n > 0)) continue; tp = true; }
    ids.add(w.id);
    out.push({ id: 'wreck:' + w.id, what: w.what, x: w.x, z: w.z, tidy: [w.x, w.z], job: null });
  }
  for (const q of C.items) {
    if (q.place !== 'home' || q.state !== 'lying' || q.hers || NOT_MESS.has(q.what) || ids.has(q.id) || !q.home) continue;
    if (Math.hypot(q.x - q.home[0], q.z - q.home[1]) <= M().away) continue;
    out.push({ id: 'thing:' + q.id, what: q.what, x: q.x, z: q.z, tidy: q.home, job: null });
  }
}

export const messLeft = game => (game.parkChaosOn ? messList(game, _left).length : 0);
const _left = [];

export function stepMess(game) {
  if (!game.parkChaosOn) return;
  const F = fallenOf(game), J = game.jobs;
  if (F) for (const f of F) f.kept = true;
  if (!J || game.asPeanut || !game.day || game.day.ended) return;
  for (const j of J.list) {
    if (j.kind !== 'tidy') continue;
    if (j.state === 'done') { if (!j.cleared) tidied(game, j); continue; }
    if (!there(game, j.what)) { dropJob(game, j); return; }
  }
  if (clockHours(game.day) >= TUNE.cozy.jobs.closeAt - 1e-6) return;
  if (pegsDown(game) && !openJob(game, 'pegs')) {
    const a = spotOf(game, 'clothes_airer');
    add(game, 'pegs', standBy(a && a.rect, _p[0], _p[1]), [r2(_p[0]), r2(_p[1])]);
  }
  if (F) for (const f of F) {
    const key = groupOf(f);
    if (key && !openJob(game, key)) add(game, key, [r2(f.x), r2(f.z)], [r2(f.x), r2(f.z)]);
  }
}
const there = (game, what) => (what === 'pegs' ? pegsDown(game) > 0 : (fallenOf(game) || []).some(f => groupOf(f) === what));
function add(game, what, at, look) {
  const job = addJob(game, 'tidy', { id: 'mess:' + what, kind: 'tidy', at, look, area: null });
  job.what = what;
  job.peanut = 'away';
  return job;
}
function tidied(game, j) {
  j.cleared = true;
  if (j.what === 'pegs') { if (game.fx) for (const b of game.fx.bits) if (b.on && b.peg) b.on = false; return; }
  const F = fallenOf(game);
  if (F) for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i];
    if (groupOf(f) !== j.what) continue;
    if (f.bit) { f.bit.on = false; f.bit.what = ''; }
    F.splice(i, 1);
  }
}

export function messHook(game, spec) {
  if (spec !== 'pegs' || !game.parkChaosOn || !game.fx || !game.touch) return;
  const a = spotOf(game, 'clothes_airer');
  if (!a) return;
  const P = TUNE.touch.pegs;
  for (let i = 0; i < P.each + 1; i++) {
    const x = a.rect[2] + 0.12 + (i % 2) * 0.18, z = a.z + (i - 1) * P.apart, q = keep(game.fx, 'bits', x, z);
    Object.assign(q, { on: true, x, z, vx: 0, vz: 0, a: i * 1.7, va: 0, k: i, peg: true });
  }
  game.touch.pegs += P.each + 1;
  stepMess(game);
  const j = openJob(game, 'pegs');
  if (!j) return;
  const o = game.owner, [x, z] = j.spot.at, [lx, lz] = j.spot.look;
  Object.assign(o, { x: x + (x - lx) * 0.6, z: z + (z - lz) * 0.6, vx: 0, vz: 0, path: null, target: null, heading: Math.atan2(lx - x, lz - z) });
}
