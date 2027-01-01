import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSentenceBuilder } from '../hooks/useSentenceBuilder';
import { useSoundEffect } from '../hooks/useSoundEffect';
import { SPEECH_RATES, useVoiceSettings } from '../hooks/useVoiceSettings';
import { POS_LABEL, STEP_COLORS, buildLexicon, getPos, lookupWord } from '../lib/wordMeta';
import { lookupEnglishDefinition } from '../lib/wordDefinitions';
import type { PracticeMode } from '../hooks/useLearningActivity';
import { MovieClip } from './MovieClip';
import { WordRun, type RunWord } from './WordRun';
import type { CourseGroup } from '../types';

interface Props {
  course: CourseGroup;
  mode?: PracticeMode;
  onBack: () => void;
  onFinish: (score: number, combo: number) => void;
  startIndex?: number;
  onProgressUpdate?: (index: number) => void;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function matchesAt(full: string[], step: string[], from: number): number {
  for (let start = from; start + step.length <= full.length; start++) {
    if (step.every((word, i) => full[start + i] === word)) return start;
  }
  return -1;
}

/** 当前步骤在整句中的起始下标，用于把整句渲染成「已完成 / 输入中 / 待输入」 */
function getStepOffset(full: string[], steps: string[][], stepIndex: number): number {
  if (steps.length === 0) return 0;
  let offset = 0;
  for (let j = 0; j <= stepIndex; j++) {
    const step = steps[j];
    if (step.every((word, i) => full[i] === word)) {
      offset = 0;
      continue;
    }
    const found = matchesAt(full, step, offset);
    offset = found >= 0 ? found : offset;
    if (j < stepIndex) offset += step.length;
  }
  return offset;
}

export const Playground: React.FC<Props> = ({
  course,
  mode = 'themes',
  onBack,
  onFinish,
  startIndex,
  onProgressUpdate,
}) => {
  const [showSectionSelector, setShowSectionSelector] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWord, setSelectedWord] = useState<{
    word: RunWord;
    contextEn?: string;
    contextZh?: string;
  } | null>(null);
  const [englishDefinition, setEnglishDefinition] = useState('');
  const [definitionLoading, setDefinitionLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const { playClick, playError, playRight, initAudio } = useSoundEffect();
  const {
    speak,
    isSpeaking,
    isSpeechEnabled,
    isSupported,
    speechError,
    voiceRate,
    updateVoiceRate,
    toggleSpeechEnabled,
  } = useVoiceSettings();

  const handleStepComplete = useCallback(() => {
    playRight();
  }, [playRight]);

  const {
    gameState,
    currentRecord,
    typedInput,
    playCurrentAudio,
    stopAudio,
    toggleHint,
    resetGame,
    handleInputChar,
    jumpToIndex,
  } = useSentenceBuilder(
    course.words,
    playClick,
    playError,
    handleStepComplete,
    startIndex,
    onProgressUpdate,
    !showSectionSelector
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const wasSpeechEnabledRef = useRef(isSpeechEnabled);
  const lexicon = useMemo(
    () => buildLexicon(course.words, course.glossary),
    [course.glossary, course.words]
  );
  const total = course.words.length;

  const handleWordClick = useCallback(
    (word: RunWord) => {
      initAudio();
      setEnglishDefinition('');
      setDefinitionLoading(true);
      const contextEn = currentRecord?.sentenceEn || currentRecord?.en;
      const hasContext =
        !!contextEn &&
        contextEn.trim().toLowerCase() !== word.text.trim().toLowerCase();
      setSelectedWord({
        word,
        contextEn: hasContext ? contextEn : undefined,
        contextZh: hasContext ? currentRecord?.sentenceZh || currentRecord?.zh : undefined,
      });
      if (isSpeechEnabled && isSupported) {
        speak(word.text);
      }
      inputRef.current?.focus();
    },
    [currentRecord, initAudio, isSpeechEnabled, isSupported, speak]
  );

  useEffect(() => {
    if (!selectedWord) return;
    let cancelled = false;
    lookupEnglishDefinition(
      selectedWord.word.text,
      selectedWord.word.pos,
      selectedWord.word.zh,
      selectedWord.contextEn
    )
      .then((definition) => {
        if (!cancelled) setEnglishDefinition(definition);
      })
      .catch(() => {
        if (!cancelled) setEnglishDefinition('English definition is temporarily unavailable.');
      })
      .finally(() => {
        if (!cancelled) setDefinitionLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedWord]);

  const cycleRate = useCallback(() => {
    const currentIndex = SPEECH_RATES.findIndex((rate) => Math.abs(rate - voiceRate) < 0.01);
    const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % SPEECH_RATES.length;
    updateVoiceRate(SPEECH_RATES[nextIndex]);
  }, [updateVoiceRate, voiceRate]);

  const closeSectionSelector = useCallback(() => {
    setShowSectionSelector(false);
    setSearchTerm('');
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const handlePlayback = useCallback(() => {
    if (!isSpeechEnabled) {
      toggleSpeechEnabled();
      return;
    }
    playCurrentAudio();
  }, [isSpeechEnabled, playCurrentAudio, toggleSpeechEnabled]);

  useEffect(() => {
    const wasEnabled = wasSpeechEnabledRef.current;
    wasSpeechEnabledRef.current = isSpeechEnabled;
    if (
      !wasEnabled &&
      isSpeechEnabled &&
      (gameState.status !== 'idle' || gameState.currentWordIndex !== 0)
    ) {
      playCurrentAudio();
    }
  }, [gameState.currentWordIndex, gameState.status, isSpeechEnabled, playCurrentAudio]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  useEffect(() => {
    const focusRef = () => inputRef.current?.focus();
    focusRef();
    window.addEventListener('touchstart', focusRef);
    return () => window.removeEventListener('touchstart', focusRef);
  }, []);

  useEffect(() => {
    if (gameState.status === 'finished') return;
    const timer = window.setInterval(() => setElapsed((prev) => prev + 1), 1000);
    return () => window.clearInterval(timer);
  }, [gameState.status]);

  const goRelative = useCallback(
    (delta: number) => {
      const next = gameState.currentRecordIndex + delta;
      if (next < 0 || next >= total) return;
      jumpToIndex(next);
      setElapsed(0);
    },
    [gameState.currentRecordIndex, jumpToIndex, total]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedWord) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setSelectedWord(null);
        }
        return;
      }
      if (showSectionSelector) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeSectionSelector();
        }
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goRelative(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goRelative(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeSectionSelector, goRelative, selectedWord, showSectionSelector]);

  if (gameState.status === 'finished') {
    window.setTimeout(() => onFinish(gameState.totalScore, gameState.maxCombo), 0);
    return (
      <div className="stage-page">
        <div className="stage-main">
          <div className="stage-result animate-pop">
            <div className="stage-result__title">🎉 学习完成</div>
            <div className="stage-result__score">
              {gameState.totalScore.toLocaleString()}
              <small>分</small>
            </div>
            <p className="stage-result__meta">
              最大连击 <strong>{gameState.maxCombo}</strong> · 用时{' '}
              <strong>{formatDuration(elapsed)}</strong>
            </p>
            <div className="stage-result__actions">
              <button className="btn btn-dark" onClick={onBack}>
                返回课程列表
              </button>
              <button className="btn btn-primary" onClick={resetGame}>
                再练一遍
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentRecord) return null;

  // 渲染整句：已完成 / 输入中 / 待输入，并按两词一组切语块着色
  const stepOffset = getStepOffset(
    gameState.fullSentenceWords,
    gameState.sentenceSteps,
    gameState.sentenceStepIndex
  );
  const doneUntil = stepOffset + gameState.currentWordIndex;

  const runs: { words: RunWord[]; color: string }[] = [];
  for (let i = 0; i < gameState.fullSentenceWords.length; i += 2) {
    const slice = gameState.fullSentenceWords.slice(i, i + 2);
    runs.push({
      color: STEP_COLORS[Math.floor(i / 2) % STEP_COLORS.length],
      words: slice.map((word, offset) => {
        const index = i + offset;
        const info = lookupWord(lexicon, word);
        const state =
          index < doneUntil
            ? 'done'
            : index === doneUntil
              ? 'active'
              : 'pending';
        return {
          text: word,
          ipa: info.ipa,
          pos: getPos(word),
          zh: info.zh,
          state,
          typed: state === 'active' ? typedInput : undefined,
          showHint: gameState.showHint,
        } satisfies RunWord;
      }),
    });
  }

  const filteredSections = course.words
    .map((word, index) => ({ word, index }))
    .filter(
      (item) =>
        item.word.en.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.word.zh.includes(searchTerm) ||
        (item.index + 1).toString() === searchTerm
    );

  const progress = total > 0 ? (gameState.currentRecordIndex / total) * 100 : 0;

  return (
    <div
      className="stage-page"
      onClick={() => {
        initAudio();
        inputRef.current?.focus();
      }}
    >
      <input
        ref={inputRef}
        type="text"
        style={{
          position: 'absolute',
          opacity: 0,
          pointerEvents: 'none',
          height: 0,
          width: 0,
          border: 'none',
          padding: 0,
        }}
        autoFocus
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        value=""
        onChange={(e) => {
          const value = e.target.value;
          if (value) {
            for (const rawChar of value) {
              const char =
                rawChar === '\n' || rawChar === '\r'
                  ? 'Enter'
                  : rawChar === '\t'
                    ? ' '
                    : rawChar;
              handleInputChar(char);
            }
          }
          e.target.value = '';
        }}
      />

      <header className="stage-topbar">
        <button className="stage-iconbtn" onClick={onBack} title="退出练习" aria-label="退出练习">
          ←
        </button>
        <div className="stage-topbar__title">
          <span>{course.title}</span>
          <span className="stage-topbar__index">
            ({gameState.currentRecordIndex + 1}/{total})
          </span>
        </div>
        <div className="stage-topbar__spacer" />
        <div className="stage-topbar__actions">
          <button
            type="button"
            className="stage-ratebtn"
            onClick={cycleRate}
            title="切换语速"
            aria-label={`当前语速 ${voiceRate} 倍，点击切换`}
          >
            {voiceRate.toFixed(1)}x
          </button>
          <button
            type="button"
            className={`stage-iconbtn${isSpeaking ? ' is-speaking' : ''}`}
            onClick={handlePlayback}
            title={
              !isSpeechEnabled
                ? '开启语音播报'
                : `播放发音 (Ctrl + ')`
            }
            aria-label={
              !isSpeechEnabled
                ? '开启语音播报'
                : isSpeaking
                  ? '正在播放，点击重播'
                  : '播放发音'
            }
            disabled={!isSupported}
          >
            <span className="stage-speak-glyph" aria-hidden="true">
              {!isSpeechEnabled ? '🔇' : isSpeaking ? '◉' : '▶'}
            </span>
          </button>
          <button
            className="stage-iconbtn"
            onClick={toggleHint}
            title="显示答案 (Ctrl + ;)"
            aria-label="显示答案"
          >
            ?
          </button>
          <button
            type="button"
            className="stage-iconbtn"
            onClick={() => {
              stopAudio();
              setShowSectionSelector(true);
            }}
            title="选择小节"
            aria-label="选择小节"
          >
            ☰
          </button>
        </div>
      </header>

      <div className="stage-progress">
        <div className="stage-progress__fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="stage-hud">
        <div className="stage-timer">⏱ {formatDuration(elapsed)}</div>
        <div className="stage-score">{gameState.totalScore.toLocaleString()}</div>
      </div>

      <div className={`stage-main${mode === 'movie' ? ' stage-main--movie' : ''}`}>
        {gameState.combo > 1 ? (
          <div
            className={`stage-combo animate-pop${gameState.combo >= 5 ? ' stage-combo--perfect' : ''}`}
            key={gameState.combo}
          >
            {gameState.combo >= 5 ? 'Perfect' : 'Great'} × {gameState.combo}
          </div>
        ) : (
          <div className="stage-combo" />
        )}

        {mode === 'movie' && <MovieClip course={course} record={currentRecord} />}

        <div className="stage-words">
          {runs.map((run, index) => (
            <WordRun
              key={index}
              words={run.words}
              color={run.color}
              onWordClick={handleWordClick}
            />
          ))}
        </div>

        <div className="stage-zh">
          {gameState.phase === 'sentence' ? currentRecord.sentenceZh || currentRecord.zh : currentRecord.zh}
        </div>
      </div>

      <footer className="stage-footer">
        <button
          type="button"
          className={`stage-shortcut${isSpeaking ? ' is-speaking' : ''}`}
          onClick={handlePlayback}
          disabled={!isSupported}
        >
          <span className="stage-shortcut__keys">
            <kbd className="kbd">Ctrl</kbd>
            <kbd className="kbd">'</kbd>
          </span>
          {!isSpeechEnabled
            ? '语音已关闭'
            : isSpeaking
              ? '朗读中…'
              : speechError
                ? '重试发音'
                : '播放发音'}
        </button>
        <button className="stage-shortcut" onClick={toggleHint}>
          <span className="stage-shortcut__keys">
            <kbd className="kbd">Ctrl</kbd>
            <kbd className="kbd">;</kbd>
          </span>
          显示答案
        </button>
        <span className="stage-shortcut">
          <span className="stage-shortcut__keys">
            <kbd className="kbd">Space</kbd>
            <kbd className="kbd">Enter</kbd>
          </span>
          确认
        </span>
      </footer>

      {selectedWord && (
        <div className="word-definition-overlay" onClick={() => setSelectedWord(null)}>
          <div
            className="word-definition-card"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedWord.word.text} 释义`}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="word-definition-card__close"
              onClick={() => setSelectedWord(null)}
              aria-label="关闭释义"
            >
              ×
            </button>
            <div className="word-definition-card__head">
              <span className="word-definition-card__pos">{POS_LABEL[selectedWord.word.pos]}</span>
              <h2>{selectedWord.word.text}</h2>
              {selectedWord.word.ipa && (
                <span className="word-definition-card__ipa">{selectedWord.word.ipa}</span>
              )}
            </div>
            <div className="word-definition-card__row">
              <span className="word-definition-card__label">中文释义</span>
              <p>{selectedWord.word.zh || '暂无中文释义'}</p>
            </div>
            <div className="word-definition-card__row">
              <span className="word-definition-card__label">英文释义</span>
              <p>{definitionLoading ? '正在加载英文释义…' : englishDefinition}</p>
            </div>
            {selectedWord.contextEn && (
              <div className="word-definition-card__example">
                <span className="word-definition-card__label">英文例句</span>
                <p>{selectedWord.contextEn}</p>
                {selectedWord.contextZh && <small>{selectedWord.contextZh}</small>}
              </div>
            )}
          </div>
        </div>
      )}

      <button
        className="stage-nav stage-nav--prev"
        onClick={() => goRelative(-1)}
        disabled={gameState.currentRecordIndex === 0}
        aria-label="上一题"
        title="上一题 (←)"
      >
        ‹
      </button>
      <button
        className="stage-nav stage-nav--next"
        onClick={() => goRelative(1)}
        disabled={gameState.currentRecordIndex >= total - 1}
        aria-label="下一题"
        title="下一题 (→)"
      >
        ›
      </button>

      {showSectionSelector && (
        <div className="modal-overlay" onClick={closeSectionSelector}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="modal-title">选择学习小节</h2>
                <button className="btn btn-ghost btn-sm" onClick={closeSectionSelector}>
                  关闭
                </button>
              </div>
              <div className="search-container">
                <input
                  type="text"
                  className="search-input"
                  placeholder="搜索英文或中文关键词..."
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="section-list">
              {filteredSections.map(({ word, index }) => (
                <div
                  key={index}
                  className={`section-item ${index === gameState.currentRecordIndex ? 'active' : ''}`}
                  onClick={() => {
                    jumpToIndex(index);
                    setElapsed(0);
                    closeSectionSelector();
                  }}
                >
                  <div className="section-index">#{index + 1}</div>
                  <div className="section-info">
                    <div className="section-en">{word.sentenceEn || word.en}</div>
                    <div className="section-zh">{word.sentenceZh || word.zh}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="modal-footer">
              <span>共 {total} 个项目</span>
              <span>点击条目直接跳转</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
