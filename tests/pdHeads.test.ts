// Public-domain heads (docs/AUDIT-DEPTH-3.md §3): served PD melodies are PD worldwide and carry the PD source they were
// checked against note for note (a Mutopia Project LilyPond file with a "Public Domain" licence line).
import { describe, expect, it } from 'vitest';
import { HEADS, servedHeads } from '../src/content/heads';
import { parseMelody } from '../src/engine/heads';
import { chartVChord, VQ_DEF } from '../src/engine/bebopVocab';
import { parseChart } from '../src/engine/charts';

/** The first bar of each checked melody (MIDI): a regression anchor against the source. */
const FIRST_BAR: Record<string, number[]> = {
  // G4 G4 G4 G4 B♭4 G4 ("Hard times …" verse, after the E♭ F pickup)
  'hard-times': [67, 67, 67, 67, 70, 67],
  // C5 C5 C5 C5 ("There's music in the air", after the E♭ pickup)
  'music-in-the-air': [72, 72, 72, 72],
};

describe('public-domain heads', () => {
  const pd = servedHeads().filter((h) => h.licence.kind === 'pd-worldwide');
  it('at least two PD melodies are served', () => {
    expect(pd.length).toBeGreaterThanOrEqual(2);
  });
  it('PD worldwide: every composer died 1955 or earlier, published 1930 or earlier, a PD-licensed source URL', () => {
    for (const h of pd) {
      if (h.licence.kind !== 'pd-worldwide') continue;
      expect(h.licence.published, h.id).toBeLessThanOrEqual(1930);
      for (const c of h.licence.composers) expect(c.died, `${h.id} ${c.name}`).toBeLessThanOrEqual(1955);
      expect(h.licence.source, h.id).toMatch(/^https:\/\/www\.mutopiaproject\.org\/ftp\/.+\.ly/);
      expect(h.licence.source, h.id).toContain('Public Domain');
    }
  });
  it('every bar 4 beats; the first bar matches the source', () => {
    for (const h of pd) {
      const p = parseMelody(h.melody!);
      expect(p.errors, h.id).toEqual([]);
      p.barBeats.forEach((b, i) => expect(b, `${h.id} bar ${i + 1}`).toBeCloseTo(4, 6));
      expect(FIRST_BAR[h.id], `${h.id}: add its first bar to FIRST_BAR`).toBeTruthy();
      expect(p.notes.filter((n) => n.beat < 4 - 1e-6).map((n) => n.pitch), h.id).toEqual(FIRST_BAR[h.id]);
    }
  });
  it('appended after the earlier heads (option order kept)', () => {
    const ids = HEADS.map((h) => h.id);
    // slots 0-4 held the five app melodies: they hold five folk tunes now (the stored item ids of the melody drills stay valid);
    // the PD standards (charts only) and the two checked PD melodies keep their slots; the five charts come after; the two verified US-PD standards with a melody (14.8) are appended last.
    expect(ids).toEqual(['yankee', 'jingle', 'deck-halls', 'korobeiniki', 'swing-low', 'indiana', 'love-me-or-leave-me', 'mean-to-me', 'my-blue-heaven', 'hard-times', 'music-in-the-air', 'corner-bench', 'long-way-round', 'back-porch', 'night-ferry', 'quiet-hours', 'what-is-this-thing-called-love', 'i-got-rhythm-1930',
      // verified US-PD tunes with a melody, 2026-12-17 (appended in this order)
      'dinah', 'rose-room', 'softly-as-in-a-morning-sunrise',
      // second batch, 2026-12-17
      'the-man-i-love', 'after-youve-gone', 'star-dust', 'embraceable-you', 'blue-skies', 'lover-come-back-to-me', 'avalon',
      // the Creole Jazz Band tunes, 2026-12-17: four US-PD tunes with a composer, three traditional (pd-folk)
      'arkansas-blues', 'st-louis-blues', 'aunt-hagars-blues', 'under-the-bamboo-tree', 'when-the-saints', 'down-by-the-riverside', 'careless-love',
      // 2026-12-17, after the S6 re-test with the max-of-axes score
      'oh-lady-be-good',
      // Creole Jazz Band tunes for the easy levels, 2026-12-17
      'i-shall-not-be-moved', 'over-in-the-glory-land', 'when-ragtime-rosie-ragged-the-rosary',
      // 2026-12-18: the three tunes the shell planner now plans in every key (phrase-opening register changes)
      'more-than-you-know', 'tea-for-two', 'but-not-for-me']);
  });

  it('served: both US-PD standards are in servedHeads, with every bar sum exact (triplets of 0.6666667 sum to whole beats, no float drift)', () => {
    const pdUs = HEADS.filter((h) => h.licence.kind === 'pd-us');
    expect(pdUs.length).toBe(2 + 3 + 7 + 4 + 1 + 1 + 3); // the two first tunes + the 2026-12-17 batch (the second batch is 7 of its 12: five stay out, see the changelog)
    for (const h of pdUs) {
      expect(servedHeads(), h.id).toContain(h);
      const { notes, barBeats } = parseMelody(h.melody!);
      expect(barBeats.every((b) => Number.isInteger(b)), h.id).toBe(true);
      for (const n of notes) expect(Number.isInteger(n.beat * 96), `${h.id} ${n.beat}`).toBe(true);
    }
    // three written triplet eighths fill exactly one bar-half: the bar after them starts on the beat
    const p = parseMelody('C5:0.6666667 D5:0.6666667 E5:0.6666667 F5:2 | G5:4');
    expect(p.notes[3].beat).toBe(2);
    expect(p.notes[4].beat).toBe(4);
    expect(p.notes[4].beat % 4).toBe(0);
  });
  it('a line over a chart targets the chart chord\'s own tones: a triad is not a 6th chord, Fm(maj7) lands on its major 7th, an augmented chord on its raised 5th', () => {
    const c = (sym: string) => parseChart(sym).chords[0];
    const tones = (sym: string) => {
      const v = chartVChord({ ...c(sym), beats: 4 });
      return (v.tones ?? VQ_DEF[v.q].ct.slice(0, 4)).slice().sort((a, b) => a - b);
    };
    expect(tones('C')).toEqual([0, 4, 7]);
    expect(tones('Am')).toEqual([0, 3, 7]);
    expect(tones('Gaug')).toEqual([0, 4, 8]);
    expect(tones('Fm(maj7)')).toEqual([0, 3, 7, 11]);
    expect(tones('Cmaj7')).toEqual([0, 4, 7, 11]);
    expect(tones('G7')).toEqual([0, 4, 7, 10]);
    // a seventh chord keeps its template (no override carried)
    expect(chartVChord({ ...c('Dm7'), beats: 4 }).tones).toBeUndefined();
  });
});
