// Theory help from the drills (AUDIT-THEORY-HELP-2026-12-01 §3, owner OK 2026-12-01). Pure data:
//  - CONCEPT_LESSON: conceptId → the lesson that teaches it (a whole lesson, or one step of it: `step`, in its In-depth
//    part when `deep`), its title for the "About:" link and a glossary term for the sheet's one-liner. The ids of
//    SPEC-PROGRESS-MODEL §3A.6 (note-values, time-signatures, note-reading) are used where that spec defines them, so
//    Ear, Theory and the instruments share them.
//  - DRILL_CONCEPT: technique level id → conceptId, for every theory-heavy level whose family lesson is off-topic.
//  - UNITS: the same levels as "tech:<level>" → lesson (spread last into UNIT_LESSON, so a level never falls back to an
//    off-topic family lesson — e.g. voicings-10, the tritone sub, no longer opens vl-triads), plus the one topic level
//    with a lesson of its own (reharm-spot 5 → jazz-deceptive).
import type { Bi } from './miniTypes';

export interface ConceptDef {
  title: Bi;
  /** The lesson (MINI_LESSONS id). */
  lesson: string;
  /** Open on this step (0-based) of the lesson, in its In-depth part when `deep`. */
  step?: number;
  deep?: boolean;
  /** The glossary term (glossary.ts id) for the sheet's one-liner. */
  term?: string;
}

const c = (en: string, he: string, lesson: string, extra: Omit<ConceptDef, 'title' | 'lesson'> = {}): ConceptDef => ({ title: { en, he }, lesson, ...extra });

