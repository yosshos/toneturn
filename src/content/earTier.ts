// EAR_TIER (docs/SPEC-PROGRESS-MODEL.md §3.1, §3.4): one audited content tier per Ear exercise (a topic level,
// "topic:level"), with its area, its tier (Level 0–8), whether it may appear in a promotion round (`inRound`) and its
// basis ([S] syllabus, [A] app anchor, owner). Data plus the round-eligibility count; the Ear level engine
// (src/engine/earLevel.ts) takes a tier table as a parameter: this is that table. Built 2026-12-01 from §3.4's tables, with the content gaps of zoom-out A gap 1
// closed: existing topic levels placed where their content matches a tier's basis (marked "audit 2026-12-01"), and the
// new quick-answer levels of topicsEarTiers.ts.
//
// Rules (§3.2–3.4):
//   - a round-eligible exercise is `inRound` and a quick answer: a choice of ≥ 3, placing one note, tapping ≤ 2 bars.
//     Two-choice items are never eligible; written-out dictation is `inRound: false`.
//   - every tier with an `inRound` exercise has |E| ≥ 2 (no content gap); the guard is tests/earTierContent.test.ts.
//   - |E| ≤ 6: the largest tier the readiness harness measured (§3.3); readiness asks P ≥ 0.8 at |E| ≥ 5, else 0.9.
//   - each topic level has exactly one tier (m17), and only exercises open to every Ear learner are placed (no
//     instrument-only topic: `key-notes` is a keys topic, so it is not an Ear exercise).
//
// Topic levels not listed here are not placed yet (the full per-topic audit, Ear-MAP-1); placing more can only add
// exercises, and the guard keeps every tier within 2 … 6.

import { TOPIC_GEN, type TopicItem } from '../engine/topicKit';
import '../engine/topics';

// The one Ear area map (src/engine/earAreas.ts). A level's area is its skill's area; the rows that place a level by its
// content instead (a melody row kept in Pitch, a theory row kept by its subject, a tier kept within 2 … 6) are pinned in
// tests/ear/earTopicConformance.test.ts.
import { EAR_AREA_IDS, type EarArea } from '../engine/earAreas';
export { EAR_AREA_IDS, type EarArea };

export interface EarTierEntry {
  area: EarArea;
  /** Level 0–8. */
  t: number;
  /** May appear in a promotion round (a quick-answer format); written-out formats are false. */
  inRound: boolean;
  /** `syllabus:` / `anchor:` / `owner:` and a short reason. */
  basis: string;
}

/** Rows: [area, tier, inRound, basis, topic, levels]. */
type Row = [EarArea, number, boolean, string, string, number[]];
const A = 'anchor';
const AUDIT = 'anchor: audit 2026-12-01';
/** Owner 2026-12-18: every Ear area has a promotion round at every level it has steps. These rows place EXISTING path
 *  steps exactly where the one Ear area map already puts them (the step's skill area, its path tier), so the round of
 *  that level is drawn only from them: no new content. Barry Harris rows stay out while other items suffice. */
