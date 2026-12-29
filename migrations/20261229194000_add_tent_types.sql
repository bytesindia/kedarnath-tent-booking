-- Per-vendor tent types with independent customer/vendor pricing and capacity
create table if not exists public.tent_types (
  id                 uuid primary key default gen_random_uuid(),
  vendor_id          uuid not null references public.vendors(id) on delete cascade,
  name               text not null,
  customer_price     int not null check (customer_price > 0),
  vendor_price       int not null check (vendor_price >= 0),
  capacity_per_night int not null check (capacity_per_night >= 1),
  inclusions         text[] not null default '{}',
  is_active          boolean not null default true,
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists tent_types_vendor_idx on public.tent_types (vendor_id);

alter table public.tent_types enable row level security;

create policy "tent_types_admin_select" on public.tent_types for select
  to authenticated using (private.is_admin());
create policy "tent_types_admin_insert" on public.tent_types for insert
  to authenticated with check (private.is_admin());
create policy "tent_types_admin_update" on public.tent_types for update
  to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "tent_types_admin_delete" on public.tent_types for delete
  to authenticated using (private.is_admin());

grant select, insert, update, delete on public.tent_types to authenticated;

-- Track selected tent type snapshot on bookings
alter table public.bookings
  add column if not exists tent_type_id uuid references public.tent_types(id) on delete set null,
  add column if not exists tent_type_name text;

create index if not exists bookings_tent_type_idx
  on public.bookings (tent_type_id)
  where tent_type_id is not null;

-- Backfill one default tent type for every existing vendor that has none
insert into public.tent_types (
  vendor_id, name, customer_price, vendor_price, capacity_per_night, inclusions, is_active, sort_order
)
select
  v.id,
  'Standard Dome Tent',
  coalesce((select rate_per_person_night from public.site_settings where id = 1), 1299),
  coalesce((select vendor_rate_per_person_night from public.site_settings where id = 1), 1000),
  v.capacity_per_night,
  v.inclusions,
  v.is_active,
  0
from public.vendors v
where not exists (
  select 1 from public.tent_types tt where tt.vendor_id = v.id
);

-- Safe public RPC: active tent types with public pricing only (NO vendor phone/name or vendor_price)
create or replace function public.get_public_tent_types()
returns table (
  id                     uuid,
  vendor_id              uuid,
  camp_name              text,
  location               text,
  distance_from_temple_m int,
  photo_urls             text[],
  is_sample              boolean,
  name                   text,
  customer_price         int,
  capacity_per_night     int,
  inclusions             text[],
  sort_order             int
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    tt.id,
    v.id as vendor_id,
    v.camp_name,
    v.location,
    v.distance_from_temple_m,
    v.photo_urls,
    v.is_sample,
    tt.name,
    tt.customer_price,
    tt.capacity_per_night,
    tt.inclusions,
    tt.sort_order
  from public.tent_types tt
  join public.vendors v on v.id = tt.vendor_id
  where tt.is_active = true
    and v.is_active = true
  order by v.distance_from_temple_m asc, tt.sort_order asc, tt.customer_price asc;
$$;

revoke execute on function public.get_public_tent_types() from public;
grant execute on function public.get_public_tent_types() to anon, authenticated;

-- Safe public RPC: night-by-night availability for a specific tent type
create or replace function public.get_tent_type_availability(
  p_tent_type_id uuid,
  p_start        date,
  p_end          date
)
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
  target as (
    select tt.id, tt.vendor_id, tt.capacity_per_night
    from public.tent_types tt
    join public.vendors v on v.id = tt.vendor_id
    where tt.id = p_tent_type_id
      and tt.is_active = true
      and v.is_active = true
  ),
  cap as (
    select
      days.d,
      coalesce(
        case
          when t.id is null then 0
          when vu.id is not null and vu.available_capacity = 0 then 0
          when vu.id is not null then least(vu.available_capacity, t.capacity_per_night)
          else t.capacity_per_night
        end,
        0
      )::int as total_capacity
    from days
    left join target t on true
    left join public.vendor_unavailability vu on vu.vendor_id = t.vendor_id and vu.blocked_date = days.d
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
      on b.tent_type_id = p_tent_type_id
      and days.d >= b.check_in and days.d < b.check_out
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

revoke execute on function public.get_tent_type_availability(uuid, date, date) from public;
grant execute on function public.get_tent_type_availability(uuid, date, date) to anon, authenticated;
