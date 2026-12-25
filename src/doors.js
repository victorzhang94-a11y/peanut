import { inRect } from './geom.js?v=49f6089';
import { ease } from './ease.js?v=49f6089';
import { TUNE } from './tune.js?v=49f6089';

const GROW = 0.3, RATE = 6;

export function makeDoors(defs) {
  return defs.map(d => {
    const stays = dogCanOpen(d) && d.kind === 'door';
    const h = TUNE.body.door, rect = d.o === 'h' ? [d.a, d.c - h, d.b, d.c + h] : [d.c - h, d.a, d.c + h, d.b];
    return {
      id: d.id, kind: d.kind, side: d.side || null, manual: !!d.manual, exitTo: d.exitTo || null, dogDoor: !!d.dogDoor, exterior: !!d.exterior,
      stays, open: stays, t: stays ? 1 : 0, forHer: false, hold: 0, keep: false, latch: false, rect, o: d.o, flap: d.flap || null, panels: d.flap ? aside(rect, d.o, d.flap) : null,
      cx: (rect[0] + rect[2]) / 2, cz: (rect[1] + rect[3]) / 2,
    };
  });
}
function aside(r, o, [x, z, w]) {
  const lo = (o === 'h' ? x : z) - w / 2, hi = lo + w;
  return o === 'h' ? [[r[0], r[1], lo, r[3]], [hi, r[1], r[2], r[3]]] : [[r[0], r[1], r[2], lo], [r[0], hi, r[2], r[3]]];
}

const grown = r => [r[0] - GROW, r[1] - GROW, r[2] + GROW, r[3] + GROW];
export const occupied = (d, occ) => { const g = grown(d.rect); return occ.some(([x, z]) => inRect(x, z, g)); };

export const dogCanOpen = d => !d.manual && d.kind !== 'slider' && !d.exterior;

export function updateDoors(doors, dt, occupants, dogs = []) {
  const solid = [], sight = [];
  for (const d of doors) {
    if (d.stays) d.open = true;
    else if (!d.manual) {
      const reach = ([x, z]) => Math.hypot(x - d.cx, z - d.cz) <= TUNE.autoDoorReach;
      const you = d.latch && !d.open;
      const near = d.keep || occupants.some((p, i) => !(you && i === 0) && reach(p)) || (dogCanOpen(d) && dogs.some(reach));
      if (near) { d.open = true; d.hold = TUNE.autoDoorHold; }
      else if (d.open) {
        d.hold = Math.max(0, d.hold - dt);
        if (d.hold <= 0 && !occupied(d, occupants) && !occupied(d, dogs)) d.open = false;
      }
    }
    if (d.forHer && d.open) d.t = Math.min(1, d.t + dt / TUNE.backDoor.slide);
    else d.t = ease(d.t, d.open ? 1 : 0, RATE, dt);
    if (d.forHer && !d.open && d.t < 0.01) d.forHer = false;
    if (d.kind === 'crate') continue;
    if (d.t < 0.7) solid.push(d.rect);
    if (d.t < 0.5 && d.kind !== 'slider') sight.push(d.rect);
  }
  return { solid, sight };
}

export function toggleDoor(door, occupants) {
  if (!door.open) { door.open = true; door.hold = 0; return 'opened'; }
  if (occupied(door, occupants)) return 'blocked';
  door.open = false;
  return 'closed';
}

export const manualReach = d => (d.kind === 'garage' ? 2.9 : 1.4);

export function nearestManual(doors, x, z) {
  let best = null, bd = Infinity;
  for (const d of doors) {
    if (!d.manual) continue;
    const dist = Math.hypot(x - d.cx, z - d.cz);
    if (dist <= manualReach(d) && dist < bd) { best = d; bd = dist; }
  }
  return best;
}

export function openExits(doors) { return doors.filter(d => d.open && d.exitTo); }
