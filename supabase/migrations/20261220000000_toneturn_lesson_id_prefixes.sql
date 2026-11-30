-- Path technique steps write lesson ids `tech:<level>` and the practice log writes `log:<kind>`; the old CHECK refused
-- the colon, so those rows never reached the server (no sync to other devices, no league XP, no teacher view).
-- REVIEW-TEACHER-VIEW round 19 R2. Every existing row still passes (the new pattern is a superset).
alter table public.toneturn_lesson_results drop constraint if exists toneturn_lesson_results_lesson_id_check;
alter table public.toneturn_lesson_results add constraint toneturn_lesson_results_lesson_id_check
  check (lesson_id ~ '^((log|tech):)?[a-z0-9]+(-[a-z0-9]+)*$' and char_length(lesson_id) <= 40);
