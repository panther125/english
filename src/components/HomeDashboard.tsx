import React, { useMemo, useState } from 'react';
import type { CourseSummary } from '../types';
import type { AppView } from './AppShell';
import type { LearningActivityData, PracticeMode } from '../hooks/useLearningActivity';
import { toDateKey, useTodayKey } from '../hooks/useLearningActivity';
import { CUSTOM_COURSE_CATEGORY } from '../hooks/useCustomCourses';
import { getCourseProgressStats, type CourseProgress } from '../hooks/useLocalProgress';
import { CourseCover } from './CourseCover';
import { Icon, type IconName } from './Icon';

interface Props {
  courseEntries: CourseSummary[];
  myCourseIds: string[];
  progress: Record<string, CourseProgress>;
  activity: LearningActivityData;
  onSelectCourse: (course: CourseSummary, mode: PracticeMode) => void;
  onNavigate: (view: AppView) => void;
  onAddCoursePack: (courseId: string) => void;
  onRemoveCoursePack: (courseId: string) => void;
  onSetDailyGoal: (goal: number) => void;
  onClaimTask: (taskId: string, reward: number, recurring?: boolean) => void;
  isTaskClaimed: (taskId: string, recurring?: boolean) => boolean;
}

const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];
const GOAL_OPTIONS = [10, 20, 30, 40, 60];

function startOfWeek(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7));
  return copy;
}

function formatRelative(timestamp: number): string {
  const diff = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  return new Date(timestamp).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
}

function getStreak(
  days: LearningActivityData['days'],
  goal: number,
  todayDateKey: string
): number {
  const [year, month, day] = todayDateKey.split('-').map(Number);
  const cursor = new Date(year, month - 1, day);
  if ((days[toDateKey(cursor)]?.words ?? 0) < goal) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while ((days[toDateKey(cursor)]?.words ?? 0) >= goal) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function heatLevel(words: number, goal: number): 'none' | 'low' | 'moderate' | 'high' | 'higher' {
  if (words <= 0) return 'none';
  if (words < Math.max(3, goal * 0.25)) return 'low';
  if (words < Math.max(6, goal * 0.5)) return 'moderate';
  if (words < goal) return 'high';
  return 'higher';
}

interface DialogProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: 'small' | 'medium' | 'large';
}

