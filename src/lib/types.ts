export type LanguageCode =
  | "en"
  | "hi"
  | "hinglish"
  | "mr"
  | "gu"
  | "bn"
  | "ta"
  | "te"
  | "kn"
  | "ml"
  | "pa"
  | "or";

export type PaymentMode = "auto" | "razorpay" | "upi_manual";
export type PaymentMethod = "razorpay" | "upi_manual";
export type PaymentStatus =
  | "pending"
  | "verification_pending"
  | "paid"
  | "partially_refunded"
  | "refunded"
  | "failed";
export type BookingStatus =
  | "pending_payment"
  | "pending_vendor_confirmation"
  | "confirmed"
  | "cancelled"
  | "completed";
export type RefundRequestStatus =
  | "none"
  | "requested"
  | "approved"
  | "rejected"
  | "processed";

export interface SiteSettings {
  id: number;
  brand_name: string;
  tagline: string;
  rate_per_person_night: number;
  vendor_rate_per_person_night: number;
  gst_percent: number;
  payment_percent_upfront: number;
  payment_mode: PaymentMode;
  upi_id: string;
  upi_payee_name: string;
  support_phone: string;
  support_whatsapp: string;
  instagram_handle: string;
  season_start: string;
  season_end: string;
  opening_announcement_date: string;
  official_registration_url: string;
  check_in_time: string;
  check_out_time: string;
  inclusions_summary: string;
  refund_policy_summary: string;
  show_sample_photo_notice: boolean;
  updated_at: string;
}

export interface PublicVendor {
  id: string;
  camp_name: string;
  location: string;
  distance_from_temple_m: number;
  capacity_per_night: number;
  inclusions: string[];
  photo_urls: string[];
  is_sample: boolean;
}

export interface PublicTentType {
  id: string;
  vendor_id: string;
  camp_name: string;
  location: string;
  distance_from_temple_m: number;
  photo_urls: string[];
  is_sample: boolean;
  name: string;
  customer_price: number;
  capacity_per_night: number;
  inclusions: string[];
  sort_order: number;
}

export interface TentType {
  id: string;
  vendor_id: string;
  name: string;
  customer_price: number;
  vendor_price: number;
  capacity_per_night: number;
  inclusions: string[];
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Vendor extends PublicVendor {
  name: string;
  phone: string;
  whatsapp: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  tent_types?: TentType[];
}

export interface VendorUnavailability {
  id: string;
  vendor_id: string;
  blocked_date: string;
  available_capacity: number;
  reason: string | null;
}

export interface NightAvailability {
  night_date: string;
  total_capacity: number;
  booked_count: number;
  held_count: number;
  remaining_count: number;
}

export interface Booking {
  id: string;
  booking_code: string;
  pilgrim_name: string;
  pilgrim_phone: string;
  pilgrim_whatsapp: string | null;
  registration_number: string | null;
  preferred_language: string;
  check_in: string;
  nights: number;
  check_out: string;
  persons: number;
  rate_per_person_night: number;
  vendor_rate_per_person_night: number;
  subtotal_amount: number;
  gst_percent: number;
  gst_amount: number;
  total_amount: number;
  expected_upfront_amount: number;
  amount_paid: number;
  vendor_payable_amount: number;
  platform_margin_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_ref: string | null;
  razorpay_order_id: string | null;
  booking_status: BookingStatus;
  vendor_id: string | null;
  vendor_confirmed_at: string | null;
  tent_type_id?: string | null;
  tent_type_name?: string | null;
  actual_room_deduction: number;
  refund_amount: number;
  refund_reason: string | null;
  refund_request_status: RefundRequestStatus;
  refund_request_reason: string | null;
  refund_requested_at: string | null;
  refund_processed_at: string | null;
  refund_payout_ref: string | null;
  hold_expires_at: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  // Optional joined fields
  vendor_name?: string | null;
  vendor_camp_name?: string | null;
  vendor_phone?: string | null;
  vendor_whatsapp?: string | null;
  vendor_location?: string | null;
  vendor_distance_from_temple_m?: number | null;
  fingerprint_id?: string | null;
  device_booking_count?: number;
  device_phone_count?: number;
}

export interface VendorPayout {
  id: string;
  vendor_id: string;
  vendor_name?: string;
  vendor_camp_name?: string;
  amount: number;
  period_start: string | null;
  period_end: string | null;
  payment_mode: "upi" | "bank_transfer" | "cash";
  reference: string | null;
  notes: string | null;
  paid_at: string;
  created_at: string;
}

export interface PublicBookingStatus {
  booking_code: string;
  pilgrim_name: string;
  check_in: string;
  nights: number;
  check_out: string;
  persons: number;
  total_amount: number;
  expected_upfront_amount: number;
  amount_paid: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  booking_status: BookingStatus;
  payment_ref: string | null;
  actual_room_deduction: number;
  refund_amount: number;
  refund_reason: string | null;
  refund_request_status: RefundRequestStatus;
  refund_request_reason: string | null;
  refund_requested_at: string | null;
  refund_processed_at: string | null;
  refund_payout_ref: string | null;
  hold_expires_at: string | null;
  created_at: string;
  // Only revealed AFTER confirmed!
  vendor?: {
    camp_name: string;
    owner_name: string;
    phone: string;
    whatsapp: string;
    location: string;
    distance_from_temple_m: number;
  } | null;
}
