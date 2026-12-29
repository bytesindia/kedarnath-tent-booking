alter table public.site_settings alter column support_phone set default '+917208959079';
alter table public.site_settings alter column support_whatsapp set default '917208959079';
update public.site_settings
set support_phone = '+917208959079',
    support_whatsapp = '917208959079',
    updated_at = now()
where id = 1;