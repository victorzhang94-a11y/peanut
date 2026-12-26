import { TUNE } from './tune.js?v=f075809';
import { STORY, TITLES, LOST_NAMES, fillWho } from './peanutwords.js?v=f075809';
import { TRICKS } from './tricks.js?v=f075809';
import { stashList } from './ownerday.js?v=f075809';

export function fill(line, who, extra = {}) {
  return fillWho(line
    .replace(/\{list\}/g, extra.list || '')
    .replace(/\{trick\}/g, extra.trick || '')
    .replace(/\{thing\}/g, extra.thing || ''), who);
}

export function ownerStory(game) {
  const OD = game.ownerDay;
  if (!OD) return null;
  const T = TUNE.ownerDay.story, R = T.rank, log = OD.log, who = game.who;
  const first = kind => log.find(l => l.kind === kind);
  const windy = log.find(l => l.kind === 'sock' && !l.run);
  const kinds = [];
  const add = (key, at, extra = {}, show = at) => { if (STORY[key] != null) kinds.push({ key, rank: R[key], at, show, extra }); };
  let e;
  if ((e = first('binTipped'))) add('binTipped', e.at);
  if ((e = windy)) {
    const end = log.filter(l => l.kind === 'sockEnd').pop(), how = end ? end.how : 'back';
    const basket = e.pinch === 'washer' ? 'Basket' : '';
    add(how === 'stashed' ? `sock${basket}Stashed` : how === 'caught' ? `sock${basket}Caught` : `sock${basket}Back`, e.at);
  }
  if ((e = first('potDug'))) add('potDug', e.at);
  for (const k of ['sausages', 'vacuum', 'lunchStole', 'lunchShare', 'couchGame', 'coffee', 'doorHi']) {
    if ((e = first(k))) add(k === 'lunchStole' && e.left ? 'lunchLeft' : k, e.at);
  }
  const click = first('trickClick'), tries = first('trickTry');
  if (click) add('trick', click.at, { trick: TRICKS[click.trick] });
  else if (tries) add('nearly', tries.at, { trick: TRICKS[tries.trick] });
  if ((e = first('yard'))) add('yard', e.at);
  const found = log.filter(l => l.kind === 'stashFound'), kept = OD.stash.items;
  if (found.length) add('stashFound', found[0].at);
  else if (kept.length) add('stashKept', (log.filter(l => l.kind === 'stashPut').pop() || { at: 0 }).at, { list: stashList(kept, who) }, Number.MAX_SAFE_INTEGER);
  for (const k of ['hose', 'nap', 'tiles']) if ((e = first(k))) add(k, e.at);
  for (const k of ['gotOut', 'parcelShred', 'parcelKept', 'power', 'longWay', 'lazy', 'streetCat', 'bike']) if ((e = first(k))) add(k, e.at);
  if ((e = first('lost'))) add('lost', e.at, { thing: Object.hasOwn(LOST_NAMES, e.thing) ? LOST_NAMES[e.thing] : e.thing });

  const top = kinds.map((k, i) => ({ ...k, i })).sort((a, b) => b.rank - a.rank || a.at - b.at || a.i - b.i).slice(0, T.max);
  for (const [key, at] of [['fed', (first('fed') || {}).at], ['walk', (first('walk') || {}).at], ['end', Infinity], ['wake', -Infinity]]) {
    if (top.length >= T.min) break;
    if (at != null) top.push({ key, at, show: at, extra: {}, i: 0 });
  }
  top.sort((a, b) => a.show - b.show || a.i - b.i);

  const up = !!game.parkChaosOn && game.day.stats.bedtime === 'late';
  const lines = top.map(k => fill(STORY[k.key === 'end' && up ? 'endUp' : k.key], who, k.extra));
  const foundN = found.reduce((n, l) => n + (l.items ? l.items.length : 0), 0);
  const title = first('binTipped') ? TITLES.bin : windy ? TITLES.sock : first('potDug') ? TITLES.pot : first('sausages') ? TITLES.sausages
    : first('gotOut') ? TITLES.gotOut : first('parcelShred') ? TITLES.parcelShred : first('power') ? TITLES.power : click ? TITLES.trick[click.trick]
    : first('yard') ? TITLES.yard : first('vacuum') ? TITLES.vacuum : foundN >= 2 ? TITLES.stash : TITLES.soft[game.daily && game.daily.twist] || TITLES.soft.grey;
  return { title, lines };
}
