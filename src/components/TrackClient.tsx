"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
} from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { PublicBookingStatus } from "@/lib/types";
import {
  formatDisplayDate,
  formatINR,
  normalizeWhatsappNumber,
} from "@/lib/utils";

const STATUS_META: Record<
  PublicBookingStatus["booking_status"],
  { label: string; color: string }
> = {
  pending_payment: {
    label: "Pending Payment",
    color: "bg-amber-50 text-amber-800 border-amber-200",
  },
  pending_vendor_confirmation: {
    label: "Confirming with Tent Owner",
    color: "bg-blue-50 text-blue-800 border-blue-200",
  },
  confirmed: {
    label: "Confirmed",
    color: "bg-[#ecf6f1] text-[#165b3f] border-[#b9decb]",
  },
  completed: {
    label: "Completed",
    color: "bg-[#ecf6f1] text-[#165b3f] border-[#b9decb]",
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-red-50 text-red-800 border-red-200",
  },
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
  const { t } = useLanguage();
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<PublicBookingStatus | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setBooking(null);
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
        setError(data.error || "Booking not found.");
        return;
      }
      setBooking(data as PublicBookingStatus);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const telHref = `tel:${supportPhone.replace(/\s+/g, "")}`;
  const waHref = `https://wa.me/${normalizeWhatsappNumber(supportWhatsapp)}`;

  return (
    <div className="min-h-screen bg-[#faf7f2]">
      <header className="border-b border-[#e4dbcc] bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1e1b18] hover:text-[#b93815]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{brandName}</span>
          </Link>
          <LanguageSwitcher compact />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#1e1b18]">
          {t.trackTitle}
        </h1>
        <p className="mt-1 text-sm text-[#5b5349]">{t.trackSubtitle}</p>

        <search>
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 rounded-2xl border border-[#e4dbcc] bg-white p-6 shadow-xs"
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="track-code" className="text-sm font-semibold">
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
                className="min-h-12 rounded-xl border border-[#cfc5b4] px-3.5 text-base"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="track-phone" className="text-sm font-semibold">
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
                placeholder="10-digit mobile number"
                className="min-h-12 rounded-xl border border-[#cfc5b4] px-3.5 text-base"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#b93815] px-5 text-base font-bold text-white hover:bg-[#972c0f] disabled:opacity-60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? "Checking…" : t.trackSubmit}</span>
            </button>
          </form>
        </search>

        {booking && (
          <section className="mt-6 rounded-2xl border border-[#e4dbcc] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#5b5349]">
                  Booking ID
                </p>
                <p className="text-xl font-extrabold text-[#1e1b18]">
                  {booking.booking_code}
                </p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  STATUS_META[booking.booking_status].color
                }`}
              >
                {STATUS_META[booking.booking_status].label}
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[#e4dbcc] pt-4 text-sm">
              <div>
                <dt className="text-[#5b5349]">Guest</dt>
                <dd className="font-semibold">{booking.pilgrim_name}</dd>
              </div>
              <div>
                <dt className="text-[#5b5349]">Persons / Nights</dt>
                <dd className="font-semibold">
                  {booking.persons} / {booking.nights}
                </dd>
              </div>
              <div>
                <dt className="text-[#5b5349]">Check-in</dt>
                <dd className="font-semibold">
                  {formatDisplayDate(booking.check_in)}
                </dd>
              </div>
              <div>
                <dt className="text-[#5b5349]">Check-out</dt>
                <dd className="font-semibold">
                  {formatDisplayDate(booking.check_out)}
                </dd>
              </div>
              <div>
                <dt className="text-[#5b5349]">Total</dt>
                <dd className="font-semibold">{formatINR(booking.total_amount)}</dd>
              </div>
              <div>
                <dt className="text-[#5b5349]">Paid / Payment Status</dt>
                <dd className="font-semibold">
                  {formatINR(booking.amount_paid)} ({booking.payment_status})
                </dd>
              </div>
            </dl>

            {booking.vendor ? (
              <div className="mt-5 rounded-xl border border-[#b9decb] bg-[#ecf6f1] p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-[#165b3f]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Confirmed Camp Details
                </p>
                <p className="mt-2 text-base font-bold text-[#1e1b18]">
                  {booking.vendor.camp_name}
                </p>
                <p className="text-sm text-[#4f473e]">
                  Owner: {booking.vendor.owner_name}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#4f473e]">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {booking.vendor.location} ({booking.vendor.distance_from_temple_m} m from temple)
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`tel:${booking.vendor.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e1b18] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    Call Camp: {booking.vendor.phone}
                  </a>
                  <a
                    href={`https://wa.me/${normalizeWhatsappNumber(
                      booking.vendor.whatsapp
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#165b3f] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp Camp
                  </a>
                </div>
              </div>
            ) : booking.booking_status === "cancelled" ? (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <p className="font-bold">Refund Summary</p>
                <p className="mt-1">
                  Refund amount: <strong>{formatINR(booking.refund_amount)}</strong>
                  {booking.actual_room_deduction > 0 &&
                    ` (actual room cost adjusted: ${formatINR(
                      booking.actual_room_deduction
                    )})`}
                </p>
                {booking.refund_reason && (
                  <p className="mt-1 text-xs">{booking.refund_reason}</p>
                )}
              </div>
            ) : (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-4 text-sm text-[#4f473e]">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#b93815]" aria-hidden="true" />
                <p>
                  Tent owner name and phone number appear here automatically once
                  we confirm availability directly with the camp.
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2 border-t border-[#e4dbcc] pt-4">
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfc5b4] px-4 py-2 text-xs font-semibold text-[#1e1b18]"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                Support: {supportPhone}
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#b9decb] bg-[#ecf6f1] px-4 py-2 text-xs font-semibold text-[#165b3f]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp Support
              </a>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
