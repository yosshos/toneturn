// B6 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §5.3 point 6, SPEC-RBI-ROTATION §5): colour coverage at the improvisation stages.
// At least one colour note (what sets the rotating scale apart from its function's plain scale: altered over V, Lydian over I)
// in each dominant span and each I span of 2+ beats. SHADOW until 2027-01-08: shown, logged, never a factor.
import { describe, expect, it } from 'vitest';
import { measureStage, stageFactors, shadowShown, stageShadowRecord, type StageGoal } from '../src/engine/improv/stageMeasure';
import { STAGES } from '../src/engine/improv/stageLadder';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { colourNotes, spanColours, type HarmonySpan } from '../src/engine/rotation';
import type { ModeId } from '../src/engine/modes';
import type { PlayedNote } from '../src/engine/drills/types';
import '../src/engine/topics';

const LRI = '⁦', PDI = '⁩';
const ltr = (x: string) => `${LRI}${x}${PDI}`;
const BPM = 100;
const BEAT = 60000 / BPM;

/** One 4-beat bar of G7 then Cmaj7 per two bars, twice: G7 at 0, 8; Cmaj7 at 4, 12 (4 beats each). */
const G7 = (at: number): HarmonySpan => ({ at, beats: 4, root: 7, iv: [0, 4, 7, 10], q: 'dom', fn: 'V-maj' });
const CM = (at: number): HarmonySpan => ({ at, beats: 4, root: 0, iv: [0, 4, 7, 11], q: 'maj', fn: 'I' });
const withMode = (span: HarmonySpan, mode: ModeId) => ({ span, mode, pcs: spanColours({ span, mode }) });
const goal = (colour: StageGoal['colour'], o: Partial<StageGoal> = {}): StageGoal => ({
  code: 't', level: 5, checks: [], feel: 'straight', minPerBar: 1, windows: [[0, 16]], chorusBeats: 16, choruses: 1, colour,
  scales: [
    { at: 0, beats: 4, root: 7, pcs: [7, 8, 10, 11, 1, 3, 5], cts: [7, 11, 2, 5], sym: 'G7', mode: 'altered' },
    { at: 4, beats: 4, root: 0, pcs: [0, 2, 4, 6, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'Cmaj7', mode: 'lydian' },
    { at: 8, beats: 4, root: 7, pcs: [7, 8, 10, 11, 1, 3, 5], cts: [7, 11, 2, 5], sym: 'G7', mode: 'altered' },
    { at: 12, beats: 4, root: 0, pcs: [0, 2, 4, 6, 7, 9, 11], cts: [0, 4, 7, 11], sym: 'Cmaj7', mode: 'lydian' },
  ],
  ...o,
});
/** Notes as [beat, midi]; each a half beat long. */
const take = (ns: [number, number][]): PlayedNote[] => ns.map(([b, p]) => ({ pitch: p, on: b * BEAT, off: (b + 0.5) * BEAT, vel: 70 }));
const colourItem = (m: ReturnType<typeof measureStage>) => m.shadow.find((s) => s.id === 'colour');

const DOMS = [withMode(G7(0), 'altered'), withMode(G7(8), 'altered')];
const TONICS = [withMode(CM(4), 'lydian'), withMode(CM(12), 'lydian')];
// G7 chord tones: G B D F (67 71 62+12 65+12); altered colour: A♭ B♭ D♭ E♭
const CT_G = [67, 71, 74, 77];
const CT_C = [72, 76, 79, 83];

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

describe('colour coverage per dominant and per I span', () => {
  const g = goal([...DOMS, ...TONICS]);
  it('chord tones only: they fit every scale, so no span is covered (low coverage)', () => {
    const m = measureStage(g, BPM, take([...CT_G.map((p, i) => [i, p] as [number, number]), ...CT_C.map((p, i) => [4 + i, p] as [number, number]), ...CT_G.map((p, i) => [8 + i, p] as [number, number]), ...CT_C.map((p, i) => [12 + i, p] as [number, number])]));
    expect(colourItem(m)).toMatchObject({ id: 'colour', value: 0, target: 0.75, ok: false, of: 4, kind: 'mix' });
    // the old measure passes the same line: this is what the new one adds
    expect(m.inScale).toBeGreaterThanOrEqual(0.85);
  });
  it('altered notes over V are covered', () => {
    const m = measureStage(goal(DOMS), BPM, take([[0, 68], [1, 71], [2, 70], [3, 67], [8, 73], [9, 71], [10, 75], [11, 67]]));
    expect(colourItem(m)).toMatchObject({ value: 1, ok: true, of: 2, kind: 'dom' });
  });
  it('three of four spans: 75 % meets the target; two of four does not', () => {
    const three = measureStage(g, BPM, take([[0, 68], [1, 67], [4, 78], [5, 72], [8, 70], [9, 67], [12, 74], [13, 72]]));
    expect(colourItem(three)).toMatchObject({ value: 0.75, ok: true, of: 4 });
    const two = measureStage(g, BPM, take([[0, 68], [1, 67], [4, 78], [5, 72], [8, 71], [9, 67], [12, 74], [13, 72]]));
    expect(colourItem(two)).toMatchObject({ value: 0.5, ok: false, of: 4 });
  });
  it('a span with no notes is not counted against the take; a take with none in any span has no colour item', () => {
    const m = measureStage(g, BPM, take([[0, 68], [1, 67], [4, 78], [5, 72]]));
    expect(colourItem(m)).toMatchObject({ value: 1, of: 2 });
    expect(colourItem(measureStage(g, BPM, []))).toBeUndefined();
  });
  it('the I span reads its own colour: the ♯4 over Cmaj7 (F♯), not a plain scale note', () => {
    const m = measureStage(goal(TONICS), BPM, take([[4, 72], [5, 77], [6, 79], [12, 72], [13, 78]]));
    expect(colourItem(m)).toMatchObject({ value: 0.5, of: 2, kind: 'tonic' });
  });
  it('no colour goal (a Harris stage, or only the plain scale shown): no item', () => {
    expect(colourItem(measureStage(goal(undefined), BPM, take([[0, 68], [1, 67]])))).toBeUndefined();
    expect(colourItem(measureStage(goal([]), BPM, take([[0, 68], [1, 67]])))).toBeUndefined();
  });
});

describe('it is shadow: never a factor, never a verdict', () => {
  const line = take([...CT_G.map((p, i) => [i, p] as [number, number]), ...CT_C.map((p, i) => [4 + i, p] as [number, number]), ...CT_G.map((p, i) => [8 + i, p] as [number, number]), ...CT_C.map((p, i) => [12 + i, p] as [number, number])]);
  it('the take\'s factors are the same with and without the colour goal', () => {
    const a = measureStage(goal([...DOMS, ...TONICS]), BPM, line);
    const b = measureStage(goal(undefined), BPM, line);
    expect(stageFactors(a, goal([...DOMS, ...TONICS]), BPM)).toEqual(stageFactors(b, goal(undefined), BPM));
    expect({ ...a, shadow: a.shadow.filter((s) => s.id !== 'colour') }).toEqual(b);
  });
});

describe('what the debrief says: measured, then target, figures in isolates, never a zero', () => {
  const onlyColour = (m: ReturnType<typeof measureStage>) => shadowShown({ ...m, shadow: m.shadow.filter((s) => s.id === 'colour') }, BPM)!.lines[0];
  it('a miss with a value: "Colour 1 of 2 dominants · target 75%" with the fix; he figures in LTR isolates', () => {
    const m = measureStage(goal(DOMS), BPM, take([[0, 68], [1, 67], [8, 71], [9, 67]]));
    const l = onlyColour(m);
    expect(l.en).toBe('Colour 1 of 2 dominants · target 75% — Reach for the colour notes of the scale shown');
    expect(l.he).toBe(`צבע: ${ltr('1')} מתוך ${ltr('2')} דומיננטים, יעד ${ltr('75%')} — נגנו את צלילי הצבע של הסולם המוצג`);
  });
  it('a measured zero says only the target and the fix: no bare 0 in either language', () => {
    const m = measureStage(goal(DOMS), BPM, take([[0, 67], [1, 71], [8, 71], [9, 67]]));
    const l = onlyColour(m);
    expect(l.en).toBe('Target colour in 75% of the dominants: reach for the colour notes of the scale shown');
    expect(l.he).toBe(`יעד: צבע ב־${ltr('75%')} מהדומיננטים. נגנו את צלילי הצבע של הסולם המוצג`);
    for (const t of [l.en, l.he]) expect(t).not.toMatch(/(^|[^\d.])0(%| of|\b)/);
  });
  it('all met reads "all met"; the legend says not graded', () => {
    const m = measureStage(goal(DOMS), BPM, take([[0, 68], [1, 67], [8, 73], [9, 67]]));
    const ok = { ...m, shadow: m.shadow.filter((s) => s.id === 'colour') };
    expect(shadowShown(ok, BPM)).toEqual({ lines: [], met: true });
  });
});

describe('the log and the take detail carry it', () => {
  it('the shadow record keeps the share, the target, the spans and whether it was met', () => {
    const g = goal(DOMS);
    const m = measureStage(g, BPM, take([[0, 68], [1, 67], [8, 71], [9, 67]]));
    const r = stageShadowRecord(m, g, BPM, 'clean', '2026-12-14T09:00:00Z')!;
    expect(r.items.find((i) => i.id === 'colour')).toEqual({ id: 'colour', v: 0.5, t: 0.75, ok: false, of: 2 });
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

describe('the server row: d.ss carries the colour item', () => {
  it('a stage take whose rotation has colour notes logs colour with its share, target and spans', async () => {
    const { analyzeTake } = await import('../src/engine/drills/analyze');
    const { drillDetailOf } = await import('../src/engine/takeDetail');
    let done = false;
    for (const code of ['5a', '5b', '5c', '5d', '4a', '4c']) {
      for (let k = 0; k < 8 && !done; k++) {
        const d = genImprovStage({ family: 'k-istage', kind: 'is-stage', key: k, hands: 'RL', option: STAGES.findIndex((s) => s.code === code), salt: `ss${k}` } as never);
        const g = d.goal.stage!;
        if (!g.colour?.length) continue;
        const bpm = d.startBpm;
        const line: PlayedNote[] = [];
        for (let b = 0; b < d.beats; b++) {
          const sc = g.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
          line.push({ pitch: 60 + 12 + (((sc.cts[0] - 60) % 12) + 12) % 12, on: (b * 60000) / bpm, off: ((b + 0.4) * 60000) / bpm, vel: 70 });
        }
        const m = analyzeTake(d, bpm, line);
        const row = drillDetailOf(d, m, line, { bpm, at: '2026-12-14T09:00:00Z' })!;
        const ss = row.d.ss as { items: { id: string; v: number; t: number; ok: boolean; of?: number }[] };
        const c = ss.items.find((x) => x.id === 'colour');
        expect(c).toMatchObject({ t: 0.75, ok: false });
        expect(c!.of).toBeGreaterThan(0);
        expect(row.verdict).toBe(m.verdict);
        done = true;
      }
    }
    expect(done).toBe(true);
  });
});
