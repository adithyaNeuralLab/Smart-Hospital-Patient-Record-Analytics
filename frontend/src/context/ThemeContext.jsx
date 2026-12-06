import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ThemeContext = createContext();

const STORAGE_KEY = 'smart_hospital_theme';

function resolveIsDark(preference) {
  if (preference === 'dark') return true;
  if (preference === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

function applyThemeToDocument(preference) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', preference === 'light' || preference === 'dark' ? preference : 'light dark');
  }
  const isDark = resolveIsDark(preference);
  document.documentElement.classList.toggle('dark', isDark);
}

export const ThemeProvider = ({ children }) => {
  // 'system' | 'light' | 'dark'
  const [theme, setThemeState] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
      return 'system';
    }
  });

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia?.('(prefers-color-scheme: dark)').matches : false
  );

  const setTheme = useCallback((next) => {
    const normalized = next === 'light' || next === 'dark' ? next : 'system';
    setThemeState(normalized);
    try {
      if (normalized === 'system') {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, normalized);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
    applyThemeToDocument(normalized);
  }, []);

  const toggleTheme = useCallback(() => {
    const currentlyDark = resolveIsDark(theme);
    const target = currentlyDark ? 'light' : 'dark';
    // If target matches current OS preference, revert to 'system' instead of pinning
    if ((target === 'dark' && systemDark) || (target === 'light' && !systemDark)) {
      setTheme('system');
    } else {
      setTheme(target);
    }
  }, [theme, systemDark, setTheme]);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme, systemDark]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        const next = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setThemeState(next);
        applyThemeToDocument(next);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const isDark = theme === 'dark' || (theme === 'system' && systemDark);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, isDark, systemDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
