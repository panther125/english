import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  findBestVoice,
  getSpeechErrorSnapshot,
  getSpeechSpeakingSnapshot,
  getSpeechVoices,
  inferVoiceGender,
  installSpeechUnlock,
  isSpeechSupported,
  clearSpeechError,
  refreshSpeechVoices,
  speakSequence,
  stopSpeech,
  subscribeSpeechError,
  subscribeSpeechStatus,
  subscribeSpeechVoices,
  type SpeechPart,
  type VoiceGender,
} from '../lib/speech';

export type { SpeechPart, VoiceGender } from '../lib/speech';

export const SPEECH_RATES = [0.6, 0.8, 1.0, 1.2] as const;
export const DEFAULT_SPEECH_RATE = 0.8;
export const SPEECH_ACCENTS = [
  { value: 'en-US', label: '美式英语', short: '美式' },
  { value: 'en-GB', label: '英式英语', short: '英式' },
] as const;
export type SpeechAccent = (typeof SPEECH_ACCENTS)[number]['value'];

export function getVoiceProfileLabel(accent: SpeechAccent, gender: VoiceGender): string {
  const accentInfo = SPEECH_ACCENTS.find((item) => item.value === accent) ?? SPEECH_ACCENTS[0];
  return `${accentInfo.short}${gender === 'female' ? '女声' : '男声'}`;
}

interface VoiceSettingsState {
  voiceAccent: SpeechAccent;
  voiceGender: VoiceGender;
  voiceRate: number;
  isSpeechEnabled: boolean;
  voiceURI: string | null;
}

export interface SpeakOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  voiceURI?: string | null;
}

const STORAGE_KEYS = {
  accent: 'julebu_voice_accent',
  gender: 'julebu_voice_gender',
  rate: 'julebu_voice_rate',
  enabled: 'julebu_speech_enabled',
  voiceURI: 'julebu_voice_uri',
};

const EMPTY_VOICES: SpeechSynthesisVoice[] = [];
const settingsListeners = new Set<() => void>();

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Settings still work for the current session when storage is unavailable.
  }
}

function normalizeRate(value: number): number {
  return SPEECH_RATES.reduce((closest, rate) =>
    Math.abs(rate - value) < Math.abs(closest - value) ? rate : closest
  );
}

function loadInitialSettings(): VoiceSettingsState {
  const storedAccent = readStorage(STORAGE_KEYS.accent);
  const storedGender = readStorage(STORAGE_KEYS.gender);
  const storedRate = Number(readStorage(STORAGE_KEYS.rate));
  const storedEnabled = readStorage(STORAGE_KEYS.enabled);

  return {
    voiceAccent: storedAccent === 'en-GB' ? 'en-GB' : 'en-US',
    voiceGender: storedGender === 'male' ? 'male' : 'female',
    voiceRate:
      Number.isFinite(storedRate) && storedRate > 0
        ? normalizeRate(storedRate)
        : DEFAULT_SPEECH_RATE,
    isSpeechEnabled: storedEnabled === null ? true : storedEnabled === 'true',
    voiceURI: readStorage(STORAGE_KEYS.voiceURI) || null,
  };
}

let settingsSnapshot = loadInitialSettings();

function emitSettings() {
  settingsListeners.forEach((listener) => listener());
}

function commitSettings(patch: Partial<VoiceSettingsState>) {
  settingsSnapshot = { ...settingsSnapshot, ...patch };
  emitSettings();
}

function subscribeSettings(listener: () => void): () => void {
  settingsListeners.add(listener);
  return () => settingsListeners.delete(listener);
}

function getSettingsSnapshot(): VoiceSettingsState {
  return settingsSnapshot;
}

export function toggleVoiceGender() {
  const voiceGender = settingsSnapshot.voiceGender === 'female' ? 'male' : 'female';
  commitSettings({ voiceGender, voiceURI: null });
  writeStorage(STORAGE_KEYS.gender, voiceGender);
  writeStorage(STORAGE_KEYS.voiceURI, '');
}

export function setVoiceAccent(accent: SpeechAccent) {
  if (!SPEECH_ACCENTS.some((item) => item.value === accent)) return;
  commitSettings({ voiceAccent: accent, voiceURI: null });
  writeStorage(STORAGE_KEYS.accent, accent);
  writeStorage(STORAGE_KEYS.voiceURI, '');
}

export function setVoiceProfile(accent: SpeechAccent, gender: VoiceGender) {
  if (!SPEECH_ACCENTS.some((item) => item.value === accent)) return;
  commitSettings({ voiceAccent: accent, voiceGender: gender, voiceURI: null });
  writeStorage(STORAGE_KEYS.accent, accent);
  writeStorage(STORAGE_KEYS.gender, gender);
  writeStorage(STORAGE_KEYS.voiceURI, '');
}