export const CONCEPT_LESSON: Record<string, ConceptDef> = {
  // SPEC-PROGRESS-MODEL §3A.6 concept ids
  'note-values': c('Note values', 'ערכי תווים', 'note-values', { term: 'note-value' }),
  'time-signatures': c('Time signatures', 'משקלים', 'meter', { term: 'time-signature' }),
  'note-reading': c('Reading notes', 'קריאת תווים', 'note-reading', { term: 'staff' }),
  // the eight concepts with a new lesson (mini/theoryHelp.ts)
  'tritone-sub': c('Tritone substitution', 'תחליף טריטון', 'tritone-sub', { term: 'tritone-sub' }),
  'minor-ii-v': c('The minor ii–V–i', 'ii–V–i מינורי', 'minor-ii-v', { term: 'minor-ii-v' }),
  'altered-dominant': c('The altered dominant', 'הדומיננטה האלטרד', 'altered-dominant', { term: 'altered' }),
  'melodic-minor-modes': c('Melodic-minor modes', 'המודוסים של מינור מלודי', 'mm-modes', { term: 'melodic-minor' }),
  'mm-dorian-b2': c('Dorian ♭2', 'דורי ♭2', 'mm-modes', { deep: true, step: 2, term: 'melodic-minor' }),
  'mm-lydian-aug': c('Lydian augmented', 'לידי מוגדל', 'mm-modes', { deep: true, step: 3, term: 'melodic-minor' }),
  'mm-lydian-dom': c('Lydian dominant', 'לידי דומיננטי', 'mm-modes', { deep: true, step: 4, term: 'lydian-dominant' }),
  'mm-mixo-b6': c('Mixolydian ♭6', 'מיקסולידי ♭6', 'mm-modes', { deep: true, step: 5, term: 'melodic-minor' }),
  'mm-locrian-n2': c('Locrian ♮2', 'לוקרי ♮2', 'mm-modes', { deep: true, step: 6, term: 'melodic-minor' }),
  'harmonic-minor-modes': c('Harmonic-minor modes', 'המודוסים של מינור הרמוני', 'hm-modes', { term: 'harmonic-minor' }),
  'hm-locrian-n6': c('Locrian ♮6', 'לוקרי ♮6', 'hm-modes', { deep: true, step: 2, term: 'harmonic-minor' }),
  'hm-ionian-s5': c('Ionian ♯5', 'יוני ♯5', 'hm-modes', { deep: true, step: 3, term: 'harmonic-minor' }),
  'hm-dorian-s4': c('Dorian ♯4', 'דורי ♯4', 'hm-modes', { deep: true, step: 4, term: 'harmonic-minor' }),
  'hm-phrygian-dom': c('Phrygian dominant', 'פריגי דומיננטי', 'hm-modes', { deep: true, step: 5, term: 'harmonic-minor' }),
  'hm-lydian-s2': c('Lydian ♯2', 'לידי ♯2', 'hm-modes', { deep: true, step: 6, term: 'harmonic-minor' }),
  'hm-altered-bb7': c('Altered ♭♭7', 'אלטרד ♭♭7', 'hm-modes', { deep: true, step: 7, term: 'diminished' }),
  'locked-hands': c('Locked hands and four-way close', 'ידיים נעולות וארבעה קולות צמודים', 'locked-hands', { term: 'four-way-close' }),
  'kenny-barron': c('The Kenny Barron voicing', 'הקול של קני בארון', 'kenny-barron', { term: 'voicing' }),
  'neapolitan-aug6': c('Neapolitan and augmented sixths', 'הנפוליטני והסקסטות המוגדלות', 'neapolitan-aug6', { term: 'neapolitan' }),
  // the concepts an existing lesson already teaches (the audit's 14)
  'symmetric-scales': c('Whole-tone and diminished scales', 'סולם טונים שלמים וסולם מוקטן', 'messiaen-modes', { term: 'diminished' }),
  rootless: c('Rootless voicings', 'פריסות בלי שורש', 'upper-rootless', { term: 'rootless' }),
  'drop-voicings': c('Drop 2 and drop 3', 'דרופ 2 ודרופ 3', 'vl-drop', { term: 'drop-2' }),
  quartal: c('Quartal voicings and So What', 'פריסות קוורטליות ו־So What', 'planing', { step: 3, term: 'quartal' }),
  'comping-rhythms': c('Comping rhythms', 'מקצבי ליווי', 'comping', { term: 'charleston' }),
  'upper-structures': c('Upper-structure triads', 'מבנים עליונים', 'upper-rootless', { step: 3, term: 'upper-structure' }),
  'coltrane-changes': c('Coltrane changes', 'החילופים של קולטריין', 'ctx-coltrane'),
  'backdoor-chains': c('Backdoor and chains', 'הדלת האחורית ושרשראות', 'jazz-chains', { term: 'backdoor' }),
  'plagal-deceptive': c('Plagal and deceptive cadences', 'קדנצה פלגאלית ומטעה', 'harmony-more', { term: 'deceptive-cadence' }),
  'jazz-deceptive': c('Jazz deceptive resolutions', 'הטעיות בג׳אז', 'jazz-deceptive', { term: 'deceptive-cadence' }),
  'diatonic-harmony': c('Harmonizing a scale', 'הרמוניזציה של סולם', 'scale-harm', { term: 'triad' }),
  'guide-tone-lines': c('Guide-tone lines', 'קווי צלילים מנחים', 'vl-guide', { term: 'guide-tones' }),
  stride: c('Stride', 'סטרייד', 'style-nola'),
  'walking-bass': c('Walking bass', 'בס מהלך', 'walk-approach', { term: 'walking-bass' }),
  'bebop-scales': c('Bebop scales', 'סולמות ביבופ', 'chromatic-added', { deep: true }),
  // nearby concepts that also had an off-topic fallback
  modes: c('Modes', 'מודוסים', 'mode-colours', { term: 'mode' }),
  'minor-scales': c('Minor scales', 'סולמות מינור', 'scales-mm', { term: 'harmonic-minor' }),
  'six-dim-scale': c('The 6th-diminished scale', 'סולם הסקסטה־מוקטן', 'bh-scale', { term: 'barry-harris' }),
  'bh-brothers': c('Brother dominants', 'דומיננטות אחיות', 'bh-brothers', { term: 'barry-harris' }),
  'bh-block': c('Block chords', 'אקורדי בלוק', 'bh-block', { term: 'barry-harris' }),
  'bh-keys': c('One diminished, four keys', 'מוקטן אחד, ארבעה סולמות', 'bh-keys', { term: 'diminished' }),
  'bh-borrow': c('Borrowing', 'השאלה', 'bh-borrow', { term: 'barry-harris' }),
  'bh-four-dim': c('The four diminished scales', 'ארבעת הסולמות המוקטנים', 'bh-four-dim', { term: 'barry-harris' }),
  'bh-six-over': c('Which 6 chord over it?', 'איזה אקורד שש מעליו?', 'bh-six-over', { term: 'barry-harris' }),
  // zoom-out A: the new piano levels (mini/pianoLevels.ts)
  'minor-pentatonic': c('The minor pentatonic', 'הפנטטוני המינורי', 'minor-pentatonic', { term: 'pentatonic' }),
  'digital-patterns': c('Digital patterns: 1-2-3-5', 'תבניות דיגיטליות: 1-2-3-5', 'digital-patterns'),
  'jazz-waltz': c('Jazz waltz comping', 'ליווי ואלס ג׳אז', 'jazz-waltz', { term: 'time-signature' }),
};

