import React from 'react';
import { POS_COLOR, POS_LABEL, type PosKey } from '../lib/wordMeta';

export type RunWordState = 'done' | 'active' | 'pending';

export interface RunWord {
  text: string;
  ipa?: string;
  pos: PosKey;
  zh: string;
  state: RunWordState;
  /** 当前词已输入的内容（仅 active 状态使用） */
  typed?: string;
  showHint?: boolean;
}

interface Props {
  words: RunWord[];
  color: string;
  onWordClick?: (word: RunWord, index: number) => void;
}

/** 渲染一个语块：音标 / 单词 / 词性色条 / 词性 / 中文释义，逐词对齐 */
export const WordRun: React.FC<Props> = ({ words, color, onWordClick }) => {
  const renderChars = (word: RunWord) => {
    if (word.state === 'done') return word.text;

    return word.text.split('').map((char, index) => {
      const typed = word.typed ?? '';
      let charColor: string;
      let isError = false;
      let displayChar = word.showHint ? char : '_';

      if (word.state === 'active' && index < typed.length) {
        displayChar = typed[index];
        if (typed[index].toLowerCase() === char.toLowerCase()) {
          charColor = '#ffffff';
          displayChar = char;
        } else {
          isError = true;
          charColor = 'var(--word-error)';
        }
      } else if (word.state === 'active') {
        charColor = word.showHint ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.45)';
      } else {
        charColor = word.showHint ? 'var(--stage-text-secondary)' : 'var(--stage-text-faint)';
      }

      return (
        <span
          key={index}
          className={`wb-run__char${isError ? ' wb-run__char--error' : ''}`}
          style={{ color: charColor }}
        >
          {displayChar}
        </span>
      );
    });
  };

  return (
    <div
      className="wb-run"
      style={{ '--wb-cols': words.length, '--wb-bg': color } as React.CSSProperties}
    >
      {words.map((word, i) => (
        <div
          key={`ipa-${i}`}
          className={`wb-run__ipa${word.ipa ? '' : ' wb-run__ipa--empty'}`}
        >
          {word.ipa || '·'}
        </div>
      ))}

      {words.map((word, i) => (
        <button
          type="button"
          key={`word-${i}`}
          className={`wb-run__word is-${word.state}${i === 0 ? ' is-first' : ''}${
            i === words.length - 1 ? ' is-last' : ''
          }`}
          disabled={!onWordClick}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onWordClick?.(word, i)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              event.stopPropagation();
              onWordClick?.(word, i);
            }
          }}
          title={onWordClick ? `查看 ${word.text} 的释义并朗读` : undefined}
          aria-label={onWordClick ? `查看 ${word.text} 的释义并朗读` : undefined}
        >
          {renderChars(word)}
        </button>
      ))}

      {words.map((word, i) => (
        <div
          key={`bar-${i}`}
          className={`wb-run__bar is-${word.state}`}
          style={{ background: POS_COLOR[word.pos] }}
        />
      ))}

      {words.map((word, i) => (
        <div key={`pos-${i}`} className={`wb-run__pos is-${word.state}`}>
          {POS_LABEL[word.pos]}
        </div>
      ))}

      {words.map((word, i) => (
        <div key={`zh-${i}`} className={`wb-run__zh is-${word.state}`}>
          {word.zh}
        </div>
      ))}
    </div>
  );
};
