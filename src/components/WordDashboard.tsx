import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  getVoiceProfileLabel,
  SPEECH_RATES,
  useVoiceSettings,
  type SpeechPart,
} from '../hooks/useVoiceSettings';
import type { CourseGroup, WordItem } from '../types';
import { useSoundEffect } from '../hooks/useSoundEffect';
import { useTheme } from '../hooks/useTheme';
import { Icon } from './Icon';

const WordThemeToggle: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <div
      className={`word-theme-toggle${compact ? ' word-theme-toggle--compact' : ''}`}
      role="group"
      aria-label="背单词主题"
    >
      <button
        type="button"
        className={resolvedTheme === 'light' ? 'is-active' : ''}
        aria-pressed={resolvedTheme === 'light'}
        onClick={() => setTheme('light')}
      >
        <Icon name="sun" size={14} />
        白天
      </button>
      <button
        type="button"
        className={resolvedTheme === 'dark' ? 'is-active' : ''}
        aria-pressed={resolvedTheme === 'dark'}
        onClick={() => setTheme('dark')}
      >
        <Icon name="moon" size={14} />
        黑夜
      </button>
    </div>
  );
};

interface Props {
  course: CourseGroup;
  onBack: () => void;
  startIndex?: number;
  onProgressUpdate?: (index: number) => void;
}

export const WordDashboard: React.FC<Props> = ({
  course,
  onBack,
  startIndex = 0,
  onProgressUpdate,
}) => {
  const [learningWordIdx, setLearningWordIdx] = useState<number | null>(() =>
    startIndex > 0 && startIndex < course.words.length ? startIndex : null
  );
  const { playClick, playError, initAudio } = useSoundEffect();
  const { speak, canSpeak, isSupported } = useVoiceSettings();

  return (
    <div className="page page--narrow" onClick={initAudio}>
      <nav className="breadcrumb" aria-label="breadcrumb">
        <a className="breadcrumb__link" href="#courses" onClick={(e) => { e.preventDefault(); onBack(); }}>
          全部课程
        </a>
        <span className="breadcrumb__sep">›</span>
        <span>{course.title}</span>
      </nav>

      <div className="page-toolbar">
        <div className="page-toolbar__actions">
          <button className="btn btn-outline btn-sm" onClick={onBack}>
            ← 返回
          </button>
          <WordThemeToggle />
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="page-toolbar__title">{course.title}</div>
          <div className="page-toolbar__meta">总计 {course.words.length} 词条</div>
        </div>
      </div>

      <div className="word-grid">
        {course.words.map((item, idx) => (
          <div
            key={idx}
            className="word-card"
            onClick={() => {
              initAudio();
              setLearningWordIdx(idx);
            }}
          >
            <button
              type="button"
              className="word-card__speak"
              disabled={!isSupported}
              onClick={(event) => {
                event.stopPropagation();
                initAudio();
                if (canSpeak) {
                  speak(item.en);
                } else {
                  setLearningWordIdx(idx);
                }
              }}
              aria-label={`朗读 ${item.en}`}
              title={canSpeak ? `朗读 ${item.en}` : '打开词卡并开启语音'}
            >
              🔊
            </button>
            <div className="word-card__en">{item.en}</div>
            <div className="word-card__zh">{item.zh.split(/[;；]/)[0]}</div>
          </div>
        ))}
      </div>

      {learningWordIdx !== null && (
        <WordLearningModal
          words={course.words}
          initialIdx={learningWordIdx}
          onClose={() => setLearningWordIdx(null)}
          playClick={playClick}
          playError={playError}
          onProgressUpdate={onProgressUpdate}
        />
      )}
    </div>
  );
};

