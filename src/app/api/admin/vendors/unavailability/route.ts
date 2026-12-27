import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const upsertSchema = z.object({
  vendor_id: z.string().uuid(),
  blocked_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  available_capacity: z.coerce.number().int().min(0).max(500),
  reason: z.string().trim().max(200).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const raw = await req.json().catch(() => null);
  const parsed = upsertSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid availability override." },
      { status: 400 }
    );
  }

  const p = parsed.data;
  const res = await query(
    `insert into public.vendor_unavailability (vendor_id, blocked_date, available_capacity, reason)
     values ($1, $2::date, $3, $4)
     on conflict (vendor_id, blocked_date)
     do update set available_capacity = excluded.available_capacity, reason = excluded.reason
     returning id, vendor_id, blocked_date::text as blocked_date, available_capacity, reason`,
    [p.vendor_id, p.blocked_date, p.available_capacity, p.reason ?? null]
  );

  return NextResponse.json({ override: res.rows[0] });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid override id" }, { status: 400 });
  }

  await query(`delete from public.vendor_unavailability where id = $1`, [id]);
  return NextResponse.json({ ok: true });
}