const range = (prefix: string, from: number, to: number): string[] => Array.from({ length: to - from + 1 }, (_, i) => `${prefix}-${from + i}`);
const pick = (prefix: string, ns: number[]): string[] => ns.map((n) => `${prefix}-${n}`);

/** conceptId → the technique levels whose idea it is (AUDIT-THEORY-HELP gap table, by each level's title). */
const LEVELS_OF: Record<string, string[]> = {
  'tritone-sub': ['voicings-10', 'k-reharm-4', 'g-jazz-11', ...pick('k-cadlib', [3, 4, 8, 12, 15, 18, 21]), 'k-keys-11', 'g-keys-11', 'b-keys-11', 'k-tune-7', 'g-tune-7', 'b-tune-5', ...pick('g-cadlib', [2, 5, 8, 10]), ...pick('b-cadlib', [2, 5])],
  'minor-ii-v': ['k-reharm-2', 'k-reharm-15', 'k-bebop-2', 'g-bebop-7', 'b-bebop-4', 'b-impro-10'],
  'altered-dominant': ['k-reharm-1', 'k-mmhm-6', 'b-chord-13', 'k-bebop-3', 'k-phrase-6', 'g-phrase-6', 'b-phrase-6', 'b-impro-17', 'k-theory-3'],
  'melodic-minor-modes': ['k-mmhm-13', 'k-mmhm-14', 'k-mmhm-17', 'k-mmhm-19', 'k-mmhm-25', 'g-scales-19', 'b-scale-14'],
  'mm-dorian-b2': ['k-mmhm-1'],
  'mm-lydian-aug': ['k-mmhm-2'],
  'mm-lydian-dom': ['k-mmhm-3'],
  'mm-mixo-b6': ['k-mmhm-4'],
  'mm-locrian-n2': ['k-mmhm-5'],
  'harmonic-minor-modes': ['k-mmhm-15', 'k-mmhm-16', 'k-mmhm-18', 'k-mmhm-20', 'k-mmhm-26', 'g-scales-20', 'b-scale-15'],
  'hm-locrian-n6': ['k-mmhm-7'],
  'hm-ionian-s5': ['k-mmhm-8'],
  'hm-dorian-s4': ['k-mmhm-9'],
  'hm-phrygian-dom': ['k-mmhm-10'],
  'hm-lydian-s2': ['k-mmhm-11'],
  'hm-altered-bb7': ['k-mmhm-12'],
  'symmetric-scales': [...range('k-mmhm', 21, 24), 'g-scales-21', 'b-scale-9', 'b-scale-13'],
  rootless: ['voicings-13', 'k-cadlib-6', 'k-cadlib-9', 'k-tune-4', 'g-tune-4', 'g-cadlib-9', 'k-sharm-62'],
  'drop-voicings': ['voicings-9', 'voicings-15', 'k-cadlib-10', 'k-cadlib-14', 'k-cadlib-16', 'g-jazz-2', 'g-jazz-3', 'g-jazz-4', 'k-harm-4', 'k-harm-5', 'k-tune-5', 'g-tune-5', ...pick('g-cadlib', [4, 6, 7]), 'k-sharm-55', 'k-sharm-56', 'g-harm-17'],
  quartal: ['voicings-7', 'voicings-8', 'k-cadlib-23', 'k-cadlib-24', 'k-tex-12', 'k-sharm-59', 'k-sharm-60'],
  'comping-rhythms': ['voicings-11', 'voicings-14', 'g-jazz-8', 'g-jblues-4', 'k-souljazz-1', 'g-soul-1', 'd-jazz-4', 'd-jazz-5'],
  'upper-structures': ['jazz-4', 'voicings-16', 'k-reharm-8', 'k-theory-2', 'b-impro-18'],
  'coltrane-changes': ['voicings-12', 'jazz-9'],
  'backdoor-chains': ['k-reharm-6'],
  'locked-hands': ['jazz-8', 'k-cadlib-17', 'k-cadlib-22', 'k-harm-3'],
  'kenny-barron': ['k-cadlib-25', 'k-cadlib-26'],
  'neapolitan-aug6': ['cadences-5'],
  'plagal-deceptive': ['cadences-6', 'cadences-7'],
  'diatonic-harmony': [...range('k-sharm', 3, 18), ...range('k-sharm', 43, 54), ...pick('k-sharm', [57, 58, 61, 63, 64]), ...range('g-harm', 2, 9), ...range('g-harm', 14, 16), ...range('b-chord', 15, 18)],
  'guide-tone-lines': ['g-impro-4', 'g-jazz-5', 'g-jazz-9'],
  stride: [...range('accomp', 11, 18), 'k-cadlib-11', 'k-cadlib-19'],
  'walking-bass': ['accomp-8', 'k-cadlib-7', 'k-cadlib-13'],
  'bebop-scales': ['scales-34', 'k-modes-3', 'k-modes-4', 'k-modes-11', 'b-impro-8', 'k-phrase-4', 'g-phrase-4', 'b-phrase-4'],
  modes: [...range('scales', 20, 27), 'scales-32', 'g-scales-15', 'b-scale-8'],
  'minor-scales': ['scales-5', 'scales-6', 'scales-13', ...range('scales', 15, 18), 'scales-35', 'scales-36', 'g-scales-13', ...range('g-scales', 16, 18), 'b-scale-7', 'b-scale-12'],
  'six-dim-scale': ['scales-30', 'scales-31'],
  'bh-brothers': ['harris-8', 'harris-28', 'k-sharm-27', 'k-sharm-39', 'k-sharm-42'],
  'bh-block': ['harris-9', 'harris-10', 'k-sharm-40'],
  'bh-keys': ['harris-13'],
  'bh-borrow': [...range('k-sharm', 20, 25), 'k-sharm-31', 'k-sharm-38'],
  'bh-four-dim': ['k-sharm-2', 'k-sharm-34'],
  'bh-six-over': ['k-sharm-28', 'k-sharm-32'],
  'minor-pentatonic': ['scales-37'],
  'digital-patterns': range('k-theory', 8, 10),
  'jazz-waltz': ['k-comp-8'],
};

/** Technique level id → conceptId. */
export const DRILL_CONCEPT: Record<string, string> = Object.fromEntries(Object.entries(LEVELS_OF).flatMap(([concept, levels]) => levels.map((lv) => [lv, concept])));

/** Ear / theory topic levels with a lesson of their own ("topic:<topic>:<level>"): reharm-spot 5, jazz deceptive resolutions. */
export const TOPIC_LEVEL_CONCEPT: Record<string, string> = { 'reharm-spot:5': 'jazz-deceptive' };

/** "tech:<level>" / "topic:<topic>:<level>" → lesson, for UNIT_LESSON (spread last: it fixes the off-topic fallbacks). */
export const UNITS: Record<string, string> = {
  ...Object.fromEntries(Object.entries(DRILL_CONCEPT).map(([lv, concept]) => [`tech:${lv}`, CONCEPT_LESSON[concept].lesson])),
  ...Object.fromEntries(Object.entries(TOPIC_LEVEL_CONCEPT).map(([k, concept]) => [`topic:${k}`, CONCEPT_LESSON[concept].lesson])),
};
