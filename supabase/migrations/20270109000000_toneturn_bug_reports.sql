-- ToneTurn: "Report a problem" (closed beta, 2026-12-05). NOT APPLIED BY THE AGENT — dry-run first. Additive; safe to
-- re-run (create if not exists, every policy / trigger dropped before it is made again).
--
-- One row a report, written by the client (src/cloud/bugReport.ts: a localStorage queue, sent when online and signed in):
--   text        what the player wrote (5–2000 characters);
--   area        the optional "what were you doing" chip: exercise / today / path / sound / midi / other;
--   details     the technical details the player chose to attach (app version, course, screen, exercise / item id,
--               device, MIDI yes/no, audio state, language, the last console errors — scrubbed on the device of keys,
--               tokens and emails); '{}' when they unticked the box. Under 16 KB;
--   app_version the app version that wrote it.
--  · Insert only: a signed-in player inserts their own rows (RLS, user_id defaults to auth.uid()); no select, update or
--    delete for players. The owner reads with the service role.
--  · Rate: the client allows 10 a day; the server refuses past 20 a player a day (a trigger), so a modified client
--    cannot flood the table.
--  · Account deletion and "Download my data": toneturn-account USER_TABLES (export included: the player's own words).
--
-- DRY RUN:
--   begin;
--   \i supabase/migrations/20270109000000_toneturn_bug_reports.sql
--   \i tests/sql/bugReports.sql
--   rollback;

create table if not exists public.toneturn_bug_reports (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  text        text not null check (char_length(btrim(text)) between 5 and 2000),
  area        text check (area is null or area in ('exercise', 'today', 'path', 'sound', 'midi', 'other')),
  details     jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object' and pg_column_size(details) < 16384),
  app_version text check (app_version is null or char_length(app_version) <= 40)
);
create index if not exists toneturn_bug_reports_user on public.toneturn_bug_reports (user_id, created_at);
create index if not exists toneturn_bug_reports_created on public.toneturn_bug_reports (created_at desc);

alter table public.toneturn_bug_reports enable row level security;
revoke all on public.toneturn_bug_reports from anon, authenticated;
grant insert (user_id, text, area, details, app_version) on public.toneturn_bug_reports to authenticated;

drop policy if exists "bug reports: own insert" on public.toneturn_bug_reports;
create policy "bug reports: own insert" on public.toneturn_bug_reports for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- the server-side cap: 20 a player in the last 24 hours (the client stops at 10)
create or replace function public.toneturn_bug_reports_cap()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('toneturn_bug:' || new.user_id::text));   -- the count and insert are atomic
  if (select count(*) from public.toneturn_bug_reports r
      where r.user_id = new.user_id and r.created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many reports today';
  end if;
  return new;
end $$;
revoke all on function public.toneturn_bug_reports_cap() from public, anon, authenticated;
drop trigger if exists toneturn_bug_reports_cap on public.toneturn_bug_reports;
create trigger toneturn_bug_reports_cap before insert on public.toneturn_bug_reports
  for each row execute function public.toneturn_bug_reports_cap();
