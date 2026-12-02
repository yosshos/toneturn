-- ToneTurn: per-take detail rows (owner 2026-12-02: answer the practice questions with numbers). NOT APPLIED BY THE
-- AGENT — dry-run first. Additive; safe to re-run. Version: 20270106000000 is reserved for PM phase 7 (SPEC-SOCIAL §6).
--
-- One small row a take, written by the client (src/engine/takeDetail.ts → storage/takeTraces.ts queue →
-- cloud/calibUpload.ts syncTakeDetails):
--   kind 'piece' — a piece-coach take: piece, chunk / bars, stage, tempo, accuracy, timing spread, hand asynchrony,
--                  hands, verdict, the reason line, duration;
--   kind 'sung'  — a sung item (Ear / Voice lessons, the Voice trainer): per note [target, cents, octave, onset ms,
--                  verdict] and the rule it was graded by;
--   kind 'drill' — a DrillTake take: held notes let go early (n / early / worst [beat, pitch, held ms, written ms]),
--                  wrong pitches [beat, written, played] and extras, the octave finding, the miss reason.
--  · Own rows only: a player inserts, reads and deletes their own rows (RLS); no update; nobody else reads them
--    (no friend, class or admin path). The owner reads the calibration accounts' rows with the service role.
--  · Who sends: the client sends for calibration accounts only (toneturn_calib_enabled) until the owner widens it
--    (TAKE_DETAIL_ALL_USERS); the table itself is built for every player.
--  · Bounded: `d` under 8 KB (the client caps it at ~4 000 characters), an item id ≤ 200 characters; 180 days kept and
--    at most 50 000 rows a player (the oldest go first) — both pruned after each insert statement.
--  · Account deletion and "Download my data": toneturn-account USER_TABLES.
--
-- DRY RUN:
--   begin;
--   \i supabase/migrations/20270107000000_toneturn_take_details.sql
--   \i tests/sql/takeDetails.sql
--   rollback;

create table if not exists public.toneturn_take_details (
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('piece', 'sung', 'drill')),
  item_id     text not null check (char_length(item_id) between 1 and 200),
  at          timestamptz not null,
  verdict     text check (verdict is null or char_length(verdict) <= 24),
  tempo       real check (tempo is null or (tempo >= 0 and tempo <= 1000)),
  acc         real check (acc is null or (acc >= 0 and acc <= 1)),
  d           jsonb not null default '{}'::jsonb check (jsonb_typeof(d) = 'object' and pg_column_size(d) < 8192),
  uploaded_at timestamptz not null default now(),
  primary key (user_id, kind, item_id, at)
);
create index if not exists toneturn_take_details_at on public.toneturn_take_details (user_id, at);

alter table public.toneturn_take_details enable row level security;
revoke all on public.toneturn_take_details from anon, authenticated;
grant select, insert, delete on public.toneturn_take_details to authenticated;

drop policy if exists "take details: own read" on public.toneturn_take_details;
create policy "take details: own read" on public.toneturn_take_details for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "take details: own insert" on public.toneturn_take_details;
create policy "take details: own insert" on public.toneturn_take_details for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "take details: own delete" on public.toneturn_take_details;
create policy "take details: own delete" on public.toneturn_take_details for delete to authenticated using ((select auth.uid()) = user_id);

-- retention: after each insert statement, the inserting players' rows older than 180 days, and past the newest 50 000
create or replace function public.toneturn_take_details_prune()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  u uuid;
  edge timestamptz;
begin
  for u in select distinct n.user_id from new_rows n loop
    delete from public.toneturn_take_details t where t.user_id = u and t.at < now() - interval '180 days';
    -- the 50 001st newest row's time (null = 50 000 or fewer): it and everything older go
    select t.at into edge from public.toneturn_take_details t where t.user_id = u order by t.at desc offset 50000 limit 1;
    if edge is not null then
      delete from public.toneturn_take_details t where t.user_id = u and t.at <= edge;
    end if;
  end loop;
  return null;
end $$;
revoke all on function public.toneturn_take_details_prune() from public, anon, authenticated;
drop trigger if exists toneturn_take_details_prune on public.toneturn_take_details;
create trigger toneturn_take_details_prune after insert on public.toneturn_take_details
  referencing new table as new_rows
  for each statement execute function public.toneturn_take_details_prune();
