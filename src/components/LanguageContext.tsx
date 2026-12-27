"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGES, TRANSLATIONS, type TranslationStrings } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/types";

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  t: TranslationStrings;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "hi",
  setLang: () => {},
  t: TRANSLATIONS.hi,
});

const STORAGE_KEY = "ktb_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>("hinglish");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
      if (saved && saved in TRANSLATIONS) {
        setLangState(saved);
        const match = LANGUAGES.find((l) => l.code === saved);
        if (match) document.documentElement.lang = match.htmlLang;
      } else {
        document.documentElement.lang = "hi-Latn";
      }
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  const setLang = (code: LanguageCode) => {
    setLangState(code);
    const match = LANGUAGES.find((l) => l.code === code);
    if (match) document.documentElement.lang = match.htmlLang;
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: TRANSLATIONS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
