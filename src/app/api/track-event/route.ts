import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = [
  "page_view",
  "language_selected",
  "language_changed",
  "date_changed",
  "nights_changed",
  "persons_changed",
  "name_entered",
  "phone_captured",
  "whatsapp_clicked",
  "call_clicked",
  "booking_submitted",
  "booking_failed",
  "payment_opened",
  "utr_submitted",
  "razorpay_paid",
  "refund_requested",
  "track_viewed",
  "track_searched",
] as const;

const schema = z.object({
  visitor_id: z.string().trim().min(4).max(80),
  fingerprint_id: z.string().trim().max(80).optional().nullable(),
  event_type: z.enum(ALLOWED_EVENTS),
  page_path: z.string().trim().max(120).optional().default("/"),
  language: z.string().trim().max(16).optional().nullable(),
  referrer: z.string().trim().max(240).optional().nullable(),
  meta: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const p = parsed.data;

    await query(
      `insert into public.visitor_events (visitor_id, fingerprint_id, event_type, page_path, language, referrer, meta)
       values ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [
        p.visitor_id,
        p.fingerprint_id || null,
        p.event_type,
        p.page_path,
        p.language ?? null,
        p.referrer ?? null,
        JSON.stringify(p.meta ?? {}).slice(0, 1000),
      ]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/track-event]", err);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
