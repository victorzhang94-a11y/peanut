import { TUNE } from '../tune.js?v=49f6089';

const A = TUNE.asPeanut;

export const TITLES = {
  bin: '垃圾桶翻车日', sock: '袜子风波', pot: '盆栽事件',
  trick: { five: '击掌之日', shake: '握手之日', spin: '转圈之日', dead: '她装死的那天' },
  sausages: '香肠劫案', vacuum: '与扫地机对峙',
  yard: '隔壁串门记', stash: '沙发收藏馆',
  gotOut: '院门没关的那天', parcelShred: '隔壁的包裹', power: '黑灯瞎火',
  soft: { bin: '倒垃圾日，风平浪静', wind: '呼呼刮风的一天', hot: '慢吞吞的大热天', grey: '安安静静的阴天' },
};
export const STORY = {
  binTipped: '检查了路边的大垃圾桶。查得很彻底。',
  sockBack: '从晾衣绳上偷了只袜子。{He}还想要回去。',
  sockCaught: '从晾衣绳上偷了只袜子。{He}抓到我了。费了老半天。',
  sockStashed: '从晾衣绳上偷了只袜子。现在归我收藏了。',
  sockBasketBack: '从刚洗好的衣服里叼了只袜子。{He}还想要回去。',
  sockBasketCaught: '从刚洗好的衣服里叼了只袜子。{He}抓到我了。费了老半天。',
  sockBasketStashed: '从刚洗好的衣服里叼了只袜子。现在归我收藏了。',
  potDug: '挖了露台上的盆栽。给它翻新了一下。',
  trick: '教会了{him}{trick}。{He}可骄傲了。',
  nearly: '差点教会{him}{trick}。{He}会开窍的。',
  yard: '去隔壁院子串了个门。草坪不错。',
  stashFound: '{He}发现了我藏在沙发后面的收藏。我再攒一批。',
  stashKept: '我在沙发后面的收藏：{list}。{He}完全不知道。',
  sausages: '找到了香肠。冰箱门开着，那就等于请我吃。',
  vacuum: '把扫地机按在沙发底下，一直等到{he}来。不用谢。',
  lunchStole: '{He}午饭掉了一小块。我抢先了。',
  lunchShare: '{he}做饭的时候我坐得很乖。工资是午饭。',
  lunchLeft: '{He}把午饭放在台面上就走了。那就是我的了。',
  couchGame: '{He}在沙发上打游戏。我帮忙了。',
  coffee: '今早在露台上喝咖啡。没人问我要不要。',
  doorHi: '在门口迎接{him}。每一次。',
  hose: '{He}拿水管冲我。最棒的一天。',
  nap: '在沙发上趴在{him}身上睡了一觉。枕头不错。',
  tiles: '躺在凉凉的瓷砖上。真是好瓷砖。',
  gotOut: '发现院门开着。看了看街上。最后还是回来了。',
  parcelShred: '帮隔壁拆了包裹。省得人家动手。',
  parcelKept: '隔壁的包裹到了。{He}不让我帮忙。',
  power: '停电了。我一直守在{him}身边，免得{he}害怕。',
  longWay: '带{him}绕了远路。跟我朋友打了个招呼。',
  lost: '把{his}{thing}挪了个地方。{He}最后找到了。',
  lazy: '和{him}一起躺在大树底下。树荫一流。',
  streetCat: '跟围墙上的一只猫对视。它先眨眼了。',
  bike: '差点抓到一辆自行车。',
  wake: '醒了。已经饿了。',
  fed: '早饭。几秒钟就没了。',
  walk: '遛{him}去了公园。{He}表现不错。',
  end: '睡觉。今天不错。', endUp: '还没睡。今天更不错。',
};
export const LOST_NAMES = { keys: '钥匙', sunglasses: '墨镜' };