const FILL = 'owner: 2026-12-18 a round at every level with steps (the step placed at its skill area and path tier)';
const ROWS: Row[] = [
  // ---------------------------------------------------------------- Melody (Pitch, Memory and Reading since the seven-area map)
  ['pitch', 0, true, `${A}: high and low`, 'basics-highlow', [1, 2, 3]],
  ['pitch', 0, true, `${A}: high and low`, 'octave', [1, 2, 3]],
  ['pitch', 0, true, `${AUDIT}: up or down, hills and valleys`, 'basics-contour', [1, 2]],
  ['memory', 1, true, 'syllabus: ABRSM G1 C (same or different; spot a change)', 'basics-samediff', [1, 2, 3]],
  ['pitch', 1, true, 'syllabus: ABRSM G1 C (re-placed at the audit)', 'sight-read', [2]],
  ['memory', 1, true, `${AUDIT}: ABRSM G1 C — where did the melody change`, 'melody-change', [1, 2, 3]],
  ['pitch', 1, true, `${AUDIT}: the shape of a longer tune`, 'basics-contour', [3]],
  ['pitch', 2, true, 'syllabus: ABRSM G2–3 (3rds, 4th, 5th, octave)', 'intervals-all', [1]],
  ['reading', 2, false, 'syllabus: ABRSM G2–3 (written)', 'staff-dictation', [1]],
  ['pitch', 2, true, `${AUDIT}: G2–3 intervals down (the §3.4 "descending items" fix)`, 'intervals-down', [1, 2, 3]],
  ['pitch', 2, true, `${AUDIT}: recall a short phrase — which note, higher or lower`, 'melody-change', [4]],
  ['reading', 3, false, 'syllabus: ABRSM G4 (written)', 'staff-dictation', [2]],
  ['pitch', 3, true, 'syllabus: ABRSM G4', 'figure-out', [1, 2]],
  ['pitch', 3, true, 'syllabus: ABRSM G4 (all 12 ascending)', 'intervals-all', [2]],
  ['pitch', 3, true, `${AUDIT}: intervals down with 2nds and 6ths`, 'intervals-down', [4]],
  ['reading', 4, false, 'syllabus: ABRSM G5 (written)', 'staff-dictation', [3, 4]],
  ['pitch', 4, true, 'syllabus: ABRSM G5 (harmonic intervals)', 'intervals-all', [3]],
  ['pitch', 4, true, `${AUDIT}: G5 all twelve, down`, 'intervals-down', [5]],
  ['pitch', 4, true, `${AUDIT}: longer recall — the melody's first notes`, 'figure-out', [4]],
  ['reading', 5, false, 'syllabus: ABRSM G6 (written)', 'two-part', [1, 2]],
  ['pitch', 5, true, 'syllabus: ABRSM G6', 'two-voice', [1]],
  ['pitch', 5, true, `${AUDIT}: ABRSM G6 — the upper voice of two`, 'two-voice', [2]],
  ['reading', 6, false, 'syllabus: ABRSM G7 (written)', 'two-part', [3, 4, 5, 6]],
  ['pitch', 6, true, 'syllabus: ABRSM G7 (compound intervals)', 'intervals-all', [4]],
  ['pitch', 6, true, 'syllabus: ABRSM G7 (compound intervals)', 'compound-intervals', [1, 2]],
  ['pitch', 6, true, `${AUDIT}: ABRSM G7 — the lower voice of two`, 'two-voice', [3]],
  ['pitch', 7, false, 'syllabus: ABRSM G8 A (written)', 'three-voice', [1, 2, 3, 4]],
  ['pitch', 7, true, 'syllabus: ABRSM G8 A — the lowest of three, quick answer', 'three-voice', [5, 6]],
  ['harmony', 8, false, 'owner: jazz dictation (written)', 'jazz-dictation', [1, 2, 3, 4]],
  ['reading', 8, false, 'owner: jazz dictation (written)', 'jazz-dictation', [5, 6]],
  ['memory', 8, true, 'owner: guide-tone lines', 'guide-line', [1, 2, 3]],
  // ---------------------------------------------------------------- Memory: the levels with steps and no round (owner 2026-12-18)
  ['memory', 2, true, `${FILL}: the blues bell chord`, 'blues-ear', [2]],
  ['memory', 2, true, `${FILL}: one, two or three notes`, 'voice-count', [1]],
  ['memory', 5, true, `${FILL}: which period`, 'style', [2]],
  ['memory', 5, true, `${FILL}: moving lines`, 'voice-count', [3]],
  ['memory', 5, true, `${FILL}: the continuation heard inwardly`, 'audiation', [3]],
  ['memory', 5, true, `${FILL}: blues lengths`, 'form-ear', [1]],
  ['memory', 6, true, `${FILL}: which intro`, 'intro-ending', [1]],
  ['memory', 6, true, `${FILL}: four chords recalled`, 'chord-memory', [2]],
  ['memory', 6, true, `${FILL}: AABA, ABAC; intro, tag or coda`, 'form-ear', [2, 3]],
  ['memory', 6, true, `${FILL}: which phrase is new`, 'form', [3]],
  ['memory', 6, true, `${FILL}: which period, with the 20th century`, 'style', [3]],
  ['pitch', 8, true, 'owner: jazz phrases', 'jazz-phrase', [1, 2, 3, 4]],
  ['pitch', 8, false, 'owner: jazz phrases (transcribed: written)', 'jazz-phrase', [6, 7]],
  // ---------------------------------------------------------------- Harmony
  ['harmony', 0, true, `${A}: major or minor`, 'triads', [1]],
  ['harmony', 0, true, `${AUDIT}: major or minor — the odd one out`, 'odd-chord', [1]],
  ['harmony', 1, true, 'syllabus: RCM L1 (major and minor triads)', 'chord-read', [1]],
  ['harmony', 1, true, `${AUDIT}: RCM L1 — major and minor, broken and inverted`, 'odd-chord', [2]],
  ['harmony', 2, true, 'syllabus: ABRSM G3', 'triads', [2]],
  ['harmony', 2, true, 'syllabus: ABRSM G3 (tonality)', 'scale-types', [1]],
  ['harmony', 2, true, `${AUDIT}: ABRSM G3 — + diminished, the odd one out`, 'odd-chord', [3]],
  ['harmony', 3, true, 'syllabus: RCM L3 (root, 3rd or 5th; I, IV, V)', 'ct-degree', [1]],
  ['harmony', 3, true, 'syllabus: RCM L3', 'function-ear', [1]],
  ['harmony', 3, true, `${AUDIT}: RCM L3 — root, 3rd or 5th`, 'chord-member', [1, 2, 3]],
  ['harmony', 4, true, 'syllabus: RCM L5 (the dominant 7th; I–IV–I, I–V–I)', 'seventh-chords', [1]],
  ['harmony', 4, true, 'syllabus: RCM L5', 'function-ear', [2, 3]],
  ['harmony', 4, false, 'syllabus: RCM L5 (written)', 'grid-dictation', [1]],
  ['pitch', 4, true, `${AUDIT}: a chord in the tune`, 'figure-out', [3]],
  ['harmony', 4, true, `${AUDIT}: harmonic rhythm in block chords (zoom-out A E3)`, 'harmonic-rhythm', [1]],
  ['harmony', 5, true, 'syllabus: ABRSM G6 (perfect or imperfect; dim7; I–IV–V)', 'cadence-types', [1, 2]],
  ['harmony', 5, true, 'syllabus: ABRSM G6', 'where-home', [1, 2, 3, 4]],
  ['harmony', 5, true, 'syllabus: ABRSM G6 (dim7)', 'seventh-chords', [2]],
  ['harmony', 5, false, 'syllabus: ABRSM G6 (written)', 'harmonic-dictation', [1]],
  ['harmony', 5, true, `${AUDIT}: harmonic rhythm in a texture`, 'harmonic-rhythm', [2]],
  ['harmony', 6, true, 'syllabus: ABRSM G7 (interrupted cadences)', 'cadence-types', [3]],
  ['harmony', 6, true, 'syllabus: ABRSM G7 (modulation to V, IV or the relative)', 'modulation', [1, 2, 3]],
  ['harmony', 6, true, `${AUDIT}: harmonic rhythm speeding up into the cadence`, 'harmonic-rhythm', [3]],
  ['harmony', 6, true, `${A}: harmonic sequences — root motion by 5ths and 3rds (zoom-out A E2; Aldwell & Schachter, Laitz)`, 'harmonic-sequence', [1]],
  ['harmony', 7, true, 'syllabus: ABRSM G8 (plagal; in texture)', 'cadence-types', [4, 5]],
  ['harmony', 7, false, 'syllabus: ABRSM G8 (written)', 'harmonic-dictation', [3]],
  ['harmony', 7, true, 'syllabus: ABRSM G8 (chords with inversions)', 'chorale-rn', [3, 4]],
  ['harmony', 7, true, 'syllabus: ABRSM G8 (modulations from minor)', 'modulation', [4, 5]],
  ['harmony', 7, true, `${A}: harmonic sequences — the model moved by step, or repeated (zoom-out A E2)`, 'harmonic-sequence', [2]],
  ['harmony', 8, false, 'syllabus: RCM L9–10 (written)', 'harmonic-dictation', [4, 5, 6]],
  ['harmony', 8, false, 'syllabus: RCM L9–10 (written)', 'grid-dictation', [3, 4, 5, 6, 7, 8]],
  ['harmony', 8, true, `${A}: jazz harmony (rootless voicings)`, 'upper-rootless', [1]],
  ['harmony', 8, true, `${A}: jazz harmony (extensions)`, 'extensions', [1, 2]],
  ['harmony', 8, true, `${A}: jazz harmony (changes)`, 'jazz-changes', [2, 3]],
  ['harmony', 8, true, `${A}: harmonic sequences — the four diatonic types named (zoom-out A E2; Open Music Theory)`, 'harmonic-sequence', [3]],
  // ---------------------------------------------------------------- Rhythm
  ['rhythm', 0, true, 'syllabus: ABRSM Initial (keep the beat)', 'basics-beat', [1]],
  ['rhythm', 0, true, `${AUDIT}: ABRSM / RCM clap-back, one and two bars`, 'rhythm-echo', [1, 2]],
  ['rhythm', 1, true, 'syllabus: ABRSM G1 (pulse; a rhythm change)', 'basics-beat', [2]],
  ['rhythm', 1, true, 'syllabus: ABRSM G1', 'rhythm-memory', [1]],
  ['rhythm', 1, true, `${AUDIT}: ABRSM G1 clap-back with eighths`, 'rhythm-echo', [3]],
  ['rhythm', 1, true, `${AUDIT}: ABRSM G1 A — the strong beat`, 'downbeat', [1]],
  ['rhythm', 2, true, 'syllabus: ABRSM G2–3 (2, 3 or 4 time)', 'meter-feel', [1, 2]],
  ['rhythm', 2, true, 'syllabus: ABRSM G2–3 (which beat changed)', 'rhythm-errors', [1]],
  ['rhythm', 2, true, `${AUDIT}: clap-back, two bars with eighths`, 'rhythm-echo', [4]],
  ['rhythm', 2, true, `${AUDIT}: steady or wobbly (tiny)`, 'basics-beat', [3]],
  ['reading', 3, false, 'syllabus: ABRSM G4 (written)', 'rhythm-build', [1, 2, 3]],
  ['rhythm', 3, true, 'syllabus: ABRSM G4 (name the time)', 'time-signatures', [2]],
  ['rhythm', 3, true, `${AUDIT}: the §3.4 "Rhythm L3 clap-back" (dotted rhythms)`, 'rhythm-echo', [5]],
  ['rhythm', 3, true, `${AUDIT}: G4 — where is beat 1 (melody only)`, 'downbeat', [2]],
  ['rhythm', 4, true, 'syllabus: RCM L4 (3/4 and 6/8; tempo changes)', 'meter-feel', [3]],
  ['rhythm', 4, true, 'syllabus: RCM L4', 'tempo', [1, 2]],
  ['rhythm', 4, true, `${AUDIT}: RCM L4 — clap-back in 3/4 and 6/8`, 'rhythm-echo', [6]],
  ['rhythm', 4, true, `${AUDIT}: RCM L4 — where the tempo changed`, 'tempo-react', [1]],
  ['rhythm', 5, true, 'owner: syncopation, mixed meters (time-signatures 3 at one tier)', 'time-signatures', [3]],
  ['rhythm', 5, true, `${AUDIT}: syncopation, clapped back`, 'rhythm-echo', [7]],
  ['rhythm', 5, true, `${AUDIT}: syncopation`, 'syncopation', [1]],
  ['rhythm', 6, true, 'owner: rhythm-memory 2+ at one tier', 'rhythm-memory', [2, 3, 4, 5]],
  ['rhythm', 6, true, `${AUDIT}: odd meters`, 'odd-meter', [1]],
  // Rhythm L7: steps exist, so it gets its round (owner 2026-12-18; the §3.4 skip of L7 predates this content)
  ['rhythm', 7, true, `${FILL}: Euclidean rhythms heard and built`, 'euclid-rhythms', [2, 3]],
  ['rhythm', 7, true, `${FILL}: maqsum, baladi, saidi, malfuf`, 'eastern-rhythm', [1]],
  ['rhythm', 7, true, `${FILL}: sixteenth pushes`, 'syncopation', [3]],
  ['rhythm', 7, true, `${FILL}: which tempo, 12 BPM apart`, 'tempo', [5]],
  ['rhythm', 8, true, `${A}: polyrhythm`, 'polyrhythm', [1, 2, 3, 4]],
  ['rhythm', 8, true, `${A}: swing`, 'swing-ratio', [1, 2, 3, 4]],
  // ---------------------------------------------------------------- Sight-reading
  ['reading', 0, true, `${A}: the treble clef`, 'note-reading', [1]],
  ['reading', 0, true, `${AUDIT}: read and hear, treble clef`, 'sight-read', [7]],
  ['reading', 1, true, `${A}: the bass clef`, 'note-reading', [2]],
  ['reading', 1, true, `${AUDIT}: read and hear, bass clef`, 'sight-read', [8]],
  ['reading', 2, true, `${A}: the grand staff`, 'note-reading', [6]],
  ['rhythm', 2, true, `${AUDIT}: reading rhythm in simple time`, 'rhythm-errors', [2]],
  ['reading', 2, true, `${AUDIT}: does it match the notes`, 'sight-read', [1]],
  ['reading', 3, true, `${A}: ledger lines`, 'note-reading', [4]],
  ['reading', 3, true, `${AUDIT}: read and hear, ledger lines`, 'sight-read', [10]],
  ['reading', 4, true, 'syllabus: ABRSM G4–5 (lines of 6–8 notes)', 'sight-read', [3, 4]],
  ['reading', 4, false, 'syllabus: ABRSM G4–5 (sung: §3A row 3)', 'sight-tap', [1, 2, 3]],
  ['reading', 5, true, `${AUDIT}: minor keys with leaps; three versions`, 'sight-read', [5, 6]],
  ['reading', 6, true, `${A}: the alto clef`, 'note-reading', [3]],
  ['reading', 6, true, `${AUDIT}: read and hear, alto clef`, 'sight-read', [9]],
  ['reading', 7, true, `${A}: the tenor clef`, 'note-reading', [5]],
  ['reading', 7, true, `${AUDIT}: read and hear, tenor clef`, 'sight-read', [11]],
  ['expression', 8, true, `${A}: transposing instruments`, 'transposition', [2, 3]],
  // ---------------------------------------------------------------- Expression: the levels with steps and no round (owner 2026-12-18)
  ['expression', 1, true, `${FILL}: four moods`, 'mood', [2]],
  ['expression', 1, true, `${FILL}: louder, softer or steady`, 'dynamics', [2]],
  ['expression', 2, true, `${FILL}: staccato, legato, accents; the accented note`, 'articulation', [2, 3]],
  ['expression', 2, true, `${FILL}: eight moods`, 'mood', [3]],
  ['expression', 2, true, `${FILL}: the loudest bar`, 'dynamics', [3]],
  ['expression', 2, true, `${FILL}: three notes to a near key`, 'transpose', [1]],
  ['expression', 2, true, `${FILL}: I–IV–V in a new key`, 'nashville', [1]],
  ['expression', 4, true, `${FILL}: a sequence a step higher`, 'melodic-transform', [1]],
  ['expression', 4, true, `${FILL}: how far it moved`, 'displacement', [1]],
  ['expression', 4, true, `${FILL}: moved by an interval`, 'transpose', [2]],
  ['expression', 4, true, `${FILL}: with ii and vi`, 'nashville', [2]],
  ['expression', 5, true, `${FILL}: start it later; the shifted version`, 'displacement', [2, 3]],
  ['expression', 5, true, `${FILL}: twice as slow or twice as fast`, 'rhythm-transform', [1]],
  ['expression', 5, true, `${FILL}: five notes, any key; the same tune by ear`, 'transpose', [3, 4]],
  ['expression', 5, true, `${FILL}: a note moved by an interval`, 'transposition', [1]],
  ['expression', 6, true, `${FILL}: the same tune in minor`, 'melodic-transform', [2]],
  ['expression', 6, true, `${FILL}: a progression to another key`, 'nashville', [3]],
  ['expression', 6, true, `${FILL}: read it, name it in another key`, 'transpose-adv', [1]],
  ['expression', 7, true, `${FILL}: displacement in 3/4 and 6/8`, 'displacement-3', [1, 2]],
  ['expression', 7, true, `${FILL}: sixteenth shifts`, 'displacement', [4]],
  ['expression', 7, true, `${FILL}: inversion, retrograde or transposition`, 'melodic-transform', [3]],
  // ---------------------------------------------------------------- Theory (Reading and Memory since the seven-area map)
  ['reading', 1, true, `${A}: note values; key signatures up to 2`, 'note-values', [1, 2, 3]],
  ['reading', 1, true, `${A}: key signatures up to 2`, 'key-signatures', [1]],
  ['reading', 2, true, `${A}: key signatures up to 4`, 'key-signatures', [2]],
  ['reading', 2, true, `${AUDIT}: ABRSM G1–2 theory — interval numbers`, 'interval-number', [1, 2]],
  ['reading', 2, true, `${AUDIT}: ABRSM G1–2 theory — time signatures`, 'time-signatures', [1]],
  ['reading', 3, true, `${A}: up to 6; the relative minor`, 'key-signatures', [3]],
  ['reading', 3, true, `${A}: the circle of fifths`, 'circle-fifths', [1, 2]],
  ['harmony', 3, true, `${AUDIT}: triads named`, 'chord-spelling', [1]],
  ['reading', 3, true, `${AUDIT}: intervals up or down, keys to 4`, 'interval-number', [3]],
  ['memory', 4, true, 'syllabus: ABRSM G6 D (texture; binary, ternary)', 'voice-count', [4]],
  ['memory', 4, true, 'syllabus: ABRSM G6 D', 'form', [1, 2]],
  ['memory', 4, true, `${AUDIT}: song plans and the 12-bar`, 'song-form', [1, 2, 3]],
  ['reading', 5, true, `${A}: Roman numerals`, 'roman-numerals', [1, 2]],
  ['reading', 6, false, `${A}: functions (true or false: a game, R-game)`, 'theory-facts', [1, 2, 3]],
  ['reading', 6, true, `${AUDIT}: secondary dominants`, 'roman-numerals', [3]],
  ['reading', 6, true, `${AUDIT}: secondary leading-note chords`, 'chromatic-theory', [4]],
  ['reading', 7, true, `${A}: modulation means`, 'modulation-means', [1, 2, 3]],
  ['memory', 7, true, `${A}: song forms`, 'song-form', [4, 5, 6]],
  ['reading', 8, true, `${A}: modulation means, all five`, 'modulation-means', [4, 5]],
  ['reading', 8, true, `${A}: jazz theory (chord-scales)`, 'chord-scale', [2, 3]],
  // ---------------------------------------------------------------- Improvisation (no Level 0; no tier-4 content)
  ['improv', 1, true, `${A}: call and response — lands home (two-choice: never eligible)`, 'call-response', [1]],
  ['improv', 1, true, `${AUDIT}: call and response — lands home, three and four answers`, 'call-answer', [1, 2]],
  ['improv', 2, true, `${A}: call and response — fits the chord (two-choice)`, 'call-response', [2]],
  ['improv', 2, true, `${AUDIT}: call and response — fits the chord, then the new chord`, 'call-answer', [3, 4]],
  ['improv', 3, true, `${A}: call and response — echoes the call (two-choice)`, 'call-response', [3, 4]],
  ['improv', 3, true, `${AUDIT}: call and response — echoes the call; its rhythm, landing home`, 'call-answer', [5, 6]],
];

