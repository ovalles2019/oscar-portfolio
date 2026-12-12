'use client';

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  useMemo,
  type ReactNode,
} from 'react';

type Theme = 'dark' | 'light';

type ThemeContextValue = {
  theme: Theme;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.classList.toggle('dark', theme === 'dark');
  try { localStorage.setItem('theme', theme); } catch { /* Storage may be disabled. */ }
}

function subscribe(update: () => void) {
  window.addEventListener('themechange', update);
  return () => window.removeEventListener('themechange', update);
}

const readTheme = (): Theme => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
const serverTheme = (): Theme => 'dark';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, serverTheme);
  const toggle = useCallback(() => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
    window.dispatchEvent(new Event('themechange'));
  }, [theme]);

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
