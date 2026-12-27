import { TrackClient } from "@/components/TrackClient";
import { getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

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
