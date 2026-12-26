import raw from '../data/world.json' with { type: 'json' };
import { overlay } from './lang.js?v=0da81a3';
import * as ZH from './zh/worlddata.js?v=0da81a3';

export const DROPPED = new Set(['bar_stool']);

export const MOVED = { treat_jar: { x: 7.75, z: 7.95 } };

const deckTable = raw.things.find(t => t.id === 'side_table_1');
export const potTable = { x: deckTable.x, z: deckTable.z, h: deckTable.h };

export const biscuitTub = { x: 8.6, z: 10.47, h: 0.85, size: 0.28, stand: [8.6, 9.85] };

export const washBasket = { x: 8.3, z: 10.47, h: 0.85, size: 0.3, stand: [8.45, 9.85] };

export const cleanKit = { mop: { x: 9.55, z: 9.52, stand: [9.4, 9.85] }, pan: { x: 9.25, z: 9.5, stand: [9.1, 9.85] } };

export const frontHose = { x: 9.3, z: -1.4, r: 0.26, turns: 3, tube: 0.024, reel: [9.66, -0.8] };

const deckBed = raw.things.find(t => t.id === 'dog_bed');
export const LEAD_SHOWN = [deckBed.x, deckBed.z];
export const LEAD_HOOK = [deckBed.x, Math.round(deckBed.z * 100) / 100];
export const LEAD_IN = [8.9, 6.24];

const island = raw.things.find(t => t.id === 'island');
const cm = v => Math.round(v * 100) / 100, basinZ = cm(island.z + island.d / 2 - 0.5625), front = island.z - island.d / 2;
export const kitchenSink = { x: cm(island.x + 0.1), z: basinZ, h: island.h, stand: [cm(island.x + 0.1), cm(front - 0.32)],
  bowl: [cm(island.x - 0.02), basinZ], flood: [cm(island.x + 0.1), cm(front - 0.08)] };

const oven = raw.things.find(t => t.id === 'oven');
const ALARM_OUT = 0;
export const smokeAlarm = { x: oven.x, z: cm(oven.z + ALARM_OUT), out: ALARM_OUT, h: 2.36, bark: [cm(oven.x + 0.8), cm(oven.z + 0.78)] };

export const OPENINGS = [
  { id: 'entry-kitchen', a: 4.15, b: 6.61, c: 6.1, o: 'v', rooms: ['entry', 'kitchen'] },
  { id: 'entry-living', a: 4.87, b: 6.1, c: 6.65, o: 'h', rooms: ['entry', 'living'] },
  { id: 'living-dining', a: 6.69, b: 9.26, c: 6.2, o: 'v', rooms: ['living', 'dining'] },
  { id: 'entry-study', a: 3.15, b: 3.97, c: 6.2, o: 'v', rooms: ['entry', 'office'] },
  { id: 'bed1-robe', a: 0.35, b: 1.07, c: 5.25, o: 'h', rooms: ['bed1', 'wir'] },
  { id: 'living-hall', a: 4.0, b: 4.8, c: 10.35, o: 'h', rooms: ['living', 'hall_back'] },
  { id: 'living-passage', a: 9.34, b: 10.31, c: 6.25, o: 'v', rooms: ['living', 'passage'] },
  { id: 'passage-laundry', a: 9.7, b: 10.52, c: 7.5, o: 'v', rooms: ['passage', 'laundry'] },
  { id: 'garage-alfresco', a: 10.75, b: 12.05, c: 6.0, o: 'h', rooms: ['garage', 'alfresco'] },
];
export const OPEN_PLAN = [['kitchen', 'dining']];
export const EXITS = { 'entry-front': 'tree', 'garage-front': 'tree', gate: 'tree', 'dining-right-1': 'sun', 'bed3-back-1': 'sun', 'laundry-right-1': 'sun',
  'garage-alfresco': 'sun' };

export const MAPNAMES_EN = {
  bed1: 'Bedroom', ens: 'Ensuite', bed2: 'Bed 2', bed3: 'Yoga', bath: 'Bath', office: 'Study', kitchen: 'Kitchen',
  dining: 'Dining', living: 'Living', garage: 'Garage', alfresco: 'Deck', pool_area: 'Pool', front_yard: 'Front yard',
  rear_yard: 'Back yard', park: 'Park', farstreet: 'The back street',
};
export const MAPNAME_AT = { alfresco: [11.85, 6.85], kitchen: [8.2, 4.85], dining: [8.0, 8.4], living: [3.2, 9.6] };
export const MAPNAMES = overlay(MAPNAMES_EN, ZH.MAPNAMES);

export default { ...raw, things: raw.things.filter(t => !DROPPED.has(t.kind)).map(t => (MOVED[t.id] ? { ...t, ...MOVED[t.id] } : t)), biscuitTub, washBasket,
  cleanKit, frontHose, kitchenSink, smokeAlarm, leadShown: LEAD_SHOWN, leadIn: LEAD_IN, leadOut: LEAD_HOOK, openings: OPENINGS, exits: EXITS, openPlan: OPEN_PLAN };
