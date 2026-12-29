import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import { normalizeIndianPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

const schema = z.object({
  booking_code: z.string().trim().min(5).max(32),
  pilgrim_phone: z.string().trim().min(10).max(15),
  reason: z.string().trim().min(5).max(400),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please select or enter a valid reason (at least 5 characters)." },
        { status: 400 }
      );
    }

    const code = parsed.data.booking_code.toUpperCase();
    const phone = normalizeIndianPhone(parsed.data.pilgrim_phone);
    const reason = parsed.data.reason.trim();

    const result = await withTransaction(async (client) => {
      const res = await client.query(
        `select * from public.bookings
         where booking_code = $1 and pilgrim_phone = $2
         for update`,
        [code, phone]
      );

      if (res.rowCount === 0) {
        return { error: "Booking not found for this ID and mobile number.", status: 404 as const };
      }

      const b = res.rows[0];
      if (b.payment_status === "pending" && Number(b.amount_paid) === 0) {
        return {
          error: "No payment has been completed yet for this booking, so no refund is needed.",
          status: 400 as const,
        };
      }
      if (b.refund_request_status === "requested") {
        return {
          error: "A refund request for this booking is already under review.",
          status: 409 as const,
        };
      }
      if (
        b.refund_request_status === "processed" ||
        b.payment_status === "refunded"
      ) {
        return {
          error: "Refund for this booking has already been processed.",
          status: 409 as const,
        };
      }

      const upd = await client.query(
        `update public.bookings
         set refund_request_status = 'requested',
             refund_request_reason = $1,
             refund_requested_at = now(),
             updated_at = now()
         where id = $2
         returning booking_code, refund_request_status, refund_request_reason, refund_requested_at`,
        [reason, b.id]
      );

      return { status: 200 as const, data: upd.rows[0] };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      ok: true,
      refund_request_status: String(result.data.refund_request_status),
      refund_request_reason: String(result.data.refund_request_reason),
      refund_requested_at: String(result.data.refund_requested_at),
      message:
        "Refund request submitted. As per policy, approved refunds will be transferred directly to your original payment mode.",
    });
  } catch (err) {
    console.error("[api/bookings/refund-request POST]", err);
    return NextResponse.json(
      { error: "Unable to submit refund request right now. Please call or WhatsApp us." },
      { status: 500 }
    );
  }
}
