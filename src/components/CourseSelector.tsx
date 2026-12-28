import React, { useMemo, useState } from 'react';
import { SPEECH_RATES, useVoiceSettings } from '../hooks/useVoiceSettings';
import { useSoundEffect } from '../hooks/useSoundEffect';
import { WordRun } from './WordRun';
import type { CourseGroup } from '../types';
import { getCourseProgressStats, type CourseProgress } from '../hooks/useLocalProgress';

type TabKey = 'themes' | 'dictation' | 'carl';

interface Props {
  themeCourses: CourseGroup[];
  dictationCourses: CourseGroup[];
  carlCourses: CourseGroup[];
  onSelectCourse: (course: CourseGroup, mode: TabKey) => void;
  progress: Record<string, CourseProgress>;
}

const TABS: { key: TabKey; label: string; desc: string }[] = [
  { key: 'themes', label: '主题句式挑战', desc: '从单词到整句，循序渐进练出肌肉记忆' },
  { key: 'dictation', label: '场景单词学习', desc: '按大纲与场景分类，先认词再听写' },
  { key: 'carl', label: 'Carl 句式课程', desc: '源自 Earthworm 开源项目的系统句式课' },
];

const LEVELS = ['全部', '初中大纲', '高中大纲', '四级精选'];

const FAQS: { q: string; a: string }[] = [
  {
    q: '和背单词 App 有什么不同？',
    a: '背单词 App 练的是认识单词，这里练的是把单词放进句子里用出来。你可能认识 apple 这个词，但能脱口而出 "An apple a day keeps the doctor away" 吗？从句子出发，把单词放回真实语境里练。',
  },
  {
    q: '需要登录或联网吗？',
    a: '不需要。本项目是纯前端离线版，所有课程数据与基础词典都内置在本地，打开浏览器就能练，学习进度保存在你的设备上。',
  },
  {
    q: '三种练习模式怎么选？',
    a: '「主题句式挑战」从单词过渡到整句；「场景单词学习」按大纲分类，适合先认词；「Carl 句式课程」是成体系的句式课。零基础建议从场景单词开始。',
  },
  {
    q: '怎么切换发音和语速？',
    a: '课程列表上方可以开关语音播报、切换美式男声 / 女声、选择系统发音人并试听，还提供 0.6x / 0.8x / 1.0x / 1.2x 四档语速，设置会自动记住。练习中点击任意单词也能单独听发音。',
  },
  {
    q: '键盘操作有哪些？',
    a: '练习时直接敲字母输入，按 Space 或 Enter 确认；Ctrl + \' 播放发音，Ctrl + ; 显示答案，← → 在题目之间切换，Esc 关闭弹窗。',
  },
];

