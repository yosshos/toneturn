// Songs for the voice course's band levels (VOICE_CURRICULUM F13–F15). Owner rule 2026-12-14: no Claude-composed
// music. A melody here is public domain (the songbook tunes and spirituals, with our own chord charts) or a
// generated chord-tone pattern (tier 'pattern', engine/songPattern.ts: mechanical, not a tune). No lyrics are stored.
//
// Melody notation is the songbook's (src/content/songbook.ts): scale degrees of the song's key, "#"/"b", octave
// marks, lengths w h q e s, "." dotted, "r" rests; every bar fills the meter. `chart` is chord symbols in the key of
// C (C minor for minor songs), one bar per "|", in the same bars as the melody; the app transposes both.
// Provenance: the charts are chord progressions (free); the tunes of the 'pd' songs are the songbook's.

import type { ChartStyle } from '../engine/charts';
import { patternFromChart } from '../engine/songPattern';
import { VOICE_TOP_SONGS } from './voiceTopSongs';
import { AUDIT7_SONGS } from './voiceAudit7Songs'; // AUDIT-7 #2: the singer's first blues head

export interface VoiceSong {
  id: string;
  title: { en: string; he: string };
  credit: { en: string; he: string };
  /** 'own' = composed for the app (none left, 2026-12-14; kept only so the ledger test can state it); 'pd' = public domain (our chart); 'pattern' = a generated chord-tone pattern (songPattern.ts). */
  tier: 'own' | 'pd' | 'pattern';
  meter: number;
  minor?: boolean;
  melody: string;
  chart: string;
  /** Bar indices (0-based) where a new phrase starts, after bar 0. */
  phrases: number[];
  /** Bars where the chorus starts (graded louder than the verse, F13 L5). */
  chorus?: number;
  level: number;
  style: ChartStyle;
  bpm: number;
  /** The form, shown on the brief ("12-bar blues", "AABA, A section"). */
  form?: { en: string; he: string };
  /** The band's answers between the sung calls (same notation, rests where the singer sings; F14 L10). */
  answer?: string;
}

const PATTERN = { en: 'Generated chord-tone pattern (not a tune)', he: 'דפוס צלילי אקורד שנוצר אוטומטית (לא מנגינה)' };
const SPIRITUAL = { en: 'Traditional spiritual · our jazz chords', he: 'שיר עממי מסורתי · האקורדים שלנו' };

/** Bars (0-based) the singer sings in a call-and-answer song; the band answers in the others. */
const CALL_BARS = [0, 1, 4, 5, 8, 9];

/**
 * Note lengths of a generated pattern, by the same mechanical rule for every bar of four quarter notes (a, b, c, d):
 * 'halves' = the 1st and 3rd tones as half notes (room for the embellishing items); 'eighths' = a b c d c b a b as
 * eighth notes (the bebop-accent items need off-beat eighths). Bars of another shape (the held last bar) stay as they are.
 */
const FEELS: Record<string, 'halves' | 'eighths'> = { 'slow-harbor': 'halves', 'bop-line': 'eighths', 'bop-line-2': 'eighths' };
function feel(pattern: string, how: 'halves' | 'eighths' | undefined): string {
  if (!how) return pattern;
  return pattern
    .split(' | ')
    .map((bar) => {
      const t = bar.split(' ');
      if (t.length !== 4) return bar;
      return how === 'halves' ? `${t[0]}h ${t[2]}h` : [0, 1, 2, 3, 2, 1, 0, 1].map((i) => `${t[i]}e`).join(' ');
    })
    .join(' | ');
}

/**
 * Fills the melody of every generated-pattern song (songPattern.ts: the arpeggio of each bar's chords, no tune).
 * A song with `answer` (call and response) is split over the same pattern: the singer's bars and the band's bars.
 */
