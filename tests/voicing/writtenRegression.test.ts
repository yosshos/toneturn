// SPEC-VOICING-ENGINE T6: every catalogue item graded in chord-set mode passes its own written voicing under the engine
// (owner 2026-12-17: written items stay exact; the engine may only add contradictions among extras, never blame the
// written notes). One key per kind (C), every distinct kind once.
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../../src/engine/drills/analyze';
import type { PlayedNote } from '../../src/engine/drills/types';

describe('T6 written voicings pass under the engine', () => {
  it('every chord-set item played exactly as written is clean, no wrong note', () => {
    const seen = new Set<string>();
    let n = 0;
    const bad: string[] = [];
    for (const f of catalog())
      for (const l of f.levels)
        for (const s of l.specs) {
          const k = String(s.kind);
          if (seen.has(k)) continue;
          seen.add(k);
          let d;
          try {
            d = generate({ ...s, key: 0 } as never);
          } catch {
            continue;
          }
          if (!d.goal.chordSets?.length || d.goal.freeComp) continue;
          const bpm = 60;
          const played: PlayedNote[] = d.notes.map((x) => {
            const on = expTimeMs(d, x.beat, bpm);
            return { pitch: x.pitch, on, off: on + Math.max(120, x.dur * 900), vel: 70 };
          });
          const m = analyzeTake(d, bpm, played);
          n++;
          if (m.wrong !== 0) bad.push(`${k}: ${m.wrong} wrong`);
        }
    expect(n).toBeGreaterThan(50);
    expect(bad).toEqual([]);
  }, 600_000);
});
