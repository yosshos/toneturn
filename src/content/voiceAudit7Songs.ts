// AUDIT-7 #2 (docs/research/AUDIT-7-GAPS.md §7): the singer's first blues head. A riff blues in the oldest blues form
// (AAB: the riff, the same riff over the IV chord, an answer), so the first jazz head a singer meets is short, repeats,
// and sits in a fifth. Since 2026-12-14 it is a generated chord-tone pattern over that chart (src/engine/songPattern.ts), not a tune. Notation as
// src/content/voiceSongs.ts (scale degrees of the key, charts in C).

import type { VoiceSong } from './voiceSongs';
import { patternFromChart } from '../engine/songPattern';

const PATTERN_CREDIT = { en: 'Generated chord-tone pattern (not a tune)', he: 'דפוס צלילי אקורד שנוצר אוטומטית (לא מנגינה)' };

export const AUDIT7_SONGS: VoiceSong[] = [
  {
    id: 'riff-blues',
    title: { en: 'Blues arpeggios, 12 bars', he: "ארפג'ו בבלוז, 12 תיבות" },
    credit: PATTERN_CREDIT,
    tier: 'pattern',
    meter: 4,
    melody: patternFromChart('C7 | F7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | C7', 4),
    chart: 'C7 | F7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | C7',
    phrases: [4, 8],
    level: 2,
    style: 'swing',
    bpm: 92,
    form: { en: '12-bar blues, AAB', he: 'בלוז של 12 תיבות, AAB' },
  },
];
