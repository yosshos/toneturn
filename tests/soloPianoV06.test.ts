// SPEC-SOLO-PIANO v0.6 §10 (owner 2026-12-16), tests SP13–SP16: one home per step and the §10.3 rule from step data; the
// also-records by component (a failed part credits nothing; a harmonize take over stride writes three); the S0 scaffold;
// the RH condition from L2 in Bass and LH harmony; E4 (an also-record never passes a sub-area alone).
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { genRbr, rbSalt } from '../src/engine/drills/rbrDrills';
import { cycleStep, entryStage } from '../src/engine/drills/rbrCycle';
import { groupPart, lhGroupParts, lhPartsOf, lhPartVerdicts, playedLhParts } from '../src/engine/drills/lhParts';
import { alsoCreditsOf, alsoRecordsOf, STEP_ALSO, STEP_SUB, subOf, SUB_AREA, subsOfArea } from '../src/engine/subAreas';
import { alsoPasses } from '../src/engine/alsoEvidence';
import { axisRankStageA, type AxisExercise, type AxisPass } from '../src/engine/axisRank';
import { soloSourceOf } from '../src/engine/soloEvidence';
import { areaOf, areaDef, familyOfLevelId } from '../src/engine/areaMap';
import { alsoLine } from '../src/engine/sessionFrame/drills';
import { effortLine, type FrameToday } from '../src/engine/sessionFrame/model';
import type { ItemState } from '../src/engine/drills/types';
import type { Drill, ExpNote, NoteResult } from '../src/engine/drills/types';

const LEVELS = catalog().flatMap((f) => f.levels);
const drillOf = (id: string, spec = 0): Drill => generate({ ...(LEVELS.find((l) => l.id === id)!.specs[spec] as object), key: 0 } as never);
const SOLO = new Set(subsOfArea('solo'));
const soloSteps = Object.keys(STEP_SUB).filter((id) => SOLO.has(STEP_SUB[id]) && STEP_SUB[id] !== 'reharm');

