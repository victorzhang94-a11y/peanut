import { createFirsts, stepFirsts, firstGo } from './firsts.js?v=49f6089';
import { createFind, stepFind, leaveFind, findHook } from './parkfind.js?v=49f6089';
import { createFriends, stepFriends, leaveFriends, friendsHook } from './friends.js?v=49f6089';

export function createWorldPlay(game) {
  if (!game.rewardWorldOn) return null;
  return { firsts: createFirsts(), find: undefined, friends: createFriends() };
}

const live = game => {
  const W = game.ownerDay && game.ownerDay.world;
  return W && !game.asPeanut && !(game.day && game.day.ended) ? W : null;
};

export function stepWorldPlay(game, dt, from) {
  const W = live(game);
  if (!W) return;
  if (W.find === undefined && game.grid) W.find = createFind(game);
  stepFind(game, W.find);
  stepFriends(game, W.friends, from);
  stepFirsts(game, W.firsts, from);
}

export function leaveWorldPlay(game) {
  const W = game.ownerDay && game.ownerDay.world;
  if (!W) return;
  leaveFind(game);
  leaveFriends(game, W.friends);
}

export function worldHook(game, what, arg) {
  const W = live(game);
  if (!W) return false;
  if (what === 'first') { firstGo(game, W.firsts, arg); return true; }
  if (what === 'find' || what === 'found') { findHook(game, W, arg, what === 'found'); return true; }
  if (what === 'friends') { friendsHook(game, W.friends); return true; }
  if (what === 'sniffed') { friendsHook(game, W.friends, true); return true; }
  return false;
}
