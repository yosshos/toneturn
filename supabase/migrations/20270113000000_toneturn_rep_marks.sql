-- SPEC-REPERTOIRE-READING §2.10 / §6.1 (P7): a teacher's marks on a student's piece — Confirm level, Mark learned,
-- Set style (strict / flexible, uploads). Each mark has a required reason, is logged (who, when), visible to the student
-- and can be undone (undone_at; the row stays as the log). A mark never touches the measured evidence: the student's
-- device folds the live marks into the piece's state on every sync (engine/piece/teacherMarks.ts).
--
-- Who writes: a teacher who may read the student (toneturn_teacher_can_read2: enrolled, in one of their classes, not
-- left). Who reads: that teacher, and the student (their own marks). Client access through the functions only.

create table if not exists public.toneturn_rep_marks (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null default auth.uid() references auth.users (id) on delete cascade,
  student uuid not null references auth.users (id) on delete cascade,
  piece text not null check (char_length(piece) between 1 and 200),
  kind text not null check (kind in ('tier', 'learned', 'style')),
  tier int check (tier between 0 and 8),
  style text check (style in ('strict', 'flexible')),
  reason text not null check (char_length(reason) between 3 and 160),
  by_name text not null default 'Teacher' check (char_length(by_name) between 1 and 40),
  created_at timestamptz not null default now(),
  undone_at timestamptz,
  check ((kind = 'tier') = (tier is not null)),
  check ((kind = 'style') = (style is not null))
);
create index if not exists toneturn_rep_marks_student on public.toneturn_rep_marks (student, created_at);
create index if not exists toneturn_rep_marks_teacher on public.toneturn_rep_marks (teacher, student, created_at);

alter table public.toneturn_rep_marks enable row level security;
revoke all on public.toneturn_rep_marks from anon, authenticated;

-- The teacher marks one of the student's pieces (at most 2000 marks per teacher and student). Returns the mark's id.
create or replace function public.toneturn_rep_mark_put(p_student uuid, p_piece text, p_kind text, p_tier int, p_style text, p_reason text, p_by text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  r text := left(regexp_replace(btrim(coalesce(p_reason, '')), '[[:cntrl:]]', ' ', 'g'), 160);
  b text := coalesce(nullif(left(regexp_replace(btrim(coalesce(p_by, '')), '[[:cntrl:]]', '', 'g'), 40), ''), 'Teacher');
  mid uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if not public.toneturn_teacher_can_read2(me, p_student) then raise exception 'not your student'; end if;
  if p_kind not in ('tier', 'learned', 'style') then raise exception 'bad kind'; end if;
  if char_length(r) < 3 then raise exception 'a reason is required'; end if;
  if (select count(*) from public.toneturn_rep_marks m where m.teacher = me and m.student = p_student) >= 2000 then raise exception 'too many marks'; end if;
  insert into public.toneturn_rep_marks (teacher, student, piece, kind, tier, style, reason, by_name)
  values (me, p_student, left(coalesce(p_piece, ''), 200), p_kind,
          case when p_kind = 'tier' then greatest(0, least(8, coalesce(p_tier, 0))) end,
          case when p_kind = 'style' then (case when p_style = 'flexible' then 'flexible' else 'strict' end) end,
          r, b)
  returning id into mid;
  return mid;
end $$;
revoke all on function public.toneturn_rep_mark_put(uuid, text, text, int, text, text, text) from public, anon;
grant execute on function public.toneturn_rep_mark_put(uuid, text, text, int, text, text, text) to authenticated;

-- The teacher undoes their own mark (kept in the log with its time).
create or replace function public.toneturn_rep_mark_undo(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.toneturn_rep_marks set undone_at = now()
  where id = p_id and teacher = (select auth.uid()) and undone_at is null
$$;
revoke all on function public.toneturn_rep_mark_undo(uuid) from public, anon;
grant execute on function public.toneturn_rep_mark_undo(uuid) to authenticated;

-- The marks of one student: their teacher reads the marks they wrote; the student (p_student null) reads every mark on
-- their own pieces. Undone marks are included (the client keeps the latest live one per kind).
create or replace function public.toneturn_rep_marks_for(p_student uuid)
returns table (id uuid, piece text, kind text, tier int, style text, reason text, by_name text, created_at timestamptz, undone_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then return; end if;
  if p_student is null or p_student = me then
    return query select m.id, m.piece, m.kind, m.tier, m.style, m.reason, m.by_name, m.created_at, m.undone_at
      from public.toneturn_rep_marks m where m.student = me order by m.created_at;
  elsif public.toneturn_teacher_can_read2(me, p_student) then
    return query select m.id, m.piece, m.kind, m.tier, m.style, m.reason, m.by_name, m.created_at, m.undone_at
      from public.toneturn_rep_marks m where m.student = p_student and m.teacher = me order by m.created_at;
  end if;
end $$;
revoke all on function public.toneturn_rep_marks_for(uuid) from public, anon;
grant execute on function public.toneturn_rep_marks_for(uuid) to authenticated;
