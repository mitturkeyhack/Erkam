-- ERKAM — "yazıyor" haberi: iki yoldaşın özel kanalı. Yazının kendisi gitmez, hiçbir şey saklanmaz.
-- Konu: yaziyor:<küçük kimlik>:<büyük kimlik>. Yalnız bu iki kişi, aralarında engel yoksa girebilir.
create or replace function public.yaziyor_izni(p_konu text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare v_ben uuid := (select auth.uid()); a uuid; b uuid;
begin
  if v_ben is null or p_konu is null or p_konu !~ '^yaziyor:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return false; end if;
  a := split_part(p_konu, ':', 2)::uuid; b := split_part(p_konu, ':', 3)::uuid;
  return a < b and v_ben in (a, b) and not public.engelli_mi(a, b);
end $$;
revoke execute on function public.yaziyor_izni(text) from public, anon;
grant execute on function public.yaziyor_izni(text) to authenticated;

drop policy if exists "yaziyor dinle" on realtime.messages;
create policy "yaziyor dinle" on realtime.messages for select to authenticated
  using (realtime.messages.extension = 'broadcast' and public.yaziyor_izni((select realtime.topic())));
drop policy if exists "yaziyor gonder" on realtime.messages;
create policy "yaziyor gonder" on realtime.messages for insert to authenticated
  with check (realtime.messages.extension = 'broadcast' and public.yaziyor_izni((select realtime.topic())));
