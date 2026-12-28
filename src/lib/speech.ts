export type VoiceGender = 'female' | 'male';

export interface SpeechPart {
  text: string;
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  gender?: VoiceGender;
  voiceURI?: string | null;
}

export interface SpeechRunOptions {
  gender?: VoiceGender;
  voiceURI?: string | null;
}

export interface VoiceSelectionOptions {
  lang?: string;
  gender?: VoiceGender;
  voiceURI?: string | null;
}

interface ActiveRun {
  parts: SpeechPart[];
  options: SpeechRunOptions;
  token: number;
}

interface SystemPartOptions {
  fallbackToAudio: boolean;
  allowVoiceRetry: boolean;
  forceVoice?: SpeechSynthesisVoice | null;
}

const EMPTY_VOICES: SpeechSynthesisVoice[] = [];
const FEMALE_HINTS = [
  'aria',
  'jenny',
  'michelle',
  'emma',
  'ava',
  'samantha',
  'allison',
  'susan',
  'zira',
  'sonia',
  'libby',
  'serena',
  'kate',
  'victoria',
  'karen',
  'moira',
  'tessa',
  'zoe',
  'xiaoxiao',
  'huihui',
  'yaoyao',
  'xiaoyi',
];
const MALE_HINTS = [
  'andrew',
  'brian',
  'guy',
  'ryan',
  'christopher',
  'eric',
  'roger',
  'steffan',
  'thomas',
  'david',
  'alex',
  'daniel',
  'fred',
  'tom',
  'aaron',
  'nathan',
  'yunxi',
  'yunjian',
  'kangkang',
];

const VOICE_START_TIMEOUT = 1500;
const AUDIO_START_TIMEOUT = 2600;
const RESTART_DELAY = 180;
const FALLBACK_DELAY = 80;

let speechInitialized = false;
let unlockInstalled = false;
let speechUnlocked = false;
let cachedVoices: SpeechSynthesisVoice[] = EMPTY_VOICES;
let voiceSignature = '';
let activeRun: ActiveRun | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudio: HTMLAudioElement | null = null;
let activeAudioAbort: AbortController | null = null;
let activeAudioObjectUrl: string | null = null;
let startDelayTimer: number | null = null;
let attemptStartTimer: number | null = null;
let fallbackTimer: number | null = null;
let watchdogTimer: number | null = null;
let isSpeaking = false;
let speechError: string | null = null;

const voiceListeners = new Set<() => void>();
const speakingListeners = new Set<() => void>();
const errorListeners = new Set<() => void>();

function getSynth(): SpeechSynthesis | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  return window.speechSynthesis;
}

function getUtteranceCtor(): typeof SpeechSynthesisUtterance | null {
  if (typeof window === 'undefined' || typeof window.SpeechSynthesisUtterance === 'undefined') {
    return null;
  }
  return window.SpeechSynthesisUtterance;
}

function canUseOnlineAudio(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.Audio !== 'undefined' &&
    (typeof navigator === 'undefined' || navigator.onLine !== false)
  );
}

function normalizeLang(lang: string): string {
  return lang.replace(/_/g, '-').toLowerCase();
}

function primaryLang(lang: string): string {
  return normalizeLang(lang).split('-')[0];
}

function matchesHint(name: string, hints: string[]): boolean {
  const tokens = new Set(name.split(/[^a-z0-9]+/).filter(Boolean));
  return hints.some((hint) => hint.split(' ').every((token) => tokens.has(token)));
}

export function inferVoiceGender(voice: Pick<SpeechSynthesisVoice, 'name'>): VoiceGender | null {
  const name = voice.name.toLowerCase();
  const tokens = new Set(name.split(/[^a-z0-9]+/).filter(Boolean));
  if (name.includes('google us english male') || tokens.has('male')) return 'male';
  if (tokens.has('female') || name.includes('google us english')) return 'female';
  if (matchesHint(name, MALE_HINTS)) return 'male';
  if (matchesHint(name, FEMALE_HINTS)) return 'female';
  return null;
}

function voiceQualityScore(name: string): number {
  const lower = name.toLowerCase();
  let score = 0;
  if (/natural|neural|premium|enhanced/.test(lower)) score += 24;
  if (lower.includes('google')) score += 12;
  if (lower.includes('microsoft')) score += 6;
  if (lower.includes('compact')) score -= 10;
  return score;
}

