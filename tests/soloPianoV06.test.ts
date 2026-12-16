// SPEC-SOLO-PIANO v0.6 §10 (owner 2026-12-16), tests SP13–SP16: one home per step and the §10.3 rule from step data; the
// also-records by component (a failed part credits nothing; a harmonize take over stride writes three); the S0 scaffold;
// the RH condition from L2 in Bass and LH harmony; E4 (an also-record never passes a sub-area alone).
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { genRbr, rbSalt } from '../src/engine/drills/rbrDrills';
import { cycleStep, entryStage } from '../src/engine/drills/rbrCycle';
import { groupPart, lhPartsOf, lhPartVerdicts, playedLhParts } from '../src/engine/drills/lhParts';
import { alsoCreditsOf, alsoRecordsOf, STEP_ALSO, STEP_SUB, subOf, SUB_AREA, subsOfArea } from '../src/engine/subAreas';
import { alsoPasses } from '../src/engine/alsoEvidence';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { soloSourceOf } from '../src/engine/soloEvidence';
import type { Drill, NoteResult } from '../src/engine/drills/types';

const LEVELS = catalog().flatMap((f) => f.levels);
const drillOf = (id: string, spec = 0): Drill => generate({ ...(LEVELS.find((l) => l.id === id)!.specs[spec] as object), key: 0 } as never);
const SOLO = new Set(subsOfArea('solo'));
const soloSteps = Object.keys(STEP_SUB).filter((id) => SOLO.has(STEP_SUB[id]) && STEP_SUB[id] !== 'reharm');

describe('SP13: every Solo step has one home, and the §10.3 rule reproduces the table from step data', () => {
  it('one home each; the also table only on mixed or chord-melody-over-bass steps, never the home itself', () => {
    for (const [id, cs] of Object.entries(STEP_ALSO)) {
      expect(SOLO.has(STEP_SUB[id]), id).toBe(true);
      for (const c of cs) expect(c.sub, id).not.toBe(STEP_SUB[id]);
    }
    expect(soloSteps.length).toBeGreaterThan(70);
  });
  it('rules 3–5 from the generated LH: Bass = only bass onsets; mixed (an also: Bass row) = both; LH harmony = a chord part', () => {
    const off: string[] = [];
    for (const id of soloSteps) {
      const sub = STEP_SUB[id];
      if (sub === 'chordmelody') continue; // rule 2 reads the RH voicing (the melody inside the chords), not the LH
      // a grouped step takes the row of its first option (§10.3)
      const p = lhPartsOf(drillOf(id));
      if (!p) continue; // the LH is the player's own (no written LH part)
      const mixed = (STEP_ALSO[id] ?? []).some((c) => c.sub === 'bass');
      const got = p.bass && p.chord ? 'mixed' : p.chord ? 'lhharmony' : 'bass';
      const want = mixed ? 'mixed' : sub;
      if (got !== want) off.push(`${id}: ${want} ≠ ${got}`);
    }
    // the broken-chord figures (Alberti, the pop LH, the shell stride and walking groups) hold their 3rd across onsets:
    // one note per onset reads as bass on onsets alone; the table files them by the figure (§10.3 rule 5), listed here
    expect(off.sort()).toMatchSnapshot();
  });
  it('the onset classifier: single notes, octaves, root–5th and tenths are bass; shells, guide tones, triads are chords', () => {
    expect(groupPart([36])).toBe('bass');
    expect(groupPart([36, 48])).toBe('bass');
    expect(groupPart([36, 43])).toBe('bass');
    expect(groupPart([36, 52])).toBe('bass'); // a 10th
    expect(groupPart([48, 58])).toBe('chord'); // root + 7th shell
    expect(groupPart([52, 58])).toBe('chord'); // guide tones
    expect(groupPart([48, 52, 55])).toBe('chord');
  });
});

