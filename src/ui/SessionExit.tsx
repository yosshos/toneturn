// The session's end screen for the list runs that had none (owner 2026-12-11, docs/SPEC-SESSION-FRAME.md §2: Licks and
// Encore returned straight to their hub). The same debrief as the drills' coach end — "Session done", the shared summary
// block (engine/drills/sessionEnd.ts: what rose, what is new, what passed, minutes and takes, accuracy take by take, next
// time) and the level bar line of what the session advanced (DrillExitBar, where the course has bars) — then one button
// back. Calm: no count-up, no confetti, no emoji. Never a zero: a run left before its first take has no end screen.

import type { ReactNode } from 'react';
import type { CourseId } from '../engine/courses';
import type { Drill, ItemState, TakeMetrics } from '../engine/drills/types';
import { shortTitle, type DrillSumTake } from '../engine/drills/sessionEnd';
import { itemPass } from '../engine/drills/ladder';
import { missLine } from '../engine/drills/coach';
import type { PianoSubId } from '../engine/subAreas';
import { inputSource } from '../speech/inputSource';
import { DrillSummaryBlock } from './DrillSummary';
import { DrillExitBar } from './LevelBarContexts';
import { drillTakeMs } from './takeClock';
import { SessionOffNote } from './CrossCredit';
import { endSitting, noteAudience } from './dayCreditStore';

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
export const exitLog = (id: string): ExitLog => ({ id, since: Date.now(), takes: [], xp: 0 });

export function SessionExit({ lang, log, course, items, sub, onDone, doneLabel, module }: {
  lang: Lang;
  log: ExitLog;
  /** The level bar (DrillExitBar): the course and its items after the session; null (or a course without bars): none. */
  course: CourseId | null;
  items: Record<string, ItemState>;
  /** The sub-area the run practises (By topic's area bar); null = none. */
  sub?: PianoSubId | null;
  onDone: () => void;
  doneLabel?: ReactNode;
  module: 'lick' | 'encore';
}) {
  const he = lang === 'he';
  // SPEC-CROSS-MODULE-CREDIT §4: the session's off-plan note is shown once; the next run is a new sitting
  const done = () => (endSitting('licks'), onDone());
  return (
    <section className="drill-result v-clean coach-end session-exit" data-session-exit={module} data-coach-end="1">
      <h2>{he ? 'סוף הסשן' : 'Session done'}</h2>
      <DrillSummaryBlock takes={log.takes} lang={lang} xp={log.xp} />
      {course && <DrillExitBar course={course} items={items} stamp={log.takes.length} lang={lang} sub={sub ?? null} since={log.since} />}
      <SessionOffNote module="licks" lang={lang} show={noteAudience()} />
      <button className="btn primary" onClick={done} data-session-exit-done="1">
        {doneLabel ?? (he ? 'סיום' : 'Done')}
      </button>
    </section>
  );
}
