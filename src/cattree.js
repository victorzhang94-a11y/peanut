import { neighbourLayout } from './neighbours.js?v=dc17f8a';
import { los, slide } from './geom.js?v=dc17f8a';
import { cue } from './react.js?v=dc17f8a';
import { roomAt } from './game.js?v=dc17f8a';
import { TUNE } from './tune.js?v=dc17f8a';

const STREET = new Set(['footpath', 'verge', 'street']);
const NONE = [], EPS = 1e-6;
const T = () => TUNE.wishCat.tree;
const onStreet = game => STREET.has(roomAt(game, game.dog.x, game.dog.z));

export function createTreeCat() {
  return { state: 'due', streetT: 0, x: 0, y: 0, z: 0, from: null, tree: null, t: 0, nearT: 0, hissed: false, swatted: false };
}

export const treeCat = game => { const c = game.asPeanut && game.asPeanut.treeCat; return c && c.state !== 'due' && c.state !== 'done' ? c : null; };

export function stepTreeCat(game, P, dt) {
  if (!game.parkChaosOn || !P || !game.street || !game.world) return;
  const c = P.treeCat || (P.treeCat = createTreeCat()), d = game.dog, R = T();
  if (c.state === 'done') return;
  if (game.fading || (game.day && game.day.ended)) { if (c.state !== 'due') c.state = 'done'; return; }
  c.t += dt;
  switch (c.state) {
    case 'due': {
      if (!onStreet(game) || (c.streetT += dt) < R.after - EPS) return;
      const s = ledge(game);
      if (!s) return;
      c.x = s[0]; c.y = s[1]; c.z = s[2]; c.t = 0; c.state = 'sit';
      P.ev.push('treecat:meow');
      return;
    }
    case 'sit': {
      const r = Math.hypot(d.x - c.x, d.z - c.z);
      if (r <= R.scare + EPS) {
        const tr = treeFor(game, c);
        if (tr) { c.tree = tr; c.from = [c.x, c.y, c.z]; c.t = 0; c.state = 'run'; P.ev.push('treecat:up'); return; }
      }
      if (c.t >= R.sit - EPS || r > R.see + EPS) { c.state = 'off'; c.t = 0; }
      return;
    }
    case 'run': {
      const [fx, fy, fz] = c.from, tr = c.tree, ty = tr.h * R.climb;
      const k = Math.min(1, c.t * R.speed / Math.max(EPS, Math.hypot(tr.x - fx, tr.z - fz)));
      c.x = fx + (tr.x - fx) * k; c.z = fz + (tr.z - fz) * k; c.y = fy + (ty - fy) * k;
      if (k >= 1) { c.state = 'up'; c.t = 0; }
      return;
    }
    case 'up': {
      const near = Math.hypot(d.x - c.tree.x, d.z - c.tree.z) <= R.foot + EPS;
      if (near && !c.swatted) {
        if (!c.hissed) { c.hissed = true; P.ev.push('treecat:hiss'); }
        if ((c.nearT += dt) >= R.swatAfter - EPS) swat(game, P, c);
      } else c.nearT = 0;
      if (c.t >= R.stay - EPS) { c.state = 'off'; c.t = 0; }
      return;
    }
    case 'off':
      if (c.t >= R.drop - EPS) c.state = 'done';
  }
}

function swat(game, P, c) {
  const d = game.dog, R = T();
  c.swatted = true;
  P.ev.push('treecat:swat');
  cue(d, 'grumpy');
  if (game.herBodyOn) { d.dizzy = Math.max(d.dizzy || 0, R.dizzy); d.wobble = true; }
  const x = d.x - c.tree.x, z = d.z - c.tree.z, r = Math.hypot(x, z) || 1;
  const [nx, nz] = slide(d.x, d.z, x / r * R.knock, z / r * R.knock, TUNE.body.r, game.solidRects || NONE);
  d.x = nx; d.z = nz; d.vx = 0; d.vz = 0;
  P.chaos.wrecked++;
}

function ledge(game) {
  const d = game.dog, S = TUNE.ownerDay.street.cat, R = T(), L = neighbourLayout(game.world), sl = L.west.slats, p = L.perch, sight = game.sightRects || NONE;
  let best = null, br = R.see + EPS;
  const take = (x, y, z, face) => {
    const r = Math.hypot(x - d.x, z - d.z);
    if (r < br && los(d.x, d.z, x, face, sight)) { best = [x, y, z]; br = r; }
  };
  take(p[0], p[1], p[2], L.east.wall.rect[1] - S.front);
  for (let k = -R.see; k <= R.see + EPS; k += S.step) take(Math.min(sl.x1 - S.edge, Math.max(sl.x0 + S.edge, d.x + k)), sl.h, sl.z, sl.z - S.front);
  return best;
}

function treeFor(game, c) {
  const L = neighbourLayout(game.world);
  let best = null, br = T().treeMax + EPS;
  for (const t of [...L.east.trees, ...L.west.trees]) {
    const r = Math.hypot(t.x - c.x, t.z - c.z);
    if (r < br) { best = { x: t.x, z: t.z, h: t.h }; br = r; }
  }
  return best;
}


export function treeHook(game, arg) {
  const P = game.asPeanut, d = game.dog;
  if (!P || !game.parkChaosOn || !['tree', 'swat'].includes(arg)) return;
  const L = neighbourLayout(game.world), sl = L.west.slats, t = L.west.trees.reduce((a, b) => (Math.abs(b.x - sl.x1) < Math.abs(a.x - sl.x1) ? b : a));
  const c = P.treeCat || (P.treeCat = createTreeCat()), foot = game.street.footpath, R = T();
  Object.assign(d, { x: t.x, z: foot[3] - 0.3, vx: 0, vz: 0, heading: 0 });
  Object.assign(c, { state: 'up', tree: { x: t.x, z: t.z, h: t.h }, from: [sl.x1 - 1, sl.h, sl.z], x: t.x, y: t.h * R.climb, z: t.z, t: 0, hissed: true, nearT: 0, swatted: false });
  if (arg === 'swat') swat(game, P, c);
}
