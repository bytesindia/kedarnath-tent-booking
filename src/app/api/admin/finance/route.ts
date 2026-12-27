import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [summaryRes, vendorLedgerRes, monthlyRes, payoutsRes] = await Promise.all([
    query(`
      select
        coalesce(sum(amount_paid), 0)::int as gross_collected,
        coalesce(sum(refund_amount), 0)::int as total_refunded,
        coalesce(sum(case when booking_status in ('confirmed', 'completed') then vendor_payable_amount else 0 end), 0)::int as vendor_payable_total,
        coalesce(sum(case when booking_status in ('confirmed', 'completed') then platform_margin_amount else 0 end), 0)::int as confirmed_margin_total,
        coalesce(sum(case when booking_status in ('confirmed', 'completed') then persons * nights else 0 end), 0)::int as confirmed_bed_nights,
        count(*) filter (where booking_status = 'confirmed')::int as confirmed_bookings,
        count(*) filter (where booking_status = 'pending_vendor_confirmation')::int as pending_confirmations,
        count(*) filter (where booking_status = 'cancelled')::int as cancelled_bookings
      from public.bookings
    `),
    query(`
      select
        v.id as vendor_id,
        v.name as vendor_name,
        v.camp_name,
        coalesce(b.payable, 0)::int as total_payable,
        coalesce(b.bed_nights, 0)::int as bed_nights,
        coalesce(p.paid, 0)::int as total_paid,
        (coalesce(b.payable, 0) - coalesce(p.paid, 0))::int as pending_balance
      from public.vendors v
      left join (
        select vendor_id,
               sum(vendor_payable_amount) as payable,
               sum(persons * nights) as bed_nights
        from public.bookings
        where booking_status in ('confirmed', 'completed')
          and vendor_id is not null
        group by vendor_id
      ) b on b.vendor_id = v.id
      left join (
        select vendor_id, sum(amount) as paid
        from public.vendor_payouts
        group by vendor_id
      ) p on p.vendor_id = v.id
      order by pending_balance desc, v.camp_name asc
    `),
    query(`
      select
        to_char(check_in, 'YYYY-MM') as month,
        count(*)::int as bookings_count,
        coalesce(sum(persons * nights), 0)::int as bed_nights,
        coalesce(sum(total_amount), 0)::int as gross_booking_value,
        coalesce(sum(amount_paid - refund_amount), 0)::int as net_collected,
        coalesce(sum(vendor_payable_amount), 0)::int as vendor_payable,
        coalesce(sum(platform_margin_amount), 0)::int as margin
      from public.bookings
      where booking_status in ('confirmed', 'completed')
      group by to_char(check_in, 'YYYY-MM')
      order by month asc
    `),
    query(`
      select
        p.id, p.vendor_id, p.amount,
        p.period_start::text as period_start,
        p.period_end::text as period_end,
        p.payment_mode, p.reference, p.notes, p.paid_at, p.created_at,
        v.name as vendor_name, v.camp_name as vendor_camp_name
      from public.vendor_payouts p
      join public.vendors v on v.id = p.vendor_id
      order by p.paid_at desc
      limit 100
    `),
  ]);

  const totalPayoutsSent = vendorLedgerRes.rows.reduce(
    (sum, r) => sum + Number(r.total_paid),
    0
  );

  return NextResponse.json({
    summary: {
      ...summaryRes.rows[0],
      total_payouts_sent: totalPayoutsSent,
      vendor_pending_total:
        Number(summaryRes.rows[0].vendor_payable_total) - totalPayoutsSent,
    },
    vendorLedger: vendorLedgerRes.rows,
    monthly: monthlyRes.rows,
    payouts: payoutsRes.rows,
  });
}

const payoutSchema = z.object({
  vendor_id: z.string().uuid(),
  amount: z.coerce.number().int().min(1).max(10000000),
  period_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  period_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  payment_mode: z.enum(["upi", "bank_transfer", "cash"]).default("upi"),
  reference: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const raw = await req.json().catch(() => null);
  const parsed = payoutSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payout entry", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const p = parsed.data;
  const res = await query(
    `insert into public.vendor_payouts (
       vendor_id, amount, period_start, period_end, payment_mode, reference, notes
     ) values ($1, $2, $3::date, $4::date, $5, $6, $7)
     returning *`,
    [
      p.vendor_id,
      p.amount,
      p.period_start || null,
      p.period_end || null,
      p.payment_mode,
      p.reference || null,
      p.notes || null,
    ]
  );

  return NextResponse.json({ payout: res.rows[0] }, { status: 201 });
}
