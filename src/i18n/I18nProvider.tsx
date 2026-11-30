import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { RhythmClass } from '../domain/classes';
import type { FieldError } from '../lib/validation';
import { en, type Helpers, type Messages } from './en';
import { createFormatter, LOCALES, type Fmt, type Locale } from './format';
import type { Blocker, LogMessage } from './messages';
import { uk } from './uk';

const DICTIONARIES: Record<Locale, Messages> = { en, uk };
const STORAGE_KEY = 'hrc.locale';

export interface I18n {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** The dictionary of the current language. */
  t: Messages;
  f: Fmt;
  cls: (c: RhythmClass) => string;
  /** Turns language-neutral descriptors into text. */
  fieldError: (e: FieldError | undefined) => string | undefined;
  blocker: (b: Blocker) => string;
  logText: (m: LogMessage) => string;
}

function initialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && (LOCALES as readonly string[]).includes(saved)) return saved as Locale;
  } catch {
    // Storage blocked (private mode, disabled cookies): fall back to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('uk') ? 'uk' : 'en';
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not persisted; the choice still applies for this visit.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18n>(() => {
    const t = DICTIONARIES[locale];
    const f = createFormatter(locale, t.units);
    const cls = (c: RhythmClass) => t.classes[c];
    const h: Helpers = { f, cls };
    return {
      locale,
      setLocale,
      t,
      f,
      cls,
      fieldError: (e) => (e ? t.fieldError(e, h) : undefined),
      blocker: (b) => t.blocker(b, h),
      logText: (m) => t.log(m, h),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export const LANGUAGE_NAMES: Record<Locale, string> = { en: en.languageName, uk: uk.languageName };
