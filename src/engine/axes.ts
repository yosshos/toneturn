// The v7 skill-map axes (docs/SPEC-SKILL-MAP.md v7 §1–§3; docs/SPEC-PROGRESS-MODEL.md §2.7, SM D10 binding): one table
// per course, each axis with its English name (never translated: ja / ko / zh may add a local name later, SM-LBL-2), its
// one-line definition (en and he required) and the families whose content counts on it (one PRIMARY axis per family,
// SM §3.0). Pure data plus lookups; the only renderer of `name` is ui/AxisName.tsx (G6).
//
// API:
//   • `AXES[course]`: the ordered axes (Repertoire last, where the course has one).
//   • `axisOf(course, id)`, `axisName(course, id)`: the row and its English name.
//   • `axisOfFamily(course, family, levelId?)`: the family's primary axis, after `LEVEL_HOME` moves (SM §3.6).
//   • `EAR_AXIS_SKILLS`: the Ear axes' rating skills (SM §2.6; internal, for practice routing only, never a level).

import type { CourseId } from './courses';

export interface AxisDef {
  id: string;
  /** English, everywhere (SM D10). */
  name: string;
  def: { en: string; he: string };
  /** Primary families (SM §3.1–§3.5); empty for Ear axes and Repertoire on drums. */
  families: string[];
  /** Repertoire: shown beside the levels, never counted (§2.3). */
  repertoire?: true;
  /** Improvisation's display gate applies (SM §2.6: Voice, Ear and classical-focus instruments). */
  gated?: true;
}

const A = (id: string, name: string, en: string, he: string, families: string[] = [], extra: Partial<AxisDef> = {}): AxisDef => ({ id, name, def: { en, he }, families, ...extra });
const REP_EN = 'Tunes, pieces and licks you learned and keep up';
const REP_HE = 'שירים, יצירות וליקים שלמדתם ושומרים עליהם';
const IMPROV_EN = 'Lines over changes, by rules and on unseen changes';
const IMPROV_HE = 'קווים על מהלכי אקורדים, לפי כללים ועל מהלכים חדשים';

