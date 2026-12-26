-- 028: sohbeti temizleme ve silme. Mesajlar yalnız temizleyenden gizlenir; iki taraf da gizlediyse satır silinir.
-- p_sinir verilirse yalnız o andan sonraki mesajlar gizlenir (bugün, son 7 gün); boşsa hepsi.
create or replace function public.sohbet_temizle(p_kisi uuid, p_sinir timestamptz default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v_n integer;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  insert into public.mesaj_gizleyen (kisi, mesaj)
    select v_ben, m.id from public.mesajlar m
     where ((m.gonderen = v_ben and m.alici = p_kisi) or (m.gonderen = p_kisi and m.alici = v_ben))
       and (p_sinir is null or m.olusturma >= p_sinir)
    on conflict do nothing;
  get diagnostics v_n = row_count;
  delete from public.mesajlar m using public.mesaj_gizleyen a, public.mesaj_gizleyen b
   where ((m.gonderen = v_ben and m.alici = p_kisi) or (m.gonderen = p_kisi and m.alici = v_ben))
     and a.mesaj = m.id and a.kisi = v_ben and b.mesaj = m.id and b.kisi = p_kisi
     and b.zaman < now() - interval '1 minute';      -- karşı tarafın "geri al" süresi dolmuş olsun
  return v_n;
end $$;

create or replace function public.oda_temizle(p_oda uuid, p_sinir timestamptz default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v_n integer;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  if not public.oda_uyesi_mi(p_oda) then raise exception 'yetki_yok'; end if;
  update public.oda_mesajlari set gizli = array_append(gizli, v_ben)
   where oda = p_oda and not (v_ben = any(gizli)) and (p_sinir is null or olusturma >= p_sinir);
  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke execute on function public.sohbet_temizle(uuid, timestamptz), public.oda_temizle(uuid, timestamptz) from public, anon;
grant execute on function public.sohbet_temizle(uuid, timestamptz), public.oda_temizle(uuid, timestamptz) to authenticated;