function build(): Record<string, EarTierEntry> {
  const out: Record<string, EarTierEntry> = {};
  for (const [area, t, inRound, basis, topic, levels] of ROWS)
    for (const l of levels) {
      const key = `${topic}:${l}`;
      if (out[key]) throw new Error(`EAR_TIER: ${key} placed twice`);
      out[key] = { area, t, inRound, basis };
    }
  return out;
}
export const EAR_TIER: Readonly<Record<string, EarTierEntry>> = build();

/** Readiness threshold (§3.2 condition 3, v12.4): P(q ≥ 0.70) ≥ 0.8 at |E(t)| ≥ 5, else 0.9. */
export const earReadyP = (eligible: number): number => (eligible >= 5 ? 0.8 : 0.9);

/** One item counts as a quick answer (§3.3 Items): a choice of ≥ 3, placing one note, or tapping ≤ 2 bars. */
export function quickAnswer(q: TopicItem): boolean {
  if (q.kind === 'choice') return q.choices.length >= 3;
  if (q.kind === 'place') return q.target.length === 1;
  if (q.kind === 'rhythm-read') return q.rhythm.bars <= 2 && !q.lanes && !q.tempoGoal;
  return false;
}
/** Seeds sampled for the format check: every one must give a quick answer (a mixed two-choice level is not eligible). */
const SAMPLE = Array.from({ length: 12 }, (_, i) => (i + 1) * 7919);
/** A topic level (`topic:level`) whose every sampled item is a quick answer, placed or not (the round's format test). */
export function quickAnswerLevel(key: string): boolean {
  const [topic, l] = [key.slice(0, key.lastIndexOf(':')), Number(key.slice(key.lastIndexOf(':') + 1))];
  const T = TOPIC_GEN[topic];
  if (!T || l < 1 || l > T.levels.length) return false;
  return SAMPLE.every((s) => quickAnswer(T.gen(s, l, 'tier')));
}
/** Round-eligible: `inRound` and every sampled item a quick answer. */
export function roundEligible(key: string): boolean {
  return !!EAR_TIER[key]?.inRound && quickAnswerLevel(key);
}

