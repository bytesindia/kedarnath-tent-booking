alter table public.site_settings
  add column if not exists gst_percent int not null default 18
    check (gst_percent >= 0 and gst_percent <= 28);

alter table public.bookings
  add column if not exists subtotal_amount int not null default 0,
  add column if not exists gst_percent int not null default 18,
  add column if not exists gst_amount int not null default 0;

update public.bookings
  set subtotal_amount = total_amount
  where subtotal_amount = 0 and total_amount > 0;
