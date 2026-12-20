// A tune Role's name (SPEC-STANDARDS-LIBRARY v1.8 §13.1): English in every language, each name its own isolate where it is
// shown in Hebrew. One place: the tune page and the daily workout's Repertoire picker (SPEC-WORKOUT-PICKER §3.4).

export const TUNE_ROLE_NAME: Record<string, string> = { comp: 'Comp', improvise: 'Improvise', solo: 'Solo piano' };
export const tuneRoleName = (r: string): string => TUNE_ROLE_NAME[r] ?? r;
