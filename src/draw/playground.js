import * as THREE from 'three';
import { box, rectBox, post, blob, flat, triangles, hipRoof } from './batch.js?v=f075809';
import { PAL } from './palette.js?v=f075809';

const SAIL_SEE = 0.85;
const SLIDE_FOOT = 0.12;
const RAIL = 0.95;
const PANEL = 0.6;
const HAIR = 0.003;
const SEAT_Y = 0.5;
const COLOURS = { orange: PAL.playOrange, yellow: PAL.playYellow, red: PAL.sailRed, navy: PAL.sailNavy };

function ramp(a, b, w, t) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], run = Math.hypot(dx, dz);
  return new THREE.BoxGeometry(Math.hypot(run, dy), t, w).rotateZ(Math.atan2(dy, run)).rotateY(Math.atan2(-dz, dx))
    .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

export function drawPlayground(b, lay, fader, Y) {
  const { pit, poles, sails, water, poleH } = lay;
  b.ground.add(flat(pit.sand, Y.sand), PAL.pitSand);
  for (const r of pit.walls) b.stuff.add(rectBox(r, 0, pit.wallH - 0.04), PAL.limestone).add(rectBox([r[0] - HAIR, r[1] - HAIR, r[2] + HAIR, r[3] + HAIR], pit.wallH - 0.04, pit.wallH), PAL.limestoneTop);
  const half = pit.pillarH / 2;
  for (const r of pit.pillars) {
    b.stuff.add(rectBox(r, 0, half - 0.015), PAL.limestone).add(rectBox([r[0] + 0.01, r[1] + 0.01, r[2] - 0.01, r[3] - 0.01], half - 0.015, half + 0.015), PAL.limestoneJoint)
      .add(rectBox(r, half + 0.015, pit.pillarH), PAL.limestone);
  }

  for (const [x, z] of poles) b.stuff.add(post(x, z, 0.06, 0, poleH, 6), PAL.sailPole);
  for (const s of sails) b.fading.add(triangles([s.corners], null, true), COLOURS[s.colour], fader([s.rect], { indoors: false }), SAIL_SEE);

  frame(b, pit, fader);
  swings(b, pit.swing);
  seesaw(b, pit.seesaw);
  const [rx, rz] = pit.rider;
  const from = b.stuff.count;
  b.stuff.add(post(rx, rz, 0.09, 0, 0.36, 8), PAL.spring).add(blob(rx, 0.42, rz, 0.34, 0.06, 0.17, 1), PAL.playLime)
    .add(post(rx + 0.1, rz, 0.02, 0.42, 0.66, 4), PAL.playYellow);
  if (b.touchRuns) b.touchRuns.rider = { batch: 'stuff', from, to: b.stuff.count, at: pit.rider };
  b.stuff.add(post(water[0], water[1], 0.14, 0, 0.85, 10), PAL.waterPost).add(post(water[0] + 0.25, water[1], 0.16, 0, 0.12, 12), PAL.waterBowl);
}