export const MISCHIEF = {
  morning: ['哼唧到{him}起床', '跳上床打个招呼', `躲开牵绳${A.dodge}秒`],
  walk: ['冲篱笆那边的狗扑过去', `拖着{him}走${A.dragM}米`, '挣脱牵绳，比{him}先到公园'],
  park: ['在草坪上打滚', '把小孩撞倒', '够到长椅边的剩饭'],
  home: ['没听到“好了”就冲向饭碗', '趁{he}忙着，啃只鞋', '刨院子，把沙子带进屋'],
  visitor: ['抢先冲到门口', '把客人扑倒', '趁客人进门溜出去'],
};
export const PUZZLE = '喂食器还没放好就把鼻子伸进去';
export const BADGES = {
  morning: ['哼唧到{him}起了床', '在床上打了招呼', `躲了牵绳${A.dodge}秒`],
  walk: ['冲篱笆那边的狗扑了过去', `拖着{him}走了${A.dragM}米`, '挣脱牵绳，比{him}先到了公园'],
  park: ['在草坪上打了滚', '把小孩撞倒了', '吃到了长椅边的剩饭'],
  home: ['早饭抢跑', '趁{he}忙着啃了只鞋', '把沙子带得满屋都是'],
  visitor: ['第一个冲到门口', '把客人扑倒了', '趁客人进门溜了出去'],
};
export const POO_BADGES = { rug: '在地毯上留了份惊喜', sand: '在游乐场沙坑里拉了便便' };
export const MOMENT_NAMES = { treatJar: '零食罐', secondWalk: '第二次遛弯', onBed: '跳上床' };
export const CARD = { title: 'Peanut眼中的今天', chaos: '捣乱指数', badges: '惊喜', none: '今天没有惊喜', again: '再来一次' };
export const LINES = { won: '拔河赢了！', free: '喂！Peanut！', whine: '呜呜呜……', freePop: '自由了！', bark: '汪！', towed: '好好好。' };
export const HINTS = { breakfast: '去吃早饭', walk: 'Peanut想出去遛弯：带{him}出院门',
  cat: '去追猫', lap: '找个人的腿趴上去', bed: '跳上床',
  bin: '去翻垃圾桶', couch: '跳上沙发', toy: '去叼玩具',
  offComputer: '把{him}从电脑前叫走', hide: '找个地方躲起来' };
export const MISCHIEF_HINTS = { sock: '晾衣绳上那只袜子。它在看我。', bins: '倒垃圾日。寻宝日。', pot: '后院那盆花。里面肯定埋着什么。大概吧。',
  shoe: '{his}鞋。没人看着。', stash: '沙发后面。从来没人看沙发后面。', box: '门口台阶上有个大箱子。肯定是给我的。',
  free: '又是这根牵绳。咬住它，拔河赢了，我就自由了。', stayfree: '{he}追过来了。钻进灌木丛，等{he}放弃。',
  goalWake: '该散步了。{he}还在睡。', goalLead: '牵绳挂在钩子上。叼去给{Name}。', goalGive: '把牵绳交给{Name}。',
  goalAgain: '无聊了？把牵绳叼给{Name}。' };
export const CHAIN_HINTS = {
  chainBin: '{he}在忙着收拾垃圾桶。{his}吃的没人看着。', chainWindow: '{he}趴在窗边看个没完。沙发归我了。',
  chainFood: '{he}趴在窗边看个没完。{his}吃的没人看着。', chainTp: '{he}在忙着卷卫生纸。门口那个包裹归我了。',
  chainShoe: '{he}到处找那只鞋。狗粮桶开着呢！' };
