-- 019 · Misafir girişi ve açılış sayacı
-- Misafir: hesap açmadan Şûra'yı ve Suffe'yi yalnızca OKUR. Yazma, tasdik, mesaj yok.
-- Açılış sayacı: uygulamayı açan her cihaz için rastgele bir cihaz kodu tutulur; isim/e-posta tutulmaz.

-- ---------- Açılışlar ----------
create table if not exists public.acilislar (
  id bigint generated always as identity primary key,
  cihaz uuid not null,
  kullanici uuid references auth.users (id) on delete set null,
  marka text not null default '',
  model text not null default '',
  android text not null default '',
  surum text not null default '',
  zaman timestamptz not null default now()
);
create index if not exists acilislar_zaman on public.acilislar (zaman desc);
create index if not exists acilislar_cihaz on public.acilislar (cihaz, zaman desc);
alter table public.acilislar enable row level security;
-- politika yok: tabloya yalnızca aşağıdaki fonksiyonlar dokunur
revoke all on public.acilislar from anon, authenticated;

-- Uygulama her açıldığında çağrılır (misafir de, yoldaş da). Aynı cihaz 10 dk içinde tekrar yazılmaz.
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
  insert into public.acilislar (cihaz, kullanici, marka, model, android, surum)
  values (p_cihaz, v_kim, left(coalesce(p_marka, ''), 40), left(coalesce(p_model, ''), 60),
          left(coalesce(p_android, ''), 12), left(coalesce(p_surum, ''), 20));
  -- tablo şişmesin: 90 günden eski kayıtları sil
  delete from public.acilislar where zaman < now() - interval '90 days';
end $$;
revoke execute on function public.acilis_kaydet(uuid, text, text, text, text) from public;
grant execute on function public.acilis_kaydet(uuid, text, text, text, text) to anon, authenticated;

-- ---------- Misafir okuma ----------
-- Yalnızca herkese açık (izole/uzak/üzlette olmayan) hesapların ana kelamları; nakiller ve cevaplar yok.
create or replace function public.misafir_sura(p_once timestamptz default null, p_limit integer default 20)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v jsonb; v_lim integer := least(greatest(coalesce(p_limit, 20), 1), 30);
begin
  select coalesce(jsonb_agg(j order by o desc), '[]'::jsonb) into v from (
    select public.kelam_json(k) as j, k.olusturma as o
      from public.kelamlar k join public.profiller p on p.id = k.yazar
     where k.ust_id is null and k.nakil_id is null
       and not p.izole and not p.uzak and not p.uzlet
       and (p_once is null or k.olusturma < p_once)
     order by k.olusturma desc limit v_lim) s where j is not null;
  return v;
end $$;
revoke execute on function public.misafir_sura(timestamptz, integer) from public;
grant execute on function public.misafir_sura(timestamptz, integer) to anon, authenticated;

create or replace function public.misafir_suffe()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', d.id, 'kategori', d.kategori, 'baslik', d.baslik, 'ozet', d.ozet,
      'sure_dk', d.sure_dk, 'ikon', d.ikon, 'yuzde', 0) order by d.sira, d.id), '[]'::jsonb)
    from public.suffe_dersler d where d.yayinda;
$$;
revoke execute on function public.misafir_suffe() from public;
grant execute on function public.misafir_suffe() to anon, authenticated;

create or replace function public.misafir_ders(p_id integer)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
      'id', d.id, 'kategori', d.kategori, 'baslik', d.baslik, 'ozet', d.ozet,
      'sure_dk', d.sure_dk, 'ikon', d.ikon, 'icerik', d.icerik, 'yuzde', 0)
    from public.suffe_dersler d where d.id = p_id and d.yayinda;
$$;
revoke execute on function public.misafir_ders(integer) from public;
grant execute on function public.misafir_ders(integer) to anon, authenticated;

-- ---------- Yönetim: Açılışlar sekmesi ----------
-- p_gun: 1 = bugün (son 24 saat), 7, 30
create or replace function public.yonetim_acilislar(p_gun integer default 1)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_gun integer := case when p_gun in (1, 7, 30) then p_gun else 1 end;
  v_bas timestamptz := now() - make_interval(days => v_gun);
  v jsonb;
begin
  perform public.yonetim_denetle();
  with ara as (select * from public.acilislar where zaman >= v_bas),
  cihazlar as (
    select cihaz, bool_or(kullanici is null) as misafir_oldu, bool_or(kullanici is not null) as yoldas_oldu,
           min(zaman) filter (where kullanici is null) as ilk_misafir,
           max(zaman) filter (where kullanici is not null) as son_yoldas
      from ara group by cihaz)
  select jsonb_build_object(
    'gun', v_gun,
    'cihaz', (select count(*) from cihazlar),
    'misafir', (select count(*) from cihazlar where misafir_oldu and not yoldas_oldu),
    'yoldas', (select count(*) from cihazlar where yoldas_oldu),
    'gecen', (select count(*) from cihazlar where misafir_oldu and yoldas_oldu and son_yoldas > ilk_misafir),
    'misafir_toplam', (select count(*) from cihazlar where misafir_oldu),
    'gunler', (select coalesce(jsonb_agg(jsonb_build_object('gun', g::date,
                  'acilis', (select count(distinct a.cihaz) from public.acilislar a where a.zaman >= g and a.zaman < g + interval '1 day'),
                  'misafir', (select count(distinct a.cihaz) from public.acilislar a where a.zaman >= g and a.zaman < g + interval '1 day' and a.kullanici is null))
                  order by g), '[]'::jsonb)
                 from generate_series(date_trunc('day', now()) - interval '6 days', date_trunc('day', now()), interval '1 day') g),
    'son', (select coalesce(jsonb_agg(x order by (x->>'zaman') desc), '[]'::jsonb) from (
              select jsonb_build_object('kod', upper(left(replace(a.cihaz::text, '-', ''), 4)),
                       'kunye', p.kunye, 'isim', p.isim, 'avatar_yol', p.avatar_yol,
                       'marka', a.marka, 'model', a.model, 'android', a.android, 'surum', a.surum, 'zaman', a.zaman) as x
                from (select distinct on (cihaz) * from ara order by cihaz, zaman desc) a
                left join public.profiller p on p.id = a.kullanici
               order by a.zaman desc limit 40) s)
  ) into v;
  return v;
end $$;
revoke execute on function public.yonetim_acilislar(integer) from public, anon;
grant execute on function public.yonetim_acilislar(integer) to authenticated;
