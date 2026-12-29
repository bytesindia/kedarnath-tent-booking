alter table public.bookings
  add column if not exists refund_request_status text not null default 'none'
    check (refund_request_status in ('none', 'requested', 'approved', 'rejected', 'processed')),
  add column if not exists refund_request_reason text,
  add column if not exists refund_requested_at timestamptz,
  add column if not exists refund_processed_at timestamptz,
  add column if not exists refund_payout_ref text;

create index if not exists bookings_refund_request_status_idx
  on public.bookings (refund_request_status)
  where refund_request_status <> 'none';