export const OUT_HINTS = { dogDoor: '狗门开着呢。从那儿溜回去。' };
export const LOOP_ASKS = {
  ahead: { goalWake: '哼唧着叫醒{him}', goalLead: '去叼牵绳', goalGive: '把牵绳交给{Name}', goalAgain: '无聊了？去叼牵绳', free: '咬牵绳', stayfree: '快躲起来！',
    dogDoor: '从狗门钻回去', chainBin: '偷吃{his}的饭', chainFood: '偷吃{his}的饭', chainWindow: '跳上沙发',
    chainTp: '叼走包裹', chainShoe: '偷吃狗粮' },
  her: { breakfast: '去吃早饭', walk: '去散步', cat: '去追猫', lap: '爬到{his}腿上', bed: '跳上床',
    bin: '掀翻垃圾桶', couch: '跳上沙发', toy: '去拿玩具', offComputer: '把{him}从电脑前拉走', hide: '快躲起来！' },
  mischief: { sock: '偷{his}袜子', bins: '掀翻垃圾桶', pot: '刨花盆', shoe: '偷{his}鞋', stash: '藏起来', box: '叼走大箱子' },
  loop: { bin: '掀翻垃圾桶', cushion: '撕个靠垫', tp: '扯开卫生纸', doona: '把被子拽下来', basket: '掀翻洗衣篮',
    pot: '刨花盆', airer: '偷{his}袜子', shoe: '偷{his}鞋', remote: '偷遥控器', parkbin: '掀翻垃圾桶',
    cloth: '扯野餐布', ball: '抢球' },
  coach: { pHide: '快躲起来！' },
  urge: { wee: '去外面尿尿', poo: '去外面拉便便' } };
export const GLOATS = ['搞定。', '太简单了。', '宝刀未老。', '又一件杰作。', '下次还敢。', '完美。'];
export const GIVEAWAY = { sock: '你能先把衣服收进来吗？别让她看见那只袜子。', bins: '今天倒垃圾，别让她靠近垃圾桶。',
  pot: '别让她靠近后院那盆花。我觉得她一直在打它的主意。', shoe: '你能把鞋收起来吗？她今天又来劲了。' };
export const OWNER_LINES = { breakfast: '你喂过她了吗？她一副还没吃饭的样子。', grass: '哎，她又在吃草了。',
  roll: 'Peanut，你在哪儿打滚了？臭死了。', couch: '哎呀，她把沙发弄得全是泥。',
  dinner: '看她坐得多乖。肯定是想要什么。', bed: '谁让她上床的？好吧，就五分钟。', pool: '下水吧，Peanut！不要？那好吧。',
  stash: '哦，原来我的鞋跑这儿来了。' };
export const SAY = { wait: '等等……', ok: '好了！', feeder: '等等……快好了……', took: '喂！给我', off: '别刨了，出来',
  give: 'Peanut！叼回来！', swap: '拿零食跟你换',
  sigh: 'Peanut……', big: 'Peanut！！', bigChew: 'Peanut！！我的{thing}！', fine: '行吧。归你了。', got: '抓到你了。',
  no: 'Peanut！不行！', ugh: '唉。Peanut！', notInside: '咦！Peanut，不许在屋里！',
  ow: '哎哟！',
  where: { toast: '我的吐司呢？', sandwich: '我的三明治呢？' },
  come: 'Peanut！过来！', friendly: '不好意思！她不咬人！', sorry: '不好意思！', leadOk: '好啦好啦！走，散步去！',
  chain: { bin: '垃圾撒了一地。好极了。', window: '怎么了？外面有谁？', tp: '怎么又是卫生纸。', shoe: '我另一只鞋呢？' },
  take: { bin: '……等等。我吃的呢？', window: '……外面什么也没有。等等，我错过了什么？', tp: '……等等。那个包裹哪儿去了？', shoe: '……还有，谁动了狗粮？' },
  notMe: '不是给我啦！拿去给{Name}。',
  sayHi: '去吧，去打个招呼。',
  walkOk: '好吧好吧，散步去！', walkAfter: { meeting: '等我开完会！', call: '等我打完电话！' }, justWent: '我们刚去过了！',
  enough: '今天散步散够了！',
  react: { take: '……等等。刚才那是什么？', hands: 'Peanut！！', groan: '唉。Peanut。' },
  air: '哎！好滑！',
  goodSit: '真乖！',
  notLap: 'Peanut，现在不行。' };

