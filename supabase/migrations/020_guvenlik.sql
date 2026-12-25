-- ERKAM 020 — güvenlik sıkılaştırması. Yeni özellik getirmez, yayındaki uygulama sürümleriyle uyumludur ve tek başına uygulanabilir.

-- ---------- 0. Canlıda olup depoda eksik kalanlar ----------
-- Depodan sıfırdan kurulan veritabanı canlıyla aynı olsun diye; canlıda hiçbir şeyi değiştirmez.
create table if not exists public.uygulama_ayar (ad text primary key, deger jsonb not null);
create table if not exists public.ulak_gidenler (tur text not null, id bigint not null, zaman timestamptz not null default now(), primary key (tur, id));   -- aynı bildirim iki kez gitmesin
alter table public.uygulama_ayar enable row level security;
alter table public.ulak_gidenler enable row level security;
create or replace function public.firebase_ayar()
 returns jsonb
 language sql
 stable security definer
 set search_path = ''
as $$
  select coalesce((select deger from public.uygulama_ayar where ad = 'firebase_istemci'), 'null'::jsonb);
$$;
create or replace function public.ulak_tetikle()
 returns trigger
 language plpgsql
 security definer
 set search_path = ''
as $$
begin
  if not exists (select 1 from public.cihazlar where kullanici = new.alici) then return null; end if;
  perform net.http_post(
    url := 'https://xzbprcsiwaoxcmzklayu.supabase.co/functions/v1/ulak-bildirim',
    body := jsonb_build_object('tur', tg_argv[0], 'id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json'),
    timeout_milliseconds := 8000);
  return null;
exception when others then
  return null;
end $$;

-- ---------- 1. Depo temizliği ----------
-- Akıştaki küçük önizlemeler (medya[].kucuk) sayılmadığı için temizlik onları da "kullanılmıyor" sanıp silebiliyordu.
create or replace function public.yetim_dosyalar()
returns text[] language sql stable security definer set search_path = '' as $$
  with kullanilan as (
    select avatar_yol as yol from public.profiller union all select kapak_yol from public.profiller
    union all select gorsel_yol from public.kelamlar
    union all select e.value ->> a from public.kelamlar k, jsonb_array_elements(k.medya) e, unnest(array['yol', 'kapak', 'kucuk']) a)
  select coalesce(array_agg(o.name), '{}') from storage.objects o
   where o.bucket_id = 'gorseller' and o.created_at < now() - interval '1 hour'
     and not exists (select 1 from kullanilan u where u.yol = o.name);
$$;
revoke execute on function public.yetim_dosyalar() from public, anon, authenticated;
grant execute on function public.yetim_dosyalar() to service_role;

