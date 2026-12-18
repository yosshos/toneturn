// "Show left-hand notes" (owner rule 2026-12-18, corrected): in a step played from chord symbols the right hand (a melody,
// a pattern) is always on the staff; the switch shows or hides the LEFT-hand notes only. A take with the left-hand notes
// shown is not void and not lost: the left hand counts for Harmony, as a take of the Harmony item of that voicing in that
// key at that tempo (the same writers a Harmony take uses: applyDrillTake, drillEvents, the host's take path). It gives no
// credit to the from-symbols item (no pass, comfort, rank, Path tick or key-freshness for it); hidden, the take counts for
// it as before. Pure; the one place the rule is decided.

import type { Drill, TakeMetrics } from './types';
import type { Mode } from '../presentationMode';
import { HARMONY_STEPS, isFreeRole, isFromSymbols, voicingClassOf } from './symbolsView';
import { cachedDrill, families, levelKeys } from './plan';
import { STEP_SUB, SUB_AREA } from '../subAreas';
import { stepOfDrill } from './symbolsView';
import type { LevelDef } from './generate';
import { isoLatin } from './isoLatin';
import type { DrillSettings } from './types';

type L = { en: string; he: string };

/** The left hand has notes to show or hide (a right-hand-only pattern has none: no switch, nothing to count for Harmony). */
export const hasLeftHand = (d: Drill): boolean => d.notes.some((n) => n.hand === 'L');

/** The notes the staff keeps while the left-hand notes are hidden: the right hand's. */
export const rightHandNotes = (d: Drill): Drill['notes'] => d.notes.filter((n) => n.hand !== 'L');

/**
 * Does a take of `d` count for Harmony instead of for `d`? The step is played from chord symbols in a free role (the
 * voicing is the player's), it has a left hand, and the left-hand notes were visible at some moment of the take (the
 * count-in included) — by default, until the voicing's Harmony step is clean, or by the learner's choice. A written role
 * is not asked: its notes are the step itself (they stay shown, and are graded as written). SPEC-PRESENTATION-MODES §5.2:
 * the bridge reads the take's mode — notes seen at any moment make it a staff take.
 */
export const notesToHarmony = (d: Drill, mode: Mode): boolean => mode === 'staff' && isFromSymbols(d) && isFreeRole(d) && hasLeftHand(d);

/**
 * THE one lookup of the Harmony item a with-notes take counts for, from the voicing engine's type of the step's model
 * (voicingClassOf) and the step catalogue (HARMONY_STEPS: the written Harmony step of each voicing class, its first):
 * the item of that step in the take's key, preferring the spec the left hand plays. To be switched to the prerequisite
 * map (NEEDS: SPEC-LH-FOUNDATIONS v0.2, a parallel branch) when it merges — only this function changes.
 * Null when the step's voicing has no Harmony step, or the Harmony step has no item in that key.
 */
export function harmonyItemOf(d: Drill, order: DrillSettings['keyOrder']): { drill: Drill; step: string; title: L } | null {
  const cls = voicingClassOf(d);
  const step = cls ? HARMONY_STEPS[cls]?.[0] : undefined;
  if (!step) return null;
  const level: LevelDef | undefined = families('piano').flatMap((f) => f.levels).find((l) => l.id === step);
  if (!level || !levelKeys(level, order).includes(d.spec.key)) return null;
  const spec = level.specs.find((s) => String(s.hands ?? '').includes('L')) ?? level.specs[0];
  return { drill: cachedDrill({ ...spec, key: d.spec.key }), step, title: level.title };
}

/** The with-notes result line: what the take counted for, and how to count it for the step itself (one short line). */
export function notesLine(d: Drill, to: { title: L } | null): L {
  const sub = SUB_AREA[STEP_SUB[stepOfDrill(d) ?? ''] ?? 'comping'];
  const own = sub?.id === 'comping' ? { en: 'Comping', he: 'ליווי' } : { en: 'Solo piano', he: 'פסנתר סולו' };
  return to
    ? { en: `Left hand with notes: counted for Harmony (${to.title.en}). Hide the notes to count it for ${own.en}.`, he: `יד שמאל עם תווים: נחשב להרמוניה (${isoLatin(to.title.he)}). מסתירים את התווים כדי שייחשב ל${own.he}.` }
    : { en: `Left hand with notes: practice only. Hide the notes to count it for ${own.en}.`, he: `יד שמאל עם תווים: תרגול בלבד. מסתירים את התווים כדי שייחשב ל${own.he}.` };
}

/** The take as the writers see it: stamped (the metrics themselves are the take's, graded as played). */
export const stampNotes = (m: TakeMetrics): TakeMetrics => ({ ...m, notesShown: true });
