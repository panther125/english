import React, { useMemo, useState } from 'react';
import type { CourseSummary } from '../types';
import type { AppView } from './AppShell';
import type { PracticeMode } from '../hooks/useLearningActivity';
import { CUSTOM_COURSE_CATEGORY } from '../hooks/useCustomCourses';
import { ADMIN_SENTENCE_CATEGORY } from '../hooks/useAdminSentenceCourses';
import { getCourseProgressStats, type CourseProgress } from '../hooks/useLocalProgress';
import { CourseCover } from './CourseCover';
import { Icon, type IconName } from './Icon';

interface Props {
  courseEntries: CourseSummary[];
  myCourseIds: string[];
  progress: Record<string, CourseProgress>;
  onSelectCourse: (course: CourseSummary, mode: PracticeMode) => void;
  onAddCoursePack: (courseId: string) => void;
  onRemoveCoursePack: (courseId: string) => void;
  onNavigate: (view: AppView) => void;
}

type CourseFilter =
  | 'all'
  | 'university'
  | 'literature'
  | 'movies'
  | 'exam'
  | PracticeMode
  | 'admin';

const MODE_TABS: Array<{ key: CourseFilter; label: string; icon: IconName }> = [
  { key: 'all', label: '全部', icon: 'bookOpen' },
  { key: 'university', label: '大学英语', icon: 'award' },
  { key: 'literature', label: '文学经典', icon: 'bookmark' },
  { key: 'movies', label: '影视英语', icon: 'play' },
  { key: 'exam', label: '考试作文', icon: 'edit' },
  { key: 'themes', label: '主题句式', icon: 'sparkles' },
  { key: 'dictation', label: '场景单词', icon: 'book' },
  { key: 'admin', label: ADMIN_SENTENCE_CATEGORY, icon: 'upload' },
];

const PAGE_SIZE = 12;

