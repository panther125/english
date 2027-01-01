import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell, type AppView } from './components/AppShell';
import { Icon } from './components/Icon';
import { PageLoading } from './components/PageLoading';
import type {
  CourseChapter,
  CourseGroup,
  CourseSummary,
  ReaderBook,
  WordItem,
} from './types';
import { useLearningActivity, type PracticeMode } from './hooks/useLearningActivity';
import { useLocalProgress } from './hooks/useLocalProgress';
import {
  loadStoredCustomCourseIds,
  useCustomCourses,
  type AddToCustomCourseInput,
  type CustomCourse,
} from './hooks/useCustomCourses';
import {
  loadStoredAdminSentenceCourseIds,
  useAdminSentenceCourses,
  type AdminSentenceCourse,
  type PublishAdminSentenceInput,
  type PublishAdminSentenceResult,
  type UpdateAdminSentenceCourseInput,
  type UpdateAdminSentenceCourseResult,
} from './hooks/useAdminSentenceCourses';
import { loadCourse, loadCourseIndex, loadReaderBooks } from './lib/courseCatalog';

const HomeDashboard = lazy(() =>
  import('./components/HomeDashboard').then((module) => ({ default: module.HomeDashboard }))
);
const CourseLibrary = lazy(() =>
  import('./components/CourseLibrary').then((module) => ({ default: module.CourseLibrary }))
);
const CourseDetail = lazy(() =>
  import('./components/CourseDetail').then((module) => ({ default: module.CourseDetail }))
);
const Playground = lazy(() =>
  import('./components/Playground').then((module) => ({ default: module.Playground }))
);
const ReaderView = lazy(() =>
  import('./components/ReaderView').then((module) => ({ default: module.ReaderView }))
);
const EssayGallery = lazy(() =>
  import('./components/EssayGallery').then((module) => ({ default: module.EssayGallery }))
);
const SecondaryView = lazy(() =>
  import('./components/SecondaryView').then((module) => ({ default: module.SecondaryView }))
);
const AdminSentenceUpload = lazy(() =>
  import('./components/AdminSentenceUpload').then((module) => ({
    default: module.AdminSentenceUpload,
  }))
);

function getCourseChapterIds(course: CourseGroup): string[] {
  if (course.chapters && course.chapters.length > 0) {
    return course.chapters.map((chapter) => chapter.id);
  }
  return [`${course.id}-full`];
}

