"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
} from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LanguageGate } from "./LanguageGate";
import { WhatsAppFab } from "./WhatsAppFab";
import { EASE_HIMALAYA } from "./MotionPrimitives";
import { formatTemplate } from "@/lib/i18n";
import { trackEvent } from "@/lib/tracker";
import type { PublicBookingStatus } from "@/lib/types";
import {
  formatDisplayDate,
  formatINR,
  normalizeWhatsappNumber,
} from "@/lib/utils";

const STATUS_STYLE: Record<PublicBookingStatus["booking_status"], string> = {
  pending_payment:
    "bg-[var(--urgency-bg)] text-[var(--urgency-ink)] border-[var(--urgency-border)]",
  pending_vendor_confirmation:
    "bg-[var(--surface-muted)] text-[var(--ink-secondary)] border-[var(--border-strong)]",
  confirmed:
    "bg-[var(--trust-soft)] text-[var(--trust-ink)] border-[var(--trust)]/30",
  completed:
    "bg-[var(--trust-soft)] text-[var(--trust-ink)] border-[var(--trust)]/30",
  cancelled: "bg-red-500/10 text-red-600 border-red-500/30",
};

export function TrackClient({
  initialCode,
  supportPhone,
  supportWhatsapp,
  brandName,
}: {
  initialCode: string;
  supportPhone: string;
  supportWhatsapp: string;
  brandName: string;
}) {
  const { lang, t } = useLanguage();
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<PublicBookingStatus | null>(null);
  const [refundReasonType, setRefundReasonType] = useState("Weather or government yatra halt");
  const [refundNote, setRefundNote] = useState("");
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundFeedback, setRefundFeedback] = useState<{ kind: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    trackEvent("track_viewed", { language: lang });
  }, [lang]);

  const statusLabel: Record<PublicBookingStatus["booking_status"], string> = {
    pending_payment: t.trackStatusPendingPay,
    pending_vendor_confirmation: t.trackStatusPendingVendor,
    confirmed: t.trackStatusConfirmed,
    completed: t.trackStatusCompleted,
    cancelled: t.trackStatusCancelled,
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setBooking(null);
    trackEvent("track_searched", { language: lang, meta: { booking_code: code.trim() } });
    try {
      const res = await fetch("/api/bookings/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_code: code.trim(),
          pilgrim_phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.errBookingCreate);
        return;
      }
      setBooking(data as PublicBookingStatus);
    } catch {
      setError(t.errNetwork);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefundRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!booking) return;
    const reasonText =
      refundReasonType === "Other"
        ? refundNote.trim()
        : refundNote.trim()
        ? `${refundReasonType} — ${refundNote.trim()}`
        : refundReasonType;
    if (reasonText.length < 5) {
      setRefundFeedback({
        kind: "err",
        msg: "Please briefly describe your refund reason.",
      });
      return;
    }
    setRefundBusy(true);
    setRefundFeedback(null);
    try {
      const res = await fetch("/api/bookings/refund-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_code: booking.booking_code,
          pilgrim_phone: phone.trim(),
          reason: reasonText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRefundFeedback({ kind: "err", msg: data.error || "Could not submit request." });
        return;
      }
      setBooking({
        ...booking,
        refund_request_status: "requested",
        refund_request_reason: data.refund_request_reason,
        refund_requested_at: data.refund_requested_at,
      });
      setRefundFeedback({ kind: "ok", msg: data.message });
      trackEvent("refund_requested", {
        language: lang,
        meta: { booking_code: booking.booking_code },
      });
    } catch {
      setRefundFeedback({
        kind: "err",
        msg: "Network error. Please call or WhatsApp our support directly.",
      });
    } finally {
      setRefundBusy(false);
    }
  }

  const telHref = `tel:${supportPhone.replace(/\s+/g, "")}`;
  const waHref = `https://wa.me/${normalizeWhatsappNumber(supportWhatsapp)}`;

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <a href="#track-main" className="skip-link">
        Skip to main content
      </a>
      <LanguageGate brandName={brandName} />
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-5">
          <Link
            href="/"
            className="inline-flex min-h-10 min-w-0 items-center gap-1.5 text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
            <span className="font-display truncate whitespace-nowrap text-[15px] sm:text-base">
              {brandName}
            </span>
          </Link>
          <LanguageSwitcher compact tone="light" />
        </div>
      </header>

      <main
        id="track-main"
        className="mx-auto max-w-2xl px-4 pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-5 sm:py-16"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_HIMALAYA }}
        >
          <p className="font-mono text-xs text-[var(--ink-muted)]">
            {t.eyebrowTrackLedger}
          </p>
          <h1 className="font-display mt-2 text-3xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-4xl">
            {t.trackTitle}
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">{t.trackSubtitle}</p>

          <search>
            <form
              onSubmit={handleSubmit}
              className="mt-8 space-y-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="track-code"
                  className="text-xs font-medium text-[var(--ink-secondary)]"
                >
                  {t.trackCodeLabel}
                </label>
                <input
                  id="track-code"
                  name="booking_code"
                  type="text"
                  required
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="KTB-2027-XXXXX"
                  className="h-12 rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3.5 font-mono text-base sm:text-sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="track-phone"
                  className="text-xs font-medium text-[var(--ink-secondary)]"
                >
                  {t.trackPhoneLabel}
                </label>
                <input
                  id="track-phone"
                  name="pilgrim_phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="h-12 rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3.5 font-mono text-base tabular-nums sm:text-sm"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <Search className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                <span>{loading ? t.trackChecking : t.trackSubmit}</span>
              </button>
            </form>
          </search>

          {booking && (
            <motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_HIMALAYA }}
              className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-[var(--ink-muted)]">
                    {t.payBookingIdLabel}
                  </p>
                  <p className="font-mono text-xl font-medium text-[var(--ink)]">
                    {booking.booking_code}
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs font-medium ${
                    STATUS_STYLE[booking.booking_status]
                  }`}
                >
                  {statusLabel[booking.booking_status]}
                </span>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-5 text-sm">
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">{t.trackGuestLabel}</dt>
                  <dd className="mt-0.5 font-medium">{booking.pilgrim_name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">
                    {t.trackPaxNightsLabel}
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs tabular-nums">
                    {booking.persons} / {booking.nights}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">
                    {t.trackCheckInLabel}
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs tabular-nums">
                    {formatDisplayDate(booking.check_in)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">
                    {t.trackCheckOutLabel}
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs tabular-nums">
                    {formatDisplayDate(booking.check_out)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">
                    {t.trackTotalLabel}
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm tabular-nums">
                    {formatINR(booking.total_amount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">
                    {t.trackPaidPaymentLabel}
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs tabular-nums">
                    {formatINR(booking.amount_paid)} ({booking.payment_status})
                  </dd>
                </div>
              </dl>

              {booking.vendor ? (
                <div className="mt-6 rounded-lg border border-[var(--trust)]/25 bg-[var(--trust-soft)] p-4">
                  <p className="flex items-center gap-2 text-xs font-medium text-[var(--trust-ink)]">
                    <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    {t.trackConfirmedCampTitle}
                  </p>
                  <p className="font-display mt-2 text-xl font-medium text-[var(--ink)]">
                    {booking.vendor.camp_name}
                  </p>
                  <p className="text-sm text-[var(--ink-secondary)]">
                    {t.trackOwnerLabel}: {booking.vendor.owner_name}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--ink-secondary)]">
                    <MapPin
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    {booking.vendor.location} (
                    {formatTemplate(t.distanceFromTemple, {
                      m: booking.vendor.distance_from_temple_m,
                    })}
                    )
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`tel:${booking.vendor.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink)] px-3 py-2 text-xs font-medium text-[var(--bg)]"
                    >
                      <Phone
                        className="h-3.5 w-3.5"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      {t.trackCallCamp}: {booking.vendor.phone}
                    </a>
                    <a
                      href={`https://wa.me/${normalizeWhatsappNumber(
                        booking.vendor.whatsapp
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--trust)] px-3 py-2 text-xs font-medium text-white"
                    >
                      <MessageCircle
                        className="h-3.5 w-3.5"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      {t.trackWaCamp}
                    </a>
                  </div>
                </div>
              ) : booking.booking_status === "cancelled" ? (
                <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                  <p className="font-medium">{t.trackRefundSummary}</p>
                  <p className="mt-1 font-mono text-xs tabular-nums">
                    {formatTemplate(t.trackRefundAmount, {
                      amount: formatINR(booking.refund_amount),
                    })}{" "}
                    {booking.actual_room_deduction > 0 &&
                      formatTemplate(t.trackActualRoomAdjusted, {
                        amount: formatINR(booking.actual_room_deduction),
                      })}
                  </p>
                  {booking.refund_reason && (
                    <p className="mt-1 text-xs">{booking.refund_reason}</p>
                  )}
                </div>
              ) : (
                <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--ink-secondary)]">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <p>{t.trackPendingNotice}</p>
                </div>
              )}

              {/* Direct Refund Request Section */}
              {booking.refund_request_status &&
              booking.refund_request_status !== "none" ? (
                <div className="mt-6 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] p-4 text-sm">
                  <p className="font-semibold text-[var(--ink)]">
                    Refund request:{" "}
                    <span className="capitalize text-[var(--accent)]">
                      {booking.refund_request_status}
                    </span>
                  </p>
                  {booking.refund_request_reason && (
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      Reason: {booking.refund_request_reason}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                    As per policy, approved refunds are transferred directly back to
                    your original payment mode (UPI / card / bank account).
                  </p>
                  {booking.refund_payout_ref && (
                    <p className="mt-1.5 font-mono text-xs text-[var(--trust-ink)] tabular-nums">
                      Transfer ref: {booking.refund_payout_ref}
                    </p>
                  )}
                </div>
              ) : booking.payment_status !== "pending" &&
                booking.payment_status !== "refunded" &&
                booking.booking_status !== "completed" ? (
                <form
                  onSubmit={handleRefundRequest}
                  className="mt-6 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink)]">
                      Need a refund?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      Submit a direct refund request here. As per our refund policy,
                      approved amounts are transferred back to your original payment
                      mode.
                    </p>
                  </div>
                  <label className="flex flex-col gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                    Reason
                    <select
                      value={refundReasonType}
                      onChange={(e) => setRefundReasonType(e.target.value)}
                      className="ktb-select box-border h-11 w-full appearance-none rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 text-base text-[var(--ink)] sm:text-sm"
                    >
                      <option value="Weather or government yatra halt">
                        Weather or government yatra halt
                      </option>
                      <option value="Tent not available / camp issue">
                        Tent not available / camp issue
                      </option>
                      <option value="Change of travel plans">
                        Change of travel plans
                      </option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                    Additional note (optional)
                    <textarea
                      rows={2}
                      value={refundNote}
                      onChange={(e) => setRefundNote(e.target.value)}
                      placeholder="Any details that help us review quickly..."
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-base text-[var(--ink)] sm:text-sm"
                    />
                  </label>
                  {refundFeedback && (
                    <p
                      role="status"
                      className={`text-xs font-medium ${
                        refundFeedback.kind === "ok"
                          ? "text-[var(--trust-ink)]"
                          : "text-red-700"
                      }`}
                    >
                      {refundFeedback.msg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={refundBusy}
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60 sm:w-auto"
                  >
                    {refundBusy ? "Submitting..." : "Request Refund"}
                  </button>
                </form>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-4">
                <a
                  href={telHref}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3.5 py-2 font-mono text-xs text-[var(--ink)]"
                >
                  <Phone className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  {t.trackSupportLabel}: {supportPhone}
                </a>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--trust)]/25 bg-[var(--trust-soft)] px-3.5 py-2 text-xs font-medium text-[var(--trust-ink)]"
                >
                  <MessageCircle
                    className="h-3.5 w-3.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  {t.whatsappUs}
                </a>
              </div>
            </motion.section>
          )}
        </motion.div>
      </main>

      {/* Sticky Mobile Call + WhatsApp Help Dock on /track */}
      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-2 border-t border-[var(--border)] bg-[var(--surface)]/95 px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-10px_28px_-16px_rgba(15,23,42,0.28)] backdrop-blur-md md:hidden">
        <a
          href={telHref}
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-3 text-xs font-medium text-[var(--bg)] active:scale-[0.98]"
        >
          <Phone className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
          <span>{t.callNow}</span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--trust)] px-3 text-xs font-medium text-white active:scale-[0.98]"
        >
          <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
          <span>{t.whatsappUs}</span>
        </a>
      </div>

      <WhatsAppFab
        supportWhatsapp={supportWhatsapp}
        brandName={brandName}
        message={
          booking
            ? `Namaste! Meri booking ${booking.booking_code} ke baare mein madad chahiye.`
            : undefined
        }
      />
    </div>
  );
}
