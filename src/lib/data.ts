import { query } from "./db";
import type {
  Booking,
  NightAvailability,
  PublicTentType,
  PublicVendor,
  SiteSettings,
  TentType,
  Vendor,
} from "./types";
import { toDateOnlyString } from "./utils";

function mapSettings(row: Record<string, unknown>): SiteSettings {
  return {
    id: Number(row.id),
    brand_name: String(row.brand_name),
    tagline: String(row.tagline),
    rate_per_person_night: Number(row.rate_per_person_night),
    vendor_rate_per_person_night: Number(row.vendor_rate_per_person_night),
    gst_percent: row.gst_percent !== undefined ? Number(row.gst_percent) : 18,
    payment_percent_upfront: Number(row.payment_percent_upfront),
    payment_mode: String(row.payment_mode) as SiteSettings["payment_mode"],
    upi_id: String(row.upi_id),
    upi_payee_name: String(row.upi_payee_name),
    support_phone: String(row.support_phone),
    support_whatsapp: String(row.support_whatsapp),
    instagram_handle: String(row.instagram_handle),
    season_start: toDateOnlyString(row.season_start),
    season_end: toDateOnlyString(row.season_end),
    opening_announcement_date: toDateOnlyString(row.opening_announcement_date),
    official_registration_url: String(row.official_registration_url),
    check_in_time: String(row.check_in_time),
    check_out_time: String(row.check_out_time),
    inclusions_summary: String(row.inclusions_summary),
    refund_policy_summary: String(row.refund_policy_summary),
    show_sample_photo_notice: Boolean(row.show_sample_photo_notice),
    updated_at: String(row.updated_at),
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const res = await query(`select * from public.site_settings where id = 1 limit 1`);
  if (res.rowCount === 0) {
    throw new Error("Site settings row (id=1) is missing. Run migrations.");
  }
  return mapSettings(res.rows[0]);
}

export async function getPublicVendors(): Promise<PublicVendor[]> {
  const res = await query(`select * from public.get_public_vendors()`);
  return res.rows.map((r) => ({
    id: String(r.id),
    camp_name: String(r.camp_name),
    location: String(r.location),
    distance_from_temple_m: Number(r.distance_from_temple_m),
    capacity_per_night: Number(r.capacity_per_night),
    inclusions: Array.isArray(r.inclusions) ? r.inclusions.map(String) : [],
    photo_urls: Array.isArray(r.photo_urls) ? r.photo_urls.map(String) : [],
    is_sample: Boolean(r.is_sample),
  }));
}

export async function getPublicTentTypes(): Promise<PublicTentType[]> {
  const res = await query(`select * from public.get_public_tent_types()`);
  return res.rows.map((r) => ({
    id: String(r.id),
    vendor_id: String(r.vendor_id),
    camp_name: String(r.camp_name),
    location: String(r.location),
    distance_from_temple_m: Number(r.distance_from_temple_m),
    photo_urls: Array.isArray(r.photo_urls) ? r.photo_urls.map(String) : [],
    is_sample: Boolean(r.is_sample),
    name: String(r.name),
    customer_price: Number(r.customer_price),
    capacity_per_night: Number(r.capacity_per_night),
    inclusions: Array.isArray(r.inclusions) ? r.inclusions.map(String) : [],
    sort_order: Number(r.sort_order ?? 0),
  }));
}

export async function getAllTentTypes(): Promise<TentType[]> {
  const res = await query(
    `select * from public.tent_types order by sort_order asc, customer_price asc, created_at asc`
  );
  return res.rows.map((r) => ({
    id: String(r.id),
    vendor_id: String(r.vendor_id),
    name: String(r.name),
    customer_price: Number(r.customer_price),
    vendor_price: Number(r.vendor_price),
    capacity_per_night: Number(r.capacity_per_night),
    inclusions: Array.isArray(r.inclusions) ? r.inclusions.map(String) : [],
    is_active: Boolean(r.is_active),
    sort_order: Number(r.sort_order ?? 0),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

export async function getAllVendors(): Promise<Vendor[]> {
  const [res, tentTypes] = await Promise.all([
    query(
      `select * from public.vendors order by is_active desc, distance_from_temple_m asc, created_at asc`
    ),
    getAllTentTypes(),
  ]);
  const byVendor = new Map<string, TentType[]>();
  for (const tt of tentTypes) {
    const list = byVendor.get(tt.vendor_id) ?? [];
    list.push(tt);
    byVendor.set(tt.vendor_id, list);
  }
  return res.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    camp_name: String(r.camp_name),
    phone: String(r.phone),
    whatsapp: String(r.whatsapp),
    location: String(r.location),
    distance_from_temple_m: Number(r.distance_from_temple_m),
    capacity_per_night: Number(r.capacity_per_night),
    inclusions: Array.isArray(r.inclusions) ? r.inclusions.map(String) : [],
    photo_urls: Array.isArray(r.photo_urls) ? r.photo_urls.map(String) : [],
    is_active: Boolean(r.is_active),
    is_sample: Boolean(r.is_sample),
    notes: r.notes ? String(r.notes) : null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    tent_types: byVendor.get(String(r.id)) ?? [],
  }));
}

export async function getTentTypeAvailability(
  tentTypeId: string,
  startDate: string,
  endDate: string
): Promise<NightAvailability[]> {
  const res = await query(
    `select * from public.get_tent_type_availability($1::uuid, $2::date, $3::date)`,
    [tentTypeId, startDate, endDate]
  );
  return res.rows.map((r) => ({
    night_date: toDateOnlyString(r.night_date),
    total_capacity: Number(r.total_capacity),
    booked_count: Number(r.booked_count),
    held_count: Number(r.held_count),
    remaining_count: Number(r.remaining_count),
  }));
}

export async function syncVendorCapacityFromTentTypes(vendorId: string): Promise<void> {
  await query(
    `update public.vendors v
     set capacity_per_night = coalesce(
       (select sum(tt.capacity_per_night)::int from public.tent_types tt where tt.vendor_id = v.id and tt.is_active = true),
       v.capacity_per_night
     ),
     updated_at = now()
     where v.id = $1`,
    [vendorId]
  );
}

export async function getNightAvailability(
  startDate: string,
  endDate: string
): Promise<NightAvailability[]> {
  const res = await query(
    `select * from public.get_night_availability($1::date, $2::date)`,
    [startDate, endDate]
  );
  return res.rows.map((r) => ({
    night_date: toDateOnlyString(r.night_date),
    total_capacity: Number(r.total_capacity),
    booked_count: Number(r.booked_count),
    held_count: Number(r.held_count),
    remaining_count: Number(r.remaining_count),
  }));
}

export function mapBookingRow(r: Record<string, unknown>): Booking {
  return {
    id: String(r.id),
    booking_code: String(r.booking_code),
    pilgrim_name: String(r.pilgrim_name),
    pilgrim_phone: String(r.pilgrim_phone),
    pilgrim_whatsapp: r.pilgrim_whatsapp ? String(r.pilgrim_whatsapp) : null,
    registration_number: r.registration_number
      ? String(r.registration_number)
      : null,
    preferred_language: String(r.preferred_language),
    check_in: toDateOnlyString(r.check_in),
    nights: Number(r.nights),
    check_out: toDateOnlyString(r.check_out),
    persons: Number(r.persons),
    rate_per_person_night: Number(r.rate_per_person_night),
    vendor_rate_per_person_night: Number(r.vendor_rate_per_person_night),
    subtotal_amount:
      r.subtotal_amount !== undefined && Number(r.subtotal_amount) > 0
        ? Number(r.subtotal_amount)
        : Number(r.total_amount),
    gst_percent: r.gst_percent !== undefined ? Number(r.gst_percent) : 18,
    gst_amount: r.gst_amount !== undefined ? Number(r.gst_amount) : 0,
    total_amount: Number(r.total_amount),
    expected_upfront_amount: Number(r.expected_upfront_amount),
    amount_paid: Number(r.amount_paid),
    vendor_payable_amount: Number(r.vendor_payable_amount),
    platform_margin_amount: Number(r.platform_margin_amount),
    payment_method: String(r.payment_method) as Booking["payment_method"],
    payment_status: String(r.payment_status) as Booking["payment_status"],
    payment_ref: r.payment_ref ? String(r.payment_ref) : null,
    razorpay_order_id: r.razorpay_order_id ? String(r.razorpay_order_id) : null,
    booking_status: String(r.booking_status) as Booking["booking_status"],
    vendor_id: r.vendor_id ? String(r.vendor_id) : null,
    vendor_confirmed_at: r.vendor_confirmed_at
      ? String(r.vendor_confirmed_at)
      : null,
    tent_type_id: r.tent_type_id ? String(r.tent_type_id) : null,
    tent_type_name: r.tent_type_name ? String(r.tent_type_name) : null,
    actual_room_deduction: Number(r.actual_room_deduction),
    refund_amount: Number(r.refund_amount),
    refund_reason: r.refund_reason ? String(r.refund_reason) : null,
    refund_request_status: (r.refund_request_status
      ? String(r.refund_request_status)
      : "none") as Booking["refund_request_status"],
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
    admin_notes: r.admin_notes ? String(r.admin_notes) : null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    vendor_name: r.vendor_name ? String(r.vendor_name) : null,
    vendor_camp_name: r.vendor_camp_name ? String(r.vendor_camp_name) : null,
    vendor_phone: r.vendor_phone ? String(r.vendor_phone) : null,
    vendor_whatsapp: r.vendor_whatsapp ? String(r.vendor_whatsapp) : null,
    vendor_location: r.vendor_location ? String(r.vendor_location) : null,
    vendor_distance_from_temple_m:
      r.vendor_distance_from_temple_m !== null &&
      r.vendor_distance_from_temple_m !== undefined
        ? Number(r.vendor_distance_from_temple_m)
        : null,
    fingerprint_id: r.fingerprint_id ? String(r.fingerprint_id) : null,
    device_booking_count:
      r.device_booking_count !== undefined ? Number(r.device_booking_count) : 0,
    device_phone_count:
      r.device_phone_count !== undefined ? Number(r.device_phone_count) : 0,
  };
}
