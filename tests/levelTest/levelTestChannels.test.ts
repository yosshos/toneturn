// Owner decisions 2026-12-17 (evening), SPEC-LEVEL-TEST-ADAPTIVE + SPEC-PRESENTATION-MODES: the Reading and By-ear units
// open the test when their level is unknown (skipped when known), and every later unit is shown in the strongest fitting
// channel by the one pure rule practice uses (presentationMode.ts).

import { describe, expect, it } from 'vitest';
import { DIAGRAM_PRACTICE_MAX_LEVEL, DIAGRAM_TEST_MAX_LEVEL, DIAG_MAX_STEPS, EAR_MAX_NOTES, EAR_STRONGER_BY, strongestMode } from '../../src/engine/presentationMode';
import { nextProbe, openLevelTest, recordTake, resultsOf, LEAD_UNITS, type TestState } from '../../src/engine/levelTest/run';
import type { Outcome } from '../../src/engine/levelTest/types';
import { testUnits } from '../../src/engine/testUnits';
import { fakeCatalogue } from './fakeCatalogue';
import { ctxOf } from './simHarness';

const small = { notes: 8, octaves: 1 };

describe('strongestMode: one rule for practice and the test', () => {
  it('staff when Reading ≥ the item level', () => {
    expect(strongestMode({ level: 5, reading: 5, byEar: 8, shape: small })).toBe('staff');
  });
  it('ear only when By-ear is clearly stronger and the item is short', () => {
    expect(strongestMode({ level: 5, reading: 2, byEar: 2 + EAR_STRONGER_BY, shape: small })).toBe('ear');
    expect(strongestMode({ level: 5, reading: 2, byEar: 2 + EAR_STRONGER_BY - 1, shape: small })).not.toBe('ear');
    expect(strongestMode({ level: 5, reading: 2, byEar: 8, shape: { notes: EAR_MAX_NOTES + 1, octaves: 1 } })).not.toBe('ear');
  });
  it('else neutral: the diagram below its level threshold when it fits, else the symbol', () => {
    expect(strongestMode({ level: DIAGRAM_TEST_MAX_LEVEL, reading: null, byEar: null, shape: small })).toBe('diagram');
    expect(strongestMode({ level: DIAGRAM_TEST_MAX_LEVEL + 1, reading: null, byEar: null, shape: small })).toBe('symbol');
    // practice: the diagram is the default display only up to its own lower limit (owner 2026-12-17 late)
    expect(strongestMode({ level: DIAGRAM_PRACTICE_MAX_LEVEL, reading: null, byEar: null, shape: small, use: 'practice' })).toBe('diagram');
    expect(strongestMode({ level: DIAGRAM_PRACTICE_MAX_LEVEL + 1, reading: null, byEar: null, shape: small, use: 'practice' })).toBe('symbol');
    expect(strongestMode({ level: 1, reading: null, byEar: null, shape: { notes: DIAG_MAX_STEPS + 1, octaves: 1 } })).toBe('symbol');
    expect(strongestMode({ level: 1, reading: null, byEar: null, shape: null })).toBe('symbol');
  });
  it('the channel units keep their own channel', () => {
    expect(strongestMode({ level: 6, reading: null, byEar: null, shape: null, channel: 'reading' })).toBe('staff');
    expect(strongestMode({ level: 6, reading: 8, byEar: null, shape: null, channel: 'byear' })).toBe('ear');
  });
});

describe('the test opens with the channel units', () => {
  it('piano: every Reading and By-ear unit carries its channel (registry areas)', () => {
    const us = testUnits('keys');
    const ch = us.filter((u) => u.channel);
    expect(ch.length).toBeGreaterThan(0);
    for (const u of ch) expect(u.area).toBe(u.channel);
    for (const u of us) if (u.area === 'reading' || u.area === 'byear') expect(u.channel).toBe(u.area);
  });

  const { units, edges } = fakeCatalogue();
  const withCh = units.map((u, i) => (i === units.length - 1 ? { ...u, channel: 'reading' as const } : i === units.length - 2 ? { ...u, channel: 'byear' as const } : u));
  const chKeys = withCh.filter((u) => u.channel).map((u) => u.key);

  // owner 2026-12-21 (amends 2026-12-17 evening): Reading opens the test; By-ear follows two warm-in units
  it('unknown: Reading first, then two other units, then By-ear (both channel units still ahead of the rest)', () => {
    const st = openLevelTest({ kind: 'course' }, ctxOf(withCh, edges), { seed: '1', catalogue: 't' });
    const at = (c: string) => st.queue.findIndex((k) => withCh.find((u) => u.key === k)?.channel === c);
    expect(at('reading')).toBe(0);
    expect(at('byear')).toBe(1 + LEAD_UNITS);
    for (const k of st.queue.slice(1, 1 + LEAD_UNITS)) expect(withCh.find((u) => u.key === k)?.channel).toBeUndefined();
  });

  it('known: the channel units are skipped (not asked, nothing written)', () => {
    const ctx = ctxOf(withCh, edges, { knownArea: (a) => (withCh.some((u) => u.channel && u.area === a) ? 3 : null) });
    const st = openLevelTest({ kind: 'course' }, ctx, { seed: '1', catalogue: 't' });
    for (const k of chKeys) expect(st.queue).not.toContain(k);
  });

  it('a later probe is staff once Reading is placed at or above its level; neutral before', () => {
    const shape = () => small;
    const ctx = ctxOf(withCh, edges, { stepShape: shape });
    let st: TestState = openLevelTest({ kind: 'course' }, ctx, { seed: '2', catalogue: 't' });
    const seen: { unit: string; level: number; mode: string }[] = [];
    for (let k = 0; k < 400; k++) {
      const nx = nextProbe(st, ctx);
      st = nx.state;
      if (nx.kind !== 'probe') break;
      seen.push({ unit: nx.probe.unit, level: nx.probe.level, mode: nx.probe.presentation });
      // a strong reader (clean up to Level 6), a weak hearer and player elsewhere (clean up to Level 2)
      const u = withCh.find((x) => x.key === nx.probe.unit)!;
      const o: Outcome = u.channel === 'reading' ? (nx.probe.level <= 6 ? 'clean' : 'miss') : nx.probe.level <= 2 ? 'clean' : 'miss';
      st = recordTake(st, ctx, o, { notesClean: true, notes: 8, sev: { timing: 0.8 } });
    }
    const reading = withCh.find((u) => u.channel === 'reading')!;
    const readFirst = seen.findIndex((p) => p.unit === reading.key);
    expect(readFirst).toBeLessThan(chKeys.length * 8); // asked at the start
    const after = seen.filter((p) => !withCh.find((u) => u.key === p.unit)!.channel);
    expect(after.length).toBeGreaterThan(0);
    const R = resultsOf(st)[reading.key]?.level ?? null;
    expect(R).not.toBeNull();
    for (const p of after) expect(p.mode).toBe(p.level <= R! ? 'staff' : p.level <= DIAGRAM_TEST_MAX_LEVEL ? 'diagram' : 'symbol');
  });
});
