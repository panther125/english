import React, { useEffect, useMemo, useState } from 'react';
import type { CourseGroup, CourseSummary, WordItem } from '../types';
import type { AppView } from './AppShell';
import type { LearningActivityData, PracticeMode } from '../hooks/useLearningActivity';
import { toDateKey, todayKey } from '../hooks/useLearningActivity';
import {
  getVoiceProfileLabel,
  SPEECH_ACCENTS,
  SPEECH_RATES,
  useVoiceSettings,
} from '../hooks/useVoiceSettings';
import { useSoundEffect } from '../hooks/useSoundEffect';
import { useTheme } from '../hooks/useTheme';
import { Icon, type IconName } from './Icon';
import { PageLoading } from './PageLoading';

interface Props {
  view: AppView;
  courseEntries: CourseSummary[];
  myCourseIds: string[];
  progress: Record<
    string,
    { maxScore: number; maxCombo: number; completed: boolean; lastIndex?: number }
  >;
  activity: LearningActivityData;
  loadCourseById: (courseId: string) => Promise<CourseGroup>;
  onSelectCourse: (course: CourseSummary, mode: PracticeMode) => void;
  onNavigate: (view: AppView) => void;
  onSetDailyGoal: (goal: number) => void;
}

const PAGE_COPY: Partial<
  Record<AppView, { eyebrow: string; title: string; description: string; icon: IconName }>
> = {
  muted: {
    eyebrow: '个性化词库',
    title: '免练词句',
    description: '已经熟练掌握的词句可以加入免练列表。',
    icon: 'eyeOff',
  },
  invite: {
    eyebrow: '邀请有礼',
    title: '邀请好友一起学',
    description: '把句乐部分享给朋友，互相见证每天的进步。',
    icon: 'gift',
  },
  redeem: {
    eyebrow: '兑换中心',
    title: '兑换码',
    description: '本地离线版已开放全部课程，无需兑换码。',
    icon: 'ticket',
  },
  help: {
    eyebrow: '帮助中心',
    title: '帮助与反馈',
    description: '了解学习目标、打卡规则、发音设置与本地进度。',
    icon: 'help',
  },
};

