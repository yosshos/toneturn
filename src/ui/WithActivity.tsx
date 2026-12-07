// The Progress screens read every device's practice (owner 2026-12-07): the rows with the practice-activity records laid
// over (engine/activity.ts practiceHistory), so a session still going on another device, or one whose row has not
// arrived yet, shows its minutes, its session and its day. Only the screens wrapped here re-render on a record change
// (never the whole app while a session grows).

import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { practiceHistory } from '../engine/activity';
import { activityStore } from '../storage/activity';
import type { LessonResult, Progress } from '../storage/progress';

const subscribe = (cb: () => void) => activityStore.subscribe(cb);
const version = () => activityStore.version;

/** The progress with every activity record in its history. */
export function useActivityProgress(progress: Progress): Progress {
  const v = useSyncExternalStore(subscribe, version, version);
  return useMemo(() => withActivity(progress), [progress, v]); // eslint-disable-line react-hooks/exhaustive-deps
}
export function withActivity(progress: Progress, records = activityStore.records()): Progress {
  if (!records.length) return progress;
  return { ...progress, history: practiceHistory(progress.history ?? [], records) as LessonResult[] };
}

/** A render-prop wrapper: its child reads the progress with the records. */
export function WithActivity({ progress, children }: { progress: Progress; children: (p: Progress) => ReactNode }) {
  const p = useActivityProgress(progress);
  return <>{children(p)}</>;
}
