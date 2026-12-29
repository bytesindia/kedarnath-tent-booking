alter table public.visitor_events
  add column if not exists fingerprint_id text;
create index if not exists visitor_events_fp_idx
  on public.visitor_events (fingerprint_id)
  where fingerprint_id is not null;

alter table public.leads
  add column if not exists fingerprint_id text;
create index if not exists leads_fp_idx
  on public.leads (fingerprint_id)
  where fingerprint_id is not null;

alter table public.bookings
  add column if not exists fingerprint_id text;
create index if not exists bookings_fp_idx
  on public.bookings (fingerprint_id)
  where fingerprint_id is not null;