/** E(t) per area and tier: the round-eligible exercises (topic levels). */
export function earEligible(): Record<EarArea, string[][]> {
  const out = Object.fromEntries(EAR_AREA_IDS.map((a) => [a, Array.from({ length: 9 }, () => [] as string[])])) as Record<EarArea, string[][]>;
  for (const key of Object.keys(EAR_TIER)) if (roundEligible(key)) out[EAR_TIER[key].area][EAR_TIER[key].t].push(key);
  return out;
}

/**
 * Tiers with no promotion round (a round folds the empty tiers below it, §3.4 grouping). Owner 2026-12-18: every Ear
 * area has a round at every level it has steps, so a tier is listed here only when it has no step in the area
 * (Memory L0, Expression L3, Improvisation L0 and L4–8: the ABRSM Jazz G5 answer and answers over changes wait for
 * their own content) or is a content gap (`EAR_ROUND_GAPS`). tests/ear/earRoundEveryLevel.test.ts is the sweep.
 */
export const EAR_NO_CONTENT: Readonly<Record<EarArea, number[]>> = { pitch: [], harmony: [], rhythm: [], memory: [0, 3], reading: [], expression: [0, 3], improv: [0, 4, 5, 6, 7, 8] };
/**
 * Content gaps (owner 2026-12-18): the area has steps at the tier, but fewer than 2 of them are quick answers (§3.4
 * Ear-MAP-2), so no honest round can be built from existing items. Filling one needs new verified content.
 *   • Memory L3: voice-count:2 is the one quick answer (style:1 is two-choice).
 *   • Expression L0: mood:1, dynamics:1 and articulation:1 are all two-choice.
 */
export const EAR_ROUND_GAPS: Readonly<Partial<Record<EarArea, number[]>>> = { memory: [3], expression: [0] };
