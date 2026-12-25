-- ERKAM — yeni tanıtım ve giriş filmi: her üye bir kez görür. Kayıt hesapta durur, telefon değişse de tekrar etmez.
create table if not exists public.tanitim_gorenler (
  kisi uuid primary key references public.profiller(id) on delete cascade,
  zaman timestamptz not null default now()
);
alter table public.tanitim_gorenler enable row level security;
revoke all on public.tanitim_gorenler from public, anon, authenticated;

create or replace function public.tanitim_gorulmedi()
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and not exists (select 1 from public.tanitim_gorenler where kisi = (select auth.uid()));
$$;
create or replace function public.tanitim_goruldu()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'giris_gerekli'; end if;
  insert into public.tanitim_gorenler (kisi) select id from public.profiller where id = (select auth.uid()) on conflict do nothing;
end $$;
revoke execute on function public.tanitim_gorulmedi(), public.tanitim_goruldu() from public, anon;
grant execute on function public.tanitim_gorulmedi(), public.tanitim_goruldu() to authenticated;