export function findBestVoice(
  voices: SpeechSynthesisVoice[],
  options: VoiceSelectionOptions = {}
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  if (options.voiceURI) {
    const exact = voices.find((voice) => voice.voiceURI === options.voiceURI);
    if (exact) return exact;
  }

  const requestedLang = normalizeLang(options.lang || 'en-US');
  const requestedPrimary = primaryLang(requestedLang);
  const candidates = voices.filter((voice) => primaryLang(voice.lang) === requestedPrimary);

  if (candidates.length === 0) return null;

  const localCandidates = candidates.filter((voice) => voice.localService);
  const pool = localCandidates.length > 0 ? localCandidates : candidates;
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const voice of pool) {
    const lang = normalizeLang(voice.lang);
    let score = voiceQualityScore(voice.name);

    if (lang === requestedLang) score += 80;
    else if (lang.startsWith(`${requestedLang}-`)) score += 60;
    else score += 20;

    if (options.gender) {
      const voiceGender = inferVoiceGender(voice);
      if (voiceGender === options.gender) score += 36;
      else if (voiceGender && voiceGender !== options.gender) score -= 28;
    }

    if (requestedPrimary === 'en' && voice.name.toLowerCase().includes('google us english')) {
      score += 16;
    }
    if (voice.default) score += 5;
    if (voice.localService) score += 100;

    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }

  return best;
}

function notifyVoices() {
  voiceListeners.forEach((listener) => listener());
}

export function refreshSpeechVoices() {
  const synth = getSynth();
  if (!synth) return;

  const voices = synth.getVoices();
  const nextSignature = voices
    .map((voice) => `${voice.voiceURI}|${voice.name}|${voice.lang}|${voice.localService ? 1 : 0}`)
    .join('\n');

  if (nextSignature === voiceSignature) return;
  voiceSignature = nextSignature;
  cachedVoices = voices.length > 0 ? voices : EMPTY_VOICES;
  notifyVoices();
}

function initSpeech() {
  if (speechInitialized) return;
  speechInitialized = true;

  const synth = getSynth();
  if (!synth) return;

  refreshSpeechVoices();
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', refreshSpeechVoices);
  } else {
    synth.onvoiceschanged = refreshSpeechVoices;
  }
}

export function isSpeechSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (getSynth() !== null && typeof window.SpeechSynthesisUtterance !== 'undefined') ||
    typeof window.Audio !== 'undefined'
  );
}

export function getSpeechVoices(): SpeechSynthesisVoice[] {
  initSpeech();
  return cachedVoices;
}

export function subscribeSpeechVoices(listener: () => void): () => void {
  initSpeech();
  voiceListeners.add(listener);
  return () => voiceListeners.delete(listener);
}

export function getSpeechSpeakingSnapshot(): boolean {
  return isSpeaking;
}

export function subscribeSpeechStatus(listener: () => void): () => void {
  speakingListeners.add(listener);
  return () => speakingListeners.delete(listener);
}

export function getSpeechErrorSnapshot(): string | null {
  return speechError;
}

export function subscribeSpeechError(listener: () => void): () => void {
  errorListeners.add(listener);
  return () => errorListeners.delete(listener);
}

export function clearSpeechError() {
  setSpeechError(null);
}

function setSpeechError(next: string | null) {
  if (speechError === next) return;
  speechError = next;
  errorListeners.forEach((listener) => listener());
}

function setSpeaking(next: boolean) {
  if (isSpeaking === next) return;
  isSpeaking = next;
  speakingListeners.forEach((listener) => listener());
}

function clearAttemptTimers() {
  if (attemptStartTimer !== null) {
    window.clearTimeout(attemptStartTimer);
    attemptStartTimer = null;
  }
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
}

function clearTimers() {
  if (startDelayTimer !== null) {
    window.clearTimeout(startDelayTimer);
    startDelayTimer = null;
  }
  clearAttemptTimers();
  if (watchdogTimer !== null) {
    window.clearInterval(watchdogTimer);
    watchdogTimer = null;
  }
}

function safeCancel(synth: SpeechSynthesis) {
  try {
    synth.cancel();
  } catch {
    return;
  }
  try {
    if (synth.paused) synth.resume();
  } catch {
    // Browsers can reject resume while the queue is cancelling.
  }
}

