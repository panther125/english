import React from 'react';
import type { CourseChapter, CourseGroup } from '../types';
import type { PracticeMode } from '../hooks/useLearningActivity';
import {
  getCourseProgressStats,
  isChapterCompleted,
  type CourseProgress,
} from '../hooks/useLocalProgress';
import { CourseCover } from './CourseCover';
import { Icon } from './Icon';

interface Props {
  course: CourseGroup;
  mode: PracticeMode;
  progress?: CourseProgress;
  onBack: () => void;
  onStartCourse: () => void;
  onStartChapter: (chapter: CourseChapter) => void;
}

const MODE_DESCRIPTIONS: Record<PracticeMode, string> = {
  themes: '按章节学习核心词汇与情境语句，先认词，再完成整句输入。',
  dictation: '按章节学习场景词汇，先认读，再通过听写巩固拼写。',
  movie: '先观看影视片段，再根据中文提示听写整句，逐词核对拼写与表达。',
};

const MODE_LABELS: Record<PracticeMode, string> = {
  themes: '主题句式',
  dictation: '场景单词',
  movie: '影视听写',
};

export const CourseDetail: React.FC<Props> = ({
  course,
  mode,
  progress,
  onBack,
  onStartCourse,
  onStartChapter,
}) => {
  const chapters =
    course.chapters && course.chapters.length > 0
      ? course.chapters
      : [
          {
            id: `${course.id}-full`,
            title: '完整课程',
            description: '从头到尾完成本课程包的全部练习。',
            order: 1,
            wordStart: 0,
            wordCount: course.words.length,
          },
        ];
  const total = course.words.length;
  const { done, percent, completed } = getCourseProgressStats(progress, total);
  const previewItems = course.words
    .filter((word) => word.sentenceEn || /\s/.test(word.en))
    .slice(0, 4)
    .map((word) => ({
      en: word.sentenceEn || word.en,
      zh: word.sentenceZh || word.zh,
    }));
  const fallbackPreview = course.words.slice(0, 4).map((word) => ({
    en: word.en,
    zh: word.zh,
  }));
  const sentences = previewItems.length > 0 ? previewItems : fallbackPreview;

  return (
    <div className="jlb-course-detail">
      <nav className="jlb-course-detail__breadcrumb" aria-label="课程面包屑">
        <button type="button" onClick={onBack}>
          <Icon name="chevronLeft" size={15} />
          全部课程
        </button>
        <span>›</span>
        <span>{course.category}</span>
        <span>›</span>
        <strong>{course.title}</strong>
      </nav>

      <section className="jlb-course-detail__hero">
        <div className="jlb-course-detail__cover">
          <CourseCover course={course} />
        </div>
        <div className="jlb-course-detail__summary">
          <span className="jlb-course-detail__eyebrow">
            {course.category} · {MODE_LABELS[mode]}
          </span>
          <h1>{course.title}</h1>
          <p>{MODE_DESCRIPTIONS[mode]}</p>
          <div className="jlb-course-detail__stats">
            <span>
              <Icon name="bookOpen" size={15} />
              {chapters.length} 个章节
            </span>
            <span>
              <Icon name="clock" size={15} />
              {total} 个词句
            </span>
            <span>
              <Icon name="check" size={15} />
              {completed ? '已完成' : done > 0 ? `已学 ${done} 项` : '尚未开始'}
            </span>
          </div>
          <div className="jlb-course-detail__progress">
            <div className="jlb-course-detail__progress-label">
              <span>课程进度</span>
              <strong>{percent}%</strong>
            </div>
            <div className="jlb-progress">
              <span style={{ width: `${percent}%` }} />
            </div>
          </div>
          <div className="jlb-course-detail__actions">
            <button
              type="button"
              className="jlb-button jlb-button--primary jlb-course-detail__start"
              onClick={onStartCourse}
            >
              <Icon name="play" size={16} />
              {done > 0 && !completed ? '继续学习' : '开始学习'}
            </button>
            <span>可随时从下方目录选择章节开始</span>
          </div>
        </div>
      </section>

      {sentences.length > 0 && (
        <section className="jlb-course-detail__section">
          <header className="jlb-course-detail__section-heading">
            <div>
              <h2>部分例句</h2>
              <p>选自本课程包的词汇与情境语句</p>
            </div>
          </header>
          <div className="jlb-course-detail__samples">
            {sentences.map((item, index) => (
              <div key={`${item.en}-${index}`}>
                <strong>{item.en}</strong>
                <span>{item.zh}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="jlb-course-detail__section">
        <header className="jlb-course-detail__section-heading">
          <div>
            <h2>课程目录</h2>
            <p>
              共 {chapters.length} 章 · {total} 个词句，按章节循序学习
            </p>
          </div>
          <span className="jlb-course-detail__catalog-badge">
            <Icon name="bookOpen" size={14} />
            章节学习
          </span>
        </header>

        <div className="jlb-course-detail__chapters">
          {chapters.map((chapter, index) => {
            const chapterEnd = chapter.wordStart + chapter.wordCount;
            const lastIndex = progress?.lastIndex;
            const chapterCompleted = isChapterCompleted(progress, chapter.id);
            const chapterStarted =
              !chapterCompleted &&
              typeof lastIndex === 'number' &&
              lastIndex >= chapter.wordStart &&
              lastIndex < chapterEnd;
            return (
              <article
                key={chapter.id}
                className={`jlb-course-chapter${chapterCompleted ? ' is-complete' : ''}${
                  chapterStarted ? ' is-current' : ''
                }`}
              >
                <span className="jlb-course-chapter__number">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="jlb-course-chapter__icon">
                  <Icon name={chapterCompleted ? 'check' : 'bookOpen'} size={17} />
                </span>
                <div className="jlb-course-chapter__content">
                  <h3>{chapter.title}</h3>
                  <p>{chapter.description || '完成本章节的全部词汇与语句练习。'}</p>
                </div>
                <div className="jlb-course-chapter__meta">
                  <span>{chapter.wordCount} 个词句</span>
                  <strong>
                    {chapterCompleted ? '已完成' : chapterStarted ? '学习中' : '待学习'}
                  </strong>
                </div>
                <button
                  type="button"
                  className="jlb-button jlb-button--outline jlb-button--small"
                  onClick={() => onStartChapter(chapter)}
                >
                  {chapterCompleted ? '复习本章' : chapterStarted ? '继续本章' : '开始本章'}
                  <Icon name="arrowRight" size={14} />
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
