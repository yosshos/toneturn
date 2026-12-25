// The chords of a generated chart, and the notes under them, by the one naming (reviewer 3 and the coordinator, 2026-12-25): under six
// flats a ii–V–i read Fm7♭5 – A♯7♭9 – D♯m6, and an A7 stood on the staff as G B♭ D♭ G♭. The key's own letters for its own chords; a
// chord's notes in thirds from its root's letter. Names only: 96,598 drills compared, no pitch and no quality moved.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { spellIn } from '../src/engine/aids';
import { keyPcOf } from '../src/engine/drills/analyze';
import { namedChart } from '../src/engine/drills/chartNames';
import { chartKind } from '../src/engine/drills/chartDrills';
import { cachedDrill, familyById } from '../src/engine/drills/plan';
import type { Drill, FamilyId } from '../src/engine/drills/types';

const F: Record<string, number> = { Gb: -6, Db: -5, Ab: -4, Bb: -2, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 };
const chart = (sig: string, s: string, minor = false): string => namedChart(s.split('|'), { fifths: F[sig], minor }).join('|');
const drill = (level: string, key: number, pick: (s: Record<string, unknown>) => boolean = () => true): Drill => {
  const lv = familyById(level.replace(/-\d+$/, '') as FamilyId)!.levels.find((l) => l.id === level)!;
  return cachedDrill({ ...lv.specs.find((s) => pick(s as never))!, key } as never);
};
const name = (d: Drill, n: Drill['notes'][number]): string => {
  const s = spellIn(n.pitch, keyPcOf(d.keySig), d.sharps);
  return n.spell ?? s.letter + (s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : '');
};

describe('the chords of a chart', () => {
  it("the key's own chords have the key's letters", () => {
    expect(chart('Gb', 'Fm7♭5|A♯7♭9|D♯m6', true)).toBe('Fm7♭5|B♭7♭9|E♭m6');
    expect(chart('Gb', 'G♯m7|C♯7|F♯maj7|Bmaj7')).toBe('A♭m7|D♭7|G♭maj7|C♭maj7');
    expect(chart('E', 'G♭m7|B7|Emaj7|D♭m7')).toBe('F♯m7|B7|Emaj7|C♯m7');
    expect(chart('Gb', 'G♯m7/C♯|C♯7|F♯/A♯')).toBe('A♭m7/D♭|D♭7|G♭/B♭');
    expect(chart('A', 'Amaj7 F#m7|D♭m7 F#7')).toBe('Amaj7 F#m7|C#m7 F#7');
  });
  it('a borrowed chord written sharp is written flat', () => {
    expect(chart('G', 'Am7|G♯7|Gmaj7')).toBe('Am7|A♭7|Gmaj7');
    expect(chart('C', 'Fm7 A♯7|Cmaj7')).toBe('Fm7 B♭7|Cmaj7');
  });
  it('what goes to another key keeps its letters, and so does what was right', () => {
    for (const [sig, s] of [
      ['Bb', 'B♭maj7|C♯m7 F♯7|Bmaj7'], ['C', 'F♯m7 B7|Emaj7 A7'], ['G', 'G7  C7|F7  B♭7|E♭7  A♭7|D♭7  F♯7|B7  E7|A7  D7|G7'], ['A', 'Amaj7 C7|Fmaj7 Ab7|Dbmaj7'], ['A', 'D#m7 G#7|C#m7 F#7|Bm7 E7|Amaj7'],
      ['C', 'C7|F7|F♯°7|C7'], ['A', 'Bm A/C♯ B/D♯|E'], ['D', 'Em7 A7|Dmaj7 E♭7|Dmaj7'],
    ]) expect(chart(sig, s), s).toBe(s);
  });
  it('a whole tune is in its key too, however many roots it has', () => {
    expect(chart('Gb', 'F♯maj7|Fm7♭5 A♯7|D♯m7|E♭m7|A♭m7|D♭7|G♭maj7|Bmaj7|Fm7♭5 E7|G7|Adim7')).toBe('G♭maj7|Fm7♭5 B♭7|E♭m7|E♭m7|A♭m7|D♭7|G♭maj7|C♭maj7|Fm7♭5 E7|G7|Adim7');
    expect(drill('k-gig-12', 3).chart!.join('|')).not.toMatch(/[A-G]♯(maj|m|7)/);
  });
  it('the title names what the chart names', () => {
    const d = drill('b-tpair-1', 1);
    expect(d.title.en).toContain(d.chart![0]);
    expect(d.title.en).toMatch(/^E \+ F♯ over C♯m7/);
  });
  it('a chord that stays has one name, and a ii goes with its V', () => {
    expect(chart('D', 'Fm7|A#7|D#maj7|D#maj7|D#m7|G#7|C#maj7')).toBe('Fm7|A#7|D#maj7|D#maj7|D#m7|G#7|C#maj7');
    expect(chart('G', 'Gmaj7|Dbm7 Gb7|Bmaj7|Am7 D7')).toBe('Gmaj7|C#m7 F#7|Bmaj7|Am7 D7');
    expect(drill('k-ctone-4', 7, (s) => s.option === 1).title.en).toContain('B♯ = ♯9 of A7');
  });
  it('in the drills: E♭ minor and G♭, on the piano and the bass, chart and title', () => {
    expect(drill('k-vocab-5', 3, (s) => s.option === 13).chart!.join('|')).toMatch(/^Fm7♭5\|B♭7♭9\|E♭m6/);
    const bass = familyById('b-bebop' as FamilyId)!.levels[0].specs.map((s) => cachedDrill({ ...s, key: 6 } as never).chart!.join('|'));
    expect(bass.some((c) => /^A♭m7\|D♭7\|G♭maj7/.test(c)), bass.join(' ; ')).toBe(true);
    expect(bass.join('|')).not.toContain('♯');
    expect(drill('harris-13', 7).title.en).toMatch(/H13: F♯°7/);
    expect(drill('g-harris-6', 11).title.en).toMatch(/A♯°7$/);
  });
});

