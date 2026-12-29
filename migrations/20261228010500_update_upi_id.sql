alter table public.site_settings
  alter column upi_id set default 'ankit.8140-4@waaxis';

update public.site_settings
  set upi_id = 'ankit.8140-4@waaxis',
      updated_at = now()
  where id = 1;
