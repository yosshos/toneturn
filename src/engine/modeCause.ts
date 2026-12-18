// SPEC-PRESENTATION-MODES §4.1 (PM6) with the owner decisions of 2026-12-17 (evening, item 3): after a miss, one line that
// names what the learner actually missed, when the same item came out clean in another mode in the window — this
// session or the two before it (sessions, not days: a gap of COLD_GAP_H hours or more starts a new one). The line sits
// under the take's verdict (mockup choice 10); it never replaces the measured-vs-target line (never a bare not-yet).
// "The reading slowed you" is said plainly only when the measured Reading level is below the item's level; with no
// Reading level it says "likely"; with Reading at or above the item it is not blamed. Pure.

import { COLD_GAP_H } from './measureSession';
import type { Mode, ModeLogEntry } from './presentationMode';

type T2 = { en: string; he: string };
export type CauseArea = 'reading' | 'harmony' | 'byear' | null;
export interface ModeCause {
  /** The kind of pair (the cause catalogue of the mockup). */
  kind: 'reading' | 'reading-likely' | 'name' | 'ear' | 'diagram';
  line: T2;
  /** The area the line names (its tag), or none (the diagram's novelty blames no area). */
  area: CauseArea;
}

/** The window: the newest session of the ring and the two before it. */
export const ISO_SESSIONS = 3;

/** The ring's entries inside the window (newest last), sessions split at gaps of COLD_GAP_H. */
export function causeWindow(log: readonly ModeLogEntry[] | undefined, now: string): ModeLogEntry[] {
  const es = [...(log ?? [])].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const gapMs = COLD_GAP_H * 3600_000;
  let sessions = 1;
  let prev = Date.parse(now);
  const out: ModeLogEntry[] = [];
  for (let i = es.length - 1; i >= 0; i--) {
    const t = Date.parse(es[i].at);
    if (prev - t >= gapMs) sessions++;
    if (sessions > ISO_SESSIONS) break;
    out.unshift(es[i]);
    prev = t;
  }
  return out;
}

const FROM: Record<Mode, T2> = {
  staff: { en: 'from the staff', he: 'מהתווים' },
  symbol: { en: 'from the chord name', he: 'משם האקורד' },
  diagram: { en: 'from the keyboard', he: 'מהמקלדת' },
  ear: { en: 'by ear', he: 'בשמיעה' },
  memory: { en: 'from memory', he: 'מהזיכרון' },
};

/**
 * The cause line of a miss in `mode` (the take just played; its own entry is not in `log` yet, or is ignored as the
 * newest), or null. `reading` = the measured Reading level (null: not measured); `level` = the item's level.
 */
export function modeCause(o: { mode: Mode; log: readonly ModeLogEntry[] | undefined; now: string; reading: number | null; level: number; sub?: string }): ModeCause | null {
  const win = causeWindow(o.log, o.now).filter((e) => e.at < o.now && (!o.sub || !e.s || e.s === o.sub));
  const clean = (ms: readonly Mode[]): Mode | null => {
    for (let i = win.length - 1; i >= 0; i--) if (win[i].ok && ms.includes(win[i].m)) return win[i].m;
    return null;
  };
  if (o.mode === 'staff') {
    const other = clean(['diagram', 'symbol', 'ear']);
    if (!other) return null;
    if (o.reading !== null && o.reading >= o.level) return null;
    const from = FROM[other];
    return o.reading === null
      ? { kind: 'reading-likely', area: 'reading', line: { en: `Clean ${from.en} earlier: likely the reading slowed you.`, he: `נקי ${from.he} קודם: כנראה הקריאה היא שהאטה.` } }
      : { kind: 'reading', area: 'reading', line: { en: `Clean ${from.en} earlier: the notes are known, the reading slowed you.`, he: `נקי ${from.he} קודם: הצלילים ידועים, הקריאה היא שהאטה.` } };
  }
  if (o.mode === 'symbol') {
    const other = clean(['staff', 'diagram']);
    if (!other) return null;
    return { kind: 'name', area: 'harmony', line: { en: `You play it ${FROM[other].en}; from the name it is still new.`, he: `${FROM[other].he} זה יוצא; מהשם זה עוד חדש.` } };
  }
  if (o.mode === 'ear') {
    if (!clean(['staff', 'symbol', 'diagram', 'memory'])) return null;
    return { kind: 'ear', area: 'byear', line: { en: 'You know it; hearing it is the next step.', he: 'את זה כבר יודעים; לשמוע את זה הוא הצעד הבא.' } };
  }
  if (o.mode === 'diagram') {
    if (!clean(['staff'])) return null;
    return { kind: 'diagram', area: null, line: { en: 'The keyboard picture is new; the staff works for you.', he: 'תמונת המקלדת חדשה; התווים עובדים בשבילך.' } };
  }
  return null;
}
