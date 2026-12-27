import crypto from "crypto";
import type { Booking, PaymentMode, SiteSettings } from "./types";

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function normalizeWhatsappNumber(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function isValidIndianPhone(input: string): boolean {
  const normalized = normalizeIndianPhone(input);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(5);
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `KTB-${year}-${suffix}`;
}

export function addDaysIso(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function todayIsoIST(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

export function resolveEffectivePaymentMode(
  settingMode: PaymentMode
): "razorpay" | "upi_manual" {
  const rzpReady = isRazorpayConfigured();
  if (settingMode === "razorpay" && rzpReady) return "razorpay";
  if (settingMode === "upi_manual") return "upi_manual";
  return rzpReady ? "razorpay" : "upi_manual";
}

export function buildUpiUri(opts: {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
}): string {
  const params = new URLSearchParams({
    pa: opts.upiId,
    pn: opts.payeeName,
    am: String(Math.round(opts.amount)),
    cu: "INR",
    tn: opts.note.slice(0, 60),
  });
  return `upi://pay?${params.toString()}`;
}

export function buildWaLink(phone: string, text: string): string {
  const wa = normalizeWhatsappNumber(phone);
  return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
}

export function buildPilgrimRequestWaText(
  booking: Pick<
    Booking,
    | "booking_code"
    | "pilgrim_name"
    | "check_in"
    | "nights"
    | "persons"
    | "total_amount"
    | "amount_paid"
  >,
  settings: Pick<SiteSettings, "brand_name" | "support_phone">
): string {
  return [
    `Namaste ${booking.pilgrim_name} ji,`,
    `Aapki ${settings.brand_name} booking request (${booking.booking_code}) mil gayi hai.`,
    `Check-in: ${formatDisplayDate(booking.check_in)} | ${booking.nights} night(s) | ${booking.persons} person(s)`,
    `Total: ${formatINR(booking.total_amount)} | Received: ${formatINR(booking.amount_paid)}`,
    `Abhi hum tent owner se final availability confirm kar rahe hain. Confirm hote hi tent wale ka naam aur number bhejenge.`,
    `Kisi bhi doubt ke liye call karein: ${settings.support_phone}`,
  ].join("\n");
}

export function buildPilgrimConfirmedWaText(
  booking: Booking,
  settings: Pick<SiteSettings, "brand_name" | "check_in_time" | "check_out_time" | "support_phone">
): string {
  const balance = Math.max(booking.total_amount - booking.amount_paid, 0);
  return [
    `Namaste ${booking.pilgrim_name} ji,`,
    `Aapka Kedarnath tent BOOKING CONFIRMED hai! (${booking.booking_code})`,
    `Check-in: ${formatDisplayDate(booking.check_in)} (${settings.check_in_time})`,
    `Check-out: ${formatDisplayDate(booking.check_out)} (${settings.check_out_time})`,
    `Persons: ${booking.persons} | Nights: ${booking.nights}`,
    booking.vendor_camp_name ? `Camp: ${booking.vendor_camp_name}` : "",
    booking.vendor_name ? `Tent Owner: ${booking.vendor_name}` : "",
    booking.vendor_phone ? `Tent Owner Mobile: ${booking.vendor_phone}` : "",
    booking.vendor_location ? `Location: ${booking.vendor_location}` : "",
    `Paid: ${formatINR(booking.amount_paid)} | Balance at camp: ${formatINR(balance)}`,
    `Help / Call: ${settings.support_phone} — ${settings.brand_name}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildVendorAllocationWaText(booking: Booking): string {
  return [
    `Namaste ${booking.vendor_name || "ji"},`,
    `Nayi Kedarnath tent booking request (${booking.booking_code}):`,
    `Yatri: ${booking.pilgrim_name} (${booking.pilgrim_phone})`,
    `Check-in: ${formatDisplayDate(booking.check_in)} | Check-out: ${formatDisplayDate(booking.check_out)}`,
    `Log: ${booking.persons} person(s) | ${booking.nights} night(s)`,
    `Aapka payout: ${formatINR(booking.vendor_payable_amount)}`,
    `Kripya reply karke CONFIRM karein ki ye jagah pakki hai.`,
  ].join("\n");
}

export function buildRefundWaText(
  booking: Booking,
  settings: Pick<SiteSettings, "brand_name" | "support_phone">
): string {
  return [
    `Namaste ${booking.pilgrim_name} ji,`,
    `Booking ${booking.booking_code} update (${booking.booking_status.toUpperCase()}).`,
    `Paid: ${formatINR(booking.amount_paid)}`,
    booking.actual_room_deduction > 0
      ? `Actual room cost adjusted: ${formatINR(booking.actual_room_deduction)}`
      : "",
    `Refund amount: ${formatINR(booking.refund_amount)}`,
    booking.refund_reason ? `Note: ${booking.refund_reason}` : "",
    `Help: ${settings.support_phone} — ${settings.brand_name}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function toDateOnlyString(val: unknown): string {
  if (!val) return "";
  if (val instanceof Date) {
    // node-postgres parses DATE columns at local midnight; use local calendar parts
    // so IST (+05:30) does not shift YYYY-MM-DD back by 1 day.
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}
