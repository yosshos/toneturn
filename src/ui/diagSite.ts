// SPEC-DIAGNOSTIC-FEEDBACK Phase 1a (shadow) at the call sites without a take trace — the level test, Licks, Encore and
// Pieces (§3.1): the take's diagnosis, kept as a DiagTrace (§8). Never throws; nothing it returns changes the take.

import { diagnose, type DiagResult, type DiagSite } from '../engine/diagnose';
import { noteMatcherScope } from '../engine/diagnose/notes';
import type { Drill, PlayedNote, TakeMetrics } from '../engine/drills/types';
import { inputSource } from '../speech/inputSource';
import { diagTraceOf, recordDiagTrace } from '../storage/takeTraces';
import { vyOf } from '../engine/drills/tendency';
import { hiddenHeard } from '../engine/drills/channel';

export function shadowDiag(o: { site: DiagSite; drill: Drill; takeDrill?: Drill; m: TakeMetrics; played: readonly PlayedNote[]; clickBpm: number; timed: boolean; channel?: string; measured?: boolean; frames?: readonly { t: number; hz: number | null }[] }): DiagResult | null {
  try {
    const d = o.drill;
    const src = o.m.src ?? inputSource(d).src;
    const r = diagnose({
      site: o.site,
      drill: d,
      ...(o.takeDrill ? { takeDrill: o.takeDrill } : {}),
      played: o.played,
      verdict: o.m.verdict,
      src,
      clickBpm: o.clickBpm,
      timed: o.timed && !d.untimed && !d.rubatoOnly,
      d4: { channel: o.channel, measuredSection: !!o.measured, hiddenHeard: hiddenHeard(d), briefNamesHands: noteMatcherScope(d.spec) },
      ...(o.frames ? { frames: o.frames } : {}),
    });
    // SPEC-SCALE-SWITCHING §4.2: v6 with the take's drawn line (`vy`) on an item with a draw table
    if (r.wv || r.wvN) void recordDiagTrace(diagTraceOf({ id: d.itemId, fam: d.spec.family, at: new Date().toISOString(), src, site: o.site, vy: vyOf(d.spec) }, r));
    return r;
  } catch {
    return null;
  }
}