export function toggleSpeechEnabled() {
  const isSpeechEnabled = !settingsSnapshot.isSpeechEnabled;
  if (!isSpeechEnabled) stopSpeech();
  commitSettings({ isSpeechEnabled });
  writeStorage(STORAGE_KEYS.enabled, String(isSpeechEnabled));
}

export function updateVoiceRate(rate: number) {
  if (!Number.isFinite(rate)) return;
  const voiceRate = Math.min(1.5, Math.max(0.5, rate));
  commitSettings({ voiceRate });
  writeStorage(STORAGE_KEYS.rate, String(voiceRate));
}

export function setVoiceURI(voiceURI: string | null) {
  let voiceGender = settingsSnapshot.voiceGender;

  if (voiceURI) {
    const voice = getSpeechVoices().find((item) => item.voiceURI === voiceURI);
    const inferred = voice ? inferVoiceGender(voice) : null;
    if (inferred) voiceGender = inferred;
  }

  commitSettings({ voiceURI, voiceGender });
  writeStorage(STORAGE_KEYS.voiceURI, voiceURI || '');
  writeStorage(STORAGE_KEYS.gender, voiceGender);
}

export function useVoiceSettings() {
  const settings = useSyncExternalStore(
    subscribeSettings,
    getSettingsSnapshot,
    getSettingsSnapshot
  );
  const allVoices = useSyncExternalStore(
    subscribeSpeechVoices,
    getSpeechVoices,
    () => EMPTY_VOICES
  );
  const isSpeaking = useSyncExternalStore(
    subscribeSpeechStatus,
    getSpeechSpeakingSnapshot,
    () => false
  );
  const speechError = useSyncExternalStore(
    subscribeSpeechError,
    getSpeechErrorSnapshot,
    () => null
  );
  const isSupported = isSpeechSupported();

  useEffect(() => {
    installSpeechUnlock();
    refreshSpeechVoices();
    const timers = [
      window.setTimeout(refreshSpeechVoices, 200),
      window.setTimeout(refreshSpeechVoices, 1000),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const englishVoices = useMemo(() => {
    const seen = new Set<string>();
    return allVoices
      .filter((voice) => voice.lang.toLowerCase().startsWith('en'))
      .filter((voice) => {
        const key = voice.voiceURI || `${voice.name}|${voice.lang}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((left, right) => {
        const target = settings.voiceAccent.toLowerCase();
        const leftMatches = left.lang.toLowerCase().startsWith(target) ? 1 : 0;
        const rightMatches = right.lang.toLowerCase().startsWith(target) ? 1 : 0;
        return rightMatches - leftMatches || left.name.localeCompare(right.name);
      });
  }, [allVoices, settings.voiceAccent]);

  const selectedVoice = useMemo(
    () =>
      findBestVoice(allVoices, {
        lang: settings.voiceAccent,
        gender: settings.voiceGender,
        voiceURI: settings.voiceURI,
      }),
    [allVoices, settings.voiceAccent, settings.voiceGender, settings.voiceURI]
  );

  const speakParts = useCallback(
    (parts: SpeechPart[]): boolean => {
      if (!settings.isSpeechEnabled || !isSpeechSupported()) return false;
      const preparedParts = parts.map((part) => ({
        lang: settings.voiceAccent,
        ...part,
        rate: part.rate ?? settings.voiceRate,
      }));
      return speakSequence(preparedParts, {
        gender: settings.voiceGender,
        voiceURI: settings.voiceURI,
      });
    },
    [
      settings.isSpeechEnabled,
      settings.voiceAccent,
      settings.voiceGender,
      settings.voiceRate,
      settings.voiceURI,
    ]
  );

  const speak = useCallback(
    (text: string, options: SpeakOptions = {}): boolean => {
      if (!settings.isSpeechEnabled || !isSpeechSupported()) return false;
      return speakSequence(
        [
          {
            text,
          lang: options.lang || settings.voiceAccent,
            rate: options.rate ?? settings.voiceRate,
            pitch: options.pitch,
          },
        ],
        {
          gender: settings.voiceGender,
          voiceURI:
            options.voiceURI !== undefined ? options.voiceURI : settings.voiceURI,
        }
      );
    },
    [
      settings.isSpeechEnabled,
      settings.voiceAccent,
      settings.voiceGender,
      settings.voiceRate,
      settings.voiceURI,
    ]
  );

  const preview = useCallback(
    () => speak("Hello! Let's practice English together."),
    [speak]
  );

  return {
    ...settings,
    availableVoices: allVoices,
    englishVoices,
    hasLocalEnglishVoice: englishVoices.some((voice) => voice.localService),
    selectedVoice,
    isSpeaking,
    speechError,
    isSupported,
    canSpeak: isSupported && settings.isSpeechEnabled,
    toggleVoiceGender,
    setVoiceAccent,
    setVoiceProfile,
    toggleSpeechEnabled,
    updateVoiceRate,
    setVoiceURI,
    speak,
    speakParts,
    preview,
    stop: stopSpeech,
    clearSpeechError,
  };
}
