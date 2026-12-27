-- create core schema
-- Kedarnath Tent Booking — Amplify Gen 3 PostgreSQL Schema
-- Rules:
--   - All tables live in `public` with RLS enabled and explicit grants.
--   - Private tables (bookings, vendors contact info, vendor_payouts, admins)
--     are restricted to rows allowed for authenticated admins.
--   - Public non-PII reads go through `site_settings` or SECURITY DEFINER RPCs
--     (`get_public_vendors`, `get_night_availability`) with locked search_path.

-- 1. Admin allowlist (linked to auth."user"(id) which is text)
create table public.admins (
  user_id    text primary key references auth."user"(id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create policy "admins_select_self" on public.admins for select
  to authenticated using ((select auth.uid()) = user_id);

grant select on public.admins to authenticated;

-- Helper schema/function so policies avoid repeating subqueries / recursion
create schema if not exists private;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- 2. Single-row site settings (publicly readable, admin editable)
create table public.site_settings (
  id                            smallint primary key default 1 check (id = 1),
  brand_name                    text not null default 'Kedarnath Tent Booking',
  tagline                       text not null default 'Advance Tent Booking near Kedarnath Temple',
  rate_per_person_night         int not null default 1299 check (rate_per_person_night > 0),
  vendor_rate_per_person_night  int not null default 1000 check (vendor_rate_per_person_night > 0),
  payment_percent_upfront       int not null default 100 check (payment_percent_upfront between 10 and 100),
  payment_mode                  text not null default 'auto' check (payment_mode in ('auto', 'razorpay', 'upi_manual')),
  upi_id                        text not null default 'kedarnathtent@upi',
  upi_payee_name                text not null default 'Kedarnath Tent Booking',
  support_phone                 text not null default '+919999999999',
  support_whatsapp              text not null default '919999999999',
  instagram_handle              text not null default '@kedarnathtentbooking',
  season_start                  date not null default '2027-04-22',
  season_end                    date not null default '2027-11-15',
  opening_announcement_date     date not null default '2027-03-06',
  official_registration_url     text not null default 'https://registrationandtouristcare.uk.gov.in/',
  check_in_time                 text not null default '12:00 PM',
  check_out_time                text not null default '10:00 AM',
  inclusions_summary            text not null default 'Clean mattress, warm woollen blankets, waterproof tent, basic lighting, drinking water nearby.',
  refund_policy_summary         text not null default 'Full booking amount is collected online to reserve your tent. If Kedarnath yatra is halted by government order or weather, you can reschedule or claim a full refund. If a tent cannot be arranged from our side and an alternate room is provided, any refund is adjusted against the actual room cost for the stay provided. Self-cancellation tiers are finalized prior to season opening.',
  show_sample_photo_notice      boolean not null default true,
  updated_at                    timestamptz not null default now()
);

alter table public.site_settings enable row level security;

create policy "site_settings_public_read" on public.site_settings for select
  to anon, authenticated using (true);
create policy "site_settings_admin_update" on public.site_settings for update
  to authenticated using (private.is_admin()) with check (private.is_admin());

grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- 3. Tent Vendors (private contact info; public subset exposed via RPC)
create table public.vendors (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  camp_name              text not null,
  phone                  text not null,
  whatsapp               text not null,
  location               text not null,
  distance_from_temple_m int not null default 500 check (distance_from_temple_m >= 0),
  capacity_per_night     int not null check (capacity_per_night > 0),
  inclusions             text[] not null default array['Mattress', 'Woollen blankets', 'Waterproof tent'],
  photo_urls             text[] not null default array['/images/camp-hero.jpg', '/images/tent-interior.jpg'],
  is_active              boolean not null default true,
  is_sample              boolean not null default false,
  notes                  text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

alter table public.vendors enable row level security;

create policy "vendors_admin_select" on public.vendors for select
  to authenticated using (private.is_admin());
create policy "vendors_admin_insert" on public.vendors for insert
  to authenticated with check (private.is_admin());
create policy "vendors_admin_update" on public.vendors for update
  to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "vendors_admin_delete" on public.vendors for delete
  to authenticated using (private.is_admin());

grant select, insert, update, delete on public.vendors to authenticated;

-- 4. Vendor date-specific unavailability / reduced capacity
create table public.vendor_unavailability (
  id                 uuid primary key default gen_random_uuid(),
  vendor_id          uuid not null references public.vendors(id) on delete cascade,
  blocked_date       date not null,
  available_capacity int not null default 0 check (available_capacity >= 0),
  reason             text,
  created_at         timestamptz not null default now(),
  unique (vendor_id, blocked_date)
);

create index vendor_unavail_date_idx on public.vendor_unavailability (blocked_date);

alter table public.vendor_unavailability enable row level security;

create policy "vendor_unavail_admin_select" on public.vendor_unavailability for select
  to authenticated using (private.is_admin());
create policy "vendor_unavail_admin_insert" on public.vendor_unavailability for insert
  to authenticated with check (private.is_admin());
create policy "vendor_unavail_admin_update" on public.vendor_unavailability for update
  to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "vendor_unavail_admin_delete" on public.vendor_unavailability for delete
  to authenticated using (private.is_admin());

grant select, insert, update, delete on public.vendor_unavailability to authenticated;

-- 5. Pilgrim Bookings (PII — admin only; public creation/tracking runs in server API)
create table public.bookings (
  id                           uuid primary key default gen_random_uuid(),
  booking_code                 text not null unique,
  pilgrim_name                 text not null,
  pilgrim_phone                text not null,
  pilgrim_whatsapp             text,
  registration_number          text,
  preferred_language           text not null default 'hi',
  check_in                     date not null,
  nights                       int not null check (nights between 1 and 14),
  check_out                    date not null,
  persons                      int not null check (persons between 1 and 50),
  rate_per_person_night        int not null check (rate_per_person_night > 0),
  vendor_rate_per_person_night int not null check (vendor_rate_per_person_night > 0),
  total_amount                 int not null check (total_amount > 0),
  expected_upfront_amount      int not null check (expected_upfront_amount > 0),
  amount_paid                  int not null default 0 check (amount_paid >= 0),
  vendor_payable_amount        int not null check (vendor_payable_amount >= 0),
  platform_margin_amount       int not null,
  payment_method               text not null default 'upi_manual' check (payment_method in ('razorpay', 'upi_manual')),
  payment_status               text not null default 'pending' check (payment_status in ('pending', 'verification_pending', 'paid', 'partially_refunded', 'refunded', 'failed')),
  payment_ref                  text,
  razorpay_order_id            text,
  booking_status               text not null default 'pending_payment' check (booking_status in ('pending_payment', 'pending_vendor_confirmation', 'confirmed', 'cancelled', 'completed')),
  vendor_id                    uuid references public.vendors(id) on delete set null,
  vendor_confirmed_at          timestamptz,
  actual_room_deduction        int not null default 0 check (actual_room_deduction >= 0),
  refund_amount                int not null default 0 check (refund_amount >= 0),
  refund_reason                text,
  hold_expires_at              timestamptz,
  admin_notes                  text,
  created_at                   timestamptz not null default now(),
  updated_at                   timestamptz not null default now(),
  constraint bookings_dates_valid check (check_out = check_in + nights)
);

create index bookings_check_in_idx on public.bookings (check_in);
create index bookings_status_idx on public.bookings (booking_status);
create index bookings_phone_idx on public.bookings (pilgrim_phone);
create index bookings_vendor_idx on public.bookings (vendor_id);

alter table public.bookings enable row level security;

create policy "bookings_admin_select" on public.bookings for select
  to authenticated using (private.is_admin());
create policy "bookings_admin_insert" on public.bookings for insert
  to authenticated with check (private.is_admin());
create policy "bookings_admin_update" on public.bookings for update
  to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "bookings_admin_delete" on public.bookings for delete
  to authenticated using (private.is_admin());

grant select, insert, update, delete on public.bookings to authenticated;

-- 6. Vendor Weekly Payout Ledger (admin only)
create table public.vendor_payouts (
  id           uuid primary key default gen_random_uuid(),
  vendor_id    uuid not null references public.vendors(id) on delete restrict,
  amount       int not null check (amount > 0),
  period_start date,
  period_end   date,
  payment_mode text not null default 'upi' check (payment_mode in ('upi', 'bank_transfer', 'cash')),
  reference    text,
  notes        text,
  paid_at      timestamptz not null default now(),
  created_at   timestamptz not null default now()
);

create index vendor_payouts_vendor_idx on public.vendor_payouts (vendor_id);

alter table public.vendor_payouts enable row level security;

create policy "payouts_admin_select" on public.vendor_payouts for select
  to authenticated using (private.is_admin());
create policy "payouts_admin_insert" on public.vendor_payouts for insert
  to authenticated with check (private.is_admin());
create policy "payouts_admin_update" on public.vendor_payouts for update
  to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "payouts_admin_delete" on public.vendor_payouts for delete
  to authenticated using (private.is_admin());

grant select, insert, update, delete on public.vendor_payouts to authenticated;

-- 7. Safe public RPC: vendors showcase (NO phone/whatsapp/notes)
create or replace function public.get_public_vendors()
returns table (
  id                     uuid,
  camp_name              text,
  location               text,
  distance_from_temple_m int,
  capacity_per_night     int,
  inclusions             text[],
  photo_urls             text[],
  is_sample              boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select v.id, v.camp_name, v.location, v.distance_from_temple_m, v.capacity_per_night, v.inclusions, v.photo_urls, v.is_sample
  from public.vendors v
  where v.is_active = true
  order by v.distance_from_temple_m asc, v.created_at asc;
$$;

revoke execute on function public.get_public_vendors() from public;
grant execute on function public.get_public_vendors() to anon, authenticated;

-- 8. Safe public RPC: real night-by-night availability (NO PII)
create or replace function public.get_night_availability(p_start date, p_end date)
returns table (
  night_date      date,
  total_capacity  int,
  booked_count    int,
  held_count      int,
  remaining_count int
)
language sql
stable
security definer
set search_path = ''
as $$
  with days as (
    select generate_series(p_start, p_end, interval '1 day')::date as d
  ),
  cap as (
    select
      days.d,
      coalesce(sum(
        case
          when vu.id is not null then least(vu.available_capacity, v.capacity_per_night)
          else v.capacity_per_night
        end
      ), 0)::int as total_capacity
    from days
    left join public.vendors v on v.is_active = true
    left join public.vendor_unavailability vu on vu.vendor_id = v.id and vu.blocked_date = days.d
    group by days.d
  ),
  used as (
    select
      days.d,
      coalesce(sum(case when b.booking_status in ('confirmed', 'completed') then b.persons else 0 end), 0)::int as booked_count,
      coalesce(sum(
        case
          when b.booking_status = 'pending_vendor_confirmation' then b.persons
          when b.booking_status = 'pending_payment' and (b.hold_expires_at is null or b.hold_expires_at > now()) then b.persons
          else 0
        end
      ), 0)::int as held_count
    from days
    left join public.bookings b
      on days.d >= b.check_in and days.d < b.check_out
      and b.booking_status in ('pending_payment', 'pending_vendor_confirmation', 'confirmed', 'completed')
    group by days.d
  )
  select
    cap.d as night_date,
    cap.total_capacity,
    used.booked_count,
    used.held_count,
    greatest(cap.total_capacity - used.booked_count - used.held_count, 0)::int as remaining_count
  from cap
  join used on used.d = cap.d
  order by cap.d asc;
$$;

revoke execute on function public.get_night_availability(date, date) from public;
grant execute on function public.get_night_availability(date, date) to anon, authenticated;
