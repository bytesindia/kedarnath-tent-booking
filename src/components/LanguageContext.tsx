"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGES, TRANSLATIONS, type TranslationStrings } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/types";

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  hasChosenLang: boolean;
  ready: boolean;
  t: TranslationStrings;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "hinglish",
  setLang: () => {},
  hasChosenLang: false,
  ready: false,
  t: TRANSLATIONS.hinglish,
});

const STORAGE_KEY = "ktb_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>("hinglish");
  const [hasChosenLang, setHasChosenLang] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved && saved in TRANSLATIONS) {
        setLangState(saved);
        setHasChosenLang(true);
        const match = LANGUAGES.find((l) => l.code === saved);
        if (match) document.documentElement.lang = match.htmlLang;
      } else {
        setHasChosenLang(false);
        document.documentElement.lang = "hi-Latn";
      }
    } catch {
      setHasChosenLang(false);
    } finally {
      setReady(true);
    }
  }, []);

  const setLang = (code: LanguageCode) => {
    setLangState(code);
    setHasChosenLang(true);
    const match = LANGUAGES.find((l) => l.code === code);
    if (match) document.documentElement.lang = match.htmlLang;
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage errors in private browsing
    }
  };

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, hasChosenLang, ready, t: TRANSLATIONS[lang] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
