import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import { normalizeIndianPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

const schema = z.object({
  booking_code: z.string().trim().min(5).max(32),
  pilgrim_phone: z.string().trim().min(10).max(15),
  utr: z.string().trim().min(6).max(64),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter valid booking ID, mobile number, and UTR reference." },
        { status: 400 }
      );
    }

    const code = parsed.data.booking_code.toUpperCase();
    const phone = normalizeIndianPhone(parsed.data.pilgrim_phone);

    const res = await query(
      `update public.bookings
       set payment_ref = $1,
           payment_status = 'verification_pending',
           booking_status = case
             when booking_status = 'pending_payment' then 'pending_vendor_confirmation'
             else booking_status
           end,
           hold_expires_at = null,
           updated_at = now()
       where booking_code = $2
         and pilgrim_phone = $3
         and booking_status in ('pending_payment', 'pending_vendor_confirmation')
       returning booking_code, payment_status, booking_status, payment_ref`,
      [parsed.data.utr, code, phone]
    );

    if (res.rowCount === 0) {
      return NextResponse.json(
        { error: "Booking not found or already finalized." },
        { status: 404 }
      );
    }

    return NextResponse.json(res.rows[0]);
  } catch (err) {
    console.error("[api/bookings/submit-utr]", err);
    return NextResponse.json(
      { error: "Unable to submit UTR. Please contact us on WhatsApp." },
      { status: 500 }
    );
  }
}
