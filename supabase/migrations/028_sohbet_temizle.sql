-- 028: sohbeti temizleme ve silme. Mesajlar yalnız temizleyenden gizlenir; iki taraf da gizlediyse satır silinir.
-- p_sinir verilirse yalnız o andan sonraki mesajlar gizlenir; boşsa hepsi.
-- p_kalsin: içi boşalan sohbet listede kalsın mı ("temizle" evet, "sil" hayır)
create table if not exists public.sohbet_kalan (
  kisi uuid not null references public.profiller(id) on delete cascade,
  karsi uuid not null references public.profiller(id) on delete cascade,
  zaman timestamptz not null default now(),
  primary key (kisi, karsi)
);
create index if not exists sohbet_kalan_karsi_idx on public.sohbet_kalan (karsi);
alter table public.sohbet_kalan enable row level security;
revoke all on public.sohbet_kalan from anon, authenticated;
grant select on public.sohbet_kalan to authenticated;
drop policy if exists kalan_kendi on public.sohbet_kalan;
create policy kalan_kendi on public.sohbet_kalan for select to authenticated using (kisi = (select auth.uid()));

drop function if exists public.sohbet_temizle(uuid, timestamptz);
create or replace function public.sohbet_temizle(p_kisi uuid, p_sinir timestamptz default null, p_kalsin boolean default false)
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
  if coalesce(p_kalsin, false) then
    -- Yalnız gerçekten yazışılmış sohbet listede tutulur
    if v_n > 0 then insert into public.sohbet_kalan (kisi, karsi) values (v_ben, p_kisi) on conflict (kisi, karsi) do update set zaman = now(); end if;
  else delete from public.sohbet_kalan where kisi = v_ben and karsi = p_kisi;
  end if;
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

revoke execute on function public.sohbet_temizle(uuid, timestamptz, boolean), public.oda_temizle(uuid, timestamptz) from public, anon;
grant execute on function public.sohbet_temizle(uuid, timestamptz, boolean), public.oda_temizle(uuid, timestamptz) to authenticated;

-- Temizlenen sohbet, içi boş da olsa listede durur
create or replace function public.sohbet_listesi() returns jsonb
language sql stable set search_path = '' as $$
  with m as (
    select id, icerik, olusturma, okundu, gonderen, alici,
           case when gonderen = (select auth.uid()) then alici else gonderen end as kisi
      from public.mesajlar
     where (gonderen = (select auth.uid()) or alici = (select auth.uid()))
       and not exists (select 1 from public.mesaj_gizleyen g where g.kisi = (select auth.uid()) and g.mesaj = mesajlar.id)),
  son as (select distinct on (kisi) kisi, id, icerik, olusturma, gonderen from m order by kisi, id desc),
  say as (select kisi, count(*) filter (where alici = (select auth.uid()) and not okundu) as n
            from m group by kisi),
  hep as (
    select son.kisi, son.icerik, son.olusturma, son.gonderen, say.n, son.id from son join say using (kisi)
    union all
    select k.karsi, '', k.zaman, null, 0, 0 from public.sohbet_kalan k
     where k.kisi = (select auth.uid()) and not exists (select 1 from son where son.kisi = k.karsi))
  select coalesce(jsonb_agg(jsonb_build_object(
      'kisi', public.profil_kisa(hep.kisi),
      'son', hep.icerik, 'zaman', hep.olusturma,
      'benden', coalesce(hep.gonderen = (select auth.uid()), false), 'okunmamis', hep.n)
      order by hep.olusturma desc, hep.id desc), '[]'::jsonb)
    from hep;
$$;

-- Odadaki rolüm: topluca çıkarken kurucusu olduğum odalar için uyarı
create or replace function public.odalarim() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'ad', o.ad, 'son_mesaj', o.son_mesaj,
      'rolum', u.rol, 'uye_sayisi', (select count(*) from public.oda_uyeleri x where x.oda = o.id),
      'uyeler', (select jsonb_agg(public.profil_json(p)) from (select p.* from public.oda_uyeleri x join public.profiller p on p.id = x.kisi
                   where x.oda = o.id and x.kisi <> (select auth.uid()) order by x.katilma limit 3) p),
      'son', (select jsonb_build_object('icerik', m.icerik, 'tur', m.tur, 'olusturma', m.olusturma,
                'isim', (select p.isim from public.profiller p where p.id = m.gonderen), 'benden', coalesce(m.gonderen = (select auth.uid()), false))
                from public.oda_mesajlari m where m.oda = o.id and not ((select auth.uid()) = any(m.gizli)) order by m.id desc limit 1),
      'okunmamis', (select count(*) from public.oda_mesajlari m where m.oda = o.id and m.id > u.son_okunan and not ((select auth.uid()) = any(m.gizli))
                      and m.gonderen is distinct from (select auth.uid()) and m.tur = 'mesaj'))
      order by o.son_mesaj desc), '[]'::jsonb)
  from public.oda_uyeleri u join public.odalar o on o.id = u.oda
  where u.kisi = (select auth.uid());
$$;

-- Okunmadan silinen mesajın sayacı ekranda takılı kalmasın. ben() birkaç göçte büyüdü: bugünkü hâline yalnız bu koşul eklenir.
do $goc$
declare t text := pg_get_functiondef('public.ben()'::regprocedure); y text;
begin
  if position('mesaj_gizleyen' in t) > 0 then return; end if;
  y := replace(t, 'where m.alici = p.id and not m.okundu)',
    'where m.alici = p.id and not m.okundu and not exists (select 1 from public.mesaj_gizleyen g where g.kisi = p.id and g.mesaj = m.id))');
  if y = t then raise exception 'ben() beklenen hâlde değil'; end if;
  y := replace(y, 'm.tur = ''mesaj'' and m.gonderen is distinct from p.id)', 'm.tur = ''mesaj'' and m.gonderen is distinct from p.id and not (p.id = any(m.gizli)))');
  execute y;
end $goc$;

notify pgrst, 'reload schema';
