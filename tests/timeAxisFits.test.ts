// SPEC-TIME-DEPTH §2.1, §4 (TD5, the click part) and LBC §4.5: the click values `bar2` and `bar4` (the click on beat 1 every
// 2 / 4 bars) are rows of the one axis table (expr.ts). They open by the learner's level in Pulse (Level 7 / 8), the sparse
// clicks (`gap`, `bar2`, `bar4`) only at ♩72 or faster, never with a slow take (≤ 3 s between clicks), and the coach's
// ladder reaches them only at those levels. The drill model needs nothing new: `one` + `gap` is what clickPlan reads.
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { keyFacet } from '../src/engine/drills/keyFacet';
import { CLICK_LADDER, CLICK_OPEN, clickLadder, exprCandidates, fits, SPARSE_CLICK_FLOOR_BPM, withClick, type ExprValue, type ThinClick } from '../src/engine/drills/expr';
import { clickIsFull, clickNotice, clickPlan } from '../src/engine/drills/timeline';
import { PHRASES } from '../src/engine/drills/coachPhrases';
import { CLICK_PHRASE, clickLine } from '../src/engine/drills/keyCoach';
import type { Drill } from '../src/engine/drills/types';

const scale = (): Drill => generate({ family: 'scales', kind: 'scale', key: 0, hands: 'RL', scale: 'major', octaves: 2 });
/** Bars (after the count-in) whose beat 1 sounds, and whether any other beat sounds. */
function heardBars(d: Drill, bpm = 100): { bars: number[]; offBeat: boolean } {
  const p = clickPlan(d, bpm);
  const m = d.meter || 4;
  const bars: number[] = [];
  let offBeat = false;
  for (let i = p.countIn; i < p.clicks.length - 1; i++) {
    const b = i - p.countIn;
    if (p.clicks[i].silent) continue;
    if (b % m === 0) bars.push(b / m);
    else offBeat = true;
  }
  return { bars, offBeat };
}
const V = (axis: ExprValue['axis'], value: string): ExprValue => ({ axis, value });

describe('the click values bar2 and bar4 (one axis table)', () => {
  it('bar2 / bar4 are the click on beat 1 every 2 / 4 bars; the count-in stays full', () => {
    const d = { ...scale(), beats: 32 };
    const b2 = withClick(d, 'bar2');
    const b4 = withClick(d, 'bar4');
    expect([b2.click, b2.gap]).toEqual(['one', [1, 1]]);
    expect([b4.click, b4.gap]).toEqual(['one', [1, 3]]);
    expect(heardBars(b2)).toEqual({ bars: [0, 2, 4, 6], offBeat: false });
    expect(heardBars(b4)).toEqual({ bars: [0, 4], offBeat: false });
    const p = clickPlan(b4, 100);
    expect(p.clicks.slice(0, p.countIn).every((c) => !c.silent)).toBe(true);
    expect(clickIsFull(b2)).toBe(false);
  });
  it('the notice before the take and the coach line say the same words (en / he)', () => {
    expect(clickNotice(withClick(scale(), 'bar2'))).toEqual(PHRASES.clickBar2);
    expect(clickNotice(withClick(scale(), 'bar4'))).toEqual(PHRASES.clickBar4);
    for (const k of ['bar2', 'bar4'] as ThinClick[]) expect(PHRASES[CLICK_PHRASE[k]]).toEqual(clickLine(k));
  });
  it('they open at Pulse Level 7 / 8; the earlier values stay open at any level (VAR §2.8)', () => {
    expect(CLICK_OPEN).toMatchObject({ bar2: 7, bar4: 8 });
    expect(CLICK_LADDER.slice(-2)).toEqual(['bar2', 'bar4']);
    for (const w of [undefined, 0, 3, 6]) expect(clickLadder({ pulse: w })).toEqual(['all', '13', '24', 'one', 'gap']);
    expect(clickLadder({ pulse: 7 })).toEqual(['all', '13', '24', 'one', 'gap', 'bar2']);
    expect(clickLadder({ pulse: 8, jazz: true })).toEqual(['all', '24', '13', 'one', 'gap', 'bar2', 'bar4']);
  });
  it('candidates read the learner level in Pulse, the earned click level and the ♩72 floor of the sparse clicks', () => {
    const d = scale();
    const role = keyFacet(d)?.role;
    const clicks = (pulse: number, bpm: number, clickLv = 5) =>
      exprCandidates(d, { W: (s) => (s === 'pulse' ? pulse : 8), role, bpm, clickLv })
        .filter((v) => v.axis === 'click')
        .map((v) => v.value);
    expect(clicks(6, 100)).toEqual(['13', '24', 'one', 'gap']);
    expect(clicks(7, 100)).toEqual(['13', '24', 'one', 'gap', 'bar2']);
    expect(clicks(8, 100)).toEqual(['13', '24', 'one', 'gap', 'bar2']);
    expect(clicks(8, 100, 6)).toEqual(['13', '24', 'one', 'gap', 'bar2', 'bar4']);
    expect(clicks(8, SPARSE_CLICK_FLOOR_BPM - 1, 6)).toEqual(['13', '24', 'one']);
    expect(clicks(8, SPARSE_CLICK_FLOOR_BPM, 6)).toEqual(['13', '24', 'one', 'gap', 'bar2', 'bar4']);
  });
  it('never with a slow take: no sparse click at ♩40 or slower, and never more than 3 s between clicks', () => {
    for (const k of ['gap', 'bar2', 'bar4']) for (const bpm of ['36', '40', '50', '60']) expect(fits(V('click', k), V('slow', bpm), 8), `${k} ♩${bpm}`).toBe(false);
    expect(fits(V('click', '24'), V('slow', '40'), 8)).toBe(true);
  });
  it('a harmonic pedal with a sparse click waits for Level 7 (SPEC-PEDAL §6.3)', () => {
    for (const k of ['one', 'gap', 'bar2', 'bar4']) expect(fits(V('click', k), V('pedal', 'harmonic'), 6)).toBe(false);
  });
});
