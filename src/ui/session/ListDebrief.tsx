// SPEC-SESSION-FRAME §3.3 (engine unification wave 1): Licks and Encore end on the one EXIT frame. The run's takes, kept
// as the shared summary keeps them (DrillSumTake), feed the drills adapter (listCells + drillFrame): today's result in the
// lead, the readiness chart of what was practised, its map (the lick / phrase × the keys played) and what's next. The
// level bar line of what the session advanced (DrillExitBar) and the off-plan note are the module's own blocks. Calm: no
// count-up, no confetti, no emoji. Never a zero: a run left before its first take has no end screen.

import type { CourseId } from '../../engine/courses';
import type { Drill, ItemState, TakeMetrics } from '../../engine/drills/types';
import { shortTitle, type DrillSumTake } from '../../engine/drills/sessionEnd';
import { itemPass } from '../../engine/drills/ladder';
import { missLine } from '../../engine/drills/coach';
import { drillFrame, listCells } from '../../engine/sessionFrame/drills';
import type { PianoSubId } from '../../engine/subAreas';
import { inputSource } from '../../speech/inputSource';
import { DrillExitBar } from '../LevelBarContexts';
import { drillTakeMs } from '../takeClock';
import { SessionOffNote } from '../CrossCredit';
import { endSitting, noteAudience } from '../dayCreditStore';
import { SessionFrame } from './SessionFrame';

type Lang = 'en' | 'he';
type T2 = { en: string; he: string };

/** One take of a list run as the shared summary keeps it (DrillSumTake). `untimed`: a free-time take (no tempo mark). */
export function sumTakeOf(o: { drill: Drill; m: TakeMetrics; bpm: number; before: ItemState; after: ItemState; target: number; title: T2; untimed?: boolean }): DrillSumTake {
  const { drill, m } = o;
  const src = m.src ?? inputSource(drill).src;
  const passedNow = o.target > 0 && !itemPass(o.before, drill.startBpm, o.target).target && itemPass(o.after, drill.startBpm, o.target).target;
  return {
    at: new Date().toISOString(),
    durMs: drillTakeMs(drill, o.bpm),
    src,
    unit: drill.itemId,
    tempo: o.untimed ? 0 : Math.round(m.bpm || o.bpm),
    clean: m.verdict === 'clean',
    acc: src === 'mic' ? null : m.accuracy,
    title: { en: shortTitle(o.title.en), he: shortTitle(o.title.he) },
    before: Math.round(o.before.cleanBpm || 0),
    ...(o.target > 0 ? { target: Math.round(o.target) } : {}),
    ...(passedNow ? { passed: true as const } : {}),
    ...(m.verdict !== 'clean' ? { why: missLine(m) } : {}),
  };
}

/** The session's takes and XP, kept by the screen that hosts the run (it outlives a key change, a remount). */
export interface ExitLog {
  /** What the session practised (a lick, a phrase): a new one starts a new log. */
  id: string;
  /** The session's start (ms): the level bar marks what closed since. */
  since: number;
  takes: DrillSumTake[];
  xp: number;
}
export const exitLog = (id: string): ExitLog => ({
  id,
  since: Date.now(),
  takes: [],
  xp: 0,
});

export function ListDebrief({
  lang,
  title,
  log,
  course,
  items,
  sub,
  onDone,
  module,
  data,
}: {
  lang: Lang;
  /** The header: what the run practised (the lick, the phrase). */
  title: T2;
  log: ExitLog;
  /** The level bar (DrillExitBar): the course and its items after the session; null (or a course without bars): none. */
  course: CourseId | null;
  items: Record<string, ItemState>;
  /** The sub-area the run practises (By topic's area bar); null = none. */
  sub?: PianoSubId | null;
  onDone: () => void;
  module: 'lick' | 'encore';
  data?: Record<string, string | undefined>;
}) {
  const grid = listCells(log.takes, items);
  const one = grid.rows.length === 1 ? grid.rowLabels[0] : title;
  const frame = drillFrame({
    module,
    mode: 'exit',
    title,
    scope: { en: `${one.en} at level target`, he: `${one.he} ביעד הרמה` },
    grid,
    items,
    now: Date.now(),
    takes: log.takes,
    since: log.since,
    noGoals: true,
  });
  // SPEC-CROSS-MODULE-CREDIT §4: the session's off-plan note is shown once; the next run is a new sitting
  const done = () => (endSitting('licks'), onDone());
  return (
    <SessionFrame
      mode="exit"
      frame={frame}
      lang={lang}
      onBack={done}
      onDone={done}
      data={{ 'data-session-exit': module, 'data-debrief': module, ...data }}
      doneData={{ 'data-session-exit-done': '1' }}
      offPlan={<SessionOffNote module="licks" lang={lang} show={noteAudience()} />}
      extra={course ? <DrillExitBar course={course} items={items} stamp={log.takes.length} lang={lang} sub={sub ?? null} since={log.since} /> : undefined}
    />
  );
}
