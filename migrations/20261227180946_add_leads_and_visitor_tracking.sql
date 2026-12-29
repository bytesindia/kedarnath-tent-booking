create table public.leads (
  id                     uuid primary key default gen_random_uuid(),
  visitor_id             text not null,
  phone                  text not null unique,
  whatsapp               text,
  name                   text,
  preferred_language     text not null default 'hinglish',
  check_in               date,
  nights                 int,
  persons                int,
  estimated_amount       int,
  last_step              text not null default 'entered_phone',
  status                 text not null default 'new' check (status in ('new', 'contacted', 'converted', 'not_interested')),
  converted_booking_code text,
  notes                  text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index leads_status_idx on public.leads (status);
create index leads_updated_idx on public.leads (updated_at desc);

alter table public.leads enable row level security;

create policy "leads_admin_select" on public.leads for select
  to authenticated using (private.is_admin());
create policy "leads_admin_insert" on public.leads for insert
  to authenticated with check (private.is_admin());
create policy "leads_admin_update" on public.leads for update
  to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "leads_admin_delete" on public.leads for delete
  to authenticated using (private.is_admin());

grant select, insert, update, delete on public.leads to authenticated;

create table public.visitor_events (
  id          bigint generated always as identity primary key,
  visitor_id  text not null,
  event_type  text not null,
  page_path   text not null default '/',
  language    text,
  referrer    text,
  meta        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index visitor_events_visitor_idx on public.visitor_events (visitor_id);
create index visitor_events_type_idx on public.visitor_events (event_type);
create index visitor_events_created_idx on public.visitor_events (created_at desc);

alter table public.visitor_events enable row level security;

create policy "visitor_events_admin_select" on public.visitor_events for select
  to authenticated using (private.is_admin());
create policy "visitor_events_admin_insert" on public.visitor_events for insert
  to authenticated with check (private.is_admin());
create policy "visitor_events_admin_delete" on public.visitor_events for delete
  to authenticated using (private.is_admin());

grant select, insert, delete on public.visitor_events to authenticated;