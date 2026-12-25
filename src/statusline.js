import { fridgeOpen } from './household.js?v=49f6089';
import { lang, overlay } from './lang.js?v=49f6089';
import { BOSS } from './bosswords.js?v=49f6089';
import { ITEM_NAMES } from './peanutwords.js?v=49f6089';
import * as G from './zh/grammar.js?v=49f6089';
import * as ZH from './zh/statusline.js?v=49f6089';

export const PLACES_EN = {
  bed1: 'Bedroom', wir: 'Walk-in robe', ens: 'Ensuite', entry: 'Entry', living: 'Living room', bed3: 'Yoga room',
  hall_back: 'Hall', powder: 'Powder room', bath: 'Bathroom', bed2: 'Bedroom 2', passage: 'Passage', laundry: 'Laundry',
  dining: 'Dining room', kitchen: 'Kitchen', office: 'Study', garage: 'Garage', alfresco: 'Deck', front_yard: 'Front yard',
  verge: 'Verge', driveway: 'Driveway', side_path: 'Side path', rear_yard: 'Back yard', pool_pad: 'Pool', pool_path: 'Pool path',
  turf: 'Pool path', pool_area: 'Pool', garden_bed: 'Garden', east_strip: 'Garden', street: 'Street', park: 'Park',
  footpath: 'Footpath', farstreet: 'The back street',
};
export const PLACES = overlay(PLACES_EN, ZH.PLACES);

export const WHAT_EN = {
  held: item => (lang() === 'zh' ? G.held(ITEM_NAMES[item] || G.THING) : `Peanut has your ${item}`),
  fridge: 'fridge left open', vacuum: 'vacuum stuck', walk: 'Peanut wants a walk', lead: 'on the lead', trailing: 'lead trailing',
};
export const WHAT = overlay(WHAT_EN, ZH.WHAT);

const fought = game => { const f = game.flags && game.flags.boss; return f && f.done ? BOSS.status[f.done] : null; };

export function statusLine(game, room, leadAt) {
  const place = PLACES[room] || '', d = game.dog;
  if (game.asPeanut) {
    const what = game.asPeanut.trailing ? WHAT.trailing : (leadAt === 'dog' || d.onLead) ? WHAT.lead : fought(game);
    return { place, what };
  }
  let what = null;
  if (leadAt === 'trail') what = WHAT.trailing;
  else if (d.holds) what = WHAT.held(d.holds);
  else if (fridgeOpen(game)) what = WHAT.fridge;
  else if (game.vac && game.vac.stuck) what = WHAT.vacuum;
  else if (d.want && d.want.kind === 'out') what = WHAT.walk;
  else if (leadAt === 'dog') what = WHAT.lead;
  else what = fought(game);
  return { place, what };
}
