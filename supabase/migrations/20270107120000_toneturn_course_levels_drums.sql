-- ToneTurn / The 7th Sense — the drums course level was dropped by the server (bug, live since the Drums course).
-- After 20270107000000_toneturn_take_details.sql. Safe to re-run.
--
-- toneturn_clean_course_levels kept only ear / voice / keys / guitar / bass / jazz / exam, so a player's "drums" level
-- sent through toneturn_set_profile was silently dropped. Same function, 'drums' added; everything else unchanged
-- (old 'jazz' / 'exam' keys still accepted so older apps keep their rows).

create or replace function public.toneturn_clean_course_levels(p jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
  from jsonb_each(case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end) e
  where e.key in ('ear', 'voice', 'keys', 'guitar', 'bass', 'drums', 'jazz', 'exam')
    and jsonb_typeof(e.value) = 'string'
    and (e.value #>> '{}') in ('pp', 'p', 'mp', 'mf', 'f', 'ff');
$$;
revoke execute on function public.toneturn_clean_course_levels(jsonb) from public, anon, authenticated;
