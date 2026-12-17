// SPEC-LH-FOUNDATIONS v0.2 §7 / §14.2 (owner decision 2026-12-18): a Comping or Solo step waits for the Harmony steps
// that teach what it uses (the generated NEEDS table). These are musical edges of the one prerequisite graph: every
// selector (canOffer, the coach, the daily workout) and every browse surface (closedBy, needs.ts) reads them here. An
// edge is met by any clean take of the Harmony step (an advanced player is never held back) or by its level closing.
// Only the Harmony prerequisites close a step: a Solo pattern's LH-alone step ('pattern:' features) stays an offer.
// Pure data (needs.gen.ts has no imports), so graph.ts stays free of the catalogue.

import type { PrereqEdge } from './graph';
import { NEEDS } from '../needs.gen';

const tech = (id: string) => `tech:${id}`;
const hard = (x: { feature: string; strength?: 'hard' | 'soft' }) => !x.feature.startsWith('pattern:') && x.strength !== 'soft';

/** The Harmony steps a step waits for (hard rows), in table order, each once (no 'pattern:' feature, no soft row). */
export function harmonyNeedsOf(stepId: string): string[] {
  const out: string[] = [];
  for (const x of NEEDS[stepId] ?? []) if (hard(x) && x.step !== stepId && !out.includes(x.step)) out.push(x.step);
  return out;
}

/** The soft links of a step (SPEC-HARMONY-ORDER §5: a colour's scale), each once: shown and ranked, never a filter. */
export function softNeedsOf(stepId: string): string[] {
  const out: string[] = [];
  for (const x of NEEDS[stepId] ?? []) if (x.strength === 'soft' && x.step !== stepId && !out.includes(x.step)) out.push(x.step);
  return out;
}

export function needsEdges(): PrereqEdge[] {
  const out: PrereqEdge[] = [];
  for (const to of Object.keys(NEEDS)) {
    for (const from of harmonyNeedsOf(to)) {
      const what = (NEEDS[to] ?? []).filter((x) => x.step === from && hard(x)).map((x) => x.feature).join(', ');
      out.push({ to: tech(to), from: [{ node: tech(from) }], kind: 'explicit', class: 'musical', source: 'needs', reason: `taught in Harmony first (${what})` });
    }
    for (const from of softNeedsOf(to)) {
      const what = (NEEDS[to] ?? []).filter((x) => x.step === from && x.strength === 'soft').map((x) => x.feature).join(', ');
      out.push({ to: tech(to), from: [{ node: tech(from) }], kind: 'explicit', class: 'musical', source: 'needs', strength: 'soft', reason: `its scale, offered with it (${what})` });
    }
  }
  return out;
}