function createChunkChapters(
  courseId: string,
  prefix: string,
  startIndex: number,
  count: number,
  orderStart: number,
  description: string
): CourseChapter[] {
  const chapters: CourseChapter[] = [];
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

function attachSentenceChapters<T extends CourseGroup>(
  course: T,
  prefix: string,
  description: string
): T {
  return {
    ...course,
    chapters: createChunkChapters(
      course.id,
      prefix,
      0,
      course.words.length,
      1,
      description
    ),
  };
}

function buildCustomCourse(course: CustomCourse): CourseGroup {
  return attachSentenceChapters(
    course,
    '自定义句子',
    '练习从阅读端收藏的句子，逐句拼写与听写。'
  );
}

function buildAdminSentenceCourse(course: AdminSentenceCourse): AdminSentenceCourse {
  if (course.chapters.length > 0) return course;
  return attachSentenceChapters(
    course,
    '句子章节',
    '练习管理员上传的句子，逐句拼写与听写。'
  );
}

const MY_COURSES_KEY = 'julebu_my_course_packs_v2';
const BOOK_COURSES_MIGRATION_KEY = 'julebu_book_courses_added_v1';
const MOVIE_COURSES_MIGRATION_KEY = 'julebu_movie_courses_added_v1';
const HIGH_FREQUENCY_MIGRATION_KEY = 'julebu_high_frequency_course_added_v1';
const EXAM_ESSAY_MIGRATION_KEY = 'julebu_exam_essay_courses_added_v1';
const SCENARIO_MERGE_MIGRATION_KEY = 'julebu_scenario_courses_merged_v1';
const EXTRA_COURSES_MIGRATION_KEY = 'julebu_extra_courses_added_v1';
const HIGH_FREQUENCY_COURSE_ID = 'high-frequency-function-words';

function mergeUnique(...lists: string[][]): string[] {
  return Array.from(new Set(lists.flat()));
}

function loadSavedMyCourseIds(): string[] | null {
  const saved = localStorage.getItem(MY_COURSES_KEY);
  if (saved === null) return null;
  try {
    const parsed = JSON.parse(saved) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return null;
  }
}

function resolveMyCourseIds(catalog: CourseSummary[]): string[] {
  const validCatalogIds = new Set(catalog.map((course) => course.id));
  const customIds = loadStoredCustomCourseIds();
  const adminIds = loadStoredAdminSentenceCourseIds();
  const localIdSet = new Set([...customIds, ...adminIds]);
  const saved = loadSavedMyCourseIds();
  let ids = saved
    ? saved.filter((id) => validCatalogIds.has(id) || localIdSet.has(id))
    : catalog.map((course) => course.id);

  const collectionIds = (collection: CourseSummary['collection']) =>
    catalog.filter((course) => course.collection === collection).map((course) => course.id);

  if (!localStorage.getItem(BOOK_COURSES_MIGRATION_KEY)) {
    ids = mergeUnique(ids, collectionIds('book'));
    localStorage.setItem(BOOK_COURSES_MIGRATION_KEY, '1');
  }
  if (!localStorage.getItem(MOVIE_COURSES_MIGRATION_KEY)) {
    ids = mergeUnique(ids, collectionIds('movie'));
    localStorage.setItem(MOVIE_COURSES_MIGRATION_KEY, '1');
  }
  if (!localStorage.getItem(HIGH_FREQUENCY_MIGRATION_KEY)) {
    if (validCatalogIds.has(HIGH_FREQUENCY_COURSE_ID)) {
      ids = mergeUnique(ids, [HIGH_FREQUENCY_COURSE_ID]);
    }
    localStorage.setItem(HIGH_FREQUENCY_MIGRATION_KEY, '1');
  }
  if (!localStorage.getItem(EXAM_ESSAY_MIGRATION_KEY)) {
    ids = mergeUnique(ids, collectionIds('exam'));
    localStorage.setItem(EXAM_ESSAY_MIGRATION_KEY, '1');
  }
  if (!localStorage.getItem(SCENARIO_MERGE_MIGRATION_KEY)) {
    const scenarioIds = catalog
      .filter((course) => course.category === '场景单词')
      .map((course) => course.id);
    ids = mergeUnique(ids, scenarioIds);
    localStorage.setItem(SCENARIO_MERGE_MIGRATION_KEY, '1');
  }
  if (!localStorage.getItem(EXTRA_COURSES_MIGRATION_KEY)) {
    ids = mergeUnique(ids, collectionIds('extra'));
    localStorage.setItem(EXTRA_COURSES_MIGRATION_KEY, '1');
  }
  return mergeUnique(ids, customIds, adminIds);
}

interface ActiveCourseState {
  course: CourseGroup;
  mode: PracticeMode;
  startIndex: number;
  range?: {
    start: number;
    end: number;
    title: string;
    chapterId?: string;
  };
}

type PreviewState =
  | { status: 'loading'; courseId: string; title: string; mode: PracticeMode }
  | {
      status: 'error';
      courseId: string;
      title: string;
      mode: PracticeMode;
      message: string;
    }
  | { status: 'ready'; course: CourseGroup; mode: PracticeMode };

function App() {
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);
  const [activeState, setActiveState] = useState<ActiveCourseState | null>(null);
  const [view, setView] = useState<AppView>('home');
  const [catalogCourses, setCatalogCourses] = useState<CourseSummary[] | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [readerBooks, setReaderBooks] = useState<ReaderBook[] | null>(null);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [readerAttempt, setReaderAttempt] = useState(0);
  const [myCourseIds, setMyCourseIds] = useState<string[]>([]);
  const previewRequestRef = useRef(0);
  const recordedItemsRef = useRef<Set<string>>(new Set());
  const { progress, updateProgress, saveLastIndex, getLastIndex } = useLocalProgress();
  const {
    activity,
    touchRecent,
    recordPractice,
    setDailyGoal,
    claimTask,
    isTaskClaimed,
  } = useLearningActivity();
  const { customCourses, addToCustomCourse, removeCustomCourse } = useCustomCourses();
  const {
    adminCourses,
    publishAdminSentences,
    updateAdminCourse,
    removeAdminCourse,
  } = useAdminSentenceCourses();

  const customEntries = useMemo(
    () =>
      customCourses.map((course) => {
        const fullCourse = buildCustomCourse(course);
        const summary: CourseSummary = {
          id: fullCourse.id,
          category: fullCourse.category,
          title: fullCourse.title,
          mode: 'themes',
          chapterCount: fullCourse.chapters?.length || 1,
          wordCount: fullCourse.words.length,
          collection: 'custom',
        };
        return { course: fullCourse, summary };
      }),
    [customCourses]
  );
  const adminEntries = useMemo(
    () =>
      adminCourses.map((course) => {
        const fullCourse = buildAdminSentenceCourse(course);
        const summary: CourseSummary = {
          id: fullCourse.id,
          category: fullCourse.category,
          title: fullCourse.title,
          mode: 'themes',
          chapterCount: fullCourse.chapters.length || 1,
          wordCount: fullCourse.words.length,
          collection: 'admin',
        };
        return { course: fullCourse, summary };
      }),
    [adminCourses]
  );
  const localEntries = useMemo(
    () => [...customEntries, ...adminEntries],
    [customEntries, adminEntries]
  );
  const localCourseLookup = useMemo(
    () => new Map(localEntries.map(({ course }) => [course.id, course])),
    [localEntries]
  );
  const allCourseEntries = useMemo(
    () => [...(catalogCourses ?? []), ...localEntries.map(({ summary }) => summary)],
    [catalogCourses, localEntries]
  );
  const validCatalogIds = useMemo(
    () => new Set((catalogCourses ?? []).map((course) => course.id)),
    [catalogCourses]
  );
  const loadCourseById = useCallback(
    (courseId: string) => {
      const localCourse = localCourseLookup.get(courseId);
      if (localCourse) return Promise.resolve(localCourse);
      return loadCourse(courseId);
    },
    [localCourseLookup]
  );

  useEffect(() => {
    let cancelled = false;
    loadCourseIndex()
      .then((courses) => {
        if (cancelled) return;
        setCatalogCourses(courses);
        setMyCourseIds(resolveMyCourseIds(courses));
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCatalogError(error instanceof Error ? error.message : '课程目录加载失败');
      });
    return () => {
      cancelled = true;
    };
  }, [catalogAttempt]);

  useEffect(() => {
    if (!catalogCourses) return;
    localStorage.setItem(MY_COURSES_KEY, JSON.stringify(myCourseIds));
  }, [catalogCourses, myCourseIds]);

  useEffect(() => {
    if (view !== 'reader' || readerBooks) return;
    let cancelled = false;
    loadReaderBooks()
      .then((books) => {
        if (cancelled) return;
        setReaderError(null);
        setReaderBooks(books);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setReaderError(error instanceof Error ? error.message : '阅读内容加载失败');
      });
    return () => {
      cancelled = true;
    };
  }, [view, readerBooks, readerAttempt]);

  const previewReadyId = previewState?.status === 'ready' ? previewState.course.id : null;
  useEffect(() => {
    document.getElementById('workspace-scroll')?.scrollTo({ top: 0 });
  }, [view, previewReadyId]);

  const handleNavigate = useCallback((nextView: AppView) => {
    previewRequestRef.current += 1;
    setPreviewState(null);
    if (nextView === 'reader') {
      setReaderError(null);
      setReaderAttempt((attempt) => attempt + 1);
    }
    setView(nextView);
  }, []);

  const handleSelectCourse = useCallback(
    (entry: CourseSummary, mode: PracticeMode) => {
      const requestId = previewRequestRef.current + 1;
      previewRequestRef.current = requestId;
      setPreviewState({
        status: 'loading',
        courseId: entry.id,
        title: entry.title,
        mode,
      });
      const localCourse = localCourseLookup.get(entry.id);
      if (localCourse) {
        setPreviewState({ status: 'ready', course: localCourse, mode });
        return;
      }
      loadCourse(entry.id)
        .then((course) => {
          if (previewRequestRef.current !== requestId) return;
          setPreviewState({ status: 'ready', course, mode });
        })
        .catch((error: unknown) => {
          if (previewRequestRef.current !== requestId) return;
          setPreviewState({
            status: 'error',
            courseId: entry.id,
            title: entry.title,
            mode,
            message: error instanceof Error ? error.message : '课程内容加载失败',
          });
        });
    },
    [localCourseLookup]
  );

  const startCourse = useCallback(
    (
      course: CourseGroup,
      mode: PracticeMode,
      range?: ActiveCourseState['range']
    ) => {
      const savedIndex = Math.min(
        Math.max(getLastIndex(course.id), 0),
        Math.max(course.words.length - 1, 0)
      );
      const startIndex = range
        ? savedIndex >= range.start && savedIndex < range.end
          ? savedIndex - range.start
          : 0
        : savedIndex;
      recordedItemsRef.current.clear();
      touchRecent(course, mode);
      setActiveState({
        course,
        mode,
        startIndex,
        range,
      });
    },
    [getLastIndex, touchRecent]
  );

  const handleStartCourse = useCallback(() => {
    if (previewState?.status !== 'ready') return;
    startCourse(previewState.course, previewState.mode);
  }, [previewState, startCourse]);

  const handleStartChapter = useCallback(
    (chapter: CourseChapter) => {
      if (previewState?.status !== 'ready') return;
      startCourse(previewState.course, previewState.mode, {
        start: chapter.wordStart,
        end: chapter.wordStart + chapter.wordCount,
        title: chapter.title,
        chapterId: chapter.id,
      });
    },
    [previewState, startCourse]
  );

  const handleClosePreview = useCallback(() => {
    previewRequestRef.current += 1;
    setPreviewState(null);
  }, []);

  const handleRetryPreview = useCallback(() => {
    if (!previewState || previewState.status === 'ready') return;
    const entry = allCourseEntries.find((course) => course.id === previewState.courseId);
    if (entry) handleSelectCourse(entry, previewState.mode);
  }, [allCourseEntries, handleSelectCourse, previewState]);

  const handleBack = useCallback(() => {
    setActiveState(null);
  }, []);

  const handleProgressUpdate = useCallback(
    (index: number) => {
      if (!activeState) return;
      const absoluteIndex = activeState.range
        ? activeState.range.start + index
        : index;
      const itemKey = `${activeState.course.id}:${absoluteIndex}`;
      if (!recordedItemsRef.current.has(itemKey)) {
        recordedItemsRef.current.add(itemKey);
        recordPractice(activeState.course, activeState.mode, 1);
      }
      saveLastIndex(activeState.course.id, absoluteIndex);
    },
    [activeState, recordPractice, saveLastIndex]
  );

  const handleFinish = useCallback(
    (score: number, combo: number) => {
      if (!activeState) return;
      const chapterIds = getCourseChapterIds(activeState.course);
      if (activeState.range) {
        updateProgress(activeState.course.id, score, combo, false, {
          chapterId: activeState.range.chapterId,
          chapterIds,
          chapterRange: {
            start: activeState.range.start,
            end: activeState.range.end,
          },
          totalItems: activeState.course.words.length,
        });
        return;
      }
      updateProgress(activeState.course.id, score, combo, true, {
        chapterIds,
        totalItems: activeState.course.words.length,
      });
    },
    [activeState, updateProgress]
  );

  const handleAddCoursePack = useCallback(
    (courseId: string) => {
      if (!validCatalogIds.has(courseId)) return;
      setMyCourseIds((current) => {
        if (current.includes(courseId)) return current;
        return [...current, courseId];
      });
    },
    [validCatalogIds]
  );

  const handleRemoveCoursePack = useCallback((courseId: string) => {
    setMyCourseIds((current) => current.filter((id) => id !== courseId));
  }, []);

  const handleAddToCustomCourse = useCallback(
    (
      input: AddToCustomCourseInput,
      words: WordItem[]
    ): { course: CourseGroup; added: number; skipped: number } => {
      const result = addToCustomCourse(input, words);
      setMyCourseIds((current) =>
        current.includes(result.course.id) ? current : [...current, result.course.id]
      );
      return {
        course: buildCustomCourse(result.course),
        added: result.added,
        skipped: result.skipped,
      };
    },
    [addToCustomCourse]
  );

  const handleDeleteCustomCourse = useCallback(
    (courseId: string) => {
      removeCustomCourse(courseId);
      setMyCourseIds((current) => current.filter((id) => id !== courseId));
    },
    [removeCustomCourse]
  );

  const handleStartCustomCourse = useCallback(
    (course: CourseGroup, mode: PracticeMode) => {
      setMyCourseIds((current) =>
        current.includes(course.id) ? current : [...current, course.id]
      );
      startCourse(course, mode);
    },
    [startCourse]
  );

  const handlePublishAdminSentences = useCallback(
    (input: PublishAdminSentenceInput): PublishAdminSentenceResult => {
      const result = publishAdminSentences(input);
      if (result.added > 0) {
        const courseId = result.course.id;
        setMyCourseIds((current) =>
          current.includes(courseId) ? current : [...current, courseId]
        );
      }
      return {
        ...result,
        course: buildAdminSentenceCourse(result.course),
      };
    },
    [publishAdminSentences]
  );

  const handleUpdateAdminCourse = useCallback(
    (
      input: UpdateAdminSentenceCourseInput
    ): UpdateAdminSentenceCourseResult => {
      const result = updateAdminCourse(input);
      if (result.course) {
        const courseId = result.course.id;
        setMyCourseIds((current) =>
          current.includes(courseId) ? current : [...current, courseId]
        );
        return {
          ...result,
          course: buildAdminSentenceCourse(result.course),
        };
      }
      return result;
    },
    [updateAdminCourse]
  );

  const handleDeleteAdminCourse = useCallback(
    (courseId: string) => {
      removeAdminCourse(courseId);
      setMyCourseIds((current) => current.filter((id) => id !== courseId));
    },
    [removeAdminCourse]
  );

  const handleStartAdminCourse = useCallback(
    (course: CourseGroup) => {
      handleStartCustomCourse(course, 'themes');
    },
    [handleStartCustomCourse]
  );

  if (activeState) {
    const practiceCourse = activeState.range
      ? {
          ...activeState.course,
          title: `${activeState.course.title} · ${activeState.range.title}`,
          words: activeState.course.words.slice(
            activeState.range.start,
            activeState.range.end
          ),
        }
      : activeState.course;
    const practiceStartIndex = activeState.startIndex;

    return (
      <div className="app-shell">
        <Suspense fallback={<PageLoading label="正在加载练习页面…" />}>
          <Playground
            course={practiceCourse}
            mode={activeState.mode}
            onBack={handleBack}
            onFinish={handleFinish}
            startIndex={practiceStartIndex}
            onProgressUpdate={handleProgressUpdate}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <AppShell currentView={view} onNavigate={handleNavigate} coins={activity.coins}>
      {catalogCourses === null ? (
        catalogError ? (
          <div className="jlb-empty-state">
            <span className="jlb-empty-state__icon">
              <Icon name="bookOpen" size={30} />
            </span>
            <h2>课程目录加载失败</h2>
            <p>{catalogError}。请检查本地资源或稍后重试。</p>
            <div className="jlb-empty-state__actions">
              <button
                type="button"
                className="jlb-button jlb-button--primary"
                onClick={() => {
                  setCatalogError(null);
                  setCatalogAttempt((attempt) => attempt + 1);
                }}
              >
                重新加载
              </button>
            </div>
          </div>
        ) : (
          <PageLoading label="正在加载课程目录…" />
        )
      ) : previewState ? (
        previewState.status === 'ready' ? (
          <Suspense fallback={<PageLoading label="正在加载课程详情…" />}>
            <CourseDetail
              course={previewState.course}
              mode={previewState.mode}
              progress={progress[previewState.course.id]}
              onBack={handleClosePreview}
              onStartCourse={handleStartCourse}
              onStartChapter={handleStartChapter}
            />
          </Suspense>
        ) : previewState.status === 'loading' ? (
          <PageLoading label={`正在加载《${previewState.title}》…`} />
        ) : (
          <div className="jlb-empty-state">
            <span className="jlb-empty-state__icon">
              <Icon name="bookOpen" size={30} />
            </span>
            <h2>课程内容加载失败</h2>
            <p>
              {previewState.message}，无法打开《{previewState.title}》。请稍后重试。
            </p>
            <div className="jlb-empty-state__actions">
              <button
                type="button"
                className="jlb-button jlb-button--primary"
                onClick={handleRetryPreview}
              >
                重新加载
              </button>
              <button
                type="button"
                className="jlb-button jlb-button--outline"
                onClick={handleClosePreview}
              >
                返回课程库
              </button>
            </div>
          </div>
        )
      ) : (
        <>
          {view === 'home' && (
            <Suspense fallback={<PageLoading label="正在加载首页…" />}>
              <HomeDashboard
                courseEntries={allCourseEntries}
                myCourseIds={myCourseIds}
                progress={progress}
                activity={activity}
                onSelectCourse={handleSelectCourse}
                onNavigate={handleNavigate}
                onAddCoursePack={handleAddCoursePack}
                onRemoveCoursePack={handleRemoveCoursePack}
                onSetDailyGoal={setDailyGoal}
                onClaimTask={claimTask}
                isTaskClaimed={isTaskClaimed}
              />
            </Suspense>
          )}
          {view === 'courses' && (
            <Suspense fallback={<PageLoading label="正在加载课程库…" />}>
              <CourseLibrary
                courseEntries={allCourseEntries}
                myCourseIds={myCourseIds}
                progress={progress}
                onSelectCourse={handleSelectCourse}
                onAddCoursePack={handleAddCoursePack}
                onRemoveCoursePack={handleRemoveCoursePack}
                onNavigate={handleNavigate}
              />
            </Suspense>
          )}
          {view === 'essays' && (
            <Suspense fallback={<PageLoading label="正在加载作文赏析…" />}>
              <EssayGallery />
            </Suspense>
          )}
          {view === 'reader' &&
            (readerError ? (
              <div className="jlb-empty-state">
                <span className="jlb-empty-state__icon">
                  <Icon name="book" size={30} />
                </span>
                <h2>阅读内容加载失败</h2>
                <p>{readerError}。请检查本地资源或稍后重试。</p>
                <div className="jlb-empty-state__actions">
                  <button
                    type="button"
                    className="jlb-button jlb-button--primary"
                    onClick={() => {
                      setReaderError(null);
                      setReaderAttempt((attempt) => attempt + 1);
                    }}
                  >
                    重新加载
                  </button>
                </div>
              </div>
            ) : !readerBooks ? (
              <PageLoading label="正在加载阅读书目…" />
            ) : (
              <Suspense fallback={<PageLoading label="正在加载阅读端…" />}>
                <ReaderView
                  books={readerBooks}
                  customCourses={customEntries.map(({ course }) => course)}
                  onAddToCustomCourse={handleAddToCustomCourse}
                  onDeleteCustomCourse={handleDeleteCustomCourse}
                  onStartCourse={handleStartCustomCourse}
                />
              </Suspense>
            ))}
          {view === 'admin' && (
            <Suspense fallback={<PageLoading label="正在加载管理员页面…" />}>
              <AdminSentenceUpload
                courses={adminEntries.map(({ course }) => course)}
                onPublishSentences={handlePublishAdminSentences}
                onUpdateCourse={handleUpdateAdminCourse}
                onDeleteCourse={handleDeleteAdminCourse}
                onStartCourse={handleStartAdminCourse}
                onNavigate={handleNavigate}
              />
            </Suspense>
          )}
          {view !== 'home' &&
            view !== 'courses' &&
            view !== 'essays' &&
            view !== 'reader' &&
            view !== 'admin' && (
              <Suspense fallback={<PageLoading label="正在加载页面…" />}>
                <SecondaryView
                  view={view}
                  courseEntries={allCourseEntries}
                  myCourseIds={myCourseIds}
                  progress={progress}
                  activity={activity}
                  loadCourseById={loadCourseById}
                  onSelectCourse={handleSelectCourse}
                  onNavigate={handleNavigate}
                  onSetDailyGoal={setDailyGoal}
                />
              </Suspense>
            )}
        </>
      )}
    </AppShell>
  );
}

export default App;