export const AXES: Record<CourseId, AxisDef[]> = {
  keys: [
    A('technique', 'Technique', 'Scales, arpeggios, fingers and both hands, at speed', 'סולמות, ארפג׳יו, אצבעות ושתי ידיים, במהירות', ['k-first', 'scales', 'arpeggios', 'fingers', 'advanced', 'k-indep', 'k-modes', 'k-mmhm', 'k-keyx']),
    A('touch', 'Touch', 'Loud and soft, balance, articulation, the top voice, pedal', 'חזק וחלש, איזון, ארטיקולציה, הבלטת הקול העליון, פדל', ['control', 'k-pedal']),
    A('time', 'Time', 'Steady pulse and subdivision, with less and less click', 'דופק וחלוקה יציבים, עם פחות ופחות קליק', ['k-rhythm', 'k-odd']),
    A('harmony', 'Harmony & voicings', 'Building and connecting chords: shells to rootless, drop 2, 6th-diminished', 'בניית אקורדים וחיבורם: משלדים ועד rootless, drop 2 ו־6th-diminished', ['cadences', 'voicings', 'k-vl', 'k-theory', 'k-keys', 'k-sharm', 'k-harm', 'k-sixdim', 'k-reharm', 'k-ctone', 'k-mediant', 'k-cadlib', 'k-dimcol']),
    A('comping', 'Comping', 'Voicings in rhythm behind a melody or a soloist', 'voicings בקצב, מאחורי מנגינה או סולן', ['k-comp', 'k-brazil', 'k-montuno', 'k-gospel', 'k-souljazz', 'k-organ']),
    A('solo', 'Solo piano', 'Both hands alone: left-hand patterns, stride, melody with chords', 'שתי הידיים לבד: דפוסי יד שמאל, stride, מנגינה עם אקורדים', ['accomp', 'k-lh', 'k-tex', 'k-nola']),
    A('improv', 'Improvisation', IMPROV_EN, IMPROV_HE, ['harris', 'jazz', 'k-bebop', 'k-vocab', 'k-harrisline', 'k-hlfast', 'k-ctx', 'k-solo', 'k-impro', 'k-istage', 'k-tpair']),
    A('byear', 'By ear', 'Hear a phrase and play it back, up to transcribing a chorus', 'לשמוע משפט ולנגן אותו, עד תמלול של כורוס', ['k-ear', 'k-phrase']),
    A('reading', 'Sight-reading', 'Play new music from the page at first sight; quick study at the top', 'לנגן מהדף מוזיקה שלא ראיתם; לימוד מהיר בשלבים העליונים', ['k-read']),
    A('repertoire', 'Repertoire', REP_EN, REP_HE, ['k-tune', 'k-gig', 'k-pop', 'k-classic', 'k-keylick'], { repertoire: true }),
  ],
  guitar: [
    A('technique', 'Technique', 'Fretting, picking, legato, scales and arpeggios, at speed', 'לחיצה, פריטה, לגאטו, סולמות וארפג׳יו, במהירות', ['g-first', 'g-fretting', 'g-picking', 'g-legato', 'g-lead', 'g-speed', 'g-fingerstyle', 'g-flamenco', 'g-scales', 'g-arps']),
    A('time', 'Time', 'Steady pulse, subdivision, meters and riffs in time', 'דופק יציב, חלוקה, משקלים וריפים בזמן', ['g-meter', 'g-riff', 'g-prog']),
    A('harmony', 'Harmony & voicings', 'Chords, drop 2 / drop 3, voice leading, 6th-diminished on the neck', 'אקורדים, drop 2 / drop 3, הובלת קולות, 6th-diminished על הצוואר', ['g-chords', 'g-vl', 'g-harm', 'g-theory', 'g-keys', 'g-harris', 'g-ctone', 'g-color', 'g-cadlib', 'g-jazz']),
    A('comping', 'Comping', 'Rhythm guitar: voicings in rhythm behind a melody or a soloist', 'גיטרת ליווי: voicings בקצב, מאחורי מנגינה או סולן', ['g-rhythm', 'g-jblues', 'g-brazil', 'g-guajeo', 'g-soul']),
    A('chordmelody', 'Chord-melody', 'Melody and chords together on one guitar', 'מנגינה ואקורדים יחד על גיטרה אחת', ['g-cmel', 'g-cmarr', 'g-solojazz']),
    A('improv', 'Improvisation', IMPROV_EN, IMPROV_HE, ['g-impro', 'g-bebop', 'g-harrisline', 'g-hlfast', 'g-tpair', 'g-ctx', 'g-solo', 'g-fusion']),
    A('byear', 'By ear', 'Hear a phrase and play it back, up to transcribing a chorus', 'לשמוע משפט ולנגן אותו, עד תמלול של כורוס', ['g-ear', 'g-phrase']),
    A('reading', 'Sight-reading', 'Play new music from the page, in positions', 'לנגן מהדף מוזיקה שלא ראיתם, לפי פוזיציות', ['g-reading']),
    A('repertoire', 'Repertoire', REP_EN, REP_HE, ['g-tune', 'g-gig'], { repertoire: true }),
  ],
  bass: [
    A('technique', 'Technique', 'Plucking, fretting, scales, shifting, slap', 'פריטה, לחיצה, סולמות, מעברי פוזיציה, סלאפ', ['b-first', 'b-pluck', 'b-fret', 'b-length', 'b-legato', 'b-ext', 'b-pick', 'b-slap', 'g-bass', 'b-up-pos', 'b-up-arco', 'b-up-pizz', 'b-scale', 'b-up-scales']),
    A('time', 'Time & groove', 'The pocket: steady time, feels and styles', 'הכיס: זמן יציב, תחושות וסגנונות', ['b-time', 'b-pocket', 'b-ghost', 'b-feel', 'b-swing', 'b-styles', 'b-latin', 'b-soul', 'b-nola', 'b-riff', 'b-odd', 'b-prog', 'b-poly']),
    A('lines', 'Lines & harmony', 'Chord tones, walking lines and the form', 'צלילי אקורד, בס מהלך והצורה', ['b-chord', 'b-walk', 'b-barry', 'b-keys', 'b-counter', 'b-jform', 'b-std', 'b-cadlib', 'b-up-walk']),
    A('improv', 'Improvisation', 'Fills, solos and lines over changes', 'מעברים, סולו וקווים על מהלכי אקורדים', ['b-impro', 'b-bebop', 'b-harrisline', 'b-hlfast', 'b-tpair', 'b-ctx', 'b-solo']),
    A('byear', 'By ear', 'Hear a bass line or phrase and play it back', 'לשמוע קו בס או משפט ולנגן אותו', ['b-ear', 'b-phrase']),
    A('reading', 'Sight-reading', 'Play new lines and charts at first sight', 'לנגן קווים וצ׳ארטים שלא ראיתם', ['b-read', 'b-posread', 'b-up-read']),
    A('repertoire', 'Repertoire', REP_EN, REP_HE, ['b-tune', 'b-gig'], { repertoire: true }),
  ],
  drums: [
    A('technique', 'Rudiments', 'Strokes, rolls, rudiment families, brushes', 'מכות, גלגולים, משפחות רודימנטים, מברשות', ['d-first', 'd-strokes', 'd-rolls', 'd-diddles', 'd-pas', 'd-stick', 'd-brush']),
    A('coord', 'Coordination', 'Four limbs, each with its own part', 'ארבע גפיים, כל אחת בתפקיד שלה', ['d-indep', 'd-feet', 'd-chapin']),
    A('grooves', 'Grooves', 'Grooves, feels, styles and meters, in steady time', 'גרובים, תחושות, סגנונות ומשקלים, בזמן יציב', ['d-time', 'd-rock', 'd-funk', 'd-shuffle', 'd-jazz', 'd-linear', 'd-latin', 'd-mideast', 'd-prog', 'd-count', 'd-oddtempo', 'd-synco']),
    A('form', 'Fills & form', 'Fills and set-ups that land on the form', 'מעברים והכנות שנוחתים על הצורה', ['d-fills', 'd-form', 'd-song']),
    A('byear', 'By ear', 'Hear a groove or a fill and play it back', 'לשמוע גרוב או מעבר ולנגן אותו', ['d-ear']),
    A('reading', 'Sight-reading', 'Rhythms and charts at first sight', 'קצבים וצ׳ארטים ממבט ראשון', ['d-read', 'd-notation']),
  ],
  voice: [
    A('pitch', 'Pitch', 'Singing in tune: melodies, intervals, lines', 'שירה מדויקת: מנגינות, מרווחים, קווים', ['v-first', 'v-pitch', 'v-scale', 'v-ear', 'v-barry', 'v-arp2', 'v-leaps']),
    A('time', 'Time', 'Placing sung notes on the pulse', 'למקם את הצלילים על הדופק', ['v-time']),
    A('range', 'Range & agility', 'Your comfortable range, leaps and runs (never extremes)', 'המנעד הנוח שלכם, קפיצות וריצות (בלי קצוות)', ['v-range', 'v-agility', 'v-runs']),
    // SPEC-VOICE-2 §3.2, §4.1: the 7th axis (breath and vibrato leave Range); measured by the microphone only.
    A('expression', 'Expression & control', 'Dynamics, vibrato, articulation and breath, as the microphone measures them', 'הבעה ושליטה: דינמיקה, ויברטו, ארטיקולציה ונשימה, כפי שהמיקרופון מודד', ['v-breath', 'v-dyn', 'v-vib', 'v-inflect', 'v-artic']),
    A('harmony', 'Harmony', 'Holding your part against other voices', 'להחזיק את הקול שלכם מול קולות אחרים', ['v-harmony', 'v-part']),
    A('reading', 'Sight-reading', 'Singing new music from the page', 'לשיר מהדף מוזיקה שלא ראיתם', ['v-sight', 'v-quick']),
    A('improv', 'Improvisation', 'Scat over changes', 'סקאט על מהלכי אקורדים', ['v-scat', 'v-scat2', 'v-impro', 'v-jazz1'], { gated: true }),
    A('repertoire', 'Repertoire', 'Songs you learned and keep up', 'שירים שלמדתם ושומרים עליהם', ['v-songs', 'v-standards', 'v-style', 'v-pop'], { repertoire: true }),
  ],
  ear: [
    A('melody', 'Melody', 'Degrees, intervals, melodic dictation and memory', 'דרגות, מרווחים, הכתבה מלודית וזיכרון'),
    A('harmony', 'Harmony', 'Chord qualities, inversions, cadences, progressions, modes', 'סוגי אקורדים, היפוכים, קדנצות, מהלכים, מודוסים'),
    A('rhythm', 'Rhythm', 'Rhythm dictation, tapping, tempo and meter', 'הכתבה קצבית, הקשה, טמפו ומשקל'),
    A('reading', 'Sight-reading', 'Notes on the staff, sight-singing, reading rhythms', 'תווים על החמשה, שירה מהדף, קריאת קצבים'),
    A('theory', 'Theory', 'Spelling, keys, functions and form', 'איות, סולמות, פונקציות וצורה'),
    A('improv', 'Improvisation', 'Answering and improvising over changes', 'לענות ולאלתר על מהלכי אקורדים', [], { gated: true }),
  ],
};

