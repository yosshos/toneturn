// A tune Role's name (SPEC-STANDARDS-LIBRARY v1.8 §13.1): English in every language, each name its own isolate where it is
// shown in Hebrew. One place: the tune page and the daily workout's Repertoire picker (SPEC-WORKOUT-PICKER §3.4).

export const TUNE_ROLE_NAME: Record<string, string> = { comp: 'Comp', improvise: 'Improvise', solo: 'Solo piano' };
// SPEC-IMPROV-FOLD (owner 2026-12-20): the improvisation role is named in Hebrew, אלתור (the other names stay English)
const TUNE_ROLE_HE: Record<string, string> = { improvise: 'אלתור' };
export const tuneRoleName = (r: string, lang: 'en' | 'he' = 'en'): string => (lang === 'he' ? TUNE_ROLE_HE[r] : undefined) ?? TUNE_ROLE_NAME[r] ?? r;
