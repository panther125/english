import { useState, useCallback } from 'react';

export interface CourseProgress {
  maxScore: number;
  maxCombo: number;
  completed: boolean;
  lastIndex?: number;  // Last practiced item index for resume
  completedChapters?: string[];
  learnedItems?: number[];
}

export interface CourseProgressStats {
  done: number;
  total: number;
  percent: number;
  completed: boolean;
}

export interface CourseCompletionInput {
  chapterId?: string;
  chapterIds?: string[];
  chapterRange?: {
    start: number;
    end: number;
  };
  totalItems?: number;
}

export function getCourseProgressStats(
  progress: CourseProgress | undefined,
  total: number
): CourseProgressStats {
  const safeTotal = Math.max(0, total);
  if (safeTotal === 0) {
    return { done: 0, total: 0, percent: 0, completed: false };
  }
  if (progress?.completed) {
    return { done: safeTotal, total: safeTotal, percent: 100, completed: true };
  }

  let done = 0;
  if (Array.isArray(progress?.learnedItems)) {
    done = new Set(
      progress.learnedItems.filter(
        (index) => Number.isInteger(index) && index >= 0 && index < safeTotal
      )
    ).size;
  } else if (typeof progress?.lastIndex === 'number' && progress.lastIndex >= 0) {
    // Older records only stored the resume pointer, not which items were actually practiced.
    // Keep the progress conservative so jumping to the last chapter never looks 100% complete.
    done = Math.min(Math.max(safeTotal - 1, 0), progress.lastIndex + 1);
  }

  if (done >= safeTotal) {
    done = Math.max(safeTotal - 1, 0);
  }

  return {
    done,
    total: safeTotal,
    percent: Math.round((done / safeTotal) * 100),
    completed: false,
  };
}

export function isChapterCompleted(
  progress: CourseProgress | undefined,
  chapterId: string
): boolean {
  return Boolean(progress?.completed || progress?.completedChapters?.includes(chapterId));
}

// Simple helper for localStorage
export function useLocalProgress() {
  const [progress, setProgress] = useState<Record<string, CourseProgress>>(() => {
    const saved = localStorage.getItem('julebu_progress');
    if (!saved) return {};
    try {
      const parsed = JSON.parse(saved) as Record<string, CourseProgress>;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });

  const updateProgress = useCallback(
    (
      courseId: string,
      score: number,
      combo: number,
      completed: boolean,
      completion?: CourseCompletionInput
    ) => {
      setProgress((prev) => {
        const existing = prev[courseId] || { maxScore: 0, maxCombo: 0, completed: false };
        const completedChapters = new Set(existing.completedChapters ?? []);
        if (completion?.chapterId) {
          completedChapters.add(completion.chapterId);
        }
        if (completed && completion?.chapterIds) {
          completion.chapterIds.forEach((chapterId) => completedChapters.add(chapterId));
        }

        let nextCompleted = existing.completed || completed;
        if (
          completion?.chapterIds &&
          completion.chapterIds.length > 0 &&
          completion.chapterIds.every((chapterId) => completedChapters.has(chapterId))
        ) {
          nextCompleted = true;
        }

        const learnedItems = new Set(existing.learnedItems ?? []);
        if (completion?.chapterRange) {
          for (let index = completion.chapterRange.start; index < completion.chapterRange.end; index += 1) {
            learnedItems.add(index);
          }
        }
        if (nextCompleted && completion?.totalItems) {
          for (let index = 0; index < completion.totalItems; index += 1) {
            learnedItems.add(index);
          }
        }

        const updated = {
          ...prev,
          [courseId]: {
            ...existing,
            maxScore: Math.max(existing.maxScore, score),
            maxCombo: Math.max(existing.maxCombo, combo),
            completed: nextCompleted,
            completedChapters: Array.from(completedChapters),
            learnedItems: Array.from(learnedItems),
          },
        };
        localStorage.setItem('julebu_progress', JSON.stringify(updated));
        return updated;
      });
    },
    []
  );

  const saveLastIndex = useCallback((courseId: string, index: number) => {
    setProgress((prev) => {
      const existing = prev[courseId] || { maxScore: 0, maxCombo: 0, completed: false };
      const learnedItems = new Set(existing.learnedItems ?? []);
      if (Number.isInteger(index) && index >= 0) {
        learnedItems.add(index);
      }
      const updated = {
        ...prev,
        [courseId]: {
          ...existing,
          lastIndex: index,
          learnedItems: Array.from(learnedItems),
        }
      };
      localStorage.setItem('julebu_progress', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const getLastIndex = useCallback((courseId: string): number => {
    return progress[courseId]?.lastIndex || 0;
  }, [progress]);

  return { progress, updateProgress, saveLastIndex, getLastIndex };
}