function cleanupAudio(audio: HTMLAudioElement, objectUrl?: string | null) {
  try {
    audio.onplaying = null;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  } catch {
    // Audio cleanup is best-effort across embedded webviews.
  }
  if (objectUrl) {
    try {
      URL.revokeObjectURL(objectUrl);
    } catch {
      // Object URLs can already be revoked by the browser.
    }
  }
}

function stopActiveAudio() {
  const audio = activeAudio;
  const abort = activeAudioAbort;
  const objectUrl = activeAudioObjectUrl;
  activeAudio = null;
  activeAudioAbort = null;
  activeAudioObjectUrl = null;
  abort?.abort();
  if (audio) cleanupAudio(audio, objectUrl);
}

function finishRun(run: ActiveRun, error?: string) {
  if (activeRun !== run) return;
  clearTimers();
  stopActiveAudio();
  activeRun = null;
  activeUtterance = null;
  setSpeaking(false);
  if (error) setSpeechError(error);
}

function estimateDuration(part: SpeechPart): number {
  const text = part.text.trim();
  const rate = Math.max(0.4, part.rate || 1);
  const charsPerSecond = primaryLang(part.lang || 'en-US') === 'zh' ? 4.2 : 10.5;
  return Math.min(60000, Math.max(3500, (text.length / (charsPerSecond * rate)) * 1000 + 2200));
}

function startWatchdog(run: ActiveRun) {
  if (watchdogTimer !== null) window.clearInterval(watchdogTimer);
  watchdogTimer = window.setInterval(() => {
    if (activeRun !== run) return;
    const synth = getSynth();
    if (!synth || !activeUtterance || !synth.speaking) return;
    try {
      if (synth.paused) synth.resume();
    } catch {
      // Some platforms reject resume during voice changes.
    }
  }, 5000);
}

function getFallbackVoice(part: SpeechPart, options: SpeechRunOptions): SpeechSynthesisVoice | null {
  const voices = getSpeechVoices();
  if (voices.length === 0) return null;

  const lang = part.lang || 'en-US';
  const isEnglish = primaryLang(lang) === 'en';
  const sameLanguage = voices.filter(
    (voice) => primaryLang(voice.lang) === primaryLang(lang)
  );
  const bestSameLanguage = findBestVoice(sameLanguage, {
    lang,
    gender: part.gender || (isEnglish ? options.gender : undefined),
    voiceURI: null,
  });
  if (bestSameLanguage) return bestSameLanguage;

  return null;
}

function createUtterance(
  part: SpeechPart,
  options: SpeechRunOptions,
  forceVoice?: SpeechSynthesisVoice | null
): { utterance: SpeechSynthesisUtterance; voice: SpeechSynthesisVoice | null } {
  const Utterance = getUtteranceCtor();
  if (!Utterance) throw new Error('SpeechSynthesisUtterance is unavailable');

  const lang = part.lang || 'en-US';
  const isEnglish = primaryLang(lang) === 'en';
  const voiceURI = part.voiceURI !== undefined ? part.voiceURI : isEnglish ? options.voiceURI : null;
  const gender = part.gender || (isEnglish ? options.gender : undefined);
  const utterance = new Utterance(part.text);

  utterance.lang = lang;
  utterance.rate = part.rate ?? 1;
  utterance.pitch = part.pitch ?? 1;
  utterance.volume = part.volume ?? 1;

  const voice =
    forceVoice === undefined
      ? findBestVoice(getSpeechVoices(), { lang, gender, voiceURI })
      : forceVoice;
  if (voice) utterance.voice = voice;

  return { utterance, voice };
}

function shouldUseAudioFirst(part: SpeechPart, options: SpeechRunOptions): boolean {
  if (!canUseOnlineAudio()) return false;

  const synth = getSynth();
  const Utterance = getUtteranceCtor();
  if (!synth || !Utterance) return true;

  const lang = part.lang || 'en-US';
  const isEnglish = primaryLang(lang) === 'en';
  const explicitVoiceURI =
    part.voiceURI !== undefined ? part.voiceURI : isEnglish ? options.voiceURI : null;
  if (explicitVoiceURI) return false;

  const voice = findBestVoice(getSpeechVoices(), {
    lang,
    gender: part.gender || (isEnglish ? options.gender : undefined),
    voiceURI: null,
  });
  if (voice?.localService) return false;
  if (isEnglish) return true;
  return !voice;
}

