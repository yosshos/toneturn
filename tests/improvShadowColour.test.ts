// The colour notes of the rotating scale over each dominant and I span (rotation.ts colourNotes): the goal of the trial rule
// "play the color notes". The judged rule for a named mode is docs/SPEC-FOCUS-NOTES.md (keyNotes.test.ts).
import { describe, expect, it } from 'vitest';
import { STAGES } from '../src/engine/improv/stageLadder';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { colourNotes, spanColours, type HarmonySpan } from '../src/engine/rotation';
import type { ModeId } from '../src/engine/modes';
import '../src/engine/topics';

const G7 = (at: number): HarmonySpan => ({ at, beats: 4, root: 7, iv: [0, 4, 7, 10], q: 'dom', fn: 'V-maj' });
const CM = (at: number): HarmonySpan => ({ at, beats: 4, root: 0, iv: [0, 4, 7, 11], q: 'maj', fn: 'I' });
const withMode = (span: HarmonySpan, mode: ModeId) => ({ span, mode, pcs: spanColours({ span, mode }) });
const DOMS = [withMode(G7(0), 'altered')];
const TONICS = [withMode(CM(4), 'lydian')];

describe('what counts as a colour note', () => {
  it('altered over V adds ♭9 ♯9 ♭5/♯11 ♭13 over Mixolydian; Lydian over I adds the ♯4; the plain scale adds none', () => {
    expect(colourNotes('V-maj', 'altered', 7).sort((a, b) => a - b)).toEqual([1, 3, 8, 10]);
    expect(colourNotes('I', 'lydian', 0)).toEqual([6]);
    expect(colourNotes('V-maj', 'mixolydian', 7)).toEqual([]);
    expect(colourNotes('I', 'ionian', 0)).toEqual([]);
  });
  it('the goal keeps the colour pitch classes per scale per span', () => {
    expect(DOMS[0].pcs.sort((a, b) => a - b)).toEqual([1, 3, 8, 10]);
    expect(TONICS[0].pcs).toEqual([6]);
  });
});

describe('the generator writes the colour goal from the rotation plan', () => {
  const spec = (code: string, salt: string, key = 0, minor = false) => ({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: STAGES.findIndex((s) => s.code === code), ...(minor ? { minor: true } : {}), salt }) as never;
  it('a level-5 stage that opens altered over V: colour spans are dominants and I spans of 2+ beats, with their colour pcs', () => {
    let seen = 0;
    for (const code of ['5a', '5b', '5c', '5d']) {
      const st = STAGES.find((s) => s.code === code)!;
      for (let k = 0; k < 6; k++) {
        const d = genImprovStage(spec(code, `c${k}`, k, st.mode === 'minor'));
        const g = d.goal.stage!;
        if (st.cards.includes('harris')) {
          expect(g.colour).toBeUndefined();
          continue;
        }
        for (const c of g.colour ?? []) {
          seen++;
          expect(c.span.beats).toBeGreaterThanOrEqual(2);
          expect(c.span.fn === 'I' || /^V|^I7$|^IV7$/.test(c.span.fn)).toBe(true);
          expect(c.pcs.length).toBeGreaterThan(0);
          expect(c.pcs).toEqual(spanColours({ span: c.span as HarmonySpan, mode: c.mode }));
          expect(g.scales.find((s) => Math.abs(s.at - c.span.at) < 1e-6)?.mode).toBe(c.mode);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('no Harris stage has a colour goal', () => {
    for (const st of STAGES) {
      const d = genImprovStage(spec(st.code, 'h1'));
      const g = d.goal.stage!;
      if (st.cards.includes('harris')) expect(g.colour, st.code).toBeUndefined();
    }
  });
});
