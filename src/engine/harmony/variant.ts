// The HarmonicVariant ladder (SPEC-CHART-PLAYER §2): richer versions of a tune's changes for improvisation and comping.
// Pure. Chunk 1 holds the types and the base step; the ladder steps land with chunk 4.

type Bi = { en: string; he: string };

/** The ladder's steps, V0 (the verified skeleton) … V8 (the Coltrane cycle). */
export type VariantStep = 'V0' | 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7' | 'V8';
export const VARIANT_STEPS: VariantStep[] = ['V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8'];

/** What a chart view shows of the chosen variant (§2.6). `changed`: bar indexes altered from the base. */
export interface VariantTag {
  source: 'ladder' | 'reharm';
  step?: VariantStep;
  label: Bi;
  changed: number[];
}

/** The variant a chart piece is built with (§2.7): a ladder step, or one reharm take's chart text (SPEC-REHARM's). */
export type VariantInput = { kind: 'ladder'; step: VariantStep; seed?: number } | { kind: 'reharm'; text: string; changed: number[]; label: Bi; take: string };

/** The base label: "Changes: base" (§2.6). */
export const BASE_LABEL: Bi = { en: 'base', he: 'בסיס' };

/** The chart text of a take's variant, in the record's own key, with the bars it altered and the device per bar. */
export interface VariantText {
  text: string;
  devs: Record<number, string>;
  tag: VariantTag;
}

/**
 * The variant's chart text (§2.7): a reharm take's text as given (never checked here: SPEC-REHARM owns its rules; the
 * ladder never stacks on it), or the ladder step applied to the base.
 */
export function variantText(base: string, v: VariantInput, _ctx: { home: { key: number; minor?: boolean }; meter: number }): VariantText {
  if (v.kind === 'reharm') {
    const devs: Record<number, string> = {};
    for (const b of v.changed) devs[b] = 'reharm';
    return { text: v.text, devs, tag: { source: 'reharm', label: v.label, changed: [...v.changed] } };
  }
  return { text: base, devs: {}, tag: { source: 'ladder', step: 'V0', label: BASE_LABEL, changed: [] } };
}
