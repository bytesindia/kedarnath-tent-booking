"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Clock,
  Copy,
  Lock,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import type { TranslationStrings } from "@/lib/i18n/types";
import { formatDisplayDate, formatINR } from "@/lib/utils";
import { EASE_HIMALAYA } from "./MotionPrimitives";

export interface PaymentBookingSummary {
  booking_code: string;
  pilgrim_name: string;
  check_in: string;
  check_out: string;
  nights: number;
  persons: number;
  tent_type_id?: string | null;
  tent_type_name?: string | null;
  subtotal_amount: number;
  gst_percent: number;
  gst_amount: number;
  total_amount: number;
  expected_upfront_amount: number;
  payment_method: "razorpay" | "upi_manual";
  razorpay_order_id: string | null;
  razorpay_key_id: string | null;
  hold_expires_at: string;
  upi: { upi_id: string; payee_name: string; uri: string } | null;
}

function useHoldCountdown(expiresAt: string | null): string | null {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!expiresAt) {
      setLabel(null);
      return;
    }
    const target = new Date(expiresAt).getTime();
    if (!Number.isFinite(target)) {
      setLabel(null);
      return;
    }

    const tick = () => {
      const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
      if (diff <= 0) {
        setLabel("Expired");
        return;
      }
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      setLabel(`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  return label;
}

export function PaymentModal({
  dialogRef,
  created,
  qrDataUrl,
  payDoneCode,
  payBusy,
  payError,
  utr,
  paymentModeEffective,
  settings,
  waNumber,
  telHref,
  t,
  onClose,
  onUtrChange,
  onSubmitUtr,
  onRazorpayPay,
  onWhatsappPaidClick,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  created: PaymentBookingSummary | null;
  qrDataUrl: string | null;
  payDoneCode: string | null;
  payBusy: boolean;
  payError: string | null;
  utr: string;
  paymentModeEffective: "razorpay" | "upi_manual";
  settings: SiteSettings;
  waNumber: string;
  telHref: string;
  t: TranslationStrings;
  onClose: () => void;
  onUtrChange: (value: string) => void;
  onSubmitUtr: (e: React.FormEvent) => void;
  onRazorpayPay: () => void;
  onWhatsappPaidClick?: () => void;
}) {
  const [upiCopied, setUpiCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const countdown = useHoldCountdown(created && !payDoneCode ? created.hold_expires_at : null);

  async function copyText(value: string, setter: (v: boolean) => void) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setter(true);
      window.setTimeout(() => setter(false), 2000);
    } catch {
      // select-all remains available
    }
  }

  const paidWaHref = created
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
        `Namaste! Maine ${settings.brand_name} booking ${created.booking_code} (${created.pilgrim_name}) ke liye ${formatINR(
          created.expected_upfront_amount
        )} pay kar diye hain. Screenshot attach kar raha hoon. Kripya confirm kar dein.`
      )}`
    : "#";

  const statusWaHref = payDoneCode
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
        `Namaste! Meri Kedarnath tent booking request ${payDoneCode} verify karke confirm kar dein.`
      )}`
    : "#";

  const upiQuery = created?.upi?.uri
    ? created.upi.uri.replace(/^upi:\/\/pay\?/, "")
    : "";

  const upiApps = created?.upi?.uri
    ? [
        { label: "PhonePe", dot: "bg-[#5f259f]", short: "Pe", href: `phonepe://pay?${upiQuery}` },
        { label: "Google Pay", dot: "bg-[#1a73e8]", short: "G", href: `tez://upi/pay?${upiQuery}` },
        { label: "Paytm", dot: "bg-[#00baf2]", short: "Pt", href: `paytmmp://pay?${upiQuery}` },
        { label: "Other UPI", dot: "bg-[#0f766e]", short: "U", href: created.upi.uri },
      ]
    : [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="pay-dialog-title"
      onClose={onClose}
      className="mt-auto mb-0 w-full max-w-none overflow-hidden rounded-b-none rounded-t-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-[0_32px_90px_-20px_rgba(15,23,42,0.55)] sm:m-auto sm:w-[min(94vw,620px)] sm:rounded-2xl"
    >
      {created && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_HIMALAYA }}
          className="flex max-h-[92svh] flex-col overflow-hidden"
        >
          {/* Premium Dark Glacier Ticket Header (Pinned, never clipped by scrollbars) */}
          <div className="shrink-0 bg-[var(--band)] px-5 pt-3 pb-4 text-[var(--band-ink)] sm:px-6 sm:pt-5 sm:pb-4">
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-9 rounded-full bg-white/25 sm:hidden"
            />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[var(--band-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="h-3 w-3" strokeWidth={1.8} aria-hidden="true" />
                    <span>{payDoneCode ? "Request Received" : "Secure Checkout"}</span>
                  </span>
                  {countdown && !payDoneCode && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10.5px] text-amber-300 tabular-nums">
                      <Clock className="h-2.5 w-2.5" strokeWidth={2} aria-hidden="true" />
                      <span>Hold {countdown}</span>
                    </span>
                  )}
                </div>

                <h1
                  id="pay-dialog-title"
                  className="font-display mt-2 text-2xl font-medium tracking-[-0.02em] text-white"
                >
                  {payDoneCode ? t.payRequestSubmittedTitle : t.payTitle}
                </h1>
              </div>

              <button
                type="button"
                aria-label={t.payCloseAria}
                onClick={() => dialogRef.current?.close()}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/12 pt-3.5">
              <div>
                <p className="text-[11px] text-[var(--band-faint)]">Booking ID</p>
                <button
                  type="button"
                  onClick={() => copyText(created.booking_code, setCodeCopied)}
                  className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-white hover:text-white/80 tabular-nums"
                  aria-label="Copy booking ID"
                >
                  <span>{created.booking_code}</span>
                  {codeCopied ? (
                    <Check className="h-3 w-3 text-emerald-400" strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3 text-white/60" strokeWidth={1.7} aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="text-right">
                <p className="text-[11px] text-[var(--band-faint)]">
                  {t.totalPayable}
                </p>
                <p className="font-display text-3xl leading-none font-medium tracking-[-0.025em] text-white tabular-nums">
                  {formatINR(created.expected_upfront_amount)}
                </p>
              </div>
            </div>
          </div>

          {/* Body Content (Scrolls independently beneath pinned dark header) */}
          <div className="overflow-y-auto px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
            {payDoneCode ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-[var(--trust)]/25 bg-[var(--trust-soft)] p-4">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--trust)] text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      Payment reference submitted
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {t.paySuccessPending}
                    </p>
                  </div>
                </div>

                <ol className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs text-[var(--ink-secondary)]">
                  <li className="flex items-center gap-2.5">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] font-mono text-[10px] font-semibold text-white">
                      1
                    </span>
                    <span>We verify your payment in our bank statement.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-[10px] font-semibold text-[var(--ink)]">
                      2
                    </span>
                    <span>Partner camp owner confirms your tent slot.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-[10px] font-semibold text-[var(--ink)]">
                      3
                    </span>
                    <span>Camp owner name, phone & directions unlock on Track page & WhatsApp.</span>
                  </li>
                </ol>

                <div className="flex flex-col gap-2.5">
                  <Link
                    href={`/track?code=${encodeURIComponent(payDoneCode)}`}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    {t.ctaCheckStatus}
                  </Link>
                  <a
                    href={statusWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--trust)] px-4 text-sm font-medium text-white transition-opacity hover:opacity-92"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                    <span>{t.payMessageWhatsappBtn}</span>
                  </a>
                </div>
              </div>
            ) : (
              <>
                {/* Crisp Itemized Receipt */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2 text-[var(--ink)]">
                    <span className="font-medium">
                      {formatDisplayDate(created.check_in)} →{" "}
                      {formatDisplayDate(created.check_out)}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {created.persons} pax · {created.nights}N
                    </span>
                  </div>
                  {created.tent_type_name && (
                    <p className="mt-0.5 text-[11px] font-medium text-[var(--accent)]">
                      {created.tent_type_name}
                    </p>
                  )}
                  <div className="mt-2 space-y-1 border-t border-[var(--border)] pt-2 font-mono text-[11px] tabular-nums">
                    <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                      <span>Base stay</span>
                      <span>{formatINR(created.subtotal_amount)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[var(--ink-muted)]">
                      <span>GST ({created.gst_percent}%)</span>
                      <span>{formatINR(created.gst_amount)}</span>
                    </div>
                  </div>
                </div>

                {created.payment_method === "razorpay" ||
                paymentModeEffective === "razorpay" ? (
                  <div className="mt-4 space-y-3.5">
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {t.payRazorpayDesc}
                    </p>
                    {payError && (
                      <p role="alert" className="text-xs font-medium text-red-700">
                        {payError}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={payBusy}
                      onClick={onRazorpayPay}
                      className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                    >
                      {payBusy
                        ? t.payOpeningRzp
                        : `${t.payRazorpayBtn} · ${formatINR(
                            created.expected_upfront_amount
                          )}`}
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-12 sm:items-start">
                    {/* Left Column: QR Code & UPI ID Copy */}
                    {qrDataUrl && (
                      <div className="flex flex-col items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 sm:col-span-5">
                        <div className="rounded-xl border border-[var(--border)] bg-white p-2 shadow-sm">
                          <img
                            src={qrDataUrl}
                            alt={t.payScanQr}
                            width={156}
                            height={156}
                            className="block rounded-lg"
                          />
                        </div>
                        <p className="mt-2 text-center text-[11px] text-[var(--ink-muted)]">
                          Scan with any UPI app
                        </p>

                        {/* Clean integrated UPI ID copy row (shows full UPI ID with zero truncation) */}
                        <div className="mt-2.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[10px] font-medium text-[var(--ink-muted)]">
                              UPI ID
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                created.upi?.upi_id &&
                                copyText(created.upi.upi_id, setUpiCopied)
                              }
                              aria-label="Copy UPI ID"
                              className="inline-flex min-h-6 shrink-0 items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--bg)] px-2 text-[10.5px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              {upiCopied ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-[var(--trust)]" strokeWidth={2.4} aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5" strokeWidth={1.8} aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-1 break-all font-mono text-[11px] font-medium text-[var(--ink)] select-all">
                            {created.upi?.upi_id}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Right Column: Preferred UPI Apps + 1-Tap Confirmation */}
                    <div
                      className={`space-y-4 ${
                        qrDataUrl ? "sm:col-span-7" : "sm:col-span-12"
                      }`}
                    >
                      {upiApps.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-[var(--ink)]">
                            <span className="mr-1.5 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--ink)] font-mono text-[10px] text-white">
                              1
                            </span>
                            Pay {formatINR(created.expected_upfront_amount)} via UPI app
                          </p>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            {upiApps.map((app) => (
                              <a
                                key={app.label}
                                href={app.href}
                                className="flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg)] active:scale-[0.98]"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${app.dot}`}
                                >
                                  {app.short}
                                </span>
                                <span>{app.label}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="text-xs font-semibold text-[var(--ink)]">
                          <span className="mr-1.5 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--ink)] font-mono text-[10px] text-white">
                            2
                          </span>
                          Confirm your payment
                        </p>

                        <a
                          href={paidWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={onWhatsappPaidClick}
                          className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--trust)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-92 active:scale-[0.985] sm:text-[13px]"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                          <span>I&apos;ve Paid — Send Screenshot</span>
                        </a>

                        <details className="group mt-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] [&::-webkit-details-marker]:hidden">
                            <span>Have a UTR / Reference ID?</span>
                            <ChevronDown
                              className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 group-open:rotate-180"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </summary>
                          <form
                            onSubmit={onSubmitUtr}
                            className="space-y-2.5 border-t border-[var(--border)] p-3"
                          >
                            <label
                              htmlFor="utr-input"
                              className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                            >
                              {t.payUtrLabel}
                            </label>
                            <input
                              id="utr-input"
                              name="utr"
                              type="text"
                              required
                              autoCorrect="off"
                              autoCapitalize="characters"
                              spellCheck={false}
                              value={utr}
                              onChange={(e) => onUtrChange(e.target.value)}
                              placeholder="436123456789"
                              className="h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 font-mono text-base sm:text-sm"
                            />
                            {payError && (
                              <p role="alert" className="text-xs font-medium text-red-700">
                                {payError}
                              </p>
                            )}
                            <button
                              type="submit"
                              disabled={payBusy}
                              className="flex min-h-10 w-full items-center justify-center rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
                            >
                              {payBusy ? t.paySubmitting : t.payUtrBtn}
                            </button>
                          </form>
                        </details>
                      </div>
                    </div>
                  </div>
                )}

                {/* Reassurance Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--trust)]" strokeWidth={1.8} aria-hidden="true" />
                    <span>Refunds return to original payment mode</span>
                  </span>
                  <a
                    href={telHref}
                    className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                  >
                    <Phone className="h-3 w-3" strokeWidth={1.8} aria-hidden="true" />
                    <span>Need help?</span>
                  </a>
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}
    </dialog>
  );
}
