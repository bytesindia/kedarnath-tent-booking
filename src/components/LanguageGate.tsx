"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { LANGUAGES } from "@/lib/i18n";
import { useLanguage } from "./LanguageContext";
import { EASE_HIMALAYA } from "./MotionPrimitives";
import { trackEvent } from "@/lib/tracker";

export function LanguageGate({ brandName }: { brandName: string }) {
  const { ready, hasChosenLang, setLang } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const shouldShow = ready && !hasChosenLang;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (shouldShow && !dialog.open) {
      dialog.showModal();
    } else if (!shouldShow && dialog.open) {
      dialog.close();
    }
  }, [shouldShow]);

  return (
    <AnimatePresence>
      {shouldShow && (
        <dialog
          ref={dialogRef}
          aria-labelledby="lang-gate-title"
          onCancel={(e) => {
            // Keep first-time visitor on language choice until they select one
            e.preventDefault();
          }}
          className="mt-auto mb-0 w-full max-w-none overflow-hidden rounded-b-none rounded-t-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-2xl sm:m-auto sm:w-[min(94vw,640px)] sm:rounded-xl"
        >
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.36, ease: EASE_HIMALAYA }}
            className="max-h-[88svh] overflow-y-auto px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8"
          >
            {/* Native mobile bottom-sheet grab handle */}
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--border-strong)] sm:hidden"
            />
            <div className="border-b border-[var(--border)] pb-4 sm:pb-5">
              <p className="font-mono text-xs tracking-[0.04em] text-[var(--ink-muted)]">
                {brandName} · Kedarnath Valley
              </p>
              <h1
                id="lang-gate-title"
                className="font-display mt-2 text-2xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-3xl"
              >
                Choose your language
              </h1>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                अपनी पसंदीदा भाषा चुनें — आप इसे ऊपर से कभी भी बदल सकते हैं
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLang(l.code);
                    trackEvent("language_selected", {
                      language: l.code,
                      meta: { source: "gate" },
                    });
                  }}
                  className="group flex min-h-15 flex-col items-start justify-center rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-4 py-3 text-left transition-colors duration-200 hover:border-[var(--accent)] hover:bg-[var(--surface-muted)] active:scale-[0.985]"
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="text-base font-medium text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {l.nativeLabel}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent)] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>
                  {l.nativeLabel !== l.englishLabel && (
                    <span className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {l.englishLabel}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        </dialog>
      )}
    </AnimatePresence>
  );
}
