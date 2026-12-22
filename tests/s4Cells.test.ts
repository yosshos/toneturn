// AUDIT-PIANO-READY S4: the seven gating cells a tester at Levels 1-4 meets first (articulation@1-3, melodic@3, harmonic@3-4,
// pulse@4) hold at least two steps each, off KNOWN_EMPTY, at the right tier, with a lesson, in the one drill engine: the
// slurs and dots are the notes' own `slur` / `stac` flags read by the existing marks grader, the ear steps use the existing
// play-back chord sets, the pulse steps carry the level's click from the axis table.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, levelDrills } from '../src/engine/drills/plan';
import { clickPlan } from '../src/engine/drills/timeline';
import { contentTier } from '../src/engine/contentTier';
import { KNOWN_EMPTY, stepsOfSub } from '../src/engine/subAreaLevels';
import { STEP_SUB } from '../src/engine/subAreas';
import { lessonOf } from './lessonOf';

const CELLS: Record<string, string[]> = {
  'articulation@1': ['control-31', 'control-32'],
  'articulation@2': ['control-22', 'control-33'],
  'articulation@3': ['control-23', 'control-34'],
  'melodic@3': ['k-ear-24', 'k-ear-25'],
  'harmonic@3': ['k-ear-26', 'k-ear-27'],
  'harmonic@4': ['k-ear-28', 'k-ear-29'],
  'pulse@4': ['k-rhythm-26', 'k-rhythm-27'],
};
const level = (id: string) => families('piano').flatMap((f) => f.levels).find((l) => l.id === id)!;

describe('S4: the seven cells are filled', () => {
  it('each cell is off KNOWN_EMPTY and holds its two steps, at the cell level', () => {
    for (const [cell, ids] of Object.entries(CELLS)) {
      const [sub, lv] = cell.split('@');
      expect(KNOWN_EMPTY[cell], cell).toBeUndefined();
      for (const id of ids) {
        expect(STEP_SUB[id], id).toBe(sub);
        expect(contentTier(id), id).toBe(Number(lv));
      }
      expect(stepsOfSub(sub as never, Number(lv)).filter((x) => ids.includes(x)), cell).toEqual(ids);
    }
  });
  it('every step opens a lesson and has generated items, each with notes, in every key of the level', () => {
    for (const ids of Object.values(CELLS))
      for (const id of ids) {
        expect(lessonOf(`tech:${id}`), id).toBeTruthy();
        const ds = levelDrills(level(id), 'fifths-up');
        expect(ds.length, id).toBeGreaterThan(0);
        const seen = new Set<string>();
        for (const d of ds) {
          expect(d.notes.length + (d.listen?.notes.length ?? 0), `${id} ${d.itemId}`).toBeGreaterThan(0);
          expect(seen.has(d.itemId), `${id} duplicate ${d.itemId}`).toBe(false);
          seen.add(d.itemId);
        }
      }
  });
});

describe('S4: the lessons', () => {
  it('each step opens the lesson of its topic (the slur lesson is new; the others are the existing ear and click lessons)', () => {
    const want: Record<string, string> = { 'control-22': 'slurs-and-dots', 'control-23': 'slurs-and-dots', 'control-31': 'slurs-and-dots', 'control-32': 'slurs-and-dots', 'control-33': 'slurs-and-dots', 'control-34': 'slurs-and-dots', 'k-ear-24': 'degrees-135', 'k-ear-25': 'degrees-135', 'k-ear-26': 'hearing-progressions', 'k-ear-27': 'hearing-progressions', 'k-ear-28': 'hearing-progressions', 'k-ear-29': 'hearing-progressions', 'k-rhythm-26': 'click-backbeat', 'k-rhythm-27': 'click-backbeat' };
    for (const [id, l] of Object.entries(want)) expect(lessonOf(`tech:${id}`), id).toBe(l);
  });
});

