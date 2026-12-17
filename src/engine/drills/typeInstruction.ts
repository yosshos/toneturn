// SPEC-LH-FOUNDATIONS v0.2, the three-area model, M2 and Q8 (owner 2026-12-18): a from-symbols step (Comping, Solo LH)
// names the voicing type it asks for, and the instruction fades with the level: the exact type per chord (the A / B
// form over each symbol) → the type family only ("rootless") → free choice (any valid voicing). Data only: the per-chord
// A / B tag and the faded instruction wait for their mockup frame (no display is built from this yet). A step's demand
// moves with the mode, never a pass rule.

import { contentTier } from '../contentTier';
import { SUB_AREAS, STEP_SUB } from '../subAreas';
import { classifyVoicing, vchord } from '../voicing';
import { harmonyAt } from './chordSymbols';
import type { Drill } from './types';

type T2 = { en: string; he: string };
export type InstructionMode = 'exact' | 'family' | 'free';

/** Q8's levels per area: exact up to `exactTo`, the family up to `familyTo`, free above. */
export const INSTRUCTION_FADE: Readonly<Record<'comping' | 'solo', { exactTo: number; familyTo: number }>> = {
  comping: { exactTo: 4, familyTo: 6 },
  solo: { exactTo: 5, familyTo: 7 },
};

/** The instruction mode of a step (null: not a Comping or Solo step, or untiered). */
export function instructionMode(stepId: string): InstructionMode | null {
  const sub = STEP_SUB[stepId];
  const area = SUB_AREAS.find((s) => s.id === sub)?.area;
  const fade = area === 'comping' ? INSTRUCTION_FADE.comping : area === 'solo' && sub !== 'reharm' ? INSTRUCTION_FADE.solo : null;
  const tier = contentTier(stepId);
  if (!fade || tier === null) return null;
  return tier <= fade.exactTo ? 'exact' : tier <= fade.familyTo ? 'family' : 'free';
}

/** The instruction text for a mode: the type (exact, with "A / B on each chord" when it alternates), its family, or free. */
export function instructionText(mode: InstructionMode, type: T2, family: T2, alternates: boolean): T2 {
  if (mode === 'free') return { en: 'Any voicing that fits the chord', he: 'כל פריסה שמתאימה לאקורד' };
  if (mode === 'family') return family;
  return alternates ? { en: `${type.en}: A or B as marked on each chord`, he: `${type.he}: A או B כפי שמסומן על כל אקורד` } : type;
}

export type ChordForm = { beat: number; form: 'A' | 'B'; type: 'rootless' | 'two-hand' };
/**
 * The form of each chord group (M2's per-chord A / B data), read from the notes against the chord symbol: rootless A / B
 * from the LH, two-hand A / B from both hands. Only groups that read as one of them; empty when none does.
 */
export function chordFormsOf(d: Drill): ChordForm[] {
  const at = new Map<number, number[]>();
  for (const n of d.notes) at.set(n.beat, [...(at.get(n.beat) ?? []), n.pitch]);
  const lh = new Map<number, number[]>();
  for (const n of d.notes) if (n.hand === 'L') lh.set(n.beat, [...(lh.get(n.beat) ?? []), n.pitch]);
  const out: ChordForm[] = [];
  for (const [beat, all] of [...at].sort((a, b) => a[0] - b[0])) {
    const c = harmonyAt(d.chords, beat);
    if (!c || all.length < 3) continue;
    const ch = vchord(c.root, c.iv);
    const two = classifyVoicing(all, ch).type;
    if (two === 'two-hand-A' || two === 'two-hand-B') {
      out.push({ beat, form: two === 'two-hand-A' ? 'A' : 'B', type: 'two-hand' });
      continue;
    }
    const l = lh.get(beat);
    const one = l && l.length >= 3 ? classifyVoicing(l, ch).type : null;
    if (one === 'rootless-A' || one === 'rootless-B') out.push({ beat, form: one === 'rootless-A' ? 'A' : 'B', type: 'rootless' });
  }
  return out;
}
