import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { mapBookingRow } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";
  const q = (searchParams.get("q") || "").trim();
  const date = searchParams.get("date") || "";

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (status && status !== "all") {
    params.push(status);
    conditions.push(`b.booking_status = $${params.length}`);
  }
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    params.push(date);
    conditions.push(`$${params.length}::date >= b.check_in and $${params.length}::date < b.check_out`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(
      `(b.booking_code ilike $${params.length} or b.pilgrim_name ilike $${params.length} or b.pilgrim_phone ilike $${params.length} or coalesce(b.payment_ref, '') ilike $${params.length})`
    );
  }

  const where = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
  const res = await query(
    `select
       b.*,
       v.name as vendor_name,
       v.camp_name as vendor_camp_name,
       v.phone as vendor_phone,
       v.whatsapp as vendor_whatsapp,
       v.location as vendor_location,
       v.distance_from_temple_m as vendor_distance_from_temple_m,
       case when b.fingerprint_id is not null then fp.booking_count else 0 end as device_booking_count,
       case when b.fingerprint_id is not null then fp.phone_count else 0 end as device_phone_count
     from public.bookings b
     left join public.vendors v on v.id = b.vendor_id
     left join (
       select
         fingerprint_id,
         count(*)::int as booking_count,
         count(distinct pilgrim_phone)::int as phone_count
       from public.bookings
       where fingerprint_id is not null
       group by fingerprint_id
     ) fp on fp.fingerprint_id = b.fingerprint_id
     ${where}
     order by b.created_at desc
     limit 500`,
    params
  );

  return NextResponse.json({ bookings: res.rows.map(mapBookingRow) });
}