-- ---------- 2. Silmeyle sıfırlanmayan hız sayacı ----------
create table if not exists public.hiz_sayaci (
  kisi uuid not null references public.profiller(id) on delete cascade,
  tur text not null,
  pencere timestamptz not null,
  sayi integer not null default 1,
  primary key (kisi, tur, pencere)
);
alter table public.hiz_sayaci enable row level security;
revoke all on public.hiz_sayaci from anon, authenticated;
-- true: sınır aşılmadı. Satır kilidi sayesinde aynı anda gelen istekler de sırayla sayılır.
create or replace function public.hiz_uygun(p_kisi uuid, p_tur text, p_sinir integer, p_saniye integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if p_kisi is null then return true; end if;
  insert into public.hiz_sayaci as h (kisi, tur, pencere)
    values (p_kisi, p_tur, to_timestamp(floor(extract(epoch from now()) / p_saniye) * p_saniye))
    on conflict (kisi, tur, pencere) do update set sayi = h.sayi + 1 returning h.sayi into n;
  if n = 1 then delete from public.hiz_sayaci where kisi = p_kisi and pencere < now() - interval '2 days'; end if;
  return n <= p_sinir;
end $$;
revoke execute on function public.hiz_uygun(uuid, text, integer, integer) from public, anon, authenticated;

create or replace function public.mesaj_once() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.okundu := false;
  new.olusturma := now();
  new.icerik := btrim(new.icerik);
  if not public.hiz_uygun(new.gonderen, 'mesaj', 40, 60) then raise exception 'cok_hizli'; end if;
  return new;
end $$;

create or replace function public.sikayet_once() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.durum := 'yeni'; new.olusturma := now();
  if not public.hiz_uygun(new.bildiren, 'sikayet', 20, 86400) then raise exception 'cok_hizli'; end if;
  return new;
end $$;
drop trigger if exists sikayet_once on public.sikayetler;
create trigger sikayet_once before insert on public.sikayetler for each row execute function public.sikayet_once();

-- Tasdiki ya da yoldaşlığı açıp kapatarak karşıdakinin telefonuna art arda bildirim yağdırılamasın
create or replace function public.yavas_bildirim() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kimden is not null and not public.hiz_uygun(new.kimden, 'bildirim:' || new.tur || ':' || new.alici::text,
       case when new.tur in ('cevap', 'etiket') then 30 else 10 end, 600) then return null; end if;
  return new;
end $$;
drop trigger if exists yavas_bildirim on public.bildirimler;
create trigger yavas_bildirim before insert on public.bildirimler for each row execute function public.yavas_bildirim();

-- Uzletteki yoldaşa mesaj yazılamaz kuralı yalnız işlevdeydi; tabloya doğrudan yazılınca aşılıyordu
create or replace function public.uzlet_mesaj() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.profiller where id = new.alici and uzlet) then raise exception 'uzlette'; end if;
  return new;
end $$;
drop trigger if exists uzlet_mesaj on public.mesajlar;
create trigger uzlet_mesaj before insert on public.mesajlar for each row execute function public.uzlet_mesaj();

-- ---------- 3. Kelam: hız sınırı ve dosya yolları ----------
do $$
declare d text; e text;
begin
  select pg_get_functiondef('public.kelam_once()'::regprocedure) into d;
  if position('hiz_uygun' in d) = 0 then
    e := d;
    d := regexp_replace(d, 'if \(select count\(\*\) from public\.kelamlar\s+where yazar = new\.yazar and olusturma > now\(\) - interval ''1 minute''\) >= 8 then',
                        'if not public.hiz_uygun(new.yazar, ''kelam'', 8, 60) then', 'g');
    d := replace(d, $r$like new.yazar::text || '/%'$r$, $r$~ ('^' || new.yazar::text || '/[A-Za-z0-9._-]{1,120}$')$r$);
    d := replace(d, 'new.medya := v_medya;', $r$new.medya := v_medya;
  if new.gorsel_yol is not null and new.gorsel_yol !~ ('^' || new.yazar::text || '/[A-Za-z0-9._-]{1,120}$') then new.gorsel_yol := null; end if;$r$);
    if (length(d) - length(replace(d, 'hiz_uygun', ''))) / length('hiz_uygun') <> 2 or position('new.gorsel_yol !~' in d) = 0
       or position('interval ''1 minute''' in d) > 0 or position('/%' in d) > 0 then raise exception 'kelam_once degistirilemedi'; end if;
    execute d;
  end if;
end $$;
alter table public.profiller drop constraint if exists profiller_dosya_yolu;
alter table public.profiller add constraint profiller_dosya_yolu check (
  (avatar_yol is null or avatar_yol ~ ('^' || id::text || '/[A-Za-z0-9._-]{1,120}$')) and
  (kapak_yol is null or kapak_yol ~ ('^' || id::text || '/[A-Za-z0-9._-]{1,120}$')));

-- ---------- 4. Üyeler birbirinin ceza, onay ve bildirim ayarını göremesin ----------
-- Tablo üyelere satır satır açıktı ve bütün sütunları okutuyordu. Artık yalnız herkese görünen sütunlar okunur.
create or replace function public.profil_kisa(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select public.profil_json(p) from public.profiller p where p.id = p_id;
$$;
create or replace function public.hesap_gizli(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select uzak or uzlet from public.profiller where id = p_id), true);
$$;
revoke execute on function public.profil_kisa(uuid), public.hesap_gizli(uuid) from public, anon;
grant execute on function public.profil_kisa(uuid), public.hesap_gizli(uuid) to authenticated;