describe('SP14: also-records by component', () => {
  const stride = drillOf('accomp-3');
  const per = (bad: (n: Drill['notes'][number]) => boolean): NoteResult[] => stride.notes.map((e) => ({ exp: e, played: null, dev: 0, ok: !bad(e) }));
  it('a mixed take with a failed bass part writes the home record (the take) and no Bass also-record', () => {
    expect(STEP_SUB['accomp-3']).toBe('lhharmony');
    const all = lhPartVerdicts(stride, per(() => false))!;
    expect(all).toEqual({ bass: true, chord: true });
    expect(alsoRecordsOf('accomp-3', 3, all)).toEqual(['also:bass:accomp-3:3']);
    const lowest = Math.min(...stride.notes.filter((n) => n.hand === 'L').map((n) => n.pitch));
    const failedBass = lhPartVerdicts(stride, per((n) => n.hand === 'L' && n.pitch === lowest))!;
    expect(failedBass.bass).toBe(false);
    expect(alsoRecordsOf('accomp-3', 3, failedBass)).toEqual([]);
    expect(subOf('also:bass:accomp-3:3')).toBe('bass');
  });
  it('a harmonize take over stride writes three records: the Harmonize item, Bass and LH harmony', () => {
    expect(STEP_SUB['k-rbr-1']).toBe('reharm');
    expect(alsoCreditsOf('k-rbr-1').map((c) => c.sub)).toEqual(['bass', 'lhharmony']);
    // C root on 1, the C chord on 2 (stride), the melody above
    const played = [
      { pitch: 36, on: 0 },
      { pitch: 52, on: 500 },
      { pitch: 55, on: 505 },
      { pitch: 60, on: 510 },
      { pitch: 72, on: 0 },
    ];
    const parts = playedLhParts(played, { below: 72, clusterMs: 80, ruleClean: true, rootAt: () => 0 })!;
    expect(parts).toEqual({ bass: true, chord: true });
    expect(alsoRecordsOf('k-rbr-1', 0, parts).length + 1).toBe(3);
    // a plain block-chord LH credits two (the item + LH harmony)
    const block = playedLhParts(played.slice(1), { below: 72, clusterMs: 80, ruleClean: true, rootAt: () => 0 })!;
    expect(alsoRecordsOf('k-rbr-1', 0, block)).toEqual(['also:lhharmony:k-rbr-1:0']);
    // a bass note that is not the slot's root: the bass part fails, no Bass record
    expect(playedLhParts(played, { below: 72, clusterMs: 80, ruleClean: true, rootAt: () => 7 })!.bass).toBe(false);
  });
  it('a part stands once clean in 2 separate sessions; the record is one source (E4: never a rank alone)', () => {
    const at = (h: number) => new Date(Date.UTC(2026, 11, 1, h)).toISOString();
    const one = alsoPasses([{ levelId: 'accomp-3', tier: 3, key: 0, partLog: [{ at: at(9), bpm: 100, bass: true }] }]);
    expect(one).toEqual([]);
    const two = alsoPasses([{ levelId: 'accomp-3', tier: 3, key: 0, partLog: [{ at: at(9), bpm: 100, bass: true }, { at: at(13), bpm: 100, bass: true }] }]);
    expect(two).toMatchObject([{ exerciseId: 'also:bass:accomp-3:3', tier: 3, key: 0, also: true }]);
  });
  // E4 (§10.5 item 4): a sub-area level needs at least two distinct sources. A Bass sub-area with two exercises of its own
  // at Level 3 (a range of one exercise never ranks under fix 1, whatever its records: rankRange)
  describe('E4: an also-record counts beside the sub-area\'s own pass, never alone', () => {
    const ex: AxisExercise[] = [{ id: 'k-lh-1', tier: 3, keys: 12, available: true } as AxisExercise, { id: 'k-lh-2', tier: 3, keys: 12, available: true } as AxisExercise];
    const p = (id: string, key: number, also = false): AxisPass => ({ exerciseId: id, tier: 3, key, at: key + 1, ...(also ? { also: true as const } : {}) });
    const rank = (passes: AxisPass[]) => axisRankStageA({ exercises: ex, passes, rankHW: null, placedTier: null, courseTop: 8, started: true, barHW: null }).rank;
    it('one source alone (one also-record id, in any number of keys) never ranks', () => {
      expect(rank([0, 5, 7, 2].map((k) => p('also:bass:accomp-3:3', k, true)))).toBeNull();
    });
    it('beside an own pass it is the second exercise: Level 3', () => {
      expect(rank([p('k-lh-1', 0)])).toBeNull();
      expect(rank([p('k-lh-1', 0), p('also:bass:accomp-3:3', 7, true)])).toBe(3);
    });
    it('two distinct sources (two steps\' also-records) are two sources: Level 3', () => {
      expect(rank([p('also:bass:accomp-3:3', 0, true), p('also:bass:k-nola-1:3', 7, true)])).toBe(3);
    });
  });
});

