-- ERKAM 022 — Suffe: okuma süresi metnin gerçek uzunluğundan (dakikada 180 kelime). Metni olmayan ders 0 döner, uygulama "Hazırlanıyor" gösterir.
create or replace function public.okuma_dk(p_metin text)
returns integer language sql immutable set search_path = '' as $$
  select case when btrim(coalesce(p_metin, '')) = '' then 0
    else greatest(1, ceil(array_length(regexp_split_to_array(btrim(p_metin), '\s+'), 1) / 180.0)::integer) end;
$$;
revoke execute on function public.okuma_dk(text) from public, anon;
grant execute on function public.okuma_dk(text) to authenticated;
create or replace function public.ders_sure_hesapla() returns trigger language plpgsql set search_path = '' as $$
begin
  new.sure_dk := public.okuma_dk(new.icerik);
  return new;
end $$;
revoke execute on function public.ders_sure_hesapla() from public, anon, authenticated;
drop trigger if exists ders_sure on public.suffe_dersler;
create trigger ders_sure before insert or update of icerik, sure_dk on public.suffe_dersler for each row execute function public.ders_sure_hesapla();
update public.suffe_dersler set sure_dk = 0;   -- tetikleyici gerçek süreyi yazar

-- Yeni raflar: İlmihal ve Siyer. Seçilen tasarımdaki kitaplar metinsiz eklenir; metni girilene kadar "Hazırlanıyor" görünür.
alter table public.suffe_dersler drop constraint if exists suffe_dersler_kategori_check;
alter table public.suffe_dersler add constraint suffe_dersler_kategori_check check (kategori in ('siber', 'yazilim', 'adap', 'ilmihal', 'siyer'));
insert into public.suffe_dersler (kategori, baslik, ozet, icerik, sira)
  select x.k, x.b, '', '', (select coalesce(max(sira), 0) from public.suffe_dersler) + x.n
    from (values (1, 'ilmihal', 'Temizlik ve Abdest'), (2, 'ilmihal', 'Namaz'), (3, 'ilmihal', 'Oruç'), (4, 'ilmihal', 'Zekât'),
                 (5, 'siyer', 'Mekke Yılları'), (6, 'siyer', 'Medine Yılları'), (7, 'adap', 'Söz Söyleme Adabı'),
                 (8, 'siber', 'Güçlü Şifre, Sağlam Kasa'), (9, 'yazilim', 'Git ile Çalışmak')) as x(n, k, b)
   where not exists (select 1 from public.suffe_dersler d where d.baslik = x.b);
