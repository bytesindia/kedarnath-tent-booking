import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service & Refund Policy",
  description:
    "Booking terms, 2-step confirmation rules, official portal disclaimers, and refund policy for Kedarnath Tent Booking.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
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
          Terms &amp; Refund Policy
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Please read these booking terms carefully before reserving a tent near
          Kedarnath Temple through {settings.brand_name}.
        </p>

        <div className="mt-8 space-y-7 border-t border-[var(--border)] pt-8 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              1. Service Scope &amp; Official Portal Disclaimer
            </h2>
            <p className="mt-2">
              {settings.brand_name} (a BytesIndia product) arranges verified tent stays
              through independent partner camp operators near Kedarnath Temple. We are
              <strong> not</strong> affiliated with BKTC, GMVN, or the Government of
              Uttarakhand. Official yatra registration is only issued on the
              Uttarakhand Tourism portal, and helicopter shuttle tickets are only sold
              on IRCTC HeliYatra.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              2. Two-Step Confirmation &amp; Check-In
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                Submitting a booking creates a temporary 30-minute hold while payment
                is completed.
              </li>
              <li>
                After payment verification, we confirm your slot directly with the
                partner camp owner. Only once confirmed are the camp owner&apos;s name,
                phone number, and exact location revealed on{" "}
                <Link href="/track" className="text-[var(--accent)] underline">
                  /track
                </Link>{" "}
                and WhatsApp.
              </li>
              <li>
                Standard check-in is {settings.check_in_time} and check-out is{" "}
                {settings.check_out_time}. Guests must carry a valid government photo
                ID and mandatory yatra registration.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              3. Pricing &amp; Taxes
            </h2>
            <p className="mt-2">
              Prices vary by selected camp and tent type and are displayed per person
              per night before payment. Applicable GST ({settings.gst_percent}%) is
              shown clearly as a separate line item in the booking summary and payment
              screen before you pay.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              4. Refund &amp; Cancellation Policy
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Government / weather yatra halt:</strong> Reschedule to another
                available date or claim a full refund.
              </li>
              <li>
                <strong>Tent unavailable (our side):</strong> Full refund, or if an
                alternate actual room is arranged, the refund is adjusted against the
                actual room cost.
              </li>
              <li>
                <strong>Direct refund request:</strong> Pilgrims can submit a refund
                request directly on the{" "}
                <Link href="/track" className="text-[var(--accent)] underline">
                  Track Booking / Refund
                </Link>{" "}
                page. As per policy, approved refunds are transferred back to your{" "}
                <strong>original payment mode</strong> (UPI, card, or bank account).
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              5. High-Altitude Conditions &amp; Conduct
            </h2>
            <p className="mt-2">
              Kedarnath is located at ~3,583 m altitude. Power supply, mobile network,
              and hot water depend on weather and local conditions. Pilgrims are
              expected to carry suitable warm clothing and follow local safety rules.
              Fraudulent or duplicate unpaid booking holds may be rate-limited.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-medium text-[var(--ink)]">
              6. Support Contact
            </h2>
            <p className="mt-2">
              For any booking help, cancellation, or dispute, call or WhatsApp{" "}
              <a href={telHref} className="font-mono text-[var(--accent)] underline">
                {settings.support_phone}
              </a>
              .
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap gap-3 border-t border-[var(--border)] pt-6 text-sm">
          <Link
            href="/privacy"
            className="inline-flex min-h-10 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-4 font-medium hover:border-[var(--accent)]"
          >
            Privacy Policy
          </Link>
          <Link
            href="/track"
            className="inline-flex min-h-10 items-center rounded-lg bg-[var(--accent)] px-4 font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            Track / Request Refund
          </Link>
        </div>
      </main>
    </div>
  );
}
