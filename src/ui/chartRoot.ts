// The first chord root of a chart's text (its own module: App reads it without loading the Charts screen).
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The pitch class of the first chord letter in a chart's text, or null. */
export function firstRootPc(text: string): number | null {
  const m = /(?:^|[\s|])([A-G])([#♯b♭]?)/.exec(text);
  if (!m) return null;
  return (PC[m[1]] + (m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0) + 12) % 12;
}
