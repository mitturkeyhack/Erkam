-- ERKAM 021 — Suffe: okuma süresi metnin gerçek uzunluğundan (dakikada 180 kelime). Metni olmayan ders 0 döner, uygulama "Hazırlanıyor" gösterir.
create or replace function public.okuma_dk(p_metin text)
returns integer language sql immutable set search_path = '' as $$
  select case when btrim(coalesce(p_metin, '')) = '' then 0
    else greatest(1, ceil(array_length(regexp_split_to_array(btrim(p_metin), '\s+'), 1) / 180.0)::integer) end;
$$;
create or replace function public.ders_sure_hesapla() returns trigger language plpgsql set search_path = '' as $$
begin
  new.sure_dk := public.okuma_dk(new.icerik);
  return new;
end $$;
revoke execute on function public.ders_sure_hesapla() from public, anon, authenticated;
drop trigger if exists ders_sure on public.suffe_dersler;
create trigger ders_sure before insert or update of icerik, sure_dk on public.suffe_dersler for each row execute function public.ders_sure_hesapla();
update public.suffe_dersler set sure_dk = 0;   -- tetikleyici gerçek süreyi yazar
