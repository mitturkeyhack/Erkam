-- ERKAM 021 — sohbette fotoğraf, GIF, sesli GIF ve çıkartma; aynı mesajın iki kez gitmemesi; mesaj silme (benden / herkesten)
-- Eski uygulama sürümleri çalışmaya devam eder: yeni parametreler isteğe bağlı, 'icerik' her zaman okunur bir metin taşır.

-- Ekin biçimi: {"t":"cikartma","k":"selam"}, {"t":"foto"|"gif","y":"<gönderen>/<hedef>/<ad>.<uzantı>","g":320,"u":240}
-- ya da aramadan seçilen GIF: {"t":"gif"|"sesgif","y":"https://static.klipy.com/..."}. Başka hiçbir dış adres kabul edilmez:
-- yoksa biri kendi sunucusunun adresini gönderip karşısındakinin internet adresini öğrenebilirdi. Telefondan video gönderilemez.
create or replace function public.ek_gecerli(p_ek jsonb, p_yol text)
returns boolean language sql immutable set search_path = '' as $$
  -- Fazladan alan da kabul edilmez: 'k' alanına kendi sunucusunu yazan biri, GIF'i kaydedenin internet adresini öğrenebilirdi
  select p_ek is null or (jsonb_typeof(p_ek) = 'object' and length(p_ek::text) < 600
    and p_ek - case when p_ek ->> 't' = 'cikartma' then array['t', 'k'] else array['t', 'y', 'g', 'u'] end = '{}'::jsonb and case p_ek ->> 't'
    when 'cikartma' then coalesce(p_ek ->> 'k', '') ~ '^[a-z]{2,20}$'
    when 'foto' then coalesce(p_ek ->> 'y', '') ~ ('^' || p_yol || '/[0-9a-f]{32}\.jpg$')
    when 'gif' then coalesce(p_ek ->> 'y', '') ~ ('^' || p_yol || '/[0-9a-f]{32}\.(gif|webp)$')
                 or coalesce(p_ek ->> 'y', '') ~ '^https://static\.klipy\.com/([A-Za-z0-9_-]+/){1,12}[A-Za-z0-9_-]+\.(gif|webp)$'
    when 'sesgif' then coalesce(p_ek ->> 'y', '') ~ '^https://static\.klipy\.com/([A-Za-z0-9_-]+/){1,12}[A-Za-z0-9_-]+\.mp4$'
    else false end
    and coalesce(p_ek ->> 'g', '1') ~ '^[0-9]{1,5}$' and coalesce(p_ek ->> 'u', '1') ~ '^[0-9]{1,5}$');
$$;
revoke execute on function public.ek_gecerli(jsonb, text) from public, anon;
grant execute on function public.ek_gecerli(jsonb, text) to authenticated;

alter table public.mesajlar add column if not exists ek jsonb, add column if not exists anahtar uuid;
-- Birebirde "benden sil" ayrı tabloda durur: mesaj satırını iki taraf da okuyabildiği için karşı taraf görürdü.
create table if not exists public.mesaj_gizleyen (
  kisi uuid not null references public.profiller(id) on delete cascade,
  mesaj bigint not null references public.mesajlar(id) on delete cascade,
  zaman timestamptz not null default now(),
  primary key (kisi, mesaj)
);
create index if not exists mesaj_gizleyen_mesaj_idx on public.mesaj_gizleyen (mesaj);
alter table public.mesaj_gizleyen enable row level security;
revoke all on public.mesaj_gizleyen from anon, authenticated;
grant select on public.mesaj_gizleyen to authenticated;
drop policy if exists gizleyen_kendi on public.mesaj_gizleyen;
create policy gizleyen_kendi on public.mesaj_gizleyen for select to authenticated using (kisi = (select auth.uid()));
-- Odada satır zaten yalnız işlevlerden okunur; gizleyenler satırda durur.
alter table public.oda_mesajlari add column if not exists ek jsonb, add column if not exists anahtar uuid, add column if not exists gizli uuid[] not null default '{}';
alter table public.mesajlar drop constraint if exists mesajlar_ek_gecerli;
alter table public.mesajlar add constraint mesajlar_ek_gecerli check (public.ek_gecerli(ek, gonderen::text || '/' || alici::text));
alter table public.oda_mesajlari drop constraint if exists oda_mesajlari_ek_gecerli;
alter table public.oda_mesajlari add constraint oda_mesajlari_ek_gecerli check (public.ek_gecerli(ek, gonderen::text || '/oda-' || oda::text));
create unique index if not exists mesajlar_anahtar_idx on public.mesajlar (gonderen, anahtar) where anahtar is not null;
create unique index if not exists oda_mesajlari_anahtar_idx on public.oda_mesajlari (gonderen, anahtar) where anahtar is not null;
create index if not exists mesajlar_ek_yol_idx on public.mesajlar ((ek ->> 'y')) where ek is not null;
create index if not exists oda_mesajlari_ek_yol_idx on public.oda_mesajlari ((ek ->> 'y')) where ek is not null;
grant insert (ek, anahtar) on public.mesajlar to authenticated;

