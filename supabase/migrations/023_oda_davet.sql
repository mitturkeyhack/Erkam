-- ERKAM 023 — meclis odasına eklenme izni ve oda daveti
-- İzin kapalıysa, ya da ekleyen kişiyi ben yoldaş edinmemişsem, odaya doğrudan alınmam: davet gelir, kabul edersem katılırım.
-- (Açık bir hesabı herkes yoldaş edinebildiği için, izin açıkken de tanımadığı biri kimseyi odaya çekemez.)

alter table public.profiller add column if not exists oda_izin boolean not null default true;

create table if not exists public.oda_davetleri (
  oda uuid not null references public.odalar(id) on delete cascade,
  kisi uuid not null references public.profiller(id) on delete cascade,
  eden uuid not null references public.profiller(id) on delete cascade,
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'red', 'kapali')),   -- kapali: reddedilmiş, kuran da listesinden kaldırmış
  olusturma timestamptz not null default now(),
  primary key (oda, kisi)
);
create index if not exists oda_davetleri_kisi on public.oda_davetleri (kisi) where durum = 'bekliyor';
create index if not exists oda_davetleri_eden on public.oda_davetleri (eden);
alter table public.oda_davetleri enable row level security;   -- kural yok: yalnız aşağıdaki işlevlerden erişilir
revoke all on public.oda_davetleri from anon, authenticated;

alter table public.bildirimler add column if not exists oda uuid references public.odalar(id) on delete cascade;
create index if not exists bildirimler_oda_idx on public.bildirimler (oda) where oda is not null;
alter table public.bildirimler drop constraint if exists bildirimler_tur_check;
alter table public.bildirimler add constraint bildirimler_tur_check check (tur = any (array['hosgeldin','tasdik','cevap','etiket','yoldas','istek','kabul','duyuru','uyari','nakil','iktibas','oda_davet']));

-- Tek kişiyi odaya kat: 'uye' (doğrudan girdi), 'davet' (soruldu) ya da null (eklenemez)
create or replace function public.oda_kat(p_oda uuid, p_kisi uuid, p_ben uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_izin boolean; n int;
begin
  if p_kisi is null or p_kisi = p_ben or not public.yoldas_mi(p_ben, p_kisi) or public.engelli_mi(p_ben, p_kisi)
     or exists (select 1 from public.oda_uyeleri where oda = p_oda and kisi = p_kisi)
     or (select count(*) from public.oda_uyeleri where oda = p_oda) >= 50 then return null; end if;
  select oda_izin and (izole or exists (select 1 from public.yoldasliklar where takip_eden = p_kisi and takip_edilen = p_ben and durum = 'onayli'))
    into v_izin from public.profiller where id = p_kisi and not uzak and not uzlet;
  if v_izin is null then return null; end if;
  if v_izin then
    insert into public.oda_uyeleri (oda, kisi) values (p_oda, p_kisi) on conflict do nothing;
    get diagnostics n = row_count;
    if n = 0 then return null; end if;
    delete from public.oda_davetleri where oda = p_oda and kisi = p_kisi;
    return 'uye';
  end if;
  -- Reddeden kişi aynı oda için 30 gün yeniden rahatsız edilmez; kurana bu söylenmez
  insert into public.oda_davetleri as d (oda, kisi, eden) values (p_oda, p_kisi, p_ben)
    on conflict (oda, kisi) do update set durum = 'bekliyor', eden = excluded.eden, olusturma = now()
      where d.durum <> 'bekliyor' and d.olusturma < now() - interval '30 days';
  get diagnostics n = row_count;
  if n = 1 then
    if not public.hiz_uygun(p_ben, 'oda_davet', 60, 86400) then raise exception 'cok_hizli'; end if;   -- günde 60 davet; geri alıp yeniden göndermek de sayılır
    insert into public.bildirimler (alici, kimden, tur, oda, metin) select p_kisi, p_ben, 'oda_davet', o.id, o.ad from public.odalar o where o.id = p_oda;
  end if;
  return 'davet';
end $$;

create or replace function public.oda_kur(p_ad text, p_uyeler uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v_oda uuid; v_isim text; u uuid; n int := 0;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  -- Satır kilidi: aynı anda iki oda kurulup 20 sınırı aşılmasın
  if (select uzak or uzlet or (susturma_bitis is not null and susturma_bitis > now()) from public.profiller where id = v_ben for update) then raise exception 'susturuldun'; end if;
  if char_length(btrim(coalesce(p_ad, ''))) not between 2 and 40 then raise exception 'oda_adi'; end if;
  if (select count(*) from public.oda_uyeleri where kisi = v_ben and rol = 'kurucu') >= 20 then raise exception 'oda_cok'; end if;
  insert into public.odalar (ad, kurucu) values (btrim(p_ad), v_ben) returning id into v_oda;
  insert into public.oda_uyeleri (oda, kisi, rol) values (v_oda, v_ben, 'kurucu');
  if not public.hiz_uygun(v_ben, 'oda_kur', 10, 86400) then raise exception 'cok_hizli'; end if;
  foreach u in array coalesce(p_uyeler[1:60], '{}') loop
    exit when n >= 49;
    if public.oda_kat(v_oda, u, v_ben) is not null then n := n + 1; end if;
  end loop;
  select isim into v_isim from public.profiller where id = v_ben;
  perform public.oda_sistem(v_oda, v_isim || ' "' || btrim(p_ad) || '" meclis odasını kurdu.');
  return v_oda;
end $$;

create or replace function public.oda_uye_ekle(p_oda uuid, p_kisiler uuid[])
returns int language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); u uuid; n int := 0; v_isim text;
begin
  perform 1 from public.odalar where id = p_oda and kurucu = v_ben for update;   -- aynı anda ekleyenler 50 sınırını aşmasın
  if not found then raise exception 'yetki_yok'; end if;
  foreach u in array coalesce(p_kisiler[1:60], '{}') loop
    if public.oda_kat(p_oda, u, v_ben) = 'uye' then
      select isim into v_isim from public.profiller where id = u;
      perform public.oda_sistem(p_oda, v_isim || ' odaya katıldı.');
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- Bana gelen davetler
create or replace function public.oda_davetlerim()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('oda', o.id, 'ad', o.ad, 'olusturma', d.olusturma,
           'uye_sayisi', (select count(*) from public.oda_uyeleri x where x.oda = o.id),
           'eden', (select public.profil_json(p) from public.profiller p where p.id = d.eden)) order by d.olusturma desc), '[]'::jsonb)
    from public.oda_davetleri d join public.odalar o on o.id = d.oda
   where d.kisi = (select auth.uid()) and d.durum = 'bekliyor' and not public.engelli_mi(d.eden, d.kisi);
