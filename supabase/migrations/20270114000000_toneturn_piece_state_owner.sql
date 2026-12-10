-- SPEC-MYSONG-IMPORT P1 under the owner's answers of 2026-12-09: an imported score belongs in the player's OWN account
-- (private, owner-only, on every device of that account; never visible to anyone else). The piece sync
-- (toneturn_piece_state, cloud/pieceSync.ts) stays; this migration makes owner-only provable and adds delete.
--
-- 1. Owner-only guards (restrictive). The tables already had only an own-read policy and no write grants (writes go
--    through the security-definer RPCs, which key on auth.uid()). A RESTRICTIVE policy is AND-ed with every permissive
--    one, so a later policy (a teacher's, a class's, a friend's) can never widen who reads or writes these rows: only
--    the row's owner, for select, insert, update and delete. The service role (the account edge function, the owner's
--    calibration reads) bypasses RLS as before.
--      · toneturn_piece_state  — the piece coach's state per piece and the score (own uploads included);
--      · toneturn_take_details — per-take detail (written and played pitches): TAKE_DETAIL_ALL_USERS can widen who
--                                SENDS, never who READS;
--      · toneturn_calib_traces — calibration traces (no client read policy at all; the anon grants go).
-- 2. Delete a piece: toneturn_piece_state_delete(keys) leaves a tombstone (deleted_at, the score and the state
--    cleared), so another device's pull removes it and a stale device's put is refused (it pulls and removes it too).
--    A re-added piece (a library piece opened again) is put with `revive`: it clears the tombstone.
-- 3. has_score: put and get say whether the server holds the score, so a device never marks a score as sent when it
--    is not there (the pull-loss fix: a piece whose score was missing was skipped while the cursor moved on).
--
-- Additive; safe to re-run. The two RPCs change their result columns (drop + create, in this one transaction).
--
-- DRY RUN:
--   begin;
--   \i supabase/migrations/20270114000000_toneturn_piece_state_owner.sql
--   rollback;

-- ------------------------------------------------------------------------------------------- 1. owner-only guards

drop policy if exists "own piece state: owner only" on public.toneturn_piece_state;
create policy "own piece state: owner only" on public.toneturn_piece_state as restrictive for all to public
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.toneturn_piece_state from anon;
revoke insert, update, delete, truncate, references, trigger on public.toneturn_piece_state from authenticated;

drop policy if exists "take details: owner only" on public.toneturn_take_details;
create policy "take details: owner only" on public.toneturn_take_details as restrictive for all to public
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.toneturn_take_details from anon;

drop policy if exists "calib traces: owner only" on public.toneturn_calib_traces;
create policy "calib traces: owner only" on public.toneturn_calib_traces as restrictive for all to public
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.toneturn_calib_traces from anon, authenticated;

-- ------------------------------------------------------------------------------------------- 2. tombstones

alter table public.toneturn_piece_state add column if not exists deleted_at timestamptz;

-- Up to 50 pieces {key, state, score?, base?, revive?}. A row is replaced only when the put saw its latest version
-- (base = its updated_at) or it is new; a null score keeps the stored one. A deleted row takes a put only with
-- `revive` (the piece was added again after this device saw the delete). Returns the keys written, their new versions
-- and whether the score is on the server now.
drop function if exists public.toneturn_piece_state_put(jsonb);
create function public.toneturn_piece_state_put(p_items jsonb)
returns table (piece_key text, updated_at timestamptz, has_score boolean) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then raise exception 'too many pieces'; end if;
  if (select count(*) from toneturn_piece_state p where p.user_id = uid) > 500 then raise exception 'too many pieces'; end if;
  return query
    with x as (
      select distinct on (e ->> 'key') e ->> 'key' as k, e -> 'state' as st,
             case when jsonb_typeof(e -> 'score') = 'object' and pg_column_size(e -> 'score') <= 1048576 then e -> 'score' end as sc,
             nullif(e ->> 'base', '')::timestamptz as base,
             coalesce(jsonb_typeof(e -> 'revive') = 'boolean' and (e ->> 'revive')::boolean, false) as revive
      from jsonb_array_elements(p_items) as e
      where jsonb_typeof(e) = 'object' and jsonb_typeof(e -> 'state') = 'object'
        and char_length(coalesce(e ->> 'key', '')) between 1 and 120
        and pg_column_size(e -> 'state') <= 262144
    ), up as (
      insert into toneturn_piece_state as t (user_id, piece_key, state, score, updated_at)
      select uid, x.k, x.st, x.sc, clock_timestamp() from x
      on conflict (user_id, piece_key) do update set state = excluded.state, score = coalesce(excluded.score, t.score),
        updated_at = excluded.updated_at, deleted_at = null
        where t.updated_at <= coalesce((select x2.base from x as x2 where x2.k = t.piece_key), '-infinity'::timestamptz)
          and (t.deleted_at is null or coalesce((select x3.revive from x as x3 where x3.k = t.piece_key), false))
      returning t.piece_key, t.updated_at, (t.score is not null) as hs
    )
    select up.piece_key, up.updated_at, up.hs from up;
end $$;

-- The player's pieces changed after a cursor; the score only when asked (a device that lacks the piece). has_score
-- says whether the server holds it; deleted_at marks a tombstone.
drop function if exists public.toneturn_piece_state_get(timestamptz, text, int, text[]);
create function public.toneturn_piece_state_get(p_since timestamptz, p_after text default null, p_limit int default 100, p_keys text[] default null)
returns table (piece_key text, state jsonb, score jsonb, updated_at timestamptz, has_score boolean, deleted_at timestamptz)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  return query
    select p.piece_key, p.state, case when p_keys is not null and p.piece_key = any (p_keys) then p.score end, p.updated_at,
           p.score is not null, p.deleted_at
    from toneturn_piece_state p
    where p.user_id = auth.uid()
      and (p_keys is not null and p.piece_key = any (p_keys)
           or p_keys is null and (p_since is null or p.updated_at > p_since or (p_after is not null and p.updated_at = p_since and p.piece_key > p_after)))
    order by p.updated_at, p.piece_key
    limit greatest(1, least(coalesce(p_limit, 100), 500));
end $$;

-- Delete the player's pieces (at most 200 keys): the row stays as a tombstone (no state, no score) so the other
-- devices learn of it. Returns the keys deleted and the tombstone's version.
create or replace function public.toneturn_piece_state_delete(p_keys text[])
returns table (piece_key text, updated_at timestamptz) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  if p_keys is null or cardinality(p_keys) > 200 then raise exception 'too many pieces'; end if;
  return query
    update toneturn_piece_state t
       set state = '{"deleted": true}'::jsonb, score = null, deleted_at = now(), updated_at = clock_timestamp()
     where t.user_id = uid and t.piece_key = any (p_keys)
    returning t.piece_key, t.updated_at;
end $$;

revoke all on function public.toneturn_piece_state_put(jsonb) from public, anon;
revoke all on function public.toneturn_piece_state_get(timestamptz, text, int, text[]) from public, anon;
revoke all on function public.toneturn_piece_state_delete(text[]) from public, anon;
grant execute on function public.toneturn_piece_state_put(jsonb) to authenticated;
grant execute on function public.toneturn_piece_state_get(timestamptz, text, int, text[]) to authenticated;
grant execute on function public.toneturn_piece_state_delete(text[]) to authenticated;
