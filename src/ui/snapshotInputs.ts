// What the daily snapshot reads from settings and progress (docs/SPEC-PROGRESS-CHARTS.md §1): the lick book, the mode ×
// function stats, the Ear course's finished steps and levels (the weekly target mix of channels is gone: SPEC-PRESENTATION-MODES PM8). Kept out of App.tsx so
// the app's wiring stays one line.

import type { Progress, Settings } from '../storage/progress';
import { localDay, ratingsOf } from '../storage/progress';
import { resultMinutesByDay } from '../engine/resultMinutes';
import type { RecordExtra } from '../storage/snapshots';
import { earLevels, earSteps } from '../engine/earSnapshot';
import { courseView } from '../engine/progressView';
import { sourcesOf } from './courseProgress';
import { repSnapOf } from './repSnap';
import { COURSES } from '../engine/courses';
import { pieceInstOfCourse } from '../engine/repertoireArea';
import { singsIn } from '../engine/registry/owner';

/** SPEC-REPERTOIRE-READING §6.1: the teacher's repertoire and reading summary of the piece courses the player has. */
function repSnaps(s: Settings, p: Progress): RecordExtra['rep'] {
  const out: NonNullable<RecordExtra['rep']> = {};
  const have = new Set<string>([...(s.courses ?? []), s.activeCourse ?? '']);
  for (const c of COURSES.map((x) => x.id)) {
    if (!have.has(c) || !pieceInstOfCourse(c)) continue;
    try {
      const r = repSnapOf(c, p.drillItems ?? {});
      if (r) out[c] = r;
    } catch {
      /* a summary never blocks the day's snapshot */
    }
  }
  return Object.keys(out).length ? out : undefined;
}

/** SPEC-VOICE-2 §6 item 6: the voice course's shown Level per area (the areas with a level). */
function voiceLevels(p: Progress): Record<string, number> {
  const out: Record<string, number> = {};
  for (const a of courseView('voice', sourcesOf(p)).areas) if (a.level !== null && a.status !== 'not-measured') out[a.area] = a.level;
  return out;
}

export function snapshotExtra(s: Settings, p: Progress): RecordExtra {
  const earFacts = s.activeCourse === 'ear' ? s.pathFacts : s.pathFactsBy?.ear;
  const hasEar = (s.courses ?? ['ear']).includes('ear') || s.activeCourse === 'ear';
  const voice = [...(s.courses ?? []), s.activeCourse].some(singsIn) ? voiceLevels(p) : null;
  return {
    book: s.lickBook ? { own: s.lickBook.own, uses: s.lickBook.uses } : undefined,
    modeStats: s.rotationStats,
    ...(hasEar ? { ear: { steps: earSteps(earFacts), level: earLevels(ratingsOf(p)) } } : {}),
    ...(voice && Object.keys(voice).length ? { voice: { level: voice } } : {}),
    resultMinutes: resultMinutesByDay(p.history, (iso) => localDay(new Date(iso)))[localDay(new Date())],
    rep: repSnaps(s, p),
  };
}
