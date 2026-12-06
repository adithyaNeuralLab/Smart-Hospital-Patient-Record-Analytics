import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import en from '../i18n/en';
import kn from '../i18n/kn';
import hi from '../i18n/hi';

const DICTIONARIES = { en, kn, hi };
const STORAGE_KEY = 'smart_hospital_lang';

const I18nContext = createContext();

export const I18nProvider = ({ children }) => {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return DICTIONARIES[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((nextLang) => {
    const valid = DICTIONARIES[nextLang] ? nextLang : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.lang = valid;
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const t = useCallback(
    (path) => {
      const parts = path.split('.');
      let cur = DICTIONARIES[lang] || en;
      for (const p of parts) {
        cur = cur?.[p];
      }
      if (typeof cur === 'string') return cur;
      let fallback = en;
      for (const p of parts) {
        fallback = fallback?.[p];
      }
      return typeof fallback === 'string' ? fallback : path;
    },
    [lang]
  );

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
