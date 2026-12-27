import { HomeClient } from "@/components/HomeClient";
import { getPublicVendors, getSiteSettings } from "@/lib/data";
import { resolveEffectivePaymentMode, todayIsoIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, vendors] = await Promise.all([
    getSiteSettings(),
    getPublicVendors(),
  ]);
  const today = todayIsoIST();
  const defaultDate = settings.season_start > today ? settings.season_start : today;

  return (
    <HomeClient
      settings={settings}
      vendors={vendors}
      paymentModeEffective={resolveEffectivePaymentMode(settings.payment_mode)}
      defaultDate={defaultDate}
    />
  );
}
