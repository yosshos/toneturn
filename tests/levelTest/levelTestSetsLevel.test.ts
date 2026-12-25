// Owner 2026-12-24 (item 19): "The level test measures by the style the player chose, and one hand alone never sets a high level."
// A jazz player got Comping Level 8 from four Latin montuno takes, never asked to comp swing, and Chord melody Level 6 from eleven
// single notes, the left hand alone of a tune. The rule is data: UnitStep.sets, from the sub-area's `testNeeds` and the track's core.
import { describe, expect, it } from 'vitest';
import '../../src/engine/topics';
import { asksSkill, setsLevel, stepKeys, stepKeysAt, stepShape, testEdges, testUnits } from '../../src/engine/testUnits';
import { sideRank, trackCore } from '../../src/engine/tracks';
import { SUB_AREA, type PianoSubId } from '../../src/engine/subAreas';
import { isTested, nextProbe, nextSitting, openLevelTest, recordTake, resultsOf, type TestCtx } from '../../src/engine/levelTest/run';
import { chooseProbe, pickAnchor } from '../../src/engine/levelTest/probe';
import { fittingSteps } from '../../src/engine/levelTest/fit';
import type { TestUnit } from '../../src/engine/levelTest/types';

const TRACKS = [['jazz'], ['classical'], ['jazz', 'classical']] as const;
const unitsOf = (tracks: readonly string[]): TestUnit[] => testUnits('keys', { tracks: [...tracks] as never }).filter(isTested);
const contentLevels = (u: TestUnit): number[] => [...new Set(u.steps.map((s) => s.level))].sort((a, b) => a - b);

/** The levels of a sub-area with no exercise of the track's core (a gap of the content, listed). */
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
  it('sweep: every sub-area, track, level, seed and confirmation: a probe is of the track\'s core where it has one, and asks for what the skill needs', () => {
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
              // a side style only where the core has nothing, the nearest one to the core first
              const core = u.steps.some((x) => x.level === L && x.sets === undefined);
              if (core) expect(trackCore(id), `${u.key} L${L} ${id}`).toBe(true);
              else expect(sideRank(id), `${u.key} L${L} ${id}`).toBe(Math.min(...u.steps.filter((x) => x.level === L && asksSkill(SUB_AREA[u.sub as PianoSubId], x.id)).map((x) => sideRank(x.id))));
              if (need?.hands) expect(stepShape(id).hands, `${u.key} L${L} ${id}`).toBe(2);
              if (need?.voices) expect(stepShape(id).voices, `${u.key} L${L} ${id}`).toBeGreaterThanOrEqual(need.voices);
            }
      }
    expect(n).toBeGreaterThan(3000);
  });
  it('the levels with no exercise of the core are the known gaps, no other; a side style serves in all but the classical one', () => {
    const got: Record<string, number[]> = {};
    for (const t of ['jazz', 'classical'])
      for (const u of unitsOf([t])) {
        const lost = contentLevels(u).filter((l) => !u.steps.some((s) => s.level === l && s.sets === undefined));
        if (t === 'jazz') expect(u.levels).toEqual(contentLevels(u));
        if (lost.length) got[`${t} ${u.sub}`] = lost;
      }
    expect(got).toEqual(GAPS);
  });
});

// Owner 2026-12-25: a side style never sets a level ALONE. Where the core has no exercise, a side style that asks for the same skill
// serves (pop before Latin), and counts only over a clean of the nearest core level below; the test then goes on to the core above.
describe('real players come out at their level', () => {
  const placed = (track: string, sub: PianoSubId, clean: (step: string, level: number) => boolean, self: number | null): number | null => {
    const units = testUnits('keys', { tracks: [track] as never });
    const mine = units.find((u) => u.sub === sub)!;
    const ctx = { units, edges: testEdges(units), known: () => null, knownArea: () => null, selfLevel: self, cleanSteps: new Set(), use: { takes: {} }, keysOf: (id: string, at?: { level: number }) => (at ? stepKeysAt(id, at.level) : stepKeys(id)), secondsOf: () => 45 } as unknown as TestCtx;
    let st = openLevelTest({ kind: 'course' }, ctx, { seed: `${sub}${self}`, catalogue: 'x' });
    for (let i = 0; i < 500; i++) {
      const s = nextProbe(st, ctx);
      if (s.kind === 'done') return resultsOf(s.state)[mine.key]?.level ?? null;
      if (s.kind === 'sitting-end') st = nextSitting(s.state);
      else st = recordTake(s.state, ctx, (s.probe.unit === mine.key ? clean(s.probe.step, s.probe.level) : s.probe.level <= 6) ? 'clean' : 'miss');
    }
    throw new Error('the test did not end');
  };
  const CASES = [['jazz', 'comping'], ['jazz', 'bass'], ['classical', 'build'], ['jazz', 'build'], ['jazz', 'lhharmony']] as const;
  it('of Level 2, 3, 4, 5 and 6: within one level, never above; whatever he said of himself', () => {
    for (const [track, sub] of CASES)
      for (const real of [2, 3, 4, 5, 6])
        for (const self of [4, null, 0]) {
          const got = placed(track, sub, (_, level) => level <= real, self);
          expect(got, `${track} ${sub} real ${real}`).toBeLessThanOrEqual(real);
          expect(got, `${track} ${sub} real ${real}`).toBeGreaterThanOrEqual(real - 1);
        }
  });
  it('who passes only side styles gets no level from them; who passes none of them is not held back by them', () => {
    for (const sub of ['comping', 'bass'] as const)
      for (const self of [4, null, 0]) {
        expect(placed('jazz', sub, (id) => !trackCore(id), self), sub).toBeNull();
        expect(placed('jazz', sub, (id, level) => trackCore(id) && level <= 6, self), sub).toBe(6);
      }
  });
  it('who passes only one hand or one line where the skill needs more gets no level (none is asked)', () => {
    for (const sub of ['comping', 'chordmelody'] as const) expect(placed('jazz', sub, (id) => !asksSkill(SUB_AREA[sub], id), 4), sub).toBeNull();
  });
});