create or replace function public.kelam_json(k public.kelamlar) returns jsonb
language sql stable set search_path = '' as $$
  select case when k.nakil_id is not null then
    (select public.kelam_json(o) from public.kelamlar o where o.id = k.nakil_id)
      || jsonb_build_object('nakleden', public.profil_kisa(k.yazar), 'nakil_kayit', k.id, 'nakil_tarih', k.olusturma)
  else jsonb_build_object(
    'id', k.id, 'icerik', k.icerik, 'kategori', k.kategori, 'muhurler', k.muhurler,
    'gorsel_yol', k.gorsel_yol, 'medya', k.medya, 'ust_id', k.ust_id,
    'tasdik_sayisi', k.tasdik_sayisi, 'cevap_sayisi', k.cevap_sayisi, 'olusturma', k.olusturma,
    'nakil_sayisi', k.nakil_sayisi, 'gorulme', k.gorulme, 'tadil', k.tadil,
    'yazar', public.profil_kisa(k.yazar),
    'tasdikledim', exists (select 1 from public.tasdikler t where t.kelam_id = k.id and t.kisi_id = (select auth.uid())),
    'heybemde', exists (select 1 from public.heybe h where h.kelam_id = k.id and h.kisi_id = (select auth.uid())),
    'nakledildi', exists (select 1 from public.kelamlar n where n.nakil_id = k.id and n.yazar = (select auth.uid())),
    -- gorebilir(): misafir akışı kurallara takılmadan okuduğu için, sonradan gizlenen hesabın alıntısı orada görünüyordu
    'iktibas', case when k.iktibas_id is null then null else coalesce(
      (select jsonb_build_object('id', q.id, 'icerik', left(q.icerik, 500), 'medya', q.medya, 'olusturma', q.olusturma, 'yazar', public.profil_kisa(q.yazar))
         from public.kelamlar q where q.id = k.iktibas_id and public.gorebilir(q.yazar)), '{"silindi": true}'::jsonb) end,
    'istisare', public.istisare_kelam(k.id))
  end;
$$;

do $$
declare d text; f regprocedure; n integer;
begin
  -- profiller satırının tamamını okuyan üye işlevleri: herkese açık özeti kullansınlar
  foreach f in array array['public.sohbet_getir(uuid,bigint,integer)', 'public.sohbet_listesi()', 'public.bildirim_listesi(integer)']::regprocedure[] loop
    d := regexp_replace(pg_get_functiondef(f), '\(select public\.profil_json\(p\) from public\.profiller p where p\.id = ([a-z_.]+)\)', 'public.profil_kisa(\1)', 'g');
    if position('profil_json(p)' in d) > 0 then raise exception '% degistirilemedi', f; end if;
    execute d;
  end loop;
  d := pg_get_functiondef('public.ara(text)'::regprocedure);
  if position('hesap_gizli' in d) = 0 then
    d := replace(d, 'public.profil_json(p) ||', 'public.profil_kisa(p.id) ||');
    d := regexp_replace(d, 'not (\(p\.uzlet or p\.uzak\)|exists \(\s*select 1 from public\.profiller x where x\.id = p\.id and \(x\.uzlet or x\.uzak\)\))', 'not public.hesap_gizli(p.id)');
    if position('hesap_gizli' in d) = 0 or position('profil_json(p)' in d) > 0 then raise exception 'ara degistirilemedi'; end if;
    execute d;
  end if;
end $$;
revoke select on public.profiller from authenticated;
grant select (id, kunye, isim, biyografi, avatar_yol, kapak_yol, izole, rol, olusturma, onayli, seckin, uzlet) on public.profiller to authenticated;

-- Kim neyi tasdiklemiş: yalnız kendi tasdiklerim
drop policy if exists tasdik_gor on public.tasdikler;
create policy tasdik_gor on public.tasdikler for select to authenticated using (kisi_id = (select auth.uid()));

