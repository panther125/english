import { useCallback, useEffect, useState } from 'react';
import type { CourseChapter, CourseGroup, WordItem } from '../types';

export const ADMIN_SENTENCE_CATEGORY = '管理员上传';
export const ADMIN_SENTENCE_ID_PREFIX = 'admin-course-';

const ADMIN_SENTENCE_STORAGE_KEY = 'julebu_admin_sentence_courses_v1';
const LEGACY_CHAPTER_PREFIX = '句子章节';

export interface AdminSentenceCourse extends CourseGroup {
  chapters: CourseChapter[];
  createdAt: number;
  updatedAt: number;
}

export interface PublishAdminSentenceInput {
  /** 不传时创建新课程包；传入时把本次句子追加为所选课程的新章节。 */
  courseId?: string;
  title?: string;
  description?: string;
  chapterTitle?: string;
  words: WordItem[];
}

export interface PublishAdminSentenceResult {
  course: AdminSentenceCourse;
  chapter: CourseChapter | null;
  added: number;
  skipped: number;
  created: boolean;
}

export interface UpdateAdminChapterInput {
  id?: string;
  title: string;
  words: WordItem[];
}

export interface UpdateAdminSentenceCourseInput {
  courseId: string;
  title: string;
  description?: string;
  chapters: UpdateAdminChapterInput[];
}

export interface UpdateAdminSentenceCourseResult {
  course: AdminSentenceCourse | null;
  skipped: number;
}

function normalizeWord(word: WordItem): WordItem | null {
  const en = typeof word.en === 'string' ? word.en.trim() : '';
  const zh = typeof word.zh === 'string' ? word.zh.trim() : '';
  if (!en) return null;
  const normalized: WordItem = { en, zh };
  const ipa = typeof word.ipa === 'string' ? word.ipa.trim() : '';
  if (ipa) normalized.ipa = ipa;
  return normalized;
}

function getWordKey(word: WordItem): string {
  return word.en.trim().toLowerCase().replace(/\s+/g, ' ');
}