-- ---------- birebir ----------
drop function if exists public.mesaj_gonder(uuid, text);
create or replace function public.mesaj_gonder(p_alici uuid, p_icerik text, p_ek jsonb default null, p_anahtar uuid default null)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_ben uuid := (select auth.uid());
  v public.mesajlar;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  if p_alici = v_ben then raise exception 'kendin'; end if;
  if p_anahtar is not null then
    select * into v from public.mesajlar where gonderen = v_ben and anahtar = p_anahtar and alici = p_alici;
  end if;
  if v.id is null then
    if not exists (select 1 from public.profiller where id = p_alici) then raise exception 'yoldas_yok'; end if;
    if exists (select 1 from public.profiller where id = p_alici and uzlet) then raise exception 'uzlette'; end if;
    insert into public.mesajlar (gonderen, alici, icerik, ek, anahtar) values (v_ben, p_alici, p_icerik, p_ek, p_anahtar)
      on conflict (gonderen, anahtar) where anahtar is not null do nothing
      returning * into v;
    if v.id is null then
      select * into v from public.mesajlar where gonderen = v_ben and anahtar = p_anahtar and alici = p_alici;
    end if;
  end if;
  return jsonb_build_object('id', v.id, 'icerik', v.icerik, 'olusturma', v.olusturma, 'ek', v.ek, 'anahtar', v.anahtar,
                            'benden', true, 'okundu', v.okundu);
end $$;
revoke execute on function public.mesaj_gonder(uuid, text, jsonb, uuid) from public, anon;
grant execute on function public.mesaj_gonder(uuid, text, jsonb, uuid) to authenticated;

create or replace function public.sohbet_getir(p_kisi uuid, p_once bigint default null, p_limit integer default 50)
returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_ben uuid := (select auth.uid());
  v jsonb;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  if p_once is null then   -- eski sayfa istenirken yeni gelen mesaj okunmuş sayılmasın
    update public.mesajlar set okundu = true where alici = v_ben and gonderen = p_kisi and not okundu;
  end if;
  select jsonb_build_object(
    'kisi', public.profil_kisa(p_kisi),
    'mesajlar', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'icerik', x.icerik, 'olusturma', x.olusturma, 'ek', x.ek,
                                          'anahtar', case when x.gonderen = v_ben then x.anahtar end,
                                          'benden', x.gonderen = v_ben, 'okundu', x.okundu) order by x.id)
        from (select * from public.mesajlar m
               where ((gonderen = v_ben and alici = p_kisi) or (gonderen = p_kisi and alici = v_ben))
                 and not exists (select 1 from public.mesaj_gizleyen g where g.kisi = v_ben and g.mesaj = m.id) and (p_once is null or id < p_once)
               order by id desc limit least(greatest(coalesce(p_limit, 50), 1), 100)) x), '[]'::jsonb))
    into v;
  return v;
end $$;

-- ---------- meclis odaları ----------
create or replace function public.oda_mesaj_json(m public.oda_mesajlari)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'icerik', m.icerik, 'tur', m.tur, 'olusturma', m.olusturma, 'ek', m.ek,
    'anahtar', case when m.gonderen = (select auth.uid()) then m.anahtar end,
    'benden', coalesce(m.gonderen = (select auth.uid()), false),
    'istisare', (select public.istisare_json(i.id) from public.istisareler i where i.oda_mesaj = m.id),
    'kisi', (select public.profil_json(p) from public.profiller p where p.id = m.gonderen));
