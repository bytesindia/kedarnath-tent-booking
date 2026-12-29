import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { query } from "@/lib/db";
import type { PublicBookingStatus } from "@/lib/types";
import { normalizeIndianPhone, toDateOnlyString } from "@/lib/utils";

export const dynamic = "force-dynamic";

const schema = z.object({
  booking_code: z.string().trim().min(5).max(32),
  pilgrim_phone: z.string().trim().min(10).max(15),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter valid Booking ID and 10-digit mobile number." },
        { status: 400 }
      );
    }

    const code = parsed.data.booking_code.toUpperCase();
    const phone = normalizeIndianPhone(parsed.data.pilgrim_phone);

    const res = await query(
      `select
         b.*,
         v.camp_name as vendor_camp_name,
         v.name as vendor_name,
         v.phone as vendor_phone,
         v.whatsapp as vendor_whatsapp,
         v.location as vendor_location,
         v.distance_from_temple_m as vendor_distance_from_temple_m
       from public.bookings b
       left join public.vendors v on v.id = b.vendor_id
       where b.booking_code = $1 and b.pilgrim_phone = $2
       limit 1`,
      [code, phone]
    );

    if (res.rowCount === 0) {
      return NextResponse.json(
        { error: "No booking found with that ID and mobile number." },
        { status: 404 }
      );
    }

    const r = res.rows[0];
    const isConfirmed =
      r.booking_status === "confirmed" || r.booking_status === "completed";

    const payload: PublicBookingStatus = {
      booking_code: String(r.booking_code),
      pilgrim_name: String(r.pilgrim_name),
      check_in: toDateOnlyString(r.check_in),
      nights: Number(r.nights),
      check_out: toDateOnlyString(r.check_out),
      persons: Number(r.persons),
      total_amount: Number(r.total_amount),
      expected_upfront_amount: Number(r.expected_upfront_amount),
      amount_paid: Number(r.amount_paid),
      payment_method: String(r.payment_method) as PublicBookingStatus["payment_method"],
      payment_status: String(r.payment_status) as PublicBookingStatus["payment_status"],
      booking_status: String(r.booking_status) as PublicBookingStatus["booking_status"],
      payment_ref: r.payment_ref ? String(r.payment_ref) : null,
      actual_room_deduction: Number(r.actual_room_deduction),
      refund_amount: Number(r.refund_amount),
      refund_reason: r.refund_reason ? String(r.refund_reason) : null,
      refund_request_status: (r.refund_request_status
        ? String(r.refund_request_status)
        : "none") as PublicBookingStatus["refund_request_status"],
      refund_request_reason: r.refund_request_reason
        ? String(r.refund_request_reason)
        : null,
      refund_requested_at: r.refund_requested_at
        ? String(r.refund_requested_at)
        : null,
      refund_processed_at: r.refund_processed_at
        ? String(r.refund_processed_at)
        : null,
      refund_payout_ref: r.refund_payout_ref ? String(r.refund_payout_ref) : null,
      hold_expires_at: r.hold_expires_at ? String(r.hold_expires_at) : null,
      created_at: String(r.created_at),
      // Only reveal vendor contact info once admin confirms with vendor!
      vendor:
        isConfirmed && r.vendor_camp_name
          ? {
              camp_name: String(r.vendor_camp_name),
              owner_name: String(r.vendor_name),
              phone: String(r.vendor_phone),
              whatsapp: String(r.vendor_whatsapp),
              location: String(r.vendor_location),
              distance_from_temple_m: Number(r.vendor_distance_from_temple_m),
            }
          : null,
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[api/bookings/track]", err);
    return NextResponse.json(
      { error: "Unable to look up booking right now." },
      { status: 500 }
    );
  }
}
