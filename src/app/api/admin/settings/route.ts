import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/data";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

const patchSchema = z.object({
  brand_name: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().min(2).max(180).optional(),
  rate_per_person_night: z.coerce.number().int().min(100).max(50000).optional(),
  vendor_rate_per_person_night: z.coerce.number().int().min(100).max(50000).optional(),
  payment_percent_upfront: z.coerce.number().int().min(10).max(100).optional(),
  payment_mode: z.enum(["auto", "razorpay", "upi_manual"]).optional(),
  upi_id: z.string().trim().min(3).max(120).optional(),
  upi_payee_name: z.string().trim().min(2).max(120).optional(),
  support_phone: z.string().trim().min(8).max(20).optional(),
  support_whatsapp: z.string().trim().min(8).max(20).optional(),
  instagram_handle: z.string().trim().max(80).optional(),
  season_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  season_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  opening_announcement_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  official_registration_url: z.string().trim().url().optional(),
  check_in_time: z.string().trim().max(30).optional(),
  check_out_time: z.string().trim().max(30).optional(),
  inclusions_summary: z.string().trim().max(1000).optional(),
  refund_policy_summary: z.string().trim().max(2000).optional(),
  show_sample_photo_notice: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const raw = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid settings", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const cur = await getSiteSettings();
  const p = parsed.data;

  await query(
    `update public.site_settings set
       brand_name = $1,
       tagline = $2,
       rate_per_person_night = $3,
       vendor_rate_per_person_night = $4,
       payment_percent_upfront = $5,
       payment_mode = $6,
       upi_id = $7,
       upi_payee_name = $8,
       support_phone = $9,
       support_whatsapp = $10,
       instagram_handle = $11,
       season_start = $12::date,
       season_end = $13::date,
       opening_announcement_date = $14::date,
       official_registration_url = $15,
       check_in_time = $16,
       check_out_time = $17,
       inclusions_summary = $18,
       refund_policy_summary = $19,
       show_sample_photo_notice = $20,
       updated_at = now()
     where id = 1`,
    [
      p.brand_name ?? cur.brand_name,
      p.tagline ?? cur.tagline,
      p.rate_per_person_night ?? cur.rate_per_person_night,
      p.vendor_rate_per_person_night ?? cur.vendor_rate_per_person_night,
      p.payment_percent_upfront ?? cur.payment_percent_upfront,
      p.payment_mode ?? cur.payment_mode,
      p.upi_id ?? cur.upi_id,
      p.upi_payee_name ?? cur.upi_payee_name,
      p.support_phone ?? cur.support_phone,
      p.support_whatsapp ?? cur.support_whatsapp,
      p.instagram_handle ?? cur.instagram_handle,
      p.season_start ?? cur.season_start,
      p.season_end ?? cur.season_end,
      p.opening_announcement_date ?? cur.opening_announcement_date,
      p.official_registration_url ?? cur.official_registration_url,
      p.check_in_time ?? cur.check_in_time,
      p.check_out_time ?? cur.check_out_time,
      p.inclusions_summary ?? cur.inclusions_summary,
      p.refund_policy_summary ?? cur.refund_policy_summary,
      p.show_sample_photo_notice ?? cur.show_sample_photo_notice,
    ]
  );

  const updated = await getSiteSettings();
  return NextResponse.json({ settings: updated });
}
