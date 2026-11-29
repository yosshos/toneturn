// SPEC-DIAGNOSTIC-FEEDBACK §10 diag-sloppy: random and systematic sibling-like slips (§9.1) on every technique kind of
// the phase-1 matcher × 3 keys × hands — sloppy takes of the intended item itself, with the previous stage's item as the
// previous item (its prior on) — fire a diagnosis on ≤ 0.5 % of failed takes and a void-class one on ≤ 0.1 %; the
// calibration label would be asked on ≤ 5 % of them.

import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { askWorthy, diagnose } from '../src/engine/diagnose';
import { sloppy, SLIPS, verdictOf } from './diagGen';

const KINDS: Partial<DrillSpec>[] = [
  { family: 'scales', kind: 'scale' },
  { family: 'scales', kind: 'scale', minor: true, scale: 'harmonic' },
  { family: 'arpeggios', kind: 'arp-triad' },
  { family: 'k-sharm', kind: 'hl-3b', option: 0 },
  { family: 'k-sharm', kind: 'hl-tb', option: 0 },
];

/** The previous stage's item in the key session's order (A-1 … A-6 for a scale; the other hand for a one-hand item). */
function prevOf(s: DrillSpec): DrillSpec | null {
  if (s.hands === 'RL' && s.octaves === 2) return { ...s, motion: 'contrary' };
  if (s.hands === 'RL') return { ...s, hands: 'L' };
  if (s.hands === 'L') return { ...s, hands: 'R' };
  return null;
}

describe('diag-sloppy', () => {
  it('sloppy takes: diagnosis ≤ 0.5 %, void ≤ 0.1 % of failed takes', { timeout: 600_000 }, () => {
    let n = 0;
    let fires = 0;
    let voids = 0;
    let asks = 0;
    const by: Record<string, number> = {};
    for (const k of KINDS)
      for (const key of [0, 9, 3])
        for (const hands of ['R', 'L', 'RL'] as const)
          for (const octaves of [1, 2] as const) {
            if (k.family === 'k-sharm' && hands === 'RL') continue;
            const spec = { ...k, key, hands, octaves } as DrillSpec;
            const d = generate(spec);
            const prevSpec = prevOf(spec);
            for (const slip of SLIPS)
              for (let seed = 1; seed <= 3; seed++) {
                const p = sloppy(d, 72, slip, seed * 7919 + key * 31 + octaves);
                const m = verdictOf(d, 72, p);
                if (m.verdict !== 'not') continue;
                n++;
                const r = diagnose({ capMs: Infinity, site: 'drill', drill: d, played: p, verdict: m.verdict, src: 'midi', clickBpm: 72, timed: true, prevSpec });
                // the calibration label (coordinator M5b): fires, and near misses close to their gate
                if (askWorthy(r)) asks++;
                if (!r.diag) continue;
                fires++;
                if (r.diag.cls === 'void') voids++;
                by[`${slip}→${r.diag.case}`] = (by[`${slip}→${r.diag.case}`] ?? 0) + 1;
              }
          }
    expect(n).toBeGreaterThan(800);
    expect(fires / n, JSON.stringify(by)).toBeLessThanOrEqual(0.005);
    expect(voids / n, JSON.stringify(by)).toBeLessThanOrEqual(0.001);
    // label questions on sloppy takes: about 1 in 20 failed takes or fewer
    expect(asks / n).toBeLessThanOrEqual(0.05);
  });
});