function frame(b, pit, fader) {
  const f = fader([pit.frame], { indoors: false }), top = new Map();
  const panels = [PAL.playOrange, PAL.playYellow, PAL.playGreen];
  pit.towers.forEach(({ rect: [x0, z0, x1, z1], deck, roof }, i) => {
    const high = roof || deck + RAIL;
    for (const x of [x0, x1]) top.set(x, Math.max(top.get(x) || 0, high));
    b.fading.add(box(x0, deck - 0.06, z0, x1, deck, z1), PAL.playLime, f);
    for (const z of [z0, z1]) {
      const slide = pit.slides.some(s => Math.abs(s.from[1] - z) < 1e-6 && s.from[0] > x0 && s.from[0] < x1);
      if (slide) continue;
      b.fading.add(box(x0 + 0.06, deck, z - 0.02, x1 - 0.06, deck + PANEL, z + 0.02), panels[(i + (z === z0 ? 0 : 1)) % 3], f);
    }
    if (roof) b.fading.add(hipRoof(x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, roof, 0.4), i % 2 ? PAL.playOrange : PAL.playLime, f);
    else for (const z of [z0, z1]) b.fading.add(box(x0, deck + RAIL - 0.04, z - 0.025, x1, deck + RAIL, z + 0.025), PAL.playYellow, f);
  });
  for (const [x, z] of pit.posts) b.stuff.add(box(x - 0.05, 0, z - 0.05, x + 0.05, (top.get(x) || 2) + HAIR, z + 0.05), PAL.playPost);
  for (const s of pit.slides) {
    const [ax, az] = s.from, [bx, bz] = s.to, len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    const c = COLOURS[s.colour];
    b.stuff.add(ramp([ax, s.top, az], [bx, SLIDE_FOOT, bz], 0.5, 0.05), c);
    for (const k of [-0.25, 0.25]) b.stuff.add(ramp([ax + nx * k, s.top + 0.08, az + nz * k], [bx + nx * k, SLIDE_FOOT + 0.08, bz + nz * k], 0.04, 0.16), c);
  }
  const [cx0, cz0, cx1, cz1] = pit.climb.rect, cm = (cz0 + cz1) / 2, ct = pit.climb.top;
  b.stuff.add(ramp([cx1, ct, cm], [cx0, 0.02, cm], cz1 - cz0, 0.08), PAL.playOrange);
  for (let k = 0; k < 4; k++) {
    const t = 0.2 + 0.2 * k, z = cz0 + (cz1 - cz0) * (0.25 + 0.5 * ((k * 3) % 4) / 3);
    b.stuff.add(box(cx0 + (cx1 - cx0) * t - 0.05, ct * t + 0.03, z - 0.06, cx0 + (cx1 - cx0) * t + 0.05, ct * t + 0.1, z + 0.06), PAL.playLime);
  }
  const [sx0, sz0, sx1, sz1] = pit.steps.rect, st = pit.steps.top, run = (sx1 - sx0) / 3;
  for (let k = 0; k < 3; k++) b.stuff.add(box(sx1 - (k + 1) * run, 0, sz0 + 0.05, sx1 - k * run, st * (k + 1) / 3, sz1 - 0.05), PAL.stepGrey);
  for (const z of [sz0, sz1]) {
    b.stuff.add(ramp([sx0, st + 0.7, z], [sx1, 0.75, z], 0.04, 0.04), PAL.playYellow).add(box(sx1 - 0.03, 0, z - 0.02, sx1 + 0.01, 0.77, z + 0.02), PAL.playYellow);
  }
}

function swings(b, s) {
  const [bx0, bz, bx1] = s.bar;
  for (const [x, z] of s.legs) b.stuff.add(box(x - 0.05, 0, z - 0.05, x + 0.05, s.top, z + 0.05), PAL.swingGrey);
  b.stuff.add(box(bx0 - 0.1, s.top - 0.07, bz - 0.06, bx1 + 0.1, s.top + 0.05, bz + 0.06), PAL.playOrange);
  s.seats.forEach(({ x, z, nest }, k) => {
    const w = nest ? 0.4 : 0.2, from = b.stuff.count;
    for (const k of [-w, w]) b.stuff.add(box(x + k - 0.012, SEAT_Y, z - 0.012, x + k + 0.012, s.top - 0.07, z + 0.012), PAL.chain);
    if (nest) {
      b.stuff.add(new THREE.TorusGeometry(0.45, 0.06, 4, 14).rotateX(Math.PI / 2).translate(x, SEAT_Y, z), PAL.seatBlack)
        .add(new THREE.CircleGeometry(0.42, 10).rotateX(-Math.PI / 2).translate(x, SEAT_Y - 0.03, z), PAL.chain);
    } else b.stuff.add(box(x - 0.23, SEAT_Y - 0.04, z - 0.1, x + 0.23, SEAT_Y, z + 0.1), PAL.seatBlack);
    if (b.touchRuns) b.touchRuns['swing:' + k] = { batch: 'stuff', from, to: b.stuff.count, at: [x, z] };
  });
}

function seesaw(b, [x0, z0, x1, z1]) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.stuff.add(box(cx - 0.15, 0, cz - 0.15, cx + 0.15, 0.42, cz + 0.15), PAL.playLime)
    .add(box(x0 + 0.1, 0.42, cz - 0.07, x1 - 0.1, 0.48, cz + 0.07), PAL.playLime);
  for (const x of [cx - 0.35, cx + 0.35]) b.stuff.add(post(x, cz, 0.11, 0, 0.42, 8), PAL.spring);
  for (const [sx, hx] of [[x0, x0 + 0.55], [x1 - 0.4, x1 - 0.55]]) {
    b.stuff.add(box(sx, 0.48, z0, sx + 0.4, 0.52, z1), PAL.seatPink).add(post(hx, cz, 0.025, 0.48, 0.8, 5), PAL.playYellow);
  }
}