$$;
revoke execute on function public.oda_mesaj_json(public.oda_mesajlari) from public, anon, authenticated;

drop function if exists public.oda_mesaj_gonder(uuid, text);
create or replace function public.oda_mesaj_gonder(p_oda uuid, p_icerik text, p_ek jsonb default null, p_anahtar uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); m public.oda_mesajlari; v_icerik text := btrim(coalesce(p_icerik, ''));
begin
  if not public.oda_uyesi_mi(p_oda) then raise exception 'oda_yok'; end if;
  if p_anahtar is not null then
    select * into m from public.oda_mesajlari where gonderen = v_ben and anahtar = p_anahtar and oda = p_oda;
  end if;
  if m.id is null then
    if char_length(v_icerik) = 0 then raise exception 'bos_mesaj'; end if;
    if not public.hiz_uygun(v_ben, 'oda_mesaj', 40, 60) then raise exception 'cok_hizli'; end if;
    insert into public.oda_mesajlari (oda, gonderen, icerik, ek, anahtar) values (p_oda, v_ben, left(v_icerik, 2000), p_ek, p_anahtar)
      on conflict (gonderen, anahtar) where anahtar is not null do nothing
      returning * into m;
    if m.id is null then
      select * into m from public.oda_mesajlari where gonderen = v_ben and anahtar = p_anahtar and oda = p_oda;
    end if;
    update public.odalar set son_mesaj = now() where id = p_oda;
    -- Araya giren yoldaş mesajı okunmuş sayılmasın: yalnız benden öncesi zaten okunduysa ilerlet
    update public.oda_uyeleri u set son_okunan = m.id where u.oda = p_oda and u.kisi = v_ben and u.son_okunan < m.id
      and not exists (select 1 from public.oda_mesajlari x where x.oda = p_oda and x.id > u.son_okunan and x.id < m.id
                        and x.gonderen is distinct from v_ben and x.tur = 'mesaj');
  end if;
  return public.oda_mesaj_json(m);
end $$;
revoke execute on function public.oda_mesaj_gonder(uuid, text, jsonb, uuid) from public, anon;
grant execute on function public.oda_mesaj_gonder(uuid, text, jsonb, uuid) to authenticated;

