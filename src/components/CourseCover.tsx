import React from 'react';

type CourseCoverData = {
  id: string;
  category: string;
  title: string;
  wordCount?: number;
  words?: ArrayLike<unknown>;
};

const PALETTES = [
  ['#5b21b6', '#a855f7', '#ede9fe'],
  ['#0f766e', '#2dd4bf', '#ccfbf1'],
  ['#9a3412', '#fb923c', '#ffedd5'],
  ['#1d4ed8', '#60a5fa', '#dbeafe'],
  ['#9d174d', '#f472b6', '#fce7f3'],
  ['#3f6212', '#a3e635', '#ecfccb'],
  ['#334155', '#94a3b8', '#e2e8f0'],
  ['#7c2d12', '#f59e0b', '#fef3c7'],
];

function hashText(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

interface Props {
  course: CourseCoverData;
  className?: string;
  compact?: boolean;
  meta?: string;
}

export const CourseCover: React.FC<Props> = ({
  course,
  className = '',
  compact = false,
  meta,
}) => {
  const palette = PALETTES[hashText(course.id) % PALETTES.length];
  const label = course.category.replace('权威主题库', '主题英语');
  const wordCount = course.wordCount ?? course.words?.length ?? 0;

  return (
    <div
      className={`course-cover${compact ? ' course-cover--compact' : ''} ${className}`}
      style={
        {
          '--cover-from': palette[0],
          '--cover-to': palette[1],
          '--cover-soft': palette[2],
        } as React.CSSProperties
      }
    >
      <span className="course-cover__orb course-cover__orb--one" />
      <span className="course-cover__orb course-cover__orb--two" />
      <span className="course-cover__grid" />
      <span className="course-cover__label">{label}</span>
      <strong className="course-cover__title">{course.title}</strong>
      <span className="course-cover__meta">{meta ?? `ENGLISH · ${wordCount} WORDS`}</span>
    </div>
  );
};
