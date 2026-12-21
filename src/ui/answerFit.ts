// One text-fit rule for the answer buttons (owner 2026-12-08, text fits buttons): a label breaks at a space, never inside a
// hyphenated word ("half-" / "diminished"), and a pad with a long label is a two-column pad, not four 75 px columns that
// clip it ("(augmented"). Pure.

/** A hyphen between two letters becomes a non-breaking hyphen (U+2011), so a word is never split across two lines. */
export const noHyphenBreak = (s: string): string => s.replace(/(?<=\p{L})-(?=\p{L})/gu, '‑');

/** The visible length of a label (bidi isolate marks and the like do not count). */
const visible = (s: string): number => s.replace(/[⁦-⁩‎‏]/g, '').length;

/** Longest label (in characters) a 4-per-row pad holds on a 390 px phone. */
export const LONG_LABEL = 9;

/** The pad's grid: more than four choices with a long label go two to a row. */
export const longPad = (labels: readonly string[]): boolean => labels.length > 4 && labels.some((x) => visible(x) > LONG_LABEL);

/** The answer pad's columns (the kit's AnswerGrid): three answers in one row, seven in rows of four, else two to a row. */
export const tileCols = (n: number): 2 | 3 | 4 => (n === 3 ? 3 : n === 7 ? 4 : 2);
