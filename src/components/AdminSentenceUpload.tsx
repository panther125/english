import React, { useMemo, useRef, useState } from 'react';
import type { CourseGroup, WordItem } from '../types';
import type { AppView } from './AppShell';
import {
  ADMIN_SENTENCE_CATEGORY,
  type AdminSentenceCourse,
  type PublishAdminSentenceInput,
  type PublishAdminSentenceResult,
  type UpdateAdminSentenceCourseInput,
  type UpdateAdminSentenceCourseResult,
} from '../hooks/useAdminSentenceCourses';
import {
  parseSentenceInput,
  type SentenceUploadFormatHint,
} from '../lib/sentenceUpload';
import { Icon } from './Icon';

interface Props {
  courses: AdminSentenceCourse[];
  onPublishSentences: (
    input: PublishAdminSentenceInput
  ) => PublishAdminSentenceResult;
  onUpdateCourse: (
    input: UpdateAdminSentenceCourseInput
  ) => UpdateAdminSentenceCourseResult;
  onDeleteCourse: (courseId: string) => void;
  onStartCourse: (course: CourseGroup) => void;
  onNavigate: (view: AppView) => void;
}

interface FeedbackState {
  tone: 'success' | 'error';
  message: string;
  course?: AdminSentenceCourse;
}

interface EditChapterState {
  key: string;
  id?: string;
  title: string;
  text: string;
}

type TargetMode = 'new' | 'existing';

const ADMIN_PASSWORD = 'panther';
const ADMIN_UNLOCK_STORAGE_KEY = 'julebu_admin_unlocked_v1';

function readAdminUnlocked(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_UNLOCK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function getWordKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function formatWordForEdit(word: WordItem): string {
  return word.zh ? `${word.en} | ${word.zh}` : word.en;
}

const SAMPLE_SENTENCES = [
  'The early bird catches the worm. | 早起的鸟儿有虫吃。',
  'Practice makes perfect. | 熟能生巧。',
  'Every cloud has a silver lining. | 黑暗中总有一线光明。',
].join('\n');

function formatUploadDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleDateString();
  }
}

async function readFileText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  let text = new TextDecoder('utf-8').decode(buffer);
  if (text.includes('\uFFFD')) {
    try {
      const fallback = new TextDecoder('gb18030').decode(buffer);
      if (!fallback.includes('\uFFFD')) text = fallback;
    } catch {
      // Keep the UTF-8 decoding result when this encoding is unavailable.
    }
  }
  return text.replace(/^\uFEFF/, '');
}