/** SM §2.6: the Ear axes' rating skills (internal routing for "practise this"; never a level, never shown as a number). */
export const EAR_AXIS_SKILLS: Record<string, string[]> = {
  melody: ['degrees', 'intervals', 'pitch', 'dictation', 'sequences', 'transpose', 'expression'],
  harmony: ['chords', 'cadences', 'modes'],
  rhythm: ['rhythm-dictation', 'timing', 'tempo', 'meter', 'rhythm'],
  reading: ['notes', 'sight', 'rhythm-reading'],
  theory: ['theory', 'form'],
  improv: ['improv'],
};

/** SM §3.6: levels whose content belongs to another family's axis (axis, listing and level-test purposes only). */
export const LEVEL_HOME: Record<string, string> = {
  'control-11': 'k-read',
  'control-12': 'k-read',
  'voicings-11': 'k-comp',
  'voicings-14': 'k-comp',
  'voicings-17': 'k-comp',
  'k-reharm-5': 'k-comp',
  'k-reharm-7': 'k-tex',
  'harris-9': 'k-sixdim',
  'harris-10': 'k-sixdim',
  'harris-13': 'k-sixdim',
  'jazz-8': 'k-tex',
  // SPEC-PRACTICE-BY-SUBAREA §10 B10: staccato double notes are Touch · articulation (STEP_SUB), not finger work
  'advanced-12': 'control',
  'advanced-13': 'control',
  'd-first-5': 'd-rock',
  'd-first-7': 'd-read',
  'd-stick-6': 'd-chapin',
  // SPEC-VOICE-2 §4.1: voice levels by their path step id `vocal:<ref>` (decimal, no leading zeros).
  'vocal:2105': 'v-time',
  'vocal:1201': 'v-harmony',
  'vocal:1202': 'v-harmony',
  'vocal:303': 'v-harmony',
  'vocal:304': 'v-harmony',
  'vocal:305': 'v-harmony',
  'vocal:501': 'v-agility',
  'vocal:502': 'v-agility',
  'vocal:503': 'v-agility',
  'vocal:504': 'v-agility',
};

export const axesOf = (course: CourseId): AxisDef[] => AXES[course] ?? [];
export const axisOf = (course: CourseId, id: string): AxisDef | undefined => axesOf(course).find((a) => a.id === id);
/** The English area name (only AxisName renders it on screen). */
export const axisName = (course: CourseId, id: string): string => axisOf(course, id)?.name ?? id;

const FAMILY_AXIS = new Map<string, string>();
for (const [course, list] of Object.entries(AXES)) for (const a of list) for (const f of a.families) FAMILY_AXIS.set(`${course}|${f}`, a.id);

/** The primary axis of a family in a course, after the level's `LEVEL_HOME` move; undefined = coverage only / unknown. */
export function axisOfFamily(course: CourseId, family: string, levelId?: string): string | undefined {
  const home = levelId ? LEVEL_HOME[levelId] : undefined;
  return FAMILY_AXIS.get(`${course}|${home ?? family}`);
}