interface AudioSource {
  url: string;
  fetchAsBlob: boolean;
}

function buildAudioSources(part: SpeechPart): AudioSource[] {
  const text = encodeURIComponent(part.text.trim());
  const isChinese = primaryLang(part.lang || 'en-US') === 'zh';
  const language = isChinese ? 'zh' : 'en';
  const baiduQuery = `lan=${language}&text=${text}&spd=3&source=web`;
  if (isChinese) {
    return [
      { url: `/api/tts?${baiduQuery}`, fetchAsBlob: true },
      { url: `https://fanyi.baidu.com/gettts?${baiduQuery}`, fetchAsBlob: false },
      { url: `https://dict.youdao.com/dictvoice?audio=${text}&le=zh`, fetchAsBlob: false },
    ];
  }
  return [
    { url: `/api/tts?${baiduQuery}`, fetchAsBlob: true },
    { url: `https://fanyi.baidu.com/gettts?${baiduQuery}`, fetchAsBlob: false },
    { url: `https://dict.youdao.com/dictvoice?audio=${text}&type=2`, fetchAsBlob: false },
  ];
}

function speechErrorMessage(error: string): string {
  if (error === 'not-allowed') return '浏览器阻止了语音播放，请再次点击播放按钮';
  if (error === 'network') return '系统发音服务连接失败，备用发音也未能播放';
  if (error === 'voice-unavailable' || error === 'language-unavailable') {
    return '当前发音人不可用，请切换发音人或重试';
  }
  return '发音播放失败，请重试或切换发音人';
}

