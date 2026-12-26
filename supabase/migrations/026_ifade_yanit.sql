-- ERKAM 026 — mesaja ifade bırakma, yanıtlama ve düzenleme (birebir sohbet ve meclis odası)
-- Eski uygulama sürümleri çalışmaya devam eder: yeni parametreler isteğe bağlı, yanıtlara yalnız alan eklenir.
-- 'ozellik' alanı yeni uygulamaya bu göçün kurulu olduğunu söyler; yoksa menüde bu işler görünmez.

alter table public.mesajlar add column if not exists yanit bigint references public.mesajlar(id) on delete set null, add column if not exists duzenlendi timestamptz;
alter table public.oda_mesajlari add column if not exists yanit bigint references public.oda_mesajlari(id) on delete set null, add column if not exists duzenlendi timestamptz;
create index if not exists mesajlar_yanit_idx on public.mesajlar (yanit) where yanit is not null;
create index if not exists oda_mesajlari_yanit_idx on public.oda_mesajlari (yanit) where yanit is not null;

-- Yalnız emoji: harf, rakam, boşluk ve işaret kabul edilmez, ifade alanı gizli mesaj yolu olmasın
create or replace function public.ifade_gecerli(p text)
returns boolean language sql immutable set search_path = '' as $$
  select p is not null and char_length(p) between 1 and 12
    and p ~ '^[\u200D\uFE0F\u20E3\u203C\u2049\u2122\u2139\u2190-\u21FF\u2300-\u23FF\u25A0-\u27BF\u2900-\u297F\u2B00-\u2BFF\U0001F000-\U0001FAFF\U000E0020-\U000E007F]+$'
    and p ~ '[\u203C\u2049\u2122\u2139\u2190-\u21FF\u2300-\u23FF\u25A0-\u27BF\u2900-\u297F\u2B00-\u2BFF\U0001F000-\U0001FAFF]';
$$;
revoke execute on function public.ifade_gecerli(text) from public, anon, authenticated;

create table if not exists public.mesaj_ifadeleri (
  mesaj bigint not null references public.mesajlar(id) on delete cascade,
  kisi uuid not null references public.profiller(id) on delete cascade,
  ifade text not null,
  zaman timestamptz not null default now(),
  primary key (mesaj, kisi)
);
create table if not exists public.oda_mesaj_ifadeleri (
  mesaj bigint not null references public.oda_mesajlari(id) on delete cascade,
  kisi uuid not null references public.profiller(id) on delete cascade,
  ifade text not null,
  zaman timestamptz not null default now(),
  primary key (mesaj, kisi)
);
create index if not exists mesaj_ifadeleri_kisi_idx on public.mesaj_ifadeleri (kisi);
create index if not exists oda_mesaj_ifadeleri_kisi_idx on public.oda_mesaj_ifadeleri (kisi);
alter table public.mesaj_ifadeleri enable row level security;
alter table public.oda_mesaj_ifadeleri enable row level security;
revoke all on public.mesaj_ifadeleri, public.oda_mesaj_ifadeleri from public, anon, authenticated;
-- Birebirde sohbet_getir çağıranın yetkisiyle okur: yalnız mesajı görebilen iki kişi ifadesini de görür. Yazma yalnız işlevden.
grant select on public.mesaj_ifadeleri to authenticated;
drop policy if exists ifade_gor on public.mesaj_ifadeleri;
create policy ifade_gor on public.mesaj_ifadeleri for select to authenticated
  using (exists (select 1 from public.mesajlar m where m.id = mesaj));

-- Yanıt yalnız aynı konuşmadaki bir mesaja verilir; başka konuşmanın numarası yazılırsa alıntı düşer, mesaj yine gider
create or replace function public.mesaj_yanit_denetle() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.yanit is not null and not exists (select 1 from public.mesajlar y where y.id = new.yanit
       and ((y.gonderen = new.gonderen and y.alici = new.alici) or (y.gonderen = new.alici and y.alici = new.gonderen))) then
    new.yanit := null;
  end if;
  return new;
end $$;
revoke execute on function public.mesaj_yanit_denetle() from public, anon, authenticated;
drop trigger if exists erkam_yanit on public.mesajlar;
create trigger erkam_yanit before insert on public.mesajlar for each row execute function public.mesaj_yanit_denetle();
grant insert (yanit) on public.mesajlar to authenticated;

