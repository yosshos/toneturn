// Owner 2026-12-22: Listen on a Reading probe means the take does not count for reading (drills/takeAids.ts). A learner who
// presses Listen on every Reading probe must not loop the test: each voided probe is a new probe (a new passage on screen:
// the level test salts each showing by its take counter), and after AID_VOID_MAX the unit closes, not measured.
import { describe, expect, it } from 'vitest';
import { testUnits, testEdges } from '../../src/engine/testUnits';
import { AID_VOID_MAX, nextProbe, nextSitting, openLevelTest, recordTake, resultsOf } from '../../src/engine/levelTest/run';
import { ctxOf } from './simHarness';

describe('Listen on every Reading probe never loops the level test', () => {
  it('each Reading unit closes as not measured after AID_VOID_MAX heard probes; the test ends', () => {
    const units = testUnits('keys');
    const ctx = ctxOf(units, testEdges(units));
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: '3', catalogue: 't' });
    const um = new Map(units.map((u) => [u.key, u]));
    const perUnit: Record<string, number> = {};
    for (let i = 0; i < 2000; i++) {
      const nx = nextProbe(st, ctx);
      if (nx.kind === 'done') break;
      if (nx.kind === 'sitting-end') {
        st = nextSitting(nx.state);
        continue;
      }
      const u = um.get(nx.probe.unit)!;
      const reading = u.channel === 'reading';
      if (reading) perUnit[u.key] = (perUnit[u.key] ?? 0) + 1;
      st = recordTake({ ...nx.state, pending: nx.probe }, ctx, reading ? 'clean' : 'miss', undefined, undefined, reading ? { heard: true } : undefined);
    }
    expect(nextProbe(st, ctx).kind).toBe('done');
    const res = resultsOf(st);
    const readingUnits = units.filter((u) => u.channel === 'reading' && perUnit[u.key]);
    expect(readingUnits.length).toBeGreaterThan(0);
    for (const u of readingUnits) {
      expect(perUnit[u.key], u.key).toBe(AID_VOID_MAX);
      expect(res[u.key]?.how, u.key).toBe('notMeasured');
    }
  });
});