create or replace function public.oda_getir(p_oda uuid, p_once bigint, p_limit integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v jsonb; v_son bigint;
begin
  if not public.oda_uyesi_mi(p_oda) then raise exception 'oda_yok'; end if;
  select max(id) into v_son from public.oda_mesajlari where oda = p_oda;
  if v_son is not null and p_once is null then
    update public.oda_uyeleri set son_okunan = v_son where oda = p_oda and kisi = v_ben and son_okunan < v_son;
  end if;
  select jsonb_build_object(
    'oda', (select jsonb_build_object('id', o.id, 'ad', o.ad, 'olusturma', o.olusturma, 'kurucu', o.kurucu,
              'ben_kurucu', o.kurucu = v_ben) from public.odalar o where o.id = p_oda),
    'uyeler', (select jsonb_agg(public.profil_json(p) || jsonb_build_object('oda_rol', x.rol) order by (x.rol = 'kurucu') desc, x.katilma)
                 from public.oda_uyeleri x join public.profiller p on p.id = x.kisi where x.oda = p_oda),
    'mesajlar', coalesce((select jsonb_agg(public.oda_mesaj_json(m) order by m.id)
      from (select * from public.oda_mesajlari where oda = p_oda and not (v_ben = any(gizli)) and (p_once is null or id < p_once)
             order by id desc limit least(greatest(coalesce(p_limit, 60), 1), 100)) m), '[]'::jsonb))
  into v;
  return v;
end $$;

create or replace function public.oda_yeni(p_oda uuid, p_sonra bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v jsonb; v_son bigint;
begin
  if not public.oda_uyesi_mi(p_oda) then raise exception 'oda_yok'; end if;
  select coalesce(jsonb_agg(public.oda_mesaj_json(m) order by m.id), '[]'::jsonb), max(m.id) into v, v_son
    from (select * from public.oda_mesajlari where oda = p_oda and id > coalesce(p_sonra, 0) and not (v_ben = any(gizli)) order by id limit 100) m;
  if v_son is not null then
    update public.oda_uyeleri set son_okunan = v_son where oda = p_oda and kisi = v_ben and son_okunan < v_son;
  end if;
  return v;
end $$;

-- ---------- silme ----------
-- Herkesten: satır tamamen kalkar, iki tarafa da haber gider. Yalnız gönderen silebilir.
create or replace function public.mesaj_sil(p_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.mesajlar;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  delete from public.mesajlar where id = p_id and gonderen = v_ben returning * into v;
  if v.id is null then return false; end if;
  begin
    perform realtime.send(jsonb_build_object('id', v.id), 'sil', 'kisi:' || v.alici::text, true);
    perform realtime.send(jsonb_build_object('id', v.id), 'sil', 'kisi:' || v_ben::text, true);
  exception when others then null;   -- haber gitmezse açık sohbet yoklamada yenilenir
  end;
  return true;
end $$;
-- Benden: yalnız isteyenin ekranından kalkar, geri alınabilir. İki taraf da sildiyse bir gün sonra satır da kalkar.
create or replace function public.mesaj_gizle(p_id bigint, p_gizle boolean default true)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid());
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  if not exists (select 1 from public.mesajlar where id = p_id and v_ben in (gonderen, alici)) then return false; end if;
  if coalesce(p_gizle, true) then
    insert into public.mesaj_gizleyen (kisi, mesaj) values (v_ben, p_id) on conflict do nothing;
    delete from public.mesajlar m using public.mesaj_gizleyen a, public.mesaj_gizleyen b
     where a.kisi = v_ben and a.mesaj = m.id and b.mesaj = m.id and b.kisi <> v_ben and greatest(a.zaman, b.zaman) < now() - interval '1 day';
  else
    delete from public.mesaj_gizleyen where kisi = v_ben and mesaj = p_id;
  end if;
  return true;
end $$;
create or replace function public.oda_mesaj_sil(p_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.oda_mesajlari;
begin
  delete from public.oda_mesajlari where id = p_id and gonderen = v_ben and tur = 'mesaj' and public.oda_uyesi_mi(oda) returning * into v;
  if v.id is null then return false; end if;
  begin
    perform realtime.send(jsonb_build_object('id', v.id), 'sil', 'oda:' || v.oda::text, true);
  exception when others then null;
  end;
  return true;
end $$;
create or replace function public.oda_mesaj_gizle(p_id bigint, p_gizle boolean default true)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); n integer;
begin
  update public.oda_mesajlari set gizli = case when p_gizle then array_append(array_remove(gizli, v_ben), v_ben) else array_remove(gizli, v_ben) end
    where id = p_id and tur = 'mesaj' and public.oda_uyesi_mi(oda);
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke execute on function public.mesaj_sil(bigint), public.mesaj_gizle(bigint, boolean), public.oda_mesaj_sil(bigint), public.oda_mesaj_gizle(bigint, boolean) from public, anon;
grant execute on function public.mesaj_sil(bigint), public.mesaj_gizle(bigint, boolean), public.oda_mesaj_sil(bigint), public.oda_mesaj_gizle(bigint, boolean) to authenticated;

-- Kişiye özel haber kanalı: yalnız sahibi dinler
drop policy if exists "kisi kendi kanalini dinler" on realtime.messages;
create policy "kisi kendi kanalini dinler" on realtime.messages for select to authenticated
  using (realtime.messages.extension = 'broadcast' and (select realtime.topic()) = 'kisi:' || (select auth.uid())::text);

-- Listelerin son satırı da kendinden silineni göstermesin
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
            from m group by kisi)
  select coalesce(jsonb_agg(jsonb_build_object(
      'kisi', public.profil_kisa(son.kisi),
      'son', son.icerik, 'zaman', son.olusturma,
      'benden', son.gonderen = (select auth.uid()), 'okunmamis', say.n)
      order by son.id desc), '[]'::jsonb)
    from son join say using (kisi);
$$;
create or replace function public.odalarim() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'ad', o.ad, 'son_mesaj', o.son_mesaj,
      'uye_sayisi', (select count(*) from public.oda_uyeleri x where x.oda = o.id),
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

-- ---------- dosyalar: herkese kapalı kova, yalnız iki taraf ya da oda üyeleri ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sohbet', 'sohbet', false, 8388608, array['image/jpeg', 'image/gif', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Yol: <gönderen>/<alıcı>/<ad> ya da <gönderen>/oda-<oda>/<ad>. Günde en fazla 100 dosya ve 60 MB.
-- Karşı taraf dosyayı ancak onu taşıyan mesaj duruyorsa okur: gitmeyen ya da geri alınan mesajın dosyası kimseye açılmaz.
create or replace function public.sohbet_dosyasi(p_ad text, p_yaz boolean)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); k text[] := string_to_array(p_ad, '/'); v_hedef uuid;
  c constant text := '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
