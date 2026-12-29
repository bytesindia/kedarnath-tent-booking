import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getAllVendors } from "@/lib/data";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const vendorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  camp_name: z.string().trim().min(2).max(140),
  phone: z.string().trim().min(8).max(20),
  whatsapp: z.string().trim().min(8).max(20),
  location: z.string().trim().min(2).max(200),
  distance_from_temple_m: z.coerce.number().int().min(0).max(20000),
  capacity_per_night: z.coerce.number().int().min(1).max(500),
  inclusions: z.array(z.string().trim().min(1).max(80)).optional(),
  photo_urls: z.array(z.string().trim().min(1).max(500)).optional(),
  is_active: z.boolean().optional().default(true),
  is_sample: z.boolean().optional().default(false),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const vendors = await getAllVendors();
  const unavailRes = await query(
    `select id, vendor_id, blocked_date::text as blocked_date, available_capacity, reason
     from public.vendor_unavailability
     order by blocked_date asc`
  );
  return NextResponse.json({
    vendors,
    unavailability: unavailRes.rows,
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const raw = await req.json().catch(() => null);
  const parsed = vendorSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid vendor fields", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const v = parsed.data;
  const res = await query(
    `insert into public.vendors (
       name, camp_name, phone, whatsapp, location,
       distance_from_temple_m, capacity_per_night, inclusions, photo_urls,
       is_active, is_sample, notes
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     returning *`,
    [
      v.name,
      v.camp_name,
      v.phone,
      v.whatsapp,
      v.location,
      v.distance_from_temple_m,
      v.capacity_per_night,
      v.inclusions ?? ["Mattress", "Woollen blankets", "Waterproof tent"],
      v.photo_urls ?? ["/images/camp-hero.jpg", "/images/tent-interior.jpg"],
      v.is_active,
      v.is_sample,
      v.notes ?? null,
    ]
  );
  const createdVendor = res.rows[0];
  await query(
    `insert into public.tent_types (
       vendor_id, name, customer_price, vendor_price, capacity_per_night, inclusions, is_active, sort_order
     ) values (
       $1,
       'Standard Dome Tent',
       coalesce((select rate_per_person_night from public.site_settings where id = 1), 1299),
       coalesce((select vendor_rate_per_person_night from public.site_settings where id = 1), 1000),
       $2,
       $3,
       $4,
       0
     )`,
    [
      createdVendor.id,
      v.capacity_per_night,
      v.inclusions ?? ["Mattress", "Woollen blankets", "Waterproof tent"],
      v.is_active,
    ]
  );
  return NextResponse.json({ vendor: createdVendor }, { status: 201 });
}
