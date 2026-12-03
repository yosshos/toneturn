// SPEC-VOICE-2 §4.3 rule 2 / §6 item 3: the voice course's one-time `legacy` records. At the build's first start on a
// device, every level in the local `vocal.passed` becomes a sticky pass record (`ax:voice:store.passes`,
// `source: 'legacy'`), counted like any pass. Once per device (a localStorage flag, set even when `vocal.passed` is
// empty); the rows are deterministic (`at` = the level's first saved take, else PROGRESS_EPOCH), so a lost flag only
// repeats the same merge. It runs at load (App) and before any voice session-end write (axisWriters.ts awaits it), so a
// level passed in a session after the release is never stamped `legacy` (it needs its warm evidence), and the voice
// course's first write stays the silent seed (§10.1 step 4) with these records already in.

import { voiceLegacyPasses } from '../engine/voicePasses';
import { axisStoreRow, type AxisRow } from '../storage/axisRows';
import { PROGRESS_EPOCH, type Progress } from '../storage/progress';
import { store } from './services';

const FLAG = 'toneturn.voiceLegacy.v1';

/** The legacy rows of `p` (null when `vocal.passed` holds no level with an axis). Pure. */
export function voiceLegacyRows(p: Pick<Progress, 'vocal'>): Record<string, AxisRow> | null {
  const passes = voiceLegacyPasses(p.vocal, Date.parse(`${PROGRESS_EPOCH}T00:00:00Z`));
  return Object.keys(passes).length ? axisStoreRow('voice', { passes }) : null;
}

export function voiceLegacyDue(): boolean {
  try {
    return localStorage.getItem(FLAG) !== '1';
  } catch {
    return false;
  }
}
function markVoiceLegacy(): void {
  try {
    localStorage.setItem(FLAG, '1');
  } catch {
    /* private mode: the same rows merge again next time */
  }
}

let RUN: Promise<Progress | null> | null = null;
/** Records the legacy rows once (a no-op after the flag); every caller awaits the same run. Returns the progress after a
 *  write that changed something, else null. */
export function ensureVoiceLegacy(): Promise<Progress | null> {
  if (RUN) return RUN;
  if (!voiceLegacyDue()) return Promise.resolve(null);
  RUN = (async () => {
    const p = await store.loadProgress();
    const rows = voiceLegacyRows(p);
    const next = rows ? await store.recordAxisRows(rows) : null;
    markVoiceLegacy();
    return next;
  })().catch(() => null);
  return RUN;
}
