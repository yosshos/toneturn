import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { phraseDrill, phrasePitches } from '../src/engine/encore/phrase';
import { phraseMusicXml } from '../src/engine/encore/musicxml';
import { parseMusicXml } from '../src/engine/piece/score';
import { parseChord } from '../src/engine/charts';
import { keyPcOf } from '../src/engine/drills/analyze';
import { spellIn } from '../src/engine/aids';
import { spellScale } from '../src/engine/keyTheory';
import { keyTonicName } from '../src/engine/keyNames';
import { drillPiece } from '../src/engine/notation/drillPiece';
import type { Drill } from '../src/engine/drills/types';
import type { Lick, LickChord } from '../src/engine/licks';

// Coordinator 2026-12-24: a phrase sent to Encore was named by the key signature alone, on its staff (A♭ in A minor) and in its MusicXML
// (F for the E♯ of F♯ minor). Both read engine/improv/spelling.ts now, by the phrase's own chords and key; a phrase without chords as before.

const KEYS = Array.from({ length: 12 }, (_, i) => i);
const HARM = [0, 2, 3, 5, 7, 8, 11];
const MAJ = [0, 2, 4, 5, 7, 9, 11];
const phrase = (minor: boolean, chords: LickChord[], semis: number[], x: Partial<Lick> = {}): Lick => ({
  id: 'enc-sp', v: 3, ctx: 'free', level: 3, name: { en: 'S', he: 'S' }, own: true, chords, notes: semis.map((s, i) => [s, i, 1]), meter: 4, swing: 0.5, homeKey: 0, instrument: 'piano', playedBpm: 90, ...(minor ? { minor } : {}), ...x,
});
/** i | V7 | iv | V7♭9 | i: the raised 7th over i and over V7, the ♭9 and ♭13, and the whole scale; the left hand holds V7's 3rd too. */
const MINOR = phrase(true, [[0, 'm7', 4], [7, '7', 4], [5, 'm7', 4], [7, '7b9', 4], [0, 'm6', 4]], [0, 11, 12, 7, 11, 14, 5, 7, 5, 8, 12, 5, 11, 8, 3, 7, 0, 3, 9, 11], { lh: [[0, 0, 4], [11, 4, 4], [5, 8, 4], [11, 12, 4], [0, 16, 4]] });
const MINOR_AT = [0, 6, 0, 4, 6, 1, 3, 4, 3, 5, 0, 3, 6, 5, 2, 4, 0, 2, -9, 6];
const MAJOR = phrase(false, [[2, 'm7', 4], [7, '7', 4], [0, 'maj7', 4], [9, '7b9', 4]], [2, 5, 9, 12, 11, 7, 5, 2, 4, 0, 11, 7, 13, 10, 7, 4]);

const plain = (m: number, d: Drill): string => {
  const s = spellIn(m, keyPcOf(d.keySig));
  return s.letter + (s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : '');
};
/** The names on the drill's staff, by hand, in time. */
const staffNames = (d: Drill, hand: 'R' | 'L') => drillPiece(d).piece.notes.filter((n) => n.hand === hand).sort((a, b) => a.start - b.start).map((n) => n.spell ?? plain(n.midi, d));
const ACC: Record<string, string> = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
const xmlNames = (xml: string, staff?: 1 | 2) =>
  [...xml.matchAll(/<pitch><step>(\w)<\/step>(?:<alter>(-?\d)<\/alter>)?<octave>\d<\/octave><\/pitch>.*?<\/note>/g)].filter((m) => !staff || m[0].includes(`<staff>${staff}</staff>`)).map((m) => m[1] + ACC[m[2] ?? '0']);
const xmlRoots = (xml: string) => [...xml.matchAll(/<root-step>(\w)<\/root-step>(?:<root-alter>(-?\d)<\/root-alter>)?/g)].map((m) => m[1] + ACC[m[2] ?? '0']);
const ascii = (n: string) => n.replace('♯', '#').replace('♭', 'b');

