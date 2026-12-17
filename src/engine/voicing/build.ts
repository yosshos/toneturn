// The voicing engine's builders (EAR-UNIFY-AUDIT item 2): the shapes classify.ts reads, built from a close voicing.
// Ear items, drills and the classifier share them, so a "drop 2" stimulus is the shape isDrop2 accepts. Pure.

/** Drop 2 / drop 3: the 2nd (3rd) voice from the top of a close voicing an octave down; ascending. */
export function dropVoicing(close: readonly number[], which: 2 | 3): number[] {
  const s = [...close].sort((a, b) => a - b);
  const i = s.length - which;
  return [s[i] - 12, ...s.slice(0, i), ...s.slice(i + 1)].sort((a, b) => a - b);
}
