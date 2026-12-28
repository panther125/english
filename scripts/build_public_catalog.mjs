import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');
const assetsDir = join(projectRoot, 'src', 'assets');
const catalogDir = join(projectRoot, 'public', 'catalog');
const coursesDir = join(catalogDir, 'courses');

function readJson(name) {
  return JSON.parse(readFileSync(join(assetsDir, name), 'utf8'));
}

const THEME_COURSES = readJson('courses.json');
const DICTATION_COURSES = readJson('dictation_courses.json');
const EXTRA_COURSES = readJson('extra_courses.json');
const BOOK_COURSES = readJson('book_courses.json');
const MOVIE_COURSES = readJson('movie_courses.json');
const EXAM_ESSAY_COURSES = readJson('exam_essay_courses.json');
const READER_BOOKS = readJson('reader_books.json');
const COURSE_EXTRAS = readJson('course_extras.json');
const DICTATION_EXTRAS = readJson('dictation_extras.json');
const UNIVERSITY_EXTRAS = readJson('university_extras.json');

function appendExtras(course, extras) {
  const extra = extras[course.id];
  if (!extra || extra.length === 0) return course;
  return { ...course, words: [...course.words, ...extra] };
}

function applyUniversityExpansion(course) {
  const expansion = UNIVERSITY_EXTRAS[course.id];
  if (!expansion) return course;
  return {
    ...course,
    words: [...course.words, ...expansion.words],
    chapters: expansion.chapters,
  };
}

function expandWord(word) {
  const items = [{ ...word }];
  const sentence = word.sentenceEn?.trim();
  if (sentence && sentence.toLowerCase() !== word.en.trim().toLowerCase()) {
    items.push({
      en: sentence,
      zh: word.sentenceZh || word.zh,
    });
  }
  return items;
}

function createChunkChapters(courseId, prefix, startIndex, count, orderStart, description) {
  const chapters = [];
  if (count <= 0) return chapters;
  const chunkSize = 8;
  const chapterCount = count >= chunkSize ? Math.floor(count / chunkSize) : 1;
  const baseSize = Math.floor(count / chapterCount);
  const remainder = count % chapterCount;
  let offset = 0;
  for (let index = 0; index < chapterCount; index += 1) {
    const size = baseSize + (index < remainder ? 1 : 0);
    chapters.push({
      id: `${courseId}-${prefix}-${index + 1}`,
      title: `${prefix} ${index + 1}`,
      description,
      order: orderStart + index,
      wordStart: startIndex + offset,
      wordCount: size,
    });
    offset += size;
  }
  return chapters;
}

function expandCourse(course) {
  if (course.chapters && course.chapters.length > 0) {
    const expandedWords = [];
    const chapters = [];
    const covered = new Set();
    const orderedChapters = [...course.chapters].sort((left, right) => left.order - right.order);

    for (const chapter of orderedChapters) {
      const sourceStart = Math.max(0, chapter.wordStart);
      const sourceEnd = Math.min(course.words.length, sourceStart + chapter.wordCount);
      const expandedStart = expandedWords.length;
      for (let index = sourceStart; index < sourceEnd; index += 1) {
        expandedWords.push(...expandWord(course.words[index]));
        covered.add(index);
      }
      if (expandedWords.length > expandedStart) {
        chapters.push({
          ...chapter,
          order: chapters.length + 1,
          wordStart: expandedStart,
          wordCount: expandedWords.length - expandedStart,
        });
      }
    }

    const uncoveredIndexes = course.words
      .map((_, index) => index)
      .filter((index) => !covered.has(index));
    if (uncoveredIndexes.length > 0) {
      const expandedStart = expandedWords.length;
      for (const index of uncoveredIndexes) {
        expandedWords.push(...expandWord(course.words[index]));
      }
      chapters.push({
        id: `${course.id}-extension`,
        title: '拓展练习',
        description: '继续巩固本课程包的补充词句。',
        order: chapters.length + 1,
        wordStart: expandedStart,
        wordCount: expandedWords.length - expandedStart,
      });
    }

    return { ...course, words: expandedWords, chapters };
  }

  const wordItems = [];
  const sentenceItems = [];
  for (const word of course.words) {
    const expanded = expandWord(word);
    wordItems.push(expanded[0]);
    if (expanded[1]) sentenceItems.push(expanded[1]);
  }

  if (sentenceItems.length === 0) {
    const chapters = createChunkChapters(
      course.id,
      '词汇章节',
      0,
      wordItems.length,
      1,
      '按顺序学习本组词汇，巩固发音、词义与拼写。'
    );
    return { ...course, words: wordItems, chapters };
  }

  const wordChapters = createChunkChapters(
    course.id,
    '核心词汇',
    0,
    wordItems.length,
    1,
    '先认读本组重点词汇，建立发音与词义联系。'
  );
  const sentenceChapters = createChunkChapters(
    course.id,
    '情境语句',
    wordItems.length,
    sentenceItems.length,
    wordChapters.length + 1,
    '把词汇放进完整语句中练习，掌握真实表达。'
  );
  return {
    ...course,
    words: [...wordItems, ...sentenceItems],
    chapters: [...wordChapters, ...sentenceChapters],
  };
}

