"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LanguageGate } from "./LanguageGate";
import { WhatsAppFab } from "./WhatsAppFab";
import { PaymentModal, type PaymentBookingSummary } from "./PaymentModal";
import {
  EASE_HIMALAYA,
  HairlineRule,
  HeroParallaxBackdrop,
  Reveal,
} from "./MotionPrimitives";
import {
  DEFAULT_INCLUSIONS_EN,
  DEFAULT_REFUND_EN,
  formatTemplate,
  translateInclusion,
} from "@/lib/i18n";
import { HOME_FAQS } from "@/lib/faqs";
import type { PublicTentType, PublicVendor, SiteSettings } from "@/lib/types";
import {
  addDaysIso,
  formatDisplayDate,
  formatINR,
  normalizeWhatsappNumber,
  todayIsoIST,
  validateIndianPhone,
  validatePilgrimName,
  validateRegistrationNumber,
} from "@/lib/utils";
import { captureLead, getFingerprintId, trackEvent } from "@/lib/tracker";

type CreatedBooking = PaymentBookingSummary;

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function MountainMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M2 19L9.5 6.5L13.5 13L16.5 9L22 19H2Z" />
      <path d="M7.5 10L9.5 11.5L11.5 9.5" />
    </svg>
  );
}

export function HomeClient({
  settings,
  vendors,
  tentTypes = [],
  paymentModeEffective,
  defaultDate,
}: {
  settings: SiteSettings;
  vendors: PublicVendor[];
  tentTypes?: PublicTentType[];
  paymentModeEffective: "razorpay" | "upi_manual";
  defaultDate: string;
}) {
  const { lang, t } = useLanguage();

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedTentTypeId, setSelectedTentTypeId] = useState<string>(
    tentTypes[0]?.id ?? ""
  );
  const [checkIn, setCheckIn] = useState(defaultDate);
  const [nights, setNights] = useState(1);
  const [persons, setPersons] = useState(2);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [sameAsPhoneForWa, setSameAsPhoneForWa] = useState(true);
  const [whatsapp, setWhatsapp] = useState("");
  const [regNumber, setRegNumber] = useState("");

  const [availLoading, setAvailLoading] = useState(true);
  const [minRemaining, setMinRemaining] = useState<number | null>(null);
  const [totalCapacity, setTotalCapacity] = useState<number>(0);
  const [availError, setAvailError] = useState<string | null>(null);
  const lastCapturedPhoneRef = useRef<string>("");
  const viewTrackedRef = useRef(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [created, setCreated] = useState<CreatedBooking | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [utr, setUtr] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [payDoneCode, setPayDoneCode] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const activeTentType = useMemo(
    () => tentTypes.find((tt) => tt.id === selectedTentTypeId) ?? tentTypes[0] ?? null,
    [tentTypes, selectedTentTypeId]
  );
  const effectiveRate = activeTentType
    ? activeTentType.customer_price
    : settings.rate_per_person_night;

  const checkOut = useMemo(() => addDaysIso(checkIn, nights), [checkIn, nights]);
  const gstPercent = settings.gst_percent ?? 18;
  const subtotalAmount = effectiveRate * persons * nights;
  const gstAmount = Math.round((subtotalAmount * gstPercent) / 100);
  const totalAmount = subtotalAmount + gstAmount;
  const upfrontAmount = Math.round(
    (totalAmount * settings.payment_percent_upfront) / 100
  );
  const waNumber = normalizeWhatsappNumber(settings.support_whatsapp);
  const telHref = `tel:${settings.support_phone.replace(/\s+/g, "")}`;
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Namaste! Mujhe ${settings.brand_name} tent booking ke baare mein jaankari chahiye.`
  )}`;

  const fetchAvailability = useCallback(
    async (ci: string, n: number, ttId?: string) => {
      if (!ci) return;
      setAvailLoading(true);
      setAvailError(null);
      try {
        const qs = new URLSearchParams({ checkIn: ci, nights: String(n) });
        if (ttId) qs.set("tentTypeId", ttId);
        const res = await fetch(`/api/availability?${qs.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Unable to check dates");
        setMinRemaining(Number(data.minRemaining));
        setTotalCapacity(Number(data.totalCapacity ?? 0));
      } catch {
        setAvailError("Unable to load live availability");
        setMinRemaining(null);
      } finally {
        setAvailLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchAvailability(checkIn, nights, activeTentType?.id);
  }, [checkIn, nights, activeTentType?.id, fetchAvailability]);

  // Track initial page view once
  useEffect(() => {
    if (viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    trackEvent("page_view", { language: lang });
  }, [lang]);

  // Auto-capture abandoned-booking lead as soon as a valid 10-digit Indian phone is typed
  useEffect(() => {
    const clean = phone.replace(/\D/g, "");
    if (!validateIndianPhone(clean).valid) return;

    const timer = window.setTimeout(() => {
      if (lastCapturedPhoneRef.current !== clean) {
        lastCapturedPhoneRef.current = clean;
        trackEvent("phone_captured", {
          language: lang,
          meta: { persons, nights, check_in: checkIn },
        });
      }
      captureLead({
        phone: clean,
        whatsapp: whatsapp.trim(),
        name: fullName.trim(),
        preferred_language: lang,
        check_in: checkIn,
        nights,
        persons,
        estimated_amount: settings.rate_per_person_night * persons * nights +
                                Math.round(
                                  (settings.rate_per_person_night *
                                    persons *
                                    nights *
                                    gstPercent) /
                                    100
                                ),
        last_step: "entered_phone",
      });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [
    phone,
    whatsapp,
    fullName,
    lang,
    checkIn,
    nights,
    persons,
    settings.rate_per_person_night,
  ]);

  useEffect(() => {
    if (created?.upi?.uri) {
      QRCode.toDataURL(created.upi.uri, {
        width: 240,
        margin: 1,
        color: { dark: "#0f172a", light: "#ffffff" },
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
    const errors: Record<string, string> = {};

    const today = todayIsoIST();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || checkIn < today) {
      errors.check_in = "Please choose today or a future check-in date.";
    } else if (checkIn > addDaysIso(today, 365)) {
      errors.check_in = "Please choose a check-in date within the next 12 months.";
    }

    if (!Number.isInteger(nights) || nights < 1 || nights > 14) {
      errors.nights = "Select between 1 and 14 nights.";
    }
    if (!Number.isInteger(persons) || persons < 1 || persons > 20) {
      errors.persons = "Select between 1 and 20 persons.";
    }

    const nameCheck = validatePilgrimName(fullName);
    if (!nameCheck.valid) {
      errors.pilgrim_name = nameCheck.error || t.errFullName;
    }

    const phoneCheck = validateIndianPhone(phone);
    if (!phoneCheck.valid) {
      errors.pilgrim_phone = phoneCheck.error || t.errPhone;
    }

    if (!sameAsPhoneForWa && whatsapp.trim() !== "") {
      const waCheck = validateIndianPhone(whatsapp);
      if (!waCheck.valid) {
        errors.pilgrim_whatsapp = waCheck.error || "Enter a valid active WhatsApp number.";
      }
    }

    const regCheck = validateRegistrationNumber(regNumber);
    if (!regCheck.valid) {
      errors.registration_number = regCheck.error || "Enter a valid registration number.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      const firstKey = Object.keys(errors)[0];
      setFormError(errors[firstKey]);
      if (firstKey === "pilgrim_name") nameInputRef.current?.focus();
      if (firstKey === "pilgrim_phone") phoneInputRef.current?.focus();
      return;
    }

    if (minRemaining !== null && minRemaining < persons) {
      setFormError(t.notAvailableErr);
      return;
    }

    setSubmitting(true);
    try {
      const fpId = await getFingerprintId().catch(() => null);
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pilgrim_name: fullName.trim(),
          pilgrim_phone: phoneCheck.normalized,
          pilgrim_whatsapp: sameAsPhoneForWa
            ? phoneCheck.normalized
            : whatsapp.trim()
            ? validateIndianPhone(whatsapp).normalized
            : "",
          registration_number: regNumber.trim(),
          preferred_language: lang,
          check_in: checkIn,
          nights,
          persons,
          tent_type_id: activeTentType?.id ?? null,
          fingerprint_id: fpId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.field) {
          setFieldErrors({ [String(data.field)]: String(data.error) });
        }
        setFormError(data.error || t.errBookingCreate);
        if (res.status === 409) {
          fetchAvailability(checkIn, nights, activeTentType?.id);
        }
        return;
      }
      setPayDoneCode(null);
      setPayError(null);
      setUtr("");
      setCreated(data as CreatedBooking);
      trackEvent("booking_submitted", {
        language: lang,
        meta: {
          booking_code: String(data.booking_code),
          persons,
          nights,
          amount: Number(data.expected_upfront_amount),
        },
      });
      trackEvent("payment_opened", {
        language: lang,
        meta: { method: String(data.payment_method) },
      });
      fetchAvailability(checkIn, nights, activeTentType?.id);
    } catch {
      trackEvent("booking_failed", { language: lang, meta: { reason: "network" } });
      setFormError(t.errNetwork);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitUtr(e: React.FormEvent) {
    e.preventDefault();
    if (!created) return;
    if (utr.trim().length < 6) {
      setPayError(t.errUtr);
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
      trackEvent("utr_submitted", {
        language: lang,
        meta: { booking_code: created.booking_code },
      });
      captureLead({
        phone: phone.trim(),
        name: fullName.trim(),
        preferred_language: lang,
        check_in: checkIn,
        nights,
        persons,
        estimated_amount: created.expected_upfront_amount,
        last_step: "submitted_utr",
      });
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
        theme: { color: "#c2410c" },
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
            trackEvent("razorpay_paid", {
              language: lang,
              meta: { booking_code: created.booking_code },
            });
            captureLead({
              phone: phone.trim(),
              name: fullName.trim(),
              preferred_language: lang,
              check_in: checkIn,
              nights,
              persons,
              estimated_amount: created.expected_upfront_amount,
              last_step: "paid_razorpay",
            });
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

  const headlineClean = t.heroTitle.replace(/[.।]+$/, "");
  const displayInclusions =
    settings.inclusions_summary.trim() === DEFAULT_INCLUSIONS_EN
      ? t.inclusionsBody
      : settings.inclusions_summary;
  const displayRefundPolicy =
    settings.refund_policy_summary.trim() === DEFAULT_REFUND_EN
      ? t.refundPolicyBody
      : settings.refund_policy_summary;

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <LanguageGate brandName={settings.brand_name} />
      {/* Transparent-to-Paper Sticky Header (single-line mobile app bar) */}
      <header
        className={`fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors duration-300 ${
          scrolled || mobileMenuOpen
            ? "border-b border-[var(--border)] bg-[var(--bg)]/95 text-[var(--ink)] backdrop-blur-md"
            : "border-b border-white/10 bg-transparent text-white"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:h-16 sm:gap-4 sm:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <MountainMark
              className={`h-4 w-4 shrink-0 transition-colors duration-300 sm:h-5 sm:w-5 ${
                scrolled || mobileMenuOpen ? "text-[var(--accent)]" : "text-white"
              }`}
            />
            <span className="font-display whitespace-nowrap text-[15px] font-medium tracking-[-0.01em] sm:text-xl">
              <span className="sm:hidden">Kedarnath Tent</span>
              <span className="hidden sm:inline">{settings.brand_name}</span>
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className={`hidden items-center gap-7 text-sm font-medium lg:flex ${
              scrolled ? "text-[var(--ink-secondary)]" : "text-white/85"
            }`}
          >
            <a
              href="#book"
              className={`transition-colors duration-200 ${
                scrolled ? "hover:text-[var(--ink)]" : "hover:text-white"
              }`}
            >
              {t.navBook}
            </a>
            <a
              href="#camps"
              className={`transition-colors duration-200 ${
                scrolled ? "hover:text-[var(--ink)]" : "hover:text-white"
              }`}
            >
              {t.navCamps}
            </a>
            <a
              href="#policy"
              className={`transition-colors duration-200 ${
                scrolled ? "hover:text-[var(--ink)]" : "hover:text-white"
              }`}
            >
              {t.navPolicy}
            </a>
            <Link
              href="/track"
              className={`transition-colors duration-200 ${
                scrolled ? "hover:text-[var(--ink)]" : "hover:text-white"
              }`}
            >
              {t.navTrack}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <LanguageSwitcher compact tone={scrolled || mobileMenuOpen ? "light" : "dark"} />
            <a
              href={telHref}
              className={`hidden items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium tracking-wide transition-colors duration-200 sm:inline-flex ${
                scrolled
                  ? "bg-[var(--ink)] text-[var(--bg)] hover:opacity-90"
                  : "bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
              }`}
            >
              <Phone className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              <span className="font-mono tabular-nums">{settings.support_phone}</span>
            </a>
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors lg:hidden ${
                scrolled || mobileMenuOpen
                  ? "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
                  : "border-white/25 bg-black/25 text-white backdrop-blur-sm"
              }`}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Native Slide-Down Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EASE_HIMALAYA }}
              className="overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] lg:hidden"
            >
              <div className="divide-y divide-[var(--border)] px-4 py-2">
                <a
                  href="#booking-card"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-12 items-center justify-between text-sm font-medium text-[var(--accent)]"
                >
                  <span>{t.navBook}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                </a>
                <a
                  href="#camps"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-12 items-center justify-between text-sm font-medium text-[var(--ink)]"
                >
                  <span>{t.navCamps}</span>
                  <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.6} aria-hidden="true" />
                </a>
                <a
                  href="#policy"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-12 items-center justify-between text-sm font-medium text-[var(--ink)]"
                >
                  <span>{t.navPolicy}</span>
                  <ArrowRight className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.6} aria-hidden="true" />
                </a>
                <Link
                  href="/track"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-12 items-center justify-between text-sm font-medium text-[var(--ink)]"
                >
                  <span>{t.navTrack}</span>
                  <ArrowUpRight className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.6} aria-hidden="true" />
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
      {/* Full-Bleed Scene Hero with ABOVE-THE-FOLD Booking Form */}
      <section
        id="book"
        className="relative flex min-h-[100svh] items-center overflow-hidden bg-[var(--band)] pb-12 pt-[calc(5.25rem+env(safe-area-inset-top))] text-white sm:pb-14 sm:pt-24 lg:pb-16 lg:pt-24"
      >
        <HeroParallaxBackdrop
          src="/images/camp-hero.jpg"
          alt="Alpine base camp tents pitched on stone terraces in the misty Kedarnath valley"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-8">
          <div className="grid items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: Calm Editorial Headline + Transparent Rate */}
            <div className="lg:col-span-6">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.05, ease: EASE_HIMALAYA }}
                className="font-mono text-[10.5px] leading-snug tracking-[0.03em] text-white/75 tabular-nums sm:text-xs sm:tracking-[0.06em]"
              >
                {t.elevationLine}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.12, ease: EASE_HIMALAYA }}
                className="font-display mt-3 text-[clamp(2rem,8.5vw,3.85rem)] font-medium leading-[1.06] tracking-[-0.025em] text-white sm:mt-4"
              >
                {headlineClean}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.22, ease: EASE_HIMALAYA }}
                className="mt-3 max-w-lg text-sm leading-relaxed text-white/85 sm:mt-4 sm:text-base"
              >
                {t.heroSubtitle}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3, ease: EASE_HIMALAYA }}
                className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-white/20 pt-4 sm:mt-6 sm:justify-start sm:gap-x-8 sm:pt-5"
              >
                <div>
                  <p className="font-mono text-[11px] text-white/70">
                    {t.perPersonNight}
                  </p>
                  <p className="font-display mt-0.5 text-3xl font-medium tracking-[-0.02em] text-white tabular-nums sm:text-4xl">
                    {formatINR(settings.rate_per_person_night)}
                  </p>
                  <p className="mt-0.5 text-xs text-white/70">
                    {t.marketRateNote}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <a
                    href="#booking-card"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white shadow-lg transition-colors active:scale-[0.98] lg:hidden"
                  >
                    <span>{t.navBook}</span>
                    <ArrowRight className="h-4 w-4 rotate-90" strokeWidth={1.8} aria-hidden="true" />
                  </a>
                  <Link
                    href="/track"
                    className="hidden min-h-11 items-center gap-1.5 border-b border-white/45 pb-1 text-sm font-medium text-white/92 transition-colors duration-200 hover:border-white hover:text-white lg:inline-flex"
                  >
                    <span>{t.ctaCheckStatus}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  </Link>
                </div>
              </motion.div>

              {settings.show_sample_photo_notice && (
                <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-snug text-white/62 sm:mt-5">
                  <AlertCircle
                    className="mt-0.5 h-3 w-3 shrink-0"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <span>{t.samplePhotoBadge}</span>
                </p>
              )}
            </div>

            {/* Right: Instant Above-the-Fold Booking Card */}
            <motion.div
              id="booking-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.68, delay: 0.24, ease: EASE_HIMALAYA }}
              className="scroll-mt-20 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-[var(--ink)] shadow-[0_28px_72px_-24px_rgba(0,0,0,0.55)] sm:rounded-xl sm:p-6 lg:col-span-6"
            >
              <div className="border-b border-[var(--border)] pb-3.5">
                <h2
                  id="booking-form-heading"
                  className="font-display text-xl font-semibold tracking-[-0.015em] text-[var(--ink)] sm:text-2xl"
                >
                  {t.bookHeading}
                </h2>

                {/* Editorial Real-Time Availability Line (No tinted alert box) */}
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-3 border-l-2 pl-3 py-0.5 ${
                    availLoading
                      ? "border-[var(--border-strong)] text-[var(--ink-muted)]"
                      : minRemaining !== null && minRemaining <= 0
                      ? "border-red-700 text-red-800"
                      : "border-[var(--accent)] text-[var(--ink)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2 text-xs font-semibold sm:text-[13px]">
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          availLoading
                            ? "bg-[var(--ink-muted)]"
                            : minRemaining !== null && minRemaining <= 0
                            ? "bg-red-700"
                            : "bg-[var(--accent)]"
                        }`}
                      />
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={availLoading ? "loading" : String(minRemaining)}
                          initial={{ opacity: 0, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -3 }}
                          transition={{ duration: 0.2, ease: EASE_HIMALAYA }}
                          className={`tabular-nums ${
                            minRemaining !== null && minRemaining <= 12 && minRemaining > 0
                              ? "text-[var(--accent)]"
                              : ""
                          }`}
                        >
                          {availLoading
                            ? t.scarcityChecking
                            : availError
                            ? availError
                            : minRemaining !== null && minRemaining <= 0
                            ? t.scarcitySoldOut
                            : formatTemplate(t.scarcityLeft, {
                                count: minRemaining ?? 0,
                              })}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                    {!availLoading && totalCapacity > 0 && minRemaining !== null && (
                      <span className="shrink-0 font-mono text-[11px] font-medium text-[var(--ink-muted)] tabular-nums">
                        {minRemaining}/{totalCapacity}
                      </span>
                    )}
                  </div>
                  {!availLoading && totalCapacity > 0 && minRemaining !== null && (
                    <div className="mt-2 h-[2px] w-full overflow-hidden bg-[var(--border)]">
                      <div
                        style={{
                          width: `${Math.max(
                            4,
                            Math.min(
                              100,
                              Math.round(
                                ((totalCapacity - minRemaining) / totalCapacity) *
                                  100
                              )
                            )
                          )}%`,
                        }}
                        className="h-full bg-[var(--accent)] transition-all duration-500"
                      />
                    </div>
                  )}
                </div>
              </div>

              <form
                onSubmit={handleBookingSubmit}
                aria-labelledby="booking-form-heading"
                className="mt-4 space-y-3.5"
                noValidate
              >
                {tentTypes.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="tent_type_id"
                      className="text-[11px] font-medium leading-tight text-[var(--ink-secondary)]"
                    >
                      Camp &amp; tent type *
                    </label>
                    <div className="relative overflow-hidden rounded-lg focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]">
                      <select
                        id="tent_type_id"
                        name="tent_type_id"
                        value={activeTentType?.id ?? ""}
                        onChange={(e) => {
                          setSelectedTentTypeId(e.target.value);
                          setFormError(null);
                        }}
                        className="ktb-select box-border h-12 w-full appearance-none rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] pl-3 pr-8 text-base text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] focus-visible:outline-none sm:h-11 sm:text-sm"
                      >
                        {tentTypes.map((tt) => (
                          <option key={tt.id} value={tt.id}>
                            {tt.camp_name} — {tt.name} ({formatINR(tt.customer_price)}/night)
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                )}

                <fieldset className="grid items-end gap-3 sm:grid-cols-3">
                  <legend className="visually-hidden">Stay dates and guests</legend>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="check_in"
                      className="text-[11px] font-medium leading-tight text-[var(--ink-secondary)]"
                    >
                      {t.checkInLabel} *
                    </label>
                    <input
                      id="check_in"
                      name="check_in"
                      type="date"
                      required
                      min={defaultDate}
                      value={checkIn}
                      onChange={(e) => {
                        setCheckIn(e.target.value);
                        trackEvent("date_changed", {
                          language: lang,
                          meta: { check_in: e.target.value },
                        });
                      }}
                      className="box-border h-12 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-2.5 font-mono text-base leading-normal text-[var(--ink)] tabular-nums transition-colors duration-200 hover:border-[var(--accent)] sm:h-11 sm:text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="nights"
                      className="text-[11px] font-medium leading-tight text-[var(--ink-secondary)]"
                    >
                      {t.nightsLabel} *
                    </label>
                    <div className="relative overflow-hidden rounded-lg focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]">
                      <select
                        id="nights"
                        name="nights"
                        value={nights}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setNights(val);
                          trackEvent("nights_changed", {
                            language: lang,
                            meta: { nights: val },
                          });
                        }}
                        className="ktb-select box-border h-12 w-full appearance-none rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] pl-2.5 pr-8 text-base text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] focus-visible:outline-none sm:h-11 sm:text-sm"
                      >
                        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? t.nightSingular : t.nightPlural}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="persons"
                      className="text-[11px] font-medium leading-tight text-[var(--ink-secondary)]"
                    >
                      {t.personsLabel} *
                    </label>
                    <div className="relative overflow-hidden rounded-lg focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]">
                      <select
                        id="persons"
                        name="persons"
                        value={persons}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setPersons(val);
                          trackEvent("persons_changed", {
                            language: lang,
                            meta: { persons: val },
                          });
                        }}
                        className="ktb-select box-border h-12 w-full appearance-none rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] pl-2.5 pr-8 text-base text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] focus-visible:outline-none sm:h-11 sm:text-sm"
                      >
                        {Array.from({ length: 20 }, (_, i) => i + 1).map((p) => (
                          <option key={p} value={p}>
                            {p} {p === 1 ? t.personSingular : t.personPlural}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </fieldset>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="pilgrim_name"
                      className="text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      {t.fullNameLabel} *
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
                        if (fieldErrors.pilgrim_name) {
                          setFieldErrors((prev) => ({ ...prev, pilgrim_name: "" }));
                        }
                      }}
                      onBlur={() => {
                        if (fullName.trim().length >= 2) {
                          trackEvent("name_entered", { language: lang });
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.pilgrim_name)}
                      aria-describedby={
                        fieldErrors.pilgrim_name ? "err-pilgrim-name" : undefined
                      }
                      placeholder="Rajesh Kumar"
                      className={`h-12 rounded-lg border bg-[var(--input-bg)] px-3 text-base text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors duration-200 hover:border-[var(--accent)] sm:h-11 sm:text-sm ${
                        fieldErrors.pilgrim_name
                          ? "border-red-600"
                          : "border-[var(--border-strong)]"
                      }`}
                    />
                    {fieldErrors.pilgrim_name && (
                      <p
                        id="err-pilgrim-name"
                        role="alert"
                        className="text-[11px] font-medium text-red-700"
                      >
                        {fieldErrors.pilgrim_name}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="pilgrim_phone"
                      className="text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      {t.phoneLabel} *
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
                        if (fieldErrors.pilgrim_phone) {
                          setFieldErrors((prev) => ({ ...prev, pilgrim_phone: "" }));
                        }
                      }}
                      onBlur={() => {
                        const check = validateIndianPhone(phone);
                        if (check.valid) {
                          captureLead({
                            phone: check.normalized,
                            whatsapp: sameAsPhoneForWa
                              ? check.normalized
                              : whatsapp.trim(),
                            name: fullName.trim(),
                            preferred_language: lang,
                            check_in: checkIn,
                            nights,
                            persons,
                            estimated_amount:
                              settings.rate_per_person_night * persons * nights +
                                Math.round(
                                  (settings.rate_per_person_night *
                                    persons *
                                    nights *
                                    gstPercent) /
                                    100
                                ),
                            last_step: "entered_phone",
                          });
                        } else if (phone.trim().length > 0) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            pilgrim_phone: check.error || t.errPhone,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.pilgrim_phone)}
                      aria-describedby={
                        fieldErrors.pilgrim_phone ? "err-pilgrim-phone" : undefined
                      }
                      placeholder="98XXXXXXXX"
                      className={`h-12 rounded-lg border bg-[var(--input-bg)] px-3 font-mono text-base text-[var(--ink)] placeholder:text-[var(--ink-muted)] tabular-nums transition-colors duration-200 hover:border-[var(--accent)] sm:h-11 sm:text-sm ${
                        fieldErrors.pilgrim_phone
                          ? "border-red-600"
                          : "border-[var(--border-strong)]"
                      }`}
                    />
                    {fieldErrors.pilgrim_phone && (
                      <p
                        id="err-pilgrim-phone"
                        role="alert"
                        className="text-[11px] font-medium text-red-700"
                      >
                        {fieldErrors.pilgrim_phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Clean inline checkbox: Same as WhatsApp number */}
                <label className="-mt-1.5 inline-flex min-h-9 cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-secondary)] select-none hover:text-[var(--ink)]">
                  <input
                    id="same_as_whatsapp"
                    type="checkbox"
                    checked={sameAsPhoneForWa}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSameAsPhoneForWa(checked);
                      if (checked) {
                        setWhatsapp("");
                        setFieldErrors((prev) => ({ ...prev, pilgrim_whatsapp: "" }));
                      }
                    }}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                  />
                  <span>Same number on WhatsApp</span>
                </label>

                <div
                  className={`grid gap-3 ${
                    sameAsPhoneForWa ? "sm:grid-cols-1" : "sm:grid-cols-2"
                  }`}
                >
                  {!sameAsPhoneForWa && (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="pilgrim_whatsapp"
                      className="text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      {t.whatsappLabel}{" "}
                      <span className="text-[var(--ink-muted)]">({t.regOptional})</span>
                    </label>
                    <input
                      id="pilgrim_whatsapp"
                      name="pilgrim_whatsapp"
                      type="tel"
                      inputMode="numeric"
                      maxLength={13}
                      value={whatsapp}
                      onChange={(e) => {
                        setWhatsapp(e.target.value);
                        if (fieldErrors.pilgrim_whatsapp) {
                          setFieldErrors((prev) => ({ ...prev, pilgrim_whatsapp: "" }));
                        }
                      }}
                      onBlur={() => {
                        const phoneCheck = validateIndianPhone(phone);
                        if (phoneCheck.valid) {
                          const waCheck = whatsapp.trim()
                            ? validateIndianPhone(whatsapp)
                            : null;
                          if (waCheck && !waCheck.valid) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              pilgrim_whatsapp:
                                waCheck.error || "Enter a valid active WhatsApp number.",
                            }));
                            return;
                          }
                          captureLead({
                            phone: phoneCheck.normalized,
                            whatsapp: waCheck?.valid ? waCheck.normalized : "",
                            name: fullName.trim(),
                            preferred_language: lang,
                            check_in: checkIn,
                            nights,
                            persons,
                            estimated_amount:
                              settings.rate_per_person_night * persons * nights +
                                Math.round(
                                  (settings.rate_per_person_night *
                                    persons *
                                    nights *
                                    gstPercent) /
                                    100
                                ),
                            last_step: "entered_phone",
                          });
                        } else if (whatsapp.trim().length > 0) {
                          const waCheck = validateIndianPhone(whatsapp);
                          if (!waCheck.valid) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              pilgrim_whatsapp:
                                waCheck.error || "Enter a valid active WhatsApp number.",
                            }));
                          }
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.pilgrim_whatsapp)}
                      aria-describedby={
                        fieldErrors.pilgrim_whatsapp ? "err-pilgrim-whatsapp" : undefined
                      }
                      placeholder="98XXXXXXXX"
                      className={`h-12 rounded-lg border bg-[var(--input-bg)] px-3 font-mono text-base text-[var(--ink)] placeholder:text-[var(--ink-muted)] tabular-nums transition-colors duration-200 hover:border-[var(--accent)] sm:h-11 sm:text-sm ${
                        fieldErrors.pilgrim_whatsapp
                          ? "border-red-600"
                          : "border-[var(--border-strong)]"
                      }`}
                    />
                    {fieldErrors.pilgrim_whatsapp && (
                      <p
                        id="err-pilgrim-whatsapp"
                        role="alert"
                        className="text-[11px] font-medium text-red-700"
                      >
                        {fieldErrors.pilgrim_whatsapp}
                      </p>
                    )}
                  </div>
                  )}

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="reg_number"
                      className="text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      {t.regNumberLabel}{" "}
                      <span className="text-[var(--ink-muted)]">({t.regOptional})</span>
                    </label>
                    <input
                      id="reg_number"
                      name="reg_number"
                      type="text"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      value={regNumber}
                      onChange={(e) => {
                        setRegNumber(e.target.value);
                        if (fieldErrors.registration_number) {
                          setFieldErrors((prev) => ({ ...prev, registration_number: "" }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.registration_number)}
                      aria-describedby={
                        fieldErrors.registration_number
                          ? "err-reg-number"
                          : undefined
                      }
                      placeholder="UK-2027"
                      className={`h-12 rounded-lg border bg-[var(--input-bg)] px-3 font-mono text-base text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors duration-200 hover:border-[var(--accent)] sm:h-11 sm:text-sm ${
                        fieldErrors.registration_number
                          ? "border-red-600"
                          : "border-[var(--border-strong)]"
                      }`}
                    />
                    {fieldErrors.registration_number && (
                      <p
                        id="err-reg-number"
                        role="alert"
                        className="text-[11px] font-medium text-red-700"
                      >
                        {fieldErrors.registration_number}
                      </p>
                    )}
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="border-t border-[var(--border)] pt-3.5">
                  <div className="space-y-1 font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        {formatINR(effectiveRate)} × {persons} × {nights}
                        {activeTentType ? ` (${activeTentType.name})` : ""}
                      </span>
                      <span>{formatINR(subtotalAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[var(--ink-muted)]">
                      <span>GST ({gstPercent}%)</span>
                      <span>{formatINR(gstAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[var(--ink-muted)]">
                      <span>Stay dates</span>
                      <span>
                        {formatDisplayDate(checkIn)} → {formatDisplayDate(checkOut)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-baseline justify-between gap-2 sm:block">
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {t.totalPayable}
                      </p>
                      <AnimatePresence mode="wait">
                        <motion.p
                          key={upfrontAmount}
                          initial={{ opacity: 0.4, y: 3 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, ease: EASE_HIMALAYA }}
                          className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--ink)] tabular-nums"
                        >
                          {formatINR(upfrontAmount)}
                        </motion.p>
                      </AnimatePresence>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-hover)] active:scale-[0.985] disabled:opacity-60 sm:min-h-11 sm:w-auto"
                    >
                      <span>
                        {submitting ? t.submittingBtn : t.submitBookingBtn}
                      </span>
                      {!submitting && (
                        <ArrowRight className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div className="mt-2.5 flex flex-col gap-1.5 text-[11px] text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                    <span>
                      {formatTemplate(t.upfrontNote, {
                        pct: settings.payment_percent_upfront,
                      })}
                    </span>
                    <a
                      href={settings.official_registration_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-0.5 font-medium text-[var(--trust-ink)] hover:underline sm:min-h-0"
                    >
                      <span>{t.officialRegLink}</span>
                      <ArrowUpRight className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Tent Interior & What's Included Editorial Spread */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <Reveal className="grid items-center gap-8 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] lg:grid-cols-12">
          <div className="overflow-hidden lg:col-span-6">
            <img
              src="/images/tent-interior.jpg"
              alt="Clean alpine tent interior with neat mattresses, folded thick woollen blankets, and warm battery lantern"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-10 lg:col-span-6">
            <h2 className="font-display text-2xl font-medium text-[var(--ink)] sm:text-3xl">
              {t.inclusionsTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {displayInclusions}
            </p>

            <dl className="mt-6 divide-y divide-[var(--border)] border-y border-[var(--border)] text-sm">
              <div className="flex items-center justify-between py-3">
                <dt className="text-[var(--ink-muted)]">{t.policyCheckInOut}</dt>
                <dd className="font-mono text-xs text-[var(--ink)] tabular-nums">
                  {settings.check_in_time} / {settings.check_out_time}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-[var(--ink-muted)]">{t.seasonLabel}</dt>
                <dd className="font-mono text-xs text-[var(--ink)] tabular-nums">
                  {formatDisplayDate(settings.season_start)} –{" "}
                  {formatDisplayDate(settings.season_end)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
              <a
                href={telHref}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)]"
              >
                <Phone className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  {settings.support_phone}
                </span>
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--trust-ink)] hover:underline"
              >
                <MessageCircle
                  className="h-4 w-4"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <span>{t.whatsappUs}</span>
              </a>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Editorial Numbered Trust Ledger (no SaaS card boxes) */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-28">
        <Reveal>
          <p className="font-mono text-xs text-[var(--ink-muted)]">{t.eyebrowVerification}</p>
          <h2 className="font-display mt-2 max-w-2xl text-3xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-4xl">
            {t.trustTitle}
          </h2>
        </Reveal>

        <div className="mt-12">
          {[
            { num: "01", title: t.trust1Title, desc: t.trust1Desc },
            { num: "02", title: t.trust2Title, desc: t.trust2Desc },
            { num: "03", title: t.trust3Title, desc: t.trust3Desc },
          ].map((item, idx) => (
            <div key={item.num}>
              <HairlineRule delay={idx * 0.06} />
              <Reveal
                delay={idx * 0.08}
                className="grid gap-3 py-8 md:grid-cols-12 md:items-baseline md:gap-8"
              >
                <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums md:col-span-2">
                  {item.num}
                </span>
                <h3 className="font-display text-2xl font-medium text-[var(--ink)] md:col-span-4">
                  {item.title}
                </h3>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base md:col-span-6">
                  {item.desc}
                </p>
              </Reveal>
            </div>
          ))}
          <HairlineRule delay={0.22} />
        </div>
      </section>

      {/* Asymmetric Partner Camps Showcase */}
      <section id="camps" className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 sm:pb-32">
        <Reveal className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs text-[var(--ink-muted)]">{t.eyebrowBaseCamps}</p>
            <h2 className="font-display mt-2 text-3xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-4xl">
              {t.campsTitle}
            </h2>
          </div>
          <p className="max-w-md text-sm text-[var(--ink-secondary)]">{t.campsSubtitle}</p>
        </Reveal>

        {vendors.length === 0 ? (
          <Reveal className="py-12 text-sm text-[var(--ink-secondary)]">
            {t.campsEmptyNotice}{" "}
            <a href={telHref} className="font-mono text-[var(--accent)] underline">
              {settings.support_phone}
            </a>
          </Reveal>
        ) : (
          <div className="mt-12 space-y-16 sm:space-y-24">
            {vendors.map((v, idx) => (
              <Reveal
                key={v.id}
                delay={idx * 0.06}
                className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12"
              >
                <div
                  className={`overflow-hidden rounded-xl bg-[var(--surface-muted)] lg:col-span-7 ${
                    idx % 2 === 1 ? "lg:order-2" : ""
                  }`}
                >
                  <img
                    src={v.photo_urls[0] || "/images/camp-hero.jpg"}
                    alt={v.camp_name}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.02]"
                  />
                </div>

                <div
                  className={`lg:col-span-5 ${
                    idx % 2 === 1 ? "lg:order-1" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                    <span className="whitespace-nowrap">
                      {formatTemplate(t.distanceFromTemple, {
                        m: v.distance_from_temple_m,
                      })}
                    </span>
                    <span className="whitespace-nowrap before:mr-3 before:content-['·']">
                      {formatTemplate(t.capacityLabel, {
                        n: v.capacity_per_night,
                      })}
                    </span>
                    {v.is_sample && (
                      <span className="whitespace-nowrap rounded border border-[var(--border-strong)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                        {t.sampleListing}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display mt-3 text-3xl font-medium tracking-[-0.015em] text-[var(--ink)]">
                    {v.camp_name}
                  </h3>

                  <p className="mt-2 flex items-center gap-1.5 text-sm text-[var(--ink-secondary)]">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span>{v.location}</span>
                  </p>

                  <ul className="mt-6 grid grid-cols-1 gap-2.5 border-t border-[var(--border)] pt-5 text-sm text-[var(--ink-secondary)] sm:grid-cols-2">
                    {v.inclusions.map((inc) => (
                      <li key={inc} className="flex items-center gap-2">
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[var(--trust-ink)]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <span>{translateInclusion(inc, t)}</span>
                      </li>
                    ))}
                  </ul>

                  {tentTypes.filter((tt) => tt.vendor_id === v.id).length > 0 && (
                    <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
                      {tentTypes
                        .filter((tt) => tt.vendor_id === v.id)
                        .map((tt) => (
                          <button
                            key={tt.id}
                            type="button"
                            onClick={() => {
                              setSelectedTentTypeId(tt.id);
                              document
                                .getElementById("booking-card")
                                ?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[var(--accent)]"
                          >
                            <div>
                              <p className="font-semibold text-[var(--ink)]">
                                {tt.name}
                              </p>
                              <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                                Up to {tt.capacity_per_night} guests/night
                              </p>
                            </div>
                            <span className="font-mono text-sm font-semibold text-[var(--accent)] tabular-nums">
                              {formatINR(tt.customer_price)}
                              <span className="text-[10px] font-normal text-[var(--ink-muted)]">
                                /night
                              </span>
                            </span>
                          </button>
                        ))}
                    </div>
                  )}

                  <a
                    href="#booking-card"
                    className="mt-6 inline-flex min-h-11 items-center gap-1.5 border-b border-[var(--ink)] pb-1 text-sm font-medium text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] sm:mt-7"
                  >
                    <span>{t.ctaBookNow}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Visible FAQ Section (synced with FAQPage JSON-LD) */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-20 sm:px-8 sm:pb-24">
        <Reveal>
          <p className="font-mono text-xs text-[var(--ink-muted)]">FAQ</p>
          <h2 className="font-display mt-2 text-3xl font-medium tracking-[-0.02em] text-[var(--ink)] sm:text-4xl">
            Frequently asked questions
          </h2>
        </Reveal>

        <div className="mt-8 divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {HOME_FAQS.map((faq) => (
            <details key={faq.question} className="group py-4 sm:py-5">
              <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-semibold text-[var(--ink)] sm:text-base [&::-webkit-details-marker]:hidden">
                <span>{faq.question}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 group-open:rotate-180"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2.5 pr-6 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Deep Cedar-Slate Refund & Official Policy Band */}
      <section
        id="policy"
        className="bg-[var(--band)] py-20 text-[var(--band-ink)] sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs text-[var(--band-faint)]">{t.eyebrowPolicy}</p>
              <h2 className="font-display mt-2 text-3xl font-medium tracking-[-0.02em] text-[var(--band-ink)] sm:text-4xl">
                {t.policyTitle}
              </h2>
            </div>
            <div className="lg:col-span-7">
              <p className="text-sm leading-relaxed text-[var(--band-muted)] sm:text-base">
                {displayRefundPolicy}
              </p>
              <p className="mt-3 text-sm text-[var(--band-faint)]">
                Approved refunds are transferred directly back to your original payment
                mode (UPI, card, or bank account).
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/track"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <span>Request Refund / Track Booking</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
                </Link>
                <a
                  href={telHref}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--band-border)] px-4 text-sm font-medium text-[var(--band-ink)] transition-colors hover:border-[var(--band-ink)]"
                >
                  <Phone className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  <span>Direct Help</span>
                </a>
              </div>
            </div>
          </Reveal>

          <div className="mt-14 grid gap-8 border-t border-[var(--band-border)] pt-10 md:grid-cols-3">
            <Reveal delay={0.04}>
              <h3 className="font-display text-xl font-medium text-[var(--band-ink)]">
                {t.policyWeatherTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--band-muted)]">
                {t.policyNoticeWeather}
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <h3 className="font-display text-xl font-medium text-[var(--band-ink)]">
                {t.policyNoTentTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--band-muted)]">
                {t.policyNoticeNoTent}
              </p>
            </Reveal>
            <Reveal delay={0.16}>
              <h3 className="font-display text-xl font-medium text-[var(--band-ink)]">
                {t.policyOfficialTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--band-muted)]">
                {t.policyNoticeOfficial}
              </p>
              <a
                href={settings.official_registration_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-10 items-center gap-1 border-b border-[var(--band-border)] pb-0.5 text-xs font-medium text-[var(--band-ink)] transition-colors hover:border-[var(--band-ink)] sm:min-h-0"
              >
                <span>{t.officialRegLink}</span>
                <ArrowUpRight className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
              </a>
            </Reveal>
          </div>
        </div>
      </section>
      </main>

      {/* Quiet Footer (generous bottom inset for sticky mobile action dock) */}
      <footer className="border-t border-[var(--band-border)] bg-[var(--band)] pt-10 pb-[calc(6.75rem+env(safe-area-inset-bottom))] text-[var(--band-ink)] md:pb-20">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-end sm:px-8">
          <div>
            <p className="font-display flex items-center gap-2 text-lg font-medium text-[var(--band-ink)]">
              <MountainMark className="h-4 w-4 text-[var(--band-muted)]" />
              {settings.brand_name}
            </p>
            <p className="mt-1 max-w-md text-xs text-[var(--band-faint)]">
              {t.footerDisclaimer}
            </p>
            <a
              href="https://bytesindia.com"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-10 items-center gap-2 text-xs text-[var(--band-faint)] transition-colors duration-200 hover:text-[var(--band-ink)] sm:min-h-0"
            >
              <span>by</span>
              <img
                src="/images/bytesindia-logo.png"
                alt="BytesIndia"
                className="h-4.5 w-auto object-contain opacity-95"
              />
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-[var(--band-muted)]">
            <a
              href={telHref}
              className="inline-flex min-h-10 items-center hover:text-[var(--band-ink)] tabular-nums sm:min-h-0"
            >
              {settings.support_phone}
            </a>
            <span className="inline-flex min-h-10 items-center sm:min-h-0">
              {settings.instagram_handle}
            </span>
            <Link
              href="/track"
              className="inline-flex min-h-10 items-center hover:text-[var(--band-ink)] sm:min-h-0"
            >
              {t.navTrack} / Refund
            </Link>
            <Link
              href="/privacy"
              className="inline-flex min-h-10 items-center hover:text-[var(--band-ink)] sm:min-h-0"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-10 items-center hover:text-[var(--band-ink)] sm:min-h-0"
            >
              Terms
            </Link>
          </div>
        </div>
      </footer>

      {/* Desktop Floating WhatsApp Support Quick Access */}
      <WhatsAppFab
        supportWhatsapp={settings.support_whatsapp}
        brandName={settings.brand_name}
      />

      {/* Native App-Style Sticky Mobile Dock (Call / WhatsApp / Book) */}
      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 gap-2 border-t border-[var(--border)] bg-[var(--surface)]/95 px-3 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-10px_28px_-16px_rgba(15,23,42,0.28)] backdrop-blur-md md:hidden">
        <a
          href={telHref}
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-2 text-xs font-medium text-[var(--bg)] active:scale-[0.98]"
        >
          <Phone className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
          <span className="truncate">{t.callNow}</span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--trust)] px-2 text-xs font-medium text-white active:scale-[0.98]"
        >
          <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
          <span className="truncate">WhatsApp</span>
        </a>
        <a
          href="#booking-card"
          className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-2 text-xs font-medium text-white active:scale-[0.98]"
        >
          <span className="truncate">{t.navBook}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
        </a>
      </div>

      {/* Premium Payment Ticket / Mobile Bottom Sheet */}
      <PaymentModal
        dialogRef={dialogRef}
        created={created}
        qrDataUrl={qrDataUrl}
        payDoneCode={payDoneCode}
        payBusy={payBusy}
        payError={payError}
        utr={utr}
        paymentModeEffective={paymentModeEffective}
        settings={settings}
        waNumber={waNumber}
        telHref={telHref}
        t={t}
        onClose={() => setCreated(null)}
        onUtrChange={(value) => {
          setUtr(value);
          if (payError) setPayError(null);
        }}
        onSubmitUtr={handleSubmitUtr}
        onRazorpayPay={handleRazorpayPay}
        onWhatsappPaidClick={() =>
          trackEvent("whatsapp_clicked", {
            language: lang,
            meta: { source: "payment_modal", booking_code: created?.booking_code ?? "" },
          })
        }
      />
    </div>
  );
}
