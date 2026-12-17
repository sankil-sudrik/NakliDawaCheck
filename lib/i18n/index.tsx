"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en, type TranslationKey } from "./en";
import { hi } from "./hi";

export type Lang = "en" | "hi";
export type { TranslationKey };

const DICTS: Record<Lang, Record<string, string>> = { en, hi };
const STORAGE_KEY = "ndc.lang";

const MONTHS: Record<Lang, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
};

export type Params = Record<string, string | number | undefined | null>;

/** "2026-11" -> "November 2026" / "नवंबर 2026". Anything else is returned as-is. */
export function formatMonth(lang: Lang, ym: string | null | undefined): string {
  if (!ym) return "";
  const m = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!m) return ym;
  const idx = parseInt(m[2], 10) - 1;
  if (idx < 0 || idx > 11) return ym;
  return `${MONTHS[lang][idx]} ${m[1]}`;
}

/** Translate a key with {name} interpolation. Batch codes and numbers are never translated. */
export function translate(lang: Lang, key: string, params?: Params): string {
  const dict = DICTS[lang];
  const template = dict[key] ?? DICTS.en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const raw = params[name];
    if (raw === undefined || raw === null) return whole;
    const value = String(raw);
    if (name === "reason") return dict[`flag.${value}`] ?? value;
    if (name === "reportedBy") return dict[`reporter.${value}`] ?? value;
    if (/Month$/.test(name) || name === "month") return formatMonth(lang, value);
    return value;
  });
}

interface I18nValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, params?: Params) => string;
  month: (ym: string | null | undefined) => string;
  date: (d: Date | string | number) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "hi") return saved;
  } catch {
    /* storage may be blocked */
  }
  const nav = typeof navigator !== "undefined" ? navigator.language || "" : "";
  return nav.toLowerCase().startsWith("hi") ? "hi" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    setLangState(detectLang());
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      setLang,
      t: (key, params) => translate(lang, key, params),
      month: (ym) => formatMonth(lang, ym),
      date: (d) =>
        new Date(d).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