describe('SP13: every Solo step has one home, and the §10.3 rule reproduces the table from step data', () => {
  it('one home each; the also table only on mixed or chord-melody-over-bass steps, never the home itself', () => {
    for (const [id, cs] of Object.entries(STEP_ALSO)) {
      // (SPEC-IMPROV-FOLD §14.4, owner 2026-12-20: an improvisation stage take with both hands credits Bass / LH harmony too)
      expect(SOLO.has(STEP_SUB[id]) || /^k-istage-\d+$/.test(id), id).toBe(true);
      for (const c of cs) expect(c.sub, id).not.toBe(STEP_SUB[id]);
    }
    expect(soloSteps.length).toBeGreaterThan(70);
  });
  it('rules 3–5 from the generated LH: Bass = only bass onsets; mixed (an also: Bass row) = both; LH harmony = a chord part', () => {
    const off: string[] = [];
    for (const id of soloSteps) {
      const sub = STEP_SUB[id];
      if (sub === 'chordmelody') continue; // rule 2 reads the RH voicing (the melody inside the chords), not the LH
      // a grouped step: its options together (§10.3: the first option's row, the others as also-credits — over a bass option
      // and a chord option that is the mixed row)
      const ps = (LEVELS.find((l) => l.id === id)!.specs as unknown[]).map((_, k) => lhPartsOf(drillOf(id, k))).filter((x) => !!x);
      if (!ps.length) continue; // the LH is the player's own (no written LH part)
      const p = { bass: ps.some((x) => x!.bass), chord: ps.some((x) => x!.chord) };
      const mixed = (STEP_ALSO[id] ?? []).some((c) => c.sub === 'bass');
      const got = p.bass && p.chord ? 'mixed' : p.chord ? 'lhharmony' : 'bass';
      const want = mixed ? 'mixed' : sub;
      if (got !== want) off.push(`${id}: ${want} ≠ ${got}`);
    }
    expect(off.sort()).toEqual([]);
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
  it('the figure decides what one onset cannot: broken chords, the 5–6 shuffle, guide-tone dyads, two-hand grips', () => {
    const L = (beat: number, ...ps: number[]): ExpNote[] => ps.map((pitch) => ({ pitch, beat, dur: 0.5, hand: 'L' }));
    const R = (beat: number, ...ps: number[]): ExpNote[] => ps.map((pitch) => ({ pitch, beat, dur: 0.5, hand: 'R' }));
    const parts = (ns: ExpNote[]) => [...new Set(lhGroupParts(ns).map((g) => g.part))].sort();
    // Alberti C–G–E–G (a note struck again, a 3rd spelt) and its closing note: chord
    expect(parts([...L(0, 48), ...L(0.5, 55), ...L(1, 52), ...L(1.5, 55), ...L(2, 48)])).toEqual(['chord']);
    // the boogie walk and the 1-5-8-9-10 sweep: lines, no note struck again in the window: bass
    expect(parts([...L(0, 36), ...L(0.5, 40), ...L(1, 43), ...L(1.5, 45), ...L(2, 46), ...L(2.5, 45), ...L(3, 43), ...L(3.5, 40)])).toEqual(['bass']);
    expect(parts([...L(0, 36), ...L(0.5, 43), ...L(1, 48), ...L(1.5, 50), ...L(2, 52), ...L(2.5, 50), ...L(3, 48), ...L(3.5, 43)])).toEqual(['bass']);
    // walking quarters: bass
    expect(parts([...L(0, 36), ...L(1, 40), ...L(2, 43), ...L(3, 42)])).toEqual(['bass']);
    // the 5–6 shuffle over a held root: bass
    expect(parts([...L(0, 36, 43), ...L(0.5, 36, 43), ...L(1, 36, 45), ...L(1.5, 36, 45)])).toEqual(['bass']);
    // guide tones of Cm7 → Fm7 (E♭–B♭ → E♭–A♭): chord, the 5th apart one too
    expect(parts([...L(0, 51, 58), ...L(1.5, 51, 58), ...L(4, 51, 56)])).toEqual(['chord']);
    // the dropped voice of a two-hand drop 2 (G3 under C4 E4 B♭4): chord; a bass note under a far melody: bass
    expect(parts([...L(0, 55), ...R(0, 60, 64, 70)])).toEqual(['chord']);
    expect(parts([...L(0, 36), ...R(0, 72)])).toEqual(['bass']);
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

describe('§10.6 items 9–10: the skill map and the daily plan follow the move (one area map, TRACKS T3)', () => {
  it('the Solo axis text (SKILL-MAP v7.2); the harmonize families and k-harm-2…13 rank and take their minutes in Solo piano; k-harm-1 in Repertoire', () => {
    expect(areaDef('keys', 'solo')!.def).toEqual({ en: 'Both hands alone: a bass line, left-hand chords, harmonizing a melody, chord melody', he: 'שתי הידיים לבד: קו בס, אקורדים ביד שמאל, הרמוניזציה של מנגינה, מנגינה באקורדים' });
    const area = (id: string) => areaOf('keys', familyOfLevelId(id), id);
    for (const id of ['k-rbr-1', 'k-rbr-30', 'k-ctone-1', 'k-harm-2', 'k-harm-13', 'k-reharm-4', 'k-theory-5', 'k-tune-7']) expect(area(id), id).toBe('solo');
    expect(area('k-harm-1')).toBe('repertoire');
    expect(['k-rbr-1', 'k-harm-2', 'k-ctone-1'].map(area)).not.toContain('harmony');
  });
});

describe('§10.6 item 11: the debrief names what a take also counted for', () => {
  const T = Date.UTC(2026, 11, 16, 9);
  const st = (part: { bass?: true; chord?: true }, at = T + 60_000): Record<string, ItemState> => ({ i: { itemId: 'i', partLog: [{ at: new Date(at).toISOString(), bpm: 90, ...part }] } as unknown as ItemState });
  const step = new Map([['i', 'accomp-3']]);
  it('a clean bass part of a stride take this session: "also counts for Bass"; none before the session, none for a chord part', () => {
    expect(alsoLine(step, st({ bass: true }), T)).toEqual({ en: 'also counts for Bass', he: 'נחשב גם לבס' });
    expect(alsoLine(step, st({ chord: true }), T)).toBeNull();
    expect(alsoLine(step, st({ bass: true }, T - 3_600_000), T)).toBeNull();
    expect(alsoLine(new Map([['i', 'k-lh-1']]), st({ bass: true }), T)).toBeNull();
  });
  it('the line is the effort line\'s last segment', () => {
    const t = { effort: { minutes: 12, takes: 9, clean: 6, closest: null }, also: { en: 'also counts for Bass', he: 'נחשב גם לבס' } } as unknown as FrameToday;
    expect(effortLine(t, 'en')).toBe('12 min · 9 takes · 6 clean · also counts for Bass');
    expect(effortLine(t, 'he')).toBe('12 דק׳ · 9 טייקים · 6 נקיים · נחשב גם לבס');
  });
});
