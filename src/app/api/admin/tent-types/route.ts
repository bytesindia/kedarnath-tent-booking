import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getAllTentTypes, syncVendorCapacityFromTentTypes } from "@/lib/data";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  vendor_id: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  customer_price: z.coerce.number().int().min(100).max(100000),
  vendor_price: z.coerce.number().int().min(0).max(100000),
  capacity_per_night: z.coerce.number().int().min(1).max(500),
  inclusions: z.array(z.string().trim().min(1).max(80)).optional(),
  is_active: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const tent_types = await getAllTentTypes();
  return NextResponse.json({ tent_types });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const raw = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid tent type fields", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const res = await query(
    `insert into public.tent_types (
       vendor_id, name, customer_price, vendor_price, capacity_per_night, inclusions, is_active, sort_order
     ) values ($1, $2, $3, $4, $5, $6, $7, $8)
     returning *`,
    [
      d.vendor_id,
      d.name,
      d.customer_price,
      d.vendor_price,
      d.capacity_per_night,
      d.inclusions ?? ["Mattress", "Woollen blankets"],
      d.is_active,
      d.sort_order,
    ]
  );
  await syncVendorCapacityFromTentTypes(d.vendor_id);
  return NextResponse.json({ tent_type: res.rows[0] }, { status: 201 });
}
