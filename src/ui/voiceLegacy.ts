// SPEC-VOICE-2 §4.3 rule 2 / §6 item 3: the voice course's one-time `legacy` records, and the §4.3.1 grandfathered open
// levels (review of stages 1–3, coordinator decision: existing learners keep every voice level the old rule opened).
//
//   • legacy: every level of the local `vocal.passed` passed BEFORE the release (voicePasses.ts `legacyEligible`) becomes a
//     sticky pass record (`ax:voice:store.passes`, `source: 'legacy'`). A pass after the release never does (warm rule).
//   • grandfathered: a learner with voice data from before this build (a pre-release take or pass on this device, or a
//     synced v1 voice start) gets the levels open under the old rule as synced `ax:all:voiceopen` days rows (`vocal:<ref>`),
//     so a second device reads them too (drillStarts.ts `voiceGrandfathered`).
//   • the marker (`vocal.legacyAt`) lives with `vocal` (same store, same account) and is written in the SAME update as the
//     rows: a failed write leaves it unset and the next start retries; the rows are deterministic (merge = union), so a
//     retry repeats the same merge. A device without local `vocal` sets no marker (nothing local to record; it re-checks
//     the synced v1 starts at each start, a no-op once written).
// It runs at load (App) and before any voice session-end write (axisWriters.ts awaits it), so the voice course's first
// write stays the silent seed (§10.1 step 4) with these records already in.

import { legacyEligible, voiceLegacyPasses, VOICE2_RELEASE_AT } from '../engine/voicePasses';
import { voiceOldRuleOpen } from '../engine/voiceFamilies';
import { axisStoreRow, mergeAxisRows, normalizeAxisRows, type AxisRow } from '../storage/axisRows';
import { isVoiceFamily } from '../storage/drillStarts';
import { localDay, PROGRESS_EPOCH, type Progress } from '../storage/progress';
import { dayNumber, daysRows, unionStartsRows } from '../storage/testRows';
import { store } from './services';

/** The legacy and grandfathered rows of `p` (null when there is nothing to add). Pure. */
export function voiceLegacyRows(p: Pick<Progress, 'vocal' | 'axisRows'>, now: Date): Record<string, AxisRow> | null {
  const release = Date.parse(VOICE2_RELEASE_AT);
  const takes = p.vocal?.takes ?? [];
  const pre = new Set((p.vocal?.passed ?? []).filter((ref) => legacyEligible(ref, takes, release)));
  let rows: Record<string, AxisRow> = {};
  const passes = voiceLegacyPasses(p.vocal, Date.parse(`${PROGRESS_EPOCH}T00:00:00Z`), release);
  if (Object.keys(passes).length) rows = mergeAxisRows(rows, axisStoreRow('voice', { passes })) ?? rows;
  const v1Voice = Object.keys(unionStartsRows(p.axisRows)).some(isVoiceFamily);
  const preBuild = pre.size > 0 || takes.some((t) => Date.parse(t.at) < release) || v1Voice;
  if (preBuild) rows = mergeAxisRows(rows, daysRows('voiceopen', voiceOldRuleOpen(pre).map((r) => `vocal:${r}`), dayNumber(localDay(now)))) ?? rows;
  return Object.keys(rows).length ? rows : null;
}

/** The whole update (pure): the rows merged and the marker set, in one new progress; `p` itself when nothing changes. */
export function withVoiceLegacy(p: Progress, now: Date): Progress {
  if (p.vocal?.legacyAt) return p;
  const rows = voiceLegacyRows(p, now);
  const merged = rows ? normalizeAxisRows(mergeAxisRows(p.axisRows, rows), now.getTime(), Object.keys(rows)) : p.axisRows;
  const changed = rows && JSON.stringify(merged) !== JSON.stringify(p.axisRows);
  if (!p.vocal) return changed ? { ...p, axisRows: merged } : p;
  return { ...p, ...(changed ? { axisRows: merged } : {}), vocal: { ...p.vocal, legacyAt: now.toISOString() } };
}

let RUN: Promise<boolean> | null = null;
/** Runs the update once per app start (every caller awaits the same run). True when it changed the progress. A failure
 *  is logged and leaves the marker unset, so the next start retries. */
export function ensureVoiceLegacy(): Promise<boolean> {
  if (RUN) return RUN;
  RUN = (async () => {
    let changed = false;
    await store.updateProgress((p) => {
      const next = withVoiceLegacy(p, new Date());
      changed = next !== p;
      return next;
    });
    return changed;
  })().catch((e: unknown) => {
    console.error('voice legacy records: not written, retried at the next start', e);
    return false;
  });
  return RUN;
}
