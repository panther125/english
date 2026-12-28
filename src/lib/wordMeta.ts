import type { WordItem } from '../types';

export type PosKey =
  | 'pronoun'
  | 'verb'
  | 'aux'
  | 'noun'
  | 'adj'
  | 'adv'
  | 'det'
  | 'prep'
  | 'conj'
  | 'num'
  | 'interj';

export const POS_LABEL: Record<PosKey, string> = {
  pronoun: '代词',
  verb: '动词',
  aux: '助词',
  noun: '名词',
  adj: '形容词',
  adv: '副词',
  det: '限定词',
  prep: '介词',
  conj: '连词',
  num: '数词',
  interj: '感叹词',
};

export const POS_COLOR: Record<PosKey, string> = {
  pronoun: '#f59e0b',
  verb: '#22c55e',
  aux: '#22c55e',
  noun: '#3b82f6',
  adj: '#a855f7',
  adv: '#eab308',
  det: '#14b8a6',
  prep: '#94a3b8',
  conj: '#f472b6',
  num: '#06b6d4',
  interj: '#fb7185',
};

/** 每个输入步骤（词块分组）使用的底色，对齐 julebu.co 练习页配色 */
export const STEP_COLORS = ['#2a4b80', '#0f5c5c', '#7a5b14', '#7f1d1d', '#4c1d95', '#1e3a5f'];

const PRONOUNS = new Set([
  'i', 'me', 'you', 'he', 'him', 'she', 'her', 'it', 'we', 'us', 'they', 'them',
  'my', 'mine', 'your', 'yours', 'his', 'hers', 'its', 'our', 'ours', 'their', 'theirs',
  'myself', 'yourself', 'himself', 'herself', 'itself', 'ourselves', 'themselves',
  'who', 'whom', 'whose', 'which', 'what', 'someone', 'somebody', 'something',
  'anyone', 'anybody', 'anything', 'everyone', 'everybody', 'everything',
  'nobody', 'nothing', 'one', 'ones',
]);

const AUX = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'do', 'does', 'did', 'done', 'doing',
  'have', 'has', 'had', 'having',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
]);

const DETERMINERS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those',
  'some', 'any', 'every', 'each', 'no', 'another', 'other', 'such',
  'much', 'many', 'few', 'little', 'several', 'all', 'both', 'either', 'neither',
]);

const PREPOSITIONS = new Set([
  'in', 'on', 'at', 'to', 'for', 'of', 'from', 'by', 'with', 'about', 'as', 'into',
  'over', 'under', 'between', 'through', 'during', 'before', 'after', 'without',
  'within', 'against', 'among', 'around', 'behind', 'beyond', 'near', 'upon',
  'across', 'along', 'despite', 'except', 'inside', 'outside', 'toward', 'towards',
  'until', 'since', 'than', 'off', 'out', 'up', 'down', 'like', 'per', 'via',
]);

const CONJUNCTIONS = new Set([
  'and', 'but', 'or', 'so', 'because', 'although', 'though', 'while', 'if',
  'unless', 'whether', 'when', 'where', 'once', 'till',
]);

const NUMBERS = new Set([
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty',
  'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'thousand', 'million',
  'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth',
  'ninth', 'tenth', 'half',
]);

const INTERJECTIONS = new Set([
  'oh', 'ah', 'wow', 'hey', 'hi', 'hello', 'yes', 'no', 'ok', 'okay', 'well',
  'please', 'thanks', 'sorry', 'bye',
]);

const ADVERBS = new Set([
  'very', 'too', 'really', 'just', 'always', 'never', 'often', 'sometimes',
  'usually', 'already', 'still', 'yet', 'quite', 'almost', 'also', 'now', 'then',
  'today', 'tomorrow', 'yesterday', 'here', 'there', 'again', 'ever', 'only',
  'even', 'fast', 'hard', 'together', 'soon', 'perhaps', 'maybe', 'actually',
  'probably', 'definitely', 'especially', 'finally', 'recently', 'suddenly',
  'quickly', 'slowly', 'carefully', 'easily', 'exactly', 'immediately', 'nearly',
  'occasionally', 'rarely', 'seldom', 'totally', 'completely', 'extremely',
  'absolutely', 'especially', 'instead', 'otherwise', 'therefore', 'however',
]);

