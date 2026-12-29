"use client";

import { Globe } from "lucide-react";
import { LANGUAGES } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/types";
import { useLanguage } from "./LanguageContext";

export function LanguageSwitcher({
  compact = false,
  tone = "light",
}: {
  compact?: boolean;
  tone?: "light" | "dark";
}) {
  const { lang, setLang, t } = useLanguage();
  const isDark = tone === "dark";

  return (
    <label
      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-sm transition-colors duration-200 sm:h-9 ${
        isDark
          ? "border-white/25 bg-black/25 text-white backdrop-blur-sm hover:border-white/45"
          : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
      }`}
    >
      <Globe
        className={`h-3.5 w-3.5 shrink-0 ${isDark ? "text-white/80" : "text-[var(--ink-secondary)]"}`}
        strokeWidth={1.6}
        aria-hidden="true"
      />
      <span className="sr-only">{t.languageLabel}</span>
      <select
        name="language"
        aria-label={t.languageLabel}
        value={lang}
        onChange={(e) => setLang(e.target.value as LanguageCode)}
        className={`max-w-[92px] truncate whitespace-nowrap bg-transparent leading-none font-medium focus:outline-none sm:max-w-none ${
          isDark ? "text-white" : "text-[var(--ink)]"
        } ${compact ? "text-xs" : "text-sm"}`}
      >
        {LANGUAGES.map((l) => (
          <option
            key={l.code}
            value={l.code}
            className="bg-[var(--surface)] text-[var(--ink)]"
          >
            {l.nativeLabel === l.englishLabel
              ? l.nativeLabel
              : `${l.nativeLabel} (${l.englishLabel})`}
          </option>
        ))}
      </select>
    </label>
  );
}
