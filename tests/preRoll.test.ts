// Owner 2026-12-03: "I came in a few hundredths early and it said I didn't play the first note at all". The take keeps
// notes from just before beat 0 (PRE_ROLL_MS, at most half a beat) and the analysis counts such a note as played, early.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyzeTake } from '../src/engine/drills/analyze';
import type { Drill } from '../src/engine/drills/types';

const drill = {
  spec: { family: 'custom', kind: 'pre-roll', key: 0, hands: 'R' },
  itemId: 'pre-roll',
  title: { en: 't', he: 't' },
  notes: [0, 1, 2, 3].map((b, i) => ({ pitch: 60 + i * 2, beat: b, dur: 1, hand: 'R' as const })),
  beats: 4,
  meter: 4,
  keySig: 'C',
  goal: { evenness: false, hands: false },
} as unknown as Drill;

describe('a first note just before beat 0', () => {
  it('is matched (early), not missing', () => {
    const bpm = 90;
    const beat = 60000 / bpm;
    const played = [0, 1, 2, 3].map((b, i) => ({ pitch: 60 + i * 2, on: b * beat + (i === 0 ? -120 : 0), off: b * beat + beat * 0.9, vel: 70 }));
    const m = analyzeTake(drill, bpm, played);
    const first = m.perNote.find((r) => r.exp.beat === 0)!;
    expect(first.played).toBeTruthy();
    expect(first.dev).toBeLessThan(0);
  });
  it('the take keeps the notes before its zero and replays them (DrillTake)', () => {
    const src = readFileSync(join(__dirname, '..', 'src/ui/DrillTake.tsx'), 'utf8');
    expect(src).toMatch(/for \(const e of preRoll\.splice\(0\)\) onNoteH\(\.\.\.e\)/);
    expect(src).toMatch(/if \(on && t < -preRollMs\) return;/);
  });
});