$$;

create or replace function public.oda_davet_yanit(p_oda uuid, p_kabul boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.oda_davetleri; v_isim text; n int;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  perform 1 from public.odalar where id = p_oda for update;   -- aynı anda kabul edenler 50 sınırını aşmasın
  select * into v from public.oda_davetleri where oda = p_oda and kisi = v_ben and durum = 'bekliyor';
  if v.oda is null or public.engelli_mi(v.eden, v_ben) then raise exception 'davet_yok'; end if;
  if coalesce(p_kabul, false) then
    select isim into v_isim from public.profiller where id = v_ben and not uzak and not uzlet;
    if v_isim is null then raise exception 'yetki_yok'; end if;
    if (select count(*) from public.oda_uyeleri where oda = p_oda) >= 50 then raise exception 'oda_dolu'; end if;
    insert into public.oda_uyeleri (oda, kisi) values (p_oda, v_ben) on conflict do nothing;
    get diagnostics n = row_count;
    delete from public.oda_davetleri where oda = p_oda and kisi = v_ben;
    if n = 1 then perform public.oda_sistem(p_oda, v_isim || ' odaya katıldı.'); end if;
  else
    update public.oda_davetleri set durum = 'red', olusturma = now() where oda = p_oda and kisi = v_ben;
  end if;
  delete from public.bildirimler where alici = v_ben and tur = 'oda_davet' and oda = p_oda;
  return coalesce(p_kabul, false);
end $$;

-- Kuranın gördüğü: cevap bekleyenler. Reddedenler de bekliyor görünür ki kimse kırılmasın.
create or replace function public.oda_davetlileri(p_oda uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.profil_json(p) order by d.olusturma), '[]'::jsonb)
    from public.oda_davetleri d join public.profiller p on p.id = d.kisi
   where d.oda = p_oda and d.durum <> 'kapali' and exists (select 1 from public.odalar o where o.id = p_oda and o.kurucu = (select auth.uid()));
$$;

