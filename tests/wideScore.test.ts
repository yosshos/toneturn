// Owner 2026-12-22 (the piano audits): a take's score on a wide screen — its size (lookLayout takeLayout), its room
// (ui/pageRoom.ts), and the writing of its high and low stretches (engine/notation/ledgerRelief.ts). The screens
// themselves: e2e/wideScore.spec.ts.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { TAKE_CAP_GAP, TAKE_COMFY_GAP, takeBarUnits, takeHeadUnits, takeLayout } from '../src/ui/lookLayout';
import { LEDGER_MAX, ledgersOf, relieveLedgers } from '../src/engine/notation/ledgerRelief';
import { families, specDrills } from '../src/engine/drills/plan';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { systemsFor, tightOf } from '../src/ui/ScoreView';
import { layoutPiece } from '../src/engine/piece/layout';

const src = (p: string) => readFileSync(p, 'utf8');
const one = (o: Partial<Parameters<typeof takeLayout>[0]> = {}) => takeLayout({ bars: 8, barU: takeBarUnits(4), headU: takeHeadUnits(0), sysU: () => 95, boxW: 930, boxH: 600, next: true, ...o });
const gap = (p: { scale: number }) => p.scale * 10;

describe('takeLayout: a take on a wide screen', () => {
  it('a first melody (8 bars, quarters) at 1280 × 800: all of it, readable from the keyboard', () => {
    for (const boxH of [360, 600]) {
      const p = one({ boxH });
      expect(p.paged).toBe(false);
      expect(gap(p)).toBeGreaterThanOrEqual(TAKE_COMFY_GAP);
    }
  });
  it('fits its box, never past the cap, whole systems', () => {
    for (const bars of [1, 2, 4, 5, 8, 16, 48])
      for (const onsets of [1, 4, 8, 16])
        for (const sysU of [95, 190, 260])
          for (const boxH of [300, 420, 620])
            for (const next of [true, false]) {
              const barU = takeBarUnits(onsets);
              const p = takeLayout({ bars, barU, headU: 96, sysU: () => sysU, boxW: 930, boxH, next });
              expect(gap(p)).toBeLessThanOrEqual(TAKE_CAP_GAP + 1e-6);
              expect(p.w).toBeLessThanOrEqual(930);
              expect(p.shown * sysU * p.scale).toBeLessThanOrEqual(boxH + 1);
              expect(p.lines).toBe(Math.ceil(bars / p.k));
              expect(p.paged).toBe(p.shown < p.lines);
            }
  });
  it('while a take runs the next system is in view wherever two fit at a legible size', () => {
    for (const bars of [4, 8, 16, 48])
      for (const onsets of [4, 8, 16]) {
        const p = takeLayout({ bars, barU: takeBarUnits(onsets), headU: 96, sysU: () => 210, boxW: 930, boxH: 620, next: true });
        expect(p.shown, `${bars} bars, ${onsets} onsets`).toBeGreaterThanOrEqual(Math.min(2, p.lines));
      }
  });
  it('a lead sheet that turns its own pages keeps every line in view', () => {
    const p = one({ whole: true, boxH: 260 });
    expect(p.shown).toBe(p.lines);
  });
});

describe('ledgerRelief: long ledger-line stretches', () => {
  const piece = (id: string, lv: string) => {
    const l = families('piano' as never).find((f) => f.id === id)!.levels.find((x) => x.id === lv)!;
    return drillPiece(specDrills(l, 0, 'fifths-up')[0]).piece;
  };
  it('counts ledger lines (middle C one line under the treble staff and over the bass staff)', () => {
    expect(ledgersOf(60, 'treble')).toBe(1);
    expect(ledgersOf(60, 'bass')).toBe(1);
    expect(ledgersOf(84, 'treble')).toBe(2);
    expect(ledgersOf(84, 'bass')).toBe(8);
    expect(ledgersOf(96, 'treble', 12)).toBe(2);
    expect(ledgersOf(64, 'treble')).toBe(0);
  });
  it('a four-octave scale hands together stands on at most four ledger lines, with the same notes', () => {
    const p = piece('scales', 'scales-10');
    const q = relieveLedgers(p);
    expect(q.notes.map((n) => [n.midi, n.start, n.hand])).toEqual(p.notes.map((n) => [n.midi, n.start, n.hand]));
    const worst = (x: typeof p) => Math.max(...x.notes.map((n) => ledgersOf(n.midi, n.clef ?? (n.hand === 'L' ? 'bass' : 'treble'), n.ott)));
    expect(worst(p)).toBeGreaterThan(6);
    expect(worst(q)).toBeLessThanOrEqual(LEDGER_MAX);
  });
  it('an everyday passage is left as it is (one and two octaves, a five-finger tune, a reading passage)', () => {
    for (const [f, l] of [['scales', 'scales-1'], ['scales', 'scales-3'], ['k-first', 'k-first-7'], ['k-read', 'k-read-15']]) {
      const p = piece(f, l);
      expect(relieveLedgers(p), l).toBe(p);
    }
  });
  it("an edition's own clef changes and octave lines are never touched", () => {
    const p = piece('scales', 'scales-10');
    const own = { ...p, notes: p.notes.map((n, i) => (i ? n : { ...n, clef: 'bass' as const })) };
    expect(relieveLedgers(own)).toBe(own);
  });
});

describe('one rule, in the shared path', () => {
  it('a phone draws what it drew: its systems come from phoneSystem, not from the wide plan', () => {
    const w = globalThis as unknown as { window?: { innerWidth: number } };
    const was = w.window;
    w.window = { innerWidth: 390 };
    try {
      const l = families('piano' as never).find((f) => f.id === 'k-first')!.levels[6];
      expect(systemsFor(layoutPiece(drillPiece(specDrills(l, 0, 'fifths-up')[0]).piece)).perLine).toBe(2);
    } finally {
      if (was) w.window = was;
      else delete w.window;
    }
  });
  it('the wide rule is ScoreView\'s, on a measured room; no host sets a size', () => {
    const sv = src('src/ui/ScoreView.tsx');
    expect(sv).toMatch(/const wideOn = useWide\(\) && !!fitNext && !sung && look !== 'card'/);
    expect(sv).toMatch(/usePageRoom\(o\.box, o\.on\)/);
    expect(src('src/ui/TakeStaff.tsx')).toMatch(/onPlan=\{setPlan\}/);
    expect(src('src/ui/pageRoom.ts')).toMatch(/WIDE_MIN = 1024/);
  });
  it('nothing measured (no layout): the usual spacing stands', () => {
    expect(tightOf([], () => 0, false, false)).toBeNull();
  });
});
