-- DRAFT (platform floor, 2026-12-01): not applied. The owner dry-runs it, then applies it BEFORE deploying the
-- toneturn-errlog and the updated toneturn-ai edge functions. Safe to re-run.
--
-- 1. toneturn_errlog: client error reports (scrubbed of personal data on the device AND in the edge function: message,
--    stack, version, screen name, user agent, an anonymous device id; never tokens, emails, notes or user ids).
--    RLS on with no policies: nobody reads or writes the table directly. Inserts go only through
--    toneturn_errlog_insert (service role = the edge function); the admin reads through toneturn_errlog_recent.
--    Server-side limits: 300 rows per device per day, 20000 rows per day overall (the client limits first).
--    Retention: rows older than 30 days are deleted by the insert function (about 1 call in 50), so no cron is needed.
-- 2. toneturn_ai_spend: the estimated Anthropic spend per UTC day across all players, for the overall daily ceiling in
--    toneturn-ai (AI_DAILY_USD_CAP secret, default 5 USD). Service role only.

create table if not exists public.toneturn_errlog (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  happened_at timestamptz not null default now(),
  kind text not null check (kind in ('error', 'rejection', 'boundary', 'manual')),
  message text not null check (char_length(message) between 1 and 500),
  stack text not null default '' check (char_length(stack) <= 4000),
  version text not null default 'unknown' check (char_length(version) <= 40),
  route text not null default 'home' check (char_length(route) <= 60),
  ua text not null default '' check (char_length(ua) <= 200),
  device text not null default 'unknown' check (char_length(device) <= 40),
  fp text not null default '' check (char_length(fp) <= 16),
  n int not null default 1 check (n between 1 and 1000)
);
create index if not exists toneturn_errlog_created_idx on public.toneturn_errlog (created_at desc);
create index if not exists toneturn_errlog_device_day_idx on public.toneturn_errlog (device, created_at);

alter table public.toneturn_errlog enable row level security;
revoke all on public.toneturn_errlog from anon, authenticated;

/** The edge function's insert (service role only): validated rows, per-device and overall daily limits, retention. */
create or replace function public.toneturn_errlog_insert(p_rows jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  r jsonb;
  dev text;
  today_dev int;
  today_all int;
  added int := 0;
begin
  if jsonb_typeof(p_rows) <> 'array' then return 0; end if;
  select count(*) into today_all from public.toneturn_errlog where created_at > now() - interval '1 day';
  for r in select value from jsonb_array_elements(p_rows) limit 10 loop
    exit when today_all >= 20000;
    dev := left(coalesce(r->>'device', 'unknown'), 40);
    select count(*) into today_dev from public.toneturn_errlog where device = dev and created_at > now() - interval '1 day';
    continue when today_dev >= 300;
    insert into public.toneturn_errlog (happened_at, kind, message, stack, version, route, ua, device, fp, n)
    values (
      coalesce((r->>'at')::timestamptz, now()),
      case when r->>'kind' in ('error', 'rejection', 'boundary', 'manual') then r->>'kind' else 'error' end,
      left(coalesce(nullif(r->>'message', ''), '?'), 500),
      left(coalesce(r->>'stack', ''), 4000),
      left(coalesce(r->>'version', 'unknown'), 40),
      left(coalesce(r->>'route', 'home'), 60),
      left(coalesce(r->>'ua', ''), 200),
      dev,
      left(coalesce(r->>'fp', ''), 16),
      least(1000, greatest(1, coalesce((r->>'count')::int, 1)))
    );
    added := added + 1;
    today_all := today_all + 1;
  end loop;
  if random() < 0.02 then
    delete from public.toneturn_errlog where created_at < now() - interval '30 days';
  end if;
  return added;
end $$;

/** Admin: the most recent reports (newest first), at most 200, optionally before a time (paging). */
create or replace function public.toneturn_errlog_recent(p_limit int default 100, p_before timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.created_at desc)
    from (
      select e.id, e.created_at, e.happened_at, e.kind, e.message, e.stack, e.version, e.route, e.ua, e.device, e.fp, e.n
      from public.toneturn_errlog e
      where p_before is null or e.created_at < p_before
      order by e.created_at desc
      limit least(200, greatest(1, coalesce(p_limit, 100)))
    ) x), '[]'::jsonb);
end $$;

revoke all on function public.toneturn_errlog_insert(jsonb) from public, anon, authenticated;
grant execute on function public.toneturn_errlog_insert(jsonb) to service_role;
revoke all on function public.toneturn_errlog_recent(int, timestamptz) from public, anon;
grant execute on function public.toneturn_errlog_recent(int, timestamptz) to authenticated;

-- 2. The overall AI spend per UTC day (micro-USD, estimated from each response's token usage).
create table if not exists public.toneturn_ai_spend (
  day date primary key,
  usd_micro bigint not null default 0 check (usd_micro >= 0),
  calls int not null default 0 check (calls >= 0),
  updated_at timestamptz not null default now()
);
alter table public.toneturn_ai_spend enable row level security;
revoke all on public.toneturn_ai_spend from anon, authenticated;

/** toneturn-ai (service role): add one call's estimated cost; returns the day's new total. */
create or replace function public.toneturn_ai_spend_add(p_day date, p_micro bigint)
returns bigint language sql security definer set search_path = '' as $$
  insert into public.toneturn_ai_spend (day, usd_micro, calls, updated_at)
  values (p_day, greatest(0, p_micro), 1, now())
  on conflict (day) do update set usd_micro = public.toneturn_ai_spend.usd_micro + greatest(0, excluded.usd_micro), calls = public.toneturn_ai_spend.calls + 1, updated_at = now()
  returning usd_micro;
$$;
revoke all on function public.toneturn_ai_spend_add(date, bigint) from public, anon, authenticated;
grant execute on function public.toneturn_ai_spend_add(date, bigint) to service_role;

/** Admin: the last 14 days of AI spend (for the admin view). */
create or replace function public.toneturn_ai_spend_recent()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.toneturn_is_admin() then raise exception 'admins only'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('day', s.day, 'usd', round(s.usd_micro / 1000000.0, 4), 'calls', s.calls) order by s.day desc)
    from public.toneturn_ai_spend s where s.day > (now() at time zone 'utc')::date - 14), '[]'::jsonb);
end $$;
revoke all on function public.toneturn_ai_spend_recent() from public, anon;
grant execute on function public.toneturn_ai_spend_recent() to authenticated;

-- 3. Security advisor (2026-12-01, anon_security_definer_function_executable): the trigger functions below were
--    executable through /rest/v1/rpc by anon and authenticated. Triggers fire regardless of EXECUTE (Postgres checks
--    it only at CREATE TRIGGER), so revoking it changes nothing for the app and closes the RPC surface.
do $$
declare f text;
begin
  foreach f in array array[
    'toneturn_class_push_on_assign', 'toneturn_class_push_on_feedback', 'toneturn_class_push_on_leave', 'toneturn_class_push_on_submit',
    'toneturn_enroll_on_class_delete', 'toneturn_enroll_on_join', 'toneturn_enroll_on_leave', 'toneturn_phrase_studio_guard'
  ] loop
    if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f and p.pronargs = 0) then
      execute format('revoke execute on function public.%I() from public, anon, authenticated', f);
    end if;
  end loop;
end $$;
