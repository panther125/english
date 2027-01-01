import { useState, useEffect, useCallback, useRef } from 'react';
import { useVoiceSettings } from './useVoiceSettings';
import type { WordItem } from '../types';

export interface SentenceGameState {
  currentRecordIndex: number;
  phase: 'word' | 'sentence';
  fullSentenceWords: string[];
  sentenceSteps: string[][];
  sentenceStepIndex: number;
  targetWords: string[];
  completedWords: string[];
  currentWordIndex: number;
  currentCharIndex: number;
  hasMistakeOnCurrentWord: boolean;
  totalScore: number;
  combo: number;
  maxCombo: number;
  status: 'idle' | 'playing' | 'finished';
  showHint: boolean;
}

function tokenizeTypingWords(text: string): string[] {
  const normalized = text
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u02BC]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, ' ')
    .replace(/[\u2013\u2014\u2015\u2212]/g, ' ');

  return normalized
    .replace(/[^\p{L}\p{N}'\-\s]/gu, ' ')
    .split(/\s+/)
    .map((word) => word.replace(/^['-]+|['-]+$/g, ''))
    .filter((word) => word.length > 0);
}

function generateSentenceSteps(words: string[]): string[][] {
  if (words.length === 0) return [];
  if (words.length === 1) return [[words[0]]];

  const chunks: string[][] = [];
  let i = 0;
  // Intelligent chunking: grab pairs of 2 words (e.g. "to eat", "big park")
  while (i < words.length) {
    chunks.push(words.slice(i, i + 2));
    i += 2;
  }

  const steps: string[][] = [];
  let accumulated: string[] = [];
  
  for (let j = 0; j < chunks.length; j++) {
    const chunk = chunks[j];
    
    if (j === 0) {
       const pronouns = ['i', 'you', 'he', 'she', 'it', 'we', 'they'];
       if (chunk.length === 2 && pronouns.includes(chunk[0].toLowerCase())) {
         steps.push([chunk[0]]); // Smooth intro: "I" 
       }
       steps.push(chunk); // "I like"
       accumulated = [...chunk];
    } else {
       steps.push(chunk); // New chunk: "to eat"
       accumulated = [...accumulated, ...chunk];
       steps.push([...accumulated]); // Combo: "I like to eat"
    }
  }
  
  return steps;
}

function initGameState(
  words: WordItem[],
  index: number,
  phase: 'word' | 'sentence'
): SentenceGameState {
  if (index >= words.length) {
    return {
      currentRecordIndex: index,
      phase: 'word',
      fullSentenceWords: [],
      sentenceSteps: [],
      sentenceStepIndex: 0,
      targetWords: [],
      completedWords: [],
      currentWordIndex: 0,
      currentCharIndex: 0,
      hasMistakeOnCurrentWord: false,
      totalScore: 0,
      combo: 0,
      maxCombo: 0,
      status: 'finished',
      showHint: false
    };
  }

  const record = words[index];

  let textToType = record.en;
  if (phase === 'sentence' && record.sentenceEn) {
    textToType = record.sentenceEn;
  } else if (phase === 'sentence' && !record.sentenceEn) {
    return initGameState(words, index + 1, 'word');
  }

  const fullSentenceWords = tokenizeTypingWords(textToType);

  let steps: string[][] = [];
  if (phase === 'word') {
    steps = [fullSentenceWords];
  } else {
    steps = generateSentenceSteps(fullSentenceWords);
  }

  return {
    currentRecordIndex: index,
    phase,
    fullSentenceWords,
    sentenceSteps: steps,
    sentenceStepIndex: 0,
    targetWords: steps[0],
    completedWords: [],
    currentWordIndex: 0,
    currentCharIndex: 0,
    hasMistakeOnCurrentWord: false,
    totalScore: 0,
    combo: 0,
    maxCombo: 0,
    status: 'idle',
    showHint: false
  };
}

export function useSentenceBuilder(
  words: WordItem[], 
  onTypeSuccess?: () => void, 
  onTypeError?: () => void,
  onStepComplete?: () => void,
  startIndex: number = 0,
  onProgressChange?: (currentIndex: number) => void,
  keyboardEnabled: boolean = true
) {
  const [gameState, setGameState] = useState<SentenceGameState>(() =>
    initGameState(words, startIndex, 'word')
  );
  const [typedInput, setTypedInput] = useState('');
  const gameStateRef = useRef(gameState);
  const typedInputRef = useRef(typedInput);
  const { speak, speakParts, stop: stopSpeech } = useVoiceSettings();

  const applyGameState = useCallback((next: SentenceGameState) => {
    gameStateRef.current = next;
    setGameState(next);
  }, []);

  const applyTypedInput = useCallback((next: string) => {
    typedInputRef.current = next;
    setTypedInput(next);
  }, []);

  const jumpToIndex = useCallback((index: number) => {
    if (index >= 0 && index < words.length) {
       applyGameState(initGameState(words, index, 'word'));
       applyTypedInput('');
    }
  }, [applyGameState, applyTypedInput, words]);

  const resetGame = useCallback(() => {
    jumpToIndex(startIndex);
  }, [jumpToIndex, startIndex]);

  // Report progress changes for auto-save
  useEffect(() => {
    if (onProgressChange && gameState.currentRecordIndex !== undefined) {
      onProgressChange(gameState.currentRecordIndex);
    }
  }, [gameState.currentRecordIndex, onProgressChange]);

  const currentRecord = words[gameState.currentRecordIndex] as WordItem | undefined;
  const currentWordTarget = gameState.targetWords[gameState.currentWordIndex] || '';

  const playAudio = useCallback((text: string) => {
    if (!text) return;
    speak(text);
  }, [speak]);

  const playEntryAudio = useCallback(
    (text: string) => {
      if (!text) return;
      speakParts([{ text }, { text }]);
    },
    [speakParts]
  );

  const stopAudio = useCallback(() => {
    stopSpeech();
  }, [stopSpeech]);

  // Removed problematic useEffect auto-playback that was stepping on transitions.
  // Instead, manual triggers handle all step audios reliably.

  // Robustly dispatch audio whenever we land on a new step and are sitting at word 0
  useEffect(() => {
     if (gameState.status === 'idle' && gameState.currentWordIndex === 0 && gameState.targetWords.length > 0) {
        // Set brief timeout to ensure React DOM flush completes and visual blocks pop first
        const t = setTimeout(() => {
          playEntryAudio(gameState.targetWords.join(' '));
        }, 100);
        return () => clearTimeout(t);
     }
  }, [
    gameState.currentRecordIndex,
    gameState.sentenceStepIndex,
    gameState.phase,
    gameState.status,
    gameState.currentWordIndex,
    playEntryAudio,
    gameState.targetWords,
  ]);

  const playCurrentAudio = useCallback(() => {
    playAudio(gameState.targetWords.join(' '));
  }, [gameState.targetWords, playAudio]);

  const toggleHint = useCallback(() => {
    const current = gameStateRef.current;
    applyGameState({ ...current, showHint: !current.showHint });
  }, [applyGameState]);

  const processCharacter = useCallback((key: string) => {
      const state = gameStateRef.current;
      const record = words[state.currentRecordIndex] as WordItem | undefined;
      if (state.status === 'finished' || !record) return;

      const baseState =
        state.status === 'idle' ? { ...state, status: 'playing' as const } : state;
      const typed = typedInputRef.current;
      const targetWords = baseState.targetWords;
      const wordTarget = targetWords[baseState.currentWordIndex] || '';
      const isLastWordInTarget = baseState.currentWordIndex === targetWords.length - 1;

      if (key === ' ' || key === 'Enter') {
        const isWordMatch = typed.toLowerCase() === wordTarget.toLowerCase();

        if (key === ' ' && !isLastWordInTarget) {
           if (!isWordMatch) {
             onTypeError?.();
             applyTypedInput('');
             applyGameState({
               ...baseState,
               currentCharIndex: 0,
               hasMistakeOnCurrentWord: true
             });
             return;
           }
           onTypeSuccess?.();
           const nextCombo = baseState.hasMistakeOnCurrentWord ? 0 : baseState.combo + 1;
           const points = baseState.hasMistakeOnCurrentWord ? 50 : 100 * (1 + nextCombo * 0.1);
           applyGameState({
              ...baseState,
              completedWords: [...baseState.completedWords, wordTarget],
              currentWordIndex: baseState.currentWordIndex + 1,
              currentCharIndex: 0,
              hasMistakeOnCurrentWord: false,
              combo: nextCombo,
              maxCombo: Math.max(baseState.maxCombo, nextCombo),
              totalScore: baseState.totalScore + Math.floor(points),
              showHint: false
           });
           applyTypedInput('');
           return;
        }
        
        if (key === 'Enter' || (key === ' ' && isLastWordInTarget)) {
           if (!isWordMatch) {
               // Wrong — silently reset input for this word
               onTypeError?.();
               applyTypedInput('');
               applyGameState({
                 ...baseState,
                 currentCharIndex: 0,
                 hasMistakeOnCurrentWord: true
               });
               return;
           }

           // If Enter on non-last word, advance to next word (same as Space)
           if (!isLastWordInTarget) {
              onTypeSuccess?.();
              const nextCombo = baseState.hasMistakeOnCurrentWord ? 0 : baseState.combo + 1;
              const points = baseState.hasMistakeOnCurrentWord ? 50 : 100 * (1 + nextCombo * 0.1);
              applyGameState({
                 ...baseState,
                 completedWords: [...baseState.completedWords, wordTarget],
                 currentWordIndex: baseState.currentWordIndex + 1,
                 currentCharIndex: 0,
                 hasMistakeOnCurrentWord: false,
                 combo: nextCombo,
                 maxCombo: Math.max(baseState.maxCombo, nextCombo),
                 totalScore: baseState.totalScore + Math.floor(points),
                 showHint: false
              });
              applyTypedInput('');
              return;
           }

           onStepComplete?.(); 
           applyTypedInput('');
           const nextCombo = baseState.hasMistakeOnCurrentWord ? 0 : baseState.combo + 1;
           const points = baseState.hasMistakeOnCurrentWord ? 50 : 100 * (1 + nextCombo * 0.1);
           const updatedScore = baseState.totalScore + Math.floor(points);
           if (baseState.sentenceStepIndex < baseState.sentenceSteps.length - 1) {
             const nextStep = baseState.sentenceStepIndex + 1;
             applyGameState({
               ...baseState,
               sentenceStepIndex: nextStep,
               targetWords: baseState.sentenceSteps[nextStep],
               completedWords: [],
               currentWordIndex: 0,
               currentCharIndex: 0,
               status: 'idle',
               combo: nextCombo,
               maxCombo: Math.max(baseState.maxCombo, nextCombo),
               totalScore: updatedScore,
               showHint: false
             });
             return;
           }
           if (baseState.phase === 'sentence') {
             const nextRecordIdx = baseState.currentRecordIndex + 1;
             if (nextRecordIdx >= words.length) {
               applyGameState({
                 ...baseState,
                 status: 'finished',
                 totalScore: updatedScore,
                 showHint: false
               });
               return;
             }
             const nextState = initGameState(words, nextRecordIdx, 'word');
             nextState.combo = nextCombo;
             nextState.maxCombo = Math.max(baseState.maxCombo, nextCombo);
             nextState.totalScore = updatedScore;
             applyGameState(nextState);
             return;
           }
           const hasSentence = !!record.sentenceEn;
           if (hasSentence) {
             const nextState = initGameState(words, baseState.currentRecordIndex, 'sentence');
             nextState.combo = nextCombo;
             nextState.maxCombo = Math.max(baseState.maxCombo, nextCombo);
             nextState.totalScore = updatedScore;
             applyGameState(nextState);
             return;
           }
           const nextRecordIdx = baseState.currentRecordIndex + 1;
           if (nextRecordIdx >= words.length) {
             applyGameState({
               ...baseState,
               status: 'finished',
               totalScore: updatedScore,
               showHint: false
             });
             return;
           }
           const nextState = initGameState(words, nextRecordIdx, 'word');
           nextState.combo = nextCombo;
           nextState.maxCombo = Math.max(baseState.maxCombo, nextCombo);
           nextState.totalScore = updatedScore;
           applyGameState(nextState);
           return;
        }
        return;
      }

      // Block input if already at target word length
      if (typed.length >= wordTarget.length) {
        return;
      }

      onTypeSuccess?.();
      applyTypedInput(typed + key);
      applyGameState({
        ...baseState,
        currentCharIndex: baseState.currentCharIndex + 1,
      });
  }, [applyGameState, applyTypedInput, words, onTypeSuccess, onTypeError, onStepComplete]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const state = gameStateRef.current;
      if (state.status === 'finished') return;
      const record = words[state.currentRecordIndex];
      if (!record) return;

      if (e.ctrlKey || e.altKey || e.metaKey || e.key.length > 1) {
        if (e.key === 'Backspace') {
          e.preventDefault();
          onTypeSuccess?.();
          const nextTyped = typedInputRef.current.slice(0, -1);
          applyTypedInput(nextTyped);
          const wordTarget = state.targetWords[state.currentWordIndex] || '';
          const newCharIdx = Math.max(0, state.currentCharIndex - 1);
          const isMatch = wordTarget.toLowerCase().startsWith(nextTyped.toLowerCase());
          applyGameState({
            ...state,
            currentCharIndex: newCharIdx,
            hasMistakeOnCurrentWord: !isMatch && newCharIdx > 0
          });
        } else if (e.ctrlKey && (e.key === "'" || e.code === 'Quote')) {
            e.preventDefault();
            playAudio(state.targetWords.join(' '));
        } else if (e.ctrlKey && (e.key === ';' || e.code === 'Semicolon')) {
            e.preventDefault();
            applyGameState({ ...state, showHint: !state.showHint });
        }
        
        if (e.key !== 'Enter') return;
        e.preventDefault();
        processCharacter('Enter');
        return;
      }

      e.preventDefault();
      processCharacter(e.key);
    },
    [applyGameState, applyTypedInput, playAudio, onTypeSuccess, processCharacter, words]
  );

  useEffect(() => {
    if (!keyboardEnabled) return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown, keyboardEnabled]);

  const getWordStatus = () => {
    if (!typedInput) return 'pending';
    if (typedInput.toLowerCase() === currentWordTarget.toLowerCase()) return 'correct';
    if (currentWordTarget.toLowerCase().startsWith(typedInput.toLowerCase())) return 'typing';
    return 'error';
  };

  return {
    gameState,
    currentRecord,
    currentWordTarget,
    typedInput,
    wordStatus: getWordStatus(),
    playCurrentAudio,
    stopAudio,
    toggleHint,
    resetGame,
    handleInputChar: processCharacter,
    jumpToIndex
  };
}