export const CourseSelector: React.FC<Props> = ({
  themeCourses,
  dictationCourses,
  carlCourses,
  onSelectCourse,
  progress,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('themes');
  const [activeLevel, setActiveLevel] = useState<string>('全部');
  const {
    voiceGender,
    voiceRate,
    voiceURI,
    isSpeechEnabled,
    isSpeaking,
    isSupported,
    canSpeak,
    availableVoices,
    englishVoices,
    selectedVoice,
    toggleVoiceGender,
    toggleSpeechEnabled,
    updateVoiceRate,
    setVoiceURI,
    preview,
  } = useVoiceSettings();
  const { initAudio } = useSoundEffect();
  const selectedVoiceAvailable =
    !voiceURI || englishVoices.some((voice) => voice.voiceURI === voiceURI);

  const filteredDictation = useMemo(
    () =>
      activeLevel === '全部'
        ? dictationCourses
        : dictationCourses.filter((course) => course.category === activeLevel),
    [dictationCourses, activeLevel]
  );

  const courses =
    activeTab === 'themes' ? themeCourses : activeTab === 'carl' ? carlCourses : filteredDictation;

  const activeTabMeta = TABS.find((tab) => tab.key === activeTab)!;

  const totalItems = useMemo(
    () =>
      [...themeCourses, ...dictationCourses, ...carlCourses].reduce(
        (sum, course) => sum + course.words.length,
        0
      ),
    [themeCourses, dictationCourses, carlCourses]
  );

  const totalCourses = themeCourses.length + dictationCourses.length + carlCourses.length;
  const completedCourses = useMemo(
    () =>
      [...themeCourses, ...dictationCourses, ...carlCourses].filter(
        (course) => progress[course.id]?.completed
      ).length,
    [themeCourses, dictationCourses, carlCourses, progress]
  );

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="page">
          <div className="hero__head">
            <div className="hero-badge">
              <span className="hero-badge__dot" />
              <span>
                本地离线 · <strong>无需登录</strong>
              </span>
            </div>

            <h1 className="hero__title">
              像玩游戏一样，用<span className="accent">句子</span>学英语
            </h1>

            <p className="hero__subtitle">
              谨慎体验 <span className="underline">小心上瘾</span>
            </p>

            <div className="hero__actions">
              <a className="btn btn-primary btn-lg" href="#courses">
                马上开始
              </a>
              <a className="btn btn-outline btn-lg" href="#features">
                了解功能
              </a>
            </div>
          </div>

          {/* 游戏预览 */}
          <div className="hero-preview">
            <div className="stage-topbar">
              <div className="stage-topbar__title">
                <span>感受一下连词成句的魅力</span>
                <span className="stage-topbar__index">(9/9)</span>
              </div>
              <div className="stage-topbar__spacer" />
              <div className="stage-score">10,500</div>
            </div>
            <div className="stage-progress">
              <div className="stage-progress__fill" style={{ width: '100%' }} />
            </div>
            <div className="stage-main">
              <div className="stage-words">
                <WordRun
                  color="#7a5b14"
                  words={[{ text: 'I', ipa: '/aɪ/', pos: 'pronoun', zh: '我', state: 'done' }]}
                />
                <WordRun
                  color="#7f1d1d"
                  words={[{ text: 'like', ipa: '/laɪk/', pos: 'verb', zh: '喜欢', state: 'done' }]}
                />
                <WordRun
                  color="#2a4b80"
                  words={[
                    { text: 'to', ipa: '/tuː/', pos: 'aux', zh: '（不定式标记）', state: 'done' },
                    { text: 'eat', ipa: '/iːt/', pos: 'verb', zh: '吃', state: 'done' },
                  ]}
                />
                <WordRun
                  color="#4c1d95"
                  words={[
                    { text: 'fresh', ipa: '/freʃ/', pos: 'adj', zh: '新鲜的', state: 'done' },
                    { text: 'apples', ipa: '/ˈæplz/', pos: 'noun', zh: '苹果（复数）', state: 'done' },
                  ]}
                />
                <WordRun
                  color="#0f5c5c"
                  words={[
                    { text: 'every', ipa: '/ˈevri/', pos: 'det', zh: '每一个', state: 'done' },
                    { text: 'morning', ipa: '/ˈmɔːrnɪŋ/', pos: 'noun', zh: '早上', state: 'done' },
                  ]}
                />
              </div>
              <div className="stage-zh">我喜欢每天早上吃新鲜的苹果。</div>
            </div>
          </div>

          {/* 数据统计 */}
          <dl className="stats">
            <div className="stat-card">
              <span className="stat-card__icon" style={{ color: '#c084fc' }}>
                👥
              </span>
              <dt className="stat-card__label">内置课程</dt>
              <dd className="stat-card__value">
                {totalCourses}
                <small>门</small>
              </dd>
            </div>
            <div className="stat-card">
              <span className="stat-card__icon" style={{ color: '#34d399' }}>
                📚
              </span>
              <dt className="stat-card__label">练习条目</dt>
              <dd className="stat-card__value">
                {totalItems.toLocaleString()}
                <small>+</small>
              </dd>
            </div>
            <div className="stat-card">
              <span className="stat-card__icon" style={{ color: '#fbbf24' }}>
                ✅
              </span>
              <dt className="stat-card__label">已完成课程</dt>
              <dd className="stat-card__value">{completedCourses}</dd>
            </div>
            <div className="stat-card">
              <span className="stat-card__icon" style={{ color: '#fb7185' }}>
                🔥
              </span>
              <dt className="stat-card__label">随时开练</dt>
              <dd className="stat-card__value">
                24<small>h</small>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ---------- 课程浏览 ---------- */}
      <section className="courses" id="courses">
        <div className="page page--narrow">
          <div className="courses__head">
            <h2 className="courses__title">全部课程</h2>
            <p className="courses__desc">{activeTabMeta.desc}</p>
          </div>

          <div className="toolbar">
            <div className="toolbar__group" role="tablist" aria-label="课程类型">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  className={`tab${activeTab === tab.key ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="voice-bar">
              <button
                type="button"
                className={`btn btn-outline btn-sm${isSpeechEnabled ? '' : ' is-off'}`}
                onClick={toggleSpeechEnabled}
                disabled={!isSupported}
                aria-pressed={isSpeechEnabled}
                title={isSpeechEnabled ? '点击关闭语音播报' : '点击开启语音播报'}
              >
                {isSpeechEnabled ? '🔊 语音开' : '🔇 语音关'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={toggleVoiceGender}
                disabled={!isSupported}
                title="点击切换发音人"
              >
                {voiceGender === 'female' ? '👩 美式女声' : '👨 美式男声'}
              </button>
              <select
                className="voice-select"
                value={voiceURI || ''}
                onChange={(event) => setVoiceURI(event.target.value || null)}
                disabled={!isSupported || englishVoices.length === 0}
                aria-label="选择系统发音人"
                title={selectedVoice ? `当前：${selectedVoice.name}` : '选择系统发音人'}
              >
                <option value="">
                  自动选声 · {voiceGender === 'female' ? '女声' : '男声'}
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
              <button
                type="button"
                className={`btn btn-outline btn-sm voice-preview${isSpeaking ? ' is-speaking' : ''}`}
                onClick={() => {
                  initAudio();
                  preview();
                }}
                disabled={!canSpeak}
                title="试听当前语速和发音人"
              >
                {isSpeaking ? '朗读中…' : '▶ 试听'}
              </button>
              <div className="segmented" role="group" aria-label="语速">
                {SPEECH_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    className={`segmented__item${Math.abs(voiceRate - rate) < 0.01 ? ' is-active' : ''}`}
                    onClick={() => updateVoiceRate(rate)}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
              <span className="voice-current" aria-live="polite">
                {!isSupported
                  ? '当前浏览器不支持语音合成'
                  : selectedVoice
                    ? selectedVoice.name
                    : availableVoices.length === 0
                      ? '系统默认英文发音'
                      : '未找到英文发音人'}
              </span>
            </div>
          </div>

          {activeTab === 'dictation' && (
            <div className="toolbar" style={{ marginTop: '0.75rem' }}>
              <div className="toolbar__group">
                {LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`chip${activeLevel === level ? ' is-active' : ''}`}
                    onClick={() => setActiveLevel(level)}
                  >
                    {level}
                  </button>
                ))}
              </div>
              <span className="page-toolbar__meta">{filteredDictation.length} 个课程</span>
            </div>
          )}

          <div className="course-grid">
            {courses.map((course) => {
              const stats = progress[course.id];
              const { done, percent, completed } = getCourseProgressStats(
                stats,
                course.words.length
              );
              return (
                <div
                  key={course.id}
                  className="course-card"
                  onClick={() => {
                    initAudio();
                    onSelectCourse(course, activeTab);
                  }}
                >
                  <div className="course-card__head">
                    <h3 className="course-card__title">{course.title}</h3>
                    <span className="course-card__count">{course.words.length} 项</span>
                  </div>

                  <div className="course-card__meta">
                    <span className="badge">{course.category}</span>
                    {completed && <span className="course-card__done">✓</span>}
                    {stats?.maxScore ? <span>最高 {stats.maxScore.toLocaleString()} 分</span> : null}
                  </div>

                  {stats ? (
                    <div className="course-card__foot">
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="progress-label">
                        {done} / {course.words.length}
                      </span>
                    </div>
                  ) : (
                    <div className="course-card__foot">
                      <span className="progress-label">尚未开始</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- 功能亮点 ---------- */}
      <section className="section" id="features">
        <div className="page page--narrow">
          <h2 className="section__title">为什么选句乐部</h2>
          <div className="feature-list">
            <div className="feature">
              <div className="feature__text">
                <h3 className="feature__title">连对越多，越想继续</h3>
                <p className="feature__desc">
                  练习被做成了连击游戏——节奏感、即时反馈、Perfect 评分，你的好胜心会驱动你一遍又一遍地练下去。
                  每一遍都是有效训练，但你只会觉得"再来一局"。
                </p>
              </div>
              <div className="feature__visual">
                <div className="feature-panel">
                  <div className="feature-panel__row">
                    <span className="feature-panel__combo">Perfect × 13</span>
                    <span className="feature-panel__score">15,360</span>
                  </div>
                  <div className="feature-panel__bar">
                    <span style={{ width: '18%' }} />
                  </div>
                  <div className="feature-panel__chips">
                    <span className="feature-chip">it</span>
                    <span className="feature-chip">is</span>
                    <span className="feature-chip">very important</span>
                    <span className="feature-chip">for me</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="feature feature--reverse">
              <div className="feature__text">
                <h3 className="feature__title">从单词，到整句</h3>
                <p className="feature__desc">
                  课程会先把句子拆成语块，你一个词一个词地拼出来，再连成完整句子。音标、词性、中文释义全部标在词块上，
                  你练的不是孤立的词，而是真正能用出来的表达。
                </p>
              </div>
              <div className="feature__visual">
                <div className="feature-panel">
                  <div className="feature-panel__row">
                    <span className="feature-panel__label">音标 · 词性 · 释义</span>
                    <span className="feature-panel__label">逐词输入</span>
                  </div>
                  <div className="feature-panel__chips">
                    <span className="feature-chip">/ˈhæpi/</span>
                    <span className="feature-chip">形容词</span>
                    <span className="feature-chip">快乐的</span>
                    <span className="feature-chip">I feel happy today.</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="feature">
              <div className="feature__text">
                <h3 className="feature__title">随时有一个英语老师在旁边</h3>
                <p className="feature__desc">
                  每个词块都带音标和中文释义，答不上来可以一键显示答案、随时重播发音。与其硬猜或跳过，
                  不如当场弄懂再继续。
                </p>
              </div>
              <div className="feature__visual">
                <div className="feature-panel">
                  <div className="feature-panel__bubble feature-panel__bubble--user">
                    这里为什么用 in 不用 on？
                  </div>
                  <div className="feature-panel__bubble feature-panel__bubble--ai">
                    in 强调"在…内部"，on 强调"在…表面"。描述城市、房间这类有边界范围的空间时用 in。
                  </div>
                </div>
              </div>
            </div>

            <div className="feature feature--reverse">
              <div className="feature__text">
                <h3 className="feature__title">任何内容，都能变成练习</h3>
                <p className="feature__desc">
                  内置主题词库、大纲词汇与系统句式课，全部离线可用。课程数据是纯 JSON，
                  想学什么材料，直接往课程文件里加就行。
                </p>
              </div>
              <div className="feature__visual">
                <div className="feature-panel">
                  <div className="feature-panel__row">
                    <span className="feature-panel__label">主题句式</span>
                    <span className="feature-panel__label">{themeCourses.length} 门</span>
                  </div>
                  <div className="feature-panel__row">
                    <span className="feature-panel__label">场景单词</span>
                    <span className="feature-panel__label">{dictationCourses.length} 门</span>
                  </div>
                  <div className="feature-panel__row">
                    <span className="feature-panel__label">Carl 句式</span>
                    <span className="feature-panel__label">{carlCourses.length} 门</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 常见问题 ---------- */}
      <div className="faq-band">
        <div className="page">
          <section className="faq" id="faq">
            <h2 className="section__title">常见问题</h2>
            <div className="faq__list">
              {FAQS.map((item, index) => (
                <details className="faq__item" key={item.q} open={index === 0}>
                  <summary>
                    <h3 className="faq__question">{item.q}</h3>
                    <span className="faq__chevron">›</span>
                  </summary>
                  <div className="faq__answer">{item.a}</div>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ---------- 结尾 CTA ---------- */}
      <section className="cta">
        <div className="page">
          <h2 className="cta__title">立马玩起来</h2>
          <a className="btn btn-primary btn-lg" href="#courses">
            免费体验
          </a>
        </div>
      </section>

      {/* ---------- 页脚 ---------- */}
      <footer className="site-footer">
        <div className="page">
          <div className="site-footer__main">
            <nav>
              <div className="site-footer__grid">
                <div>
                  <h3 className="site-footer__heading">产品</h3>
                  <ul className="site-footer__list">
                    <li>
                      <a className="site-footer__link" href="#courses">
                        主题句式挑战
                      </a>
                    </li>
                    <li>
                      <a className="site-footer__link" href="#courses">
                        场景单词学习
                      </a>
                    </li>
                    <li>
                      <a className="site-footer__link" href="#courses">
                        Carl 句式课程
                      </a>
                    </li>
                    <li>
                      <a
                        className="site-footer__link"
                        href="https://julebu.co/"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        julebu.co ↗
                      </a>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="site-footer__heading">团队</h3>
                  <ul className="site-footer__list">
                    <li>
                      <a className="site-footer__link" href="#features">
                        功能介绍
                      </a>
                    </li>
                    <li>
                      <a className="site-footer__link" href="#faq">
                        常见问题
                      </a>
                    </li>
                    <li>
                      <a
                        className="site-footer__link"
                        href="https://github.com/cuixueshe/earthworm"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Earthworm (地龙)
                      </a>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="site-footer__heading">说明</h3>
                  <ul className="site-footer__list">
                    <li>本地离线版，无需登录</li>
                    <li>进度保存在当前设备</li>
                    <li>Carl 句式课程内容参考自开源项目 Earthworm</li>
                  </ul>
                </div>
              </div>
            </nav>
          </div>

          <div className="site-footer__bottom">
            <p>Copyright © 2023-2026, 句乐部. All rights reserved.</p>
            <p>本项目为本地离线学习工具，界面设计对齐 julebu.co</p>
          </div>
        </div>
      </footer>
    </>
  );
};
