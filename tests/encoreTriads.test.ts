import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { chartChords, qualityOf } from '../src/engine/encore/library';
import { phraseChart, phraseDrill } from '../src/engine/encore/phrase';
import { phraseMusicXml } from '../src/engine/encore/musicxml';
import { shellLh, SHELL_TONES } from '../src/engine/encore/shells';
import { parseMusicXml } from '../src/engine/piece/score';
import { parseChord } from '../src/engine/charts';
import { chordFam, LICK_Q, lickProblems, phraseNames, type Lick, type LickChord } from '../src/engine/licks';

// Coordinator 2026-12-24: a phrase played over a plain Am was saved to Encore as Am7 (only 7th and 6th chords had a name there). The chord
// is kept and shown as it was; a phrase already stored keeps the chords it was stored with.

const lick = (chords: LickChord[], x: Partial<Lick> = {}): Lick => ({ id: 'enc-tri', v: 3, ctx: 'free', level: 3, name: { en: 'S', he: 'S' }, own: true, chords, notes: [[0, 0, 1], [3, 1, 1], [7, 2, 1], [12, 3, 1]], meter: 4, swing: 0.5, homeKey: 9, minor: true, instrument: 'piano', playedBpm: 90, ...x });
const TRIADS = ['Am', 'C', 'Bdim', 'Caug', 'Gsus4', 'Dsus2'];

describe('a phrase over a triad keeps the triad', () => {
  it('Am is stored as Am, with its own notes, in the home key and in the others', () => {
    const [am] = chartChords('Am', 9, 4);
    expect(LICK_Q[am[1]].ct).toEqual([0, 3, 7]);
    const l = lick([am]);
    expect(phraseChart(l, 9)).toEqual(['Am']);
    expect(phraseChart(l, 0)).toEqual(['Cm']);
    expect(phraseDrill(l, 9).chart).toEqual(['Am']);
    // the 7th is not its chord note
    expect(phraseDrill(lick([am], { notes: [[0, 0, 1], [10, 1, 1], [3, 2, 1]] }), 9).notes.map((n) => n.chordTone)).toEqual([true, false, true]);
  });
  it.each([...TRIADS, 'G7sus4', 'Am(maj7)'])('%s: the same notes stored, shown, exported and read back', (sym) => {
    const c = parseChord(sym)!;
    const pcs = [...new Set(c.iv.map((x) => x % 12))].sort((a, b) => a - b);
    const ch = chartChords(sym, 0, 4);
    expect([...LICK_Q[ch[0][1]].ct].sort((a, b) => a - b), sym).toEqual(pcs);
    const l = lick(ch, { minor: false, homeKey: 0 });
    for (let k = 0; k < 12; k++) {
      const shown = parseChord(phraseChart(l, k)[0])!;
      expect([shown.root, [...new Set(shown.iv.map((x) => x % 12))].sort((a, b) => a - b)]).toEqual([(c.root + k) % 12, pcs]);
      expect(phraseNames(l, k)!.rh.every(Boolean)).toBe(true);
    }
    expect(phraseMusicXml(l, { key: 0 })).not.toContain('>other<');
    expect(parseMusicXml(phraseMusicXml(l, { key: 0 })).chords?.length ?? 1).toBeGreaterThan(0);
    expect(lickProblems(l).some((e) => e.startsWith('unknown'))).toBe(false);
  });
  it('sevenths and sixths are stored as before; a phrase stored as Am7 stays Am7', () => {
    for (const [s, q] of [['Am7', 'm7'], ['Cmaj7', 'maj7'], ['C6', '6'], ['Cm6', 'm6'], ['G7', '7'], ['G9', '7'], ['G7b9', '7b9'], ['G7alt', 'alt'], ['G7#9', '7'], ['Bm7b5', 'hd7'], ['Bdim7', 'dim7'], ['C69', '6'], ['Cmaj9', 'maj7']])
      expect(qualityOf(parseChord(s)!.iv), s).toBe(q);
    expect(phraseChart(lick([[0, 'm7', 4]]), 9)).toEqual(['Am7']);
  });
  it('one row of the chord table is enough: a shell, a family and a name for each quality', () => {
    for (const q of Object.keys(LICK_Q)) {
      expect(SHELL_TONES[q], q).toBeTruthy();
      expect(LICK_Q[q].ct, q).toContain(SHELL_TONES[q].third);
      expect(chordFam(q), q).toBeTruthy();
      expect(parseChord(`C${LICK_Q[q].sym}`), q).toBeTruthy();
    }
    // a triad's shell is its root and 3rd: no 7th is added
    expect(new Set(shellLh({ chords: [[0, 'm', 4]], homeKey: 9 }).map((n) => ((n[0] % 12) + 12) % 12))).toEqual(new Set([0, 3]));
  });
});
