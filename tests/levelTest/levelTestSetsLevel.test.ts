// Owner 2026-12-24 (item 19): "The level test measures by the style the player chose, and one hand alone never sets a high level."
// A jazz player got Comping Level 8 from four Latin montuno takes, never asked to comp swing, and Chord melody Level 6 from eleven
// single notes, the left hand alone of a tune. The rule is data: UnitStep.sets, from the sub-area's `testNeeds` and the track's core.
import { describe, expect, it } from 'vitest';
import '../../src/engine/topics';
import { setsLevel, stepKeys, stepKeysAt, stepShape, testEdges, testUnits } from '../../src/engine/testUnits';
import { stepTrackTag, trackCore } from '../../src/engine/tracks';
import { SUB_AREA, type PianoSubId } from '../../src/engine/subAreas';
import { isTested, nextProbe, nextSitting, openLevelTest, recordTake, resultsOf, type TestCtx } from '../../src/engine/levelTest/run';
import { chooseProbe, pickAnchor } from '../../src/engine/levelTest/probe';
import { fittingSteps } from '../../src/engine/levelTest/fit';
import type { TestUnit } from '../../src/engine/levelTest/types';

const TRACKS = [['jazz'], ['classical'], ['jazz', 'classical']] as const;
const unitsOf = (tracks: readonly string[]): TestUnit[] => testUnits('keys', { tracks: [...tracks] as never }).filter(isTested);
const contentLevels = (u: TestUnit): number[] => [...new Set(u.steps.map((s) => s.level))].sort((a, b) => a - b);

/** The levels of a sub-area with no exercise that may set them (a gap of the content, listed; never filled with an unfitting one). */
const GAPS: Readonly<Record<string, number[]>> = { 'jazz comping': [3, 4], 'jazz bass': [3], 'classical build': [5] };

describe('which exercises may set a level', () => {
  it('the two of the review may not; the core of jazz comping may', () => {
    for (const id of ['k-montuno-7', 'k-montuno-18', 'k-brazil-7', 'k-gospel-9', 'k-organ-3', 'k-pop-5']) expect(trackCore(id), id).toBe(false);
    for (const id of ['k-harrisline-8', 'k-comp-18', 'k-comp-10', 'scales-3', 'cadences-9']) expect(trackCore(id), id).toBe(true);
    expect(stepShape('k-tex-22')).toMatchObject({ hands: 1, voices: 1 });
    for (const id of ['k-tex-21', 'k-tex-22', 'k-tex-24']) expect(setsLevel(SUB_AREA.chordmelody, id), id).toBe(false);
    for (const id of ['k-tex-6', 'k-harm-3', 'k-harm-13']) expect(setsLevel(SUB_AREA.chordmelody, id), id).toBe(true);
    // one hand by nature: not touched
    for (const id of ['scales-1', 'arpeggios-1', 'fingers-1']) expect(setsLevel(SUB_AREA[id.split('-')[0] as PianoSubId], id), id).toBe(true);
  });
  it('sweep: every sub-area, track, level, seed and confirmation: a probe is of the track\'s core and asks for what the skill needs', () => {
    let n = 0;
    for (const tracks of TRACKS)
      for (const u of unitsOf(tracks)) {
        const need = SUB_AREA[u.sub as PianoSubId].testNeeds;
        const view = { ...u, steps: [...fittingSteps(u, { takes: {} })] };
        for (const L of u.levels)
          for (const seed of ['a', 'b', 'c', 'd', 'e', 'f'])
            for (const confirm of [false, true]) {
              const a = pickAnchor(view, L, { takes: {} }, seed);
              const c = a && chooseProbe(view, L, a, { confirm, use: { takes: {} }, seed, asked: new Set() });
              expect(c, `${u.key} L${L}`).toBeTruthy();
              const id = c!.step.id;
              n++;
              expect(stepTrackTag(id) ?? '', `${u.key} L${L} ${id}`).not.toContain(':');
              if (need?.hands) expect(stepShape(id).hands, `${u.key} L${L} ${id}`).toBe(2);
              if (need?.voices) expect(stepShape(id).voices, `${u.key} L${L} ${id}`).toBeGreaterThanOrEqual(need.voices);
            }
      }
    expect(n).toBeGreaterThan(3000);
  });
  it('the levels left without a probe are the known gaps, no other', () => {
    const got: Record<string, number[]> = {};
    for (const t of ['jazz', 'classical'])
      for (const u of unitsOf([t])) {
        const lost = contentLevels(u).filter((l) => !u.levels.includes(l));
        if (lost.length) got[`${t} ${u.sub}`] = lost;
      }
    expect(got).toEqual(GAPS);
  });
});

describe('a player of about Level 4', () => {
  // up to Level 4 he plays everything; above it, only what is easier than its level says: a side style, one hand or one line
  const levels = (track: string): Record<string, number | null> => {
    const units = testUnits('keys', { tracks: [track] as never });
    const ctx = { units, edges: testEdges(units), known: () => null, knownArea: () => null, selfLevel: 4, cleanSteps: new Set(), use: { takes: {} }, keysOf: (id: string, at?: { level: number }) => (at ? stepKeysAt(id, at.level) : stepKeys(id)), secondsOf: () => 45 } as unknown as TestCtx;
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: 's1', catalogue: 'x' });
    for (let i = 0; i < 400; i++) {
      const s = nextProbe(st, ctx);
      if (s.kind === 'done') return Object.fromEntries(Object.entries(resultsOf(s.state)).map(([k, r]) => [k, r.level]));
      if (s.kind === 'sitting-end') {
        st = nextSitting(s.state);
        continue;
      }
      const sub = SUB_AREA[units.find((u) => u.key === s.probe.unit)!.sub as PianoSubId];
      st = recordTake(s.state, ctx, s.probe.level <= 4 || !setsLevel(sub, s.probe.step) ? 'clean' : 'miss');
    }
    throw new Error('the test did not end');
  };
  it('jazz: no sub-area above 4 (Comping came out at 8); classical: none either (Building chords came out at 5)', () => {
    for (const t of ['jazz', 'classical']) {
      const r = levels(t);
      expect(Object.keys(r).length).toBeGreaterThan(12);
      for (const [k, l] of Object.entries(r)) expect(l ?? 0, `${t} ${k}`).toBeLessThanOrEqual(4);
      for (const k of ['scales', 'build', 'connect', 'lhharmony', 'reading']) expect(r[k], `${t} ${k}`).toBe(4);
    }
  });
});
