import { useCallback, useEffect, useState } from 'react';
import type { CourseGroup, PracticeMode } from '../types';

export type { PracticeMode } from '../types';

export interface ActivityDay {
  words: number;
  minutes: number;
}

export interface RecentLearning {
  courseId: string;
  title: string;
  category: string;
  mode: PracticeMode;
  lastAt: number;
}

export interface LearningActivityData {
  days: Record<string, ActivityDay>;
  recent: RecentLearning[];
  dailyGoal: number;
  claimed: Record<string, boolean>;
  coins: number;
}

const STORAGE_KEY = 'julebu_learning_activity_v1';

function isPracticeMode(value: unknown): value is PracticeMode {
  return value === 'themes' || value === 'dictation' || value === 'movie';
}

const DEFAULT_ACTIVITY: LearningActivityData = {
  days: {},
  recent: [],
  dailyGoal: 20,
  claimed: {},
  coins: 0,
};

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function useTodayKey(): string {
  const [dateKey, setDateKey] = useState(todayKey);

  useEffect(() => {
    const update = () => {
      const next = todayKey();
      setDateKey((current) => (current === next ? current : next));
    };
    const timer = window.setInterval(update, 30000);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return dateKey;
}

function loadActivity(): LearningActivityData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_ACTIVITY;
    const parsed = JSON.parse(saved) as Partial<LearningActivityData>;
    return {
      days: parsed.days && typeof parsed.days === 'object' ? parsed.days : {},
      recent: Array.isArray(parsed.recent)
        ? parsed.recent.filter((item) =>
            isPracticeMode((item as { mode?: unknown } | null)?.mode)
          )
        : [],
      dailyGoal:
        typeof parsed.dailyGoal === 'number' && parsed.dailyGoal > 0
          ? parsed.dailyGoal
          : DEFAULT_ACTIVITY.dailyGoal,
      claimed: parsed.claimed && typeof parsed.claimed === 'object' ? parsed.claimed : {},
      coins: typeof parsed.coins === 'number' ? parsed.coins : 0,
    };
  } catch {
    return DEFAULT_ACTIVITY;
  }
}

function persistActivity(data: LearningActivityData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function useLearningActivity() {
  const [activity, setActivity] = useState<LearningActivityData>(loadActivity);

  useEffect(() => {
    persistActivity(activity);
  }, [activity]);

  const touchRecent = useCallback((course: CourseGroup, mode: PracticeMode) => {
    setActivity((current) => {
      const nextRecent: RecentLearning = {
        courseId: course.id,
        title: course.title,
        category: course.category,
        mode,
        lastAt: Date.now(),
      };
      return {
        ...current,
        recent: [nextRecent, ...current.recent.filter((item) => item.courseId !== course.id)].slice(
          0,
          20
        ),
      };
    });
  }, []);

  const recordPractice = useCallback(
    (course: CourseGroup, mode: PracticeMode, words = 1) => {
      const dateKey = todayKey();
      setActivity((current) => {
        const day = current.days[dateKey] ?? { words: 0, minutes: 0 };
        const recentItem: RecentLearning = {
          courseId: course.id,
          title: course.title,
          category: course.category,
          mode,
          lastAt: Date.now(),
        };
        return {
          ...current,
          days: {
            ...current.days,
            [dateKey]: {
              words: day.words + words,
              minutes: Math.round((day.minutes + words * 0.75) * 10) / 10,
            },
          },
          recent: [
            recentItem,
            ...current.recent.filter((item) => item.courseId !== course.id),
          ].slice(0, 20),
        };
      });
    },
    []
  );

  const setDailyGoal = useCallback((dailyGoal: number) => {
    setActivity((current) => ({ ...current, dailyGoal }));
  }, []);

  const claimTask = useCallback(
    (taskId: string, reward: number, recurring = false) => {
      const claimKey = recurring ? `${taskId}:${todayKey()}` : taskId;
      setActivity((current) => {
        if (current.claimed[claimKey]) return current;
        return {
          ...current,
          claimed: { ...current.claimed, [claimKey]: true },
          coins: current.coins + reward,
        };
      });
    },
    []
  );

  const isTaskClaimed = useCallback(
    (taskId: string, recurring = false) => {
      const claimKey = recurring ? `${taskId}:${todayKey()}` : taskId;
      return Boolean(activity.claimed[claimKey]);
    },
    [activity.claimed]
  );

  return {
    activity,
    touchRecent,
    recordPractice,
    setDailyGoal,
    claimTask,
    isTaskClaimed,
  };
}
