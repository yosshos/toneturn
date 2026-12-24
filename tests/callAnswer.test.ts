// A by-ear answer played in time counts (found 2026-12-24 in a played run: four notes on the beat after the call, "No input arrived").
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake } from '../src/engine/drills/analyze';
import { isAnswer } from '../src/engine/drills/callAnswer';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

const drills = (): Drill[] => {
  const out: Drill[] = [];
  const seen = new Set<string>();
  for (const f of catalog()) {
    if (f.id !== 'k-ear' && f.id !== 'k-phrase') continue;
    for (const l of f.levels) for (const s of l.specs) {
      const d = generate({ ...s, key: 0, tempo: s.tempo ?? 60 } as never) as Drill;
      if (!d?.listen?.windows.length || !d.notes.length || seen.has(d.itemId)) continue;
      seen.add(d.itemId);
      out.push(d);
    }
  }
  return out;
};
const all = drills();
const atEnd = (d: Drill) => d.notes.filter((n) => d.listen!.windows.some(([, b]) => Math.abs(n.beat - b) < 1e-6));

describe('the answer to a call', () => {
  it('there are by-ear items whose answer begins where the call ends', () => {
    expect(all.length).toBeGreaterThan(5);
    expect(all.filter((d) => atEnd(d).length).length).toBeGreaterThan(3);
  });
  for (const off of [-60, -15, 0, 15, 60, 119])
    it(`every written note played ${off} ms from its time is the player's (MIDI)`, () => {
      for (const d of all) for (const bpm of [60, 92]) {
        const ms = (b: number) => (b * 60_000) / bpm;
        const lost = d.notes.filter((n) => !isAnswer(d, ms, { on: ms(n.beat) + off, pitch: n.pitch }, false));
        expect(lost.map((n) => n.beat), `${d.itemId} at ${bpm}`).toEqual([]);
      }
    });
  it('a wrong note on time is kept too (it is an error, not silence)', () => {
    for (const d of all) for (const n of atEnd(d)) expect(isAnswer(d, (b) => b * 1000, { on: n.beat * 1000, pitch: n.pitch + 1 }, false), d.itemId).toBe(true);
  });
  it('an improvised answer (nothing written) counts from the end of the call', () => {
    const d = { notes: [], listen: { notes: [], windows: [[0, 8]] as [number, number][], ask: { en: '', he: '' } } };
    expect(isAnswer(d, (b) => b * 1000, { on: 8010, pitch: 60 }, false)).toBe(true);
    expect(isAnswer(d, (b) => b * 1000, { on: 7000, pitch: 60 }, false)).toBe(false);
  });
  it('what is played during the call is not an answer', () => {
    for (const d of all) for (const [a, b] of d.listen!.windows) if (b - a >= 1) expect(isAnswer(d, (x) => x * 1000, { on: ((a + b) / 2) * 1000, pitch: 60 }, false), d.itemId).toBe(false);
  });
  it('by microphone the ring of the call is not an answer, the written note is', () => {
    for (const d of all) for (const n of atEnd(d)) {
      expect(isAnswer(d, (b) => b * 1000, { on: n.beat * 1000 + 30, pitch: n.pitch }, true), d.itemId).toBe(true);
      const other = [1, 2, 3, 4, 5, 6].map((k) => n.pitch + k).find((x) => !d.notes.some((m) => m.pitch === x))!;
      expect(isAnswer(d, (b) => b * 1000, { on: n.beat * 1000 + 30, pitch: other }, true), d.itemId).toBe(false);
    }
  });
  it('one note in the key, answered on the beat: all of it is heard and the take is clean', () => {
    const d = all.find((x) => x.itemId.startsWith('k-ear:echo-note'))!;
    const ms = (b: number) => b * 1000;
    const played: PlayedNote[] = d.notes.map((n) => ({ pitch: n.pitch, on: ms(n.beat) + 12, off: ms(n.beat) + 700, vel: 70 }));
    const heard = played.filter((p) => isAnswer(d, ms, p, false));
    expect(heard).toHaveLength(d.notes.length);
    expect(analyzeTake(d, 60, heard).accuracy).toBe(1);
  });
});
