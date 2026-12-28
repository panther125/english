import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { nce1Units } from './data/nce1.mjs';
import { nce2Units } from './data/nce2.mjs';
import { nce3Units } from './data/nce3.mjs';
import { nce4Units } from './data/nce4.mjs';
import { academicLessons, cet4Lessons, cet6Lessons } from './data/cet-academic.mjs';
import { literatureSpecs } from './data/literature.mjs';
import { movieExtraSentences, movieSceneTitles } from './data/movie.mjs';
import { practicalBase, practicalExtensions } from './data/practical.mjs';
import { readerBooks } from './data/reader-books.mjs';
import { themeWords } from './data/themes.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(__dirname, '..', 'src', 'assets');

function readJson(name) {
  return JSON.parse(readFileSync(join(assetsDir, name), 'utf8'));
}

function writeJson(name, value) {
  writeFileSync(join(assetsDir, name), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function flattenUnits(units) {
  return units.flatMap((unit) =>
    unit.lessons.map((lesson) => ({ ...lesson, unitTitle: unit.title }))
  );
}

function createChapters(courseId, chunks, description) {
  const chapters = [];
  let wordStart = 0;
  chunks.forEach((chunk, index) => {
    const words = chunk.words;
    chapters.push({
      id: `${courseId}-chapter-${String(index + 1).padStart(2, '0')}`,
      title: chunk.title,
      description: chunk.description || description,
      order: index + 1,
      wordStart,
      wordCount: words.length,
    });
    wordStart += words.length;
  });
  return chapters;
}

const PROPER_STARTS = new Set([
  'I', 'China', 'America', 'Britain', 'Canada', 'Australia', 'France', 'Germany',
  'Japan', 'Korea', 'India', 'Italy', 'Spain', 'Russia', 'Brazil', 'Mexico',
  'Egypt', 'Thailand', 'Singapore', 'Greece', 'Ireland', 'London', 'Oxford',
  'Paris', 'Rome', 'Dorothy', 'Gatsby', 'Jane', 'Alice', 'Elizabeth', 'Darcy',
  'Santiago', 'Nick', 'Mary', 'Tom', 'Daisy', 'Lin', 'Anna', 'Richard', 'Tony',
  'Phil', 'Jay', 'Lily', 'Andy', 'Pemberley', 'Lowood', 'Modern', 'Lady',
  'Catherine', 'Dr', 'Mr', 'Mrs', 'Ms',
]);

const IMPERATIVE_STARTS = new Set(`
  add allow analyze answer apply arrange ask avoid be begin book breathe bring
  build buy calculate call cancel carry change check choose circle cite clean
  click close collect come compare complete concentrate confirm consider contact
  continue contrast cook copy cut decide define describe discuss do download
  draft draw drink drive eat edit enjoy enter examine exercise explain explore
  fill find finish focus follow forget gather get give go heat help hold hurry
  identify imagine improve install invite join keep label leave lend let listen
  locate lock look make manage mark match measure meet mind mix move name note
  notice number open order organize outline paraphrase pass pay pick place plan
  play pour practice prepare press print protect pull push put quantify quote
  read record recycle reduce remember remind repeat reply reserve respond return
  reuse review revise run save say search select send serve set share shut sign
  sing sit speak spell spend start state stay stop store stretch study submit suggest
  summarize support switch take talk tell test thank think touch translate try
  turn type underline upload use visit wait walk wash watch wear write
`.trim().split(/\s+/));

const EXPRESSION_START_RE =
  /^(?:hello|hi|hey|goodbye|bye|good\s+(?:morning|afternoon|evening|night)|good\s+luck|see\s+you|thank\s+you|thanks|sorry|excuse\s+me|pardon\s+me|what\s+a|come\s+on|let\s+me|no\s*[,!.]|yes\s*[,!.]|yeah\s*[,!.]|okay\s*[,!.]|ok\s*[,!.]|well\s*[,!.]|here\s+is|here\s+are|here's)\b/i;

function lowerFirst(text) {
  const firstWord = text.match(/^[A-Za-z']+/)?.[0] || '';
  if (
    PROPER_STARTS.has(firstWord) ||
    PROPER_STARTS.has(firstWord.replace(/['’]s$/i, ''))
  ) {
    return text;
  }
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function stripEnd(text) {
  return text.trim().replace(/[.!?]+$/, '');
}

function stripZhEnd(text) {
  return text.trim().replace(/[。！？]+$/, '');
}

function clauseBody(text) {
  return lowerFirst(stripEnd(text));
}

function zhFrame(prefix, zh) {
  return `${prefix}${stripZhEnd(zh)}。`;
}

function claimZh(zh) {
  return `“${stripZhEnd(zh)}”这个说法`;
}

function stripQuestionLeadEn(text) {
  const cleaned = text
    .trim()
    .replace(/^(?:excuse me|sorry|pardon me)[,!]?\s+/i, '');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function stripQuestionLeadZh(text) {
  return text.trim().replace(/^(?:打扰一下|打扰了|不好意思|请问|劳驾)[，,]?\s*/, '');
}

function statementFrames(style) {
  if (style === 'advanced') {
    return [
      [(body) => `It is evident that ${clauseBody(body)}.`, (zh) => `显而易见，${stripZhEnd(zh)}。`],
      [(body) => `One might argue that ${clauseBody(body)}.`, (zh) => `有人可能会认为，${stripZhEnd(zh)}。`],
      [(body) => `It is important to recognize that ${clauseBody(body)}.`, (zh) => `重要的是要认识到，${stripZhEnd(zh)}。`],
      [(body) => `This suggests that ${clauseBody(body)}.`, (zh) => `这表明，${stripZhEnd(zh)}。`],
      [(body) => `It is worth considering that ${clauseBody(body)}.`, (zh) => `值得考虑的是，${stripZhEnd(zh)}。`],
      [(body) => `We can conclude that ${clauseBody(body)}.`, (zh) => `我们可以得出结论：${stripZhEnd(zh)}。`],
    ];
  }
  if (style === 'intermediate') {
    return [
      [(body) => `It seems that ${clauseBody(body)}.`, (zh) => `看起来，${stripZhEnd(zh)}。`],
      [(body) => `It is worth noting that ${clauseBody(body)}.`, (zh) => `值得注意的是，${stripZhEnd(zh)}。`],
      [(body) => `Do you agree that ${clauseBody(body)}?`, (zh) => `你同意${claimZh(zh)}吗？`],
      [(body) => `This shows that ${clauseBody(body)}.`, (zh) => `这表明，${stripZhEnd(zh)}。`],
      [(body) => `We should remember that ${clauseBody(body)}.`, (zh) => `我们应该记住，${stripZhEnd(zh)}。`],
      [(body) => `It is possible that ${clauseBody(body)}.`, (zh) => `有可能，${stripZhEnd(zh)}。`],
    ];
  }
  return [
    [(body) => `I think that ${clauseBody(body)}.`, (zh) => `我认为，${stripZhEnd(zh)}。`],
    [(body) => `Is it true that ${clauseBody(body)}?`, (zh) => `${claimZh(zh)}是真的吗？`],
    [(body) => `Do you agree that ${clauseBody(body)}?`, (zh) => `你同意${claimZh(zh)}吗？`],
    [(body) => `It is clear that ${clauseBody(body)}.`, (zh) => `很明显，${stripZhEnd(zh)}。`],
    [(body) => `We can say that ${clauseBody(body)}.`, (zh) => `我们可以说，${stripZhEnd(zh)}。`],
    [(body) => `I believe that ${clauseBody(body)}.`, (zh) => `我相信，${stripZhEnd(zh)}。`],
  ];
}

function firstPersonFrames(style) {
  if (style === 'advanced') {
    return [
      [(text) => `To state my position clearly, ${clauseBody(text)}.`, (zh) => zhFrame('明确地说，', zh)],
      [(text) => `I would phrase it this way: ${text}`, (zh) => zhFrame('我会这样说：', zh)],
      [(text) => `For the record, ${clauseBody(text)}.`, (zh) => zhFrame('准确地说，', zh)],
      [(text) => `In practical terms, ${clauseBody(text)}.`, (zh) => zhFrame('从实际情况看，', zh)],
    ];
  }
  if (style === 'intermediate') {
    return [
      [(text) => `As I was saying, ${clauseBody(text)}.`, (zh) => zhFrame('正如我刚才所说，', zh)],
      [(text) => `To put it more clearly, ${clauseBody(text)}.`, (zh) => zhFrame('更清楚地说，', zh)],
      [(text) => `In my experience, ${clauseBody(text)}.`, (zh) => zhFrame('以我的经验，', zh)],
      [(text) => `What I mean is this: ${text}`, (zh) => zhFrame('我的意思是：', zh)],
    ];
  }
  return [
    [(text) => `To be clear, ${clauseBody(text)}.`, (zh) => zhFrame('准确地说，', zh)],
    [(text) => `Let me put it this way: ${text}`, (zh) => zhFrame('让我这样说：', zh)],
    [(text) => `I would put it this way: ${text}`, (zh) => zhFrame('我会这样说：', zh)],
    [(text) => `For my part, ${clauseBody(text)}.`, (zh) => zhFrame('就我而言，', zh)],
  ];
}

function secondPersonFrames(style) {
  if (style === 'advanced') {
    return [
      [(text) => `It is evident that ${clauseBody(text)}.`, (zh) => `显而易见，${stripZhEnd(zh)}。`],
      [(text) => `It is worth recognizing that ${clauseBody(text)}.`, (zh) => `值得认识到，${stripZhEnd(zh)}。`],
      [(text) => `In practical terms, ${clauseBody(text)}.`, (zh) => `从实际情况看，${stripZhEnd(zh)}。`],
      [(text) => `To be clear, ${clauseBody(text)}.`, (zh) => `准确地说，${stripZhEnd(zh)}。`],
    ];
  }
  if (style === 'intermediate') {
    return [
      [(text) => `I think that ${clauseBody(text)}.`, (zh) => `我认为，${stripZhEnd(zh)}。`],
      [(text) => `It seems that ${clauseBody(text)}.`, (zh) => `看起来，${stripZhEnd(zh)}。`],
      [(text) => `In practice, ${clauseBody(text)}.`, (zh) => `在实际中，${stripZhEnd(zh)}。`],
      [(text) => `To be clear, ${clauseBody(text)}.`, (zh) => `准确地说，${stripZhEnd(zh)}。`],
    ];
  }
  return [
    [(text) => `I think that ${clauseBody(text)}.`, (zh) => `我认为，${stripZhEnd(zh)}。`],
    [(text) => `It is clear that ${clauseBody(text)}.`, (zh) => `很明显，${stripZhEnd(zh)}。`],
    [(text) => `In practice, ${clauseBody(text)}.`, (zh) => `在实际中，${stripZhEnd(zh)}。`],
    [(text) => `To be clear, ${clauseBody(text)}.`, (zh) => `准确地说，${stripZhEnd(zh)}。`],
  ];
}

function questionFrames(style) {
  if (style === 'advanced') {
    return [
      [(question) => `One question remains: "${stripQuestionLeadEn(question)}"`, (zh) => `还有一个问题：“${stripQuestionLeadZh(zh)}”`],
      [(question) => `I would like to clarify this question: "${stripQuestionLeadEn(question)}"`, (zh) => `我想弄清这个问题：“${stripQuestionLeadZh(zh)}”`],
      [(question) => `It is worth examining this question: "${stripQuestionLeadEn(question)}"`, (zh) => `这个问题值得进一步思考：“${stripQuestionLeadZh(zh)}”`],
      [(question) => `Here is a question that deserves a precise answer: "${stripQuestionLeadEn(question)}"`, (zh) => `这里有一个需要准确回答的问题：“${stripQuestionLeadZh(zh)}”`],
    ];
  }
  if (style === 'intermediate') {
    return [
      [(question) => `Could you answer this question: "${stripQuestionLeadEn(question)}"`, (zh) => `你能回答这个问题吗：“${stripQuestionLeadZh(zh)}”`],
      [(question) => `Here is a question for you: "${stripQuestionLeadEn(question)}"`, (zh) => `这里有一个问题要问你：“${stripQuestionLeadZh(zh)}”`],
      [(question) => `I would like to know the answer: "${stripQuestionLeadEn(question)}"`, (zh) => `我想知道这个问题的答案：“${stripQuestionLeadZh(zh)}”`],
      [(question) => `Can you help me with this question: "${stripQuestionLeadEn(question)}"`, (zh) => `你能帮我看看这个问题吗：“${stripQuestionLeadZh(zh)}”`],
    ];
  }
  return [
    [(question) => `I have a question: "${stripQuestionLeadEn(question)}"`, (zh) => `我有个问题：“${stripQuestionLeadZh(zh)}”`],
    [(question) => `I would like to ask: "${stripQuestionLeadEn(question)}"`, (zh) => `我想问一下：“${stripQuestionLeadZh(zh)}”`],
    [(question) => `Let me ask: "${stripQuestionLeadEn(question)}"`, (zh) => `让我问一下：“${stripQuestionLeadZh(zh)}”`],
    [(question) => `Please answer this question: "${stripQuestionLeadEn(question)}"`, (zh) => `请回答这个问题：“${stripQuestionLeadZh(zh)}”`],
  ];
}

function expressionFrames(style) {
  if (style === 'advanced') {
    return [
      [(text) => `A more idiomatic way to put it is, "${text}"`, (zh) => `更地道的表达是：“${zh}”`],
      [(text) => `This expression works well in context: "${text}"`, (zh) => `这个表达很适合当前语境：“${zh}”`],
      [(text) => `For a more natural effect, you might say, "${text}"`, (zh) => `想让表达更自然，可以说：“${zh}”`],
      [(text) => `Notice how this line is delivered: "${text}"`, (zh) => `注意这句话的表达方式：“${zh}”`],
    ];
  }
  if (style === 'intermediate') {
    return [
      [(text) => `A natural way to express it is, "${text}"`, (zh) => `一种自然的表达是：“${zh}”`],
      [(text) => `You might hear people say, "${text}"`, (zh) => `你可能会听到有人说：“${zh}”`],
      [(text) => `Here is a useful expression: "${text}"`, (zh) => `这里有一个实用表达：“${zh}”`],
      [(text) => `Put it this way: "${text}"`, (zh) => `可以这样说：“${zh}”`],
    ];
  }
  return [
    [(text) => `You can say, "${text}"`, (zh) => `你可以这样说：“${zh}”`],
    [(text) => `A simple way to say it is, "${text}"`, (zh) => `一种简单的说法是：“${zh}”`],
    [(text) => `Try saying, "${text}"`, (zh) => `试着说：“${zh}”`],
    [(text) => `Let's read this expression: "${text}"`, (zh) => `我们来读一下这个表达：“${zh}”`],
  ];
}

function imperativeFrames(source, zh) {
  let body = stripEnd(source);
  const startsWithPlease = /^please[\s,!]+/i.test(body);
  if (startsWithPlease) body = body.replace(/^please[\s,!]+/i, '');
  const isNegative = /^(?:do not|don't)\s+/i.test(body);
  if (isNegative) body = body.replace(/^(?:do not|don't)\s+/i, '');
  const zhCore = stripZhEnd(zh).replace(/^请(?:你)?\s*/, '').trim();
  if (/^let's\s+/i.test(body)) {
    body = body.replace(/^let's\s+/i, '');
    return [
      [() => `Shall we ${lowerFirst(body)}?`, () => `这个建议如何：${stripZhEnd(zh)}？`],
      [() => `I suggest that we ${lowerFirst(body)}.`, () => `我建议：${stripZhEnd(zh)}。`],
    ];
  }
  if (/^let us\s+/i.test(body)) {
    body = body.replace(/^let us\s+/i, '');
    return [
      [() => `Shall we ${lowerFirst(body)}?`, () => `这个建议如何：${stripZhEnd(zh)}？`],
      [() => `I suggest that we ${lowerFirst(body)}.`, () => `我建议：${stripZhEnd(zh)}。`],
    ];
  }
  const firstFrame = startsWithPlease
    ? isNegative
      ? () => `Could you please not ${lowerFirst(body)}?`
      : () => `Could you please ${lowerFirst(body)}?`
    : isNegative
      ? () => `Please do not ${lowerFirst(body)}.`
      : () => `Please ${lowerFirst(body)}.`;
  const secondFrame = isNegative
    ? () => `It is important not to ${lowerFirst(body)}.`
    : () => `It is important to ${lowerFirst(body)}.`;
  const firstZh = startsWithPlease ? `你能${zhCore}吗？` : `请${zhCore}。`;
  const secondZh = isNegative
    ? `重要的是，${zhCore}。`
    : /^(?:要|一定|务必|必须)/.test(zhCore)
      ? `重要的是，${zhCore}。`
      : `重要的是要${zhCore}。`;
  return [
    [firstFrame, () => firstZh],
    [secondFrame, () => secondZh],
  ];
}

function hasMultipleSentences(source) {
  return /[.!?]\s+["“]?[A-Z0-9]/.test(source);
}

function isExpressionSentence(source) {
  if (source.includes('!') || source.includes('...')) return true;
  if (hasMultipleSentences(source)) return true;
  if (/;\s*(?:let us|let's|please|do not|don't)\b/i.test(source)) return true;
  return EXPRESSION_START_RE.test(source);
}

function isImperativeSentence(source) {
  const text = source.replace(/^["“]/, '').trim();
  if (
    /^(?:please\b|let us\b|let's\b|do not\b|don't\b|always\b|never\b)/i.test(text)
  ) {
    return true;
  }
  const firstWord = text.match(/^[A-Za-z]+/)?.[0].toLowerCase();
  return Boolean(firstWord && IMPERATIVE_STARTS.has(firstWord));
}

function subjectKind(source) {
  const text = source.replace(/^["“']/, '').trim();
  if (/^I(?=[\s'’,.!?]|$)/.test(text)) return 'first';
  if (/^We(?=[\s'’,.!?]|$)/.test(text)) return 'we';
  if (/^You(?=[\s'’,.!?]|$)/.test(text)) return 'you';
  return 'other';
}

function createPatternItems(item, style, seed, forceExpression = false) {
  const source = item.sentenceEn?.trim();
  if (!source) return [];
  const zh = item.sentenceZh || item.zh;
  const isQuestion = /\?$/.test(source);
  let frames;
  if (forceExpression) {
    frames = expressionFrames(style);
  } else if (isQuestion) {
    frames = questionFrames(style);
  } else if (isExpressionSentence(source)) {
    frames = expressionFrames(style);
  } else if (isImperativeSentence(source)) {
    frames = imperativeFrames(source, zh);
  } else if (/^That(?:['’]s)?\b/.test(source)) {
    frames = expressionFrames(style);
  } else {
    const subject = subjectKind(source);
    frames =
      subject === 'first'
        ? firstPersonFrames(style)
        : subject === 'you'
          ? secondPersonFrames(style)
          : statementFrames(style);
  }
  const first = seed % frames.length;
  const result = [];
  for (let offset = 0; offset < 2 && offset < frames.length; offset += 1) {
    const [buildEnglish, buildChinese] = frames[(first + offset) % frames.length];
    result.push({
      en: buildEnglish(source),
      zh: buildChinese(zh),
    });
  }
  return result;
}

function buildLessonCourse(course, lessons, description, style = 'intermediate') {
  const words = [];
  const chapters = [];
  lessons.forEach((lesson, index) => {
    const wordStart = words.length;
    const lessonWords = [];
    lesson.items.forEach((item, itemIndex) => {
      lessonWords.push(item);
      lessonWords.push(...createPatternItems(item, style, index * 2 + itemIndex));
    });
    words.push(...lessonWords);
    chapters.push({
      id: `${course.id}-lesson-${String(index + 1).padStart(3, '0')}`,
      title: lesson.title,
      description: lesson.unitTitle
        ? `${lesson.unitTitle} · ${lesson.description}`
        : lesson.description,
      order: index + 1,
      wordStart,
      wordCount: lessonWords.length,
    });
  });
  return {
    ...course,
    words,
    chapters,
    description,
  };
}

function buildMovieCourse(course, glossarySource) {
  const hasSceneRecords = course.words.some((word) => word.sceneTitle);
  const records = (hasSceneRecords
    ? course.words.filter((word) => word.sceneTitle).map((word) => ({ en: word.en, zh: word.zh }))
    : course.words.map((word) =>
        word.sentenceEn
          ? { en: word.sentenceEn, zh: word.sentenceZh || word.zh }
          : { en: word.en, zh: word.zh }
      ))
    .filter((word) => word.en)
    .slice(0, 8);
  const extras = (movieExtraSentences[course.id] || []).map(([en, zh]) => ({ en, zh }));
  const allRecords = [...records, ...extras].slice(0, 10);
  /** @type {Record<string, string>} */
  const glossary = {};
  for (const record of allRecords) {
    const tokens = record.en.match(/[A-Za-z']+/g) || [];
    for (const token of tokens) {
      const key = token.toLowerCase();
      const zh = glossarySource.get(key);
      if (zh && !glossary[key]) glossary[key] = zh;
    }
  }
  const words = [];
  allRecords.forEach((record, index) => {
    const base = {
      ...record,
      sceneTitle: movieSceneTitles[index] || `片段 ${index + 1}`,
    };
    words.push(base);
    words.push(
      ...createPatternItems(
        { ...base, sentenceEn: base.en, sentenceZh: base.zh },
        'intermediate',
        index,
        true
      ).slice(0, 1)
    );
  });
  const chunks = [];
  for (let index = 0; index < words.length; index += 10) {
    const chunkWords = words.slice(index, index + 10);
    chunks.push({
      words: chunkWords,
      title: `场景 ${Math.floor(index / 10) + 1}`,
      description: '先观看对应片段，再根据中文提示逐词写出英文整句。',
    });
  }
  return {
    ...course,
    words,
    chapters: createChapters(course.id, chunks, '先看片段，再完成整句听写。'),
    glossary,
    videoUrl: '',
    videoCredit: '影视片段需自行配置；可在播放器中加载本地视频或使用开放授权演示片段。',
  };
}

function buildThemeCourse(course) {
  const curated = (themeWords[course.id] || []).map(([en, zh]) => ({ en, zh }));
  const existing = course.words || [];
  const merged = [...curated];
  const seen = new Set(merged.map((word) => word.en.toLowerCase()));
  for (const word of existing) {
    const key = word.en.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(word);
    }
  }
  const chunks = [];
  const chunkSize = merged.length <= 20 ? 10 : Math.ceil(merged.length / 2);
  for (let index = 0; index < merged.length; index += chunkSize) {
    chunks.push({
      words: merged.slice(index, index + chunkSize),
      title: `主题词汇 ${Math.floor(index / chunkSize) + 1}`,
      description: '按主题成组学习高频词汇，反复听读并检查拼写。',
    });
  }
  return {
    ...course,
    words: merged,
    chapters: createChapters(course.id, chunks, '按主题成组学习高频词汇。'),
  };
}

const HIGH_FREQUENCY_COURSE_ID = 'high-frequency-function-words';
const HIGH_FREQUENCY_TITLE = '高频功能词';

function isHighFrequencyChunk(course) {
  return course.id !== HIGH_FREQUENCY_COURSE_ID && /高频功能词/.test(course.title || '');
}

function mergeHighFrequencyCourses(courses) {
  const existing = courses.find((course) => course.id === HIGH_FREQUENCY_COURSE_ID);
  const chunks = courses.filter(isHighFrequencyChunk);
  if (!existing && chunks.length === 0) return courses;

  let merged = existing && existing.chapters?.length ? existing : null;
  if (!merged) {
    const words = [];
    const seen = new Set();
    const chapters = [];
    for (const chunk of chunks) {
      const wordStart = words.length;
      let kept = 0;
      for (const word of chunk.words) {
        const key = (word.en || '').trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        words.push(word);
        kept += 1;
      }
      if (kept === 0) continue;
      const category = chunk.category || HIGH_FREQUENCY_TITLE;
      const partMatch = (chunk.title || '').match(/P(\d+)\s*$/i);
      const part = partMatch ? Number(partMatch[1]) : chapters.length + 1;
      chapters.push({
        id: `${HIGH_FREQUENCY_COURSE_ID}-chapter-${String(chapters.length + 1).padStart(3, '0')}`,
        title: `${category} · 高频功能词 ${part}`,
        description: `${category}高频功能词第 ${part} 组，共 ${kept} 个词。`,
        order: chapters.length + 1,
        wordStart,
        wordCount: kept,
      });
    }
    if (words.length === 0) return courses;
    merged = {
      id: HIGH_FREQUENCY_COURSE_ID,
      category: HIGH_FREQUENCY_TITLE,
      title: HIGH_FREQUENCY_TITLE,
      words,
      chapters,
    };
  }

  const result = [];
  let inserted = false;
  for (const course of courses) {
    if (course.id === HIGH_FREQUENCY_COURSE_ID || isHighFrequencyChunk(course)) {
      if (!inserted) {
        result.push(merged);
        inserted = true;
      }
      continue;
    }
    result.push(course);
  }
  if (!inserted) result.push(merged);
  return result;
}

function mergeScenarioCourses(courses) {
  const rootTitle = (title) => title.replace(/\s*P\d+\s*$/i, '').trim();
  const groups = new Map();
  const preserved = [];
  for (const course of courses) {
    if (
      course.id === HIGH_FREQUENCY_COURSE_ID ||
      isHighFrequencyChunk(course) ||
      !/^(初中大纲|高中大纲|四级精选)$/.test(course.category || '')
    ) {
      preserved.push(course);
      continue;
    }
    const root = rootTitle(course.title || '');
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(course);
  }

  const merged = [];
  let sceneIndex = 0;
  for (const [root, chunks] of groups) {
    sceneIndex += 1;
    const words = [];
    const chapters = [];
    const seen = new Set();
    for (const chunk of chunks) {
      const wordStart = words.length;
      for (const word of chunk.words || []) {
        const key = (word.en || '').trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        words.push(word);
      }
      const kept = words.length - wordStart;
      if (kept === 0) continue;
      const partMatch = (chunk.title || '').match(/P(\d+)\s*$/i);
      const partLabel = partMatch ? ` · 第 ${partMatch[1]} 部分` : '';
      chapters.push({
        id: `scenario-scene-${String(sceneIndex).padStart(2, '0')}-chapter-${String(
          chapters.length + 1
        ).padStart(2, '0')}`,
        title: `${chunk.category}${partLabel}`,
        description: `${chunk.category}${partLabel ? `第 ${partMatch[1]} 部分` : ''}场景词汇，共 ${kept} 个词。`,
        order: chapters.length + 1,
        wordStart,
        wordCount: kept,
      });
    }
    if (words.length === 0) continue;
    merged.push({
      id: `scenario-scene-${String(sceneIndex).padStart(2, '0')}`,
      category: '场景单词',
      title: root,
      description: `按学习阶段与部分分章，合并展示「${root}」场景词汇。`,
      words,
      chapters,
    });
  }
  return [...merged, ...preserved];
}

function buildDictationCourses(courses, extras) {
  if (courses.some((course) => course.id.startsWith('scenario-scene-'))) {
    return courses;
  }
  const baseCourses = courses.map((course) => {
    const merged = [...course.words];
    const seen = new Set(merged.map((word) => word.en.toLowerCase()));
    for (const word of extras[course.id] || []) {
      const key = word.en.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(word);
      }
    }
    return { ...course, words: merged };
  });

  const rootTitle = (title) => title.replace(/\s*P\d+\s*$/i, '').trim();
  const filledCourses = baseCourses.map((course) => {
    if (course.words.length >= 20) return course;
    const words = [...course.words];
    const seen = new Set(words.map((word) => word.en.toLowerCase()));
    const root = rootTitle(course.title);
    const siblings = baseCourses
      .filter((item) => item.id !== course.id && rootTitle(item.title) === root)
      .flatMap((item) => item.words);
    const fallback = baseCourses.flatMap((item) => item.words);
    for (const candidate of [...siblings, ...fallback]) {
      if (words.length >= 20) break;
      const key = candidate.en.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        words.push(candidate);
      }
    }
    return { ...course, words };
  });

  return mergeHighFrequencyCourses(mergeScenarioCourses(filledCourses));
}

function collectGlossary(...courseSets) {
  const glossary = new Map();
  const common = {
    i: '我', you: '你', he: '他', she: '她', it: '它', we: '我们', they: '他们',
    me: '我', him: '他', her: '她', us: '我们', them: '他们',
    this: '这个', that: '那个', these: '这些', those: '那些', is: '是', are: '是',
    was: '是', were: '是', have: '有', has: '有', had: '有', do: '做', does: '做',
    did: '做', will: '将', would: '会', can: '能', could: '能', should: '应该',
    may: '可能', might: '可能', must: '必须', a: '一个', an: '一个', the: '这',
    to: '到', of: '的', in: '在……里', on: '在……上', at: '在', and: '和',
    but: '但是', or: '或者', so: '所以', because: '因为', if: '如果', when: '当……时',
    while: '当……时', for: '为了', from: '来自', with: '和', about: '关于',
    not: '不', no: '不', yes: '是的', very: '非常', just: '刚刚', now: '现在',
    then: '然后', here: '这里', there: '那里', what: '什么', who: '谁', where: '哪里',
    why: '为什么', how: '如何',
  };
  for (const [word, zh] of Object.entries(common)) {
    glossary.set(word, zh);
  }
  for (const courses of courseSets) {
    for (const course of courses) {
      for (const word of course.words || []) {
        if (!word.en || !word.zh || /\s/.test(word.en)) continue;
        const key = word.en.toLowerCase();
        if (glossary.has(key)) continue;
        const meanings = word.zh
          .split(/[;；]/)
          .map((meaning) => meaning.trim())
          .filter(Boolean)
          .sort((left, right) => left.length - right.length);
        if (meanings[0]) glossary.set(key, meanings[0]);
      }
    }
  }
  return glossary;
}

const bookCourses = readJson('book_courses.json');
const extraCourses = readJson('extra_courses.json');
const movieCourses = readJson('movie_courses.json');
const themeCourses = readJson('courses.json');
const dictationCourses = readJson('dictation_courses.json');
const dictationExtras = readJson('dictation_extras.json');

const glossarySource = collectGlossary(
  bookCourses,
  extraCourses,
  movieCourses,
  themeCourses,
  dictationCourses
);

const bookSpecs = {
  'nce-1-basic': { lessons: flattenUnits(nce1Units), style: 'basic' },
  'nce-2-practice': { lessons: flattenUnits(nce2Units), style: 'intermediate' },
  'nce-3-skills': { lessons: flattenUnits(nce3Units), style: 'advanced' },
  'nce-4-fluency': { lessons: flattenUnits(nce4Units), style: 'advanced' },
  'cet4-core': { lessons: cet4Lessons, style: 'intermediate' },
  'cet6-core': { lessons: cet6Lessons, style: 'advanced' },
  'academic-english': { lessons: academicLessons, style: 'advanced' },
};

const nextBookCourses = bookCourses.map((course) => {
  const spec = bookSpecs[course.id];
  if (spec) return buildLessonCourse(course, spec.lessons, undefined, spec.style);
  const literature = literatureSpecs[course.id];
  if (literature) return buildLessonCourse(course, literature, undefined, 'intermediate');
  return course;
});

const nextExtraCourses = extraCourses.map((course) =>
  buildLessonCourse(
    course,
    [...(practicalBase[course.id] || []), ...(practicalExtensions[course.id] || [])],
    undefined,
    'basic'
  )
);

const nextMovieCourses = movieCourses.map((course) =>
  buildMovieCourse(course, glossarySource)
);

const nextThemeCourses = themeCourses.map((course) => buildThemeCourse(course));
const nextDictationCourses = buildDictationCourses(dictationCourses, dictationExtras);
function toReaderParagraphs(chapter) {
  if (Array.isArray(chapter.paragraphs)) {
    return chapter.paragraphs.map(([en, zh]) => ({ en, zh }));
  }
  const pairs = chapter.pairs || [];
  const paragraphs = [];
  for (let index = 0; index < pairs.length; index += 3) {
    const chunk = pairs.slice(index, index + 3);
    paragraphs.push({
      en: chunk.map(([en]) => en).join(' '),
      zh: chunk.map(([, zh]) => zh).join(''),
    });
  }
  return paragraphs;
}

const nextReaderBooks = readerBooks.map((book) => ({
  id: book.id,
  title: book.title,
  titleZh: book.titleZh,
  author: book.author,
  level: book.level,
  description: book.description,
  chapters: book.chapters.map((chapter, index) => ({
    id: chapter.id,
    title: chapter.title,
    titleZh: chapter.titleZh,
    order: index + 1,
    paragraphs: toReaderParagraphs(chapter),
  })),
}));

writeJson('book_courses.json', nextBookCourses);
writeJson('extra_courses.json', nextExtraCourses);
writeJson('movie_courses.json', nextMovieCourses);
writeJson('courses.json', nextThemeCourses);
writeJson('dictation_courses.json', nextDictationCourses);
writeJson('reader_books.json', nextReaderBooks);
writeJson('course_extras.json', {});
writeJson('university_extras.json', {});
writeJson('dictation_extras.json', {});

const summary = [
  ['book', nextBookCourses],
  ['practical', nextExtraCourses],
  ['movie', nextMovieCourses],
  ['theme', nextThemeCourses],
  ['dictation', nextDictationCourses],
  ['reader', nextReaderBooks.map((book) => ({ words: book.chapters.flatMap((chapter) => chapter.paragraphs), chapters: book.chapters }))],
].map(([name, courses]) => {
  const items = courses.reduce((sum, course) => sum + course.words.length, 0);
  const chapters = courses.reduce((sum, course) => sum + (course.chapters?.length || 0), 0);
  return `${name}: ${courses.length} courses, ${items} raw items, ${chapters} chapters`;
});

console.log(summary.join('\n'));
