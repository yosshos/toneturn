// A minor key's raised 6th and 7th are written raised on every instrument (W6 fault, 2026-12-24): the guitar's and the bass's G♯ stood as
// A♭ in A minor (45 of 45 and 5 of 5 of the harmonic and melodic minor drills), and the piano's in what is not a plain scale (double
// 3rds, the minor ii–V–i's E7). The names come from the one naming (improv/spelling.ts); a chord's own flat stays flat.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { cachedDrill, familyById } from '../src/engine/drills/plan';
import { spellIn } from '../src/engine/aids';
import { keyPcOf } from '../src/engine/drills/analyze';
import type { Drill, FamilyId } from '../src/engine/drills/types';

const drill = (level: string, key: number, pick: (s: Record<string, unknown>) => boolean = () => true): Drill => {
  const lv = familyById(level.replace(/-\d+$/, '') as FamilyId)!.levels.find((l) => l.id === level)!;
  return cachedDrill({ ...lv.specs.find((s) => pick(s as never))!, key } as never);
};
const plain = (m: number, d: Drill): string => {
  const s = spellIn(m, keyPcOf(d.keySig), d.sharps);
  return s.letter + (s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : '');
};
/** The names on the staff: a note's own, else by the key and the drill's raised degrees. */
const names = (d: Drill): string[] => d.notes.map((n) => n.spell ?? plain(n.pitch, d));
const at = (d: Drill, pc: number): string[] => [...new Set(names(d).filter((_, i) => ((d.notes[i].pitch % 12) + 12) % 12 === pc))];

describe('the raised 7th in minor is written raised', () => {
  it('guitar, bass and piano: G♯ in A minor, C♯ in D minor, F♯ in G minor', () => {
    for (const [level, pick] of [
      ['g-scales-11', (s: Record<string, unknown>) => /segovia/.test(String(s.kind)) && s.option === 1],
      ['b-chord-16', (s: Record<string, unknown>) => s.option === 7],
      ['b-scale-12', (s: Record<string, unknown>) => s.option === 1],
      ['advanced-4', (s: Record<string, unknown>) => !!s.minor],
      ['g-cadlib-1', (s: Record<string, unknown>) => /m-ii-v-i/.test(String(s.kind))],
      ['k-cadlib-1', (s: Record<string, unknown>) => /m-ii-v-i/.test(String(s.kind))],
      ['b-cadlib-1', (s: Record<string, unknown>) => /m-ii-v-i/.test(String(s.kind))],
    ] as const)
      for (const [key, pc, name] of [[9, 8, 'G♯'], [2, 1, 'C♯'], [7, 6, 'F♯']] as const) expect(at(drill(level, key, pick), pc), `${level} in ${key}`).toEqual([name]);
  });
  it('in sharp keys too: B♯ in C♯ minor, E♯ in F♯ minor, F𝄪 in G♯ minor', () => {
    const h = (s: Record<string, unknown>) => s.scale === 'harmonic';
    expect([at(drill('scales-5', 1, h), 0), at(drill('scales-5', 6, h), 5), at(drill('scales-5', 8, h), 7)]).toEqual([['B♯'], ['E♯'], ['F𝄪']]);
  });
  it('in a flat key the raised degree is a natural, whatever letters the chart uses: C and D in E♭ minor', () => {
    for (const [level, key, pcs] of [['k-vocab-5', 3, { 0: 'C', 2: 'D' }], ['control-37', 3, { 0: 'C', 2: 'D' }]] as const)
      for (const [pc, name] of Object.entries(pcs)) expect([[], [name]], `${level} ${name}`).toContainEqual(at(drill(level, key), Number(pc)));
  });
  it('a note that is a flat stays one: the blue 3rd over F in A minor is A♭, and natural minor has nothing raised', () => {
    const riff = drill('b-riff-5', 9);
    const over = (sym: string) => riff.notes.filter((n) => riff.chart![Math.floor(n.beat / riff.meter)] === sym && n.pitch % 12 === 8);
    expect(over('F').length).toBeGreaterThan(0);
    expect(at(riff, 8)).toEqual(['A♭']);
    expect(at(drill('scales-17', 9, (s) => s.scale !== 'harmonic' && s.scale !== 'melodic'), 8)).toEqual([]);
  });
  it('the diminished chord on that note is named with it: D♯°7 in E minor, F♯°7 under G', () => {
    expect(drill('arpeggios-5', 4).title.en).toMatch(/^D♯°7 \(vii°7 of E minor\)/);
    expect(drill('k-sixdim-6', 7).title.en).toMatch(/^Gm6 \/ F♯°7/);
    expect(drill('harris-1', 0).title.en).toContain('B°7');
  });
});