begin
  if v_ben is null or coalesce(array_length(k, 1), 0) <> 3 or k[1] !~ ('^' || c || '$') or k[2] !~ ('^(oda-)?' || c || '$')
     or k[3] !~ '^[0-9a-f]{32}\.(jpg|gif|webp)$' then return false; end if;
  v_hedef := right(k[2], 36)::uuid;
  if p_yaz then
    if k[1] <> v_ben::text then return false; end if;
    if (select count(*) >= 100 or coalesce(sum((o.metadata ->> 'size')::bigint), 0) > 60 * 1048576 from storage.objects o
         where o.bucket_id = 'sohbet' and o.name like v_ben::text || '/%' and o.created_at > now() - interval '1 day') then return false; end if;
    if k[2] like 'oda-%' then return public.oda_uyesi_mi(v_hedef); end if;
    return v_hedef <> v_ben and exists (select 1 from public.profiller where id = v_hedef) and not public.engelli_mi(v_ben, v_hedef);
  end if;
  if k[1] = v_ben::text then return true; end if;
  if k[2] like 'oda-%' then
    return public.oda_uyesi_mi(v_hedef) and exists (select 1 from public.oda_mesajlari m where m.oda = v_hedef and m.ek ->> 'y' = p_ad);
  end if;
  return v_hedef = v_ben and exists (select 1 from public.mesajlar m where m.alici = v_ben and m.ek ->> 'y' = p_ad);
end $$;
revoke execute on function public.sohbet_dosyasi(text, boolean) from public, anon;
grant execute on function public.sohbet_dosyasi(text, boolean) to authenticated;

drop policy if exists erkam_sohbet_yukle on storage.objects;
create policy erkam_sohbet_yukle on storage.objects for insert to authenticated
  with check (bucket_id = 'sohbet' and public.sohbet_dosyasi(name, true));
drop policy if exists erkam_sohbet_oku on storage.objects;
create policy erkam_sohbet_oku on storage.objects for select to authenticated
  using (bucket_id = 'sohbet' and public.sohbet_dosyasi(name, false));
drop policy if exists erkam_sohbet_sil on storage.objects;
create policy erkam_sohbet_sil on storage.objects for delete to authenticated
  using (bucket_id = 'sohbet' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Mesajı kalmamış dosyalar (silinen mesaj, kapatılan hesap, yarım kalan gönderim): depo-temizle işlevi siler.
-- İki gün beklenir, çünkü bağlantısı kopan telefon dosyayı yüklediği mesajı bir gün boyunca yeniden dener.
create or replace function public.yetim_sohbet()
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(o.name), '{}') from storage.objects o
   where o.bucket_id = 'sohbet' and o.created_at < now() - interval '2 days'
     and not exists (select 1 from public.mesajlar m where m.ek ->> 'y' = o.name)
     and not exists (select 1 from public.oda_mesajlari m where m.ek ->> 'y' = o.name);
$$;
-- gif-ara işlevinin ortak sayacı: kişi başına dakikada 40 arama
create or replace function public.gif_hakki(p_kisi uuid)
returns boolean language sql security definer set search_path = '' as $$ select public.hiz_uygun(p_kisi, 'gif', 40, 60); $$;
revoke execute on function public.yetim_sohbet(), public.gif_hakki(uuid) from public, anon, authenticated;
grant execute on function public.yetim_sohbet(), public.gif_hakki(uuid) to service_role;
