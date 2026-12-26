import { TUNE } from '../tune.js?v=f075809';
import { painter } from './farbackdrop.js?v=f075809';

export const HOME_HAZE = { out: 6, back: 31.5, from: -42 };
const EAST = 35 + HOME_HAZE.out, WEST = -20 - HOME_HAZE.out, BACK = HOME_HAZE.back - 0.1, SIDE = 105, FAR = 122, Y = 0.045;
const GROUND = [[WEST - SIDE, BACK, EAST + SIDE, FAR], [EAST, HOME_HAZE.from, EAST + SIDE, BACK], [WEST - SIDE, HOME_HAZE.from, WEST, BACK], [WEST, 23.4, -18, BACK], [33, 23.4, EAST, BACK]];
export const covers = (x, z) => GROUND.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) || z > FAR || (z > HOME_HAZE.from && (x < WEST - SIDE || x > EAST + SIDE));

export function makeHomeBackdrop() {
  const B = TUNE.homeStreet.backdrop;
  const haze = (x, z) => {
    const d = Math.hypot(Math.max(WEST - x, 0, x - EAST), Math.max(-BACK - z, 0)), u = Math.min(1, Math.max(0, (d - B.haze[0]) / (B.haze[1] - B.haze[0])));
    return B.least + (B.most - B.least) * Math.pow(u, 0.8);
  };
  const { ground, tree, lots, street, pole, mesh } = painter(haze, true), vary = (a, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (const [x0, z0, x1, z1] of GROUND) ground([x0, -z1, x1, -z0], '#9daa66', Y);
  const W0 = WEST - SIDE + 4, W1 = EAST + SIDE - 4;
  street(W0, W1, -36.2); lots(-74, 92, -46, 16.5, 11, false); lots(-96, 112, -63, 16, 12, false);
  street(W0, W1, -81); lots(-108, 124, -91, 15, 13, true);
  for (let i = 0; i < 12; i++) tree(-62 + i * 12.4 + 4 * vary(i, 30), -34.3 - 0.5 * vary(i, 31), 0.85);
  for (let i = 0; i < 9; i++) pole(-60 + i * 17, -45.4, false);
  for (let i = 0; i < 34; i++) tree(-88 + i * 5.9 + 3 * vary(i, 32), -109 - 5 * vary(i, 33), 1.35);
  for (const [a, b, q] of [[EAST + 0.4, 118, 20], [-104, WEST - 0.4, 22]]) { lots(a, b, 41.6, 13.4, q, true); lots(a, b, 28, 13.4, q + 1, false); }
  for (const [a, b] of [[EAST, W1], [W0, WEST]]) { ground([a, 6, b, 13], '#6b727b', Y + 0.02); ground([a, 3.45, b, 4.85], '#d3cec2', Y + 0.02); ground([a, 13, b, 14], '#d3cec2', Y + 0.021); }
  lots(EAST + 0.4, 124, 3, 17.2, 14, false); lots(EAST + 0.4, 124, -14.5, 16.6, 15, true);
  lots(-108, WEST - 0.4, 3, 17.2, 16, false); lots(-108, WEST - 0.4, -14.5, 16.6, 17, true);
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) tree((s > 0 ? EAST : WEST) + s * (3 + i * 8.7 + 3 * vary(i, 34 + s)), 5.4, 0.7);
  return mesh('backdrop:home');
}
