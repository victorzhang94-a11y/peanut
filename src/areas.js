import { inRect } from './geom.js?v=dc17f8a';
import { FARSTREET } from './farstreet.js?v=dc17f8a';

const AREAS = [FARSTREET];

let list = AREAS;
export const allAreas = () => list;
export function addArea(area) {
  const was = list;
  list = [...list, area];
  return () => { list = list.filter(a => a !== area); if (list.length === was.length) list = was; };
}

export function onlyAreas(only) {
  const was = list;
  list = only;
  return () => { list = was; };
}

export function withAreas(world) {
  if (!list.length) return world;
  const home = world.bounds, x = [...home.x], z = [...home.z];
  let street = world.street;
  for (const a of list) {
    x[0] = Math.min(x[0], a.rect[0]); x[1] = Math.max(x[1], a.rect[2]);
    z[0] = Math.min(z[0], a.rect[1]); z[1] = Math.max(z[1], a.rect[3]);
    if (a.open) street = a.open(street, world);
  }
  return { ...world, street, areas: list, homeBounds: home, bounds: { ...home, x, z } };
}

export const areaRects = (world, what) => (world.areas || []).flatMap(a => a[what] || []);

export function roamAt(world, x, z, m = 0) {
  const all = world && world.areas;
  if (all) for (let i = 0; i < all.length; i++) { const r = all[i].rect; if (all[i].roam && x >= r[0] + m && x <= r[2] - m && z >= r[1] + m && z <= r[3]) return true; }
  return false;
}
export function areaAt(world, x, z) {
  const all = world.areas;
  if (all) for (let i = 0; i < all.length; i++) if (inRect(x, z, all[i].rect)) return all[i];
  return null;
}
