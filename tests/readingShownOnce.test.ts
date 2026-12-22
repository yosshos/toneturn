// Owner 2026-12-22: the piano level test's sight-reading probe showed the SAME line on three entries into the test. A
// passage once SHOWN is never served again for reading measurement — level test, practice, the daily workout and the
// promotion rounds share one path (ui/freshReading.ts): a new showing draws a new salt, and an excerpt is noted as seen the
// moment it is served, not when the take ends.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { DEFAULT_DRILL_SETTINGS, type Drill } from '../src/engine/drills/types';
import { freshRoundDrills } from '../src/engine/progressView';
import { roundTierOfSalt } from '../src/engine/practice/freshRound';
import { consumeFreshCall, freshSaltFor, newSalt } from '../src/storage/freshCall';
import { seenSources } from '../src/storage/readingSeen';
import { isReadingCall, saltOfShowing, servedReading } from '../src/ui/freshReading';
import { levelsById, levelTestUnitsOf, stepDrillOf } from '../src/ui/levelTestUnits';

const mem = new Map<string, string>();
let prevLs: unknown;
beforeEach(() => {
  const g = globalThis as { localStorage?: unknown };
  prevLs = g.localStorage;
  mem.clear();
  g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
});
afterEach(() => {
  (globalThis as { localStorage?: unknown }).localStorage = prevLs;
});

const notesOf = (d: Drill) => JSON.stringify(d.notes.map((n) => [n.pitch, n.beat, n.dur]));
const NO_LIB = { own: new Set<string>(), seen: new Set<string>() };

// the piano level test's reading probes, as SectionLevelTest builds them
const ds = { ...DEFAULT_DRILL_SETTINGS, instrument: 'piano' as const };
const units = levelTestUnitsOf({ ds, noJazz: false, byMic: false });
const readingUnits = units.filter((u) => u.channel === 'reading' || u.area === 'reading');
const byId = levelsById('piano');
const probeDrill = (step: string, run: string, take: number, sources: typeof NO_LIB | null = NO_LIB): Drill => {
  const d = stepDrillOf(byId, 'piano', undefined, step, null)!;
  return isReadingCall(d.spec) ? servedReading(d, `${run}.${take}`, { sources, items: {} }) : d;
};

describe('level test: a reading probe shown, left and re-entered shows a new passage', () => {
  it('the piano test has reading probes, all served fresh', () => {
    expect(readingUnits.length).toBeGreaterThan(0);
    const steps = readingUnits.flatMap((u) => u.steps);
    expect(steps.length).toBeGreaterThan(0);
    for (const s of steps) expect(isReadingCall(stepDrillOf(byId, 'piano', undefined, s.id, null)!.spec), s.id).toBe(true);
  });

  it('three entries into the same pending probe give three different passages (same step, key and level)', () => {
    for (const s of readingUnits.flatMap((u) => u.steps)) {
      // the test keeps its place: the same pending probe, take counter back at 0 on each entry; only the screen's run differs
      const a = probeDrill(s.id, 'ltA', 0);
      const b = probeDrill(s.id, 'ltB', 0);
      const c = probeDrill(s.id, 'ltC', 0);
      expect(a.itemId).toBe(b.itemId);
      expect(a.spec.key).toBe(b.spec.key);
      expect(new Set([notesOf(a), notesOf(b), notesOf(c)]).size, s.id).toBe(3);
    }
  });

  it('an excerpt shown is noted as seen at once, and the next entry takes another one', () => {
    const step = readingUnits.flatMap((u) => u.steps).find((s) => s.family === 'k-read')!;
    const a = probeDrill(step.id, 'ltA', 0);
    const seenAfterA = seenSources('');
    expect(seenAfterA.size).toBe(1);
    const b = probeDrill(step.id, 'ltB', 0);
    const seenAfterB = seenSources('');
    expect(seenAfterB.size).toBe(2);
    expect(notesOf(a)).not.toBe(notesOf(b));
    // the same showing (the same screen rebuilding the probe) keeps its passage
    expect(notesOf(probeDrill(step.id, 'ltB', 0))).toBe(notesOf(b));
    expect(seenSources('').size).toBe(2);
  });
});

describe('practice: a reading take shown, left and re-entered shows a new passage', () => {
  const step = readingUnits.flatMap((u) => u.steps).find((s) => s.family === 'k-read')!;
  const base = () => stepDrillOf(byId, 'piano', undefined, step.id, null)!;

  it('the pending salt is kept inside one showing, replaced on a new one (reading only)', () => {
    const d = base();
    const s1 = freshSaltFor(d.itemId, () => newSalt('run1', 0), Date.now(), saltOfShowing('run1'));
    expect(freshSaltFor(d.itemId, () => newSalt('run1', 0), Date.now(), saltOfShowing('run1'))).toBe(s1);
    // Back and in again (a new run screen), the take not played: a new salt
    const s2 = freshSaltFor(d.itemId, () => newSalt('run2', 0), Date.now(), saltOfShowing('run2'));
    expect(s2).not.toBe(s1);
    expect(s2.startsWith('run2.')).toBe(true);
    // a by-ear call (no keep rule) still replays its pending call
    const ear = freshSaltFor('ear-item', () => newSalt('run1', 0));
    expect(freshSaltFor('ear-item', () => newSalt('run2', 0))).toBe(ear);
    consumeFreshCall('ear-item');
  });

  it('show, leave, re-enter: a different passage, with or without excerpts left', () => {
    for (const sources of [NO_LIB, null]) {
      mem.clear();
      const d = base();
      const s1 = freshSaltFor(d.itemId, () => newSalt('run1', 0), Date.now(), saltOfShowing('run1'));
      const a = servedReading(d, s1, { sources, items: {} });
      const s2 = freshSaltFor(d.itemId, () => newSalt('run2', 0), Date.now(), saltOfShowing('run2'));
      const b = servedReading(d, s2, { sources, items: {} });
      expect(notesOf(a)).not.toBe(notesOf(b));
      expect(b.itemId).toBe(d.itemId);
    }
  });
});

describe('promotion round: a reading round take re-entered the same day shows a new passage', () => {
  it('re-salted per showing, the round tier still read from its salt', () => {
    const day = '2026-12-22';
    const keys = [{ pc: 0, minor: false }, { pc: 7, minor: false }];
    const round = freshRoundDrills('keys', 'reading', 2, keys, day);
    expect(round.length).toBe(2);
    const d = round[0];
    expect(isReadingCall(d.spec)).toBe(true);
    const a = servedReading(d, `${d.spec.salt}.runA.0`, { sources: NO_LIB, items: {} });
    const b = servedReading(d, `${d.spec.salt}.runB.0`, { sources: NO_LIB, items: {} });
    expect(notesOf(a)).not.toBe(notesOf(b));
    expect(roundTierOfSalt(a.spec.salt)).toBe(2);
    expect(a.title).toEqual(d.title);
  });
});
