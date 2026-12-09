// SPEC-AREA-MEASURE §5 step 1 (dry run, owner rule): every area of every course from one account's synced rows (a JSON
// dump of `toneturn_drill_items` rows: [{ item_id, state }]), printed as old (stored shownHW / rankHW) vs new (the
// engine at this commit: rank, ready tier, round, shown level). It must show no row whose shown level falls below its
// stored snapshot. The dump stays outside the repo (private calibration data; ids server-side only).
//
// Skipped unless AM_DRYRUN names the dump (vite-only imports keep it a vitest file):
//   AM_DRYRUN=<dump.json> AM_DRYRUN_NOW=<ISO> AM_DRYRUN_OUT=<report.txt> TZ=UTC npx vitest run tests/areaMeasureDryRun.test.ts

import { readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { courseView } from '../src/engine/progressView';
import { sourcesFromRows } from '../src/engine/axisWrite';
import { axisReaders, type AxisRow } from '../src/storage/axisRows';
import type { ItemState } from '../src/engine/drills/types';
import type { CourseId } from '../src/engine/courses';

it.skipIf(!process.env.AM_DRYRUN)('area-measure dry run', () => {
  const file = process.env.AM_DRYRUN!;
    const nowIso = process.env.AM_DRYRUN_NOW;
  const dump = JSON.parse(readFileSync(file, 'utf8')) as { item_id: string; state: unknown }[];
  const rows: Record<string, AxisRow> = {};
  const items: Record<string, ItemState> = {};
  for (const r of dump) {
    if (r.item_id.startsWith('ax:')) rows[r.item_id] = r.state as AxisRow;
    else items[r.item_id] = r.state as ItemState;
  }
  const now = nowIso ? new Date(nowIso) : new Date();
  const rd = axisReaders(rows);
  let falls = 0;
  const out: string[] = [];
  for (const course of ['keys', 'guitar', 'bass', 'drums', 'voice'] as CourseId[]) {
    const src = sourcesFromRows({ rows, items, deviceId: 'dryrun', now });
    const v = courseView(course, src);
    for (const a of v.areas) {
      if (a.status === 'not-started' && rd.shownHW(course, a.area) === null) continue;
      const old = rd.shownHW(course, a.area);
      const oldRank = rd.rankHW(course, a.area);
      if (old !== null && (a.level ?? -1) < old) falls++;
      out.push([course, a.area, `old shown ${old ?? '-'} rankHW ${oldRank ?? '-'}`, `new level ${a.level ?? '-'}`, `status ${a.status}`, a.round ? `round T${a.round.tier} ${a.round.kind}${a.round.retryIn ? ` retry ${a.round.retryIn}` : ''}` : '', a.bar ? `bar → ${a.bar.next} ${a.bar.have}/${a.bar.need}${a.bar.missing.length ? ` (${a.bar.missing.join(',')})` : ''}${(a.bar as { sub?: string }).sub ? ` [${(a.bar as { sub?: string }).sub}]` : ''}` : '', `passed ${a.passed}`].filter(Boolean).join(' | '));
    }
    out.push(`${course} course level ${v.level.level ?? '-'}`);
  }
  out.push(`rows that would fall below their snapshot: ${falls}`);
  writeFileSync(process.env.AM_DRYRUN_OUT ?? 'am-dryrun.txt', out.join('\n'));
});