function playAudioPart(
  run: ActiveRun,
  index: number,
  part: SpeechPart,
  fallbackToSystem: boolean,
  sourceIndex = 0
) {
  if (activeRun !== run) return;
  const AudioCtor = typeof window !== 'undefined' ? window.Audio : undefined;
  if (!AudioCtor) {
    if (fallbackToSystem) {
      speakSystemPart(run, index, part, {
        fallbackToAudio: false,
        allowVoiceRetry: true,
        forceVoice: getFallbackVoice(part, run.options) ?? null,
      });
    } else {
      finishRun(run, '当前浏览器无法播放发音');
    }
    return;
  }

  stopActiveAudio();
  const audio = new AudioCtor();
  const sources = buildAudioSources(part);
  const source = sources[sourceIndex];
  if (!source) {
    if (fallbackToSystem) {
      speakSystemPart(run, index, part, {
        fallbackToAudio: false,
        allowVoiceRetry: false,
        forceVoice: getFallbackVoice(part, run.options) ?? null,
      });
    } else {
      finishRun(run, '备用发音地址不可用');
    }
    return;
  }
  const token = ++run.token;
  let settled = false;
  let started = false;
  let objectUrl: string | null = null;
  const controller = source.fetchAsBlob ? new AbortController() : null;
  activeAudio = audio;
  activeAudioAbort = controller;
  activeAudioObjectUrl = null;

  audio.preload = 'auto';
  audio.volume = Math.min(1, Math.max(0, part.volume ?? 1));
  audio.playbackRate = Math.min(2, Math.max(0.5, part.rate ?? 1));

  const fail = (message: string, tryNextSource = true) => {
    if (settled || activeRun !== run || run.token !== token) return;
    settled = true;
    clearAttemptTimers();
    controller?.abort();
    if (activeAudioAbort === controller) activeAudioAbort = null;
    if (activeAudio === audio) {
      activeAudio = null;
      activeAudioObjectUrl = null;
    }
    cleanupAudio(audio, objectUrl);

    const fallback = () => {
      if (activeRun !== run) return;
      if (tryNextSource && sourceIndex + 1 < sources.length) {
        playAudioPart(run, index, part, fallbackToSystem, sourceIndex + 1);
        return;
      }
      const synth = getSynth();
      const Utterance = getUtteranceCtor();
      if (fallbackToSystem && synth && Utterance) {
        speakSystemPart(run, index, part, {
          fallbackToAudio: false,
          allowVoiceRetry: false,
          forceVoice: getFallbackVoice(part, run.options) ?? null,
        });
        return;
      }
      finishRun(run, message);
    };
    fallbackTimer = window.setTimeout(fallback, FALLBACK_DELAY);
  };

  const succeed = () => {
    if (settled || activeRun !== run || run.token !== token) return;
    settled = true;
    clearAttemptTimers();
    if (activeAudioAbort === controller) activeAudioAbort = null;
    if (activeAudio === audio) {
      activeAudio = null;
      activeAudioObjectUrl = null;
    }
    cleanupAudio(audio, objectUrl);
    if (index >= run.parts.length - 1) {
      finishRun(run);
    } else {
      speakPart(run, index + 1);
    }
  };

  audio.onplaying = () => {
    if (settled || activeRun !== run || run.token !== token) return;
    started = true;
    clearAttemptTimers();
    setSpeechError(null);
    fallbackTimer = window.setTimeout(
      () => fail('备用发音播放超时，请重试'),
      estimateDuration(part)
    );
  };
  audio.onended = succeed;
  audio.onerror = () => fail('备用发音加载失败，请检查网络后重试');

  const beginPlayback = () => {
    try {
      const playback = audio.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch((error: unknown) => {
          const errorName = error instanceof DOMException ? error.name : '';
          fail(
            errorName === 'NotAllowedError'
              ? '浏览器阻止了自动播放，请再次点击播放按钮'
              : '备用发音播放失败，请重试',
            errorName !== 'NotAllowedError'
          );
        });
      }
    } catch {
      fail('浏览器阻止了自动播放，请再次点击播放按钮', false);
    }
  };

  if (source.fetchAsBlob && controller) {
    attemptStartTimer = window.setTimeout(() => {
      if (!started) {
        controller.abort();
        fail('备用发音加载超时，请检查网络后重试');
      }
    }, AUDIO_START_TIMEOUT + 1000);

    fetch(source.url, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('backup audio request failed');
        const blob = await response.blob();
        const type = blob.type.toLowerCase();
        if (
          blob.size < 200 ||
          type.includes('json') ||
          type.includes('html') ||
          type.includes('text/')
        ) {
          throw new Error('backup audio response is invalid');
        }
        if (settled || activeRun !== run || run.token !== token) return;
        objectUrl = URL.createObjectURL(blob);
        activeAudioObjectUrl = objectUrl;
        audio.src = objectUrl;
        beginPlayback();
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        fail('备用发音加载失败，请检查网络后重试');
      });
    return;
  }

  audio.src = source.url;
  attemptStartTimer = window.setTimeout(() => {
    if (!started) fail('备用发音加载超时，请检查网络后重试');
  }, AUDIO_START_TIMEOUT);
  beginPlayback();
}