export const CourseLibrary: React.FC<Props> = ({
  courseEntries,
  myCourseIds,
  progress,
  onSelectCourse,
  onAddCoursePack,
  onRemoveCoursePack,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<CourseFilter>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredEntries = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return courseEntries.filter((entry) => {
      const isAdminEntry =
        entry.collection === 'admin' ||
        entry.category === ADMIN_SENTENCE_CATEGORY;
      if (mode === 'admin') {
        if (!isAdminEntry) return false;
      } else if (!myCourseIds.includes(entry.id)) {
        return false;
      }
      if (mode === 'university' && entry.category !== '大学英语') return false;
      if (mode === 'literature' && entry.category !== '文学经典') return false;
      if (mode === 'movies' && entry.category !== '影视英语') return false;
      if (mode === 'exam' && entry.category !== '考试作文') return false;
      if (
        mode !== 'all' &&
        mode !== 'university' &&
        mode !== 'literature' &&
        mode !== 'movies' &&
        mode !== 'exam' &&
        mode !== 'admin' &&
        entry.mode !== mode
      ) {
        return false;
      }
      if (!keyword) return true;
      return (
        entry.title.toLowerCase().includes(keyword) ||
        entry.category.toLowerCase().includes(keyword)
      );
    });
  }, [courseEntries, mode, myCourseIds, search]);
  const visibleEntries = filteredEntries.slice(0, visibleCount);
  const hasMore = filteredEntries.length > visibleEntries.length;

  const completedCount = courseEntries.filter(
    (entry) => myCourseIds.includes(entry.id) && progress[entry.id]?.completed
  ).length;

  return (
    <div className="jlb-library">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name="bookOpen" size={15} />
            学习中心
          </span>
          <h1>我的课程包</h1>
          <p>已加入 {myCourseIds.length} 个课程包，已完成 {completedCount} 个，数量不限。</p>
        </div>
        <div className="jlb-page-heading__actions">
          <button
            type="button"
            className="jlb-button jlb-button--outline"
            onClick={() => onNavigate('settings')}
          >
            <Icon name="settings" size={16} />
            发音设置
          </button>
          <button
            type="button"
            className="jlb-button jlb-button--primary"
            onClick={() => onNavigate('essays')}
          >
            <Icon name="edit" size={16} />
            作文赏析
          </button>
        </div>
      </header>

      <div className="jlb-library__toolbar">
        <div className="jlb-library__tabs">
          {MODE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={mode === tab.key ? 'is-active' : ''}
              onClick={() => {
                setMode(tab.key);
                setVisibleCount(PAGE_SIZE);
              }}
            >
              <Icon name={tab.icon} size={15} />
              {tab.label}
            </button>
          ))}
        </div>
        <label className="jlb-search-field">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="搜索课程包"
          />
        </label>
      </div>

      {myCourseIds.length === 0 ? (
        <div className="jlb-empty-state">
          <span className="jlb-empty-state__icon">
            <Icon name="bookOpen" size={30} />
          </span>
          <h2>还没有添加课程包</h2>
          <p>可以先到作文赏析阅读双语范文，课程包会默认加入学习中心。</p>
          <button
            type="button"
            className="jlb-button jlb-button--primary"
            onClick={() => onNavigate('essays')}
          >
            浏览作文赏析
            <Icon name="arrowRight" size={15} />
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="jlb-empty-state jlb-empty-state--small">
          <span className="jlb-empty-state__icon">
            <Icon name="search" size={25} />
          </span>
          <h2>没有找到匹配的课程包</h2>
          <p>换一个关键词，或切换课程分类再试试。</p>
        </div>
      ) : (
        <div className="jlb-library-grid">
          {visibleEntries.map((entry) => {
            const total = entry.wordCount;
            const stats = progress[entry.id];
            const { done, percent, completed } = getCourseProgressStats(stats, total);
            const isAdminEntry =
              entry.collection === 'admin' ||
              entry.category === ADMIN_SENTENCE_CATEGORY;
            const added = isAdminEntry || myCourseIds.includes(entry.id);

            return (
              <article className="jlb-library-card" key={entry.id}>
                <div
                  className="jlb-library-card__cover"
                  onClick={() => {
                    if (added) onSelectCourse(entry, entry.mode);
                  }}
                >
                  <CourseCover course={entry} />
                  {completed && (
                    <span className="jlb-library-card__completed">
                      <Icon name="check" size={13} strokeWidth={2.5} />
                      已完成
                    </span>
                  )}
                  {entry.category !== ADMIN_SENTENCE_CATEGORY && (
                    <button
                      type="button"
                      className="jlb-library-card__remove"
                      onClick={(event) => {
                        event.stopPropagation();
                        onRemoveCoursePack(entry.id);
                      }}
                      aria-label={`移除 ${entry.title}`}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </div>
                <div className="jlb-library-card__body">
                  <div className="jlb-library-card__meta">
                    <span>{entry.category}</span>
                    <span>
                      {entry.chapterCount} 章 · {total} 个词句
                    </span>
                  </div>
                  <h2>{entry.title}</h2>
                  {added ? (
                    <>
                      <div className="jlb-library-card__progress-label">
                        <span>{completed ? '已完成' : done > 0 ? '学习中' : '待开始'}</span>
                        <strong>{percent}%</strong>
                      </div>
                      <div className="jlb-progress jlb-progress--thin">
                        <span style={{ width: `${percent}%` }} />
                      </div>
                      <button
                        type="button"
                        className="jlb-button jlb-button--primary jlb-button--full"
                        onClick={() => onSelectCourse(entry, entry.mode)}
                      >
                        <Icon name="play" size={14} />
                        {done > 0 ? '继续学习' : '开始学习'}
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="jlb-library-card__description">
                        {entry.category === '考试作文'
                          ? '按小学、初中、高中、大学分阶段选编范文，逐句练习考试写作表达。'
                          : entry.category === ADMIN_SENTENCE_CATEGORY
                            ? '由管理员上传的句子组成，逐句练习拼写、听写与整句输入。'
                            : entry.category === CUSTOM_COURSE_CATEGORY
                              ? '从阅读端收藏的句子组成，按自定义课程逐句拼写练习。'
                              : entry.mode === 'themes'
                              ? '从核心词汇过渡到整句输入，练习真实表达。'
                              : entry.mode === 'dictation'
                                ? '按学习阶段和场景分类，先认词再听写。'
                                : '先观看影视片段，再根据中文提示听写整句。'}
                      </p>
                      <div className="jlb-library-card__actions">
                        <button
                          type="button"
                          className="jlb-button jlb-button--primary"
                          onClick={() => onSelectCourse(entry, entry.mode)}
                        >
                          <Icon name="play" size={14} />
                          开始学习
                        </button>
                        <button
                          type="button"
                          className="jlb-button jlb-button--outline"
                          onClick={() => onAddCoursePack(entry.id)}
                        >
                          <Icon name="plus" size={14} />
                          加入课程
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {hasMore && (
        <div className="jlb-library__more">
          <button
            type="button"
            className="jlb-button jlb-button--outline"
            onClick={() => setVisibleCount((current) => current + PAGE_SIZE)}
          >
            <Icon name="chevronDown" size={15} />
            加载更多课程
          </button>
          <span>
            已显示 {visibleEntries.length} / {filteredEntries.length} 个，全部课程均可学习
          </span>
        </div>
      )}
    </div>
  );
};
