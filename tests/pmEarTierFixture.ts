// A test fixture shaped like the phase-E `EAR_TIER`, from docs/SPEC-PROGRESS-MODEL.md v12.18 §3.4's tables (Melody,
// Harmony, Rhythm, Improvisation, plus the single-exercise Sight-reading T4). NOT the audited table: the engine takes the
// table as input, and the real one lands with the phase-E audit. Written dictation is `inRound: false`; call-response is
// two-choice (not round-eligible), so Improvisation is placed-only.
import type { EarArea, EarTierEntry } from '../src/engine/earLevel';

const e = (area: EarArea, tier: number, topic: string, levels: number[], inRound = true): EarTierEntry[] => levels.map((level) => ({ area, topic, level, tier, inRound, basis: 'spec:§3.4' }));

export const EAR_TIER_FIXTURE: EarTierEntry[] = [
  // Melody: |E| 3 · 4 · 1 · 3 · 1 · 1 · 3 · — · 3
  ...e('melody', 0, 'basics-highlow', [1]), ...e('melody', 0, 'key-notes', [1]), ...e('melody', 0, 'octave', [1]),
  ...e('melody', 1, 'basics-samediff', [1, 2, 3]), ...e('melody', 1, 'sight-read', [2]),
  ...e('melody', 2, 'intervals-all', [1]), ...e('melody', 2, 'staff-dictation', [1], false),
  ...e('melody', 3, 'staff-dictation', [2], false), ...e('melody', 3, 'figure-out', [1, 2]), ...e('melody', 3, 'intervals-all', [2]),
  ...e('melody', 4, 'staff-dictation', [3, 4], false), ...e('melody', 4, 'intervals-all', [3]),
  ...e('melody', 5, 'two-part', [1, 2], false), ...e('melody', 5, 'two-voice', [1]),
  ...e('melody', 6, 'two-part', [3, 4, 5, 6], false), ...e('melody', 6, 'intervals-all', [4]), ...e('melody', 6, 'compound-intervals', [1, 2]),
  ...e('melody', 8, 'jazz-dictation', [1], false), ...e('melody', 8, 'guide-line', [1]), ...e('melody', 8, 'jazz-phrase', [1]), ...e('melody', 8, 'interval-cells', [1]),
  // Harmony: |E| 1 · 1 · 2 · 2 · 3 · 4 · 4 · 6
  ...e('harmony', 0, 'triads', [1]),
  ...e('harmony', 1, 'chord-read', [1]),
  ...e('harmony', 2, 'triads', [2]), ...e('harmony', 2, 'scale-types', [1]),
  ...e('harmony', 3, 'ct-degree', [1]), ...e('harmony', 3, 'function-ear', [1]),
  ...e('harmony', 4, 'seventh-chords', [1]), ...e('harmony', 4, 'function-ear', [2, 3]), ...e('harmony', 4, 'grid-dictation', [1], false),
  ...e('harmony', 5, 'cadence-types', [1, 2]), ...e('harmony', 5, 'where-home', [1]), ...e('harmony', 5, 'seventh-chords', [2]), ...e('harmony', 5, 'harmonic-dictation', [1], false),
  ...e('harmony', 6, 'cadence-types', [3]), ...e('harmony', 6, 'modulation', [1, 2, 3]),
  ...e('harmony', 7, 'cadence-types', [4, 5]), ...e('harmony', 7, 'harmonic-dictation', [3], false), ...e('harmony', 7, 'chorale-rn', [3, 4]), ...e('harmony', 7, 'modulation', [4, 5]),
  // Rhythm: |E| 1 · 2 · 3 · 1 · 3
  ...e('rhythm', 0, 'basics-beat', [1]),
  ...e('rhythm', 1, 'basics-beat', [2]), ...e('rhythm', 1, 'rhythm-memory', [1]),
  ...e('rhythm', 2, 'meter-feel', [1, 2]), ...e('rhythm', 2, 'rhythm-errors', [1]),
  ...e('rhythm', 3, 'rhythm-build', [1], false), ...e('rhythm', 3, 'time-signatures', [2]),
  ...e('rhythm', 4, 'meter-feel', [3]), ...e('rhythm', 4, 'tempo', [1, 2]),
  // Sight-reading: the single-exercise tier
  ...e('reading', 4, 'sight-read', [1]),
  // Improvisation: call-response two-choice at T1–T3 → |E| = 0 everywhere
  ...e('improv', 1, 'call-response', [1], false), ...e('improv', 2, 'call-response', [2], false), ...e('improv', 3, 'call-response', [3], false),
];
