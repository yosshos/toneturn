// What a balance drill WRITES (owner's coordinator 2026-12-22). In a voicing take (goal.dynamics 'voicing') a note's `accent`
// says that it LEADS (the hand that sings, the top note of a chord): the graders and the demo read it. It is not a written
// accent: a wedge on every note reads as accented playing. The page writes what a score writes:
//   • one hand over the other: a dynamic for each staff, the leading one louder (mf over p; mp under a hairpin, which needs
//     room to grow), the hairpin on the leading staff only;
//   • a voice inside one hand's chords: no mark on the notes, one direction at the start (`topDirection`).
// A chord drill that flags the top note of every chord says the same (verdict/topVoice.ts): the direction, no accent signs.
// One rule for every balance step, read by the staff (notation/drillPiece.ts), the loudness row (velBars.ts) and the direction
// over the staff (ui/Drills.tsx). The drill's notes are never changed. Pure.

import type { T2 } from './coachPhrases';
import type { Drill, Dyn, Hand } from './types';
import { topLeads } from '../verdict/topVoice';

export interface LeadMarks {
  /** The dynamic written at the start of each staff (absent: the notes' own marks stand). */
  dyn: Partial<Record<Hand, Dyn>>;
  /** The melody is inside a hand's own chords. */
  top: boolean;
}

/** The written marks of a drill whose flagged notes lead; null for any other drill (its accents are accents). */
export function leadMarks(d: Pick<Drill, 'goal' | 'notes'>): LeadMarks | null {
  if (d.goal?.dynamics !== 'voicing' && !topLeads(d)) return null; // (a drawn line with no goal of its own: no marks)
  // (every note flagged, a walking bass alone: nothing under it to lead over)
  if (d.notes.every((n) => n.accent)) return { dyn: {}, top: false };
  const under = new Set(d.notes.filter((n) => !n.accent).map((n) => `${n.hand}${Math.round(n.beat * 1e4)}`));
  const lead = d.notes.filter((n) => n.accent);
  if (lead.some((n) => under.has(`${n.hand}${Math.round(n.beat * 1e4)}`))) return { dyn: {}, top: true };
  const hands = new Set(lead.map((n) => n.hand));
  if (hands.size !== 1 || (d.goal.dynamics !== 'voicing' && d.notes.some((n) => n.dynMark))) return { dyn: {}, top: false };
  const h = lead[0].hand;
  return { dyn: { [h]: lead.some((n) => n.hair) ? 'mp' : 'mf', [h === 'R' ? 'L' : 'R']: 'p' }, top: false };
}

const TOP: T2 = { en: 'Bring out the top voice', he: 'להבליט את הקול העליון' };
/** The direction over the staff of a drill whose melody is inside a hand's chords. */
export const topDirection = (d: Pick<Drill, 'goal' | 'notes'>): T2 | null => (leadMarks(d)?.top ? TOP : null);