function speakSystemPart(
  run: ActiveRun,
  index: number,
  part: SpeechPart,
  options: SystemPartOptions
) {
  if (activeRun !== run) return;
  const synth = getSynth();
  const Utterance = getUtteranceCtor();
  if (!synth || !Utterance) {
    if (options.fallbackToAudio && canUseOnlineAudio()) {
      playAudioPart(run, index, part, false);
    } else {
      finishRun(run, '当前浏览器无法播放发音');
    }
    return;
  }

  let utterance: SpeechSynthesisUtterance;
  let voice: SpeechSynthesisVoice | null;
  try {
    const created = createUtterance(part, run.options, options.forceVoice);
    utterance = created.utterance;
    voice = created.voice;
  } catch {
    if (options.fallbackToAudio && canUseOnlineAudio()) {
      playAudioPart(run, index, part, false);
    } else {
      finishRun(run, '当前浏览器无法创建语音');
    }
    return;
  }

  const token = ++run.token;
  let settled = false;
  let started = false;
  activeUtterance = utterance;

  const fail = (errorName: string) => {
    if (settled || activeRun !== run || run.token !== token) return;
    settled = true;
    clearAttemptTimers();
    if (activeUtterance === utterance) activeUtterance = null;
    safeCancel(synth);

    const fallback = () => {
      if (activeRun !== run) return;
      const originalIsRemote = Boolean(voice && !voice.localService);
      const fallbackVoice = getFallbackVoice(part, run.options);
      const canRetryVoice =
        options.allowVoiceRetry &&
        Boolean(fallbackVoice) &&
        fallbackVoice?.voiceURI !== voice?.voiceURI &&
        !(originalIsRemote && canUseOnlineAudio());

      if (canRetryVoice && fallbackVoice) {
        speakSystemPart(run, index, part, {
          fallbackToAudio: options.fallbackToAudio,
          allowVoiceRetry: false,
          forceVoice: fallbackVoice,
        });
        return;
      }

      if (options.fallbackToAudio && canUseOnlineAudio()) {
        playAudioPart(run, index, part, false);
        return;
      }

      finishRun(run, speechErrorMessage(errorName));
    };
    fallbackTimer = window.setTimeout(fallback, FALLBACK_DELAY);
  };

  const succeed = () => {
    if (settled || activeRun !== run || run.token !== token) return;
    settled = true;
    clearAttemptTimers();
    if (activeUtterance === utterance) activeUtterance = null;
    if (index >= run.parts.length - 1) {
      finishRun(run);
    } else {
      speakPart(run, index + 1);
    }
  };

  utterance.onstart = () => {
    if (settled || activeRun !== run || run.token !== token) return;
    started = true;
    clearAttemptTimers();
    setSpeechError(null);
    fallbackTimer = window.setTimeout(
      () => fail('synthesis-failed'),
      estimateDuration(part)
    );
  };
  utterance.onend = succeed;
  utterance.onerror = (event) => {
    if (event.error === 'interrupted' || event.error === 'canceled') return;
    fail(event.error || 'synthesis-failed');
  };

  attemptStartTimer = window.setTimeout(() => {
    if (!started) fail('synthesis-failed');
  }, VOICE_START_TIMEOUT);

  try {
    if (synth.paused) synth.resume();
    synth.speak(utterance);
  } catch {
    fail('synthesis-failed');
  }
}

function speakPart(run: ActiveRun, index: number) {
  if (activeRun !== run) return;
  const part = run.parts[index];
  if (!part) {
    finishRun(run);
    return;
  }

  if (shouldUseAudioFirst(part, run.options)) {
    playAudioPart(run, index, part, true);
    return;
  }

  speakSystemPart(run, index, part, {
    fallbackToAudio: true,
    allowVoiceRetry: true,
  });
}

export function speakSequence(parts: SpeechPart[], options: SpeechRunOptions = {}): boolean {
  if (!isSpeechSupported()) return false;

  const cleaned = parts
    .map((part) => ({ ...part, text: part.text.trim() }))
    .filter((part) => part.text.length > 0);

  if (cleaned.length === 0) return false;

  const synth = getSynth();
  const wasBusy =
    activeRun !== null ||
    activeAudio !== null ||
    Boolean(synth && (synth.speaking || synth.pending));

  activeRun = null;
  clearTimers();
  stopActiveAudio();
  if (synth && (synth.speaking || synth.pending)) safeCancel(synth);
  setSpeechError(null);

  const run: ActiveRun = {
    parts: cleaned,
    options,
    token: 0,
  };

  activeRun = run;
  setSpeaking(true);
  startWatchdog(run);

  const begin = () => {
    if (activeRun !== run) return;
    speakPart(run, 0);
  };

  if (wasBusy) {
    startDelayTimer = window.setTimeout(() => {
      startDelayTimer = null;
      begin();
    }, RESTART_DELAY);
  } else {
    begin();
  }

  return true;
}

export function stopSpeech() {
  const synth = getSynth();
  activeRun = null;
  clearTimers();
  stopActiveAudio();
  activeUtterance = null;

  if (synth) safeCancel(synth);
  setSpeaking(false);
  setSpeechError(null);
}

function unlockSpeech() {
  if (speechUnlocked) return;
  speechUnlocked = true;

  const synth = getSynth();
  if (!synth) return;

  try {
    refreshSpeechVoices();
    if (synth.paused) synth.resume();
  } catch {
    // Unlocking is best-effort and varies across browsers.
  }
}

export function installSpeechUnlock() {
  if (unlockInstalled || !isSpeechSupported()) return;
  unlockInstalled = true;

  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    unlockSpeech();
  };

  window.addEventListener('pointerdown', unlock, { capture: true, once: true });
  window.addEventListener('keydown', unlock, { capture: true, once: true });
}

if (typeof window !== 'undefined') {
  installSpeechUnlock();
}
