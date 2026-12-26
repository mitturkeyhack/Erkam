-- ERKAM 027 — meclis odası yönetimi (yönetici, izinler, susturma, sabit mesaj), mesaj ve hesap şikâyeti,
-- hesabını silen yoldaşın oda mesajlarının da silinmesi.
-- Eski uygulama sürümleri çalışmaya devam eder: yeni parametreler isteğe bağlı, yanıtlara yalnız alan eklenir.

alter table public.odalar add column if not exists izin_yaz boolean not null default true,
  add column if not exists izin_ekle boolean not null default false, add column if not exists izin_sabit boolean not null default false;

do $goc$
declare k text;
begin
  for k in select conname from pg_constraint where conrelid = 'public.oda_uyeleri'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%rol%' loop
    execute format('alter table public.oda_uyeleri drop constraint %I', k);
  end loop;
  alter table public.oda_uyeleri add constraint oda_uyeleri_rol_check check (rol in ('kurucu', 'yonetici', 'uye'));
end $goc$;

-- Susturma üyelikten ayrı durur: odadan çıkıp dönmek süreyi silmez
create table if not exists public.oda_susturma (
  oda uuid not null references public.odalar(id) on delete cascade,
  kisi uuid not null references public.profiller(id) on delete cascade,
  bitis timestamptz not null,
  primary key (oda, kisi)
);
create table if not exists public.oda_sabitleri (
  mesaj bigint primary key references public.oda_mesajlari(id) on delete cascade,
  oda uuid not null references public.odalar(id) on delete cascade,
  kisi uuid references public.profiller(id) on delete set null,
  zaman timestamptz not null default now()
);
create index if not exists oda_sabitleri_oda_idx on public.oda_sabitleri (oda, zaman desc);
alter table public.oda_susturma enable row level security;
alter table public.oda_sabitleri enable row level security;
revoke all on public.oda_susturma, public.oda_sabitleri from public, anon, authenticated;

-- ---------- yetki ----------
create or replace function public.oda_rolum(p_oda uuid)
returns text language sql stable security definer set search_path = '' as $$
  select rol from public.oda_uyeleri where oda = p_oda and kisi = (select auth.uid());
$$;
create or replace function public.oda_sustum(p_oda uuid)
returns timestamptz language sql stable security definer set search_path = '' as $$
  select bitis from public.oda_susturma where oda = p_oda and kisi = (select auth.uid()) and bitis > now();
