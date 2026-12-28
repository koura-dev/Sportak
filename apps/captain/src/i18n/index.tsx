/**
 * Two languages, Arabic first.
 *
 * Arabic is the source: every string in the app is written in Arabic, and this
 * layer swaps in the English text from `en.ts` when the language is English.
 * A string with no English entry falls back to Arabic rather than showing a key.
 *
 * Direction: React Native fixes layout direction at startup, so switching the
 * language applies the text immediately and flips the layout on the next launch.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EN } from './en';

export type Lang = 'ar' | 'en';
const STORAGE_KEY = 'sportak.lang';

let current: Lang = 'ar';

export function getLang(): Lang {
  return current;
}

/** Arabic unless the language is English and the string has a translation. */
export function t(ar: string): string {
  if (current === 'ar') return ar;
  return EN[ar] ?? ar;
}

export function isEnglish(): boolean {
  return current === 'en';
}

export async function loadLang(): Promise<Lang> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    current = stored === 'en' ? 'en' : 'ar';
  } catch {
    current = 'ar';
  }
  return current;
}

export async function saveLang(lang: Lang): Promise<void> {
  current = lang;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // The choice still applies for this session.
  }
}

/** Applies the layout direction. Takes effect on the next app launch. */
export function applyDirection(lang: Lang): void {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(lang === 'ar');
}

type Ctx = { lang: Lang; setLang: (lang: Lang) => void; ready: boolean };

const LanguageContext = createContext<Ctx>({ lang: 'ar', setLang: () => {}, ready: false });

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(current);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadLang().then((loaded) => {
      setLangState(loaded);
      setReady(true);
    });
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    saveLang(next);
  }, []);

  const value = useMemo(() => ({ lang, setLang, ready }), [lang, setLang, ready]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLang() {
  return useContext(LanguageContext);
}