export const STASH_WORDS = { sock: ['一只袜子', '两只袜子'], shoe: ['{his}一只鞋', '{his}两只鞋'], cushion: ['一个靠垫', '两个靠垫'],
  remote: ['遥控器', '遥控器'], ball: ['小孩的球', '小孩的球'], parcel: ['包裹', '包裹'],
  plant: ['一盆花', '两盆花'], squeaky: ['隔壁狗狗的吱吱玩具', '隔壁狗狗的几个吱吱玩具'], dogball: ['隔壁狗狗的球', '隔壁狗狗的几个球'],
  ring: ['隔壁狗狗的套环', '隔壁狗狗的几个套环'],
  tennis: ['一个网球', '两个网球'], bone: ['一根旧骨头', '两根旧骨头'], glove: ['一只手套', '两只手套'], oldball: ['一个旧球', '两个旧球'] };

export const PARK_LINE = { line: '公园里：{list}。', and: '，', flat: '撞倒了{n}个人', stolen: ['偷了{n}样东西', '偷了{n}样东西'], wrecked: '毁了{n}样东西', races: ['和别的狗赛跑了{n}次', '和别的狗赛跑了{n}次'],
  hide: '最久一次{at}躲了{n}秒', at: { shrub: '在灌木丛里', shelter: '在凉亭底下', gum: '在桉树后面' } };

export const THOUGHTS = {
  pen: ['那道栏杆，就是个摆设。'], bench: ['{he}说马上回来。我听到的是“随便吃”。'],
  parcel: ['纸箱。口感一流。五星好评。'], sock: ['是袜子先招惹我的。'],
  accused: ['我什么都没干。证人在撒谎。'], accident: ['屋里不就是加了个屋顶的外面嘛。'],
  rat: ['老鼠。跑得快。没礼貌。一星。'], secret: ['老骨头。年份不错。尾调带点泥土味。'], picnic: ['三明治。偷来的。不知怎么更香了。'],
  pockets: ['口袋。饼干、纸巾，还有饼干。四星。'], kid: ['小人类坐下了。现在我们是朋友了。'],
  visitor: ['招呼了客人。招呼得很周到。'], slipped: ['溜出来了。没人看见。从来没人看见。'], ripped: ['现在遛弯归我管。'],
  beat: ['比{him}先到。轻松。'], dodged: ['牵绳？没听说过。'],
  chase: ['追了那只白狗。也可能是它追我。反正我赢了。'],
  lead: ['把牵绳叼给{him}了。{he}懂我的意思。'],
  wee: ['给这条街的狗留了个言。', '签了名。到此一游。'],
  poo: ['好了。你来捡。说好的。', '给你留了点东西。袋子在你口袋里。', '别看。你每次都看。'],
  grass: ['草。脆脆的。三星。', '嗯，我最爱吃沙拉了。'],
  roll: ['找到一股好味道。蹭一身带回家。', '背痒。草帮我挠好了。'],
  meeting: ['{he}又在跟电脑说话了。电脑从来不回话。', '{he}静音了。我也是。暂时。'],
  call: ['{he}又换上那副正经腔调了。正好叫两声。', '{he}一打电话就转圈。到底谁才是狗。',
    '{he}在跟谁说话。是在说我吗。就是在说我。'],
  vacuum: ['那个圆家伙又来了。它吃面包屑。我的面包屑。'],
  couch: ['沙发。软。暖。有{him}的味道。五星。', '{he}说我占了{his}位置。哪儿都是我的位置。'],
  pool: ['人类是故意跳下去的。我永远搞不懂。', '我在桌子底下。谁也别想让我游泳。',
    '好大的水。哗啦哗啦。我在桌子底下。我没事。'],
  cat: ['我真的好讨厌那只猫。'],
  dogFriend: ['终于见到了。就是一直给我留言的那位。', '你好呀，新的好朋友！我好喜欢你的味道！'],
  lunchLeft: ['这是{he}给我做的。{he}只是还不知道。'],
  dinner: ['坐好了。坐得非常好。请上菜。', '好几个小时没吃了。好几分钟。好几个小时。'],
};

export const ROUTINE = {
  wake: ['起床。遛弯。马上。', '{he}还没起。舔一口就好了。', '早饭吃什么呢。是狗粮。永远是狗粮。还是好激动。'],
  nap: ['忙了一上午。冲两样东西叫过了。午睡。'],
  doorbell: ['门铃！大家冷静。我来处理。', '有人来了。是找我的。每次都是找我的。'],
  bed: ['充实的一天。冲着一堆东西叫了一通。被摸了好多次。十星。', '明天再来一遍。等不及了。'],
};

