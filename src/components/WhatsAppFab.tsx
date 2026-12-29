"use client";

import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { EASE_HIMALAYA } from "./MotionPrimitives";
import { normalizeWhatsappNumber } from "@/lib/utils";
import { trackEvent } from "@/lib/tracker";

export function WhatsAppFab({
  supportWhatsapp,
  brandName,
  message,
}: {
  supportWhatsapp: string;
  brandName: string;
  message?: string;
}) {
  const { lang, t } = useLanguage();
  const waNumber = normalizeWhatsappNumber(supportWhatsapp);
  const text =
    message ??
    `Namaste! Mujhe ${brandName} tent booking ke baare mein madad chahiye.`;
  const href = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.whatsappUs}
      onClick={() => trackEvent("whatsapp_clicked", { language: lang, meta: { source: "fab" } })}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.6, ease: EASE_HIMALAYA }}
      className="fixed bottom-6 right-6 z-30 hidden min-h-12 items-center gap-2 rounded-full border border-white/15 bg-[var(--trust)] px-4 py-2.5 text-sm font-medium text-white shadow-[0_10px_30px_-8px_rgba(23,25,22,0.45)] transition-colors duration-200 hover:opacity-90 active:scale-[0.98] md:inline-flex"
    >
      <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
      <span>{t.whatsappUs}</span>
    </motion.a>
  );
}
