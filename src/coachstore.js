export const ITEMS = ['thumbs', 'frenzy', 'jump', 'calm', 'pThumbs', 'pFree', 'pGrab', 'pSprint', 'pHide', 'pJump'];
export const HOOKS = ['who', 'sim', 'selftest', 'at', 't', 'end', 'lead', 'crate', 'gate', 'walk', 'yaw', 'freeze', 'tap', 'throw',
  'noframes', 'bump', 'visitor', 'breakfast', 'zoom', 'health', 'needs', 'zoomin', 'stats', 'as', 'owner', 'flicker', 'boss'];

export function coachFor(params) {
  const c = params.get('coach');
  const on = c === '1' || (c !== '0' && !HOOKS.some(k => params.has(k)));
  return Object.fromEntries(ITEMS.map(i => [i, on]));
}
