// The intake questionnaire's saved draft (resume after Back / reload). Its own small module so Today can ask
// "how far did the questionnaire get?" without loading the questionnaire screen (code split, src/ui/lazyScreens.ts).
import type { Intake as IntakeT } from '../engine/intake';
import type { DomainId } from '../engine/rating';
import type { VoiceRange } from '../engine/vocal';

// SPEC-COURSE-ENTRY D7: no 'plays', 'goal' or 'leave' step (a course's instrument, goal, packs and modes are set inside it).
export type Step = 'hello' | 'music' | 'singing' | 'theory' | 'reading' | 'naming' | 'rank' | 'motivation' | 'minutes' | 'range' | 'plan';
export const STEPS: Step[] = ['hello', 'music', 'singing', 'theory', 'reading', 'naming', 'rank', 'motivation', 'minutes', 'range', 'plan'];

export const DRAFT_KEY = 'toneturn.intake.draft.v1';
export type Draft = { step: Step; a: Partial<IntakeT>; naming: 'solfege' | 'letter' | 'auto'; ranked: DomainId[]; mixed: boolean; range: VoiceRange | null; savedAt: number };
export function loadDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Draft | null;
    return d && Date.now() - d.savedAt < 7 * 24 * 3600 * 1000 ? d : null;
  } catch {
    return null;
  }
}
export function intakeDraftProgress(): { done: number; all: number } | null {
  const d = loadDraft();
  if (!d || !STEPS.includes(d.step)) return null;
  const done = STEPS.indexOf(d.step);
  return done > 0 && d.step !== 'plan' ? { done: done - 1, all: STEPS.length - 2 } : null;
}
