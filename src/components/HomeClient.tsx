"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  Mountain,
  Phone,
  ShieldCheck,
  Tent,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { formatTemplate } from "@/lib/i18n";
import type { PublicVendor, SiteSettings } from "@/lib/types";
import {
  addDaysIso,
  formatDisplayDate,
  formatINR,
  normalizeWhatsappNumber,
} from "@/lib/utils";

interface CreatedBooking {
  booking_code: string;
  pilgrim_name: string;
  check_in: string;
  check_out: string;
  nights: number;
  persons: number;
  total_amount: number;
  expected_upfront_amount: number;
  payment_method: "razorpay" | "upi_manual";
  razorpay_order_id: string | null;
  razorpay_key_id: string | null;
  hold_expires_at: string;
  upi: { upi_id: string; payee_name: string; uri: string } | null;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function HomeClient({
  settings,
  vendors,
  paymentModeEffective,
  defaultDate,
}: {
  settings: SiteSettings;
  vendors: PublicVendor[];
  paymentModeEffective: "razorpay" | "upi_manual";
  defaultDate: string;
}) {
  const { lang, t } = useLanguage();

  const [checkIn, setCheckIn] = useState(defaultDate);
  const [nights, setNights] = useState(1);
  const [persons, setPersons] = useState(2);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [regNumber, setRegNumber] = useState("");

  const [availLoading, setAvailLoading] = useState(true);
  const [minRemaining, setMinRemaining] = useState<number | null>(null);
  const [availError, setAvailError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [created, setCreated] = useState<CreatedBooking | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [utr, setUtr] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [payDoneCode, setPayDoneCode] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  const checkOut = useMemo(() => addDaysIso(checkIn, nights), [checkIn, nights]);
  const totalAmount = settings.rate_per_person_night * persons * nights;
  const upfrontAmount = Math.round(
    (totalAmount * settings.payment_percent_upfront) / 100
  );
  const waNumber = normalizeWhatsappNumber(settings.support_whatsapp);
  const telHref = `tel:${settings.support_phone.replace(/\s+/g, "")}`;
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Namaste! Mujhe ${settings.brand_name} tent booking ke baare mein jaankari chahiye.`
  )}`;

  const fetchAvailability = useCallback(async (ci: string, n: number) => {
    if (!ci) return;
    setAvailLoading(true);
    setAvailError(null);
    try {
      const res = await fetch(
        `/api/availability?checkIn=${encodeURIComponent(ci)}&nights=${n}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to check dates");
      setMinRemaining(Number(data.minRemaining));
    } catch {
      setAvailError("Unable to load live availability");
      setMinRemaining(null);
    } finally {
      setAvailLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAvailability(checkIn, nights);
  }, [checkIn, nights, fetchAvailability]);

  useEffect(() => {
    if (created?.upi?.uri) {
      QRCode.toDataURL(created.upi.uri, {
        width: 240,
        margin: 1,
        color: { dark: "#1e1b18", light: "#ffffff" },
      })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(null));
    } else {
      setQrDataUrl(null);
    }
  }, [created]);

  useEffect(() => {
    if (created && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [created]);

  async function handleBookingSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError("Please enter your full name.");
      nameInputRef.current?.focus();
      return;
    }
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.");
      phoneInputRef.current?.focus();
      return;
    }
    if (minRemaining !== null && minRemaining < persons) {
      setFormError(t.notAvailableErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pilgrim_name: fullName.trim(),
          pilgrim_phone: phone.trim(),
          pilgrim_whatsapp: whatsapp.trim(),
          registration_number: regNumber.trim(),
          preferred_language: lang,
          check_in: checkIn,
          nights,
          persons,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Unable to create booking.");
        if (res.status === 409) {
          fetchAvailability(checkIn, nights);
        }
        return;
      }
      setPayDoneCode(null);
      setPayError(null);
      setUtr("");
      setCreated(data as CreatedBooking);
      fetchAvailability(checkIn, nights);
    } catch {
      setFormError("Network error. Please try again or call us directly.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitUtr(e: React.FormEvent) {
    e.preventDefault();
    if (!created) return;
    if (utr.trim().length < 6) {
      setPayError("Please enter a valid UPI Transaction ID / UTR.");
      return;
    }
    setPayBusy(true);
    setPayError(null);
    try {
      const res = await fetch("/api/bookings/submit-utr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_code: created.booking_code,
          pilgrim_phone: phone.trim(),
          utr: utr.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error || "Could not submit UTR.");
        return;
      }
      setPayDoneCode(created.booking_code);
    } catch {
      setPayError("Network error. Please share screenshot on WhatsApp.");
    } finally {
      setPayBusy(false);
    }
  }

  async function handleRazorpayPay() {
    if (!created || !created.razorpay_order_id || !created.razorpay_key_id) return;
    setPayBusy(true);
    setPayError(null);
    try {
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "https://checkout.razorpay.com/v1/checkout.js";
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("Razorpay script failed to load"));
          document.body.appendChild(s);
        });
      }

      const rzp = new window.Razorpay!({
        key: created.razorpay_key_id,
        amount: created.expected_upfront_amount * 100,
        currency: "INR",
        name: settings.brand_name,
        description: `Tent booking ${created.booking_code}`,
        order_id: created.razorpay_order_id,
        prefill: {
          name: created.pilgrim_name,
          contact: phone.trim(),
        },
        theme: { color: "#b93815" },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/bookings/verify-razorpay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              booking_code: created.booking_code,
              ...resp,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setPayError(verifyData.error || "Payment verification failed.");
          } else {
            setPayDoneCode(created.booking_code);
          }
          setPayBusy(false);
        },
        modal: {
          ondismiss: () => setPayBusy(false),
        },
      });
      rzp.open();
    } catch {
      setPayError("Could not open Razorpay checkout. Please try again.");
      setPayBusy(false);
    }
  }

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#e4dbcc] bg-[#faf7f2]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#b93815] text-white">
              <Mountain className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-[#1e1b18] sm:text-base">
                {settings.brand_name}
              </span>
              <span className="hidden text-xs text-[#5b5349] sm:block">
                {t.brandSub}
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-5 text-sm font-medium text-[#4a433b] lg:flex"
          >
            <a href="#book" className="hover:text-[#b93815]">
              {t.navBook}
            </a>
            <a href="#camps" className="hover:text-[#b93815]">
              {t.navCamps}
            </a>
            <a href="#policy" className="hover:text-[#b93815]">
              {t.navPolicy}
            </a>
            <Link href="/track" className="hover:text-[#b93815]">
              {t.navTrack}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <a
              href={telHref}
              className="hidden items-center gap-1.5 rounded-full bg-[#1e1b18] px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3a342e] sm:inline-flex"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>{t.callNow}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#d9cebc] bg-white px-3 py-1 text-xs font-semibold text-[#165b3f]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.heroEyebrow}</span>
            </p>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#1e1b18] sm:text-5xl">
              {t.heroTitle}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4f473e] sm:text-lg">
              {t.heroSubtitle}
            </p>

            {/* Clear Price Anchor */}
            <div className="mt-6 inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl border border-[#e4dbcc] bg-white px-5 py-3.5 shadow-xs">
              <span className="text-3xl font-extrabold tracking-tight text-[#b93815]">
                {formatINR(settings.rate_per_person_night)}
              </span>
              <span className="text-sm font-semibold text-[#1e1b18]">
                {t.perPersonNight}
              </span>
              <span className="w-full text-xs text-[#5b5349]">
                {t.marketRateNote}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#book"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#b93815] px-6 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#972c0f]"
              >
                {t.ctaBookNow}
              </a>
              <Link
                href="/track"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#cfc5b4] bg-white px-5 py-3 text-sm font-semibold text-[#1e1b18] transition-colors hover:bg-[#f2ece2]"
              >
                {t.ctaCheckStatus}
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#b9decb] bg-[#ecf6f1] px-4 py-3 text-sm font-semibold text-[#165b3f] hover:bg-[#dff0e7]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{t.whatsappUs}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <figure className="overflow-hidden rounded-2xl border border-[#e4dbcc] bg-white shadow-sm">
              <img
                src="/images/camp-hero.jpg"
                alt="Alpine base camp tents pitched on stone terraces in a misty Himalayan valley near Kedarnath"
                className="aspect-[16/10] w-full object-cover"
              />
              {settings.show_sample_photo_notice && (
                <figcaption className="flex items-start gap-2 border-t border-[#e4dbcc] bg-[#f7f2e9] px-4 py-2.5 text-xs text-[#5b5349]">
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b93815]"
                    aria-hidden="true"
                  />
                  <span>{t.samplePhotoBadge}</span>
                </figcaption>
              )}
            </figure>
          </div>
        </div>
      </section>

      {/* Booking Form + Live Scarcity */}
      <section
        id="book"
        className="border-y border-[#e4dbcc] bg-[#f4eee4] py-12 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#e0d6c6] bg-white p-5 shadow-sm sm:p-7">
                <h2
                  id="booking-form-heading"
                  className="text-2xl font-bold tracking-tight text-[#1e1b18]"
                >
                  {t.bookHeading}
                </h2>
                <p className="mt-1 text-sm text-[#5b5349]">{t.bookSubtitle}</p>

                {/* Live Availability Banner */}
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                    availLoading
                      ? "border-[#e4dbcc] bg-[#faf7f2] text-[#5b5349]"
                      : minRemaining !== null && minRemaining <= 0
                      ? "border-red-200 bg-red-50 text-red-800"
                      : minRemaining !== null && minRemaining <= 10
                      ? "border-[#f3c3b5] bg-[#fff3ef] text-[#972c0f]"
                      : "border-[#b9decb] bg-[#ecf6f1] text-[#165b3f]"
                  }`}
                >
                  <Tent className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {availLoading
                      ? t.scarcityChecking
                      : availError
                      ? availError
                      : minRemaining !== null && minRemaining <= 0
                      ? t.scarcitySoldOut
                      : formatTemplate(t.scarcityLeft, {
                          count: minRemaining ?? 0,
                        })}
                  </span>
                </div>

                <form
                  onSubmit={handleBookingSubmit}
                  aria-labelledby="booking-form-heading"
                  className="mt-6 space-y-5"
                  noValidate
                >
                  <fieldset className="grid gap-4 sm:grid-cols-3">
                    <legend className="visually-hidden">Stay dates and guests</legend>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="check_in"
                        className="text-sm font-semibold text-[#1e1b18]"
                      >
                        {t.checkInLabel} <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="check_in"
                        name="check_in"
                        type="date"
                        required
                        min={defaultDate}
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        className="min-h-12 rounded-xl border border-[#cfc5b4] bg-white px-3 text-base text-[#1e1b18]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="nights"
                        className="text-sm font-semibold text-[#1e1b18]"
                      >
                        {t.nightsLabel} <span aria-hidden="true">*</span>
                      </label>
                      <select
                        id="nights"
                        name="nights"
                        value={nights}
                        onChange={(e) => setNights(Number(e.target.value))}
                        className="min-h-12 rounded-xl border border-[#cfc5b4] bg-white px-3 text-base text-[#1e1b18]"
                      >
                        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "Night" : "Nights"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="persons"
                        className="text-sm font-semibold text-[#1e1b18]"
                      >
                        {t.personsLabel} <span aria-hidden="true">*</span>
                      </label>
                      <select
                        id="persons"
                        name="persons"
                        value={persons}
                        onChange={(e) => setPersons(Number(e.target.value))}
                        className="min-h-12 rounded-xl border border-[#cfc5b4] bg-white px-3 text-base text-[#1e1b18]"
                      >
                        {Array.from({ length: 20 }, (_, i) => i + 1).map((p) => (
                          <option key={p} value={p}>
                            {p} {p === 1 ? "Person" : "Persons"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </fieldset>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="pilgrim_name"
                        className="text-sm font-semibold text-[#1e1b18]"
                      >
                        {t.fullNameLabel} <span aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={nameInputRef}
                        id="pilgrim_name"
                        name="pilgrim_name"
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder="e.g. Rajesh Kumar"
                        className="min-h-12 rounded-xl border border-[#cfc5b4] bg-white px-3.5 text-base text-[#1e1b18]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="pilgrim_phone"
                        className="text-sm font-semibold text-[#1e1b18]"
                      >
                        {t.phoneLabel} <span aria-hidden="true">*</span>
                      </label>
                      <input
                        ref={phoneInputRef}
                        id="pilgrim_phone"
                        name="pilgrim_phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        autoComplete="tel-national"
                        maxLength={13}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder="98XXXXXXXX"
                        className="min-h-12 rounded-xl border border-[#cfc5b4] bg-white px-3.5 text-base text-[#1e1b18]"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="pilgrim_whatsapp"
                        className="text-sm font-semibold text-[#1e1b18]"
                      >
                        {t.whatsappLabel}{" "}
                        <span className="font-normal text-[#5b5349]">
                          ({t.regOptional})
                        </span>
                      </label>
                      <input
                        id="pilgrim_whatsapp"
                        name="pilgrim_whatsapp"
                        type="tel"
                        inputMode="numeric"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        aria-describedby="wa-hint"
                        placeholder="Same as mobile"
                        className="min-h-12 rounded-xl border border-[#cfc5b4] bg-white px-3.5 text-base text-[#1e1b18]"
                      />
                      <span id="wa-hint" className="text-xs text-[#5b5349]">
                        {t.whatsappHint}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="reg_number"
                        className="text-sm font-semibold text-[#1e1b18]"
                      >
                        {t.regNumberLabel}{" "}
                        <span className="font-normal text-[#5b5349]">
                          ({t.regOptional})
                        </span>
                      </label>
                      <input
                        id="reg_number"
                        name="reg_number"
                        type="text"
                        autoCorrect="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        value={regNumber}
                        onChange={(e) => setRegNumber(e.target.value)}
                        placeholder="UK-2027-..."
                        className="min-h-12 rounded-xl border border-[#cfc5b4] bg-white px-3.5 text-base text-[#1e1b18]"
                      />
                      <a
                        href={settings.official_registration_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#165b3f] hover:underline"
                      >
                        <span>{t.officialRegLink}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Summary Strip */}
                  <div className="rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-4">
                    <div className="flex items-center justify-between text-sm text-[#4f473e]">
                      <span>
                        {formatINR(settings.rate_per_person_night)} × {persons}{" "}
                        × {nights}
                      </span>
                      <span className="font-semibold text-[#1e1b18]">
                        {formatDisplayDate(checkIn)} → {formatDisplayDate(checkOut)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between border-t border-[#e4dbcc] pt-2">
                      <span className="text-base font-bold text-[#1e1b18]">
                        {t.totalPayable}
                      </span>
                      <span className="text-2xl font-extrabold text-[#b93815]">
                        {formatINR(upfrontAmount)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5b5349]">
                      {formatTemplate(t.upfrontNote, {
                        pct: settings.payment_percent_upfront,
                      })}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex min-h-13 w-full items-center justify-center rounded-xl bg-[#b93815] px-6 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#972c0f] disabled:opacity-60"
                  >
                    {submitting
                      ? t.submittingBtn
                      : `${t.submitBookingBtn} • ${formatINR(upfrontAmount)}`}
                  </button>
                </form>
              </div>
            </div>

            {/* Right Sidebar: Trust + Inclusions */}
            <aside className="space-y-5 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#e0d6c6] bg-white shadow-sm">
                <img
                  src="/images/tent-interior.jpg"
                  alt="Clean alpine tent interior with neat mattresses, thick folded woollen blankets, and warm lantern"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-5">
                  <h3 className="text-lg font-bold text-[#1e1b18]">
                    {t.inclusionsTitle}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4f473e]">
                    {settings.inclusions_summary}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-[#e4dbcc] pt-3 text-xs font-medium text-[#4f473e]">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-[#b93815]" aria-hidden="true" />
                      {t.policyCheckInOut}: {settings.check_in_time} /{" "}
                      {settings.check_out_time}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e0d6c6] bg-white p-5 shadow-sm">
                <h3 className="text-base font-bold text-[#1e1b18]">
                  {t.trustTitle}
                </h3>
                <ul className="mt-4 space-y-3.5 text-sm">
                  <li className="flex gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#165b3f]" aria-hidden="true" />
                    <div>
                      <strong className="block text-[#1e1b18]">
                        {t.trust1Title}
                      </strong>
                      <span className="text-[#5b5349]">{t.trust1Desc}</span>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#165b3f]" aria-hidden="true" />
                    <div>
                      <strong className="block text-[#1e1b18]">
                        {t.trust2Title}
                      </strong>
                      <span className="text-[#5b5349]">{t.trust2Desc}</span>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#165b3f]" aria-hidden="true" />
                    <div>
                      <strong className="block text-[#1e1b18]">
                        {t.trust3Title}
                      </strong>
                      <span className="text-[#5b5349]">{t.trust3Desc}</span>
                    </div>
                  </li>
                </ul>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-[#e4dbcc] pt-4">
                  <a
                    href={telHref}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1e1b18] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3a342e]"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    {settings.support_phone}
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Partner Camps */}
      <section id="camps" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-[#1e1b18] sm:text-3xl">
          {t.campsTitle}
        </h2>
        <p className="mt-1 text-sm text-[#5b5349] sm:text-base">
          {t.campsSubtitle}
        </p>

        {vendors.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#e4dbcc] bg-white p-6 text-sm text-[#5b5349]">
            Partner camps are being finalized for the 2027 Kedarnath season. Please call{" "}
            <a href={telHref} className="font-semibold text-[#b93815] underline">
              {settings.support_phone}
            </a>{" "}
            for updates.
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {vendors.map((v) => (
              <article
                key={v.id}
                className="overflow-hidden rounded-2xl border border-[#e4dbcc] bg-white shadow-xs"
              >
                <img
                  src={v.photo_urls[0] || "/images/camp-hero.jpg"}
                  alt={v.camp_name}
                  className="aspect-[16/9] w-full object-cover"
                />
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-[#1e1b18]">
                        {v.camp_name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5b5349]">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {v.location}
                      </p>
                    </div>
                    {v.is_sample && (
                      <span className="rounded-full border border-[#e4dbcc] bg-[#faf7f2] px-2.5 py-1 text-xs font-medium text-[#5b5349]">
                        Sample listing
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold text-[#165b3f]">
                    <span className="rounded-full bg-[#ecf6f1] px-3 py-1">
                      {formatTemplate(t.distanceFromTemple, {
                        m: v.distance_from_temple_m,
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#faf7f2] px-3 py-1 text-[#1e1b18]">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatTemplate(t.capacityLabel, {
                        n: v.capacity_per_night,
                      })}
                    </span>
                  </div>

                  <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#4f473e]">
                    {v.inclusions.map((inc) => (
                      <li key={inc} className="inline-flex items-center gap-1">
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#165b3f]"
                          aria-hidden="true"
                        />
                        {inc}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Refund & Trust Policy */}
      <section
        id="policy"
        className="border-t border-[#e4dbcc] bg-white py-14"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-[#1e1b18] sm:text-3xl">
            {t.policyTitle}
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#4f473e] sm:text-base">
            {settings.refund_policy_summary}
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-5">
              <h3 className="text-sm font-bold text-[#1e1b18]">
                Weather / Government Order
              </h3>
              <p className="mt-1.5 text-sm text-[#4f473e]">
                {t.policyNoticeWeather}
              </p>
            </div>
            <div className="rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-5">
              <h3 className="text-sm font-bold text-[#1e1b18]">
                Tent Unavailable (Our Side)
              </h3>
              <p className="mt-1.5 text-sm text-[#4f473e]">
                {t.policyNoticeNoTent}
              </p>
            </div>
            <div className="rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-5">
              <h3 className="text-sm font-bold text-[#1e1b18]">
                Official Portal Notice
              </h3>
              <p className="mt-1.5 text-sm text-[#4f473e]">
                {t.policyNoticeOfficial}
              </p>
              <a
                href={settings.official_registration_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#165b3f] hover:underline"
              >
                {t.officialRegLink}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#e4dbcc] bg-[#f2ece2] py-8">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 text-sm text-[#4f473e] sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-bold text-[#1e1b18]">{settings.brand_name}</p>
            <p className="mt-0.5 text-xs">{t.footerDisclaimer}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <a href={telHref} className="hover:text-[#b93815]">
              {settings.support_phone}
            </a>
            <span>{settings.instagram_handle}</span>
            <Link href="/track" className="hover:text-[#b93815]">
              {t.navTrack}
            </Link>
            <Link href="/admin" className="hover:text-[#b93815]">
              {t.adminLink}
            </Link>
          </div>
        </div>
      </footer>

      {/* Sticky Mobile Call + WhatsApp Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-[#e4dbcc] bg-white/95 p-3 backdrop-blur-sm md:hidden">
        <a
          href={telHref}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1e1b18] px-4 text-sm font-bold text-white"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span>{t.callNow}</span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#165b3f] px-4 text-sm font-bold text-white"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>{t.whatsappUs}</span>
        </a>
      </div>

      {/* Native Modal Payment Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="pay-dialog-title"
        onClose={() => setCreated(null)}
        className="m-auto w-[min(94vw,460px)] rounded-2xl border border-[#e4dbcc] bg-white p-0 text-[#1e1b18] shadow-xl"
      >
        {created && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 id="pay-dialog-title" className="text-xl font-bold">
                  {payDoneCode ? "Booking Request Submitted" : t.payTitle}
                </h1>
                <p className="mt-0.5 text-sm font-semibold text-[#b93815]">
                  ID: {created.booking_code} •{" "}
                  {formatINR(created.expected_upfront_amount)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close payment dialog"
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg p-1.5 text-[#5b5349] hover:bg-[#f2ece2]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {payDoneCode ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-[#b9decb] bg-[#ecf6f1] p-4 text-sm text-[#165b3f]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p>{t.paySuccessPending}</p>
                </div>
                <p className="text-xs text-[#5b5349]">
                  Save your Booking ID:{" "}
                  <strong className="text-[#1e1b18]">{payDoneCode}</strong>
                </p>
                <div className="flex flex-col gap-2.5">
                  <Link
                    href={`/track?code=${encodeURIComponent(payDoneCode)}`}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#b93815] px-4 text-sm font-bold text-white"
                  >
                    {t.ctaCheckStatus}
                  </Link>
                  <a
                    href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                      `Namaste! Maine Kedarnath tent booking request (${payDoneCode}) bheji hai. Kripya confirm kar dein.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#165b3f] px-4 text-sm font-bold text-white"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Message on WhatsApp
                  </a>
                </div>
              </div>
            ) : created.payment_method === "razorpay" ||
              paymentModeEffective === "razorpay" ? (
              <div className="mt-5 space-y-4">
                <p className="text-sm text-[#4f473e]">
                  Pay securely using UPI, Cards, or Netbanking via Razorpay. Your
                  seats are held for 30 minutes.
                </p>
                {payError && (
                  <p role="alert" className="text-sm font-medium text-red-700">
                    {payError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={payBusy}
                  onClick={handleRazorpayPay}
                  className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#b93815] px-4 text-base font-bold text-white hover:bg-[#972c0f] disabled:opacity-60"
                >
                  {payBusy
                    ? "Opening Razorpay…"
                    : `${t.payRazorpayBtn} • ${formatINR(
                        created.expected_upfront_amount
                      )}`}
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-[#4f473e]">{t.payInstructionUpi}</p>
                {qrDataUrl && (
                  <div className="flex flex-col items-center rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-4">
                    <img
                      src={qrDataUrl}
                      alt={t.payScanQr}
                      width={200}
                      height={200}
                      className="rounded-lg bg-white p-1"
                    />
                    <p className="mt-2 text-xs font-semibold text-[#1e1b18]">
                      UPI ID: {created.upi?.upi_id}
                    </p>
                    {created.upi?.uri && (
                      <a
                        href={created.upi.uri}
                        className="mt-2 inline-flex rounded-lg bg-[#165b3f] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Open UPI App
                      </a>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmitUtr} className="space-y-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="utr-input"
                      className="text-sm font-semibold text-[#1e1b18]"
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
                      onChange={(e) => {
                        setUtr(e.target.value);
                        if (payError) setPayError(null);
                      }}
                      placeholder="e.g. 436123456789"
                      className="min-h-12 rounded-xl border border-[#cfc5b4] px-3.5 text-base"
                    />
                  </div>
                  {payError && (
                    <p role="alert" className="text-sm font-medium text-red-700">
                      {payError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={payBusy}
                    className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#b93815] px-4 text-sm font-bold text-white hover:bg-[#972c0f] disabled:opacity-60"
                  >
                    {payBusy ? "Submitting…" : t.payUtrBtn}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