create or replace function public.oda_davet_iptal(p_oda uuid, p_kisi uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform 1 from public.odalar where id = p_oda and kurucu = (select auth.uid()) for update;   -- kabulle aynı kilit: geri alınan davetle odaya girilemesin
  if not found then raise exception 'yetki_yok'; end if;
  delete from public.bildirimler where alici = p_kisi and tur = 'oda_davet' and oda = p_oda;
  delete from public.oda_davetleri where oda = p_oda and kisi = p_kisi and durum = 'bekliyor';
  get diagnostics n = row_count;
  if n = 0 then
    update public.oda_davetleri set durum = 'kapali' where oda = p_oda and kisi = p_kisi and durum = 'red';
    get diagnostics n = row_count;
  end if;
  return n > 0;
end $$;

create or replace function public.oda_izin_kaydet(p_acik boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli'; end if;
  update public.profiller set oda_izin = coalesce(p_acik, true) where id = (select auth.uid());
  return coalesce(p_acik, true);
end $$;

-- Bildirim listesi, tür ayarı, telefona giden metin ve ben(): oda bilgisi eklenir
create or replace function public.bildirim_listesi(p_limit integer default 40)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', b.id, 'tur', b.tur, 'okundu', b.okundu, 'olusturma', b.olusturma, 'kelam_id', b.kelam_id, 'metin', b.metin, 'oda', b.oda,
      'kimden', public.profil_kisa(b.kimden),
      'onizleme', (select jsonb_build_object('metin', left(k.icerik, 80),
                     'gorsel', coalesce(k.medya->0->>'kucuk', case when k.medya->0->>'tur' = 'foto' then k.medya->0->>'yol' end, k.medya->0->>'kapak', k.gorsel_yol))
                   from public.kelamlar k where k.id = b.kelam_id))
      order by b.id desc), '[]'::jsonb)
    from (select * from public.bildirimler where alici = (select auth.uid())
           order by id desc limit least(greatest(coalesce(p_limit, 40), 1), 100)) b;
$$;

create or replace function public.bildirim_kategori(p_tur text)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_tur = 'mesaj' then 'mesaj'
    when p_tur in ('cevap', 'etiket', 'iktibas', 'nakil') then 'cevap'
    when p_tur = 'tasdik' then 'tasdik'
    when p_tur in ('yoldas', 'istek', 'kabul') then 'yoldas'
    when p_tur in ('oda', 'oda_davet') then 'oda'
    when p_tur = 'duyuru' then 'duyuru'
    else null end;
$$;

do $$
declare d text;
begin
  select pg_get_functiondef('public.ulak_icerik(text,bigint)'::regprocedure) into d;
  if position('b.oda' in d) = 0 then
    d := replace(replace(d, 'b.metin as bmetin,', 'b.metin as bmetin, b.oda,'), $r$'kelam', r.kelam_id,$r$, $r$'kelam', r.kelam_id, 'oda', r.oda,$r$);
    if position('b.oda' in d) = 0 or position($r$'oda', r.oda,$r$ in d) = 0 then raise exception 'ulak_icerik degistirilemedi'; end if;
    execute d;
  end if;
  select pg_get_functiondef('public.ben()'::regprocedure) into d;
  if position('oda_izin' in d) = 0 then
    d := replace(d, $r$'uzlet', p.uzlet,$r$, $r$'uzlet', p.uzlet, 'oda_izin', p.oda_izin,$r$);
    if position('oda_izin' in d) = 0 then raise exception 'ben degistirilemedi'; end if;
    execute d;
  end if;
end $$;

revoke execute on function public.oda_kat(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.oda_davetlerim(), public.oda_davet_yanit(uuid, boolean), public.oda_davetlileri(uuid), public.oda_davet_iptal(uuid, uuid), public.oda_izin_kaydet(boolean) from public, anon;
grant execute on function public.oda_davetlerim(), public.oda_davet_yanit(uuid, boolean), public.oda_davetlileri(uuid), public.oda_davet_iptal(uuid, uuid), public.oda_izin_kaydet(boolean) to authenticated;

-- "Verilerimi indir": bekleyen davetler de dökümde
do $$
declare d text;
begin
  d := pg_get_functiondef('public.verilerim()'::regprocedure);
  if position('oda_davetlerim' in d) = 0 then
    d := replace(d, $r$'heybe', coalesce($r$, $r$'oda_davetlerim', coalesce((select jsonb_agg(jsonb_build_object('oda', o.ad, 'durum', v.durum, 'tarih', v.olusturma)) from public.oda_davetleri v join public.odalar o on o.id = v.oda where v.kisi = v_ben), '[]'),
    'heybe', coalesce($r$);
    if position('oda_davetlerim' in d) = 0 then raise exception 'verilerim degistirilemedi'; end if;
    execute d;
  end if;
end $$;
