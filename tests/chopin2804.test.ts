// Chopin Op. 28 No. 4, bar 16 (hostile classical review, finding 2): beat 3 is G5 natural, a quarter, and the turn
// belongs to the A sharp quarter before it (lower auxiliary G double sharp). The Mutopia source writes gss'4\turn as a
// layout trick; the file once held A5 (G##) with the turn on it, and a player who played the printed G was marked wrong.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';

const p = parseMusicXml(readFileSync('src/content/library/chopin-28-04.musicxml', 'utf-8'));
const bar = p.bars.find((b) => b.number === '16')!;
const right = p.notes.filter((n) => n.start >= bar.start - 1e-9 && n.start < bar.start + bar.beats - 1e-9 && n.midi > 60).sort((a, b) => a.start - b.start);

describe('Chopin Op. 28 No. 4, bar 16', () => {
  it('the right hand reads B A# A# G F# E, the third beat is G5 (79), a quarter', () => {
    const top = right.filter((n) => n.midi >= 64).map((n) => n.midi);
    expect(top).toEqual([71, 70, 70, 79, 78, 76]);
    const g = right.find((n) => n.midi === 79)!;
    expect(g.start - bar.start).toBeCloseTo(2, 6);
    expect(g.dur).toBeCloseTo(1, 6);
  });
  it('the turn is on the A sharp quarter of beat 2, not on the G', () => {
    const turns = (p.ornaments ?? []).filter((o) => o.kind === 'turn' && o.beat >= bar.start - 1e-9 && o.beat < bar.start + bar.beats - 1e-9);
    expect(turns.map((o) => [o.pitch, o.beat - bar.start])).toEqual([[70, 1]]);
  });
});
