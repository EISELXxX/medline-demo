import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

export type Language = 'ru' | 'kk' | 'en';

type Locale = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (ru: string, kk: string, en: string) => string;
};

const storageKey = 'medline-language-v1';
const LocaleContext = createContext<Locale | null>(null);

function readLanguage(): Language {
  if (Platform.OS === 'web') {
    try {
      const stored = globalThis.localStorage.getItem(storageKey);
      if (stored === 'ru' || stored === 'kk' || stored === 'en') return stored;
    } catch {
      // The language is still selectable if the browser blocks storage.
    }
  }
  return 'ru';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setCurrentLanguage] = useState<Language>(readLanguage);
  const setLanguage = useCallback((next: Language) => {
    setCurrentLanguage(next);
    if (Platform.OS === 'web') {
      try {
        globalThis.localStorage.setItem(storageKey, next);
      } catch {
        // Keep applying the language for the current session.
      }
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = language;
  }, [language]);

  const locale = useMemo<Locale>(() => ({
    language,
    setLanguage,
    t: (ru, kk, en) => ({ ru, kk, en })[language],
  }), [language, setLanguage]);

  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  const locale = useContext(LocaleContext);
  if (locale === null) throw new Error('useLocale must be used within LocaleProvider');
  return locale;
}
