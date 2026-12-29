import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Kedarnath Tent Booking collects, protects, and uses pilgrim contact details, booking records, and anti-fraud analytics under India's DPDP Act principles.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const settings = await getSiteSettings();
  const telHref = `tel:${settings.support_phone.replace(/\s+/g, "")}`;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
            <span className="font-display text-base">{settings.brand_name}</span>
          </Link>
          <a
            href={telHref}
            className="font-mono text-xs text-[var(--ink-secondary)] hover:text-[var(--accent)] tabular-nums"
          >
            {settings.support_phone}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        <p className="font-mono text-xs text-[var(--ink-muted)]">
          Last updated: 29 December 2026
        </p>
        <h1 className="font-display mt-2 text-3xl font-medium tracking-[-0.02em] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {settings.brand_name} (operated by BytesIndia) respects your privacy. This
          policy explains what information we collect when you browse or book a tent
          stay near Kedarnath Temple, and how we protect and use it.
        </p>

        <div className="mt-8 space-y-7 border-t border-[var(--border)] pt-8 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              1. Information We Collect
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Booking &amp; contact details:</strong> Name, Indian mobile
                number, WhatsApp number, optional yatra registration number, check-in
                date, nights, guest count, and selected camp/tent type.
              </li>
              <li>
                <strong>Lead follow-up capture:</strong> If you enter a valid 10-digit
                mobile number on the booking form but do not complete booking, we may
                save it so our support team can call or message you to help with any
                doubt.
              </li>
              <li>
                <strong>Payment references:</strong> UTR / transaction reference
                numbers or Razorpay payment IDs. We never store your UPI PIN, card
                number, CVV, or bank passwords.
              </li>
              <li>
                <strong>Usage &amp; device signals:</strong> Anonymous interaction
                events (selected language, date changes, button clicks, referrer) and a
                privacy-respecting browser fingerprint hash used solely to prevent fake
                booking holds and improve the booking experience.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              2. How We Use Your Information
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>To check availability, process payment verification, and confirm your tent with the partner camp owner.</li>
              <li>To share confirmed camp owner details, check-in guidance, and refund status updates via WhatsApp or phone call.</li>
              <li>To detect and limit spam, duplicate unpaid holds, or fraudulent activity.</li>
              <li>To follow up on incomplete booking inquiries so pilgrims can get direct help.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              3. Data Sharing
            </h2>
            <p className="mt-2">
              We never sell your personal information. Your name, mobile number, and
              stay dates are shared with the assigned partner camp owner{" "}
              <strong>only after</strong> your booking is processed so they can receive
              you at Kedarnath. Payment processing uses UPI or authorized payment
              gateways (such as Razorpay when enabled). Infrastructure runs on AWS
              (`ap-south-1`, Mumbai).
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              4. Data Retention &amp; Your Rights
            </h2>
            <p className="mt-2">
              You may request correction or deletion of your booking inquiry/contact
              data (subject to legal tax/accounting record requirements) by calling{" "}
              <a href={telHref} className="font-mono text-[var(--accent)] underline">
                {settings.support_phone}
              </a>{" "}
              or messaging us on WhatsApp.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              5. Official Portal Notice
            </h2>
            <p className="mt-2">
              {settings.brand_name} is a private tent-booking service and is not
              affiliated with BKTC, GMVN, or the Government of Uttarakhand. We do not
              sell helicopter tickets or government yatra registrations.
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap gap-3 border-t border-[var(--border)] pt-6 text-sm">
          <Link
            href="/terms"
            className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 font-medium hover:border-[var(--accent)]"
          >
            Terms &amp; Refund Policy
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-4 font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            Back to Booking
          </Link>
        </div>
      </main>
    </div>
  );
}
