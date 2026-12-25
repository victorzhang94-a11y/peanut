const pad = m => String(m).padStart(2, '0');
const h12 = h => h % 12 || 12;

export const period = h => (h < 9 ? '早上' : h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上');
export const clock = (h, m) => `${period(h)}${h12(h)}:${pad(m)}`;
export const hourText = (h, m) => (m ? clock(h, m) : `${period(h)}${h12(h)}点`);
export const times = n => (n === 1 ? '一次' : n === 2 ? '两次' : `${n}次`);
export const THEY = '主人';
export const SOMEONE = '别人';

export const PARTS = { meeting: '早会', call: '电话会', visitor: '来客人', pool: '泳池时间', couch: '沙发时光', bed: '睡觉',
  walk: '遛狗', now: '现在' };
export const skipTo = t => `跳到${t}`;
export const HER_SKIP = { walk: '跳到遛狗', lunch: '跳到午饭' };
export const skippedHours = h => `跳过了大约${h}个小时`;
export const skipped = ranges => '跳过了' + ranges.map(([a, b]) => `${a}到${b}`).join('、');
export const diaryClock = (h, m) => clock(h, m);

export const ITEM_NAMES = { sock: '袜子', remote: '遥控器', shoe: '鞋', cushion: '靠垫', ball: '球', parcel: '包裹', tp: '卫生纸',
  sandwich: '三明治', food: '吃的', tug: '拔河绳', box: '箱子', plant: '盆栽', squeaky: '吱吱叫的玩具', dogball: '球', ring: '套环',
  tennis: '网球', bone: '骨头', glove: '手套', oldball: '旧球' };
export const THING = '东西';
export const held = noun => `Peanut叼着你的${noun}`;
export const TRICKS = { shake: '握手', spin: '转圈', dead: '装死', five: '击掌' };
export const practise = t => `练习${t}`;
export const showMe = t => `来个${t}`;
export const learned = t => `学会了${t}`;

const HIS = { you: '你的', victor: '他的', emily: '她的' };
export const stashThing = (w, who) => (w === 'sock' ? '袜子' : w === 'remote' ? '遥控器' : (HIS[who] || '{his}') + '鞋');
export const behindCouch = list => `沙发后面：${list}。`;

export const PUZZLE_BADGE = '喂食器还没放好就把鼻子伸了进去';
export const wants = (n, of) => `如愿以偿${times(n)}`;
const MOOD = { happy: '开开心心地过完了这一天 😊', cross: '气呼呼地过完了这一天 😤', fine: '平平常常地过完了这一天 🙂' };
export const mood = (owner, how) => owner + MOOD[how];
export const moments = (n, of, names = []) => `特别时刻：${of}个里碰上了${n}个` + (names.length ? '（' + names.join('、') + '）' : '');
export const chaos = k => [k.stolen > 0 ? `偷了${k.stolen}样` : '', k.wrecked > 0 ? `毁了${k.wrecked}样` : '', k.chased > 0 ? `追了${k.chased}回` : '',
  k.mess > 0 ? `留下${k.mess}处乱摊子` : ''].filter(Boolean).join('，');
export const stash = words => `她藏的东西：${words.join('、')}。`;

const ERRANDS = { computer: '在电脑前', tv: '在沙发上看电视', front: '在前院浇水', coffee: '在煮咖啡', shower: '在洗澡', washer: '在洗衣服',
  treats: '在往零食袋里装零食', meeting: '在开会', call: '在开电话会', lunch: '在吃午饭', phone: '在打电话', loo: '在上厕所',
  binUp: '在收拾垃圾桶', window: '在窗边往外看', tpUp: '在卷卫生纸', hunt: '在找鞋',
  garden: '在给花园浇水' };
const TO = { mulch: '去树皮堆', grass: '去草地', dog: '去找只狗打个照面', kid: '去游乐场' };
const PARK = { mulch: '在树皮堆那儿', grass: '在草地上', dog: '在那只狗旁边', kid: '在小孩旁边' };
export function ownerLine(n, d, s, up, bell, end) {
  const left = s >= 0 ? `，还有${s}秒` : '';
  switch (d.what) {
    case 'bed': return `${n}：在床上，${up}起床`;
    case 'letIn': return `${n}：起来了，过来给你开门`;
    case 'coffee': return `${n}：先喝咖啡，再拿牵绳`;
    case 'grab': return `${n}：去拿牵绳`;
    case 'clip': return s > 0 ? `${n}：${s}秒后给你扣上牵绳` : `${n}：拿着牵绳追你`;
    case 'out': return s > 0 ? `${n}：${s}秒后出门` : `${n}：出门了`;
    case 'walk': return `${n}：去公园`;
    case 'gap': return `${n}：等车少点`;
    case 'chase': return `${n}：在追你！`;
    case 'mulch': case 'grass': case 'dog': case 'kid': return s >= 0 ? `${n}：${PARK[d.what]}，${s}秒后接着走` : `${n}：${TO[d.what]}`;
    case 'homeSoon': return `${Math.max(0, s)}秒后回家`;
    case 'homeward': return `${n}：往家走`;
    case 'oof': return `${n}：哎哟！`;
    case 'lying': return `${n}：躺下了${left}`;
    case 'calm': return `${n}：在哄你冷静下来`;
    case 'visitor': return `${n}：去门口接${d.who || '客人'}`;
    case 'withGuest': return `${n}：在陪${d.who || '客人'}`;
    case 'unclip': return `${n}：进屋解开牵绳`;
    case 'fetch': return `${n}：想把东西要回来`;
    case 'stop': return `${n}：过来拦你`;
    case 'stare': return `${n}：盯着你`;
    case 'putOut': return `${n}：把你赶到外面`;
    case 'cleanUp': return `${n}：在收拾`;
    case 'breakfast': return `${n}：早饭时间`;
    case 'hose': return `${n}：拿水管冲你`;
    case 'hoseGet': return `${n}：去拿水管`;
    case 'doorbell': return `${bell}门铃会响`;
    case 'evening': return `${n}：准备歇了，${end}一天结束`;
    case '': return '';
  }
  return ERRANDS[d.what] ? `${n}：${ERRANDS[d.what]}${left}` : '';
}

const WHERE = { rug: '在地毯上', indoors: '在屋里', sand: '在游乐场的沙坑里', footpath: '在人行道上', road: '在马路边',
  verge: '在邻居家门前的草坪上', play: '在游乐场边上' };
export function funnyLine(score, owner, spot) {
  const m = score.dragged, t = score.treats, r = score.rips, sh = score.shoes || 0, h = score.holes || 0, c = score.chaos;
  const p = [m >= 1 ? `拖着${owner}走了${m}米。` : `几乎没拖动${owner}。`];
  if (t > 0) p.push(`从${owner}那儿骗到了${t}块零食。`);
  if (sh > 0) p.push(`吃了${sh}只鞋。`);
  if (c && c.shredded > 0) p.push(c.shredded === 1 ? '撕烂了一个靠垫。' : `撕烂了${c.shredded}个靠垫。`);
  if (c && c.boxed > 0) p.push(c.boxed === 1 ? '把包裹箱撕烂了。' : `把包裹箱撕了${times(c.boxed)}。`);
  if (c && c.buried > 0) p.push(c.buried === 1 ? '把证据埋了。' : `埋了${c.buried}样东西。`);
  if (c && c.dodged > 0) p.push(`躲过了${times(c.dodged)}睡觉。`);
  if (h > 0 && !(c && c.buried >= h)) p.push(`挖了${h}个洞。`);
  if (r > 0) p.push(`抢了${times(r)}牵绳。`);
  if (spot) p.push(`${WHERE[spot.k]}${spot.kind === 'poo' ? '拉了便便' : '尿了尿'}。`);
  if (c && c.doona) p.push('把被子从床上拽了下来。');
  if (c && c.splashed) p.push('把水碗里的水全溅光了。');
  if (c && c.chased > 0) p.push(c.chased === 1 ? '追了一样东西，没抓到。' : `追了${c.chased}样东西，一样都没抓到。`);
  p.push('后悔：没有。');
  return p.join('');
}

const PLACE = { shelter: '凉亭', court: '球场', tap: '水龙头边', bench: '长椅那儿', gums: '远处的桉树下', loops: '环形步道' };
export const hasPlace = place => Object.hasOwn(PLACE, place);
export function walkLine(q, best, walk, owner) {
  const parts = [];
  if (q) parts.push(q.how === 'led' ? `带${owner}去了${PLACE[q.place]}` : `自己跑去了${PLACE[q.place]}`);
  if (best === 'dodges') parts.push(`让${owner}扑空了${walk.dodges}次`);
  else if (best === 'tricks') parts.push('又坐又打滚，换了几块饼干');
  else if (best === 'trick') parts.push('坐下换了块饼干');
  else if (best === 'read') parts.push(`读了${walk.read}条尿尿留言`);
  return parts.length ? parts.join('，') + '。' : null;
}

export const late = (session, n, missed) => `${session === 'meeting' ? '早会' : '电话会'}：${missed ? '错过了' : `迟到${n}分钟`}。`;
export const heel = n => `当了${n}分钟模范公民`;
export const fetch = m => `最远一次捡球：${m}米`;
export const tried = (n, of) => `家里${of}样东西试了${n}样`;
export const NAMED = { victor: 'Victor', emily: 'Emily' };
export function funniest(v) {
  if (v.cleared > 0) return v.cleared === 1 ? '公园被她清场了' : `公园被她清场了${times(v.cleared)}`;
  if (v.chases > 0) return v.chases === 1 ? '绕着公园追了一只狗' : `绕着公园追了${times(v.chases)}狗`;
  if (v.knocked >= 2) return `撞倒了${v.knocked}个人`;
  if (v.ripped >= 2) return `牵绳脱手了${v.ripped}次`;
  if (v.left > 0) return v.binned > 0 ? `捡了${v.binned}袋扔进垃圾桶，给邻居留了${v.left}坨` : `给邻居留了${v.left}坨`;
  if (v.most >= 2) return `扑了${v.who}${times(v.most)}${v.rolls > 0 ? `，打了${times(v.rolls)}滚` : ''}`;
  if (v.rolls >= 3) return `打了${times(v.rolls)}滚。浑身都是草。`;
  if (v.escapes > 0) return `跑出去了${times(v.escapes)}`;
  if (v.accidents > 0) return v.accidents === 1 ? '在屋里出了个小意外' : `在屋里出了${v.accidents}次小意外`;
  if (v.late) return `${v.bedLate}还没睡`;
  if (v.binned > 0) return `捡了${v.binned}袋扔进垃圾桶。模范公民。`;
  if (v.knocked === 1) return '把一个人撞了个四脚朝天';
  if (v.ripped === 1) return '牵绳脱手了一次';
  if (v.most === 1) return `扑了${v.who}一次`;
  if (v.rolls > 0) return `打了${times(v.rolls)}滚`;
  if (v.walks > 0) return v.walks === 1 ? '去了一趟公园' : `去了${v.walks}趟公园`;
  return '';
}
