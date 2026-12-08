// Hebrew titles: every Latin run (a key, a chord symbol, a dynamic mark — "C", "D♭", "mf") wrapped in Unicode isolates
// (FSI … PDI), the plain-text form of <bdi>. A leaf module (no imports): the coach phrases and the diagnosis lines read
// it while drills/generate.ts is still loading (an import cycle), so it must never sit behind that module.
export const FSI = '⁨';
export const PDI = '⁩';
export const isoLatin = (he: string): string => he.replace(/[A-Za-z][A-Za-z0-9♭♯#°ø+/]*(?: [A-Za-z0-9♭♯#][A-Za-z0-9♭♯#°ø+/]*)*/g, (m) => `${FSI}${m}${PDI}`);
