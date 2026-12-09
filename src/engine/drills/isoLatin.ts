// Hebrew titles: every Latin run (a key, a chord symbol, a dynamic mark — "C", "D♭", "mf") wrapped in Unicode isolates
// (FSI … PDI), the plain-text form of <bdi>. A leaf module (no imports): the coach phrases and the diagnosis lines read
// it while drills/generate.ts is still loading (an import cycle), so it must never sit behind that module.
export const FSI = '⁨';
export const PDI = '⁩';
export const isoLatin = (he: string): string => he.replace(/[A-Za-z][A-Za-z0-9♭♯#°ø+/]*(?: [A-Za-z0-9♭♯#][A-Za-z0-9♭♯#°ø+/]*)*/g, (m) => `${FSI}${m}${PDI}`);

/** A Hebrew meta line ("4/4 · 54 BPM · 3 תיבות"): every "·"-separated part without Hebrew letters (a meter, a
 *  tempo, "54 BPM") is one isolate, so its digits never join a Latin run across the dots and scramble the order; the
 *  Latin runs inside Hebrew parts are isolated as in isoLatin. Render it with <BidiText>. */
export const isoMeta = (he: string): string =>
  he
    .split(' · ')
    .map((p) => (/[֐-׿]/.test(p) ? isoLatin(p) : p.trim() && !p.includes(FSI) ? `${FSI}${p}${PDI}` : p))
    .join(' · ');