describe('a phrase in Encore is named by its chords and its key', () => {
  it.each(KEYS)('minor, key %i: the raised 7th and V7’s 3rd are the raised letter, on the staff and in the export', (k) => {
    const names = spellScale(keyTonicName(k, true), HARM);
    const dorian6 = spellScale(keyTonicName(k, true), [0, 2, 3, 5, 7, 9, 11])[5];
    const want = MINOR_AT.map((i) => (i === -9 ? dorian6 : names[i]));
    const d = phraseDrill(MINOR, k, 'RL');
    const xml = phraseMusicXml(MINOR, { key: k });
    expect(staffNames(d, 'R')).toEqual(want);
    expect(staffNames(d, 'L')).toEqual([0, 6, 3, 6, 0].map((i) => names[i]));
    expect(xmlNames(xml, 1)).toEqual(want);
    expect(xmlNames(xml, 2)).toEqual([0, 6, 3, 6, 0].map((i) => names[i]));
    // the chords' own names agree with their notes, in both
    const roots = [0, 4, 3, 4, 0].map((i) => names[i]);
    expect(xmlRoots(xml)).toEqual(roots);
    expect(d.chart!.map((c) => c.match(/^[A-G][#b]?/)![0])).toEqual(roots.map(ascii));
  });
  it.each(KEYS)('major, key %i: the key’s letters, and the raised 3rd of V7 of ii', (k) => {
    const n = spellScale(keyTonicName(k), MAJ);
    const third = spellScale(n[5], MAJ)[2];
    const want = [n[1], n[3], n[5], n[0], n[6], n[4], n[3], n[1], n[2], n[0], n[6], n[4], third, spellScale(n[5], [0, 1, 4, 5, 7, 8, 10])[1], n[4], n[2]];
    const d = phraseDrill(MAJOR, k, 'R');
    const xml = phraseMusicXml(MAJOR, { key: k });
    expect(staffNames(d, 'R')).toEqual(want);
    expect(xmlNames(xml)).toEqual(want);
    expect(xmlRoots(xml)).toEqual([n[1], n[4], n[0], n[5]]);
  });
  it('by name: Am G♯, F♯m E♯, Cm B♮ and an A♭maj7, a blues in C keeps E♭ and G♭, a ♯iv° in C is F♯°', () => {
    expect(staffNames(phraseDrill(MINOR, 9, 'R'), 'R').slice(0, 5)).toEqual(['A', 'G♯', 'A', 'E', 'G♯']);
    expect(xmlNames(phraseMusicXml(MINOR, { key: 6 }), 1)[1]).toBe('E♯');
    const six = phrase(true, [[0, 'm7', 4], [8, 'maj7', 4]], [0, 3, 7, 11, 8, 12, 15, 19]);
    expect(phraseDrill(six, 0).chart).toEqual(['Cm7', 'Abmaj7']);
    expect(xmlNames(phraseMusicXml(six, { key: 0 }))).toEqual(['C', 'E♭', 'G', 'B', 'A♭', 'C', 'E♭', 'G']);
    const blues = phrase(false, [[0, 'blues7', 4], [5, 'blues7', 4]], [3, 4, 6, 7, 10, 8, 3, 0]);
    expect(xmlNames(phraseMusicXml(blues, { key: 0 }))).toEqual(['E♭', 'E', 'G♭', 'G', 'B♭', 'A♭', 'E♭', 'C']);
    const dim = phrase(false, [[5, '7', 4], [6, 'dim7', 4]], [5, 9, 12, 3, 6, 9, 12, 15]);
    expect(phraseDrill(dim, 0).chart).toEqual(['F7', 'F#dim7']);
  });
  it('the export read back by the app’s own reader gives the same pitches, every key and quality', () => {
    for (const minor of [true, false])
      for (const k of KEYS) {
        for (const l of [minor ? MINOR : MAJOR, ...['maj7', '6', 'm7', 'm6', '7', '7b9', 'alt', 'hd7', 'dim7', 'blues7'].flatMap((q) => KEYS.map((r) => phrase(minor, [[r, q, 12]], KEYS)))]) {
          const pp = phrasePitches(l, k);
          expect(parseMusicXml(phraseMusicXml(l, { key: k })).notes.map((n) => n.midi).sort((a, b) => a - b)).toEqual([...pp.rh, ...pp.lh].sort((a, b) => a - b));
          // a chord's name on the staff is still that chord
          const c = parseChord(phraseDrill(l, k).chart![0]);
          expect(c?.root, `${phraseDrill(l, k).chart![0]}`).toBe((l.chords[0][0] + k) % 12);
        }
      }
  }, 120000);
  it('without chords: named as before; nothing is written into the phrase', () => {
    const bare = phrase(true, [], [0, 11, 12, 7]);
    const d = phraseDrill(bare, 9);
    expect(d.notes.some((n) => n.spell)).toBe(false);
    expect(xmlNames(phraseMusicXml(bare, { key: 6 }))).toEqual(['F♯', 'F', 'F♯', 'C♯']);
    const was = JSON.stringify(MINOR);
    phraseDrill(MINOR, 9);
    phraseMusicXml(MINOR, { key: 9 });
    expect(JSON.stringify(MINOR)).toBe(was);
  });
});
