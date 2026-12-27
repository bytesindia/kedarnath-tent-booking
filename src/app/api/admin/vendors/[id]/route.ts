import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  camp_name: z.string().trim().min(2).max(140).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  whatsapp: z.string().trim().min(8).max(20).optional(),
  location: z.string().trim().min(2).max(200).optional(),
  distance_from_temple_m: z.coerce.number().int().min(0).max(20000).optional(),
  capacity_per_night: z.coerce.number().int().min(1).max(500).optional(),
  inclusions: z.array(z.string().trim().min(1).max(80)).optional(),
  photo_urls: z.array(z.string().trim().min(1).max(500)).optional(),
  is_active: z.boolean().optional(),
  is_sample: z.boolean().optional(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid vendor id" }, { status: 400 });
  }

  const raw = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid vendor update", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const cur = await query(`select * from public.vendors where id = $1`, [id]);
  if (cur.rowCount === 0) {
    return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
  }
  const c = cur.rows[0];
  const p = parsed.data;

  const res = await query(
    `update public.vendors
     set name = $1,
         camp_name = $2,
         phone = $3,
         whatsapp = $4,
         location = $5,
         distance_from_temple_m = $6,
         capacity_per_night = $7,
         inclusions = $8,
         photo_urls = $9,
         is_active = $10,
         is_sample = $11,
         notes = $12,
         updated_at = now()
     where id = $13
     returning *`,
    [
      p.name ?? c.name,
      p.camp_name ?? c.camp_name,
      p.phone ?? c.phone,
      p.whatsapp ?? c.whatsapp,
      p.location ?? c.location,
      p.distance_from_temple_m ?? c.distance_from_temple_m,
      p.capacity_per_night ?? c.capacity_per_night,
      p.inclusions ?? c.inclusions,
      p.photo_urls ?? c.photo_urls,
      p.is_active ?? c.is_active,
      p.is_sample ?? c.is_sample,
      p.notes !== undefined ? p.notes : c.notes,
      id,
    ]
  );

  return NextResponse.json({ vendor: res.rows[0] });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid vendor id" }, { status: 400 });
  }

  try {
    const res = await query(`delete from public.vendors where id = $1 returning id`, [
      id,
    ]);
    if (res.rowCount === 0) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/admin/vendors/[id] DELETE]", err);
    return NextResponse.json(
      { error: "Cannot delete vendor with payout history. Deactivate instead." },
      { status: 409 }
    );
  }
}
