-- DRAFT (2026-12-13): not applied. Dry-run, then apply; the toneturn-errlog edge function is redeployed after it (its
-- scrubber, supabase/functions/_shared/errScrub.ts, now keeps the kind 'upload'). Safe to re-run.
--
-- Error reports of kind 'upload': a background upload (take details, take traces, piece state) that failed
-- (src/cloud/uploadGuard.ts). The report carries the queue, the step, the HTTP status and the error code only.
-- Until this is applied the insert stores such a report as kind 'error' (its message still starts with "upload ").

alter table public.toneturn_errlog drop constraint if exists toneturn_errlog_kind_check;
alter table public.toneturn_errlog add constraint toneturn_errlog_kind_check
  check (kind in ('error', 'rejection', 'boundary', 'manual', 'upload'));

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
      case when r->>'kind' in ('error', 'rejection', 'boundary', 'manual', 'upload') then r->>'kind' else 'error' end,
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