function addSequentialChapters(course, prefix) {
  if (course.chapters && course.chapters.length > 0) return course;
  const chapters = createChunkChapters(
    course.id,
    prefix,
    0,
    course.words.length,
    1,
    prefix === '场景词汇'
      ? '按顺序认读并听写本组场景词汇。'
      : '按顺序完成本组句式训练，逐步掌握完整表达。'
  );
  return { ...course, chapters };
}

const entries = [
  ...BOOK_COURSES.map((course) => ({
    course: expandCourse(appendExtras(applyUniversityExpansion(course), COURSE_EXTRAS)),
    mode: 'themes',
    collection: 'book',
  })),
  ...MOVIE_COURSES.map((course) => ({
    course: expandCourse(appendExtras(course, COURSE_EXTRAS)),
    mode: 'movie',
    collection: 'movie',
  })),
  ...EXTRA_COURSES.map((course) => ({
    course: expandCourse(appendExtras(course, COURSE_EXTRAS)),
    mode: 'themes',
    collection: 'extra',
  })),
  ...THEME_COURSES.map((course) => ({
    course: expandCourse(appendExtras(course, COURSE_EXTRAS)),
    mode: 'themes',
    collection: 'theme',
  })),
  ...EXAM_ESSAY_COURSES.map((course) => ({
    course: expandCourse(appendExtras(course, COURSE_EXTRAS)),
    mode: 'themes',
    collection: 'exam',
  })),
  ...DICTATION_COURSES.map((course) => ({
    course: addSequentialChapters(appendExtras(course, DICTATION_EXTRAS), '场景词汇'),
    mode: 'dictation',
    collection: 'dictation',
  })),
];

const seenIds = new Set();
const index = entries.map(({ course, mode, collection }) => {
  if (!/^[a-zA-Z0-9._-]+$/.test(course.id)) {
    throw new Error(`课程 id 含有不安全字符: ${course.id}`);
  }
  if (seenIds.has(course.id)) {
    throw new Error(`课程 id 重复: ${course.id}`);
  }
  seenIds.add(course.id);
  if (!Array.isArray(course.words) || course.words.length === 0) {
    throw new Error(`课程没有词句数据: ${course.id}`);
  }
  return {
    id: course.id,
    category: course.category,
    title: course.title,
    mode,
    chapterCount: course.chapters?.length || 1,
    wordCount: course.words.length,
    collection,
  };
});

mkdirSync(coursesDir, { recursive: true });
for (const file of readdirSync(coursesDir)) {
  rmSync(join(coursesDir, file), { force: true });
}

for (const { course } of entries) {
  writeFileSync(join(coursesDir, `${course.id}.json`), JSON.stringify(course), 'utf8');
}
writeFileSync(
  join(catalogDir, 'index.json'),
  `${JSON.stringify({ version: 1, courses: index }, null, 2)}\n`,
  'utf8'
);
writeFileSync(
  join(catalogDir, 'reader_books.json'),
  JSON.stringify(READER_BOOKS),
  'utf8'
);

const totalWords = entries.reduce((sum, entry) => sum + entry.course.words.length, 0);
console.log(
  `public/catalog: ${entries.length} courses, ${totalWords} words, ${READER_BOOKS.length} reader books`
);