-- ---------- birebir ----------
-- İşlev çağıranın yetkisiyle çalışır: içindeki her okuma satır kurallarından geçer
create or replace function public.mesaj_json(m public.mesajlar)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'icerik', m.icerik, 'olusturma', m.olusturma, 'ek', m.ek,
    'anahtar', case when m.gonderen = (select auth.uid()) then m.anahtar end,
    'benden', m.gonderen = (select auth.uid()), 'okundu', m.okundu, 'duzenlendi', m.duzenlendi is not null,
    'yanit', (select jsonb_build_object('id', y.id, 'icerik', left(y.icerik, 160), 'ek', y.ek ->> 't', 'benden', y.gonderen = (select auth.uid()))
                from public.mesajlar y where y.id = m.yanit
                 and not exists (select 1 from public.mesaj_gizleyen g where g.kisi = (select auth.uid()) and g.mesaj = y.id)),
    'ifadeler', coalesce((select jsonb_agg(jsonb_build_object('e', x.ifade, 'n', x.n, 'ben', x.ben) order by x.ilk)
                 from (select i.ifade, count(*) n, bool_or(i.kisi = (select auth.uid())) ben, min(i.zaman) ilk
                         from public.mesaj_ifadeleri i where i.mesaj = m.id group by i.ifade) x), '[]'::jsonb));
$$;
revoke execute on function public.mesaj_json(public.mesajlar) from public, anon;
grant execute on function public.mesaj_json(public.mesajlar) to authenticated;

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
    'ozellik', 1,
    'kisi', public.profil_kisa(p_kisi),
    'mesajlar', coalesce((
      select jsonb_agg(public.mesaj_json(x) order by x.id)
        from (select m.* from public.mesajlar m
               where ((gonderen = v_ben and alici = p_kisi) or (gonderen = p_kisi and alici = v_ben))
                 and not exists (select 1 from public.mesaj_gizleyen g where g.kisi = v_ben and g.mesaj = m.id) and (p_once is null or id < p_once)
               order by id desc limit least(greatest(coalesce(p_limit, 50), 1), 100)) x), '[]'::jsonb))
    into v;
  return v;
end $$;

-- Tek mesajın son hâli: ifade ya da düzenleme haberi gelince bütün konuşma yeniden inmesin
create or replace function public.mesaj_al(p_id bigint)
returns jsonb language sql stable set search_path = '' as $$
  select public.mesaj_json(m) from public.mesajlar m where m.id = p_id and (select auth.uid()) in (m.gonderen, m.alici)
     and not exists (select 1 from public.mesaj_gizleyen g where g.kisi = (select auth.uid()) and g.mesaj = m.id);
$$;

drop function if exists public.mesaj_gonder(uuid, text, jsonb, uuid);
create or replace function public.mesaj_gonder(p_alici uuid, p_icerik text, p_ek jsonb default null, p_anahtar uuid default null, p_yanit bigint default null)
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
    insert into public.mesajlar (gonderen, alici, icerik, ek, anahtar, yanit) values (v_ben, p_alici, p_icerik, p_ek, p_anahtar, p_yanit)
      on conflict (gonderen, anahtar) where anahtar is not null do nothing
      returning * into v;
    if v.id is null then
      select * into v from public.mesajlar where gonderen = v_ben and anahtar = p_anahtar and alici = p_alici;
    end if;
  end if;
  return public.mesaj_json(v);
end $$;

