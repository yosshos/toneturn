-- Zoom-out D #4 (2026-12-01): push text in all ten app languages. A device's subscription stores the app's language
-- (he, en, or one of the eight translated locales); the edge function (toneturn-streak-reminder) picks the text from
-- supabase/functions/_shared/pushText.ts. Before this, the column and the claim accepted only en / he.

alter table public.toneturn_push_subscriptions drop constraint if exists toneturn_push_subscriptions_lang_check;
alter table public.toneturn_push_subscriptions add constraint toneturn_push_subscriptions_lang_check
  check (lang in ('en', 'he', 'es', 'pt', 'fr', 'de', 'it', 'ja', 'ko', 'zh'));

create or replace function public.toneturn_push_claim(p_endpoint text, p_p256dh text, p_auth text, p_tz text, p_hour int, p_lang text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  v_tz text := case when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_tz) then p_tz else 'UTC' end;
  v_lang text := case when p_lang in ('en', 'he', 'es', 'pt', 'fr', 'de', 'it', 'ja', 'ko', 'zh') then p_lang else 'en' end;
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_endpoint is null or p_endpoint not like 'https://%' or char_length(p_endpoint) > 1000 then raise exception 'bad endpoint'; end if;
  if coalesce(char_length(p_p256dh), 0) not between 1 and 200 or coalesce(char_length(p_auth), 0) not between 1 and 100 then raise exception 'bad keys'; end if;
  insert into public.toneturn_push_subscriptions as s (user_id, endpoint, p256dh, auth, tz, hour, lang, last_seen)
  values (me, p_endpoint, p_p256dh, p_auth, v_tz,
          case when p_hour between 0 and 23 then p_hour else 19 end,
          v_lang, now())
  on conflict (endpoint) do update set
    user_id = me, p256dh = excluded.p256dh, auth = excluded.auth, tz = excluded.tz,
    hour = case when p_hour between 0 and 23 then p_hour when s.user_id = me then s.hour else excluded.hour end,
    lang = excluded.lang, last_seen = now(),
    last_sent_on = case when s.user_id = me then s.last_sent_on end;
end $$;
revoke execute on function public.toneturn_push_claim(text, text, text, text, int, text) from public, anon;
grant execute on function public.toneturn_push_claim(text, text, text, text, int, text) to authenticated;
