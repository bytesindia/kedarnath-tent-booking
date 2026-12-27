import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const schema = z.object({
  booking_code: z.string().trim().min(5).max(32),
  razorpay_order_id: z.string().trim().min(4),
  razorpay_payment_id: z.string().trim().min(4),
  razorpay_signature: z.string().trim().min(8),
});

export async function POST(req: NextRequest) {
  try {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return NextResponse.json(
        { error: "Razorpay is not configured." },
        { status: 503 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const { booking_code, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const sigOk =
      expected.length === razorpay_signature.length &&
      crypto.timingSafeEqual(
        Buffer.from(expected, "utf8"),
        Buffer.from(razorpay_signature, "utf8")
      );

    if (!sigOk) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const res = await query(
      `update public.bookings
       set payment_status = 'paid',
           payment_ref = $1,
           amount_paid = expected_upfront_amount,
           booking_status = case
             when booking_status = 'pending_payment' then 'pending_vendor_confirmation'
             else booking_status
           end,
           hold_expires_at = null,
           updated_at = now()
       where booking_code = $2
         and razorpay_order_id = $3
       returning booking_code, payment_status, booking_status, amount_paid`,
      [razorpay_payment_id, booking_code.toUpperCase(), razorpay_order_id]
    );

    if (res.rowCount === 0) {
      return NextResponse.json(
        { error: "Matching booking order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(res.rows[0]);
  } catch (err) {
    console.error("[api/bookings/verify-razorpay]", err);
    return NextResponse.json(
      { error: "Payment verification error. Please call support." },
      { status: 500 }
    );
  }
}