const DashboardDialog: React.FC<DialogProps> = ({
  title,
  onClose,
  children,
  width = 'medium',
}) => (
  <div className="jlb-dialog-backdrop" role="presentation" onMouseDown={onClose}>
    <section
      className={`jlb-dialog jlb-dialog--${width}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <header className="jlb-dialog__header">
        <h2>{title}</h2>
        <button type="button" className="jlb-icon-button" onClick={onClose} aria-label="关闭">
          <Icon name="x" size={18} />
        </button>
      </header>
      <div className="jlb-dialog__body">{children}</div>
    </section>
  </div>
);

export const HomeDashboard: React.FC<Props> = ({
  courseEntries,
  myCourseIds,
  progress,
  activity,
  onSelectCourse,
  onNavigate,
  onAddCoursePack,
  onRemoveCoursePack,
  onSetDailyGoal,
  onClaimTask,
  isTaskClaimed,
}) => {
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [calendarDialogOpen, setCalendarDialogOpen] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [recentDialogOpen, setRecentDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [heatMonth, setHeatMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const todayDateKey = useTodayKey();
  const todayWords = activity.days[todayDateKey]?.words ?? 0;
  const dailyGoal = activity.dailyGoal;
  const streak = useMemo(
    () => getStreak(activity.days, dailyGoal, todayDateKey),
    [activity.days, dailyGoal, todayDateKey]
  );
  const totalCheckIns = useMemo(
    () => Object.values(activity.days).filter((day) => day.words >= dailyGoal).length,
    [activity.days, dailyGoal]
  );
  const totalWords = useMemo(
    () => Object.values(activity.days).reduce((sum, day) => sum + day.words, 0),
    [activity.days]
  );
  const totalLearningDays = Object.keys(activity.days).filter(
    (key) => (activity.days[key]?.words ?? 0) > 0
  ).length;

  const weekDays = useMemo(() => {
    const monday = startOfWeek(new Date());
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const key = toDateKey(date);
      return {
        key,
        label: WEEKDAY_LABELS[index],
        day: date.getDate(),
        checked: (activity.days[key]?.words ?? 0) >= dailyGoal,
        isToday: key === todayDateKey,
      };
    });
  }, [activity.days, dailyGoal, todayDateKey]);

  const heatmapCells = useMemo(() => {
    const year = heatMonth.getFullYear();
    const month = heatMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ key: string; day?: number; words?: number; minutes?: number }> = [];
    for (let index = 0; index < offset; index += 1) {
      cells.push({ key: `blank-${index}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = toDateKey(new Date(year, month, day));
      cells.push({
        key,
        day,
        words: activity.days[key]?.words ?? 0,
        minutes: activity.days[key]?.minutes ?? 0,
      });
    }
    return cells;
  }, [activity.days, heatMonth]);

  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ key: string; day?: number; checked?: boolean; isToday?: boolean }> = [];
    for (let index = 0; index < offset; index += 1) {
      cells.push({ key: `blank-${index}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = toDateKey(new Date(year, month, day));
      cells.push({
        key,
        day,
        checked: (activity.days[key]?.words ?? 0) >= dailyGoal,
        isToday: key === todayDateKey,
      });
    }
    return cells;
  }, [activity.days, calendarMonth, dailyGoal, todayDateKey]);

  const myCourses = useMemo(
    () =>
      myCourseIds
        .map((id) => courseEntries.find((entry) => entry.id === id))
        .filter((entry): entry is CourseSummary => Boolean(entry)),
    [courseEntries, myCourseIds]
  );
  const visibleCourses = myCourses.slice(0, 7);

  const recentLearning = useMemo(
    () =>
      activity.recent
        .map((item) => ({
          ...item,
          entry: courseEntries.find((entry) => entry.id === item.courseId),
        }))
        .filter((item) => Boolean(item.entry)),
    [activity.recent, courseEntries]
  );

  const todayRecent = activity.recent.filter(
    (item) => toDateKey(new Date(item.lastAt)) === todayDateKey
  );
  const hasAnyActivity = totalLearningDays > 0;

  const reviewRecommended = useMemo(
    () => {
      const recentIds = new Set(activity.recent.map((item) => item.courseId));
      const activeCourses = myCourses
        .filter((entry) => progress[entry.id] || recentIds.has(entry.id))
        .slice(0, 12);
      const source = activeCourses.length > 0 ? activeCourses : myCourses.slice(0, 7);
      const recommended = source.reduce((sum, entry) => {
        const total = entry.wordCount;
        const { done } = getCourseProgressStats(progress[entry.id], total);
        const pending = Math.max(0, total - done);
        return sum + Math.min(5, pending || (progress[entry.id]?.completed ? 0 : 1));
      }, 0);
      return Math.min(20, recommended);
    },
    [activity.recent, myCourses, progress]
  );

  const taskItems = useMemo(() => {
    const dailyGoalCurrent = Math.min(todayWords, dailyGoal);
    return [
      {
        id: 'daily-goal',
        title: '完成今日目标',
        description: `练习 ${dailyGoal} 个词句，养成每日学习习惯`,
        reward: 20,
        icon: 'target' as IconName,
        tone: 'purple',
        current: dailyGoalCurrent,
        target: dailyGoal,
        recurring: true,
        action: 'practice' as const,
      },
      {
        id: 'first-practice',
        title: '完成一次句子练习',
        description: '进入任意课程包，完成一组句子挑战',
        reward: 10,
        icon: 'play' as IconName,
        tone: 'blue',
        current: Math.min(todayWords, 1),
        target: 1,
        recurring: true,
        action: 'practice' as const,
      },
      {
        id: 'streak-two',
        title: '连续学习 2 天',
        description: '保持节奏，连续两天达成今日目标',
        reward: 30,
        icon: 'flame' as IconName,
        tone: 'orange',
        current: Math.min(streak, 2),
        target: 2,
        recurring: false,
        action: 'practice' as const,
      },
      {
        id: 'word-learning',
        title: '体验场景单词学习',
        description: '打开场景单词课程，完成一次听写或词卡练习',
        reward: 15,
        icon: 'bookOpen' as IconName,
        tone: 'green',
        current: todayRecent.some((item) => item.mode === 'dictation') ? 1 : 0,
        target: 1,
        recurring: true,
        action: 'dictation' as const,
      },
    ];
  }, [dailyGoal, streak, todayRecent, todayWords]);

  const catalogCourses = useMemo(
    () => courseEntries.filter((entry) => entry.category !== CUSTOM_COURSE_CATEGORY),
    [courseEntries]
  );

  const filteredAddCourses = catalogCourses
    .filter((entry) => {
      const keyword = addSearch.trim().toLowerCase();
      if (!keyword) return true;
      return (
        entry.title.toLowerCase().includes(keyword) ||
        entry.category.toLowerCase().includes(keyword)
      );
    })
    .sort(
      (left, right) =>
        Number(myCourseIds.includes(left.id)) - Number(myCourseIds.includes(right.id))
    );

  const goCompleteTask = (action: 'practice' | 'dictation') => {
    const candidates =
      action === 'dictation'
        ? courseEntries.filter((entry) => entry.mode === 'dictation')
        : myCourses.length > 0
          ? myCourses
          : courseEntries;
    const preferred = candidates.find((entry) => myCourseIds.includes(entry.id)) ?? candidates[0];
    if (preferred) {
      onSelectCourse(preferred, preferred.mode);
      return;
    }
    onNavigate(action === 'dictation' ? 'courses' : 'mall');
  };

  const changeMonth = (
    setter: React.Dispatch<React.SetStateAction<Date>>,
    offset: number
  ) => {
    setter((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  const shareText = `我在句乐部连续学习 ${streak} 天，累计打卡 ${totalCheckIns} 天，学习了 ${totalWords} 个词句。一起用句子学英语吧！`;

  const copyShareText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setShareCopied(true);
    } catch {
      setShareCopied(false);
    }
  };

  return (
    <div className="jlb-home">
      <div className="jlb-home__grid">
        <div className="jlb-home__main">
          <div className="jlb-mobile-coupon">
            <span className="jlb-mobile-coupon__icon">
              <Icon name="sparkles" size={19} />
            </span>
            <div>
              <strong>离线版学习福利</strong>
              <span>全部课程包已开放，进度保存在当前设备</span>
            </div>
            <button type="button" onClick={() => onNavigate('courses')}>
              去学习
            </button>
          </div>

          <section className="jlb-milestone-card">
            <div className="jlb-milestone-card__icon">
              <Icon name="award" size={22} />
            </div>
            <div className="jlb-milestone-card__content">
              <div className="jlb-milestone-card__title-row">
                <h2>7 天学习里程碑</h2>
                <span>{Math.min(totalLearningDays, 7)} / 7 天</span>
              </div>
              <p>
                {totalLearningDays >= 7
                  ? '里程碑已达成，继续保持每天用句子表达。'
                  : `再学习 ${7 - totalLearningDays} 天，解锁连续学习里程碑。`}
              </p>
              <div className="jlb-milestone-card__track">
                <span style={{ width: `${Math.min(100, (totalLearningDays / 7) * 100)}%` }} />
              </div>
            </div>
            <button
              type="button"
              className="jlb-button jlb-button--outline jlb-button--small"
              onClick={() => onNavigate('analytics')}
            >
              查看成长
            </button>
          </section>

          <section className="jlb-buddy-card">
            <div className="jlb-buddy-card__heading">
              <span className="jlb-section-icon jlb-section-icon--blue">
                <Icon name="users" size={18} />
              </span>
              <div>
                <h2>学习搭子</h2>
                <p>和同桌一起完成本周学习计划</p>
              </div>
            </div>
            <div className="jlb-buddy-card__body">
              <div className="jlb-buddy-avatars">
                <span className="jlb-buddy-avatar jlb-buddy-avatar--me">我</span>
                <span className="jlb-buddy-avatar jlb-buddy-avatar--friend">
                  <Icon name="plus" size={17} />
                </span>
              </div>
              <div className="jlb-buddy-card__progress">
                <div>
                  <span>本周学习</span>
                  <strong>{Math.min(weekDays.filter((day) => day.checked).length, 7)} / 7 天</strong>
                </div>
                <div className="jlb-progress">
                  <span
                    style={{
                      width: `${(weekDays.filter((day) => day.checked).length / 7) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <button
                type="button"
                className="jlb-button jlb-button--outline jlb-button--small"
                onClick={() => onNavigate('invite')}
              >
                邀请同桌
              </button>
            </div>
          </section>

          <div className="jlb-home__two-column">
            <section className="jlb-panel jlb-checkin">
              <header className="jlb-panel__header">
                <div>
                  <h2>每日打卡</h2>
                  <p>每天进步一点点</p>
                </div>
                <div className="jlb-panel__actions">
                  <button
                    type="button"
                    className="jlb-icon-button"
                    onClick={() => onNavigate('help')}
                    aria-label="打卡规则"
                    title="打卡规则"
                  >
                    <Icon name="help" size={17} />
                  </button>
                  <button
                    type="button"
                    className="jlb-icon-button"
                    onClick={() => setGoalDialogOpen(true)}
                    aria-label="打卡设置"
                    title="打卡设置"
                  >
                    <Icon name="settings" size={17} />
                  </button>
                </div>
              </header>

              <div className="jlb-checkin__stats">
                <div className="jlb-muted-card">
                  <span className="jlb-muted-card__icon jlb-muted-card__icon--orange">
                    <Icon name="flame" size={17} />
                  </span>
                  <div>
                    <small>连胜天数</small>
                    <strong>{streak} 天</strong>
                  </div>
                </div>
                <div className="jlb-muted-card">
                  <span className="jlb-muted-card__icon jlb-muted-card__icon--purple">
                    <Icon name="calendar" size={17} />
                  </span>
                  <div>
                    <small>累计打卡</small>
                    <strong>{totalCheckIns} 天</strong>
                  </div>
                </div>
              </div>

              <div
                className={`jlb-today-goal${todayWords >= dailyGoal ? ' is-complete' : ''}`}
              >
                <div className="jlb-today-goal__top">
                  <span className="jlb-today-goal__icon">
                    <Icon name={todayWords >= dailyGoal ? 'check' : 'target'} size={16} />
                  </span>
                  <strong>
                    {todayWords >= dailyGoal
                      ? '今日目标已达成'
                      : `今日目标 ${Math.min(todayWords, dailyGoal)}/${dailyGoal}`}
                  </strong>
                  {todayWords >= dailyGoal && <span className="jlb-today-goal__done">+1 打卡</span>}
                </div>
                {todayWords < dailyGoal && (
                  <div className="jlb-progress">
                    <span style={{ width: `${(todayWords / dailyGoal) * 100}%` }} />
                  </div>
                )}
              </div>

              <div className="jlb-week-checkin">
                <div className="jlb-week-checkin__title">本周打卡记录</div>
                <div className="jlb-week-checkin__grid">
                  {weekDays.map((day) => (
                    <div key={day.key} className="jlb-week-day">
                      <span>{day.label}</span>
                      <div
                        className={`jlb-week-day__box${day.checked ? ' is-checked' : ''}${
                          day.isToday ? ' is-today' : ''
                        }`}
                        title={`${day.key} · ${activity.days[day.key]?.words ?? 0} 词`}
                      >
                        {day.checked && <Icon name="check" size={11} strokeWidth={2.5} />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="jlb-checkin__actions">
                <button
                  type="button"
                  className="jlb-button jlb-button--outline"
                  onClick={() => setCalendarDialogOpen(true)}
                >
                  <Icon name="calendar" size={15} />
                  打卡日历
                </button>
                <button
                  type="button"
                  className="jlb-button jlb-button--primary"
                  onClick={() => setShareDialogOpen(true)}
                >
                  <Icon name="share" size={15} />
                  炫耀战绩
                </button>
              </div>
            </section>

            <section className="jlb-panel jlb-task-center">
              <header className="jlb-panel__header">
                <div>
                  <h2>{hasAnyActivity ? '每日任务' : '新手任务'}</h2>
                  <p>完成任务领取学习金币</p>
                </div>
                <span className="jlb-task-center__badge">
                  <Icon name="coin" size={14} />
                  {activity.coins}
                </span>
              </header>

              <div className="jlb-task-list">
                {taskItems.map((task) => {
                  const complete = task.current >= task.target;
                  const claimed = isTaskClaimed(task.id, task.recurring);
                  return (
                    <div className="jlb-task" key={task.id}>
                      <span className={`jlb-task__icon jlb-task__icon--${task.tone}`}>
                        <Icon name={task.icon} size={19} />
                      </span>
                      <div className="jlb-task__content">
                        <div className="jlb-task__title">
                          <strong>{task.title}</strong>
                          <span>+{task.reward}</span>
                        </div>
                        <p>{task.description}</p>
                        {task.target > 1 && (
                          <div className="jlb-task__progress">
                            <div className="jlb-progress jlb-progress--thin">
                              <span
                                style={{
                                  width: `${Math.min(100, (task.current / task.target) * 100)}%`,
                                }}
                              />
                            </div>
                            <small>
                              {task.current}/{task.target}
                            </small>
                          </div>
                        )}
                      </div>
                      {claimed ? (
                        <span className="jlb-task__state">
                          <Icon name="check" size={13} />
                          已完成
                        </span>
                      ) : complete ? (
                        <button
                          type="button"
                          className="jlb-task__claim"
                          onClick={() => onClaimTask(task.id, task.reward, task.recurring)}
                        >
                          领取
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="jlb-task__go"
                          onClick={() => goCompleteTask(task.action)}
                        >
                          去完成
                          <Icon name="chevronRight" size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="jlb-special-task"
                onClick={() => onNavigate('invite')}
              >
                <span className="jlb-special-task__icon">
                  <Icon name="gift" size={17} />
                </span>
                <span>
                  <strong>特别任务 · 邀请好友</strong>
                  <small>分享句乐部，和朋友一起坚持学习</small>
                </span>
                <Icon name="chevronRight" size={15} />
              </button>
            </section>
          </div>

          <button
            type="button"
            className="jlb-review-entry"
            onClick={() => onNavigate('review')}
          >
            <span className="jlb-review-entry__icon">
              <Icon name="bookmark" size={21} />
            </span>
            <span className="jlb-review-entry__text">
              <strong>复习本</strong>
              <small>智能复习，巩固学习内容</small>
            </span>
            <span className="jlb-review-entry__meta">
              <small>今日推荐</small>
              <strong>{reviewRecommended} 个</strong>
            </span>
            <Icon name="chevronRight" size={17} />
          </button>

          <section className="jlb-my-courses">
            <header className="jlb-section-header">
              <div>
                <h2>我的课程</h2>
                <p>
                  已加入 {myCourses.length} 个课程包，课程库共 {catalogCourses.length} 个
                </p>
              </div>
              <div className="jlb-section-header__actions">
                <button
                  type="button"
                  className="jlb-button jlb-button--outline jlb-button--small"
                  onClick={() => setAddDialogOpen(true)}
                >
                  <Icon name="plus" size={15} />
                  添加课程
                </button>
                <button
                  type="button"
                  className="jlb-button jlb-button--outline jlb-button--small"
                  onClick={() => onNavigate('courses')}
                >
                  <Icon name="bookOpen" size={15} />
                  全部课程
                </button>
              </div>
            </header>

            <div className="jlb-course-grid">
              {visibleCourses.map((entry) => {
                const total = entry.wordCount;
                const stats = progress[entry.id];
                const { done, percent, completed } = getCourseProgressStats(stats, total);
                const recentItem = activity.recent.find((item) => item.courseId === entry.id);
                return (
                  <article
                    key={entry.id}
                    className="jlb-course-pack"
                    onClick={() => onSelectCourse(entry, entry.mode)}
                  >
                    <div className="jlb-course-pack__cover">
                      <CourseCover course={entry} compact />
                      {completed && (
                        <span className="jlb-course-pack__completed">
                          <Icon name="check" size={13} strokeWidth={2.5} />
                        </span>
                      )}
                      <button
                        type="button"
                        className="jlb-course-pack__remove"
                        onClick={(event) => {
                          event.stopPropagation();
                          onRemoveCoursePack(entry.id);
                        }}
                        aria-label={`移除 ${entry.title}`}
                        title="移除课程包"
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                    <div className="jlb-course-pack__body">
                      <div className="jlb-course-pack__title-row">
                        <h3>{entry.title}</h3>
                        <span>{completed ? '已完成' : done > 0 ? '学习中' : '待开始'}</span>
                      </div>
                      <div className="jlb-progress jlb-progress--thin">
                        <span style={{ width: `${percent}%` }} />
                      </div>
                      <div className="jlb-course-pack__meta">
                        <span>
                          {entry.chapterCount} 章 · {total} 个词句
                        </span>
                        <span>{recentItem ? formatRelative(recentItem.lastAt) : '尚未学习'}</span>
                      </div>
                    </div>
                  </article>
                );
              })}

              <button
                type="button"
                className="jlb-course-pack jlb-course-pack--add"
                onClick={() => setAddDialogOpen(true)}
              >
                <span className="jlb-course-pack__add-icon">
                  <Icon name={myCourses.length > visibleCourses.length ? 'bookOpen' : 'plus'} size={22} />
                </span>
                <strong>
                  {myCourses.length > visibleCourses.length ? '添加更多课程' : '添加课程包'}
                </strong>
                <small>
                  {myCourses.length > visibleCourses.length
                    ? `已加入 ${myCourses.length} 个，全部开放`
                    : `课程库共 ${catalogCourses.length} 个`}
                </small>
              </button>
            </div>
          </section>
        </div>

        <aside className="jlb-home__side">
          <section className="jlb-panel jlb-heatmap">
            <header className="jlb-panel__header">
              <div>
                <h2>学习热力图</h2>
                <p>保持连续学习</p>
              </div>
              <div className="jlb-month-switcher">
                <button
                  type="button"
                  className="jlb-icon-button jlb-icon-button--small"
                  onClick={() => changeMonth(setHeatMonth, -1)}
                  aria-label="上个月"
                >
                  <Icon name="chevronLeft" size={14} />
                </button>
                <span>
                  {heatMonth.getFullYear()}年{heatMonth.getMonth() + 1}月
                </span>
                <button
                  type="button"
                  className="jlb-icon-button jlb-icon-button--small"
                  onClick={() => changeMonth(setHeatMonth, 1)}
                  aria-label="下个月"
                >
                  <Icon name="chevronRight" size={14} />
                </button>
              </div>
            </header>
            <div className="jlb-heatmap__body">
              <div className="jlb-heatmap__weekdays">
                {WEEKDAY_LABELS.map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <div className="jlb-heatmap__grid">
                {heatmapCells.map((cell) =>
                  cell.day ? (
                    <span
                      key={cell.key}
                      className={`jlb-heat-cell jlb-heat-cell--${heatLevel(
                        cell.words ?? 0,
                        dailyGoal
                      )}${cell.key === todayDateKey ? ' is-today' : ''}`}
                      data-tooltip={`${heatMonth.getMonth() + 1}月${cell.day}日 · ${
                        cell.words ?? 0
                      } 词 · ${cell.minutes ?? 0} 分钟`}
                    />
                  ) : (
                    <span key={cell.key} className="jlb-heat-cell jlb-heat-cell--blank" />
                  )
                )}
              </div>
            </div>
            <div className="jlb-heatmap__legend">
              <span>少</span>
              {['none', 'low', 'moderate', 'high', 'higher'].map((level) => (
                <i key={level} className={`jlb-heat-cell jlb-heat-cell--${level}`} />
              ))}
              <span>多</span>
            </div>
          </section>

          <section className="jlb-panel jlb-recent">
            <header className="jlb-panel__header">
              <div>
                <h2>最近学习</h2>
                <p>继续上次的进度</p>
              </div>
            </header>
            {recentLearning.length === 0 ? (
              <div className="jlb-empty-compact">
                <span>
                  <Icon name="clock" size={20} />
                </span>
                <p>还没有学习记录</p>
                <button type="button" onClick={() => onNavigate('courses')}>
                  选择课程开始
                </button>
              </div>
            ) : (
              <div className="jlb-recent__list">
                {recentLearning.slice(0, 3).map((item) => (
                  <button
                    type="button"
                    key={item.courseId}
                    className="jlb-recent-item"
                    onClick={() => {
                      if (item.entry) onSelectCourse(item.entry, item.entry.mode);
                    }}
                  >
                    {item.entry && <CourseCover course={item.entry} compact />}
                    <span className="jlb-recent-item__text">
                      <small>{item.category}</small>
                      <strong>{item.title}</strong>
                      <em>{formatRelative(item.lastAt)}</em>
                    </span>
                  </button>
                ))}
                {recentLearning.length > 3 && (
                  <button
                    type="button"
                    className="jlb-recent__more"
                    onClick={() => setRecentDialogOpen(true)}
                  >
                    查看更多
                    <Icon name="chevronRight" size={14} />
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="jlb-invite-card">
            <span className="jlb-invite-card__glow" />
            <span className="jlb-invite-card__icon">
              <Icon name="gift" size={21} />
            </span>
            <h2>邀请好友一起学</h2>
            <p>分享你的学习主页，和朋友互相监督、共同进步。</p>
            <button type="button" onClick={() => onNavigate('invite')}>
              立即邀请
              <Icon name="arrowRight" size={14} />
            </button>
          </section>
        </aside>
      </div>

      {goalDialogOpen && (
        <DashboardDialog title="每日目标设置" onClose={() => setGoalDialogOpen(false)} width="small">
          <p className="jlb-dialog__description">
            选择每天计划练习的词句数量，完成目标即可自动打卡。
          </p>
          <div className="jlb-goal-options">
            {GOAL_OPTIONS.map((goal) => (
              <button
                key={goal}
                type="button"
                className={dailyGoal === goal ? 'is-active' : ''}
                onClick={() => {
                  onSetDailyGoal(goal);
                  setGoalDialogOpen(false);
                }}
              >
                <strong>{goal}</strong>
                <span>词 / 天</span>
              </button>
            ))}
          </div>
        </DashboardDialog>
      )}

      {calendarDialogOpen && (
        <DashboardDialog
          title="打卡日历"
          onClose={() => setCalendarDialogOpen(false)}
          width="medium"
        >
          <div className="jlb-calendar-toolbar">
            <button
              type="button"
              className="jlb-icon-button"
              onClick={() => changeMonth(setCalendarMonth, -1)}
              aria-label="上个月"
            >
              <Icon name="chevronLeft" size={16} />
            </button>
            <strong>
              {calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月
            </strong>
            <button
              type="button"
              className="jlb-icon-button"
              onClick={() => changeMonth(setCalendarMonth, 1)}
              aria-label="下个月"
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
          <div className="jlb-calendar-grid">
            {WEEKDAY_LABELS.map((label) => (
              <span key={label} className="jlb-calendar-grid__weekday">
                {label}
              </span>
            ))}
            {calendarCells.map((cell) =>
              cell.day ? (
                <span
                  key={cell.key}
                  className={`jlb-calendar-day${cell.checked ? ' is-checked' : ''}${
                    cell.isToday ? ' is-today' : ''
                  }`}
                >
                  {cell.day}
                </span>
              ) : (
                <span key={cell.key} />
              )
            )}
          </div>
          <div className="jlb-calendar-summary">
            <span>连续打卡 {streak} 天</span>
            <span>累计打卡 {totalCheckIns} 天</span>
          </div>
        </DashboardDialog>
      )}

      {shareDialogOpen && (
        <DashboardDialog title="炫耀战绩" onClose={() => setShareDialogOpen(false)}>
          <div className="jlb-share-card">
            <div className="jlb-share-card__brand">
              <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={32} height={32} />
              <span>句乐部 · 学习报告</span>
            </div>
            <div className="jlb-share-card__numbers">
              <div>
                <strong>{streak}</strong>
                <span>连续天数</span>
              </div>
              <div>
                <strong>{totalCheckIns}</strong>
                <span>累计打卡</span>
              </div>
              <div>
                <strong>{totalWords}</strong>
                <span>练习词句</span>
              </div>
            </div>
            <p>{shareText}</p>
          </div>
          <div className="jlb-dialog__actions">
            <button
              type="button"
              className="jlb-button jlb-button--outline"
              onClick={copyShareText}
            >
              {shareCopied ? '已复制' : '复制文案'}
            </button>
            <button
              type="button"
              className="jlb-button jlb-button--primary"
              onClick={() => navigator.share?.({ title: '我的句乐部学习战绩', text: shareText })}
            >
              分享战绩
            </button>
          </div>
        </DashboardDialog>
      )}

      {recentDialogOpen && (
        <DashboardDialog
          title="最近学习"
          onClose={() => setRecentDialogOpen(false)}
          width="medium"
        >
          <div className="jlb-recent__list jlb-recent__list--dialog">
            {recentLearning.map((item) => (
              <button
                type="button"
                key={item.courseId}
                className="jlb-recent-item"
                onClick={() => {
                  if (item.entry) onSelectCourse(item.entry, item.entry.mode);
                  setRecentDialogOpen(false);
                }}
              >
                {item.entry && <CourseCover course={item.entry} compact />}
                <span className="jlb-recent-item__text">
                  <small>{item.category}</small>
                  <strong>{item.title}</strong>
                  <em>{formatRelative(item.lastAt)}</em>
                </span>
              </button>
            ))}
          </div>
        </DashboardDialog>
      )}

      {addDialogOpen && (
        <DashboardDialog
          title="添加课程包"
          onClose={() => {
            setAddDialogOpen(false);
            setAddSearch('');
          }}
          width="large"
        >
          <div className="jlb-add-course__search">
            <Icon name="search" size={17} />
            <input
              type="search"
              value={addSearch}
              onChange={(event) => setAddSearch(event.target.value)}
              placeholder="搜索课程包名称或分类"
              autoFocus
            />
          </div>
          <div className="jlb-add-course__bulk">
            <span>
              已加入 {myCourseIds.length} 个，课程库共 {catalogCourses.length} 个，数量不限
            </span>
            <button
              type="button"
              onClick={() =>
                filteredAddCourses.forEach((entry) => {
                  if (!myCourseIds.includes(entry.id)) {
                    onAddCoursePack(entry.id);
                  }
                })
              }
            >
              全部添加
            </button>
          </div>
          <div className="jlb-add-course__list">
            {filteredAddCourses.map((entry) => {
              const added = myCourseIds.includes(entry.id);
              return (
                <button
                  type="button"
                  key={entry.id}
                  className={`jlb-add-course__item${added ? ' is-added' : ''}`}
                  disabled={added}
                  onClick={() => onAddCoursePack(entry.id)}
                >
                  <CourseCover course={entry} compact />
                  <span>
                    <strong>{entry.title}</strong>
                    <small>
                      {entry.category} · {entry.wordCount} 个词句
                    </small>
                  </span>
                  <em>
                    {added ? (
                      <>
                        <Icon name="check" size={14} />
                        已添加
                      </>
                    ) : (
                      <>
                        <Icon name="plus" size={14} />
                        添加
                      </>
                    )}
                  </em>
                </button>
              );
            })}
          </div>
        </DashboardDialog>
      )}
    </div>
  );
};
