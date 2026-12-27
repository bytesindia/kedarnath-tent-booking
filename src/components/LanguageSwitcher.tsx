"use client";

import { Globe } from "lucide-react";
import { LANGUAGES } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/types";
import { useLanguage } from "./LanguageContext";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useLanguage();

  return (
    <label className="inline-flex items-center gap-1.5 rounded-full border border-[#d6ccbc] bg-white px-2.5 py-1.5 text-sm text-[#1e1b18] shadow-xs transition-colors hover:border-[#b93815]">
      <Globe className="h-4 w-4 shrink-0 text-[#b93815]" aria-hidden="true" />
      <span className="sr-only">{t.languageLabel}</span>
      <select
        name="language"
        aria-label={t.languageLabel}
        value={lang}
        onChange={(e) => setLang(e.target.value as LanguageCode)}
        className={`bg-transparent font-medium text-[#1e1b18] focus:outline-none ${
          compact ? "max-w-[115px] text-xs" : "max-w-[140px] text-sm"
        }`}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.nativeLabel} ({l.englishLabel})
          </option>
        ))}
      </select>
    </label>
  );
}