-- Açık sohbet ve öbür telefon hemen yenilensin. Haber gitmezse yoklama yine getirir.
create or replace function public.mesaj_haber(p_kanal text, p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.send(jsonb_build_object('id', p_id), 'guncel', p_kanal, true);
exception when others then null;
end $$;

-- Susturulan ya da uzaklaştırılan yoldaş düzenleyerek ya da ifadeyle de yazamaz
create or replace function public.mesaj_ceza(p_kisi uuid, p_yazi boolean) returns void
language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  select uzak, susturma_bitis into r from public.profiller where id = p_kisi;
  if r.uzak then raise exception 'uzaklastirildin'; end if;
  if p_yazi and r.susturma_bitis > now() then raise exception 'susturuldun'; end if;
end $$;
revoke execute on function public.mesaj_haber(text, bigint), public.mesaj_ceza(uuid, boolean) from public, anon, authenticated;

-- p_ifade boşsa ifade kalkar
create or replace function public.mesaj_ifade(p_id bigint, p_ifade text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.mesajlar; n integer;
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  select * into v from public.mesajlar where id = p_id and v_ben in (gonderen, alici);
  if v.id is null then raise exception 'mesaj_yok'; end if;
  if public.engelli_mi(v.gonderen, v.alici) then raise exception 'engelli'; end if;
  perform public.mesaj_ceza(v_ben, coalesce(p_ifade, '') <> '');
  if not public.hiz_uygun(v_ben, 'ifade', 60, 60) then raise exception 'cok_hizli'; end if;
  if coalesce(p_ifade, '') = '' then
    delete from public.mesaj_ifadeleri where mesaj = p_id and kisi = v_ben;
  else
    if not public.ifade_gecerli(p_ifade) then raise exception 'ifade_gecersiz'; end if;
    insert into public.mesaj_ifadeleri (mesaj, kisi, ifade) values (p_id, v_ben, p_ifade)
      on conflict (mesaj, kisi) do update set ifade = excluded.ifade, zaman = now() where mesaj_ifadeleri.ifade <> excluded.ifade;
  end if;
  get diagnostics n = row_count;
  if n > 0 then
    perform public.mesaj_haber('kisi:' || v.gonderen::text, p_id);
    perform public.mesaj_haber('kisi:' || v.alici::text, p_id);
  end if;
  return public.mesaj_json(v) -> 'ifadeler';
end $$;

-- Gönderen kendi düz yazısını 15 dakika içinde düzeltebilir; karşı taraf "düzenlendi" yazısını görür
create or replace function public.mesaj_duzenle(p_id bigint, p_icerik text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.mesajlar; v_yeni text := btrim(coalesce(p_icerik, ''));
begin
  if v_ben is null then raise exception 'giris_gerekli'; end if;
  select * into v from public.mesajlar where id = p_id and gonderen = v_ben for update;
  if v.id is null then raise exception 'mesaj_yok'; end if;
  if v.ek is not null then raise exception 'duzenlenemez'; end if;
  if v.olusturma < now() - interval '15 minutes' then raise exception 'tadil_suresi'; end if;
  if public.engelli_mi(v.gonderen, v.alici) then raise exception 'engelli'; end if;
  perform public.mesaj_ceza(v_ben, true);
  if char_length(v_yeni) not between 1 and 2000 then raise exception 'bos_mesaj'; end if;
  if v_yeni <> v.icerik then
    if not public.hiz_uygun(v_ben, 'mesaj_duzen', 20, 60) then raise exception 'cok_hizli'; end if;
    update public.mesajlar set icerik = v_yeni, duzenlendi = now() where id = p_id returning * into v;
    perform public.mesaj_haber('kisi:' || v.gonderen::text, p_id);
    perform public.mesaj_haber('kisi:' || v.alici::text, p_id);
  end if;
  return public.mesaj_json(v);
end $$;

-- ---------- meclis odası ----------
create or replace function public.oda_mesaj_json(m public.oda_mesajlari)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'icerik', m.icerik, 'tur', m.tur, 'olusturma', m.olusturma, 'ek', m.ek,
    'anahtar', case when m.gonderen = (select auth.uid()) then m.anahtar end,
    'benden', coalesce(m.gonderen = (select auth.uid()), false), 'duzenlendi', m.duzenlendi is not null,
    'yanit', (select jsonb_build_object('id', y.id, 'icerik', left(y.icerik, 160), 'ek', y.ek ->> 't', 'benden', coalesce(y.gonderen = (select auth.uid()), false),
                 'isim', (select q.isim from public.profiller q where q.id = y.gonderen))
                from public.oda_mesajlari y where y.id = m.yanit and y.oda = m.oda and not ((select auth.uid()) = any(y.gizli))),
    'ifadeler', coalesce((select jsonb_agg(jsonb_build_object('e', x.ifade, 'n', x.n, 'ben', x.ben) order by x.ilk)
                 from (select i.ifade, count(*) n, bool_or(i.kisi = (select auth.uid())) ben, min(i.zaman) ilk
                         from public.oda_mesaj_ifadeleri i where i.mesaj = m.id group by i.ifade) x), '[]'::jsonb),
    'istisare', (select public.istisare_json(i.id) from public.istisareler i where i.oda_mesaj = m.id),
    'kisi', (select public.profil_json(p) from public.profiller p where p.id = m.gonderen));
$$;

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
    'ozellik', 1,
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

create or replace function public.oda_mesaj_al(p_id bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select public.oda_mesaj_json(m) from public.oda_mesajlari m where m.id = p_id and public.oda_uyesi_mi(m.oda) and not ((select auth.uid()) = any(m.gizli));
$$;

drop function if exists public.oda_mesaj_gonder(uuid, text, jsonb, uuid);
create or replace function public.oda_mesaj_gonder(p_oda uuid, p_icerik text, p_ek jsonb default null, p_anahtar uuid default null, p_yanit bigint default null)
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
    insert into public.oda_mesajlari (oda, gonderen, icerik, ek, anahtar, yanit) values (p_oda, v_ben, left(v_icerik, 2000), p_ek, p_anahtar,
        (select y.id from public.oda_mesajlari y where y.id = p_yanit and y.oda = p_oda and y.tur = 'mesaj'))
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

create or replace function public.oda_mesaj_ifade(p_id bigint, p_ifade text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.oda_mesajlari; n integer;
begin
  select * into v from public.oda_mesajlari where id = p_id and tur = 'mesaj' and public.oda_uyesi_mi(oda);
  if v.id is null then raise exception 'mesaj_yok'; end if;
  perform public.mesaj_ceza(v_ben, coalesce(p_ifade, '') <> '');
  if not public.hiz_uygun(v_ben, 'ifade', 60, 60) then raise exception 'cok_hizli'; end if;
  if coalesce(p_ifade, '') = '' then
    delete from public.oda_mesaj_ifadeleri where mesaj = p_id and kisi = v_ben;
  else
    if not public.ifade_gecerli(p_ifade) then raise exception 'ifade_gecersiz'; end if;
    insert into public.oda_mesaj_ifadeleri (mesaj, kisi, ifade) values (p_id, v_ben, p_ifade)
      on conflict (mesaj, kisi) do update set ifade = excluded.ifade, zaman = now() where oda_mesaj_ifadeleri.ifade <> excluded.ifade;
  end if;
  get diagnostics n = row_count;
  if n > 0 then perform public.mesaj_haber('oda:' || v.oda::text, p_id); end if;
  return public.oda_mesaj_json(v) -> 'ifadeler';
end $$;

create or replace function public.oda_mesaj_duzenle(p_id bigint, p_icerik text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); v public.oda_mesajlari; v_yeni text := btrim(coalesce(p_icerik, ''));
begin
  select * into v from public.oda_mesajlari where id = p_id and gonderen = v_ben and tur = 'mesaj' and public.oda_uyesi_mi(oda) for update;
  if v.id is null then raise exception 'mesaj_yok'; end if;
  if v.ek is not null or exists (select 1 from public.istisareler i where i.oda_mesaj = p_id) then raise exception 'duzenlenemez'; end if;
  if v.olusturma < now() - interval '15 minutes' then raise exception 'tadil_suresi'; end if;
  perform public.mesaj_ceza(v_ben, true);
  if char_length(v_yeni) not between 1 and 2000 then raise exception 'bos_mesaj'; end if;
  if v_yeni <> v.icerik then
    if not public.hiz_uygun(v_ben, 'mesaj_duzen', 20, 60) then raise exception 'cok_hizli'; end if;
    update public.oda_mesajlari set icerik = v_yeni, duzenlendi = now() where id = p_id returning * into v;
    perform public.mesaj_haber('oda:' || v.oda::text, p_id);
  end if;
  return public.oda_mesaj_json(v);
end $$;

-- Verilerimi indir: bırakılan ifadeler de dökümde yer alır
do $goc$
declare d text := pg_get_functiondef('public.verilerim()'::regprocedure);
begin
  if position('mesaj_ifadeleri' in d) = 0 then
    d := replace(d, $r$'heybe', coalesce($r$, $r$'mesaj_ifadeleri', coalesce((select jsonb_agg(jsonb_build_object('yer', x.yer, 'mesaj', x.mesaj, 'ifade', x.ifade, 'tarih', x.zaman) order by x.zaman) from (
        select 'sohbet' yer, i.mesaj, i.ifade, i.zaman from public.mesaj_ifadeleri i where i.kisi = v_ben
        union all select 'oda', i.mesaj, i.ifade, i.zaman from public.oda_mesaj_ifadeleri i where i.kisi = v_ben) x), '[]'),
    'heybe', coalesce($r$);
    if position('mesaj_ifadeleri' in d) = 0 then raise exception 'verilerim degistirilemedi'; end if;
    execute d;
  end if;
end $goc$;

revoke execute on function public.mesaj_gonder(uuid, text, jsonb, uuid, bigint), public.oda_mesaj_gonder(uuid, text, jsonb, uuid, bigint), public.mesaj_al(bigint), public.oda_mesaj_al(bigint),
  public.mesaj_ifade(bigint, text), public.oda_mesaj_ifade(bigint, text), public.mesaj_duzenle(bigint, text), public.oda_mesaj_duzenle(bigint, text),
  public.sohbet_getir(uuid, bigint, integer), public.oda_getir(uuid, bigint, integer), public.oda_mesaj_json(public.oda_mesajlari) from public, anon;
revoke execute on function public.oda_mesaj_json(public.oda_mesajlari) from authenticated;
grant execute on function public.mesaj_gonder(uuid, text, jsonb, uuid, bigint), public.oda_mesaj_gonder(uuid, text, jsonb, uuid, bigint), public.mesaj_al(bigint), public.oda_mesaj_al(bigint),
  public.mesaj_ifade(bigint, text), public.oda_mesaj_ifade(bigint, text), public.mesaj_duzenle(bigint, text), public.oda_mesaj_duzenle(bigint, text),
  public.sohbet_getir(uuid, bigint, integer), public.oda_getir(uuid, bigint, integer) to authenticated;

-- PostgREST yeni parametreyi hemen görsün
notify pgrst, 'reload schema';
