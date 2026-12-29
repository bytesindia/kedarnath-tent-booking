import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import {
  isValidIndianPhone,
  normalizeIndianPhone,
  normalizeWhatsappNumber,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

const schema = z.object({
  visitor_id: z.string().trim().min(4).max(80),
  fingerprint_id: z.string().trim().max(80).optional().nullable(),
  phone: z.string().trim().min(10).max(16),
  whatsapp: z.string().trim().max(16).optional().or(z.literal("")),
  name: z.string().trim().max(100).optional().or(z.literal("")),
  preferred_language: z.string().trim().max(16).optional().default("hinglish"),
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  nights: z.coerce.number().int().min(1).max(14).optional().nullable(),
  persons: z.coerce.number().int().min(1).max(50).optional().nullable(),
  estimated_amount: z.coerce.number().int().min(0).max(5000000).optional().nullable(),
  last_step: z.string().trim().max(40).optional().default("entered_phone"),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = schema.safeParse(raw);
    if (!parsed.success || !isValidIndianPhone(parsed.data.phone)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const p = parsed.data;
    const phone = normalizeIndianPhone(p.phone);
    const wa = p.whatsapp ? normalizeWhatsappNumber(p.whatsapp) : null;

    await query(
      `insert into public.leads (
         visitor_id, fingerprint_id, phone, whatsapp, name, preferred_language,
         check_in, nights, persons, estimated_amount, last_step
       ) values (
         $1, nullif($2, ''), $3, $4, nullif($5, ''), $6,
         $7::date, $8, $9, $10, $11
       )
       on conflict (phone) do update set
         visitor_id = excluded.visitor_id,
         fingerprint_id = coalesce(excluded.fingerprint_id, public.leads.fingerprint_id),
         whatsapp = coalesce(nullif(excluded.whatsapp, ''), public.leads.whatsapp),
         name = coalesce(nullif(excluded.name, ''), public.leads.name),
         preferred_language = excluded.preferred_language,
         check_in = coalesce(excluded.check_in, public.leads.check_in),
         nights = coalesce(excluded.nights, public.leads.nights),
         persons = coalesce(excluded.persons, public.leads.persons),
         estimated_amount = coalesce(excluded.estimated_amount, public.leads.estimated_amount),
         last_step = case
           when public.leads.status = 'converted' then public.leads.last_step
           else excluded.last_step
         end,
         updated_at = now()`,
      [
        p.visitor_id,
        p.fingerprint_id ?? "",
        phone,
        wa,
        p.name ?? "",
        p.preferred_language,
        p.check_in ?? null,
        p.nights ?? null,
        p.persons ?? null,
        p.estimated_amount ?? null,
        p.last_step,
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/leads/capture]", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