function createCourseId(): string {
  return `${ADMIN_SENTENCE_ID_PREFIX}${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function createChapterId(courseId: string): string {
  return `${courseId}-ch-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 5)}`;
}

function createLegacyChapters(courseId: string, wordCount: number): CourseChapter[] {
  if (wordCount <= 0) return [];
  const chunkSize = 8;
  const chapterCount = wordCount >= chunkSize ? Math.floor(wordCount / chunkSize) : 1;
  const baseSize = Math.floor(wordCount / chapterCount);
  const remainder = wordCount % chapterCount;
  const chapters: CourseChapter[] = [];
  let offset = 0;
  for (let index = 0; index < chapterCount; index += 1) {
    const size = baseSize + (index < remainder ? 1 : 0);
    chapters.push({
      id: `${courseId}-${LEGACY_CHAPTER_PREFIX}-${index + 1}`,
      title: `${LEGACY_CHAPTER_PREFIX} ${index + 1}`,
      order: index + 1,
      wordStart: offset,
      wordCount: size,
    });
    offset += size;
  }
  return chapters;
}

function normalizeChapters(
  courseId: string,
  rawChapters: unknown,
  wordCount: number
): CourseChapter[] {
  const fallback = () => createLegacyChapters(courseId, wordCount);
  if (!Array.isArray(rawChapters)) return fallback();
  const chapters: CourseChapter[] = [];
  const seenIds = new Set<string>();
  for (const item of rawChapters) {
    if (!item || typeof item !== 'object') return fallback();
    const record = item as Record<string, unknown>;
    const id = typeof record.id === 'string' ? record.id.trim() : '';
    const title = typeof record.title === 'string' ? record.title.trim() : '';
    const wordStart = typeof record.wordStart === 'number' ? record.wordStart : NaN;
    const chapterWordCount =
      typeof record.wordCount === 'number' ? record.wordCount : NaN;
    const order = typeof record.order === 'number' ? record.order : NaN;
    if (
      !id ||
      !title ||
      !Number.isInteger(wordStart) ||
      wordStart < 0 ||
      !Number.isInteger(chapterWordCount) ||
      chapterWordCount <= 0 ||
      !Number.isFinite(order) ||
      seenIds.has(id)
    ) {
      return fallback();
    }
    seenIds.add(id);
    const description =
      typeof record.description === 'string' ? record.description.trim() : '';
    chapters.push({
      id,
      title,
      ...(description ? { description } : {}),
      order,
      wordStart,
      wordCount: chapterWordCount,
    });
  }
  if (chapters.length === 0) return fallback();
  chapters.sort((a, b) => a.order - b.order || a.wordStart - b.wordStart);
  let expectedStart = 0;
  for (const chapter of chapters) {
    if (
      chapter.wordStart !== expectedStart ||
      chapter.wordStart + chapter.wordCount > wordCount
    ) {
      return fallback();
    }
    expectedStart += chapter.wordCount;
  }
  if (expectedStart !== wordCount) return fallback();
  return chapters;
}

function loadAdminSentenceCourses(): AdminSentenceCourse[] {
  try {
    const raw = localStorage.getItem(ADMIN_SENTENCE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const courses: AdminSentenceCourse[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      if (
        typeof record.id !== 'string' ||
        !record.id.startsWith(ADMIN_SENTENCE_ID_PREFIX)
      ) {
        continue;
      }
      if (typeof record.title !== 'string' || !record.title.trim()) continue;
      if (!Array.isArray(record.words)) continue;
      const words = record.words
        .map((word) =>
          word && typeof word === 'object' ? normalizeWord(word as WordItem) : null
        )
        .filter((word): word is WordItem => Boolean(word));
      if (words.length === 0) continue;
      const createdAt = typeof record.createdAt === 'number' ? record.createdAt : Date.now();
      const description =
        typeof record.description === 'string' ? record.description.trim() : '';
      courses.push({
        id: record.id,
        category: ADMIN_SENTENCE_CATEGORY,
        title: record.title.trim(),
        ...(description ? { description } : {}),
        words,
        chapters: normalizeChapters(record.id, record.chapters, words.length),
        createdAt,
        updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : createdAt,
      });
    }
    return courses;
  } catch {
    return [];
  }
}

export function loadStoredAdminSentenceCourseIds(): string[] {
  return loadAdminSentenceCourses().map((course) => course.id);
}

export function useAdminSentenceCourses() {
  const [adminCourses, setAdminCourses] = useState<AdminSentenceCourse[]>(
    loadAdminSentenceCourses
  );

  useEffect(() => {
    try {
      const payload = adminCourses.map(
        ({ id, title, description, words, chapters, createdAt, updatedAt }) => ({
          id,
          category: ADMIN_SENTENCE_CATEGORY,
          title,
          ...(description ? { description } : {}),
          words,
          chapters,
          createdAt,
          updatedAt,
        })
      );
      localStorage.setItem(ADMIN_SENTENCE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or privacy mode errors; in-memory state still works.
    }
  }, [adminCourses]);

  const publishAdminSentences = useCallback(
    (input: PublishAdminSentenceInput): PublishAdminSentenceResult => {
      const incoming = input.words
        .map(normalizeWord)
        .filter((word): word is WordItem => Boolean(word));
      const existing = input.courseId
        ? adminCourses.find((course) => course.id === input.courseId)
        : undefined;
      const now = Date.now();
      const description = (input.description || '').trim();
      const baseCourse: AdminSentenceCourse =
        existing ?? {
          id: createCourseId(),
          category: ADMIN_SENTENCE_CATEGORY,
          title: (input.title || '').trim() || '管理员上传句子',
          ...(description ? { description } : {}),
          words: [],
          chapters: [],
          createdAt: now,
          updatedAt: now,
        };

      const seen = new Set(baseCourse.words.map(getWordKey));
      const fresh: WordItem[] = [];
      for (const word of incoming) {
        const key = getWordKey(word);
        if (seen.has(key)) continue;
        seen.add(key);
        fresh.push(word);
      }

      const nextOrder =
        baseCourse.chapters.reduce(
          (maxOrder, chapter) => Math.max(maxOrder, chapter.order),
          0
        ) + 1;
      const chapterTitle =
        (input.chapterTitle || '').trim() || `第 ${nextOrder} 章`;
      const chapter: CourseChapter | null =
        fresh.length > 0
          ? {
              id: createChapterId(baseCourse.id),
              title: chapterTitle,
              order: nextOrder,
              wordStart: baseCourse.words.length,
              wordCount: fresh.length,
            }
          : null;

      if (!chapter) {
        return {
          course: baseCourse,
          chapter: null,
          added: 0,
          skipped: incoming.length,
          created: false,
        };
      }

      const updated: AdminSentenceCourse = {
        ...baseCourse,
        words: [...baseCourse.words, ...fresh],
        chapters: [...baseCourse.chapters, chapter],
        updatedAt: now,
      };

      setAdminCourses((current) => {
        const exists = current.some((course) => course.id === updated.id);
        return exists
          ? current.map((course) => (course.id === updated.id ? updated : course))
          : [...current, updated];
      });

      return {
        course: updated,
        chapter,
        added: fresh.length,
        skipped: incoming.length - fresh.length,
        created: !existing,
      };
    },
    [adminCourses]
  );

  const updateAdminCourse = useCallback(
    (input: UpdateAdminSentenceCourseInput): UpdateAdminSentenceCourseResult => {
      const existing = adminCourses.find((course) => course.id === input.courseId);
      if (!existing) return { course: null, skipped: 0 };

      const now = Date.now();
      const seenWords = new Set<string>();
      const usedChapterIds = new Set<string>();
      const validExistingChapterIds = new Set(
        existing.chapters.map((chapter) => chapter.id)
      );
      const words: WordItem[] = [];
      const chapters: CourseChapter[] = [];
      let skipped = 0;

      input.chapters.forEach((chapterInput) => {
        const chapterWords: WordItem[] = [];
        for (const rawWord of chapterInput.words) {
          const word = normalizeWord(rawWord);
          if (!word) {
            skipped += 1;
            continue;
          }
          const key = getWordKey(word);
          if (seenWords.has(key)) {
            skipped += 1;
            continue;
          }
          seenWords.add(key);
          chapterWords.push(word);
        }
        if (chapterWords.length === 0) return;

        let chapterId = '';
        if (
          chapterInput.id &&
          validExistingChapterIds.has(chapterInput.id) &&
          !usedChapterIds.has(chapterInput.id)
        ) {
          chapterId = chapterInput.id;
        } else {
          do {
            chapterId = createChapterId(existing.id);
          } while (usedChapterIds.has(chapterId));
        }
        usedChapterIds.add(chapterId);

        const order = chapters.length + 1;
        const title = chapterInput.title.trim() || `第 ${order} 章`;
        chapters.push({
          id: chapterId,
          title,
          order,
          wordStart: words.length,
          wordCount: chapterWords.length,
        });
        words.push(...chapterWords);
      });

      if (words.length === 0 || chapters.length === 0) {
        return { course: null, skipped };
      }

      const title = input.title.trim() || existing.title;
      const description = (input.description || '').trim();
      const updated: AdminSentenceCourse = {
        id: existing.id,
        category: ADMIN_SENTENCE_CATEGORY,
        title,
        ...(description ? { description } : {}),
        words,
        chapters,
        createdAt: existing.createdAt,
        updatedAt: now,
      };

      setAdminCourses((current) =>
        current.map((course) => (course.id === updated.id ? updated : course))
      );

      return { course: updated, skipped };
    },
    [adminCourses]
  );

  const removeAdminCourse = useCallback((courseId: string) => {
    setAdminCourses((current) => current.filter((course) => course.id !== courseId));
  }, []);

  return {
    adminCourses,
    publishAdminSentences,
    updateAdminCourse,
    removeAdminCourse,
  };
}
