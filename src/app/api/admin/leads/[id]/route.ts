import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  status: z.enum(["new", "contacted", "converted", "not_interested"]).optional(),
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
    return NextResponse.json({ error: "Invalid lead id" }, { status: 400 });
  }

  const raw = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  const cur = await query(`select * from public.leads where id = $1`, [id]);
  if (cur.rowCount === 0) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  const c = cur.rows[0];
  const p = parsed.data;

  const res = await query(
    `update public.leads
     set status = $1,
         notes = $2,
         updated_at = now()
     where id = $3
     returning *`,
    [p.status ?? c.status, p.notes !== undefined ? p.notes : c.notes, id]
  );
  return NextResponse.json({ lead: res.rows[0] });
}