const VoiceSettingsPanel: React.FC = () => {
  const {
    voiceAccent,
    voiceGender,
    voiceRate,
    voiceURI,
    isSpeechEnabled,
    isSpeaking,
    isSupported,
    canSpeak,
    availableVoices,
    englishVoices,
    hasLocalEnglishVoice,
    selectedVoice,
    speechError,
    setVoiceAccent,
    setVoiceProfile,
    toggleSpeechEnabled,
    updateVoiceRate,
    setVoiceURI,
    preview,
    clearSpeechError,
  } = useVoiceSettings();
  const { initAudio } = useSoundEffect();
  const selectedVoiceAvailable =
    !voiceURI || englishVoices.some((voice) => voice.voiceURI === voiceURI);

  return (
    <section className="jlb-settings-card">
      <div className="jlb-settings-card__heading">
        <span className="jlb-section-icon jlb-section-icon--purple">
          <Icon name="play" size={18} />
        </span>
        <div>
          <h2>发音设置</h2>
          <p>控制句子自动朗读、发音人、音色与语速</p>
        </div>
      </div>

      <div className="jlb-voice-grid">
        <div className="jlb-setting-row">
          <div>
            <strong>语音播报</strong>
            <span>练习时自动朗读当前单词或句子</span>
          </div>
          <button
            type="button"
            className={`jlb-switch${isSpeechEnabled ? ' is-on' : ''}`}
            role="switch"
            aria-checked={isSpeechEnabled}
            disabled={!isSupported}
            onClick={toggleSpeechEnabled}
          >
            <span />
          </button>
        </div>

        <div className="jlb-setting-row">
          <div>
            <strong>发音语言</strong>
            <span>切换美式英语或英式英语口音</span>
          </div>
          <div className="jlb-rate-group" role="group" aria-label="发音语言">
            {SPEECH_ACCENTS.map((accent) => (
              <button
                key={accent.value}
                type="button"
                className={voiceAccent === accent.value ? 'is-active' : ''}
                disabled={!isSupported}
                onClick={() => setVoiceAccent(accent.value)}
              >
                {accent.label}
              </button>
            ))}
          </div>
        </div>

        <div className="jlb-setting-row">
          <div>
            <strong>默认音色</strong>
            <span>当前：{getVoiceProfileLabel(voiceAccent, voiceGender)}</span>
          </div>
          <div className="jlb-rate-group" role="group" aria-label="默认音色">
            {(['female', 'male'] as const).map((gender) => (
              <button
                key={gender}
                type="button"
                className={voiceGender === gender ? 'is-active' : ''}
                disabled={!isSupported}
                onClick={() => setVoiceProfile(voiceAccent, gender)}
              >
                {gender === 'female' ? '女声' : '男声'}
              </button>
            ))}
          </div>
        </div>

        <div className="jlb-setting-row jlb-setting-row--wide">
          <div>
            <strong>系统发音人</strong>
            <span>
              {!isSupported
                ? '当前浏览器不支持语音合成'
                : selectedVoice
                  ? `当前：${selectedVoice.name}`
                  : '使用系统默认英文发音'}
            </span>
          </div>
          <select
            className="jlb-select"
            value={voiceURI || ''}
            onChange={(event) => setVoiceURI(event.target.value || null)}
            disabled={!isSupported || englishVoices.length === 0}
            aria-label="选择系统发音人"
          >
            <option value="">
              自动选声 · {getVoiceProfileLabel(voiceAccent, voiceGender)}
            </option>
            {voiceURI && !selectedVoiceAvailable && (
              <option value={voiceURI}>已保存的发音人当前不可用</option>
            )}
            {englishVoices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name} · {voice.lang}
              </option>
            ))}
          </select>
        </div>

        <div className="jlb-setting-row jlb-setting-row--wide">
          <div>
            <strong>朗读语速</strong>
            <span>当前 {voiceRate}x，设置会自动保存</span>
          </div>
          <div className="jlb-rate-group">
            {SPEECH_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                className={Math.abs(voiceRate - rate) < 0.01 ? 'is-active' : ''}
                onClick={() => updateVoiceRate(rate)}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {speechError && (
        <div className="jlb-voice-error" role="alert">
          <Icon name="help" size={16} />
          <span>{speechError}</span>
          <button type="button" onClick={clearSpeechError}>
            关闭
          </button>
        </div>
      )}

      <div className="jlb-voice-preview-row">
        <span>
          {!isSupported
            ? '当前浏览器不支持语音合成'
            : availableVoices.length === 0
              ? '尚未加载系统发音人，首次播放时浏览器会自动加载'
              : !hasLocalEnglishVoice
                ? '未检测到本地英文音色，播放时将自动启用备用发音'
                : `已加载 ${availableVoices.length} 个系统发音人`}
        </span>
        <button
          type="button"
          className="jlb-button jlb-button--primary"
          disabled={!canSpeak}
          onClick={() => {
            initAudio();
            preview();
          }}
        >
          <Icon name="play" size={15} />
          {isSpeaking ? '朗读中…' : '试听发音'}
        </button>
      </div>
    </section>
  );
};

