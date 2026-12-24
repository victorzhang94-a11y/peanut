export const VERBS = {
  water: '浇水', weeds: '拔草', leaves: '扫落叶', washing: '晾衣服', bowl: '给碗加水', skim: '捞叶子', chewed: '扫干净', mud: '拖地',
  parkTap: '给碗加水', binsOut: '推出垃圾桶', binsIn: '收回垃圾桶', spill: '扫干净', repot: '重新栽好', poo: null, washIn: '收衣服', tidy: '收拾一下',
};

export const BOWL_WORDS = ['拿起水碗', '去水槽接水', '放下水碗'];
export const BOWL_FIRST = '先把她的碗放下';

export const STEPS = {
  bowl: { words: BOWL_WORDS },
  washing: { words: ['拿洗衣篮', '晾衣服'] },
  washIn: { words: ['收衣服', '放下'] },
  mud: { words: ['拿拖把', '拖地', '冲干净', '放回去'] },
  chewed: { words: ['拿簸箕', '扫干净', '倒掉', '放回去'] },
  binsOut: { words: ['推出一个桶', '就放这儿', '推出另一个', '就放这儿'] },
  binsIn: { words: ['推回一个桶', '放回原处', '推回另一个', '放回原处'] },
};

export const HANDS_FIRST = { basket: '先把洗衣篮放下', mop: '先把拖把放好', pan: '先把簸箕放好', bins: '先把垃圾桶放下', lunch: '先把午饭吃完', coffee: '先把咖啡喝完' };
