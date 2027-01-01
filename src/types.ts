export interface WordItem {
  en: string;
  zh: string;
  ipa?: string;
  sentenceEn?: string;
  sentenceZh?: string;
  clipStart?: number;
  clipEnd?: number;
  sceneTitle?: string;
  speaker?: string;
}

export interface CourseChapter {
  id: string;
  title: string;
  description?: string;
  order: number;
  wordStart: number;
  wordCount: number;
}

export interface CourseGroup {
  id: string;
  category: string;
  title: string;
  description?: string;
  words: WordItem[];
  chapters?: CourseChapter[];
  glossary?: Record<string, string>;
  videoUrl?: string;
  posterUrl?: string;
  videoCredit?: string;
}

export type PracticeMode = 'themes' | 'dictation' | 'movie';

export type CourseCollection =
  | 'book'
  | 'movie'
  | 'extra'
  | 'theme'
  | 'exam'
  | 'dictation'
  | 'custom'
  | 'admin';

export interface CourseSummary {
  id: string;
  category: string;
  title: string;
  mode: PracticeMode;
  chapterCount: number;
  wordCount: number;
  collection: CourseCollection;
}

export interface ReaderParagraph {
  en: string;
  zh: string;
}

export interface ReaderChapter {
  id: string;
  title: string;
  titleZh: string;
  order: number;
  paragraphs: ReaderParagraph[];
}

export interface ReaderBook {
  id: string;
  title: string;
  titleZh: string;
  author: string;
  level: string;
  description: string;
  chapters: ReaderChapter[];
}

export type WordStatus = 'pending' | 'typing' | 'correct' | 'error';

export interface GameState {
  currentWordIndex: number;
  currentCharIndex: number;
  totalScore: number;
  combo: number;
  maxCombo: number;
  status: 'idle' | 'playing' | 'finished';
  hasMistakeOnCurrentWord: boolean;
}