$$;
-- Yazamıyorsa sebebiyle durdurur. Kurucu ve yönetici her zaman yazar.
create or replace function public.oda_yazma_denetle(p_oda uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
declare v_rol text := public.oda_rolum(p_oda);
begin
  if v_rol is null then raise exception 'oda_yok'; end if;
  if v_rol in ('kurucu', 'yonetici') then return; end if;
  if public.oda_sustum(p_oda) is not null then raise exception 'oda_susturuldun'; end if;
  if not (select izin_yaz from public.odalar where id = p_oda) then raise exception 'oda_yazma_kapali'; end if;
end $$;
-- Kurucu herkesi, yönetici yalnız üyeleri yönetir; kimse kendini. Oda satırını kilitler: aynı anda verilen kararlar sıraya girer.
create or replace function public.oda_yetki(p_oda uuid, p_kisi uuid default null)
returns text language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v_rol text; v_o text;
begin
  perform 1 from public.odalar where id = p_oda for update;
  v_rol := public.oda_rolum(p_oda);
  if v_rol is null or v_rol = 'uye' then raise exception 'yetki_yok'; end if;
  if p_kisi is not null then
    if p_kisi = v_ben then raise exception 'yetki_yok'; end if;
    select rol into v_o from public.oda_uyeleri where oda = p_oda and kisi = p_kisi;
    if v_o = 'kurucu' or (v_o = 'yonetici' and v_rol <> 'kurucu') then raise exception 'yetki_yok'; end if;
  end if;
  return v_rol;
end $$;
-- Açık odalar bilgiyi baştan alsın. Haber gitmese de iş tamamlanır.
create or replace function public.oda_haber(p_oda uuid, p_olay text, p jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(p, p_olay, 'oda:' || p_oda::text, true);
exception when others then null;
end $$;

-- ---------- kuruculuk devri ----------
-- Kurucu hangi yolla giderse gitsin (ayrılma, hesap silme) oda sahipsiz kalmaz: önce en eski yönetici, yoksa en eski üye. Kimse kalmadıysa oda kapanır.
create or replace function public.oda_devret()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_yeni uuid;
begin
  perform 1 from public.odalar where id = old.oda for update;
  if not found then return null; end if;
  if exists (select 1 from public.oda_uyeleri where oda = old.oda and rol = 'kurucu') then return null; end if;
  loop      -- seçilen yoldaş tam o sırada ayrılırsa sıradaki seçilir
    select u.kisi into v_yeni from public.oda_uyeleri u where u.oda = old.oda and exists (select 1 from public.profiller p where p.id = u.kisi)
      order by (u.rol = 'yonetici') desc, u.katilma, u.kisi limit 1;
    if v_yeni is null then delete from public.odalar where id = old.oda; return null; end if;
    update public.oda_uyeleri set rol = 'kurucu' where oda = old.oda and kisi = v_yeni;
    exit when found;
  end loop;
  update public.odalar set kurucu = v_yeni where id = old.oda;
  delete from public.oda_susturma where oda = old.oda and kisi = v_yeni;
  return null;
end $$;
drop trigger if exists oda_devret on public.oda_uyeleri;
create trigger oda_devret after delete on public.oda_uyeleri for each row when (old.rol = 'kurucu') execute function public.oda_devret();

-- Bugüne kadar kurucusu hesabını silmiş odalar varsa onlara da kurucu bulunur
do $goc$
declare r record; v uuid;
begin
  for r in select id from public.odalar o where not exists (select 1 from public.oda_uyeleri u where u.oda = o.id and u.rol = 'kurucu') loop
    select kisi into v from public.oda_uyeleri where oda = r.id order by katilma, kisi limit 1;
    if v is not null then
      update public.oda_uyeleri set rol = 'kurucu' where oda = r.id and kisi = v;
      update public.odalar set kurucu = v where id = r.id;
    end if;
  end loop;
end $goc$;

-- p_yeni: ayrılan kurucunun odayı bıraktığı yoldaş (eski sürümler göndermez, o zaman kendiliğinden devredilir)
drop function if exists public.oda_ayril(uuid);
create or replace function public.oda_ayril(p_oda uuid, p_yeni uuid default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v_isim text; v_rol text; v_ad text;
begin
  perform 1 from public.odalar where id = p_oda for update;
  v_rol := public.oda_rolum(p_oda);
  if v_rol is null then raise exception 'oda_yok'; end if;
  if v_rol = 'kurucu' and p_yeni is not null then
    if p_yeni = v_ben or not exists (select 1 from public.oda_uyeleri where oda = p_oda and kisi = p_yeni) then raise exception 'uye_yok'; end if;
    update public.oda_uyeleri set rol = 'uye' where oda = p_oda and kisi = v_ben;
    update public.oda_uyeleri set rol = 'kurucu' where oda = p_oda and kisi = p_yeni;
    update public.odalar set kurucu = p_yeni where id = p_oda;
    delete from public.oda_susturma where oda = p_oda and kisi = p_yeni;
  end if;
  select isim into v_isim from public.profiller where id = v_ben;
  delete from public.oda_uyeleri where oda = p_oda and kisi = v_ben;
  if not exists (select 1 from public.odalar where id = p_oda) then return true; end if;
  if not exists (select 1 from public.oda_uyeleri where oda = p_oda) then delete from public.odalar where id = p_oda; return true; end if;
  insert into public.oda_mesajlari (oda, gonderen, icerik, tur) values (p_oda, null, v_isim || ' odadan ayrıldı.', 'sistem');
  if v_rol = 'kurucu' then
    select p.isim into v_ad from public.odalar o join public.profiller p on p.id = o.kurucu where o.id = p_oda;
    insert into public.oda_mesajlari (oda, gonderen, icerik, tur) values (p_oda, null, 'Odanın yeni kurucusu ' || v_ad || '.', 'sistem');
  end if;
  update public.odalar set son_mesaj = now() where id = p_oda;
  return true;
end $$;

-- ---------- yönetim işleri ----------
create or replace function public.oda_uye_rol(p_oda uuid, p_kisi uuid, p_yonetici boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_isim text;
begin
  if public.oda_yetki(p_oda, p_kisi) <> 'kurucu' then raise exception 'yetki_yok'; end if;
  update public.oda_uyeleri set rol = case when p_yonetici then 'yonetici' else 'uye' end
    where oda = p_oda and kisi = p_kisi and rol <> case when p_yonetici then 'yonetici' else 'uye' end;
  if not found then
    if not exists (select 1 from public.oda_uyeleri where oda = p_oda and kisi = p_kisi) then raise exception 'uye_yok'; end if;
    return false;
  end if;
  if p_yonetici then delete from public.oda_susturma where oda = p_oda and kisi = p_kisi; end if;
  select isim into v_isim from public.profiller where id = p_kisi;
  perform public.oda_sistem(p_oda, v_isim || case when p_yonetici then ' yönetici oldu.' else ' artık yönetici değil.' end);
  return true;
end $$;

create or replace function public.oda_uye_sustur(p_oda uuid, p_kisi uuid, p_dakika integer default null)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare v timestamptz;
begin
  perform public.oda_yetki(p_oda, p_kisi);
  if not exists (select 1 from public.oda_uyeleri where oda = p_oda and kisi = p_kisi) then raise exception 'uye_yok'; end if;
  -- Yönetici susturulmaz: önce yöneticiliği alınır
  if exists (select 1 from public.oda_uyeleri where oda = p_oda and kisi = p_kisi and rol <> 'uye') then raise exception 'yetki_yok'; end if;
  if coalesce(p_dakika, 0) <= 0 then
    delete from public.oda_susturma where oda = p_oda and kisi = p_kisi;
  else
    v := now() + make_interval(mins => least(p_dakika, 43200));
    insert into public.oda_susturma (oda, kisi, bitis) values (p_oda, p_kisi, v) on conflict (oda, kisi) do update set bitis = excluded.bitis;
  end if;
  perform public.oda_haber(p_oda, 'ayar');
  return v;
end $$;

create or replace function public.oda_uye_mesajlari_sil(p_oda uuid, p_kisi uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform public.oda_yetki(p_oda, p_kisi);
  delete from public.oda_mesajlari where oda = p_oda and gonderen = p_kisi and tur = 'mesaj';
  get diagnostics n = row_count;
  if n > 0 then perform public.oda_haber(p_oda, 'kisi_sil', jsonb_build_object('kisi', p_kisi)); end if;
  return n;
end $$;

create or replace function public.oda_uye_cikar(p_oda uuid, p_kisi uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_isim text;
begin
  perform public.oda_yetki(p_oda, p_kisi);
  delete from public.oda_uyeleri where oda = p_oda and kisi = p_kisi;
  if not found then return false; end if;
  select isim into v_isim from public.profiller where id = p_kisi;
  perform public.oda_sistem(p_oda, v_isim || ' odadan çıkarıldı.');
  return true;
end $$;

create or replace function public.oda_duzenle(p_oda uuid, p_ad text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform public.oda_yetki(p_oda);
  if char_length(btrim(coalesce(p_ad, ''))) not between 2 and 40 then raise exception 'oda_adi'; end if;
  update public.odalar set ad = btrim(p_ad) where id = p_oda and ad <> btrim(p_ad);
  if found then perform public.oda_sistem(p_oda, 'Odanın adı "' || btrim(p_ad) || '" oldu.'); end if;
  return true;
end $$;

-- p_izin: 'yaz' | 'ekle' | 'sabit'. p_herkes: bütün üyeler mi, yalnız yöneticiler mi
create or replace function public.oda_izin_ayarla(p_oda uuid, p_izin text, p_herkes boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v boolean := coalesce(p_herkes, false);
begin
  perform public.oda_yetki(p_oda);
  if p_izin = 'yaz' then update public.odalar set izin_yaz = v where id = p_oda and izin_yaz <> v;
  elsif p_izin = 'ekle' then update public.odalar set izin_ekle = v where id = p_oda and izin_ekle <> v;
  elsif p_izin = 'sabit' then update public.odalar set izin_sabit = v where id = p_oda and izin_sabit <> v;
  else raise exception 'izin_yok'; end if;
  if found then
    if p_izin = 'yaz' then perform public.oda_sistem(p_oda, case when v then 'Artık odadaki herkes yazabilir.' else 'Artık odada yalnız yöneticiler yazabilir.' end);
    else perform public.oda_haber(p_oda, 'ayar'); end if;
  end if;
  return v;
end $$;

create or replace function public.oda_uye_ekle(p_oda uuid, p_kisiler uuid[])
returns integer language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); u uuid; n int := 0; v_isim text; v_rol text; v_izin boolean;
begin
  select izin_ekle into v_izin from public.odalar where id = p_oda for update;   -- aynı anda ekleyenler 50 sınırını aşmasın
  v_rol := public.oda_rolum(p_oda);
  if v_rol is null or (v_rol = 'uye' and (not v_izin or public.oda_sustum(p_oda) is not null)) then raise exception 'yetki_yok'; end if;
  foreach u in array coalesce(p_kisiler[1:60], '{}') loop
    if public.oda_kat(p_oda, u, v_ben) = 'uye' then
      select isim into v_isim from public.profiller where id = u;
      perform public.oda_sistem(p_oda, v_isim || ' odaya katıldı.');
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- Yönetenler bütün bekleyenleri, üye yalnız kendi çağırdıklarını görür
create or replace function public.oda_davetlileri(p_oda uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.profil_json(p) order by d.olusturma), '[]'::jsonb)
    from public.oda_davetleri d join public.profiller p on p.id = d.kisi
   where d.oda = p_oda and d.durum <> 'kapali'
     and (public.oda_rolum(p_oda) in ('kurucu', 'yonetici') or (d.eden = (select auth.uid()) and public.oda_uyesi_mi(p_oda)));
$$;

create or replace function public.oda_davet_iptal(p_oda uuid, p_kisi uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform public.oda_yetki(p_oda);   -- odayı kilitler; kabulle aynı kilit: geri alınan davetle odaya girilemesin
  delete from public.bildirimler where alici = p_kisi and tur = 'oda_davet' and oda = p_oda;
  delete from public.oda_davetleri where oda = p_oda and kisi = p_kisi and durum = 'bekliyor';
  get diagnostics n = row_count;
  if n = 0 then
    update public.oda_davetleri set durum = 'kapali' where oda = p_oda and kisi = p_kisi and durum = 'red';
    get diagnostics n = row_count;
  end if;
  return n > 0;
end $$;

-- ---------- sabit mesaj ----------
create or replace function public.oda_mesaj_sabitle(p_id bigint, p_sabit boolean default true)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.oda_mesajlari; v_rol text; v_izin boolean; v_isim text;
begin
  select * into v from public.oda_mesajlari where id = p_id and tur = 'mesaj' and public.oda_uyesi_mi(oda);
  if v.id is null then raise exception 'mesaj_yok'; end if;
  select izin_sabit into v_izin from public.odalar where id = v.oda for update;
  v_rol := public.oda_rolum(v.oda);
  if v_rol is null or (v_rol = 'uye' and (not v_izin or public.oda_sustum(v.oda) is not null)) then raise exception 'yetki_yok'; end if;
  perform public.mesaj_ceza(v_ben, true);
  if not coalesce(p_sabit, true) then
    delete from public.oda_sabitleri where mesaj = p_id;
    if found then perform public.oda_haber(v.oda, 'ayar'); end if;
    return false;
  end if;
  if exists (select 1 from public.oda_sabitleri where mesaj = p_id) then return true; end if;
  if (select count(*) from public.oda_sabitleri where oda = v.oda) >= 10 then raise exception 'sabit_cok'; end if;
  if not public.hiz_uygun(v_ben, 'oda_sabit', 20, 3600) then raise exception 'cok_hizli'; end if;
  insert into public.oda_sabitleri (mesaj, oda, kisi) values (p_id, v.oda, v_ben) on conflict do nothing;
  select isim into v_isim from public.profiller where id = v_ben;
  perform public.oda_sistem(v.oda, v_isim || ' bir mesajı sabitledi.');
  return true;
end $$;

-- ---------- mesajlar: yazma yetkisi ve yöneticinin silmesi ----------
create or replace function public.oda_mesaj_sil(p_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v public.oda_mesajlari;
begin
  -- Kurucu herkesinkini, yönetici yalnız üyelerin (ve odadan ayrılmışların) mesajını siler
  delete from public.oda_mesajlari m where m.id = p_id and m.tur = 'mesaj'
    and ((m.gonderen = (select auth.uid()) and public.oda_uyesi_mi(m.oda)) or public.oda_rolum(m.oda) = 'kurucu'
      or (public.oda_rolum(m.oda) = 'yonetici' and not exists (select 1 from public.oda_uyeleri u where u.oda = m.oda and u.kisi = m.gonderen and u.rol <> 'uye'))) returning m.* into v;
  if v.id is null then return false; end if;
  perform public.oda_haber(v.oda, 'sil', jsonb_build_object('id', v.id));
  return true;
end $$;

do $goc$
declare d text; y text;
begin
  -- Gönderme: aynı anahtarla yeniden deneme sayılmaz, yalnız yeni mesaj denetlenir
  d := pg_get_functiondef('public.oda_mesaj_gonder(uuid, text, jsonb, uuid, bigint)'::regprocedure);
  if position('oda_yazma_denetle' in d) = 0 then
    y := replace(d, $r$if m.id is null then
    if char_length(v_icerik) = 0$r$, $r$if m.id is null then
    perform public.oda_yazma_denetle(p_oda);
    if char_length(v_icerik) = 0$r$);
    if y = d then raise exception 'oda_mesaj_gonder degistirilemedi'; end if; execute y;
  end if;
  d := pg_get_functiondef('public.oda_mesaj_duzenle(bigint, text)'::regprocedure);
  if position('oda_yazma_denetle' in d) = 0 then
    y := replace(d, $r$  perform public.mesaj_ceza(v_ben, true);$r$, $r$  perform public.mesaj_ceza(v_ben, true);
  perform public.oda_yazma_denetle(v.oda);$r$);
    if y = d then raise exception 'oda_mesaj_duzenle degistirilemedi'; end if; execute y;
  end if;
  -- Yazmaya kapalı odada ifade serbest; odada susturulan yeni ifade bırakamaz, bıraktığını kaldırabilir
  d := pg_get_functiondef('public.oda_mesaj_ifade(bigint, text)'::regprocedure);
  if position('oda_sustum' in d) = 0 then
    y := replace(d, $r$  if not public.hiz_uygun(v_ben, 'ifade'$r$, $r$  if coalesce(p_ifade, '') <> '' and public.oda_rolum(v.oda) = 'uye' and public.oda_sustum(v.oda) is not null then raise exception 'oda_susturuldun'; end if;
  if not public.hiz_uygun(v_ben, 'ifade'$r$);
    if y = d then raise exception 'oda_mesaj_ifade degistirilemedi'; end if; execute y;
  end if;
  -- İstişare de yazmak demektir
  d := pg_get_functiondef('public.istisare_kur(uuid, bigint, text[], integer)'::regprocedure);
  if position('oda_yazma_denetle' in d) = 0 then
    y := replace(d, $r$  insert into public.istisareler ($r$, $r$  if p_oda_mesaj is not null then perform public.oda_yazma_denetle((select oda from public.oda_mesajlari where id = p_oda_mesaj)); end if;
  insert into public.istisareler ($r$);
    if y = d then raise exception 'istisare_kur degistirilemedi'; end if; execute y;
  end if;
end $goc$;

create or replace function public.oda_getir(p_oda uuid, p_once bigint, p_limit integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v jsonb; v_son bigint; v_rol text := public.oda_rolum(p_oda); v_yon boolean;
begin
  if v_rol is null then raise exception 'oda_yok'; end if;
  v_yon := v_rol in ('kurucu', 'yonetici');
  select max(id) into v_son from public.oda_mesajlari where oda = p_oda;
  if v_son is not null and p_once is null then
    update public.oda_uyeleri set son_okunan = v_son where oda = p_oda and kisi = v_ben and son_okunan < v_son;
  end if;
  select jsonb_build_object(
    'ozellik', 2,
    'oda', (select jsonb_build_object('id', o.id, 'ad', o.ad, 'olusturma', o.olusturma, 'kurucu', o.kurucu,
              'ben_kurucu', v_rol = 'kurucu', 'rolum', v_rol, 'sustum', case when not v_yon then public.oda_sustum(p_oda) end,
              'izin', jsonb_build_object('yaz', o.izin_yaz, 'ekle', o.izin_ekle, 'sabit', o.izin_sabit)) from public.odalar o where o.id = p_oda),
    -- Kimin susturulduğunu yalnız yönetenler görür
    'uyeler', (select jsonb_agg(public.profil_json(p) || jsonb_build_object('oda_rol', x.rol, 'katilma', x.katilma,
                   'sus', case when v_yon then (select s.bitis from public.oda_susturma s where s.oda = p_oda and s.kisi = x.kisi and s.bitis > now()) end)
                   order by (x.rol = 'kurucu') desc, (x.rol = 'yonetici') desc, x.katilma)
                 from public.oda_uyeleri x join public.profiller p on p.id = x.kisi where x.oda = p_oda),
    'sabitler', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'icerik', left(m.icerik, 500), 'ek', m.ek ->> 't', 'zaman', s.zaman,
                   'isim', (select q.isim from public.profiller q where q.id = m.gonderen)) order by s.zaman desc)
                 from public.oda_sabitleri s join public.oda_mesajlari m on m.id = s.mesaj where s.oda = p_oda and not (v_ben = any(m.gizli))), '[]'::jsonb),
    'mesajlar', coalesce((select jsonb_agg(public.oda_mesaj_json(m) order by m.id)
      from (select * from public.oda_mesajlari where oda = p_oda and not (v_ben = any(gizli)) and (p_once is null or id < p_once)
             order by id desc limit least(greatest(coalesce(p_limit, 60), 1), 100)) m), '[]'::jsonb))
  into v;
  return v;
end $$;

-- ---------- hesap silinince oda mesajları da gider ----------
do $goc$
declare k text;
begin
  for k in select conname from pg_constraint where conrelid = 'public.oda_mesajlari'::regclass and contype = 'f'
      and confrelid = 'public.profiller'::regclass and confdeltype <> 'c' loop
    execute format('alter table public.oda_mesajlari drop constraint %I', k);
    alter table public.oda_mesajlari add constraint oda_mesajlari_gonderen_fkey foreign key (gonderen) references public.profiller(id) on delete cascade;
  end loop;
end $goc$;

-- ---------- şikâyet: kelam, hesap, mesaj, oda mesajı ----------
alter table public.sikayetler add column if not exists tur text not null default 'kelam', add column if not exists aciklama text,
  add column if not exists mesaj_id bigint, add column if not exists kanit jsonb;
do $goc$
declare k text;
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.sikayetler'::regclass and conname = 'sikayetler_tur_check') then
    alter table public.sikayetler add constraint sikayetler_tur_check check (tur in ('kelam', 'kisi', 'mesaj', 'oda_mesaj')),
      add constraint sikayetler_aciklama_check check (aciklama is null or char_length(aciklama) <= 300);
  end if;
  -- Kelam silinse de şikâyet ve içindeki kopya kalır
  for k in select conname from pg_constraint where conrelid = 'public.sikayetler'::regclass and contype = 'f'
      and confrelid = 'public.kelamlar'::regclass and confdeltype <> 'n' loop
    execute format('alter table public.sikayetler drop constraint %I', k);
    alter table public.sikayetler add constraint sikayetler_kelam_id_fkey foreign key (kelam_id) references public.kelamlar(id) on delete set null;
  end loop;
end $goc$;

-- Şikâyetin kopyasını yalnız sunucu yazar: doğrudan ekleme kapanır, tek yol sikayet_et
drop policy if exists sikayet_ekle on public.sikayetler;
revoke insert on public.sikayetler from public, anon, authenticated;
revoke insert (bildiren, kelam_id, hedef_kisi, sebep) on public.sikayetler from authenticated;

drop function if exists public.sikayet_et(uuid, text);
create or replace function public.sikayet_et(p_kelam uuid default null, p_sebep text default null, p_not text default null,
  p_kisi uuid default null, p_mesaj bigint default null, p_oda_mesaj bigint default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v_hedef uuid; v_tur text; v_kanit jsonb;
  v_sebep text := left(coalesce(nullif(btrim(p_sebep), ''), 'Uygunsuz içerik'), 100); v_not text := nullif(left(btrim(coalesce(p_not, '')), 300), '');
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  if num_nonnulls(p_kelam, p_kisi, p_mesaj, p_oda_mesaj) <> 1 then raise exception 'sikayet_hedef'; end if;
  if char_length(v_sebep) < 2 then v_sebep := 'Uygunsuz içerik'; end if;
  if p_kelam is not null then
    v_tur := 'kelam';
    select k.yazar, jsonb_build_object('icerik', k.icerik, 'tarih', k.olusturma) into v_hedef, v_kanit from public.kelamlar k where k.id = p_kelam and public.gorebilir(k.yazar);
    if v_hedef is null then raise exception 'kelam_yok'; end if;
  elsif p_kisi is not null then
    v_tur := 'kisi';
    select id into v_hedef from public.profiller where id = p_kisi;
    if v_hedef is null then raise exception 'yoldas_yok'; end if;
  elsif p_mesaj is not null then
    v_tur := 'mesaj';     -- yalnız bana gelen mesaj
    select m.gonderen, jsonb_build_object('icerik', m.icerik, 'ek', m.ek ->> 't', 'tarih', m.olusturma) into v_hedef, v_kanit
      from public.mesajlar m where m.id = p_mesaj and m.alici = v_ben;
    if v_hedef is null then raise exception 'mesaj_yok'; end if;
  else
    v_tur := 'oda_mesaj';
    select m.gonderen, jsonb_build_object('icerik', m.icerik, 'ek', m.ek ->> 't', 'tarih', m.olusturma, 'oda', (select o.ad from public.odalar o where o.id = m.oda)) into v_hedef, v_kanit
      from public.oda_mesajlari m where m.id = p_oda_mesaj and m.tur = 'mesaj' and public.oda_uyesi_mi(m.oda);
    if v_hedef is null then raise exception 'mesaj_yok'; end if;
  end if;
  if v_hedef = v_ben then raise exception 'yetki_yok'; end if;
  -- Aynı şey için bekleyen şikâyetim varsa ikincisi açılmaz
  if exists (select 1 from public.sikayetler s where s.bildiren = v_ben and s.durum = 'yeni' and s.tur = v_tur and s.hedef_kisi = v_hedef
      and s.kelam_id is not distinct from p_kelam and s.mesaj_id is not distinct from coalesce(p_mesaj, p_oda_mesaj)) then return true; end if;
  insert into public.sikayetler (bildiren, kelam_id, hedef_kisi, sebep, tur, aciklama, mesaj_id, kanit)
    values (v_ben, p_kelam, v_hedef, v_sebep, v_tur, v_not, coalesce(p_mesaj, p_oda_mesaj), v_kanit);
  -- İncelenmiş şikâyetlerin kopyası altı ay sonra silinir
  update public.sikayetler set kanit = null, aciklama = null where durum = 'incelendi' and olusturma < now() - interval '180 days' and (kanit is not null or aciklama is not null);
  return true;
end $$;

create or replace function public.yonetim_sikayetler(p_durum text default 'yeni')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.yonetim_denetle();
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'sebep', s.sebep, 'durum', s.durum, 'olusturma', s.olusturma, 'tur', s.tur, 'aciklama', s.aciklama, 'kanit', s.kanit,
      'bildiren', (select public.profil_json(p) from public.profiller p where p.id = s.bildiren),
      'hedef', (select public.profil_json(p) || jsonb_build_object('uzak', p.uzak, 'susturma_bitis', p.susturma_bitis)
                  from public.profiller p where p.id = coalesce(s.hedef_kisi, (select k.yazar from public.kelamlar k where k.id = s.kelam_id))),
      'kelam', (select public.kelam_json(k) || jsonb_build_object('medya', k.medya) from public.kelamlar k where k.id = s.kelam_id))
      order by s.id desc)
    from (select * from public.sikayetler where p_durum = 'hepsi' or durum = p_durum order by id desc limit 100) s), '[]'::jsonb);
end $$;

-- ---------- sürümler: Google Play'deki son sürüm ve yenilikleri ----------
-- Uygulama buradan okur; yeni sürüm mağazaya çıkınca yönetici bir satır ekler. maddeler: [[simge, başlık, açıklama], ...]
create table if not exists public.surumler (
  surum text primary key check (surum ~ '^\d+\.\d+\.\d+$'),
  tarih date not null default current_date,
  maddeler jsonb not null default '[]'::jsonb check (jsonb_typeof(maddeler) = 'array')
);
alter table public.surumler enable row level security;
revoke all on public.surumler from public, anon, authenticated;
create or replace function public.surum_listesi()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('s', x.surum, 't', x.tarih, 'y', x.maddeler) order by string_to_array(x.surum, '.')::int[] desc), '[]'::jsonb)
    from (select * from public.surumler order by string_to_array(surum, '.')::int[] desc limit 20) x;
$$;

-- ---------- izinler ----------
do $goc$
declare f text;
begin
  foreach f in array array['oda_rolum(uuid)', 'oda_sustum(uuid)', 'oda_yazma_denetle(uuid)', 'oda_yetki(uuid, uuid)', 'oda_haber(uuid, text, jsonb)', 'oda_devret()'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['oda_ayril(uuid, uuid)', 'oda_uye_rol(uuid, uuid, boolean)', 'oda_uye_sustur(uuid, uuid, integer)', 'oda_uye_mesajlari_sil(uuid, uuid)', 'oda_uye_cikar(uuid, uuid)',
      'oda_duzenle(uuid, text)', 'oda_izin_ayarla(uuid, text, boolean)', 'oda_uye_ekle(uuid, uuid[])', 'oda_davetlileri(uuid)', 'oda_davet_iptal(uuid, uuid)', 'oda_mesaj_sabitle(bigint, boolean)',
      'oda_mesaj_sil(bigint)', 'oda_getir(uuid, bigint, integer)', 'sikayet_et(uuid, text, text, uuid, bigint, bigint)', 'yonetim_sikayetler(text)', 'surum_listesi()'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $goc$;

notify pgrst, 'reload schema';
