import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import es from "../locales/es.json";
import en from "../locales/en.json";

export type Locale = "es" | "en";

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, replacements?: Record<string, string>) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

const STORAGE_KEY = "trivialAjedrez.lang.v1";

const LOCALES: Record<Locale, Record<string, string>> = { es, en };

function getInitialLocale(): Locale {
  if (typeof window === "undefined") return "es";
  try {
    const urlLang = new URLSearchParams(window.location.search).get("lang");
    if (urlLang === "en" || urlLang === "es") return urlLang;
  } catch {}
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "es") return stored;
  } catch {}
  const browser = navigator.language.slice(0, 2);
  if (browser === "en") return "en";
  return "es";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("es");

  useEffect(() => {
    setLocaleState(getInitialLocale());
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {}
  }, [locale]);

  const setLocale = (locale: Locale) => setLocaleState(locale);

  const t = (key: string, replacements?: Record<string, string>) => {
    const text = LOCALES[locale]?.[key] ?? LOCALES.es[key] ?? key;
    if (!replacements) return text;
    return Object.entries(replacements).reduce((acc, [k, v]) => {
      return acc.replace(new RegExp(`{{${k}}}`, "g"), v);
    }, text);
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

function translate(locale: Locale, key: string, replacements?: Record<string, string>) {
  const text = LOCALES[locale]?.[key] ?? LOCALES.es[key] ?? key;
  if (!replacements) return text;
  return Object.entries(replacements).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`{{${k}}}`, "g"), v),
    text,
  );
}

export function useI18n(): I18nContextType {
  const ctx = useContext(I18nContext);
  if (ctx) return ctx;
  // Fallback (e.g. during HMR when the provider module identity changes)
  return {
    locale: "es",
    setLocale: () => {},
    t: (key, replacements) => translate("es", key, replacements),
  };
}
