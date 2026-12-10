// What the daily snapshot reads from settings and progress (docs/SPEC-PROGRESS-CHARTS.md §1): the lick book, the mode ×
// function stats, the Ear course's finished steps and levels, and the target mix of channels. Kept out of App.tsx so
// the app's wiring stays one line.

import type { Progress, Settings } from '../storage/progress';
import { localDay, ratingsOf } from '../storage/progress';
import { resultMinutesByDay } from '../engine/resultMinutes';
import type { RecordExtra } from '../storage/snapshots';
import { earLevels, earSteps } from '../engine/earSnapshot';
import { channelProfile } from '../engine/drills/channel';
import { courseOfInstrument, inFingersShare } from '../engine/channelPlan';
import { courseFamilies } from '../engine/courseSections';
import { drillSettingsOf } from './drillSettings';
import { strongOf, targetMix } from '../engine/presentation';
import type { ChannelMix } from '../engine/snapshot';
import { courseView } from '../engine/progressView';
import { sourcesOf } from './courseProgress';
import { repSnapOf } from './repSnap';
import { COURSES } from '../engine/courses';
import { pieceInstOfCourse } from '../engine/repertoireArea';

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

/** The target mix as ear / page / memory shares (the strong channel takes "strong", the other "weak"). `families`: the
 *  instrument course's own (AUDIT-SKILL-MAP F7), as the drills' weekly mix reads the profile. */
export function targetMixShares(items: Progress['drillItems'], families?: ReadonlySet<string>): ChannelMix {
  const prof = channelProfile(items ?? {}, {}, families);
  const t = targetMix(prof, inFingersShare(items ?? {}));
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return strongOf(prof) === 'ear' ? { ear: r(t.strong), page: r(t.weak), memory: r(t.memory) } : { ear: r(t.weak), page: r(t.strong), memory: r(t.memory) };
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
  const voice = (s.courses ?? []).includes('voice') || s.activeCourse === 'voice' ? voiceLevels(p) : null;
  return {
    book: s.lickBook ? { own: s.lickBook.own, uses: s.lickBook.uses } : undefined,
    modeStats: s.rotationStats,
    ...(hasEar ? { ear: { steps: earSteps(earFacts), level: earLevels(ratingsOf(p)) } } : {}),
    ...(voice && Object.keys(voice).length ? { voice: { level: voice } } : {}),
    mixTarget: targetMixShares(p.drillItems, courseFamilies(courseOfInstrument(drillSettingsOf(s).instrument))),
    resultMinutes: resultMinutesByDay(p.history, (iso) => localDay(new Date(iso)))[localDay(new Date())],
    rep: repSnaps(s, p),
  };
}