-- ---------- 5. Açılış sayacı ve yükleme payı ----------
-- Açılış kaydı girişsiz çağrılır: sahte cihazlarla tablo şişirilemesin
create or replace function public.acilis_kaydet(p_cihaz uuid, p_marka text, p_model text, p_android text, p_surum text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_kim uuid := (select auth.uid());
begin
  if p_cihaz is null then return; end if;
  if exists (select 1 from public.acilislar a
              where a.cihaz = p_cihaz and a.zaman > now() - interval '10 minutes'
                and a.kullanici is not distinct from v_kim) then
    return;
  end if;
  if (select count(*) from public.acilislar where zaman > now() - interval '1 minute') >= 120 then return; end if;
  insert into public.acilislar (cihaz, kullanici, marka, model, android, surum)
  values (p_cihaz, v_kim, left(coalesce(p_marka, ''), 40), left(coalesce(p_model, ''), 60),
          left(coalesce(p_android, ''), 12), left(coalesce(p_surum, ''), 20));
  delete from public.acilislar where zaman < now() - interval '90 days' or id < (select max(id) - 50000 from public.acilislar);
end $$;

-- Tek kişi bütün depoyu dolduramasın: günde en çok 200 dosya ve 300 MB
create or replace function public.yukleme_uygun()
returns boolean language sql stable security definer set search_path = '' as $$
  select count(*) < 200 and coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 300 * 1048576
    from storage.objects o where o.bucket_id = 'gorseller' and o.name like (select auth.uid())::text || '/%' and o.created_at > now() - interval '1 day';
$$;
revoke execute on function public.yukleme_uygun() from public, anon;
grant execute on function public.yukleme_uygun() to authenticated;
drop policy if exists erkam_gorsel_yukle on storage.objects;
create policy erkam_gorsel_yukle on storage.objects for insert to authenticated
  with check (bucket_id = 'gorseller' and (storage.foldername(name))[1] = (select auth.uid())::text and public.yukleme_uygun());

-- ---------- 6. Emanet onayı ----------
do $$
declare d text;
begin
  d := pg_get_functiondef('public.emanet_onayla(integer,date,jsonb)'::regprocedure);
  if position('onay_gecersiz' in d) = 0 then
    d := replace(d, $r$if v_ben is null then raise exception 'giris_gerekli'; end if;$r$, $r$if v_ben is null then raise exception 'giris_gerekli'; end if;
  if p_surum is null or p_surum not between 1 and 99999 or length(coalesce(p_onaylar, '{}')::text) > 2000 or not public.hiz_uygun(v_ben, 'emanet', 20, 86400) then raise exception 'onay_gecersiz'; end if;$r$);
    if position('onay_gecersiz' in d) = 0 then raise exception 'emanet_onayla degistirilemedi'; end if;
    execute d;
  end if;
end $$;

-- ---------- 7. Hesap silme ve veri dökümü ----------
-- Hesap silinince dosyalar bir sonraki elle temizliği beklemesin
create or replace function public.hesabimi_sil()
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid());
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  delete from auth.users where id = v_ben;
  begin
    perform net.http_post(url := 'https://xzbprcsiwaoxcmzklayu.supabase.co/functions/v1/depo-temizle', body := '{}'::jsonb,
                          headers := jsonb_build_object('Content-Type', 'application/json'), timeout_milliseconds := 8000);
  exception when others then null;   -- temizlik çağrılamasa da hesap silinir
  end;
  return true;
end $$;

