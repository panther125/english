import { useEffect, useSyncExternalStore } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'julebu_theme';

function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  } catch {
    return 'system';
  }
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

interface ThemeSnapshot {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
}

let snapshot: ThemeSnapshot = {
  theme: loadTheme(),
  resolvedTheme: resolveTheme(loadTheme()),
};
let mediaQuery: MediaQueryList | null = null;
const listeners = new Set<() => void>();

function applyTheme() {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = snapshot.resolvedTheme;
  }
}

applyTheme();

function emit() {
  listeners.forEach((listener) => listener());
}

function updateSnapshot(next: ThemeSnapshot) {
  if (next.theme === snapshot.theme && next.resolvedTheme === snapshot.resolvedTheme) return;
  snapshot = next;
  applyTheme();
  emit();
}

function handleSystemThemeChange() {
  if (snapshot.theme !== 'system') return;
  updateSnapshot({ theme: 'system', resolvedTheme: resolveTheme('system') });
}

function ensureMediaListener() {
  if (mediaQuery || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return;
  }
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaQuery.addEventListener('change', handleSystemThemeChange);
}

export function setTheme(theme: ThemeMode) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Theme still applies for the current session when storage is unavailable.
  }
  updateSnapshot({ theme, resolvedTheme: resolveTheme(theme) });
}

export function cycleTheme() {
  setTheme(snapshot.theme === 'system' ? 'light' : snapshot.theme === 'light' ? 'dark' : 'system');
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ThemeSnapshot {
  return snapshot;
}

export function useTheme() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    ensureMediaListener();
    applyTheme();
  }, []);

  return {
    theme: current.theme,
    resolvedTheme: current.resolvedTheme,
    setTheme,
    cycleTheme,
  };
}
