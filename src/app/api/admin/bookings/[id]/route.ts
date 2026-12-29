import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { mapBookingRow } from "@/lib/data";
import { addDaysIso, toDateOnlyString } from "@/lib/utils";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  payment_status: z
    .enum([
      "pending",
      "verification_pending",
      "paid",
      "partially_refunded",
      "refunded",
      "failed",
    ])
    .optional(),
  amount_paid: z.coerce.number().int().min(0).optional(),
  payment_ref: z.string().trim().max(64).optional().nullable(),
  booking_status: z
    .enum([
      "pending_payment",
      "pending_vendor_confirmation",
      "confirmed",
      "cancelled",
      "completed",
    ])
    .optional(),
  vendor_id: z.string().uuid().optional().nullable(),
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  nights: z.coerce.number().int().min(1).max(14).optional(),
  persons: z.coerce.number().int().min(1).max(50).optional(),
  actual_room_deduction: z.coerce.number().int().min(0).optional(),
  refund_amount: z.coerce.number().int().min(0).optional(),
  refund_reason: z.string().trim().max(300).optional().nullable(),
  refund_request_status: z
    .enum(["none", "requested", "approved", "rejected", "processed"])
    .optional(),
  refund_payout_ref: z.string().trim().max(80).optional().nullable(),
  admin_notes: z.string().trim().max(1000).optional().nullable(),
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
    return NextResponse.json({ error: "Invalid booking id" }, { status: 400 });
  }

  const raw = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update fields", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const patch = parsed.data;

  try {
    const outcome = await withTransaction(async (client) => {
      await client.query(`select pg_advisory_xact_lock(78912345)`);

      const curRes = await client.query(
        `select * from public.bookings where id = $1 for update`,
        [id]
      );
      if (curRes.rowCount === 0) {
        return { error: "Booking not found", status: 404 as const };
      }
      const cur = curRes.rows[0];

      const nextVendorId =
        patch.vendor_id !== undefined ? patch.vendor_id : cur.vendor_id;
      const nextStatus = patch.booking_status ?? cur.booking_status;
      const nextCheckIn = patch.check_in ?? toDateOnlyString(cur.check_in);
      const nextNights = patch.nights ?? Number(cur.nights);
      const nextPersons = patch.persons ?? Number(cur.persons);
      const nextCheckOut = addDaysIso(nextCheckIn, nextNights);

      if (nextStatus === "confirmed" && !nextVendorId) {
        return {
          error:
            "Assign a tent owner before marking booking as Confirmed (2-step rule).",
          status: 400 as const,
        };
      }

      // If dates or guest count changed on an active booking, re-check availability excluding this booking
      const datesChanged =
        patch.check_in !== undefined ||
        patch.nights !== undefined ||
        patch.persons !== undefined;
      if (
        datesChanged &&
        nextStatus !== "cancelled"
      ) {
        const lastNight = addDaysIso(nextCheckIn, nextNights - 1);
        const availRes = await client.query(
          `select * from public.get_night_availability($1::date, $2::date)`,
          [nextCheckIn, lastNight]
        );
        const curCheckIn = toDateOnlyString(cur.check_in);
        const curCheckOut = toDateOnlyString(cur.check_out);

        for (const r of availRes.rows) {
          const d = toDateOnlyString(r.night_date);
          const curCovers =
            cur.booking_status !== "cancelled" &&
            d >= curCheckIn &&
            d < curCheckOut;
          const freeForThis =
            Number(r.remaining_count) + (curCovers ? Number(cur.persons) : 0);
          if (freeForThis < nextPersons) {
            return {
              error: `Not enough capacity on ${d} (${freeForThis} available).`,
              status: 409 as const,
            };
          }
        }
      }

      const rate = Number(cur.rate_per_person_night);
      const vendorRate = Number(cur.vendor_rate_per_person_night);
      const gstPercent =
        cur.gst_percent !== undefined ? Number(cur.gst_percent) : 18;
      const subtotalAmount = rate * nextPersons * nextNights;
      const gstAmount = Math.round((subtotalAmount * gstPercent) / 100);
      const totalAmount = subtotalAmount + gstAmount;
      const vendorPayable = vendorRate * nextPersons * nextNights;
      const platformMargin = subtotalAmount - vendorPayable;

      let amountPaid =
        patch.amount_paid !== undefined
          ? patch.amount_paid
          : Number(cur.amount_paid);
      let paymentStatus = patch.payment_status ?? String(cur.payment_status);

      // If admin explicitly marks payment as paid without passing amount_paid, fill expected total
      if (patch.payment_status === "paid" && patch.amount_paid === undefined && amountPaid === 0) {
        amountPaid = Number(cur.expected_upfront_amount);
      }

      const actualRoomDeduction =
        patch.actual_room_deduction !== undefined
          ? patch.actual_room_deduction
          : Number(cur.actual_room_deduction);

      let refundAmount =
        patch.refund_amount !== undefined
          ? patch.refund_amount
          : Number(cur.refund_amount);

      if (
        patch.booking_status === "cancelled" &&
        patch.refund_amount === undefined &&
        amountPaid > 0
      ) {
        refundAmount = Math.max(amountPaid - actualRoomDeduction, 0);
      }
      refundAmount = Math.min(refundAmount, amountPaid);

      if (patch.payment_status === undefined && patch.booking_status === "cancelled" && amountPaid > 0) {
        paymentStatus =
          refundAmount >= amountPaid
            ? "refunded"
            : refundAmount > 0
            ? "partially_refunded"
            : paymentStatus;
      }

      const vendorConfirmedAt =
        nextStatus === "confirmed" && !cur.vendor_confirmed_at
          ? new Date().toISOString()
          : cur.vendor_confirmed_at;

      const nextRefundReqStatus =
        patch.refund_request_status ?? String(cur.refund_request_status || "none");
      const nextRefundProcessedAt =
        nextRefundReqStatus === "processed" && !cur.refund_processed_at
          ? new Date().toISOString()
          : cur.refund_processed_at;

      const updated = await client.query(
        `update public.bookings
         set payment_status = $1,
             amount_paid = $2,
             payment_ref = $3,
             booking_status = $4,
             vendor_id = $5,
             vendor_confirmed_at = $6,
             check_in = $7::date,
             nights = $8,
             check_out = $9::date,
             persons = $10,
             subtotal_amount = $22,
             gst_amount = $23,
             total_amount = $11,
             vendor_payable_amount = $12,
             platform_margin_amount = $13,
             actual_room_deduction = $14,
             refund_amount = $15,
             refund_reason = $16,
             refund_request_status = $17,
             refund_payout_ref = $18,
             refund_processed_at = $19,
             admin_notes = $20,
             hold_expires_at = case when $4 in ('pending_vendor_confirmation', 'confirmed', 'completed', 'cancelled') then null else hold_expires_at end,
             updated_at = now()
         where id = $21
         returning id`,
        [
          paymentStatus,
          amountPaid,
          patch.payment_ref !== undefined ? patch.payment_ref : cur.payment_ref,
          nextStatus,
          nextVendorId,
          vendorConfirmedAt,
          nextCheckIn,
          nextNights,
          nextCheckOut,
          nextPersons,
          totalAmount,
          vendorPayable,
          platformMargin,
          actualRoomDeduction,
          refundAmount,
          patch.refund_reason !== undefined ? patch.refund_reason : cur.refund_reason,
          nextRefundReqStatus,
          patch.refund_payout_ref !== undefined
            ? patch.refund_payout_ref
            : cur.refund_payout_ref,
          nextRefundProcessedAt,
          patch.admin_notes !== undefined ? patch.admin_notes : cur.admin_notes,
          id,
          subtotalAmount,
          gstAmount,
        ]
      );

      const joined = await client.query(
        `select b.*,
           v.name as vendor_name,
           v.camp_name as vendor_camp_name,
           v.phone as vendor_phone,
           v.whatsapp as vendor_whatsapp,
           v.location as vendor_location,
           v.distance_from_temple_m as vendor_distance_from_temple_m
         from public.bookings b
         left join public.vendors v on v.id = b.vendor_id
         where b.id = $1`,
        [updated.rows[0].id]
      );

      return { booking: mapBookingRow(joined.rows[0]) };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    return NextResponse.json({ booking: outcome.booking });
  } catch (err) {
    console.error("[api/admin/bookings/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update booking." }, { status: 500 });
  }
}