export function drawCourt(b, lay, fader, Y) {
  const [x0, z0, x1, z1] = lay.pad, { ring, lines: L } = lay.court, mid = (x0 + x1) / 2, w = L.line, y = Y.courtLine;
  b.ground.add(flat(lay.pad, Y.court), PAL.courtAsphalt);
  const line = r => b.ground.add(flat(r, y), PAL.courtLine);
  const arc = (x, z, r, start, length, seg) => b.ground.add(new THREE.RingGeometry(r - w / 2, r + w / 2, seg, 1, start, length)
    .rotateX(-Math.PI / 2).translate(x, y, z), PAL.courtLine);
  line([x0, z0, x1, z0 + w]); line([x0, z1 - w, x1, z1]); line([x0, z0, x0 + w, z1]); line([x1 - w, z0, x1, z1]);
  const [kw, kd] = L.key, ft = z0 + kd;
  line([mid - kw / 2, z0, mid - kw / 2 + w, ft]); line([mid + kw / 2 - w, z0, mid + kw / 2, ft]); line([mid - kw / 2, ft - w / 2, mid + kw / 2, ft + w / 2]);
  arc(mid, ft, L.ft, 0, Math.PI * 2, 28);
  if (x1 - x0 < L.three * 2) return drawHoops(b, lay, fader);
  arc(mid, z1, L.ft, 0, Math.PI, 16);
  const side = mid - x0 - L.arc, dz = Math.sqrt(Math.max(0, L.three * L.three - side * side)), a = Math.atan2(dz, side);
  line([x0 + L.arc - w / 2, z0, x0 + L.arc + w / 2, ring[1] + dz]); line([x1 - L.arc - w / 2, z0, x1 - L.arc + w / 2, ring[1] + dz]);
  arc(ring[0], ring[1], L.three, -Math.PI + a, Math.PI - 2 * a, 28);

  drawHoops(b, lay, fader);
}
function drawHoops(b, lay, fader) {
  const { hoop, board, ring, netball } = lay.court;
  const [hx, hz] = hoop, [bx0, bz, bx1] = board, bf = fader([[bx0, hz, bx1, ring[1] + 0.25]], { indoors: false });
  b.stuff.add(post(hx, hz, 0.08, 0, 3.5, 8), PAL.hoopPole).add(box(hx - 0.05, 3.3, hz, hx + 0.05, 3.4, bz), PAL.hoopPole);
  b.fading.add(box(bx0, 2.9, bz - 0.03, bx1, 3.95, bz + 0.03), PAL.board, bf)
    .add(box(ring[0] - 0.3, 3.05, bz + 0.03, ring[0] + 0.3, 3.5, bz + 0.035), PAL.boardLine, bf);
  hoopRing(b, ring[0], ring[1], 3.05, 0.23);
  const [nx, nz] = netball;
  b.stuff.add(post(nx, nz, 0.05, 0, 3.1, 6), PAL.hoopPole).add(box(nx - 0.02, 3.0, nz, nx + 0.02, 3.04, nz + 0.2), PAL.hoopPole);
  hoopRing(b, nx, nz + 0.38, 3.05, 0.19);

  for (const { rect, face } of lay.benches) bench(b, rect, face);
}

export function bench(b, [ax, az, bx, bz2], face) {
  const along = face[0] !== 0, len = along ? bz2 - az : bx - ax, deep = along ? bx - ax : bz2 - az;
  const fwd = along ? face[0] > 0 : face[1] > 0, back = along ? (fwd ? ax : bx) : (fwd ? az : bz2);
  const across = (t0, t1) => (fwd ? [back + t0, back + t1] : [back - t1, back - t0]);
  const part = (s0, t0, s1, t1, y0, y1) => {
    const [c0, c1] = across(t0, t1);
    return along ? box(c0, y0, az + s0, c1, y1, az + s1) : box(ax + s0, y0, c0, ax + s1, y1, c1);
  };
  for (let k = 0; k < 3; k++) b.stuff.add(part(0, 0.08 + k * 0.16, len, 0.2 + k * 0.16, 0.42, 0.46), PAL.benchSlat);
  for (const y of [0.58, 0.72]) b.stuff.add(part(0, 0, len, 0.04, y, y + 0.08), PAL.benchSlat);
  for (const s of [0.15, len - 0.21]) b.stuff.add(part(s, 0, s + 0.06, deep - 0.04, 0, 0.42), PAL.benchLeg).add(part(s, HAIR, s + 0.06, 0.04 - HAIR, 0.42, 0.8 - HAIR), PAL.benchLeg);
}

function hoopRing(b, x, z, y, r) {
  b.stuff.add(new THREE.TorusGeometry(r, 0.018, 4, 14).rotateX(Math.PI / 2).translate(x, y, z), PAL.rim)
    .add(new THREE.CylinderGeometry(r, r * 0.65, 0.38, 8, 1, true).translate(x, y - 0.2, z), PAL.net);
}
