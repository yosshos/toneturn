// The level bar's places (owner 2026-12-12, docs/mock-level-progress.html): each reads the one course view
// (useCourseView → AreaRow.levelBar) and renders the shared blocks of ui/LevelBar.tsx. Courses without sub-area key sets
// (everything but the piano today) have no bars: these render nothing.
//
//   • DrillEntryBar: By topic (the area of the sub-area being practised, that sub-area outlined, the course line) or
//     By key (the course bar, "By area ▾" closed).
//   • DrillExitBar: one line on what the session advanced, then the area bar (By topic) or the course bar with
//     "By area" open (By key); cells closed this session carry the triangle. By key's exit shows the line on the face
//     and the course bar with "By area" behind the frame's "Details" (`part`, owner Q6 2026-12-14: no scroll at 390).
//   • RepertoireBar: the piece coach's entry ("2 more pieces for Level 4", the pieces nearly passed first).

import { useMemo, type ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import type { Lang } from '../engine/levelLabel';
import type { ItemState } from '../engine/drills/types';
import type { AreaRow } from '../engine/progressView';
import type { KeyRef } from '../engine/practice/keySets';
import { SUB_AREA, type PianoSubId } from '../engine/subAreas';
import { useCourseView } from './courseProgress';
import { AdvanceLine, AreaBarCard, ByAreaRows, CourseBarCard, CourseLine } from './LevelBar';
import { LevelText } from './LevelText';
import { openGapTarget } from './gapOpen';

import { closedSteps } from '../engine/needs';

/** The bar's taps: a gap opens its step; a gap closed by its Harmony step opens that step (the one gate, needs.ts). */
const openOf = (items: Record<string, ItemState>) => ({ drill: openGapTarget, closed: (id: string) => closedSteps(items).get(id) ?? null });
/** The areas a key session works in: those with a key-based sub-area in their bar. */
const keyAreas = (rows: readonly AreaRow[]) => rows.filter((r) => r.levelBar?.segs.some((s) => s.kind === 'keys'));
const areaOfSub = (rows: readonly AreaRow[], sub: PianoSubId | null | undefined) => (sub ? rows.find((r) => r.area === SUB_AREA[sub].area && r.levelBar) : undefined);

/** Before a drills session. `sub` (By topic): the sub-area of the step about to be practised. `byKey`: the key session. */
export function DrillEntryBar({ course, items, lang, sub, byKey }: { course: CourseId; items: Record<string, ItemState>; lang: Lang; sub?: PianoSubId | null; byKey?: boolean }) {
  const view = useCourseView(course, { drillItems: items, vocal: undefined });
  if (byKey) {
    const rows = keyAreas(view.areas);
    if (!rows.length) return null;
    return (
      <div className="lb-ctx" data-lb-ctx="key-entry">
        <CourseBarCard view={view} lang={lang} />
        <ByAreaRows rows={rows} lang={lang} />
      </div>
    );
  }
  const row = areaOfSub(view.areas, sub);
  if (!row) return null;
  return (
    <div className="lb-ctx" data-lb-ctx="topic-entry" data-lb-sub={sub ?? undefined}>
      <AreaBarCard row={row} lang={lang} cur={sub} open={openOf(items)} below={<CourseLine view={view} lang={lang} />} />
    </div>
  );
}

/** After a drills session (`since`: the session's start, ms). `stamp` changes when the items should be read again.
 *  `part` (By key): 'line' = the one line of what the session advanced, 'cards' = the course bar and "By area"; both by
 *  default. */
export function DrillExitBar({ course, items, lang, sub, inKey, since, stamp, part = 'all' }: { course: CourseId; items: Record<string, ItemState>; lang: Lang; sub?: PianoSubId | null; inKey?: KeyRef | null; since: number; stamp: unknown; part?: 'all' | 'line' | 'cards' }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const snap = useMemo(() => items, [stamp]);
  const view = useCourseView(course, { drillItems: snap, vocal: undefined });
  if (inKey) {
    const rows = keyAreas(view.areas);
    if (!rows.length) return null;
    if (part === 'line')
      return (
        <div className="lb-ctx" data-lb-ctx="key-exit-line">
          <AdvanceLine rows={rows} since={since} lang={lang} inKey={inKey} open={openOf(items)} />
        </div>
      );
    return (
      <div className="lb-ctx" data-lb-ctx="key-exit">
        {part === 'all' && <AdvanceLine rows={rows} since={since} lang={lang} inKey={inKey} open={openOf(items)} />}
        <CourseBarCard view={view} lang={lang} legend={false} gap={false} />
        <ByAreaRows rows={rows} lang={lang} since={since} defaultOpen />
      </div>
    );
  }
  const row = areaOfSub(view.areas, sub);
  if (!row) return null;
  return (
    <div className="lb-ctx" data-lb-ctx="topic-exit">
      <AdvanceLine rows={[row]} since={since} lang={lang} cur={sub} open={openOf(items)} />
      <AreaBarCard row={row} lang={lang} cur={sub} since={since} gap={false} />
    </div>
  );
}

/** The piece coach's entry: the Repertoire bar, "2 more pieces for Level 4", the pieces in progress nearest first. */
export function RepertoireBar({ course, lang, pieceName, onPiece, fallback = null }: { course: CourseId; lang: Lang; pieceName: (key: string) => string; onPiece: (key: string | null) => void; /** Shown instead while a round waits (its card has the round's button) or when the course has no bar. */ fallback?: ReactNode }) {
  const view = useCourseView(course, { drillItems: undefined, vocal: undefined });
  const row = view.areas.find((r) => r.area === 'repertoire' && r.levelBar);
  if (!row || row.round) return <>{fallback}</>;
  const bar = row.levelBar!;
  const left = bar.segs[0]?.cells.filter((c) => c.mark === 'left').length ?? 0;
  return (
    <div className="lb-ctx" data-lb-ctx="pieces">
      <AreaBarCard
        row={row}
        lang={lang}
        open={{ piece: onPiece }}
        pieceName={pieceName}
        big={left > 0 && bar.segs[0]?.kind === 'pieces' ? <p className="lb-big">{left === 1 ? <LevelText k="piecesFor1" lang={lang} vars={{ n: bar.next }} /> : <LevelText k="piecesFor" lang={lang} vars={{ k: left, n: bar.next }} />}</p> : undefined}
        unit={<LevelText k="pieceLevel" lang={lang} vars={{ n: bar.next }} />}
      />
    </div>
  );
}

