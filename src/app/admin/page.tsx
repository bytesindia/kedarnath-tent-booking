import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/data";
import { AdminDashboard } from "@/components/AdminDashboard";
import { todayIsoIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  const settings = await getSiteSettings();
  const today = todayIsoIST();
  const defaultInvStart =
    settings.season_start > today ? settings.season_start : today;

  return (
    <AdminDashboard
      adminEmail={admin.email ?? "Admin"}
      initialSettings={settings}
      defaultInventoryStart={defaultInvStart}
    />
  );
}
