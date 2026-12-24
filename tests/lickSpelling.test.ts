import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { isMinorLick, lickById, lickChart, lickDrill, LICKS, lineLicks, type Lick } from '../src/engine/licks';
import { phraseByEar, phraseFor, phraseLick, phrasesOfMelody, type Phrase } from '../src/engine/transcribe';
import { phraseOfMine } from '../src/engine/mySong';
import { songDrill } from '../src/engine/drills/songDrills';
import { SONGBOOK } from '../src/content/songbook';
import { generate } from '../src/engine/drills/generate';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { keyPcOf } from '../src/engine/drills/analyze';
import { spellIn } from '../src/engine/aids';
import { parseChord } from '../src/engine/charts';
import { spellScale } from '../src/engine/keyTheory';
import { keyTonicName } from '../src/engine/keyNames';
import { takeKeyOf } from '../src/engine/improv/spelling';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

// Coordinator 2026-12-24: the library's licks, My song and the transcription coach have one staff, lickDrill's, named by the key signature
// alone: the raised 7th of A minor stood as A♭. They read improv/spelling.ts now, as Encore does (tests/encoreSpelling.test.ts).

const KEYS = Array.from({ length: 12 }, (_, i) => i);
const plain = (m: number, d: Drill): string => {
  const s = spellIn(m, keyPcOf(d.keySig), d.sharps);
  return s.letter + (s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : '');
};
/** The names on the drill's staff, in time. */
const staffNames = (d: Drill): string[] => drillPiece(d).piece.notes.slice().sort((a, b) => a.start - b.start).map((n) => n.spell ?? plain(n.midi, d));
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = (n: string) => ((PC[n[0]] + [...n.slice(1)].reduce((a, c) => a + ({ '♯': 1, '♭': -1, '𝄪': 2, '𝄫': -2 })[c]!, 0)) % 12 + 12) % 12;

describe('a library lick is named by its chords and its key', () => {
  it('in A minor the V7’s 3rd is G♯, never A♭; the ♭9 of E7 is F', () => {
    const names = staffNames(lickDrill(lickById('min-arp')!, 9));
    expect(names).toEqual(['B', 'D', 'F', 'A', 'G♯', 'F', 'D', 'B', 'C']);
  });
  it.each(KEYS)('minor licks, key %i: the leading note over V is the raised 7th’s letter', (k) => {
    const lead = spellScale(keyTonicName(k, true), [0, 2, 3, 5, 7, 8, 11])[6];
    for (const l of LICKS.filter((x) => x.ctx === 'minor-251')) {
      const names = staffNames(lickDrill(l, k));
      l.notes.forEach((n, i) => (((n[0] % 12) + 12) % 12 === 11 ? expect(names[i], `${l.id} note ${i + 1}`).toBe(lead) : 0));
    }
  });
  it('every library lick in every key: each name is its own note, and each chord’s notes keep the letters of the chord', () => {
    const LETTERS = 'CDEFGAB';
    for (const l of LICKS)
      for (const k of KEYS) {
        const d = lickDrill(l, k);
        const names = staffNames(d);
        d.notes.forEach((n, i) => expect(pcOf(names[i]), `${l.id} ${k}`).toBe(n.pitch % 12));
        // the chart says the chord its notes are named in
        const chart = lickChart(l, k).join(' ').split(/\s+/).filter((c) => c !== '%');
        expect(chart).toHaveLength(l.chords.length);
        chart.forEach((c, i) => expect(parseChord(c)?.root, `${l.id} ${k} ${c}`).toBe((l.chords[i][0] + k + 12) % 12));
        let at = 0;
        l.chords.forEach((c, ci) => {
          l.notes.forEach((n, i) => {
            if (n[1] < at - 1e-6 || n[1] >= at + c[2] - 1e-6) return;
            const x = (((n[0] - c[0]) % 12) + 12) % 12;
            const deg = x === 0 ? 0 : (x === 3 && !['7', 'alt', '7b9', 'blues7', 'maj7', '6'].includes(c[1])) || x === 4 ? 2 : x === 7 ? 4 : null;
            if (deg !== null) expect((LETTERS.indexOf(names[i][0]) - LETTERS.indexOf(chart[ci][0]) + 7) % 7, `${l.id} ${k}: ${names[i]} in ${chart[ci]}`).toBe(deg);
          });
          at += c[2];
        });
      }
  });
  it('a line of a technique family keeps the family’s own written names', () => {
    for (const l of lineLicks().filter((_, i) => i % 7 === 0))
      for (const k of [0, 9]) expect(lickDrill(l, k).notes.map((n) => n.spell)).toEqual(generate({ ...(l.src!.spec as unknown as DrillSpec), key: k }).notes.map((n) => n.spell));
  });
});

describe('My song and the transcription coach', () => {
  const mine = (minor: boolean) => phraseOfMine({ start: 0, end: 4, notes: [69, 68, 69, 72, 71].map((midi, i) => ({ midi, start: i, dur: 0.9 })) } as unknown as Parameters<typeof phraseOfMine>[0], 9, 60, 'ms-1', minor);
  it('a phrase of my song in A minor: its own signature, G♯, and no invented chord over it', () => {
    const d = phraseByEar(mine(true), 'piano', null);
    expect(d.keySig).toBe('C');
    expect(staffNames(d)).toEqual(['A', 'G♯', 'A', 'C', 'B']);
    expect(d.chart).toBeUndefined();
    expect(d.modes).toEqual(['ear']);
    // the pitches are the song's
    expect(d.notes.map((n) => n.pitch % 12)).toEqual([9, 8, 9, 0, 11]);
  });
  it('a phrase in A major is as before', () => {
    const d = phraseByEar(mine(false), 'piano', null);
    expect(d.keySig).toBe('A');
    expect(staffNames(d)).toEqual(['A', 'G♯', 'A', 'C', 'B']);
  });
  it('a minor tune of the songbook is transcribed in its minor key', () => {
    const s = SONGBOOK.find((x) => x.id === 'hevenu')!;
    const mel = songDrill(s, 'melody');
    expect(takeKeyOf(mel).minor).toBe(true);
    const ps = phrasesOfMelody({ id: 'x', title: s.title, notes: mel.notes.map((n) => ({ midi: n.pitch, beat: n.beat, dur: n.dur })), key: mel.spec.key, minor: takeKeyOf(mel).minor, bpm: 80 });
    for (const p of ps) expect(phraseByEar(p, 'piano', null).keySig).toBe('F');
  });
  it('the coach’s own phrases: every level, the names are the notes, and a chord row only where the phrase has chords', () => {
    for (let lv = 1; lv <= 9; lv++)
      for (let seed = 0; seed < 25; seed++) {
        const p: Phrase = phraseFor(lv, seed * 37);
        const own: Lick = phraseLick(p, `tx-${p.id}`);
        const d = phraseByEar(p, 'piano', null, own);
        const names = staffNames(d);
        d.notes.forEach((n, i) => expect(pcOf(names[i])).toBe(n.pitch % 12));
        expect(!!d.chart).toBe(!!p.chords);
        if (p.minor) expect(isMinorLick(own), p.id).toBe(true);
      }
  });
});
