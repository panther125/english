import { useCallback, useEffect, useState } from 'react';
import type { CourseGroup, WordItem } from '../types';

export const CUSTOM_COURSE_CATEGORY = '自定义练习';
export const CUSTOM_COURSE_ID_PREFIX = 'custom-course-';

const CUSTOM_COURSES_KEY = 'julebu_custom_courses_v1';

export interface CustomCourse extends CourseGroup {
  createdAt: number;
}

export interface AddToCustomCourseInput {
  courseId?: string;
  name?: string;
}

export interface AddToCustomCourseResult {
  course: CustomCourse;
  added: number;
  skipped: number;
}

function normalizeWord(word: WordItem): WordItem | null {
  const en = (word.en || '').trim();
  const zh = (word.zh || '').trim();
  if (!en) return null;
  return { en, zh };
}

function getWordKey(word: WordItem): string {
  return word.en.trim().toLowerCase().replace(/\s+/g, ' ');
}

function loadCustomCourses(): CustomCourse[] {
  try {
    const raw = localStorage.getItem(CUSTOM_COURSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const courses: CustomCourse[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      if (typeof record.id !== 'string' || !record.id.startsWith(CUSTOM_COURSE_ID_PREFIX)) continue;
      if (typeof record.title !== 'string' || !record.title.trim()) continue;
      if (!Array.isArray(record.words)) continue;
      const words = record.words
        .map((word) =>
          word && typeof word === 'object' ? normalizeWord(word as WordItem) : null
        )
        .filter((word): word is WordItem => Boolean(word));
      if (words.length === 0) continue;
      courses.push({
        id: record.id,
        category: CUSTOM_COURSE_CATEGORY,
        title: record.title.trim(),
        words,
        createdAt: typeof record.createdAt === 'number' ? record.createdAt : Date.now(),
      });
    }
    return courses;
  } catch {
    return [];
  }
}

export function loadStoredCustomCourseIds(): string[] {
  return loadCustomCourses().map((course) => course.id);
}

function createCourseId(): string {
  return `${CUSTOM_COURSE_ID_PREFIX}${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function useCustomCourses() {
  const [customCourses, setCustomCourses] = useState<CustomCourse[]>(loadCustomCourses);

  useEffect(() => {
    try {
      const payload = customCourses.map(({ id, title, words, createdAt }) => ({
        id,
        category: CUSTOM_COURSE_CATEGORY,
        title,
        words,
        createdAt,
      }));
      localStorage.setItem(CUSTOM_COURSES_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or privacy mode errors; in-memory state still works.
    }
  }, [customCourses]);

  const addToCustomCourse = useCallback(
    (input: AddToCustomCourseInput, rawWords: WordItem[]): AddToCustomCourseResult => {
      const incoming = rawWords
        .map(normalizeWord)
        .filter((word): word is WordItem => Boolean(word));
      const existing = input.courseId
        ? customCourses.find((course) => course.id === input.courseId)
        : undefined;
      const target: CustomCourse =
        existing ??
        ({
          id: createCourseId(),
          category: CUSTOM_COURSE_CATEGORY,
          title: (input.name || '').trim() || '我的自定义练习',
          words: [],
          createdAt: Date.now(),
        } satisfies CustomCourse);

      const seen = new Set(target.words.map(getWordKey));
      const fresh: WordItem[] = [];
      for (const word of incoming) {
        const key = getWordKey(word);
        if (seen.has(key)) continue;
        seen.add(key);
        fresh.push(word);
      }

      const updated: CustomCourse = {
        ...target,
        words: [...target.words, ...fresh],
      };

      if (existing) {
        if (fresh.length > 0) {
          setCustomCourses((current) =>
            current.map((course) => (course.id === existing.id ? updated : course))
          );
        }
      } else if (fresh.length > 0) {
        setCustomCourses((current) => [...current, updated]);
      }

      return {
        course: updated,
        added: fresh.length,
        skipped: incoming.length - fresh.length,
      };
    },
    [customCourses]
  );

  const removeCustomCourse = useCallback((courseId: string) => {
    setCustomCourses((current) => current.filter((course) => course.id !== courseId));
  }, []);

  return { customCourses, addToCustomCourse, removeCustomCourse };
}
