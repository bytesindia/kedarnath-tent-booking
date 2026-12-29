alter table public.site_settings
  alter column upi_id set default 'myibl8140-2@indie',
  alter column upi_payee_name set default 'ANKIT KUMAR';

update public.site_settings
  set upi_id = 'myibl8140-2@indie',
      upi_payee_name = 'ANKIT KUMAR',
      updated_at = now()
  where id = 1;