describe('SP15: the S0 scaffold never passes, never covers a key, never writes an also-record', () => {
  it('the first key enters at S0: the app plays the melody (ctx.top false), no Solo source; one clean take opens S1', () => {
    expect(entryStage(false)).toBe(0);
    const d = genRbr({ family: 'k-rbr', kind: 'rb-I-V', key: 0, hands: 'RL', salt: rbSalt(0, undefined, 'k') });
    expect(d.goal.rbr!.stage).toBe(0);
    expect(d.goal.rbr!.ctx.top).toBe(false);
    expect(soloSourceOf(d)).toBeNull();
    const s1 = genRbr({ family: 'k-rbr', kind: 'rb-I-V', key: 0, hands: 'RL', salt: rbSalt(1, undefined, 'k') });
    expect(s1.goal.rbr!.ctx.top).toBe(true);
    const mat = { id: 'm', meter: 4, beats: 4, melody: [], slots: [], at: [] } as never;
    const ok = cycleStep({ rule: 'rb-I-V', step: 'k-rbr-1', key: 0, fields: { rbrStage: 0 }, mat, take: { kept: 1, of: 1, trouble: [] }, clean: true, scope: null, now: new Date() });
    expect(ok.fields.rbrStage).toBe(1);
    const again = cycleStep({ rule: 'rb-I-V', step: 'k-rbr-1', key: 0, fields: { rbrStage: 0 }, mat, take: { kept: 0, of: 1, trouble: [0] }, clean: false, scope: null, now: new Date() });
    expect(again.fields.rbrStage).toBe(0);
  });
});

describe('SP16: from L2 a Bass or LH-harmony level needs an item with the RH playing, when one exists in range', () => {
  const ex = (id: string, rh = false): AxisExercise => ({ id, tier: 2, keys: 12, available: true, ...(rh ? { rh: true } : {}) }) as AxisExercise;
  const passes = (id: string): AxisPass[] => [0, 7].map((k, i) => ({ exerciseId: id, tier: 2, key: k, at: i + 1 }));
  const rank = (exs: AxisExercise[], ps: AxisPass[]) => axisRankStageA({ exercises: exs, passes: ps, rankHW: null, placedTier: null, courseTop: 8, started: true, barHW: null, conditions: ['rh'] });
  it('LH-alone passes only: not passed at L2, the bar names the RH step; one LH + RH item passes it', () => {
    expect(SUB_AREA.bass.rhFrom).toBe(2);
    expect(SUB_AREA.lhharmony.rhFrom).toBe(2);
    const exs = [ex('a'), ex('b'), ex('c', true)];
    const lhOnly = rank(exs, [...passes('a'), ...passes('b')]);
    expect(lhOnly.rank === null || lhOnly.rank < 2).toBe(true);
    expect(lhOnly.bar?.missing).toContain('rh');
    expect(rank(exs, [...passes('a'), ...passes('b'), ...passes('c')]).rank).toBe(2);
  });
  it('no LH + RH item in range: waived, and shown', () => {
    const r = rank([ex('a'), ex('b')], [...passes('a'), ...passes('b')]);
    expect(r.rank).toBe(2);
  });
});
