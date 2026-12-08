-- Teacher scores (owner 2026-12-07): a teacher uploads a piece (MusicXML / MXL / MIDI), the app converts it into the
-- notation engine's own format (engine/piece/score.ts Piece) and keeps it here; the teacher assigns a section of it
-- (a 'piece' assignment whose ref is "tscore:<score id>:<from>-<to>:<instrument>:<title>", target_bpm = the target
-- tempo) to a class or one student, and the student's piece coach fetches it on any device.
--
-- Who reads a score: its teacher, and the students of that teacher's classes who have a live (not archived) assignment
-- naming it — the whole class's, or one sent to them. Nobody else. A student who leaves the class loses it with the
-- membership row. The client writes through toneturn_teacher_score_put only.

create table if not exists public.toneturn_teacher_scores (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null default auth.uid() references auth.users (id) on delete cascade,
  class_id uuid not null references public.toneturn_classes (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  instrument text not null default 'piano' check (instrument in ('piano', 'guitar')),
  bars int not null check (bars between 1 and 2000),
  score jsonb not null check (jsonb_typeof(score) = 'object' and pg_column_size(score) <= 1048576),
  created_at timestamptz not null default now()
);
create index if not exists toneturn_teacher_scores_teacher on public.toneturn_teacher_scores (teacher, created_at desc);

-- A student may read the score: a live assignment names it, in a class of the score's teacher, for the whole class or
-- for them, and they are a member of that class. Security definer: the assignments table has no read policy of its own.
create or replace function public.toneturn_teacher_score_readable(p_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.toneturn_teacher_scores s
    join public.toneturn_classes c on c.teacher = s.teacher
    join public.toneturn_class_assignments a on a.class_id = c.id
    join public.toneturn_class_members m on m.class_id = c.id and m.user_id = (select auth.uid())
    where s.id = p_id
      and a.kind = 'piece'
      and a.archived_at is null
      and a.ref like 'tscore:' || p_id::text || ':%'
      and (a.student_id is null or a.student_id = (select auth.uid()))
  )
$$;
revoke all on function public.toneturn_teacher_score_readable(uuid) from public, anon;
grant execute on function public.toneturn_teacher_score_readable(uuid) to authenticated;

alter table public.toneturn_teacher_scores enable row level security;
revoke all on public.toneturn_teacher_scores from anon, authenticated;
grant select on public.toneturn_teacher_scores to authenticated;
drop policy if exists "teacher score: teacher reads" on public.toneturn_teacher_scores;
create policy "teacher score: teacher reads" on public.toneturn_teacher_scores for select to authenticated
  using ((select auth.uid()) = teacher);
drop policy if exists "teacher score: assigned students read" on public.toneturn_teacher_scores;
create policy "teacher score: assigned students read" on public.toneturn_teacher_scores for select to authenticated
  using (public.toneturn_teacher_score_readable(id));

-- The teacher stores a converted score for one of their classes (at most 300 scores per teacher). Returns its id.
create or replace function public.toneturn_teacher_score_put(p_class uuid, p_title text, p_instrument text, p_score jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  sid uuid;
  n int;
begin
  if me is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from public.toneturn_classes c where c.id = p_class and c.teacher = me) then raise exception 'not your class'; end if;
  if jsonb_typeof(p_score) <> 'object' or jsonb_typeof(p_score -> 'bars') <> 'array' or jsonb_typeof(p_score -> 'notes') <> 'array' then raise exception 'not a score'; end if;
  n := jsonb_array_length(p_score -> 'bars');
  if n < 1 or n > 2000 then raise exception 'bars out of range'; end if;
  if pg_column_size(p_score) > 1048576 then raise exception 'score too big'; end if;
  if (select count(*) from public.toneturn_teacher_scores s where s.teacher = me) >= 300 then raise exception 'too many scores'; end if;
  insert into public.toneturn_teacher_scores (teacher, class_id, title, instrument, bars, score)
  values (me, p_class,
          coalesce(nullif(left(regexp_replace(btrim(coalesce(p_title, '')), '[[:cntrl:]]', '', 'g'), 120), ''), 'Score'),
          case when p_instrument = 'guitar' then 'guitar' else 'piano' end, n, p_score)
  returning id into sid;
  return sid;
end $$;
revoke all on function public.toneturn_teacher_score_put(uuid, text, text, jsonb) from public, anon;
grant execute on function public.toneturn_teacher_score_put(uuid, text, text, jsonb) to authenticated;

-- One score, read under the table's policies (the teacher, or an assigned student); no row = no access.
create or replace function public.toneturn_teacher_score_get(p_id uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'title', s.title, 'instrument', s.instrument, 'bars', s.bars, 'score', s.score)
  from public.toneturn_teacher_scores s where s.id = p_id
$$;
revoke all on function public.toneturn_teacher_score_get(uuid) from public, anon;
grant execute on function public.toneturn_teacher_score_get(uuid) to authenticated;
