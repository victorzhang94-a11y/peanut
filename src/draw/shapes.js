
export function legs(k, y1, r, c, inset = 0.05, layer = 'small', seg = 6) {
  for (const u of [-k.hw + inset, k.hw - inset]) for (const v of [inset, k.D - inset]) k.cyl(u, v, r, 0, y1, c, layer, seg);
}

export function cushion(k, u0, y0, v0, u1, y1, v1, c, layer = 'solid') {
  const e = Math.min(0.04, (y1 - y0) / 3);
  k.box(u0 + e, y0, v0 + e, u1 - e, y1, v1 - e, c, layer);
  k.blob((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (y1 - y0) / 2, (v1 - v0) / 2, c, layer);
}
