import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { syncVendorCapacityFromTentTypes } from "@/lib/data";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  customer_price: z.coerce.number().int().min(100).max(100000).optional(),
  vendor_price: z.coerce.number().int().min(0).max(100000).optional(),
  capacity_per_night: z.coerce.number().int().min(1).max(500).optional(),
  inclusions: z.array(z.string().trim().min(1).max(80)).optional(),
  is_active: z.boolean().optional(),
  sort_order: z.coerce.number().int().min(0).max(999).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid tent type id" }, { status: 400 });
  }
  const raw = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid fields", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const sets: string[] = [];
  const params: unknown[] = [];

  if (d.name !== undefined) {
    params.push(d.name);
    sets.push(`name = $${params.length}`);
  }
  if (d.customer_price !== undefined) {
    params.push(d.customer_price);
    sets.push(`customer_price = $${params.length}`);
  }
  if (d.vendor_price !== undefined) {
    params.push(d.vendor_price);
    sets.push(`vendor_price = $${params.length}`);
  }
  if (d.capacity_per_night !== undefined) {
    params.push(d.capacity_per_night);
    sets.push(`capacity_per_night = $${params.length}`);
  }
  if (d.inclusions !== undefined) {
    params.push(d.inclusions);
    sets.push(`inclusions = $${params.length}`);
  }
  if (d.is_active !== undefined) {
    params.push(d.is_active);
    sets.push(`is_active = $${params.length}`);
  }
  if (d.sort_order !== undefined) {
    params.push(d.sort_order);
    sets.push(`sort_order = $${params.length}`);
  }

  if (sets.length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }
  sets.push(`updated_at = now()`);
  params.push(id);

  const res = await query(
    `update public.tent_types set ${sets.join(", ")} where id = $${params.length} returning *`,
    params
  );
  if (res.rowCount === 0) {
    return NextResponse.json({ error: "Tent type not found" }, { status: 404 });
  }
  await syncVendorCapacityFromTentTypes(String(res.rows[0].vendor_id));
  return NextResponse.json({ tent_type: res.rows[0] });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid tent type id" }, { status: 400 });
  }
  const res = await query(
    `delete from public.tent_types where id = $1 returning vendor_id`,
    [id]
  );
  if (res.rowCount === 0) {
    return NextResponse.json({ error: "Tent type not found" }, { status: 404 });
  }
  await syncVendorCapacityFromTentTypes(String(res.rows[0].vendor_id));
  return NextResponse.json({ ok: true });
}