-- "Verilerimi indir": meclis odaları, engeller, oylar, oturumlar ve açılış kayıtları eksikti
do $$
declare d text;
begin
  d := pg_get_functiondef('public.verilerim()'::regprocedure);
  if position('meclis_odalari' in d) = 0 then
    d := replace(d, $r$'icerik', m.icerik, 'tarih', m.olusturma) order by m.olusturma) from public.mesajlar m$r$,
                    $r$'icerik', m.icerik, 'ek', to_jsonb(m) -> 'ek', 'tarih', m.olusturma) order by m.olusturma) from public.mesajlar m$r$);
    d := replace(d, $r$'heybe', coalesce($r$, $r$'meclis_odalari', coalesce((select jsonb_agg(jsonb_build_object('oda', o.ad, 'rol', u.rol, 'katilma', u.katilma)) from public.oda_uyeleri u join public.odalar o on o.id = u.oda where u.kisi = v_ben), '[]'),
    'meclis_mesajlarim', coalesce((select jsonb_agg(jsonb_build_object('oda', o.ad, 'icerik', x.icerik, 'ek', to_jsonb(x) -> 'ek', 'tarih', x.olusturma) order by x.id) from public.oda_mesajlari x join public.odalar o on o.id = x.oda where x.gonderen = v_ben and x.tur = 'mesaj'), '[]'),
    'istisare_oylarim', coalesce((select jsonb_agg(jsonb_build_object('istisare', y.istisare, 'secim', y.secim, 'tarih', y.olusturma)) from public.istisare_oylari y where y.kisi = v_ben), '[]'),
    'engellediklerim', coalesce((select jsonb_agg(jsonb_build_object('kisi', (select '@' || q.kunye from public.profiller q where q.id = g.engellenen), 'tur', g.tur, 'tarih', g.olusturma)) from public.engeller g where g.engelleyen = v_ben), '[]'),
    'oturum_cihazlari', coalesce((select jsonb_agg(to_jsonb(c) - 'kisi' - 'oturum') from public.oturum_cihazlari c where c.kisi = v_ben), '[]'),
    'acilis_kayitlari', coalesce((select jsonb_agg(jsonb_build_object('marka', a.marka, 'model', a.model, 'android', a.android, 'surum', a.surum, 'tarih', a.zaman)) from public.acilislar a where a.kullanici = v_ben), '[]'),
    'heybe', coalesce($r$);
    if position('meclis_odalari' in d) = 0 or position($r$to_jsonb(m) -> 'ek'$r$ in d) = 0 then raise exception 'verilerim degistirilemedi'; end if;
    execute d;
  end if;
end $$;

-- ---------- 8. Gereksiz yetkiler ----------
-- Misafire yalnız şunlar açık kalır: acilis_kaydet, firebase_ayar, kunye_musait, misafir_sura, misafir_suffe, misafir_ders
do $$
declare f record; t record;
begin
  for f in select p.oid::regprocedure as ad, p.proname, p.prorettype = 'trigger'::regtype as tetik,
                  has_function_privilege('authenticated', p.oid, 'execute') as uye from pg_proc p
            where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' loop
    if f.proname not in ('acilis_kaydet', 'firebase_ayar', 'kunye_musait', 'misafir_sura', 'misafir_suffe', 'misafir_ders') then
      execute format('revoke execute on function %s from public, anon', f.ad);
      if f.uye then execute format('grant execute on function %s to authenticated', f.ad); end if;   -- üyenin yetkisi "herkes"ten geliyorduysa kaybolmasın
    end if;
    -- Tetikleyiciler ve yalnız başka işlevlerin içinden çağrılanlar (kim kimi engellemiş, kim kiminle yoldaş gibi soruları cevaplardı)
    if f.tetik or f.proname in ('engelli_mi', 'yoldas_mi', 'oda_uyesi_mi', 'oda_mesaj_json', 'istisare_gorebilir', 'kunye_ayrilmis', 'simdiki_oturum', 'yonetim_denetle') then
      execute format('revoke execute on function %s from authenticated', f.ad);
    end if;
  end loop;
  for t in select c.oid::regclass as ad, c.relname,
                  exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as kural
             from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') loop
    execute format('revoke all on %s from anon', t.ad);
    if t.kural then execute format('revoke truncate, references, trigger on %s from authenticated', t.ad);
    else execute format('revoke all on %s from authenticated', t.ad); end if;
  end loop;
end $$;
revoke all on public.basvurular, public.emanet_kayitlari from authenticated;
grant select on public.basvurular, public.emanet_kayitlari to authenticated;
revoke insert on public.sikayetler from authenticated;
grant insert (bildiren, kelam_id, hedef_kisi, sebep) on public.sikayetler to authenticated;
revoke all on all sequences in schema public from anon;
-- Bundan sonra açılacak tablo ve işlevler kendiliğinden misafire açılmasın
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;