// ----------------------------------------------------
// 内层组件：单词卡片 + 打字练习弹层
// ----------------------------------------------------
const WordLearningModal: React.FC<{
  words: WordItem[];
  initialIdx: number;
  onClose: () => void;
  playClick: () => void;
  playError: () => void;
  onProgressUpdate?: (index: number) => void;
}> = ({ words, initialIdx, onClose, playClick, playError, onProgressUpdate }) => {
  const [idx, setIdx] = useState(initialIdx);
  const [typedInput, setTypedInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    speakParts,
    stop,
    selectedVoice,
    voiceAccent,
    voiceGender,
    voiceRate,
    isSpeechEnabled,
    isSpeaking,
    speechError,
    isSupported,
    canSpeak,
    toggleVoiceGender,
    toggleSpeechEnabled,
    updateVoiceRate,
  } = useVoiceSettings();

  const word = words[idx];

  const goToIndex = useCallback((nextIndex: number) => {
    setTypedInput('');
    setIdx(nextIndex);
  }, []);

  useEffect(() => {
    return () => stop();
  }, [stop]);

  const playAudio = useCallback(
    (en: string, zh: string) => {
      const cleanZh = zh.replace(/[;；,，()（）\s]/g, ' ').replace(/\s+/g, ' ').trim();
      const parts: SpeechPart[] = [
        {
          text: en,
          lang: voiceAccent,
          rate: voiceRate,
          pitch: voiceGender === 'male' ? 0.97 : 1.03,
        },
      ];

      if (cleanZh) {
        parts.push({
          text: cleanZh,
          lang: 'zh-CN',
          rate: Math.max(0.55, voiceRate * 0.95),
          pitch: 1.02,
        });
      }

      speakParts(parts);
    },
    [speakParts, voiceAccent, voiceGender, voiceRate]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => playAudio(word.en, word.zh), 80);
    return () => window.clearTimeout(timer);
  }, [idx, playAudio, word.en, word.zh]);

  useEffect(() => {
    onProgressUpdate?.(idx);
  }, [idx, onProgressUpdate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stop();
        onClose();
        return;
      }
      if (e.key === 'ArrowRight') {
        goToIndex(Math.min(words.length - 1, idx + 1));
        return;
      }
      if (e.key === 'ArrowLeft') {
        goToIndex(Math.max(0, idx - 1));
        return;
      }

      if (e.ctrlKey && (e.key === "'" || e.code === 'Quote')) {
        e.preventDefault();
        playAudio(word.en, word.zh);
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (typedInput.toLowerCase() === word.en.toLowerCase()) {
          playClick();
          window.setTimeout(() => {
            if (idx < words.length - 1) {
              goToIndex(idx + 1);
            } else {
              onClose();
            }
          }, 300);
        } else {
          playError();
          setTypedInput('');
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1) {
        if (e.key === 'Backspace') {
          playClick();
          setTypedInput((prev) => prev.slice(0, -1));
        }
        return;
      }

      e.preventDefault();

      if (typedInput.length >= word.en.length) {
        return;
      }

      playClick();
      setTypedInput((prev) => prev + e.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    typedInput,
    idx,
    word.en,
    word.zh,
    onClose,
    playClick,
    playError,
    playAudio,
    words.length,
    stop,
    goToIndex,
  ]);

  useEffect(() => {
    const focusRef = () => inputRef.current?.focus();
    focusRef();
    window.addEventListener('touchstart', focusRef);
    return () => window.removeEventListener('touchstart', focusRef);
  }, []);

  return (
    <div className="modal-overlay" onClick={() => inputRef.current?.focus()}>
      <input
        ref={inputRef}
        type="text"
        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
        autoFocus
        autoCapitalize="off"
        value=""
        onChange={(e) => {
          const char = e.target.value.slice(-1);
          if (char) {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: char }));
          }
          e.target.value = '';
        }}
      />
      <div
        style={{ position: 'absolute', inset: 0, zIndex: -1 }}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      />

      <div className="flashcard animate-pop">
        <div className="flashcard__theme">
          <WordThemeToggle compact />
        </div>
        <button
          className="stage-iconbtn modal-close"
          onClick={() => {
            stop();
            onClose();
          }}
          aria-label="关闭"
        >
          ✕
        </button>

        <div className="flashcard__word">{word.en}</div>
        <div className="flashcard__ipa">{word.ipa}</div>
        <div className="flashcard__zh">{word.zh}</div>

        <div className="flashcard__audio">
          <button
            type="button"
            className={`flashcard__speak${isSpeaking ? ' is-speaking' : ''}`}
            onClick={() => playAudio(word.en, word.zh)}
            disabled={!canSpeak}
          >
            <span className="flashcard__speak-dot" aria-hidden="true" />
            {!isSpeechEnabled ? '语音已关闭' : isSpeaking ? '朗读中…' : '再听一遍'}
          </button>

          <div className="flashcard__voice">
            <button
              type="button"
              className={`flashcard__voice-btn${isSpeechEnabled ? '' : ' is-off'}`}
              onClick={toggleSpeechEnabled}
              disabled={!isSupported}
              aria-pressed={isSpeechEnabled}
            >
              {isSpeechEnabled ? '语音开' : '语音关'}
            </button>
            <button
              type="button"
              className="flashcard__voice-btn"
              onClick={toggleVoiceGender}
              disabled={!isSupported}
            >
              {getVoiceProfileLabel(voiceAccent, voiceGender)}
            </button>
            <div className="segmented segmented--dark" role="group" aria-label="语速">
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
          </div>

          <div className="flashcard__voice-name">
            {speechError || (selectedVoice ? selectedVoice.name : '自动备用发音')}
          </div>
        </div>

        <div className="flashcard__slots">
          {word.en.split('').map((char, i) => {
            const isTyped = i < typedInput.length;
            const isNext = i === typedInput.length;
            return (
              <div
                key={i}
                className={`flashcard__slot${isTyped ? ' is-typed' : ''}${isNext ? ' is-next' : ''}`}
              >
                {isTyped ? typedInput[i] : char}
              </div>
            );
          })}
        </div>

        <div className="flashcard__footer">
          <span>
            <kbd className="kbd">←</kbd> 上一个
          </span>
          <span>
            <kbd className="kbd">Enter</kbd> 确认
          </span>
          <span>
            <kbd className="kbd">Ctrl</kbd> <kbd className="kbd">'</kbd> 听音
          </span>
          <span>
            <kbd className="kbd">→</kbd> 下一个
          </span>
        </div>
      </div>
    </div>
  );
};
