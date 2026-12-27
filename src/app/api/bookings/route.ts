import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import {
  addDaysIso,
  buildUpiUri,
  generateBookingCode,
  isValidIndianPhone,
  normalizeIndianPhone,
  normalizeWhatsappNumber,
  resolveEffectivePaymentMode,
  todayIsoIST,
  toDateOnlyString,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

const createBookingSchema = z.object({
  pilgrim_name: z.string().trim().min(2).max(100),
  pilgrim_phone: z.string().trim().min(10).max(15),
  pilgrim_whatsapp: z.string().trim().max(15).optional().or(z.literal("")),
  registration_number: z.string().trim().max(64).optional().or(z.literal("")),
  preferred_language: z.string().trim().max(16).optional().default("hi"),
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nights: z.coerce.number().int().min(1).max(14),
  persons: z.coerce.number().int().min(1).max(50),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = createBookingSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your booking details.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (!isValidIndianPhone(input.pilgrim_phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    const today = todayIsoIST();
    if (input.check_in < today) {
      return NextResponse.json(
        { error: "Check-in date cannot be in the past." },
        { status: 400 }
      );
    }

    const phone = normalizeIndianPhone(input.pilgrim_phone);
    const whatsapp = input.pilgrim_whatsapp
      ? normalizeWhatsappNumber(input.pilgrim_whatsapp)
      : `91${phone}`;
    const checkOut = addDaysIso(input.check_in, input.nights);
    const lastNight = addDaysIso(input.check_in, input.nights - 1);

    const created = await withTransaction(async (client) => {
      // Serialize concurrent booking capacity checks across identical dates
      await client.query(`select pg_advisory_xact_lock(78912345)`);

      const settingsRes = await client.query(
        `select * from public.site_settings where id = 1 limit 1`
      );
      if (settingsRes.rowCount === 0) {
        throw new Error("SETTINGS_MISSING");
      }
      const settings = settingsRes.rows[0];

      const availRes = await client.query(
        `select * from public.get_night_availability($1::date, $2::date)`,
        [input.check_in, lastNight]
      );
      const minRemaining = availRes.rows.reduce(
        (min, r) => Math.min(min, Number(r.remaining_count)),
        Number.POSITIVE_INFINITY
      );

      if (!Number.isFinite(minRemaining) || minRemaining < input.persons) {
        return {
          conflict: true as const,
          remaining: Number.isFinite(minRemaining) ? Math.max(minRemaining, 0) : 0,
        };
      }

      const rate = Number(settings.rate_per_person_night);
      const vendorRate = Number(settings.vendor_rate_per_person_night);
      const pct = Number(settings.payment_percent_upfront);
      const totalAmount = rate * input.persons * input.nights;
      const vendorPayable = vendorRate * input.persons * input.nights;
      const platformMargin = totalAmount - vendorPayable;
      const expectedUpfront = Math.round((totalAmount * pct) / 100);
      const effectiveMode = resolveEffectivePaymentMode(settings.payment_mode);

      let bookingCode = generateBookingCode();
      for (let i = 0; i < 4; i++) {
        const dup = await client.query(
          `select 1 from public.bookings where booking_code = $1`,
          [bookingCode]
        );
        if (dup.rowCount === 0) break;
        bookingCode = generateBookingCode();
      }

      const holdExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      let razorpayOrderId: string | null = null;
      if (effectiveMode === "razorpay") {
        const keyId = process.env.RAZORPAY_KEY_ID!;
        const keySecret = process.env.RAZORPAY_KEY_SECRET!;
        const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Basic ${authHeader}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: expectedUpfront * 100, // paise
            currency: "INR",
            receipt: bookingCode,
            notes: {
              booking_code: bookingCode,
              check_in: input.check_in,
              persons: String(input.persons),
              nights: String(input.nights),
            },
          }),
        });
        if (!orderRes.ok) {
          throw new Error(`RAZORPAY_ORDER_FAILED_${orderRes.status}`);
        }
        const orderData = (await orderRes.json()) as { id: string };
        razorpayOrderId = orderData.id;
      }

      const insertRes = await client.query(
        `insert into public.bookings (
          booking_code, pilgrim_name, pilgrim_phone, pilgrim_whatsapp,
          registration_number, preferred_language,
          check_in, nights, check_out, persons,
          rate_per_person_night, vendor_rate_per_person_night,
          total_amount, expected_upfront_amount, vendor_payable_amount, platform_margin_amount,
          payment_method, payment_status, razorpay_order_id,
          booking_status, hold_expires_at
        ) values (
          $1, $2, $3, $4,
          $5, $6,
          $7::date, $8, $9::date, $10,
          $11, $12,
          $13, $14, $15, $16,
          $17, 'pending', $18,
          'pending_payment', $19::timestamptz
        ) returning *`,
        [
          bookingCode,
          input.pilgrim_name,
          phone,
          whatsapp,
          input.registration_number || null,
          input.preferred_language,
          input.check_in,
          input.nights,
          checkOut,
          input.persons,
          rate,
          vendorRate,
          totalAmount,
          expectedUpfront,
          vendorPayable,
          platformMargin,
          effectiveMode,
          razorpayOrderId,
          holdExpiresAt,
        ]
      );

      const b = insertRes.rows[0];
      return {
        conflict: false as const,
        booking: {
          booking_code: String(b.booking_code),
          pilgrim_name: String(b.pilgrim_name),
          check_in: toDateOnlyString(b.check_in),
          check_out: toDateOnlyString(b.check_out),
          nights: Number(b.nights),
          persons: Number(b.persons),
          total_amount: Number(b.total_amount),
          expected_upfront_amount: Number(b.expected_upfront_amount),
          payment_method: effectiveMode,
          razorpay_order_id: razorpayOrderId,
          razorpay_key_id:
            effectiveMode === "razorpay" ? process.env.RAZORPAY_KEY_ID ?? null : null,
          hold_expires_at: String(b.hold_expires_at),
          upi:
            effectiveMode === "upi_manual"
              ? {
                  upi_id: String(settings.upi_id),
                  payee_name: String(settings.upi_payee_name),
                  uri: buildUpiUri({
                    upiId: String(settings.upi_id),
                    payeeName: String(settings.upi_payee_name),
                    amount: expectedUpfront,
                    note: `Kedarnath Tent ${bookingCode}`,
                  }),
                }
              : null,
        },
      };
    });

    if (created.conflict) {
      return NextResponse.json(
        {
          error: `Only ${created.remaining} spot(s) left for these dates.`,
          remaining: created.remaining,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(created.booking, { status: 201 });
  } catch (err) {
    console.error("[api/bookings POST]", err);
    return NextResponse.json(
      { error: "Unable to create booking right now. Please call us directly." },
      { status: 500 }
    );
  }
}