const VERBS = new Set([
  'accept', 'add', 'agree', 'allow', 'answer', 'appear', 'ask', 'become', 'begin',
  'believe', 'borrow', 'break', 'bring', 'build', 'buy', 'call', 'carry', 'catch',
  'change', 'choose', 'clean', 'close', 'come', 'consider', 'continue', 'cook',
  'count', 'create', 'cut', 'dance', 'decide', 'describe', 'discover', 'drink',
  'drive', 'eat', 'enjoy', 'expect', 'explain', 'fall', 'feel', 'find', 'finish',
  'fly', 'follow', 'forget', 'get', 'give', 'go', 'grow', 'happen', 'hate',
  'hear', 'help', 'hold', 'hope', 'hurt', 'imagine', 'improve', 'include',
  'increase', 'invite', 'join', 'keep', 'know', 'laugh', 'learn', 'leave', 'lend',
  'let', 'lie', 'listen', 'live', 'look', 'lose', 'love', 'make', 'mean', 'meet',
  'move', 'need', 'notice', 'open', 'order', 'paint', 'pass', 'pay', 'play',
  'prepare', 'produce', 'promise', 'protect', 'pull', 'push', 'put', 'read',
  'receive', 'remember', 'repeat', 'reply', 'rest', 'return', 'ride', 'ring',
  'run', 'say', 'see', 'sell', 'send', 'share', 'shut', 'sing', 'sit', 'sleep',
  'smile', 'speak', 'spend', 'stand', 'start', 'stay', 'stop', 'study', 'succeed',
  'suggest', 'swim', 'take', 'talk', 'teach', 'tell', 'think', 'throw', 'travel',
  'try', 'turn', 'understand', 'use', 'visit', 'wait', 'walk', 'want', 'wash',
  'watch', 'wear', 'win', 'wish', 'work', 'worry', 'write', 'arrive', 'check',
  'choose', 'collect', 'compare', 'complain', 'connect', 'control', 'copy',
  'cross', 'cry', 'deal', 'depend', 'develop', 'die', 'discuss', 'divide',
  'draw', 'dream', 'drop', 'earn', 'encourage', 'enjoy', 'enter', 'examine',
  'exercise', 'exist', 'fail', 'fear', 'fill', 'fix', 'guess', 'hide', 'hit',
  'hope', 'hurry', 'introduce', 'invent', 'jump', 'kick', 'kill', 'knock',
  'land', 'last', 'lead', 'learn', 'lift', 'light', 'manage', 'matter', 'measure',
  'mention', 'mind', 'miss', 'mix', 'name', 'offer', 'own', 'pick', 'plan',
  'point', 'practice', 'praise', 'pray', 'prefer', 'present', 'press', 'prevent',
  'print', 'pull', 'punish', 'raise', 'reach', 'realize', 'record', 'refuse',
  'regret', 'relax', 'remain', 'remove', 'repair', 'replace', 'report', 'require',
  'rescue', 'respect', 'save', 'search', 'serve', 'settle', 'shake', 'show',
  'sign', 'smell', 'sound', 'spell', 'spread', 'steal', 'stick', 'strike',
  'support', 'suppose', 'surprise', 'taste', 'test', 'thank', 'touch', 'train',
  'translate', 'treat', 'trust', 'vote', 'wake', 'warn', 'weigh', 'wonder',
]);