describe('S4: Touch · articulation', () => {
  it('a slur joins a pair or a group, a dot is a staccato note; the marks grader reads them', () => {
    const marks = (id: string) => levelDrills(level(id), 'fifths-up').filter((d) => d.spec.kind === 'art-group');
    for (const id of ['control-22', 'control-33', 'control-23', 'control-34']) {
      const ds = marks(id);
      expect(ds.length, id).toBeGreaterThan(0);
      for (const d of ds) {
        expect(d.goal.marks, d.itemId).toBe('artic');
        const slurs = new Map<string, number>();
        for (const n of d.notes) if (n.slur !== undefined) slurs.set(`${n.hand}${n.slur}`, (slurs.get(`${n.hand}${n.slur}`) ?? 0) + 1);
        expect(slurs.size, d.itemId).toBeGreaterThan(0);
        const op = d.spec.option ?? 0;
        for (const c of slurs.values()) expect(c, d.itemId).toBe(op === 0 ? 2 : op === 1 ? 2 : 3);
        expect(d.notes.some((n) => n.stac), d.itemId).toBe(op > 0);
      }
    }
  });
  it('the plain legato / staccato steps are one octave: eight notes up, then back down', () => {
    for (const id of ['control-31', 'control-32'])
      for (const d of levelDrills(level(id), 'fifths-up')) {
        expect(d.spec.octaves, d.itemId).toBe(1);
        expect(d.goal.articulation === 'legato' || d.goal.articulation === 'staccato', d.itemId).toBe(true);
      }
  });
});

describe('S4: By ear', () => {
  it('the L3 melody is built on the chords of I, IV, V; the left-hand step plays an octave lower with the left hand', () => {
    for (const d of levelDrills(level('k-ear-24'), 'fifths-up')) expect(d.notes.every((n) => n.hand === 'R'), d.itemId).toBe(true);
    for (const d of levelDrills(level('k-ear-25'), 'fifths-up')) expect(d.notes.every((n) => n.hand === 'L'), d.itemId).toBe(true);
  });
  it('the bass-line steps answer with one left-hand note per chord; the chord steps answer with all the notes of each chord', () => {
    for (const id of ['k-ear-26', 'k-ear-28']) for (const d of levelDrills(level(id), 'fifths-up')) expect(d.notes.length, d.itemId).toBe(4);
    for (const id of ['k-ear-27', 'k-ear-29']) for (const d of levelDrills(level(id), 'fifths-up')) expect(d.notes.length, d.itemId).toBeGreaterThanOrEqual(12);
  });
  it('L3 uses only I, IV and V; L4 adds ii and vi (the bass notes of the call)', () => {
    const MAJ_DEG = [0, 2, 4, 5, 7, 9, 11];
    // (the call's chords, after each window's key lead-in bar)
    const rootsOf = (d: ReturnType<typeof levelDrills>[number]) => (d.listen?.notes ?? []).filter((n) => !(d.listen?.windows ?? []).some(([a]) => n.beat >= a - 1e-6 && n.beat < a + 4 - 1e-6)).map((n) => n.midi[0]);
    for (const d of levelDrills(level('k-ear-26'), 'fifths-up').filter((x) => !x.spec.minor)) {
      const key = d.spec.key;
      const pcs = new Set(rootsOf(d).map((m) => (((m - key) % 12) + 12) % 12));
      for (const pc of pcs) expect([0, 5, 7], `${d.itemId} ${pc}`).toContain(pc);
    }
    let sawL4 = false;
    for (const d of levelDrills(level('k-ear-28'), 'fifths-up').filter((x) => !x.spec.minor)) {
      const pcs = new Set(rootsOf(d).map((m) => (((m - d.spec.key) % 12) + 12) % 12));
      for (const pc of pcs) expect(MAJ_DEG, `${d.itemId} ${pc}`).toContain(pc);
      if (pcs.has(2) || pcs.has(9)) sawL4 = true;
    }
    expect(sawL4).toBe(true);
  });
});

describe('S4: Time · pulse', () => {
  it('each Pulse L4 item carries the click on 1 and 3 or on 2 and 4, with the count-in; quarters play four chords a bar', () => {
    for (const id of ['k-rhythm-26', 'k-rhythm-27'])
      for (const d of levelDrills(level(id), 'fifths-up')) {
        expect(['13', '24'], d.itemId).toContain(d.click);
        const p = clickPlan(d, 80);
        expect(p.countIn, d.itemId).toBeGreaterThan(0);
        expect(p.clicks.some((c) => c.silent), d.itemId).toBe(true);
      }
    const q = levelDrills(level('k-rhythm-27'), 'fifths-up')[0];
    expect(q.notes.filter((n) => n.hand === 'R' && n.beat < 4).length).toBeGreaterThanOrEqual(12);
  });
});