describe('the notes of a printed chord', () => {
  it('in thirds from its root: C♯ in A7 and F♯ as its 13th in Stella (B♭)', () => {
    // (the standard's own voicing drill, as its tune page asks for it)
    const d = Array.from({ length: 12 }, (_, key) => cachedDrill({ family: 'voicings', kind: chartKind('std:stella', 'rootless', 'whole'), hands: 'L', key } as never)).find((x) => x.keySig === 'Bb')!;
    const a7 = d.chart!.findIndex((b) => b === 'A7') * 4;
    const names = new Set(d.notes.filter((n) => n.beat >= a7 && n.beat < a7 + 2 && [1, 6].includes(n.pitch % 12)).map((n) => name(d, n)));
    expect([...names].every((x) => ['C♯', 'F♯'].includes(x)), [...names].join(' ')).toBe(true);
    expect(names.size).toBeGreaterThan(0);
  });
  const chordsOf = (d: Drill): string[] => [...new Set(d.notes.map((n) => n.beat))].map((b) => d.notes.filter((n) => n.beat === b).map((n) => name(d, n)).join(' '));
  it("Harris's four keys from one diminished chord: B7 and E6 in B♭, D♭7 and G♭6 in C, three chords in a bar too", () => {
    for (const option of [0, 1]) {
      expect(chordsOf(drill('k-dimcol-1', 10, (s) => s.option === option)).join('|')).toMatch(option ? /A B D♯ F♯\|G♯ B C♯ E/ : /A B D♯ F♯/);
      expect(chordsOf(drill('k-dimcol-1', 0, (s) => s.option === option)).join('|')).toMatch(option ? /C♭ D♭ F A♭\|B♭ D♭ E♭ G♭/ : /C♭ D♭ F A♭/);
    }
  });
  it('the secondary dominants of a cadence: V7/V in C minor has an F♯, V7/iii in C a D♯; an augmented 6th keeps its own names', () => {
    const cad = (kind: string, key: number, minor = false) => chordsOf(cachedDrill({ family: 'cadences', kind, hands: 'RL', key, ...(minor ? { minor: true } : {}) } as never)).join('|');
    expect(cad('cadence-v7v', 0, true)).toMatch(/F♯/);
    expect(cad('cadence-v7v', 0, true)).not.toMatch(/G♭/);
    expect(cad('cadence-secdom2', 0)).toMatch(/D♯/);
    expect(cad('cadence-aug6', 0)).toMatch(/F♯/);
  });
});
