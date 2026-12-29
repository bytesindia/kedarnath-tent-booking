import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { toDateOnlyString } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [leadsRes, funnelRes, eventsRes] = await Promise.all([
    query(`
      select
        l.*,
        case when l.fingerprint_id is not null then coalesce(ev.event_count, 0) else 0 end as device_event_count,
        case when l.fingerprint_id is not null then coalesce(lp.phone_count, 0) else 0 end as device_phone_count
      from public.leads l
      left join (
        select fingerprint_id, count(*)::int as event_count
        from public.visitor_events
        where fingerprint_id is not null
        group by fingerprint_id
      ) ev on ev.fingerprint_id = l.fingerprint_id
      left join (
        select fingerprint_id, count(distinct phone)::int as phone_count
        from public.leads
        where fingerprint_id is not null
        group by fingerprint_id
      ) lp on lp.fingerprint_id = l.fingerprint_id
      order by
        case when l.status = 'new' then 0
             when l.status = 'contacted' then 1
             when l.status = 'not_interested' then 2
             else 3 end,
        l.updated_at desc
      limit 300
    `),
    query(`
      select
        count(distinct visitor_id) filter (where event_type = 'page_view')::int as visitors,
        count(distinct visitor_id) filter (where event_type in ('date_changed', 'nights_changed', 'persons_changed', 'name_entered'))::int as engaged,
        count(distinct visitor_id) filter (where event_type = 'phone_captured')::int as phone_captured,
        count(distinct visitor_id) filter (where event_type = 'booking_submitted')::int as bookings_started,
        count(distinct visitor_id) filter (where event_type in ('utr_submitted', 'razorpay_paid'))::int as payments_completed,
        count(distinct visitor_id) filter (where event_type = 'whatsapp_clicked')::int as whatsapp_clicks,
        count(distinct visitor_id) filter (where event_type = 'call_clicked')::int as call_clicks
      from public.visitor_events
    `),
    query(`
      select id, visitor_id, event_type, page_path, language, referrer, meta, created_at
      from public.visitor_events
      order by created_at desc
      limit 80
    `),
  ]);

  const leads = leadsRes.rows.map((r) => ({
    ...r,
    status: String(r.status),
    check_in: r.check_in ? toDateOnlyString(r.check_in) : null,
  }));

  const abandonedCount = leads.filter(
    (l) => l.status === "new" || l.status === "contacted"
  ).length;

  return NextResponse.json({
    leads,
    abandonedCount,
    funnel: funnelRes.rows[0] ?? {},
    events: eventsRes.rows,
  });
}
