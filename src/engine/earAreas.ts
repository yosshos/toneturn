// The one Ear area map (owner 2026-12-18, EAR-UNIFY-AUDIT item 3): the seven areas of the course's radar, each with the
// rating skills that count in it, its name and its line. Levels, promotion rounds, the placed tier, the skill map, the
// daily plan and the progress charts all read this table (areaMap EAR_AXIS_SKILLS, earLevel EAR_AREAS, earPlacedTier
// EAR_AXES and snapshot EAR_AREAS are views of it). A topic level's area is its skill's area, except where EAR_TIER
// places a level by its content (pinned in tests/ear/earTopicConformance.test.ts).
//
// Stored ids are never rewritten (never-lose-progress): the six-area ids written before 2026-12-18 read through
// EAR_AREA_ALIAS (`melody` → pitch, `theory` → reading); a stored trial reads in its exercise's current area. Pure, a leaf.

export const EAR_AREA_IDS = ['pitch', 'harmony', 'rhythm', 'memory', 'reading', 'expression', 'improv'] as const;
export type EarArea = (typeof EAR_AREA_IDS)[number];

export interface EarAreaDef {
  id: EarArea;
  /** The rating skills that count in the area (each skill in exactly one area). */
  skills: readonly string[];
  name: { en: string; he: string };
  /** The area's line on the skill map. */
  def: { en: string; he: string };
  /** Opens later (improvisation). */
  gated?: boolean;
}

const t = (en: string, he: string) => ({ en, he });
export const EAR_AREA_DEFS: readonly EarAreaDef[] = [
  { id: 'pitch', skills: ['degrees', 'intervals', 'pitch', 'absolute'], name: t('Ear', 'שמיעה'), def: t('Degrees, intervals and pitch', 'דרגות, מרווחים וגובה צליל') },
  { id: 'harmony', skills: ['chords', 'cadences', 'modes'], name: t('Harmony', 'הרמוניה'), def: t('Chord qualities, inversions, cadences, progressions, modes', 'סוגי אקורדים, היפוכים, קדנצות, מהלכים, מודוסים') },
  { id: 'rhythm', skills: ['rhythm-dictation', 'rhythm-reading', 'timing', 'tempo', 'meter'], name: t('Rhythm', 'קצב'), def: t('Rhythm dictation and reading, tempo and meter', 'הכתבה וקריאה קצבית, טמפו ומשקל') },
  { id: 'memory', skills: ['sequences', 'rhythm', 'form'], name: t('Memory', 'זיכרון'), def: t('Melodic and rhythmic memory, form', 'זיכרון מלודי וקצבי, צורה') },
  { id: 'reading', skills: ['notes', 'theory', 'sight', 'dictation'], name: t('Reading', 'קריאה'), def: t('Notes on the staff, sight-singing, dictation and written theory', 'תווים על החמשה, שירה מהדף, הכתבה ותיאוריה כתובה') },
  { id: 'expression', skills: ['transpose', 'expression'], name: t('Expression', 'ביטוי'), def: t('Transposing and expression', 'טרנספוזיציה והבעה') },
  { id: 'improv', skills: ['improv'], name: t('Improvisation', 'אלתור'), def: t('Answering and improvising over changes', 'לענות ולאלתר על מהלכי אקורדים'), gated: true },
];

/** The Ear area of a rating skill; undefined for a skill of no Ear area (timbre, sung skills, instrument skills). */
export function earAreaOfSkill(skill: string): EarArea | undefined {
  return EAR_AREA_DEFS.find((a) => a.skills.includes(skill))?.id;
}

/** Area ids written before the seven-area map (2026-12-18) → the area they read as. Never rewritten in storage. */
export const EAR_AREA_ALIAS: Readonly<Record<string, EarArea>> = { melody: 'pitch', theory: 'reading' };

/** A stored Ear area id read in the current map (an alias, or the id itself); null for an id the map does not know. */
export function earAreaRead(stored: string): EarArea | null {
  if ((EAR_AREA_IDS as readonly string[]).includes(stored)) return stored as EarArea;
  return EAR_AREA_ALIAS[stored] ?? null;
}
/** A per-area map as stored (old ids included) read in the current map: the area's own key wins over an old one. */
export function earAreaMapRead<T>(m: Partial<Record<string, T>> | undefined): Partial<Record<string, T>> {
  const out: Partial<Record<string, T>> = {};
  for (const [k, v] of Object.entries(m ?? {})) {
    const a = earAreaRead(k);
    if (!a || v === undefined) continue;
    if (a === k || out[a] === undefined) out[a] = v;
  }
  return out;
}
/** The stored ids that read as an area (the area itself first, then its old ids). */
export function earAreaStoredIds(area: string): string[] {
  return [area, ...Object.entries(EAR_AREA_ALIAS).filter(([, a]) => a === area).map(([k]) => k)];
}
