import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import {
  addDaysIso,
  buildUpiUri,
  generateBookingCode,
  normalizeWhatsappNumber,
  resolveEffectivePaymentMode,
  todayIsoIST,
  toDateOnlyString,
  validateIndianPhone,
  validatePilgrimName,
  validateRegistrationNumber,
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
  tent_type_id: z.string().uuid().optional().nullable(),
  fingerprint_id: z.string().trim().max(80).optional().nullable(),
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
    const nameCheck = validatePilgrimName(input.pilgrim_name);
    if (!nameCheck.valid) {
      return NextResponse.json(
        { error: nameCheck.error, field: "pilgrim_name" },
        { status: 400 }
      );
    }

    const phoneCheck = validateIndianPhone(input.pilgrim_phone);
    if (!phoneCheck.valid) {
      return NextResponse.json(
        { error: phoneCheck.error, field: "pilgrim_phone" },
        { status: 400 }
      );
    }

    if (input.pilgrim_whatsapp && input.pilgrim_whatsapp.trim() !== "") {
      const waCheck = validateIndianPhone(input.pilgrim_whatsapp);
      if (!waCheck.valid) {
        return NextResponse.json(
          {
            error: `WhatsApp number: ${waCheck.error}`,
            field: "pilgrim_whatsapp",
          },
          { status: 400 }
        );
      }
    }

    const regCheck = validateRegistrationNumber(input.registration_number ?? "");
    if (!regCheck.valid) {
      return NextResponse.json(
        { error: regCheck.error, field: "registration_number" },
        { status: 400 }
      );
    }

    const today = todayIsoIST();
    if (input.check_in < today) {
      return NextResponse.json(
        { error: "Check-in date cannot be in the past.", field: "check_in" },
        { status: 400 }
      );
    }
    const maxDate = addDaysIso(today, 365);
    if (input.check_in > maxDate) {
      return NextResponse.json(
        { error: "Please choose a check-in date within the next 12 months.", field: "check_in" },
        { status: 400 }
      );
    }

    const phone = phoneCheck.normalized;
    const whatsapp =
      input.pilgrim_whatsapp && input.pilgrim_whatsapp.trim() !== ""
        ? normalizeWhatsappNumber(validateIndianPhone(input.pilgrim_whatsapp).normalized)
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

      // Soft unpaid-hold rate limit per browser fingerprint (never blocks null/privacy browsers)
      const fpId = input.fingerprint_id?.trim() || "";
      if (fpId.length >= 10) {
        const holdRes = await client.query(
          `select count(*)::int as cnt
           from public.bookings
           where fingerprint_id = $1
             and booking_status = 'pending_payment'
             and payment_status = 'pending'
             and created_at > now() - interval '60 minutes'`,
          [fpId]
        );
        if (Number(holdRes.rows[0]?.cnt ?? 0) >= 2) {
          return {
            rateLimited: true as const,
            supportPhone: String(settings.support_phone || "+917208959079"),
          };
        }
      }

      // If a specific tent_type_id is chosen, resolve exact server-side price, vendor & capacity
      let selectedTentType: {
        id: string;
        vendor_id: string;
        name: string;
        customer_price: number;
        vendor_price: number;
      } | null = null;

      if (input.tent_type_id) {
        const ttRes = await client.query(
          `select tt.id, tt.vendor_id, tt.name, tt.customer_price, tt.vendor_price
           from public.tent_types tt
           join public.vendors v on v.id = tt.vendor_id
           where tt.id = $1 and tt.is_active = true and v.is_active = true
           limit 1`,
          [input.tent_type_id]
        );
        if (ttRes.rowCount === 0) {
          return {
            notFoundTentType: true as const,
          };
        }
        const row = ttRes.rows[0];
        selectedTentType = {
          id: String(row.id),
          vendor_id: String(row.vendor_id),
          name: String(row.name),
          customer_price: Number(row.customer_price),
          vendor_price: Number(row.vendor_price),
        };
      }

      const availRes = selectedTentType
        ? await client.query(
            `select * from public.get_tent_type_availability($1::uuid, $2::date, $3::date)`,
            [selectedTentType.id, input.check_in, lastNight]
          )
        : await client.query(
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

      const rate = selectedTentType
        ? selectedTentType.customer_price
        : Number(settings.rate_per_person_night);
      const vendorRate = selectedTentType
        ? selectedTentType.vendor_price
        : Number(settings.vendor_rate_per_person_night);
      const gstPercent =
        settings.gst_percent !== undefined ? Number(settings.gst_percent) : 18;
      const pct = Number(settings.payment_percent_upfront);
      const subtotalAmount = rate * input.persons * input.nights;
      const gstAmount = Math.round((subtotalAmount * gstPercent) / 100);
      const totalAmount = subtotalAmount + gstAmount;
      const vendorPayable = vendorRate * input.persons * input.nights;
      const platformMargin = subtotalAmount - vendorPayable;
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
          subtotal_amount, gst_percent, gst_amount,
          total_amount, expected_upfront_amount, vendor_payable_amount, platform_margin_amount,
          payment_method, payment_status, razorpay_order_id,
          booking_status, hold_expires_at, fingerprint_id,
          vendor_id, tent_type_id, tent_type_name
        ) values (
          $1, $2, $3, $4,
          $5, $6,
          $7::date, $8, $9::date, $10,
          $11, $12,
          $13, $14, $15,
          $16, $17, $18, $19,
          $20, 'pending', $21,
          'pending_payment', $22::timestamptz, $23,
          $24, $25, $26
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
          subtotalAmount,
          gstPercent,
          gstAmount,
          totalAmount,
          expectedUpfront,
          vendorPayable,
          platformMargin,
          effectiveMode,
          razorpayOrderId,
          holdExpiresAt,
          input.fingerprint_id || null,
          selectedTentType?.vendor_id ?? null,
          selectedTentType?.id ?? null,
          selectedTentType?.name ?? null,
        ]
      );

      const b = insertRes.rows[0];

      // Mark any matching captured lead as converted!
      await client.query(
        `update public.leads
         set status = 'converted',
             converted_booking_code = $1,
             last_step = 'booked',
             name = coalesce(nullif($2, ''), name),
             updated_at = now()
         where phone = $3`,
        [bookingCode, input.pilgrim_name, phone]
      );

      return {
        conflict: false as const,
        booking: {
          booking_code: String(b.booking_code),
          pilgrim_name: String(b.pilgrim_name),
          check_in: toDateOnlyString(b.check_in),
          check_out: toDateOnlyString(b.check_out),
          nights: Number(b.nights),
          persons: Number(b.persons),
          tent_type_id: b.tent_type_id ? String(b.tent_type_id) : null,
          tent_type_name: b.tent_type_name ? String(b.tent_type_name) : null,
          subtotal_amount: Number(b.subtotal_amount),
          gst_percent: Number(b.gst_percent),
          gst_amount: Number(b.gst_amount),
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

    if ("notFoundTentType" in created && created.notFoundTentType) {
      return NextResponse.json(
        { error: "Selected tent type is no longer available. Please choose another option." },
        { status: 400 }
      );
    }

    if ("rateLimited" in created && created.rateLimited) {
      return NextResponse.json(
        {
          error: `You already have 2 pending unpaid booking requests from this device. Please complete payment first, or call us at ${created.supportPhone} for group bookings.`,
        },
        { status: 429 }
      );
    }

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
