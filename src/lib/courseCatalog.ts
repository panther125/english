import type { CourseGroup, CourseSummary, ReaderBook } from '../types';

const CATALOG_BASE = `${import.meta.env.BASE_URL}catalog`;

let indexPromise: Promise<CourseSummary[]> | null = null;
const coursePromises = new Map<string, Promise<CourseGroup>>();
let readerBooksPromise: Promise<ReaderBook[]> | null = null;

async function fetchCatalogJson<T>(path: string): Promise<T> {
  const response = await fetch(`${CATALOG_BASE}/${path}`);
  if (!response.ok) {
    throw new Error(`加载失败（HTTP ${response.status}）`);
  }
  return (await response.json()) as T;
}

export function loadCourseIndex(): Promise<CourseSummary[]> {
  if (!indexPromise) {
    indexPromise = fetchCatalogJson<{ version?: number; courses?: CourseSummary[] }>('index.json')
      .then((payload) => {
        if (!Array.isArray(payload.courses)) {
          throw new Error('课程索引格式不正确');
        }
        return payload.courses;
      })
      .catch((error: unknown) => {
        indexPromise = null;
        throw error;
      });
  }
  return indexPromise;
}

export function loadCourse(courseId: string): Promise<CourseGroup> {
  let promise = coursePromises.get(courseId);
  if (!promise) {
    promise = fetchCatalogJson<CourseGroup>(`courses/${encodeURIComponent(courseId)}.json`).catch(
      (error: unknown) => {
        coursePromises.delete(courseId);
        throw error;
      }
    );
    coursePromises.set(courseId, promise);
  }
  return promise;
}

export function loadReaderBooks(): Promise<ReaderBook[]> {
  if (!readerBooksPromise) {
    readerBooksPromise = fetchCatalogJson<ReaderBook[]>('reader_books.json').catch(
      (error: unknown) => {
        readerBooksPromise = null;
        throw error;
      }
    );
  }
  return readerBooksPromise;
}
