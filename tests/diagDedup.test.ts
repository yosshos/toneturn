// SPEC-DIAGNOSTIC-FEEDBACK §3.2 minor note 4 (diag-dedup): equal content takes one slot — including one-hand specs that
// carry `motion`, which itemIdOf keeps but genScale ignores; a one-axis delta keeps its case; `previous-item` only for a
// delta of two or more axes.

import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { DrillSpec } from '../src/engine/drills/types';
import { axisDiff, candidates, contentHash } from '../src/engine/diagnose/notes';

const sc = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 2, ...o }) as DrillSpec;

describe('diag-dedup', () => {
  it('a one-hand spec with motion has another item id but the same content hash', () => {
    const a = generate(sc({ hands: 'R', motion: 'contrary' }));
    const b = generate(sc({ hands: 'R' }));
    expect(a.itemId).not.toBe(b.itemId);
    expect(contentHash(a)).toBe(contentHash(b));
  });

  it('equal content hashes take one slot', () => {
    const I = sc({ motion: 'contrary' });
    const cs = candidates(I, generate(I), { playedPcs: [] });
    const hashes = cs.map((c) => c.hash);
    expect(new Set(hashes).size).toBe(hashes.length);
    // the hand siblings of a contrary item (R / L with motion contrary) are the plain one-hand items: one slot each
    expect(cs.filter((c) => c.case === 'hands-missing')).toHaveLength(2);
  });

  it('the previous item equal to a one-axis sibling keeps the sibling case, with the previous-item prior', () => {
    const I = sc({});
    const prev = sc({ motion: 'contrary' });
    const cs = candidates(I, generate(I), { prevSpec: prev, playedPcs: [] });
    const m = cs.filter((c) => c.hash === contentHash(generate(prev)));
    expect(m).toHaveLength(1);
    expect(m[0].case).toBe('motion');
    expect(m[0].prev).toBe(true);
    expect(cs.some((c) => c.case === 'previous-item')).toBe(false);
  });

  it('previous-item only for a delta of two or more axes', () => {
    const I = sc({});
    const two = sc({ hands: 'R', octaves: 1 });
    expect(axisDiff(I, two).length).toBe(2);
    const cs = candidates(I, generate(I), { prevSpec: two, playedPcs: [] });
    expect(cs.find((c) => c.prev)?.case).toBe('previous-item');
    const one = sc({ octaves: 1 });
    const cs1 = candidates(I, generate(I), { prevSpec: one, playedPcs: [] });
    expect(cs1.find((c) => c.prev)?.case).toBe('octaves-fewer');
  });

  it('the cap: at most 24 candidates, filled in priority order (the previous item first)', () => {
    const I = sc({});
    const cs = candidates(I, generate(I), { prevSpec: sc({ hands: 'L', octaves: 1, key: 4 }), rotationKey: 2, playedPcs: generate(I).notes.map((n) => n.pitch) });
    expect(cs.length).toBeLessThanOrEqual(24);
    expect(cs[0].prev).toBe(true);
    const capped = candidates(I, generate(I), { playedPcs: [] }, 5);
    expect(capped).toHaveLength(5);
    expect(capped[0].case).toBe('motion');
  });
});
