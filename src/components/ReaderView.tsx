import React, { useEffect, useMemo, useState } from 'react';
import type { CourseGroup, ReaderBook, WordItem } from '../types';
import type { PracticeMode } from '../hooks/useLearningActivity';
import { useSoundEffect } from '../hooks/useSoundEffect';
import { CourseCover } from './CourseCover';
import { Icon } from './Icon';

interface AddToCustomCourseResult {
  course: CourseGroup;
  added: number;
  skipped: number;
}

interface Props {
  books: ReaderBook[];
  customCourses: CourseGroup[];
  onAddToCustomCourse: (
    input: { courseId?: string; name?: string },
    words: WordItem[]
  ) => AddToCustomCourseResult;
  onDeleteCustomCourse: (courseId: string) => void;
  onStartCourse: (course: CourseGroup, mode: PracticeMode) => void;
}

interface ReaderLastState {
  bookId: string;
  chapterId: string;
}

interface SpellingEntry {
  value: string;
  revealed: boolean;
}

interface FeedbackState {
  message: string;
  tone: 'success' | 'info';
  course?: CourseGroup;
}

const LAST_STATE_KEY = 'julebu_reader_last_v1';

function loadLastState(): Partial<ReaderLastState> {
  try {
    const raw = localStorage.getItem(LAST_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const record = parsed as Record<string, unknown>;
    return {
      bookId: typeof record.bookId === 'string' ? record.bookId : undefined,
      chapterId: typeof record.chapterId === 'string' ? record.chapterId : undefined,
    };
  } catch {
    return {};
  }
}

function paragraphKey(bookId: string, chapterId: string, index: number): string {
  return `${bookId}:${chapterId}:${index}`;
}

function normalizeParagraph(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSpellingCorrect(value: string, answer: string): boolean {
  const normalizedAnswer = normalizeParagraph(answer);
  return normalizedAnswer.length > 0 && normalizeParagraph(value) === normalizedAnswer;
}

export const ReaderView: React.FC<Props> = ({
  books,
  customCourses,
  onAddToCustomCourse,
  onDeleteCustomCourse,
  onStartCourse,
}) => {
  const [lastState, setLastState] = useState<Partial<ReaderLastState>>(() => loadLastState());
  const [activeBookId, setActiveBookId] = useState('');
  const [activeChapterId, setActiveChapterId] = useState('');
  const [hideEnglish, setHideEnglish] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const [spelling, setSpelling] = useState<Record<string, SpellingEntry>>({});
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addTarget, setAddTarget] = useState<string>('new');
  const [newCourseName, setNewCourseName] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const { playRight } = useSoundEffect();

  const activeBook = books.find((book) => book.id === activeBookId);
  const activeChapter = activeBook
    ? activeBook.chapters.find((chapter) => chapter.id === activeChapterId) ??
      activeBook.chapters[0]
    : undefined;
  const activeChapterIndex =
    activeBook && activeChapter
      ? activeBook.chapters.findIndex((chapter) => chapter.id === activeChapter.id)
      : -1;

  useEffect(() => {
    if (!activeBook || !activeChapter) return;
    try {
      localStorage.setItem(
        LAST_STATE_KEY,
        JSON.stringify({ bookId: activeBook.id, chapterId: activeChapter.id })
      );
    } catch {
      // Reading position persistence is optional.
    }
  }, [activeBook, activeChapter]);

  const selectedParagraphs = useMemo(() => {
    const items: Array<{ key: string; en: string; zh: string }> = [];
    for (const book of books) {
      for (const chapter of book.chapters) {
        chapter.paragraphs.forEach((paragraph, index) => {
          const key = paragraphKey(book.id, chapter.id, index);
          if (selectedKeys.has(key)) {
            items.push({ key, en: paragraph.en, zh: paragraph.zh });
          }
        });
      }
    }
    return items;
  }, [books, selectedKeys]);

  const chapterKeys = useMemo(
    () =>
      activeBook && activeChapter
        ? activeChapter.paragraphs.map((_, index) =>
            paragraphKey(activeBook.id, activeChapter.id, index)
          )
        : [],
    [activeBook, activeChapter]
  );
  const allChapterSelected =
    chapterKeys.length > 0 && chapterKeys.every((key) => selectedKeys.has(key));

  if (books.length === 0) {
    return (
      <div className="jlb-reader">
        <div className="jlb-empty-state">
          <span className="jlb-empty-state__icon">
            <Icon name="book" size={30} />
          </span>
          <h2>暂时没有可阅读的书籍</h2>
          <p>阅读书目正在准备中，请稍后再来。</p>
        </div>
      </div>
    );
  }

  const scrollWorkspaceToTop = () => {
    window.requestAnimationFrame(() => {
      document.getElementById('workspace-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const selectBook = (book: ReaderBook) => {
    const savedChapter =
      lastState.bookId === book.id && lastState.chapterId
        ? book.chapters.find((chapter) => chapter.id === lastState.chapterId)
        : undefined;
    const targetChapter = savedChapter ?? book.chapters[0];
    setActiveBookId(book.id);
    setActiveChapterId(targetChapter?.id ?? '');
    setLastState({ bookId: book.id, chapterId: targetChapter?.id ?? '' });
    scrollWorkspaceToTop();
  };

  const backToShelf = () => {
    setActiveBookId('');
    setActiveChapterId('');
    scrollWorkspaceToTop();
  };

  const selectChapter = (chapterId: string) => {
    setActiveChapterId(chapterId);
    if (activeBook) {
      setLastState({ bookId: activeBook.id, chapterId });
    }
    window.requestAnimationFrame(() => {
      const target =
        document.getElementById('reader-chapter') ?? document.getElementById('workspace-scroll');
      if (target === document.getElementById('workspace-scroll')) {
        window.requestAnimationFrame(() => {
          document.getElementById('workspace-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
        });
      } else {
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const goChapter = (offset: number) => {
    if (!activeBook || activeChapterIndex < 0) return;
    const target = activeBook.chapters[activeChapterIndex + offset];
    if (target) selectChapter(target.id);
  };

  const toggleSelect = (key: string) => {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleChapterSelection = () => {
    setSelectedKeys((current) => {
      const next = new Set(current);
      if (allChapterSelected) {
        chapterKeys.forEach((key) => next.delete(key));
      } else {
        chapterKeys.forEach((key) => next.add(key));
      }
      return next;
    });
  };

  const updateSpellingValue = (key: string, value: string, answer: string) => {
    const wasCorrect = isSpellingCorrect(spelling[key]?.value ?? '', answer);
    const nowCorrect = isSpellingCorrect(value, answer);
    setSpelling((current) => {
      const entry = current[key] ?? { value: '', revealed: false };
      return {
        ...current,
        [key]: { ...entry, value },
      };
    });
    if (nowCorrect && !wasCorrect) playRight();
  };

  const toggleReveal = (key: string) => {
    setSpelling((current) => {
      const entry = current[key] ?? { value: '', revealed: false };
      return {
        ...current,
        [key]: { ...entry, revealed: !entry.revealed },
      };
    });
  };

  const openAddDialog = () => {
    if (selectedKeys.size === 0) return;
    setAddTarget(customCourses[0]?.id ?? 'new');
    setAddDialogOpen(true);
  };

  const confirmAdd = () => {
    if (selectedParagraphs.length === 0) return;
    const isNew = addTarget === 'new' || !customCourses.some((course) => course.id === addTarget);
    const name = newCourseName.trim();
    if (isNew && !name) return;
    const words: WordItem[] = selectedParagraphs.map((paragraph) => ({
      en: paragraph.en,
      zh: paragraph.zh,
    }));
    const result = onAddToCustomCourse(isNew ? { name } : { courseId: addTarget }, words);
    setAddDialogOpen(false);
    setNewCourseName('');
    setFeedback({
      message:
        result.added > 0
          ? `已加入《${result.course.title}》${result.added} 段${
              result.skipped > 0 ? `，跳过 ${result.skipped} 段重复内容` : ''
            }`
          : `这些段落已在《${result.course.title}》中，无需重复添加`,
      tone: 'success',
      course: result.course,
    });
    if (result.added > 0) setSelectedKeys(new Set());
  };

  const deleteCustomCourse = (course: CourseGroup) => {
    const confirmed = window.confirm(
      `确定删除自定义课程《${course.title}》吗？其中的 ${course.words.length} 个段落也会一并移除。`
    );
    if (!confirmed) return;
    onDeleteCustomCourse(course.id);
    if (feedback?.course?.id === course.id) setFeedback(null);
  };

  const canConfirmAdd =
    selectedParagraphs.length > 0 &&
    (addTarget !== 'new' ? true : newCourseName.trim().length > 0);
  const totalChapters = books.reduce((sum, book) => sum + book.chapters.length, 0);
  const totalParagraphs = books.reduce(
    (sum, book) =>
      sum + book.chapters.reduce((chapterSum, chapter) => chapterSum + chapter.paragraphs.length, 0),
    0
  );
  const isReading = Boolean(activeBook && activeChapter);
  const feedbackBanner = feedback ? (
    <div className="jlb-reader-feedback" role="status">
      <span className="jlb-reader-feedback__icon">
        <Icon name="check" size={15} />
      </span>
      <span>{feedback.message}</span>
      {feedback.course && (
        <button
          type="button"
          className="jlb-button jlb-button--outline jlb-button--small"
          onClick={() => onStartCourse(feedback.course as CourseGroup, 'themes')}
        >
          <Icon name="play" size={13} />
          去练习
        </button>
      )}
      <button
        type="button"
        className="jlb-icon-button jlb-icon-button--small"
        aria-label="关闭提示"
        onClick={() => setFeedback(null)}
      >
        <Icon name="x" size={14} />
      </button>
    </div>
  ) : null;

  return (
    <div className={`jlb-reader${isReading ? ' jlb-reader--reading' : ''}`}>
      {isReading && activeBook && activeChapter ? (
        <>
          <header className="jlb-reader-reading__topbar">
            <button
              type="button"
              className="jlb-button jlb-button--outline jlb-button--small"
              onClick={backToShelf}
            >
              <Icon name="chevronLeft" size={14} />
              返回书架
            </button>
            <div className="jlb-reader-reading__crumb">
              <span>
                {activeBook.level} · {activeBook.author}
              </span>
              <strong>{activeBook.titleZh}</strong>
            </div>
            <button
              type="button"
              className={`jlb-button ${hideEnglish ? 'jlb-button--primary' : 'jlb-button--outline'}`}
              aria-pressed={hideEnglish}
              onClick={() => setHideEnglish((value) => !value)}
            >
              <Icon name={hideEnglish ? 'bookOpen' : 'eyeOff'} size={15} />
              {hideEnglish ? '显示英文' : '隐藏英文 · 自己拼写'}
            </button>
          </header>

          {feedbackBanner}

          <div className="jlb-reader-reading__layout">
            <aside className="jlb-reader-toc" aria-label="章节目录">
              <header className="jlb-reader-toc__heading">
                <div>
                  <h2>目录</h2>
                  <span>{activeBook.chapters.length} 章</span>
                </div>
                <span className="jlb-section-icon jlb-section-icon--purple">
                  <Icon name="bookOpen" size={16} />
                </span>
              </header>
              <div
                className="jlb-reader-toc__list"
                role="tablist"
                aria-orientation="vertical"
                aria-label="书籍章节"
              >
                {activeBook.chapters.map((chapter, index) => (
                  <button
                    key={chapter.id}
                    type="button"
                    role="tab"
                    aria-selected={chapter.id === activeChapter.id}
                    className={`jlb-reader-toc__item${
                      chapter.id === activeChapter.id ? ' is-active' : ''
                    }`}
                    onClick={() => selectChapter(chapter.id)}
                  >
                    <span className="jlb-reader-toc__number">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="jlb-reader-toc__text">
                      <strong>{chapter.titleZh}</strong>
                      <small>{chapter.title}</small>
                    </span>
                  </button>
                ))}
              </div>
            </aside>

            <section id="reader-article" className="jlb-reader-panel jlb-reader-article">
              <header className="jlb-reader-article__hero">
              <div>
                <span className="jlb-reader-article__level">
                  <Icon name="sparkles" size={13} />
                  {activeBook.level} · {activeBook.author}
                </span>
                <h2>
                  {activeBook.titleZh}
                  <small>{activeBook.title}</small>
                </h2>
                <p>{activeBook.description}</p>
              </div>
              <div className="jlb-reader-article__stats">
                <span>
                  <strong>{activeBook.chapters.length}</strong>
                  章
                </span>
                <span>
                  <strong>{activeChapter.paragraphs.length}</strong>
                  段
                </span>
              </div>
            </header>

            <div id="reader-chapter" className="jlb-reader-chapter-bar">
              <div>
                <span className="jlb-reader-chapter-bar__eyebrow">
                  Chapter {String(activeChapterIndex + 1).padStart(2, '0')}
                </span>
                <h3>
                  {activeChapter.titleZh}
                  <small>{activeChapter.title}</small>
                </h3>
              </div>
              <div className="jlb-reader-chapter-bar__actions">
                <span className="jlb-reader-chapter-bar__hint">
                  {hideEnglish
                    ? '英文已隐藏，试着根据中文拼写段落'
                    : '勾选段落，可跨章节加入同一门练习课程'}
                </span>
                <button
                  type="button"
                  className="jlb-button jlb-button--outline jlb-button--small"
                  onClick={toggleChapterSelection}
                >
                  <Icon name={allChapterSelected ? 'check' : 'plus'} size={14} />
                  {allChapterSelected ? '取消全选本章' : '全选本章'}
                </button>
              </div>
            </div>

            <ol className="jlb-reader-paragraphs">
              {activeChapter.paragraphs.map((paragraph, index) => {
                const key = paragraphKey(activeBook.id, activeChapter.id, index);
                const selected = selectedKeys.has(key);
                const entry = spelling[key];
                const isCorrect = isSpellingCorrect(entry?.value ?? '', paragraph.en);
                const revealed = Boolean(entry?.revealed);
                return (
                  <li
                    key={key}
                    className={`jlb-reader-paragraph${selected ? ' is-selected' : ''}${
                      hideEnglish && isCorrect ? ' is-correct' : ''
                    }`}
                  >
                    <div className="jlb-reader-paragraph__row">
                      <div className="jlb-reader-paragraph__text">
                        {hideEnglish ? (
                          <div
                            className={`jlb-reader-spell${isCorrect ? ' is-correct' : ''}`}
                          >
                            <p className="jlb-reader-paragraph__zh">{paragraph.zh}</p>
                            {revealed ? (
                              <p className="jlb-reader-paragraph__en is-revealed">
                                {paragraph.en}
                              </p>
                            ) : (
                              <input
                                type="text"
                                value={entry?.value ?? ''}
                                onChange={(event) =>
                                  updateSpellingValue(key, event.target.value, paragraph.en)
                                }
                                placeholder="拼写英文段落…"
                                spellCheck={false}
                                autoComplete="off"
                                autoCapitalize="off"
                                aria-label={`拼写第 ${index + 1} 段英文`}
                              />
                            )}
                            <div className="jlb-reader-spell__actions">
                              <button
                                type="button"
                                className="jlb-reader-reveal"
                                onClick={() => toggleReveal(key)}
                              >
                                <Icon name={revealed ? 'eyeOff' : 'bookOpen'} size={13} />
                                {revealed ? '隐藏答案' : '显示答案'}
                              </button>
                              {isCorrect && (
                                <span className="jlb-reader-spell__feedback is-correct">
                                  <Icon name="check" size={13} />
                                  拼写正确
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="jlb-reader-paragraph__en">{paragraph.en}</p>
                            <p className="jlb-reader-paragraph__zh">{paragraph.zh}</p>
                          </>
                        )}
                      </div>
                      <label className="jlb-reader-check" title="加入练习">
                        <input
                          type="checkbox"
                          checked={selected}
                          aria-label={`第 ${index + 1} 段加入练习`}
                          onChange={() => toggleSelect(key)}
                        />
                        <span>
                          <Icon name="check" size={12} strokeWidth={2.4} />
                        </span>
                      </label>
                    </div>
                  </li>
                );
              })}
            </ol>

            <footer className="jlb-reader-article__footer">
              <button
                type="button"
                className="jlb-button jlb-button--outline jlb-button--small"
                disabled={activeChapterIndex <= 0}
                onClick={() => goChapter(-1)}
              >
                <Icon name="chevronLeft" size={14} />
                上一章
              </button>
              <span>
                第 {activeChapterIndex + 1} / {activeBook.chapters.length} 章
              </span>
              <button
                type="button"
                className="jlb-button jlb-button--outline jlb-button--small"
                disabled={activeChapterIndex >= activeBook.chapters.length - 1}
                onClick={() => goChapter(1)}
              >
                下一章
                <Icon name="chevronRight" size={14} />
              </button>
            </footer>
            </section>
          </div>
        </>
      ) : (
        <>
          <header className="jlb-page-heading">
            <div>
              <span className="jlb-page-heading__eyebrow">
                <Icon name="book" size={15} />
                阅读端
              </span>
              <h1>读一段英文，把喜欢的段落收进练习</h1>
              <p>
                从简单的英文文学读起：点击书籍卡片打开独立阅读页，勾选段落加入自定义练习课程，也可以隐藏英文，根据中文提示自己拼写段落。
              </p>
            </div>
          </header>

          {feedbackBanner}

          <section className="jlb-reader-panel jlb-reader-shelf">
            <header className="jlb-reader-panel__heading">
              <div>
                <h2>文学书架</h2>
                <span>
                  {books.length} 本 · {totalChapters} 章 · {totalParagraphs} 段
                </span>
              </div>
              <span className="jlb-section-icon jlb-section-icon--purple">
                <Icon name="bookOpen" size={17} />
              </span>
            </header>
            <div className="jlb-reader-books">
              {books.map((book) => {
                const paragraphCount = book.chapters.reduce(
                  (sum, chapter) => sum + chapter.paragraphs.length,
                  0
                );
                const isLastRead = lastState.bookId === book.id;
                return (
                  <article
                    key={book.id}
                    role="button"
                    tabIndex={0}
                    className="jlb-course-pack jlb-reader-book"
                    onClick={() => selectBook(book)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        selectBook(book);
                      }
                    }}
                  >
                    <div className="jlb-course-pack__cover">
                      <CourseCover
                        course={{
                          id: book.id,
                          category: `${book.level} · 文学阅读`,
                          title: book.titleZh,
                          wordCount: paragraphCount,
                        }}
                        meta={`READER · ${paragraphCount} PARAGRAPHS`}
                      />
                      {isLastRead && (
                        <span className="jlb-reader-book__badge jlb-reader-book__badge--last">
                          <Icon name="bookmark" size={11} />
                          上次读到
                        </span>
                      )}
                    </div>
                    <div className="jlb-course-pack__body">
                      <div className="jlb-course-pack__title-row">
                        <h3>{book.titleZh}</h3>
                        <span>{book.level}</span>
                      </div>
                      <p className="jlb-reader-book__subtitle">
                        {book.title} · {book.author}
                      </p>
                      <div className="jlb-course-pack__meta">
                        <span>
                          {book.chapters.length} 章 · {paragraphCount} 段
                        </span>
                        <span>{isLastRead ? '继续阅读' : '开始阅读'}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="jlb-reader-panel jlb-reader-practice">
            <header className="jlb-reader-panel__heading">
              <div>
                <h2>我的自定义练习</h2>
                <span>{customCourses.length} 个课程</span>
              </div>
              <span className="jlb-section-icon jlb-section-icon--green">
                <Icon name="bookmark" size={17} />
              </span>
            </header>
            {customCourses.length === 0 ? (
              <div className="jlb-reader-custom-empty">
                <Icon name="bookmark" size={20} />
                <p>打开任意书籍，勾选喜欢的段落并点击“加入自定义练习”，即可创建自己的专属课程。</p>
              </div>
            ) : (
              <div className="jlb-reader-customs">
                {customCourses.map((course) => (
                  <article className="jlb-reader-custom" key={course.id}>
                    <div>
                      <strong>{course.title}</strong>
                      <small>
                        {course.words.length} 段 · {course.chapters?.length || 1} 章
                      </small>
                    </div>
                    <div className="jlb-reader-custom__actions">
                      <button
                        type="button"
                        className="jlb-button jlb-button--primary jlb-button--small"
                        onClick={() => onStartCourse(course, 'themes')}
                      >
                        <Icon name="play" size={13} />
                        练习
                      </button>
                      <button
                        type="button"
                        className="jlb-icon-button jlb-icon-button--small"
                        aria-label={`删除 ${course.title}`}
                        title="删除自定义课程"
                        onClick={() => deleteCustomCourse(course)}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {selectedKeys.size > 0 && (
        <div className="jlb-reader-selectbar">
          <div>
            <span className="jlb-reader-selectbar__icon">
              <Icon name="check" size={15} />
            </span>
            <span>
              <strong>已选 {selectedParagraphs.length} 段</strong>
              <small>可跨章节选择，加入同一门自定义练习课程</small>
            </span>
          </div>
          <div className="jlb-reader-selectbar__actions">
            <button
              type="button"
              className="jlb-button jlb-button--outline jlb-button--small"
              onClick={() => setSelectedKeys(new Set())}
            >
              清空选择
            </button>
            <button
              type="button"
              className="jlb-button jlb-button--primary jlb-button--small"
              onClick={openAddDialog}
            >
              <Icon name="plus" size={14} />
              加入自定义练习
            </button>
          </div>
        </div>
      )}

      {addDialogOpen && (
        <div
          className="jlb-dialog-backdrop"
          role="presentation"
          onMouseDown={() => setAddDialogOpen(false)}
        >
          <section
            className="jlb-dialog jlb-dialog--small"
            role="dialog"
            aria-modal="true"
            aria-label="加入自定义练习"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="jlb-dialog__header">
              <h2>加入自定义练习</h2>
              <button
                type="button"
                className="jlb-icon-button"
                onClick={() => setAddDialogOpen(false)}
                aria-label="关闭"
              >
                <Icon name="x" size={18} />
              </button>
            </header>
            <div className="jlb-dialog__body">
              <p className="jlb-dialog__description">
                已选择 {selectedParagraphs.length} 段，选择要加入的自定义课程。
              </p>

              {customCourses.length > 0 && (
                <>
                  <div className="jlb-reader-target-label">已有自定义课程</div>
                  <div className="jlb-reader-targets">
                    {customCourses.map((course) => (
                      <button
                        key={course.id}
                        type="button"
                        className={`jlb-reader-target${
                          addTarget === course.id ? ' is-active' : ''
                        }`}
                        onClick={() => setAddTarget(course.id)}
                      >
                        <span>
                          <strong>{course.title}</strong>
                          <small>{course.words.length} 个段落</small>
                        </span>
                        {addTarget === course.id && <Icon name="check" size={15} />}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="jlb-reader-target-label">或新建自定义课程</div>
              <button
                type="button"
                className={`jlb-reader-target jlb-reader-target--new${
                  addTarget === 'new' ? ' is-active' : ''
                }`}
                onClick={() => setAddTarget('new')}
              >
                <span>
                  <strong>新建课程</strong>
                  <small>把这 {selectedParagraphs.length} 个段落收进新课程</small>
                </span>
                {addTarget === 'new' && <Icon name="check" size={15} />}
              </button>
              {addTarget === 'new' && (
                <input
                  className="jlb-reader-name-input"
                  type="text"
                  value={newCourseName}
                  onChange={(event) => setNewCourseName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      confirmAdd();
                    }
                  }}
                  placeholder="输入课程名称，例如：伊索寓言精选段落"
                  maxLength={40}
                  autoFocus
                />
              )}

              <div className="jlb-dialog__actions">
                <button
                  type="button"
                  className="jlb-button jlb-button--outline"
                  onClick={() => setAddDialogOpen(false)}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="jlb-button jlb-button--primary"
                  disabled={!canConfirmAdd}
                  onClick={confirmAdd}
                >
                  <Icon name="plus" size={14} />
                  加入课程
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