const ADJECTIVES = new Set([
  'able', 'afraid', 'angry', 'bad', 'beautiful', 'big', 'black', 'blue', 'bored',
  'boring', 'bright', 'brown', 'busy', 'calm', 'careful', 'cheap', 'clean', 'clear',
  'clever', 'cold', 'comfortable', 'common', 'cool', 'correct', 'crazy', 'cute',
  'dangerous', 'dark', 'dear', 'deep', 'delicious', 'different', 'difficult', 'dirty',
  'dry', 'easy', 'empty', 'excited', 'exciting', 'expensive', 'famous', 'fantastic',
  'far', 'fast', 'fat', 'favorite', 'fine', 'foreign', 'free', 'fresh', 'friendly',
  'full', 'funny', 'good', 'great', 'green', 'happy', 'hard', 'healthy', 'heavy',
  'helpful', 'high', 'hot', 'hungry', 'important', 'interesting', 'kind', 'large',
  'late', 'lazy', 'light', 'little', 'long', 'lovely', 'low', 'lucky', 'modern',
  'nervous', 'new', 'nice', 'noisy', 'old', 'open', 'perfect', 'polite', 'poor',
  'popular', 'possible', 'proud', 'quick', 'quiet', 'rare', 'ready', 'real', 'red',
  'relaxed', 'rich', 'right', 'safe', 'sad', 'salty', 'serious', 'short', 'shy',
  'silly', 'similar', 'simple', 'single', 'slow', 'small', 'smart', 'soft', 'sorry',
  'special', 'strange', 'strong', 'stupid', 'successful', 'sweet', 'tall', 'terrible',
  'thick', 'thin', 'thirsty', 'tired', 'true', 'ugly', 'useful', 'warm', 'weak',
  'wet', 'white', 'wide', 'wonderful', 'worried', 'wrong', 'young', 'yellow',
  'ancient', 'annual', 'basic', 'brief', 'busy', 'central', 'certain', 'chief',
  'civil', 'classic', 'close', 'complex', 'constant', 'current', 'daily', 'direct',
  'double', 'eastern', 'economic', 'effective', 'efficient', 'electric', 'equal',
  'essential', 'extra', 'fair', 'false', 'final', 'financial', 'firm', 'formal',
  'frequent', 'front', 'future', 'general', 'global', 'golden', 'grand', 'guilty',
  'honest', 'huge', 'human', 'ideal', 'immediate', 'independent', 'individual',
  'industrial', 'initial', 'inner', 'intelligent', 'international', 'joint', 'key',
  'legal', 'level', 'local', 'logical', 'loose', 'main', 'major', 'medical',
  'mental', 'military', 'minor', 'moral', 'narrow', 'national', 'natural', 'negative',
  'normal', 'northern', 'obvious', 'official', 'ordinary', 'original', 'particular',
  'personal', 'physical', 'plain', 'plastic', 'political', 'positive', 'powerful',
  'practical', 'present', 'previous', 'primary', 'private', 'professional', 'proper',
  'public', 'pure', 'random', 'rapid', 'raw', 'regular', 'relative', 'relevant',
  'reliable', 'religious', 'remote', 'responsible', 'rough', 'round', 'royal',
  'rural', 'scientific', 'secret', 'senior', 'sensitive', 'separate', 'severe',
  'sharp', 'significant', 'silent', 'silly', 'smooth', 'social', 'solid', 'southern',
  'specific', 'standard', 'steady', 'straight', 'strict', 'sudden', 'suitable',
  'super', 'supreme', 'sure', 'technical', 'temporary', 'tight', 'tiny', 'total',
  'tough', 'traditional', 'typical', 'unique', 'universal', 'unusual', 'upper',
  'urban', 'usual', 'valuable', 'various', 'vast', 'violent', 'virtual', 'visible',
  'visual', 'vital', 'western', 'wild', 'wooden', 'worth',
]);

function stemCandidates(word: string): string[] {
  const out: string[] = [];
  if (word.endsWith('ies')) out.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('es')) out.push(word.slice(0, -2));
  if (word.endsWith('s')) out.push(word.slice(0, -1));
  if (word.endsWith('ied')) out.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('ed')) {
    out.push(word.slice(0, -2));
    out.push(word.slice(0, -1));
  }
  if (word.endsWith('ing')) {
    out.push(word.slice(0, -3));
    out.push(`${word.slice(0, -3)}e`);
  }
  return out.filter((item) => item.length > 1);
}

