export function ease(value, target, rate, dt) {
  return value + (target - value) * (1 - Math.exp(-rate * dt));
}

export function easeAngle(a, b, rate, dt) {
  const TAU = Math.PI * 2;
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d < -Math.PI) d += TAU;
  return a + d * (1 - Math.exp(-rate * dt));
}

export function spring(o, v, k, target, w, dt) {
  const y = o[k] - target, c = v[k] + w * y, e = Math.exp(-w * dt);
  o[k] = target + (y + c * dt) * e;
  v[k] = (v[k] - w * c * dt) * e;
}

export function smoothstep(k) {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
}

export function springRate(secs, done) {
  let lo = 0, hi = 100;
  for (let i = 0; i < 80; i++) { const x = (lo + hi) / 2; if ((1 + x) * Math.exp(-x) > 1 - done) lo = x; else hi = x; }
  return (lo + hi) / 2 / secs;
}