function withPatterns(songs: VoiceSong[]): VoiceSong[] {
  return songs.map((s) => {
    if (s.tier !== 'pattern') return s;
    const full = feel(patternFromChart(s.chart, s.meter, s.minor), FEELS[s.id]);
    if (s.id !== 'call-and-answer') return { ...s, melody: full };
    const bars = full.split(' | ');
    const rest = 'rw';
    return {
      ...s,
      melody: bars.map((b, i) => (CALL_BARS.includes(i) ? b : rest)).join(' | '),
      answer: bars.map((b, i) => (CALL_BARS.includes(i) ? rest : b)).join(' | '),
    };
  });
}

/** Pop-style songs (verse + chorus over common progressions): the on-ramp. */
export const POP_SONGS: VoiceSong[] = withPatterns([
  {
    id: 'morning-line',
    title: { en: 'Pop arpeggios, I–V–vi–IV', he: 'ארפג׳ים בפופ, I–V–vi–IV' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'C | G | Am | F | C | G | Am | F | F | G | C | Am | F | G | C | C',
    phrases: [4, 8, 12],
    chorus: 8,
    level: 1,
    style: 'pop',
    bpm: 92,
    form: { en: 'Verse + chorus, I–V–vi–IV', he: 'בית + פזמון, I–V–vi–IV' },
  },
  {
    id: 'paper-boats',
    title: { en: 'Pop arpeggios, ’50s changes', he: 'ארפג׳ים בפופ, מהלך שנות ה־50' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'C | Am | F | G | C | Am | F G | C | F | C | F | G | Am | F | G | C',
    phrases: [4, 8, 12],
    chorus: 8,
    level: 2,
    style: 'pop',
    bpm: 88,
    form: { en: "Verse + chorus, '50s changes", he: 'בית + פזמון, מהלך שנות ה־50' },
  },
  {
    id: 'city-rain',
    title: { en: 'Bossa arpeggios on sevenths', he: 'ארפג׳ים בבוסה על ספטאקורדים' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'Cmaj7 | Am7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 G7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | G7 | Fmaj7 | Em7 | Dm7 G7 | C6',
    phrases: [4, 8, 12],
    chorus: 8,
    level: 3,
    style: 'bossa',
    bpm: 104,
    form: { en: 'Verse + chorus, sevenths', he: 'בית + פזמון, ספטאקורדים' },
  },
  {
    id: 'northern-lights',
    title: { en: 'Rock arpeggios, i–VI–III–VII', he: 'ארפג׳ים ברוק, i–VI–III–VII' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    minor: true,
    melody: '', // generated below
    chart: 'Cm | Ab | Eb | Bb | Cm | Ab | Eb | G | Cm | Ab | Bb | G | Cm | Ab | Bb | Cm',
    phrases: [4, 8, 12],
    chorus: 8,
    level: 3,
    style: 'rock',
    bpm: 96,
    form: { en: 'Minor verse + chorus, i–VI–III–VII', he: 'בית ופזמון במינור, i–VI–III–VII' },
  },
]);

/** Jazz heads: our contrafacts over free forms, and spirituals with our jazz charts (F14, F15). */
export const JAZZ_HEADS: VoiceSong[] = withPatterns([
  {
    id: 'blue-window',
    title: { en: 'Blues arpeggios, 12 bars', he: 'ארפג׳ים בבלוז, 12 תיבות' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7',
    phrases: [4, 8],
    level: 3,
    style: 'swing',
    bpm: 100,
    form: { en: '12-bar blues', he: 'בלוז של 12 תיבות' },
  },
  {
    id: 'saints-jazz',
    title: { en: 'When the Saints (swing head)', he: 'כשהקדושים (ראש בסווינג)' },
    credit: SPIRITUAL,
    tier: 'pd',
    meter: 4,
    melody: 'r 1 3 4 | 5w | r 1 3 4 | 5w | r 1 3 4 | 5h 3h | 1h 3h | 2w | r 3 3 2 | 1w | 3h 5h | 5 4h. | rh 3 4 | 5h 3h | 1h 2h | 1w',
    chart: 'C6 | C6 | C6 | C6 | C6 | C6 | C6 Am7 | Dm7 G7 | C6 | C7 | F6 | Fm6 | C6 | Em7 A7 | Dm7 G7 | C6',
    phrases: [4, 8, 12],
    level: 2,
    style: 'swing',
    bpm: 112,
    form: { en: '16 bars, a New Orleans head', he: '16 תיבות, ראש בסגנון ניו אורלינס' },
  },
  {
    id: 'swing-low-jazz',
    title: { en: 'Swing Low (ballad head)', he: 'סווינג לואו (ראש בלדה)' },
    credit: SPIRITUAL,
    tier: 'pd',
    meter: 4,
    melody: '3 1h 3 | 1q. 1e 6,e 5,q. | 1e 1e 1e 1e 3e 3e 5 | 5w | 6e 5e 3h 5 | 1q. 1e 6,e 5,q. | 1e 1e 1e 1e 3e 3e 2 | 1h. 3 | 5 1e 5,e 1 1e 1e | 1e 1e 1 6,e 5,q. | 1e 1e 1e 1e 3e 3e 5 | 5h. 5 | 6e 5e 3 3 1 | 1e 1e 1e 1e 6,e 5,q. | 1e 1e 1e 1e 3e 3e 2 | 1w',
    chart: 'Cmaj7 | F6 C6 | C6 A7 | Dm7 G7 | Cmaj7 | F6 C6 | Am7 D7 | Dm7 G7 | Cmaj7 | F6 G7 | C6 A7 | Dm7 G7 | Cmaj7 | F6 C6 | Dm7 G7 | C6',
    phrases: [4, 8, 12],
    level: 3,
    style: 'swing',
    bpm: 84,
    form: { en: '16 bars, a spiritual in swing', he: '16 תיבות, שיר רוחני בסווינג' },
  },
  {
    id: 'corner-light',
    title: { en: 'Arpeggios on a minor ii–V cycle', he: 'ארפג׳ים על מעגל ii–V מינורי' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'Dm7 | G7 | Cmaj7 | Fmaj7 | Bm7b5 | E7 | Am6 | Am6',
    phrases: [4],
    level: 3,
    style: 'swing',
    bpm: 120,
    form: { en: 'A section on a minor ii–V cycle', he: 'חלק A על מעגל ii–V מינורי' },
  },
  {
    id: 'slow-harbor',
    title: { en: 'Ballad arpeggios, 8 bars', he: 'ארפג׳ים בבלדה, 8 תיבות' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'Cmaj7 | A7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | Cmaj7',
    phrases: [4],
    level: 3,
    style: 'ballad',
    bpm: 60,
    form: { en: 'Ballad, 8 bars', he: 'בלדה, 8 תיבות' },
  },
  {
    id: 'rio-gray',
    title: { en: 'Bossa arpeggios, 8 bars', he: 'ארפג׳ים בבוסה נובה, 8 תיבות' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7b9 | Dm7 | G7',
    phrases: [4],
    level: 3,
    style: 'bossa',
    bpm: 120,
    form: { en: 'Bossa nova, 8 bars', he: 'בוסה נובה, 8 תיבות' },
  },
  {
    id: 'fast-tracks',
    title: { en: 'Arpeggios on rhythm changes', he: 'ארפג׳ים על ריתם צ׳יינג׳ס' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'C A7 | Dm7 G7 | Em7 A7 | Dm7 G7 | Gm7 C7 | F F#dim7 | Em7 A7 | Dm7 G7',
    phrases: [4],
    level: 4,
    style: 'swing',
    bpm: 160,
    form: { en: 'Rhythm changes, A section', he: 'ריתם צ׳יינג׳ס, חלק A' },
  },
  {
    id: 'minor-street',
    title: { en: 'Minor blues arpeggios', he: 'ארפג׳ים בבלוז מינורי' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    minor: true,
    melody: '', // generated below
    chart: 'Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7',
    phrases: [4, 8],
    level: 4,
    style: 'swing',
    bpm: 112,
    form: { en: 'Minor blues', he: 'בלוז מינורי' },
  },
  {
    id: 'bop-line',
    title: { en: 'Chord tones on ii–V–I', he: 'צלילי אקורד על ii–V–I' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'Dm7 | G7 | Cmaj7 | Cmaj7',
    phrases: [],
    level: 4,
    style: 'swing',
    bpm: 120,
    form: { en: 'Chord tones, quarter notes', he: 'צלילי אקורד, רבעים' },
  },
  {
    id: 'bop-line-2',
    title: { en: 'Chord tones on iii–VI–ii–V', he: 'צלילי אקורד על iii–VI–ii–V' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7',
    phrases: [],
    level: 4,
    style: 'swing',
    bpm: 120,
    form: { en: 'Chord tones, quarter notes', he: 'צלילי אקורד, רבעים' },
  },
]);

/**
 * VOICE_CURRICULUM P2. Reading melodies (F9 L8: read over the band, never heard first) and lead sheets (F9 L9: swung
 * eighths, syncopation, ties written "~"), an AABA chorus (F14 L9) and a 12-bar blues call and response with the
 * band's answers (F14 L10). Since 2026-12-14 the sight-reading tunes are public domain and the rest are generated patterns.
 */
export const P2_SONGS: VoiceSong[] = withPatterns([
  {
    id: 'read-first-light',
    title: { en: 'Ode to Joy', he: 'האודה לשמחה' },
    credit: { en: 'Beethoven (1824) · public domain · our chords', he: 'בטהובן (1824) · נחלת הכלל · האקורדים שלנו' },
    tier: 'pd',
    meter: 4,
    melody: '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3q. 2e 2h | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2q. 1e 1h',
    chart: 'C | G | C | C G | C | G | C | G C',
    phrases: [4],
    level: 2,
    style: 'ballad',
    bpm: 80,
    form: { en: 'Reading, 8 bars', he: 'קריאה, 8 תיבות' },
  },
  {
    id: 'read-quiet-road',
    title: { en: 'Hänschen klein', he: 'יונתן הקטן' },
    credit: { en: 'German folk tune · public domain · our chords', he: 'מנגינה עממית גרמנית · נחלת הכלל · האקורדים שלנו' },
    tier: 'pd',
    meter: 4,
    melody: '5 3 3h | 4 2 2h | 1 2 3 4 | 5 5 5h | 5 3 3h | 4 2 2h | 1 3 5 5 | 1w',
    chart: 'C | G | C | C | C | G | C G | C',
    phrases: [4],
    level: 2,
    style: 'pop',
    bpm: 84,
    form: { en: 'Reading, 8 bars', he: 'קריאה, 8 תיבות' },
  },
  {
    id: 'read-grey-morning',
    title: { en: 'Reading arpeggios in minor', he: 'קריאת ארפג׳ים במינור' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    minor: true,
    melody: '', // generated below
    chart: 'Cm | Fm G | Cm | Cm | Fm | Bb | Cm G | Cm',
    phrases: [4],
    level: 3,
    style: 'ballad',
    bpm: 76,
    form: { en: 'Reading in minor, 8 bars', he: 'קריאה במינור, 8 תיבות' },
  },
  {
    id: 'read-three-steps',
    title: { en: 'Mary Had a Little Lamb', he: 'למרי היה כבש קטן' },
    credit: { en: 'Lowell Mason (1830s) · public domain · our chords', he: 'לואל מייסון (שנות ה־1830) · נחלת הכלל · האקורדים שלנו' },
    tier: 'pd',
    meter: 4,
    melody: '3q. 2e 1 2 | 3 3 3h | 2 2 2h | 3 5 5h | 3q. 2e 1 2 | 3 3 3 3 | 2 2 3 2 | 1w',
    chart: 'C | C | G | C | C | C | G | C',
    phrases: [4],
    level: 3,
    style: 'pop',
    bpm: 84,
    form: { en: 'Reading dotted rhythms, 8 bars', he: 'קריאת מקצבים מנוקדים, 8 תיבות' },
  },
  {
    id: 'lead-night-walk',
    title: { en: 'Lead-sheet arpeggios, 8 bars', he: 'ארפג׳ים בדף אקורדים, 8 תיבות' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'C6 | A7 | Dm7 | G7 | C6 | A7 | Dm7 G7 | C6',
    phrases: [4],
    level: 4,
    style: 'swing',
    bpm: 104,
    form: { en: 'Lead sheet: chord tones, 8 bars', he: 'דף אקורדים: צלילי אקורד, 8 תיבות' },
  },
  {
    id: 'lead-corner-swing',
    title: { en: 'Lead-sheet arpeggios, I–vi–ii–V', he: 'ארפג׳ים בדף אקורדים, I–vi–ii–V' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'Cmaj7 | Am7 | Dm7 | G7 | Cmaj7 | Dm7 | G7 | C6',
    phrases: [4],
    level: 4,
    style: 'swing',
    bpm: 112,
    form: { en: 'Lead sheet: chord tones, 8 bars', he: 'דף אקורדים: צלילי אקורד, 8 תיבות' },
  },
  {
    id: 'lead-late-train',
    title: { en: 'Lead-sheet arpeggios, blues', he: 'ארפג׳ים בדף אקורדים, בלוז' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'C7 | C7 | F7 | C7 | F7 | F7 | C7 G7 | C7',
    phrases: [4],
    level: 4,
    style: 'swing',
    bpm: 100,
    form: { en: 'Lead sheet: chord tones on a blues', he: 'דף אקורדים: צלילי אקורד על בלוז' },
  },
  {
    id: 'lantern-street',
    title: { en: 'AABA arpeggios, 32 bars', he: 'ארפג׳ים ב־AABA, 32 תיבות' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart:
      'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | Cmaj7 | ' +
      'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | Cmaj7 | ' +
      'Gm7 | C7 | Fmaj7 | Fmaj7 | Am7 | D7 | Dm7 | G7 | ' +
      'Cmaj7 | Am7 | Dm7 | G7 | Em7 | A7 | Dm7 G7 | C6',
    phrases: [8, 16, 24],
    level: 4,
    style: 'swing',
    bpm: 132,
    form: { en: 'AABA, 32 bars', he: 'AABA, 32 תיבות' },
  },
  {
    id: 'call-and-answer',
    title: { en: 'Blues call and answer, arpeggios', he: 'שאלה ותשובה בבלוז, ארפג׳ים' },
    credit: PATTERN,
    tier: 'pattern',
    meter: 4,
    melody: '', // generated below
    chart: 'C7 | F7 | C7 | C7 | F7 | F7 | C7 | A7 | Dm7 | G7 | C7 A7 | Dm7 G7',
    phrases: [4, 8],
    level: 4,
    style: 'swing',
    bpm: 108,
    form: { en: '12-bar blues, call and response', he: 'בלוז של 12 תיבות, שאלה ותשובה' },
  },
]);

const LANTERN = P2_SONGS.find((s) => s.id === 'lantern-street')!;
/**
 * F14 L9 (P3): Lantern Street's pattern with an 8-bar verse chart (also a generated pattern), sung colla voce before
 * the AABA chorus in time. The verse ends on the dominant, so the count-in leads straight into the chorus.
 */
export const VERSE_SONGS: VoiceSong[] = withPatterns([
  {
    ...LANTERN,
    id: 'lantern-street-verse',
    title: { en: 'AABA arpeggios with a verse, 40 bars', he: 'ארפג׳ים ב־AABA עם בית, 40 תיבות' },
    melody: '',
    chart: 'Fmaj7 | Em7 | Dm7 | G7 | Am7 | D7 | Dm7 G7 | G7 | ' + LANTERN.chart,
    phrases: [4, 8, 16, 24, 32],
    form: { en: 'Verse (colla voce) + AABA chorus, 40 bars', he: 'בית (קולה ווצ׳ה) + פזמון AABA, 40 תיבות' },
  },
]);

// STAGE C (AUDIT-6 §3.5): the Quick Study tunes and the non-jazz style studies (voiceTopSongs.ts).
export const VOICE_SONGS: VoiceSong[] = [...POP_SONGS, ...JAZZ_HEADS, ...P2_SONGS, ...VERSE_SONGS, ...VOICE_TOP_SONGS, ...AUDIT7_SONGS];