export const QUIET = ['好无聊。正在打沙发的主意。', '检查了我的玩具。都在。全都玩腻了。', '盯着{him}，直到发生点什么。'];

export const DIARY = {
  pen: [{ seen: '逃出来了。{He}看见了。值了。', unseen: '逃出来了。没人看见。' }],
  bench: ['吃了{his}吐司。{He}就在旁边。算是吧。'],
  parcel: ['来了个箱子。我拆了。拆得干干净净。'],
  'steal:sock': ['捡到一只袜子。现在是我的了。'], 'steal:shoe': ['借了{his}鞋。归还日期待定。'],
  'steal:remote': ['把遥控器藏了。电视停播。'], 'steal:plant': ['把隔壁的盆栽挪了。翻新了一下。'],
  'wreck:bin': ['翻了垃圾桶。做研究。'], 'wreck:wheelie': ['把大垃圾桶推倒了。又不是我的垃圾。'],
  'wreck:cushion': ['拆开一个靠垫。里面基本是棉花。'], 'wreck:tp': ['把卫生纸全扯开了。总得有人干。'],
  'chain:bin': ['弄翻了垃圾桶。{He}在收拾，我在吃。'], 'chain:window': ['冲着前面的窗户叫。{He}去看，我趁虚而入。'],
  'chain:tp': ['走廊铺满了卫生纸。{He}在卷，包裹归我了。'], 'chain:shoe': ['藏了{his}鞋。{He}到处找，我找到了狗粮。'],
  picnic: ['从野餐那儿拿了个三明治。人家多的是。'], pockets: ['查了{his}口袋。果然有饼干。'],
  kid: ['交了个小朋友。人家有饼干渣。'],
  slipped: [{ seen: '挣脱了牵绳。{He}发现了。过了好一会儿。', unseen: '挣脱了牵绳。没人发现。' }],
  ripped: ['从{him}手里抢了牵绳。现在我自己遛自己。'], beat: ['跟{him}比赛跑回家。赢了。{He}说{he}没在比。'],
  dodged: ['躲开了牵绳。两次。'], chase: ['追了一只狗。交了个朋友。也可能是仇人。'],
  lead: ['把牵绳叼给了{him}。'],
  'wreck:couch': ['给沙发重新装修了一下。'], 'steal:cushion': ['借了个靠垫。午睡用。'],
  'fence:together': ['跟隔壁的狗隔着篱笆躺了一会儿。聊得挺好。'],
  stash: ['往沙发后面放了点东西。别看。'],
  stared: ['被瞪了。我没先眨眼。'], gotAway: ['{He}追我。{He}放弃了。我跑得比{he}快。'],
  caughtOut: ['被抓了。我要上诉。'], nipped: ['咬了{his}裤腿。{He}跳了支小舞。'],
  'chase:birds': ['把喜鹊赶走了。不用谢。'], rat: ['追了只老鼠。老鼠一分，我也一分。'],
  secret: ['挖出一根老骨头。有年份的。'],
  'fence:chase': ['跟隔壁的狗沿着篱笆赛跑。我们赢了。'], 'fence:give': ['从篱笆底下塞过去一只袜子。它会喜欢的。'],
  visitor: ['跟客人打了招呼。全身都用上了。'],
  accident: {
    wee: [{ seen: '在地毯上尿了。{He}用了那种语气。', seenFloor: '在地板上尿了。{He}用了那种语气。', unseen: '在屋里尿了。{He}穿着{his}袜子踩到的。', lost: '在屋里尿了。还是个秘密。' }],
    poo: [{ seen: '在屋里拉了。{He}用了那种语气。', unseen: '在屋里拉了。{He}最后发现了。', lost: '在屋里拉了。{He}会发现的。迟早的事。' }],
  },
};
export const FILLERS = { wake: '醒了。已经饿了。', breakfast: '早饭。几秒钟就没了。', walk: '遛弯。把留言全看了。', bed: '睡了。不后悔。' };