const AnalyticsPage: React.FC<{
  activity: LearningActivityData;
  myCourseIds: string[];
  courseEntries: CourseSummary[];
  progress: Props['progress'];
  onNavigate: (view: AppView) => void;
}> = ({ activity, myCourseIds, courseEntries, progress, onNavigate }) => {
  const goal = activity.dailyGoal;
  const totalWords = Object.values(activity.days).reduce((sum, day) => sum + day.words, 0);
  const totalMinutes = Math.round(
    Object.values(activity.days).reduce((sum, day) => sum + day.minutes, 0)
  );
  const learningDays = Object.values(activity.days).filter((day) => day.words > 0).length;
  const checkedDays = Object.values(activity.days).filter((day) => day.words >= goal).length;
  const completedCourses = courseEntries.filter(
    (entry) => myCourseIds.includes(entry.id) && progress[entry.id]?.completed
  ).length;

  const lastSevenDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      const key = toDateKey(date);
      return {
        key,
        label: date.toLocaleDateString('zh-CN', { weekday: 'short' }).replace('周', ''),
        words: activity.days[key]?.words ?? 0,
        isToday: key === todayKey(),
      };
    });
  }, [activity.days]);

  const maxWords = Math.max(goal, ...lastSevenDays.map((day) => day.words), 1);
  const heatDays = useMemo(() => {
    return Array.from({ length: 35 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (34 - index));
      const key = toDateKey(date);
      const words = activity.days[key]?.words ?? 0;
      const level =
        words <= 0
          ? 'none'
          : words < goal * 0.25
            ? 'low'
            : words < goal * 0.5
              ? 'moderate'
              : words < goal
                ? 'high'
                : 'higher';
      return { key, words, level };
    });
  }, [activity.days, goal]);

  return (
    <div className="jlb-secondary-page">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name="chart" size={15} />
            成长分析
          </span>
          <h1>每一次练习都算数</h1>
          <p>根据本地学习记录生成，进度只保存在当前设备。</p>
        </div>
        <button
          type="button"
          className="jlb-button jlb-button--primary"
          onClick={() => onNavigate('courses')}
        >
          <Icon name="play" size={15} />
          继续学习
        </button>
      </header>

      <div className="jlb-analytics-stats">
        {[
          { label: '累计练习', value: totalWords, unit: '词句', icon: 'bookOpen' as IconName },
          { label: '学习时长', value: totalMinutes, unit: '分钟', icon: 'clock' as IconName },
          { label: '学习天数', value: learningDays, unit: '天', icon: 'calendar' as IconName },
          { label: '完成课程', value: completedCourses, unit: '个', icon: 'award' as IconName },
        ].map((stat) => (
          <div className="jlb-stat-card" key={stat.label}>
            <span>
              <Icon name={stat.icon} size={18} />
            </span>
            <small>{stat.label}</small>
            <strong>
              {stat.value}
              <em>{stat.unit}</em>
            </strong>
          </div>
        ))}
      </div>

      <div className="jlb-analytics-grid">
        <section className="jlb-settings-card">
          <div className="jlb-settings-card__heading">
            <span className="jlb-section-icon jlb-section-icon--purple">
              <Icon name="chart" size={18} />
            </span>
            <div>
              <h2>最近 7 天练习量</h2>
              <p>每日完成 {goal} 个词句即可打卡</p>
            </div>
          </div>
          <div className="jlb-bar-chart">
            {lastSevenDays.map((day) => (
              <div className="jlb-bar-chart__item" key={day.key}>
                <span className="jlb-bar-chart__value">{day.words || ''}</span>
                <div className="jlb-bar-chart__track">
                  <span
                    className={day.isToday ? 'is-today' : ''}
                    style={{ height: `${Math.max(day.words > 0 ? 8 : 2, (day.words / maxWords) * 100)}%` }}
                  />
                </div>
                <small>{day.label}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="jlb-settings-card">
          <div className="jlb-settings-card__heading">
            <span className="jlb-section-icon jlb-section-icon--green">
              <Icon name="flame" size={18} />
            </span>
            <div>
              <h2>近 5 周学习热度</h2>
              <p>累计打卡 {checkedDays} 天</p>
            </div>
          </div>
          <div className="jlb-analytics-heat">
            {heatDays.map((day) => (
              <span
                key={day.key}
                className={`jlb-heat-cell jlb-heat-cell--${day.level}`}
                title={`${day.key} · ${day.words} 词`}
              />
            ))}
          </div>
          <div className="jlb-heatmap__legend">
            <span>少</span>
            {['none', 'low', 'moderate', 'high', 'higher'].map((level) => (
              <i key={level} className={`jlb-heat-cell jlb-heat-cell--${level}`} />
            ))}
            <span>多</span>
          </div>
        </section>
      </div>
    </div>
  );
};

interface WordTile extends WordItem {
  entry: CourseSummary;
  index: number;
}

const WordCollectionPage: React.FC<{
  kind: 'review' | 'wordbook';
  courseEntries: CourseSummary[];
  myCourseIds: string[];
  progress: Props['progress'];
  loadCourseById: (courseId: string) => Promise<CourseGroup>;
  onSelectCourse: (course: CourseSummary, mode: PracticeMode) => void;
}> = ({
  kind,
  courseEntries,
  myCourseIds,
  progress,
  loadCourseById,
  onSelectCourse,
}) => {
  const { speak, canSpeak, isSpeaking } = useVoiceSettings();
  const { initAudio } = useSoundEffect();
  const [words, setWords] = useState<WordTile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const preferredEntries = useMemo(
    () => courseEntries.filter((entry) => myCourseIds.includes(entry.id)),
    [courseEntries, myCourseIds]
  );
  const sourceEntries = useMemo(
    () => (preferredEntries.length > 0 ? preferredEntries : courseEntries),
    [courseEntries, preferredEntries]
  );

  useEffect(() => {
    let cancelled = false;

    const loadWords = async () => {
      const items: WordTile[] = [];
      for (const entry of sourceEntries) {
        if (items.length >= 24) break;
        const course = await loadCourseById(entry.id);
        if (cancelled) return;
        for (let index = 0; index < course.words.length && items.length < 24; index += 1) {
          items.push({ ...course.words[index], entry, index });
        }
      }
      if (cancelled) return;
      setWords(items);
      setError(null);
      setLoading(false);
    };

    loadWords().catch((loadError: unknown) => {
      if (cancelled) return;
      setError(loadError instanceof Error ? loadError.message : '词句加载失败');
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [loadCourseById, sourceEntries]);

  return (
    <div className="jlb-secondary-page">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name={kind === 'review' ? 'bookmark' : 'book'} size={15} />
            {kind === 'review' ? '复习本' : '生词本'}
          </span>
          <h1>{kind === 'review' ? '今日推荐复习' : '我的生词本'}</h1>
          <p>
            {kind === 'review'
              ? '从最近学习的课程中整理词句，点击发音或进入课程继续练习。'
              : '集中查看课程中的重点词句，随时听发音。'}
          </p>
        </div>
        <span className="jlb-count-pill">{loading ? '正在加载…' : `${words.length} 个词句`}</span>
      </header>

      {loading ? (
        <PageLoading label="正在加载词句…" />
      ) : error ? (
        <div className="jlb-empty-state jlb-empty-state--small">
          <span className="jlb-empty-state__icon">
            <Icon name="bookOpen" size={25} />
          </span>
          <h2>词句加载失败</h2>
          <p>{error}，请稍后重试。</p>
        </div>
      ) : (
        <div className="jlb-word-collection">
          {words.map((word) => (
            <article className="jlb-word-tile" key={`${word.entry.id}-${word.index}`}>
              <button
                type="button"
                className={`jlb-word-tile__speak${isSpeaking ? ' is-speaking' : ''}`}
                disabled={!canSpeak}
                onClick={() => {
                  initAudio();
                  speak(word.en);
                }}
                aria-label={`朗读 ${word.en}`}
              >
                <Icon name="play" size={14} />
              </button>
              <strong>{word.en}</strong>
              {word.ipa && <span>{word.ipa}</span>}
              <p>{word.zh}</p>
              <button
                type="button"
                className="jlb-word-tile__course"
                onClick={() => onSelectCourse(word.entry, word.entry.mode)}
              >
                {word.entry.title}
                <Icon name="arrowUpRight" size={12} />
              </button>
              {progress[word.entry.id]?.completed && (
                <span className="jlb-word-tile__done">
                  <Icon name="check" size={11} />
                </span>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

const NotebookPage: React.FC = () => {
  const [note, setNote] = useState(() => localStorage.getItem('julebu_notebook_v1') || '');
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      localStorage.setItem('julebu_notebook_v1', note);
      setSaved(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [note]);

  return (
    <div className="jlb-secondary-page">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name="edit" size={15} />
            笔记本
          </span>
          <h1>记录今天学到的表达</h1>
          <p>笔记自动保存在当前浏览器，刷新页面也不会丢失。</p>
        </div>
        <span className="jlb-count-pill">{saved ? '已保存' : '保存中…'}</span>
      </header>
      <section className="jlb-notebook">
        <div className="jlb-notebook__toolbar">
          <span>
            <Icon name="edit" size={15} />
            我的英语笔记
          </span>
          <button
            type="button"
            className="jlb-button jlb-button--outline jlb-button--small"
            onClick={() => setNote('')}
          >
            清空
          </button>
        </div>
        <textarea
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setSaved(false);
          }}
          placeholder={'例如：\nAn apple a day keeps the doctor away.\n每天一个苹果，医生远离我。'}
        />
      </section>
    </div>
  );
};

const WordThemeSettingsPanel: React.FC = () => {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <section className="jlb-settings-card">
      <div className="jlb-settings-card__heading">
        <span className="jlb-section-icon jlb-section-icon--purple">
          <Icon name={resolvedTheme === 'dark' ? 'moon' : 'sun'} size={18} />
        </span>
        <div>
          <h2>背单词主题</h2>
          <p>选择背单词和词卡使用白天或黑夜界面，设置会自动保存</p>
        </div>
      </div>
      <div className="jlb-theme-options" role="group" aria-label="背单词主题">
        <button
          type="button"
          className={theme === 'light' ? 'is-active' : ''}
          aria-pressed={theme === 'light'}
          onClick={() => setTheme('light')}
        >
          <Icon name="sun" size={17} />
          <span>
            <strong>白天模式</strong>
            <small>明亮背景，适合白天学习</small>
          </span>
        </button>
        <button
          type="button"
          className={theme === 'dark' ? 'is-active' : ''}
          aria-pressed={theme === 'dark'}
          onClick={() => setTheme('dark')}
        >
          <Icon name="moon" size={17} />
          <span>
            <strong>黑夜模式</strong>
            <small>深色背景，适合夜间学习</small>
          </span>
        </button>
        <button
          type="button"
          className={theme === 'system' ? 'is-active' : ''}
          aria-pressed={theme === 'system'}
          onClick={() => setTheme('system')}
        >
          <Icon name="monitor" size={17} />
          <span>
            <strong>跟随系统</strong>
            <small>自动匹配设备主题</small>
          </span>
        </button>
      </div>
    </section>
  );
};

const SettingsPage: React.FC<{
  activity: LearningActivityData;
  onSetDailyGoal: (goal: number) => void;
}> = ({ activity, onSetDailyGoal }) => (
  <div className="jlb-secondary-page">
    <header className="jlb-page-heading">
      <div>
        <span className="jlb-page-heading__eyebrow">
          <Icon name="settings" size={15} />
          设置
        </span>
        <h1>学习与发音设置</h1>
        <p>所有设置会自动保存在当前设备，不会上传到服务器。</p>
      </div>
    </header>

    <VoiceSettingsPanel />
    <WordThemeSettingsPanel />

    <section className="jlb-settings-card">
      <div className="jlb-settings-card__heading">
        <span className="jlb-section-icon jlb-section-icon--orange">
          <Icon name="target" size={18} />
        </span>
        <div>
          <h2>每日学习目标</h2>
          <p>完成目标词句数量后，当天自动记为已打卡</p>
        </div>
      </div>
      <div className="jlb-goal-options jlb-goal-options--row">
        {[10, 20, 30, 40, 60].map((goal) => (
          <button
            key={goal}
            type="button"
            className={activity.dailyGoal === goal ? 'is-active' : ''}
            onClick={() => onSetDailyGoal(goal)}
          >
            <strong>{goal}</strong>
            <span>词 / 天</span>
          </button>
        ))}
      </div>
    </section>

    <section className="jlb-settings-card">
      <div className="jlb-settings-card__heading">
        <span className="jlb-section-icon jlb-section-icon--blue">
          <Icon name="monitor" size={18} />
        </span>
        <div>
          <h2>本地数据</h2>
          <p>课程进度、打卡记录、金币与笔记仅保存在当前浏览器</p>
        </div>
      </div>
      <div className="jlb-info-banner">
        <Icon name="check" size={17} />
        <span>当前为离线学习模式，不需要登录账号，也不会产生真实支付。</span>
      </div>
    </section>
  </div>
);

const ProfilePage: React.FC<{
  activity: LearningActivityData;
  onNavigate: (view: AppView) => void;
}> = ({ activity, onNavigate }) => {
  const totalWords = Object.values(activity.days).reduce((sum, day) => sum + day.words, 0);
  const totalMinutes = Math.round(
    Object.values(activity.days).reduce((sum, day) => sum + day.minutes, 0)
  );
  const learningDays = Object.values(activity.days).filter((day) => day.words > 0).length;

  return (
    <div className="jlb-secondary-page">
      <section className="jlb-profile-card">
        <div className="jlb-profile-card__cover" />
        <div className="jlb-profile-card__content">
          <span className="jlb-profile-card__avatar">学</span>
          <div>
            <h1>本地学习者</h1>
            <p>坚持用句子学英语 · 离线学习空间</p>
          </div>
          <button
            type="button"
            className="jlb-button jlb-button--outline"
            onClick={() => onNavigate('settings')}
          >
            <Icon name="settings" size={15} />
            编辑设置
          </button>
        </div>
        <div className="jlb-profile-stats">
          <div>
            <strong>{learningDays}</strong>
            <span>学习天数</span>
          </div>
          <div>
            <strong>{totalWords}</strong>
            <span>练习词句</span>
          </div>
          <div>
            <strong>{totalMinutes}</strong>
            <span>学习分钟</span>
          </div>
          <div>
            <strong>{activity.coins}</strong>
            <span>学习金币</span>
          </div>
        </div>
      </section>

      <div className="jlb-profile-grid">
        {[
          { view: 'courses' as AppView, title: '我的课程包', desc: '继续当前学习计划', icon: 'bookOpen' as IconName },
          { view: 'analytics' as AppView, title: '成长分析', desc: '查看打卡与学习趋势', icon: 'chart' as IconName },
          { view: 'review' as AppView, title: '复习本', desc: '巩固最近学习内容', icon: 'bookmark' as IconName },
          { view: 'invite' as AppView, title: '邀请好友', desc: '和朋友一起坚持学习', icon: 'gift' as IconName },
        ].map((item) => (
          <button
            type="button"
            className="jlb-profile-link"
            key={item.view}
            onClick={() => onNavigate(item.view)}
          >
            <span>
              <Icon name={item.icon} size={19} />
            </span>
            <div>
              <strong>{item.title}</strong>
              <small>{item.desc}</small>
            </div>
            <Icon name="chevronRight" size={16} />
          </button>
        ))}
      </div>
    </div>
  );
};

const HelpPage: React.FC = () => {
  const faqs = [
    ['打卡是怎么计算的？', '每天练习的词句数量达到每日目标后，当天会自动记为已打卡。连胜天数会从今天或昨天开始向前连续计算。'],
    ['学习进度保存在哪里？', '课程进度、打卡记录、学习金币、发音设置和笔记都保存在当前浏览器的 localStorage 中。'],
    ['如何调整发音？', '进入设置或侧边栏底部，可以切换美式英语/英式英语、女声/男声，选择系统发音人，并调整 0.6x 至 1.2x 语速。'],
    ['课程包有数量限制吗？', '没有。课程库已全部开放，所有课程都可以自由加入、学习和切换，数量不限。'],
  ];
  return (
    <div className="jlb-secondary-page">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name="help" size={15} />
            帮助中心
          </span>
          <h1>帮助与反馈</h1>
          <p>快速了解打卡、课程包、发音与本地数据。</p>
        </div>
      </header>
      <div className="jlb-faq-list">
        {faqs.map(([question, answer], index) => (
          <details key={question} open={index === 0}>
            <summary>
              <span>{question}</span>
              <Icon name="chevronDown" size={16} />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
};

const GenericPage: React.FC<{
  view: AppView;
  onNavigate: (view: AppView) => void;
  onStartLearning: () => void;
}> = ({ view, onNavigate, onStartLearning }) => {
  const copy = PAGE_COPY[view] ?? {
    eyebrow: '句乐部',
    title: '学习空间',
    description: '继续你的英语学习计划。',
    icon: 'sparkles' as IconName,
  };

  if (view === 'invite' || view === 'redeem') {
    const isInvite = view === 'invite';
    return (
      <div className="jlb-secondary-page">
        <header className="jlb-page-heading">
          <div>
            <span className="jlb-page-heading__eyebrow">
              <Icon name={copy.icon} size={15} />
              {copy.eyebrow}
            </span>
            <h1>{copy.title}</h1>
            <p>{copy.description}</p>
          </div>
        </header>
        <section className="jlb-action-banner">
          <span className="jlb-action-banner__icon">
            <Icon name={copy.icon} size={26} />
          </span>
          <h2>{isInvite ? '分享本地版地址' : '离线版无需兑换'}</h2>
          <p>
            {isInvite
              ? '复制当前页面地址发给朋友，对方打开后即可一起使用。'
              : '所有课程包已经开放，不需要输入兑换码或支付费用。'}
          </p>
          {isInvite ? (
            <button
              type="button"
              className="jlb-button jlb-button--primary"
              onClick={() => navigator.clipboard?.writeText(window.location.href)}
            >
              <Icon name="share" size={15} />
              复制分享地址
            </button>
          ) : (
            <button
              type="button"
              className="jlb-button jlb-button--primary"
              onClick={() => onNavigate('courses')}
            >
              前往学习中心
            </button>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="jlb-secondary-page">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name={copy.icon} size={15} />
            {copy.eyebrow}
          </span>
          <h1>{copy.title}</h1>
          <p>{copy.description}</p>
        </div>
      </header>
      <section className="jlb-action-banner jlb-action-banner--compact">
        <span className="jlb-action-banner__icon">
          <Icon name={copy.icon} size={25} />
        </span>
        <h2>专注本地学习体验</h2>
        <p>该模块需要联网账号或社区服务。当前版本保留完整入口，但不会伪造在线数据。</p>
        <button type="button" className="jlb-button jlb-button--primary" onClick={onStartLearning}>
          去练习课程
        </button>
      </section>
    </div>
  );
};

export const SecondaryView: React.FC<Props> = ({
  view,
  courseEntries,
  myCourseIds,
  progress,
  activity,
  loadCourseById,
  onSelectCourse,
  onNavigate,
  onSetDailyGoal,
}) => {
  if (view === 'analytics') {
    return (
      <AnalyticsPage
        activity={activity}
        myCourseIds={myCourseIds}
        courseEntries={courseEntries}
        progress={progress}
        onNavigate={onNavigate}
      />
    );
  }
  if (view === 'review' || view === 'wordbook') {
    return (
      <WordCollectionPage
        kind={view}
        courseEntries={courseEntries}
        myCourseIds={myCourseIds}
        progress={progress}
        loadCourseById={loadCourseById}
        onSelectCourse={onSelectCourse}
      />
    );
  }
  if (view === 'notebook') return <NotebookPage />;
  if (view === 'settings') {
    return <SettingsPage activity={activity} onSetDailyGoal={onSetDailyGoal} />;
  }
  if (view === 'profile') {
    return <ProfilePage activity={activity} onNavigate={onNavigate} />;
  }
  if (view === 'help') return <HelpPage />;

  const startLearning = () => {
    const first = courseEntries.find((entry) => myCourseIds.includes(entry.id)) ?? courseEntries[0];
    if (first) onSelectCourse(first, first.mode);
    else onNavigate('courses');
  };

  return (
    <GenericPage
      view={view}
      onNavigate={onNavigate}
      onStartLearning={startLearning}
    />
  );
};
