// Where an item is homed for the new daily workout (docs/BUILD-DA-SLICE-1.md, 0.151.1): SPEC-SKILL-MAP §3.1–§3.3's
// primary axis of the family, its §3.6 level moves (LEVEL_HOME), and the kind-level refinement of the key ladder's
// harmonised spine — a scale in diatonic 3rds (broken or together) is scale technique (ABRSM's "scales in thirds"),
// while the scale harmonised in triads, 7ths and voicings is Harmony. The result is a course section id of
// courseSections.ts (Solo piano joins Comping, guitar Time and Comping are Rhythm & groove, Chord-melody joins
// Harmony), or null: not a planned area (Repertoire, coverage-only, derivable hear-and-continue). Pure.

// TODO(K2, docs/SPEC-SKILLS-FIX.md §2.3): superseded by areaMap.ts (`areaOf`, LEVEL_HOME with the every-spec 3rds rows);
// K2 switches `cellAxis` / `areaOfFam` / drillAreas to it and deletes this file and its second LEVEL_HOME.

import type { CourseId } from './courses';

const W = (s: string) => s.split(/\s+/).filter(Boolean);
type Home = Record<string, string[]>;
/** SM §3.1–§3.3 on the code's sections (null areas — Repertoire — are left out on purpose). */
const FAMILY_HOME: Record<CourseId, Home | null> = {
  keys: {
    technique: W('k-first scales arpeggios fingers advanced k-indep k-modes k-mmhm k-switch k-keyx'),
    tone: W('control k-pedal'),
    time: W('k-rhythm k-odd'),
    harmony: W('cadences voicings k-vl k-theory k-keys k-sharm k-harm k-sixdim k-reharm k-ctone k-mediant k-cadlib k-dimcol'),
    comping: W('k-comp k-brazil k-montuno k-gospel k-souljazz k-organ accomp k-lh k-tex k-nola'),
    improv: W('harris jazz k-bebop k-vocab k-harrisline k-hlfast k-ctx k-solo k-impro k-istage k-tpair licks'),
    byear: W('k-ear k-phrase'),
    reading: W('k-read'),
  },
  guitar: {
    technique: W('g-first g-fretting g-picking g-legato g-lead g-speed g-fingerstyle g-flamenco g-scales g-arps'),
    rhythm: W('g-meter g-riff g-prog g-rhythm g-jblues g-brazil g-guajeo g-soul'),
    harmony: W('g-chords g-vl g-harm g-theory g-keys g-harris g-ctone g-color g-cadlib g-jazz g-cmel g-cmarr g-solojazz'),
    improv: W('g-impro g-bebop g-harrisline g-hlfast g-tpair g-ctx g-solo g-fusion licks'),
    byear: W('g-ear g-phrase'),
    reading: W('g-reading'),
  },
  bass: {
    technique: W('b-first b-pluck b-fret b-length b-legato b-ext b-pick b-slap g-bass b-up-pos b-up-arco b-up-pizz b-scale b-up-scales'),
    groove: W('b-time b-pocket b-ghost b-feel b-swing b-styles b-latin b-soul b-nola b-riff b-odd b-prog b-poly'),
    lines: W('b-chord b-walk b-barry b-keys b-counter b-jform b-std b-cadlib b-up-walk'),
    improv: W('b-impro b-bebop b-harrisline b-hlfast b-tpair b-ctx b-solo licks'),
    byear: W('b-ear b-phrase'),
    reading: W('b-read b-posread b-up-read'),
  },
  ear: null,
  voice: null,
  drums: null,
};
/** SM §3.6 level moves (LEVEL_HOME), on the code's sections. */
const LEVEL_HOME: Record<string, string> = {
  'control-11': 'reading',
  'control-12': 'reading',
  'voicings-11': 'comping',
  'voicings-14': 'comping',
  'voicings-17': 'comping',
  'k-reharm-5': 'comping',
  'k-reharm-7': 'comping',
  'harris-9': 'harmony',
  'harris-10': 'harmony',
  'harris-13': 'harmony',
  'jazz-8': 'comping',
  // SKILLS-FIX K1 (2026-12-14): the rank's B10 move (staccato double notes are Touch), so plan and rank agree
  'advanced-12': 'tone',
  'advanced-13': 'tone',
};
/** Spec kinds that drill the scale itself, note by note or in diatonic 3rds (the harmonised spine's first steps; the
 *  key ladder's area table already calls `hl-line` scales): scale technique. */
const THIRDS_KINDS = new Set(['hl-line', 'hl-3b', 'hl-3t']);

/**
 * The area an item is homed in for the new daily workout: the level move first, then the 3rds refinement, then the
 * family's primary axis. Null = not a planned area today (Repertoire families, coverage, a hear-and-continue cell).
 */
export function homeAxisOf(course: CourseId, fam: string, levelId: string, kind = '', ear = false): string | null {
  if (ear && fam !== 'k-phrase' && fam !== 'g-phrase' && fam !== 'b-phrase' && !/-ear$/.test(fam)) return null;
  const moved = LEVEL_HOME[levelId];
  if (moved) return moved;
  const map = FAMILY_HOME[course];
  if (!map) return null;
  if (THIRDS_KINDS.has(kind) && (fam === 'k-sharm' || fam === 'g-harm')) return 'technique';
  for (const [axis, fams] of Object.entries(map)) if (fams.includes(fam)) return axis;
  return null;
}
