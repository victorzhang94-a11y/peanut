const ON = new WeakSet();

export function setSurging(W, on) {
  if (on) ON.add(W);
  else ON.delete(W);
}
export const surging = W => !!W && ON.has(W);
export function surgedAt(game) {
  const W = game.ownerDay ? game.ownerDay.walk : null;
  return surging(W) && W.bike.state === 'on' ? W.bike.rider : null;
}
