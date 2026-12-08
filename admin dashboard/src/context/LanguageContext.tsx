import React, { createContext, useContext, useState, useEffect } from 'react';
import { Language } from '../types/book';
import { ADMIN_TRANSLATIONS } from '../data/translations';

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
  toggleDarkMode: () => void;
  t: (typeof ADMIN_TRANSLATIONS)['en'];
}

const LANG_STORAGE_KEY = 'zippy_admin_lang';
const DARK_STORAGE_KEY = 'zippy_admin_dark_mode';

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [isDarkMode, setIsDarkModeState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DARK_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleLang = () => setLang(lang === 'en' ? 'bn' : 'en');

  const setIsDarkMode = (dark: boolean) => {
    setIsDarkModeState(dark);
    try {
      localStorage.setItem(DARK_STORAGE_KEY, String(dark));
    } catch {
      // ignore storage errors
    }
  };

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.lang = lang;
  }, [isDarkMode, lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        isDarkMode,
        setIsDarkMode,
        toggleDarkMode,
        t: ADMIN_TRANSLATIONS[lang],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