function normalize(word: string): string {
  return word.toLowerCase().replace(/[^a-z']/g, '');
}

/** 离线词性判断：闭类词表优先，其余按词表 + 词尾规则推断 */
export function getPos(raw: string): PosKey {
  const word = normalize(raw);
  if (!word) return 'noun';

  if (PRONOUNS.has(word)) return 'pronoun';
  if (AUX.has(word)) return 'aux';
  if (DETERMINERS.has(word)) return 'det';
  if (PREPOSITIONS.has(word)) return 'prep';
  if (CONJUNCTIONS.has(word)) return 'conj';
  if (NUMBERS.has(word)) return 'num';
  if (INTERJECTIONS.has(word)) return 'interj';
  if (ADVERBS.has(word)) return 'adv';
  if (VERBS.has(word)) return 'verb';
  if (ADJECTIVES.has(word)) return 'adj';

  for (const stem of stemCandidates(word)) {
    if (VERBS.has(stem)) return 'verb';
    if (ADJECTIVES.has(stem)) return 'adj';
  }

  if (word.length > 4 && word.endsWith('ly')) return 'adv';
  if (/(ous|ful|less|able|ible|ive|ic|al|ish|ent|ant)$/.test(word)) return 'adj';
  if (/(ing|ed)$/.test(word) && word.length > 4) return 'verb';

  return 'noun';
}

const ZH_DICT: Record<string, string> = {
  i: '我', you: '你', he: '他', she: '她', it: '它', we: '我们', they: '他们',
  me: '我', him: '他', them: '他们', us: '我们',
  my: '我的', your: '你的', his: '他的', her: '她的', its: '它的', our: '我们的', their: '他们的',
  this: '这个', that: '那个', these: '这些', those: '那些',
  am: '是', is: '是', are: '是', was: '是', were: '是', be: '是', been: '是',
  do: '做', does: '做', did: '做', done: '做',
  have: '有', has: '有', had: '有',
  can: '能', could: '能', will: '将', would: '将', shall: '将', should: '应该',
  may: '可以', might: '可能', must: '必须',
  a: '一个', an: '一个', the: '这', some: '一些', any: '任何', every: '每个', each: '每个',
  to: '去/到', in: '在…里', on: '在…上', at: '在', with: '和', about: '关于',
  for: '为了', of: '的', from: '来自', by: '被/由', as: '作为', into: '进入',
  and: '和', but: '但是', or: '或者', so: '所以', because: '因为', if: '如果', when: '当…时',
  very: '非常', too: '太', really: '真的', just: '只/刚刚', always: '总是',
  never: '从不', often: '经常', sometimes: '有时', usually: '通常', now: '现在',
  then: '然后', today: '今天', tomorrow: '明天', yesterday: '昨天',
  not: '不', no: '不', yes: '是的',
  what: '什么', who: '谁', where: '哪里', why: '为什么', how: '如何',
  before: '在…之前', after: '在…之后',
  like: '喜欢', eat: '吃', drink: '喝', play: '玩', go: '去', want: '想要',
  need: '需要', make: '制作', take: '拿取', see: '看见', look: '看', know: '知道',
  think: '认为', love: '爱', work: '工作', study: '学习', read: '读', write: '写',
  good: '好', bad: '坏', big: '大', small: '小', new: '新', old: '老', high: '高',
  low: '低', long: '长', short: '短', happy: '快乐', sad: '悲伤', angry: '生气',
  one: '一', two: '二', three: '三', four: '四', five: '五',
  time: '时间', day: '天', year: '年', people: '人们', way: '方式', thing: '事物',
  man: '男人', woman: '女人', boy: '男孩', girl: '女孩',
  morning: '早晨', afternoon: '下午', evening: '晚上', night: '夜晚',
  fresh: '新鲜的', apple: '苹果', apples: '苹果', exam: '考试', exams: '考试',
  nervous: '紧张', important: '重要的', veryimportant: '非常重要',
};

export interface WordInfo {
  zh: string;
  ipa: string;
}

/** 用课程自带词表构建离线词典（英文 → 中文 / 音标） */
export function buildLexicon(
  words: WordItem[],
  glossary: Record<string, string> = {}
): Map<string, WordInfo> {
  const lexicon = new Map<string, WordInfo>();
  for (const [word, zh] of Object.entries(glossary)) {
    const key = normalize(word);
    if (!key || lexicon.has(key)) continue;
    lexicon.set(key, { zh, ipa: '' });
  }
  for (const item of words) {
    const key = normalize(item.en);
    if (!key || lexicon.has(key)) continue;
    lexicon.set(key, { zh: item.zh.split(/[;；]/)[0].trim(), ipa: item.ipa ?? '' });
  }
  return lexicon;
}

export function lookupWord(lexicon: Map<string, WordInfo>, raw: string): WordInfo {
  const word = normalize(raw);
  const hit = lexicon.get(word);
  if (hit) return hit;

  for (const stem of stemCandidates(word)) {
    const stemHit = lexicon.get(stem);
    if (stemHit) return stemHit;
  }

  return { zh: ZH_DICT[word] ?? '', ipa: '' };
}