export const AdminSentenceUpload: React.FC<Props> = ({
  courses,
  onPublishSentences,
  onUpdateCourse,
  onDeleteCourse,
  onStartCourse,
  onNavigate,
}) => {
  const [unlocked, setUnlocked] = useState(readAdminUnlocked);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editChapters, setEditChapters] = useState<EditChapterState[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const editChapterSeqRef = useRef(0);
  const [targetMode, setTargetMode] = useState<TargetMode>('new');
  const [targetCourseId, setTargetCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [formatHint, setFormatHint] = useState<SentenceUploadFormatHint>('text');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLElement>(null);

  const isExistingTarget = targetMode === 'existing' && courses.length > 0;
  const selectedCourse =
    courses.find((course) => course.id === targetCourseId) ?? courses[0] ?? null;
  const nextChapterOrder =
    isExistingTarget && selectedCourse
      ? selectedCourse.chapters.reduce(
          (maxOrder, chapter) => Math.max(maxOrder, chapter.order),
          0
        ) + 1
      : 1;
  const defaultChapterTitle = `第 ${nextChapterOrder} 章`;

  const parsed = useMemo(
    () => parseSentenceInput(sourceText, formatHint),
    [sourceText, formatHint]
  );
  const missingZhCount = useMemo(
    () => parsed.sentences.filter((sentence) => !sentence.zh).length,
    [parsed.sentences]
  );
  const canPublish =
    parsed.sentences.length > 0 &&
    (isExistingTarget ? Boolean(selectedCourse) : title.trim().length > 0);
  const feedbackCourse = feedback?.course ?? null;
  const totalChapters = useMemo(
    () => courses.reduce((sum, course) => sum + course.chapters.length, 0),
    [courses]
  );
  const editingCourse = editingCourseId
    ? courses.find((course) => course.id === editingCourseId) ?? null
    : null;

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileError(null);
    setFeedback(null);
    try {
      if (file.size > 2 * 1024 * 1024) {
        setFileError('文件过大，请选择 2MB 以内的文本、CSV 或 JSON 文件。');
        return;
      }
      const text = await readFileText(file);
      const lowerName = file.name.toLowerCase();
      const hint: SentenceUploadFormatHint = lowerName.endsWith('.json')
        ? 'json'
        : lowerName.endsWith('.csv')
          ? 'csv'
          : 'text';
      const fileParsed = parseSentenceInput(text, hint);
      setFormatHint(hint);
      setSourceText(text);
      setFileName(file.name);
      if (fileParsed.metaTitle) {
        if (isExistingTarget) {
          if (!chapterTitle.trim()) setChapterTitle(fileParsed.metaTitle);
        } else if (!title.trim()) {
          setTitle(fileParsed.metaTitle);
        }
      }
      if (!isExistingTarget && !description.trim() && fileParsed.metaDescription) {
        setDescription(fileParsed.metaDescription);
      }
    } catch {
      setFileError('文件读取失败，请确认文件内容为文本格式后重试。');
    }
  };

  const handleUseSample = () => {
    if (!isExistingTarget) {
      setTitle('管理员示例句子');
      setDescription('用于体验句子上传与句子拼写练习。');
    }
    setChapterTitle('示例章节');
    setSourceText(SAMPLE_SENTENCES);
    setFormatHint('text');
    setFileName('');
    setFileError(null);
    setFeedback(null);
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setChapterTitle('');
    setSourceText('');
    setFormatHint('text');
    setFileName('');
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePublish = () => {
    if (!canPublish) return;
    const words = parsed.sentences.map((sentence) => ({
      en: sentence.en,
      zh: sentence.zh,
      ...(sentence.ipa ? { ipa: sentence.ipa } : {}),
    }));
    const result = isExistingTarget && selectedCourse
      ? onPublishSentences({
          courseId: selectedCourse.id,
          chapterTitle,
          words,
        })
      : onPublishSentences({ title, description, chapterTitle, words });
    if (result.added === 0 || !result.chapter) {
      setFeedback({
        tone: 'error',
        message: isExistingTarget
          ? '这些句子都已存在于所选课程中，没有新增可发布的句子。'
          : '没有可发布的句子，请检查输入内容后重试。',
      });
      return;
    }
    const notes: string[] = [];
    if (parsed.duplicates > 0) notes.push(`跳过 ${parsed.duplicates} 条重复`);
    if (result.skipped > 0) {
      notes.push(`跳过 ${result.skipped} 条已存在于课程中的句子`);
    }
    if (parsed.issues.length > 0) {
      notes.push(`忽略 ${parsed.issues.length} 条格式错误`);
    }
    const suffix =
      notes.length > 0 ? `（${notes.join('，')}）` : '';
    setFeedback({
      tone: 'success',
      message: result.created
        ? `已创建课程包《${result.course.title}》，章节“${result.chapter.title}”收录 ${result.added} 句${suffix}。可在课程包中继续练习。`
        : `已向《${result.course.title}》添加章节“${result.chapter.title}”，收录 ${result.added} 句${suffix}。可在“我的课程包 → 管理员上传”中查看。`,
      course: result.course,
    });
    handleReset();
  };

  const handleDelete = (course: AdminSentenceCourse) => {
    const confirmed = window.confirm(
      `确定删除《${course.title}》吗？其中 ${course.chapters.length} 个章节、${course.words.length} 个句子也会一并移除。`
    );
    if (!confirmed) return;
    onDeleteCourse(course.id);
    if (feedback?.course?.id === course.id) setFeedback(null);
    if (editingCourseId === course.id) {
      setEditingCourseId(null);
      setEditError(null);
    }
    if (courses.length <= 1) {
      setTargetMode('new');
      setTargetCourseId('');
    } else if (targetCourseId === course.id || selectedCourse?.id === course.id) {
      setTargetCourseId('');
    }
  };

  const handleAppendToCourse = (course: AdminSentenceCourse) => {
    setTargetMode('existing');
    setTargetCourseId(course.id);
    setFeedback(null);
    formRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const handleUnlock = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.trim() !== ADMIN_PASSWORD) {
      setPasswordError(true);
      return;
    }
    try {
      sessionStorage.setItem(ADMIN_UNLOCK_STORAGE_KEY, '1');
    } catch {
      // The page stays unlocked for the current session even without storage.
    }
    setPassword('');
    setPasswordError(false);
    setUnlocked(true);
  };

  const handleOpenEdit = (course: AdminSentenceCourse) => {
    setEditingCourseId(course.id);
    setEditTitle(course.title);
    setEditDescription(course.description ?? '');
    setEditError(null);
    setEditChapters(
      course.chapters.map((chapter) => {
        const chapterWords = course.words.slice(
          chapter.wordStart,
          chapter.wordStart + chapter.wordCount
        );
        return {
          key: chapter.id,
          id: chapter.id,
          title: chapter.title,
          text: chapterWords.map(formatWordForEdit).join('\n'),
        };
      })
    );
    setFeedback(null);
  };

  const handleCloseEdit = () => {
    setEditingCourseId(null);
    setEditError(null);
  };

  const handleAddEditChapter = () => {
    editChapterSeqRef.current += 1;
    const nextOrder = editChapters.length + 1;
    setEditChapters((current) => [
      ...current,
      {
        key: `new-${Date.now()}-${editChapterSeqRef.current}`,
        title: `第 ${nextOrder} 章`,
        text: '',
      },
    ]);
  };

  const handleRemoveEditChapter = (index: number) => {
    if (editChapters.length <= 1) return;
    setEditChapters((current) => current.filter((_, chapterIndex) => chapterIndex !== index));
    setEditError(null);
  };

  const handleEditChapterChange = (
    index: number,
    patch: Partial<Pick<EditChapterState, 'title' | 'text'>>
  ) => {
    setEditChapters((current) =>
      current.map((chapter, chapterIndex) =>
        chapterIndex === index ? { ...chapter, ...patch } : chapter
      )
    );
    setEditError(null);
  };

  const handleSaveEdit = () => {
    if (!editingCourse) return;
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setEditError('请填写课程名称。');
      return;
    }
    const ipaLookup = new Map<string, string>();
    for (const word of editingCourse.words) {
      if (word.ipa) ipaLookup.set(getWordKey(word.en), word.ipa);
    }
    const chapterInputs: UpdateAdminSentenceCourseInput['chapters'] = [];
    for (let index = 0; index < editChapters.length; index += 1) {
      const chapter = editChapters[index];
      const chapterParsed = parseSentenceInput(chapter.text, 'text');
      if (chapterParsed.sentences.length === 0) {
        setEditError(
          `第 ${index + 1} 章没有可保存的句子，请按“英文句子 | 中文翻译”格式填写。`
        );
        return;
      }
      const words: WordItem[] = chapterParsed.sentences.map((sentence) => {
        const ipa =
          sentence.ipa || ipaLookup.get(getWordKey(sentence.en)) || '';
        return {
          en: sentence.en,
          zh: sentence.zh,
          ...(ipa ? { ipa } : {}),
        };
      });
      chapterInputs.push({
        ...(chapter.id ? { id: chapter.id } : {}),
        title: chapter.title.trim() || `第 ${index + 1} 章`,
        words,
      });
    }
    const result = onUpdateCourse({
      courseId: editingCourse.id,
      title: trimmedTitle,
      description: editDescription,
      chapters: chapterInputs,
    });
    if (!result.course) {
      setEditError('没有可保存的章节内容，请检查后重试。');
      return;
    }
    setEditingCourseId(null);
    setEditError(null);
    setFeedback({
      tone: 'success',
      message: `已更新课程包《${result.course.title}》，共 ${result.course.chapters.length} 章、${result.course.words.length} 句${
        result.skipped > 0
          ? `（跳过 ${result.skipped} 条重复或无效句子）`
          : ''
      }。`,
      course: result.course,
    });
  };

  if (!unlocked) {
    return (
      <div className="jlb-secondary-page jlb-admin-page">
        <header className="jlb-page-heading">
          <div>
            <span className="jlb-page-heading__eyebrow">
              <Icon name="upload" size={15} />
              管理后台
            </span>
            <h1>管理员上传句子</h1>
            <p>
              批量导入英文句子与中文翻译，可创建新的课程包，也可以把本次内容追加为已有课程的新章节。上传内容保存在当前浏览器，不会上传到服务器。
            </p>
          </div>
          <div className="jlb-page-heading__actions">
            <button
              type="button"
              className="jlb-button jlb-button--outline"
              onClick={() => onNavigate('courses')}
            >
              <Icon name="bookOpen" size={16} />
              查看课程包
            </button>
          </div>
        </header>

        <section className="jlb-settings-card jlb-admin-unlock">
          <span className="jlb-admin-unlock__icon">
            <Icon name="lock" size={26} />
          </span>
          <h2>验证管理员密码</h2>
          <p>新建课程包、上传句子和修改课程内容前，请输入管理员密码。</p>
          <form className="jlb-admin-unlock__form" onSubmit={handleUnlock}>
            <input
              className="jlb-admin-input"
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError(false);
              }}
              placeholder="请输入管理员密码"
              aria-label="管理员密码"
              autoComplete="off"
              autoFocus
            />
            <button
              type="submit"
              className="jlb-button jlb-button--primary"
              disabled={!password.trim()}
            >
              <Icon name="lock" size={15} />
              验证并进入
            </button>
          </form>
          {passwordError && (
            <div className="jlb-admin-unlock__error" role="alert">
              密码不正确，请重新输入。
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="jlb-secondary-page jlb-admin-page">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name="upload" size={15} />
            管理后台
          </span>
          <h1>管理员上传句子</h1>
          <p>
            批量导入英文句子与中文翻译，可创建新的课程包，也可以把本次内容追加为已有课程的新章节。上传内容保存在当前浏览器，不会上传到服务器。
          </p>
        </div>
        <div className="jlb-page-heading__actions">
          <button
            type="button"
            className="jlb-button jlb-button--outline"
            onClick={() => onNavigate('courses')}
          >
            <Icon name="bookOpen" size={16} />
            查看课程包
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className={`jlb-admin-feedback jlb-admin-feedback--${feedback.tone}`}
          role={feedback.tone === 'error' ? 'alert' : 'status'}
        >
          <span className="jlb-admin-feedback__icon">
            <Icon name={feedback.tone === 'success' ? 'check' : 'x'} size={15} />
          </span>
          <span>{feedback.message}</span>
          {feedbackCourse && (
            <button
              type="button"
              className="jlb-button jlb-button--outline jlb-button--small"
              onClick={() => onStartCourse(feedbackCourse)}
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
      )}

      <div className="jlb-admin-grid">
        <section className="jlb-settings-card jlb-admin-card" ref={formRef}>
          <div className="jlb-settings-card__heading">
            <span className="jlb-section-icon jlb-section-icon--purple">
              <Icon name="edit" size={18} />
            </span>
            <div>
              <h2>上传句子内容</h2>
              <p>支持直接粘贴文本，或导入 TXT / CSV / JSON 文件</p>
            </div>
          </div>

          <div className="jlb-admin-field">
            <label>发布到</label>
            <div className="jlb-admin-targets" role="radiogroup" aria-label="发布到">
              <button
                type="button"
                role="radio"
                aria-checked={!isExistingTarget}
                className={`jlb-admin-target${!isExistingTarget ? ' is-active' : ''}`}
                onClick={() => setTargetMode('new')}
              >
                <span className="jlb-admin-target__icon">
                  <Icon name="plus" size={15} />
                </span>
                <span>
                  <strong>新建课程包</strong>
                  <em>本次内容作为新课程的第 1 章</em>
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isExistingTarget}
                disabled={courses.length === 0}
                className={`jlb-admin-target${isExistingTarget ? ' is-active' : ''}`}
                onClick={() => {
                  setTargetMode('existing');
                  if (!targetCourseId && courses[0]) {
                    setTargetCourseId(courses[0].id);
                  }
                }}
              >
                <span className="jlb-admin-target__icon">
                  <Icon name="bookmark" size={15} />
                </span>
                <span>
                  <strong>加入已有课程</strong>
                  <em>
                    {courses.length > 0
                      ? '本次内容成为所选课程的新章节'
                      : '还没有已上传课程，请先新建'}
                  </em>
                </span>
              </button>
            </div>
          </div>

          {isExistingTarget ? (
            <div className="jlb-admin-field">
              <label htmlFor="admin-target-course">
                目标课程 <em>必填</em>
              </label>
              <select
                id="admin-target-course"
                className="jlb-admin-input jlb-admin-select"
                value={selectedCourse?.id ?? ''}
                onChange={(event) => setTargetCourseId(event.target.value)}
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}（{course.chapters.length} 章 · {course.words.length} 句）
                  </option>
                ))}
              </select>
              {selectedCourse && (
                <div className="jlb-admin-target-summary">
                  <span>
                    已有 {selectedCourse.chapters.length} 章 ·{' '}
                    {selectedCourse.words.length} 句
                  </span>
                  {selectedCourse.chapters.length > 0 && (
                    <span>
                      最近章节：
                      {selectedCourse.chapters[selectedCourse.chapters.length - 1].title}
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="jlb-admin-field">
                <label htmlFor="admin-course-title">
                  课程名称 <em>必填</em>
                </label>
                <input
                  id="admin-course-title"
                  className="jlb-admin-input"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="例如：每日职场英语 20 句"
                  maxLength={60}
                />
              </div>

              <div className="jlb-admin-field">
                <label htmlFor="admin-course-description">
                  课程说明 <span>可选</span>
                </label>
                <input
                  id="admin-course-description"
                  className="jlb-admin-input"
                  type="text"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="用一句话说明课程内容和适合人群"
                  maxLength={160}
                />
              </div>
            </>
          )}

          <div className="jlb-admin-field">
            <label htmlFor="admin-chapter-title">
              章节名称 <span>可选</span>
            </label>
            <input
              id="admin-chapter-title"
              className="jlb-admin-input"
              type="text"
              value={chapterTitle}
              onChange={(event) => setChapterTitle(event.target.value)}
              placeholder={
                isExistingTarget
                  ? `默认：${defaultChapterTitle}`
                  : '默认：第 1 章'
              }
              maxLength={40}
            />
          </div>

          <div className="jlb-admin-field">
            <label htmlFor="admin-sentence-text">句子列表</label>
            <textarea
              id="admin-sentence-text"
              className="jlb-admin-textarea"
              value={sourceText}
              onChange={(event) => {
                setSourceText(event.target.value);
                setFileName('');
                setFileError(null);
              }}
              placeholder={
                '每行一句，格式：英文句子 | 中文翻译\n例如：\nThe early bird catches the worm. | 早起的鸟儿有虫吃。\nPractice makes perfect. | 熟能生巧。'
              }
              spellCheck={false}
            />
          </div>

          <div className="jlb-admin-toolbar">
            <label className="jlb-button jlb-button--outline jlb-admin-file">
              <Icon name="upload" size={15} />
              <span className="jlb-admin-file__label">
                {fileName ? `已选择：${fileName}` : '选择文件'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,.json,.md,text/plain,text/csv,application/json"
                onChange={handleFileChange}
              />
            </label>
            <button
              type="button"
              className="jlb-button jlb-button--outline"
              onClick={handleUseSample}
            >
              <Icon name="sparkles" size={15} />
              填入示例
            </button>
            {(sourceText || title || description || chapterTitle) && (
              <button
                type="button"
                className="jlb-button jlb-button--outline"
                onClick={handleReset}
              >
                <Icon name="x" size={14} />
                清空
              </button>
            )}
          </div>

          {fileError && (
            <div className="jlb-admin-feedback jlb-admin-feedback--error" role="alert">
              <span className="jlb-admin-feedback__icon">
                <Icon name="x" size={15} />
              </span>
              <span>{fileError}</span>
            </div>
          )}

          <div className="jlb-admin-hint">
            <strong>格式说明</strong>
            <p>
              文本：每行一句，使用 <code>英文 | 中文</code> 或 <code>Tab</code>{' '}
              分隔；<code>#</code> 开头的行会被忽略。
            </p>
            <p>
              CSV：支持 <code>en,zh</code>、<code>English,Chinese</code> 或{' '}
              <code>句子,翻译</code> 表头，也支持无表头的两列文件；JSON：支持{' '}
              <code>[{`{"en":"...","zh":"..."}`}]</code> 或包含{' '}
              <code>sentences</code> 数组的对象。
            </p>
          </div>
        </section>

        <section className="jlb-settings-card jlb-admin-card">
          <div className="jlb-settings-card__heading">
            <span className="jlb-section-icon jlb-section-icon--blue">
              <Icon name="search" size={18} />
            </span>
            <div>
              <h2>解析预览</h2>
              <p>发布前确认句子和翻译是否正确</p>
            </div>
          </div>

          <div className="jlb-admin-stats">
            <span className="jlb-admin-stat">
              <strong>{parsed.sentences.length}</strong> 可发布
            </span>
            <span className={`jlb-admin-stat${parsed.duplicates > 0 ? ' is-warning' : ''}`}>
              <strong>{parsed.duplicates}</strong> 重复
            </span>
            <span className={`jlb-admin-stat${parsed.issues.length > 0 ? ' is-error' : ''}`}>
              <strong>{parsed.issues.length}</strong> 格式错误
            </span>
            <span className={`jlb-admin-stat${missingZhCount > 0 ? ' is-warning' : ''}`}>
              <strong>{missingZhCount}</strong> 缺少翻译
            </span>
          </div>

          {parsed.sentences.length === 0 ? (
            <div className="jlb-admin-preview-empty">
              <Icon name="edit" size={20} />
              <p>粘贴句子或选择文件后，这里会显示解析结果。</p>
            </div>
          ) : (
            <ol className="jlb-admin-preview-list">
              {parsed.sentences.map((sentence) => (
                <li
                  className="jlb-admin-preview-item"
                  key={`${sentence.line}-${sentence.en}`}
                >
                  <div className="jlb-admin-preview-item__meta">
                    <span>#{sentence.line}</span>
                    {sentence.warnings.length > 0 && (
                      <em>{sentence.warnings.join(' · ')}</em>
                    )}
                  </div>
                  <strong>{sentence.en}</strong>
                  <p>{sentence.zh || '（没有中文翻译）'}</p>
                </li>
              ))}
            </ol>
          )}

          {parsed.issues.length > 0 && (
            <div className="jlb-admin-issues">
              <strong>发布时会忽略以下行</strong>
              <ul>
                {parsed.issues.slice(0, 6).map((issue, index) => (
                  <li key={`${issue.line}-${index}`}>
                    第 {issue.line} 行：{issue.message}
                    {issue.raw
                      ? `（${
                          issue.raw.length > 50
                            ? `${issue.raw.slice(0, 50)}…`
                            : issue.raw
                        }）`
                      : ''}
                  </li>
                ))}
                {parsed.issues.length > 6 && (
                  <li>还有 {parsed.issues.length - 6} 条错误未显示…</li>
                )}
              </ul>
            </div>
          )}

          <div className="jlb-admin-destination">
            <Icon name={isExistingTarget ? 'bookmark' : 'plus'} size={14} />
            {isExistingTarget && selectedCourse ? (
              <span>
                将把 {parsed.sentences.length} 句追加到《{selectedCourse.title}》，作为章节“
                {chapterTitle.trim() || defaultChapterTitle}”
              </span>
            ) : (
              <span>
                将创建新课程包《{title.trim() || '未命名'}》，章节“
                {chapterTitle.trim() || '第 1 章'}”收录 {parsed.sentences.length} 句
              </span>
            )}
          </div>

          <div className="jlb-admin-actions">
            <button
              type="button"
              className="jlb-button jlb-button--primary"
              disabled={!canPublish}
              onClick={handlePublish}
            >
              <Icon name="plus" size={15} />
              {isExistingTarget ? '追加为章节' : '发布新课程'}
              {parsed.sentences.length > 0 ? `（${parsed.sentences.length} 句）` : ''}
            </button>
          </div>
        </section>
      </div>

      <section className="jlb-settings-card jlb-admin-manage">
        <div className="jlb-admin-manage__heading">
          <div className="jlb-settings-card__heading">
            <span className="jlb-section-icon jlb-section-icon--green">
              <Icon name="bookmark" size={18} />
            </span>
            <div>
              <h2>已上传的句子课程</h2>
              <p>
                {courses.length} 门课程 · {totalChapters} 个章节 · 保存在当前浏览器
              </p>
            </div>
          </div>
          {courses.length > 0 && (
            <button
              type="button"
              className="jlb-button jlb-button--outline jlb-button--small"
              onClick={() => onNavigate('courses')}
            >
              全部课程包
              <Icon name="arrowRight" size={14} />
            </button>
          )}
        </div>

        {courses.length === 0 ? (
          <div className="jlb-admin-empty">
            <Icon name="bookmark" size={20} />
            <p>
              还没有上传句子。完成左侧表单并发布后，课程会出现在这里，也会同步到“我的课程包 → 管理员上传”。
            </p>
          </div>
        ) : (
          <div className="jlb-admin-course-list">
            {courses.map((course) => (
              <article className="jlb-admin-course" key={course.id}>
                <div className="jlb-admin-course__heading">
                  <div>
                    <span className="jlb-admin-course__category">
                      {ADMIN_SENTENCE_CATEGORY}
                    </span>
                    <h3>{course.title}</h3>
                    {course.description && <p>{course.description}</p>}
                  </div>
                  <button
                    type="button"
                    className="jlb-icon-button jlb-icon-button--small"
                    aria-label={`删除 ${course.title}`}
                    title="删除课程"
                    onClick={() => handleDelete(course)}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>

                <div className="jlb-admin-course__meta">
                  <span>{course.words.length} 句</span>
                  <span>{course.chapters.length} 章</span>
                  <span>上传于 {formatUploadDate(course.createdAt)}</span>
                </div>

                <ul className="jlb-admin-course__chapters">
                  {course.chapters.map((chapter) => {
                    const firstWord = course.words[chapter.wordStart];
                    return (
                      <li key={chapter.id}>
                        <div className="jlb-admin-course__chapter-head">
                          <strong>{chapter.title}</strong>
                          <span>{chapter.wordCount} 句</span>
                        </div>
                        {firstWord && <em>{firstWord.en}</em>}
                      </li>
                    );
                  })}
                </ul>

                <div className="jlb-admin-course__actions">
                  <button
                    type="button"
                    className="jlb-button jlb-button--primary jlb-button--small"
                    onClick={() => onStartCourse(course)}
                  >
                    <Icon name="play" size={13} />
                    开始练习
                  </button>
                  <button
                    type="button"
                    className="jlb-button jlb-button--outline jlb-button--small"
                    onClick={() => handleAppendToCourse(course)}
                  >
                    <Icon name="plus" size={13} />
                    追加章节
                  </button>
                  <button
                    type="button"
                    className="jlb-button jlb-button--outline jlb-button--small"
                    onClick={() => handleOpenEdit(course)}
                  >
                    <Icon name="edit" size={13} />
                    编辑
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {editingCourse && (
        <div
          className="jlb-dialog-backdrop"
          role="presentation"
          onMouseDown={handleCloseEdit}
        >
          <section
            className="jlb-dialog jlb-dialog--large"
            role="dialog"
            aria-modal="true"
            aria-label={`编辑课程 ${editingCourse.title}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="jlb-dialog__header">
              <h2>编辑课程包</h2>
              <button
                type="button"
                className="jlb-icon-button"
                aria-label="关闭编辑"
                onClick={handleCloseEdit}
              >
                <Icon name="x" size={18} />
              </button>
            </header>
            <div className="jlb-dialog__body">
              <div className="jlb-admin-field">
                <label htmlFor="admin-edit-title">
                  课程名称 <em>必填</em>
                </label>
                <input
                  id="admin-edit-title"
                  className="jlb-admin-input"
                  type="text"
                  value={editTitle}
                  onChange={(event) => {
                    setEditTitle(event.target.value);
                    setEditError(null);
                  }}
                  maxLength={60}
                />
              </div>
              <div className="jlb-admin-field">
                <label htmlFor="admin-edit-description">
                  课程说明 <span>可选</span>
                </label>
                <input
                  id="admin-edit-description"
                  className="jlb-admin-input"
                  type="text"
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                  maxLength={160}
                />
              </div>

              <div className="jlb-admin-edit__chapters-head">
                <div>
                  <strong>章节与句子</strong>
                  <span>每行一句，格式：英文句子 | 中文翻译</span>
                </div>
                <button
                  type="button"
                  className="jlb-button jlb-button--outline jlb-button--small"
                  onClick={handleAddEditChapter}
                >
                  <Icon name="plus" size={13} />
                  添加章节
                </button>
              </div>

              <div className="jlb-admin-edit__chapters">
                {editChapters.map((chapter, index) => {
                  const chapterParsed = parseSentenceInput(chapter.text, 'text');
                  return (
                    <article className="jlb-admin-edit__chapter" key={chapter.key}>
                      <div className="jlb-admin-edit__chapter-head">
                        <span className="jlb-admin-edit__chapter-index">
                          第 {index + 1} 章
                        </span>
                        <input
                          className="jlb-admin-input"
                          type="text"
                          value={chapter.title}
                          onChange={(event) =>
                            handleEditChapterChange(index, {
                              title: event.target.value,
                            })
                          }
                          placeholder={`章节名称，默认第 ${index + 1} 章`}
                          aria-label={`第 ${index + 1} 章名称`}
                          maxLength={40}
                        />
                        <span className="jlb-admin-edit__count">
                          {chapterParsed.sentences.length} 句
                        </span>
                        <button
                          type="button"
                          className="jlb-icon-button jlb-icon-button--small"
                          disabled={editChapters.length <= 1}
                          aria-label={`删除第 ${index + 1} 章`}
                          title="删除章节"
                          onClick={() => handleRemoveEditChapter(index)}
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                      <textarea
                        className="jlb-admin-textarea jlb-admin-edit__textarea"
                        value={chapter.text}
                        onChange={(event) =>
                          handleEditChapterChange(index, {
                            text: event.target.value,
                          })
                        }
                        aria-label={`第 ${index + 1} 章句子`}
                        placeholder={
                          '每行一句，格式：英文句子 | 中文翻译\n例如：\nThe early bird catches the worm. | 早起的鸟儿有虫吃。'
                        }
                        spellCheck={false}
                      />
                      {chapterParsed.issues.length > 0 && (
                        <div className="jlb-admin-edit__issues">
                          将忽略 {chapterParsed.issues.length} 行格式错误（第{' '}
                          {chapterParsed.issues[0].line} 行：
                          {chapterParsed.issues[0].message}）
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {editError && (
                <div
                  className="jlb-admin-feedback jlb-admin-feedback--error jlb-admin-edit__error"
                  role="alert"
                >
                  <span className="jlb-admin-feedback__icon">
                    <Icon name="x" size={15} />
                  </span>
                  <span>{editError}</span>
                </div>
              )}

              <div className="jlb-dialog__actions">
                <button
                  type="button"
                  className="jlb-button jlb-button--outline"
                  onClick={handleCloseEdit}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="jlb-button jlb-button--primary"
                  onClick={handleSaveEdit}
                >
                  <Icon name="check" size={15} />
                  保存修改
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
