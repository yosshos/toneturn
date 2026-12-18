// A composer's name in rows (the library, the étude lists): one rule.

/** "Anonymous (Notebook for Anna Magdalena Bach)" → "Anonymous"; the page keeps the full name. */
export function shortName(name: string): string {
  return name.replace(/\s*\(.*\)\s*$/, '');
}
/** The surname for rows, the strip and chips: "Johann Sebastian Bach" → "Bach", "יוהאן סבסטיאן באך" → "באך". */
export const surname = (name: string): string => shortName(name).split(/\s+/).pop() ?? name;
