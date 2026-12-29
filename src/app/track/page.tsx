import type { Metadata } from "next";
import { TrackClient } from "@/components/TrackClient";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Booking & Request Refund",
  description:
    "Track your Kedarnath tent booking status, view confirmed camp owner details, or submit a direct refund request back to your original payment mode.",
  alternates: {
    canonical: "/track",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const [settings, params] = await Promise.all([
    getSiteSettings(),
    searchParams,
  ]);
  return (
    <TrackClient
      initialCode={params.code ?? ""}
      supportPhone={settings.support_phone}
      supportWhatsapp={settings.support_whatsapp}
      brandName={settings.brand_name}
    />
  );
}
