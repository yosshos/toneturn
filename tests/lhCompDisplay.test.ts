// SPEC-LH-COMP-AXIS B4 (approved mockup 2026-12-22): what the screens say of the comping hand — the short step names, the
// take header (no brief row while the take runs), the result's one left-hand row in each of its states, and the Drills
// row's standing (the current step, each step's sessions).
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { STAGES } from '../src/engine/improv/stageLadder';
import { lhCompTake } from '../src/engine/improv/stageGen';
import { analyzeTake } from '../src/engine/drills/analyze';
import { lhStanding, lhTakeResult } from '../src/engine/alsoEvidence';
import { lhStepName, lhStepRhythm, PIANO_LH, rungOf, type LhLearner } from '../src/engine/improv/lhRung';
import { LiveLeadSheet, txSourceOf } from '../src/ui/ImprovTranscript';
import { ImproTake } from '../src/ui/ImproTake';
import { LhCompSteps } from '../src/ui/LhCompSteps';
import type { Drill, DrillSpec, ItemState, PlayedNote } from '../src/engine/drills/types';

const LEARNER: LhLearner = { level: () => 4, known: () => true };
const i = STAGES.findIndex((s) => s.code === '4a');
const base = generate({ family: 'k-istage', kind: 'is-stage', hands: 'RL', option: i, key: 0, tempo: 112 } as DrillSpec);
/** A learner at level 4: the frontier take (the 3rd on top, half notes). */
const d: Drill = lhCompTake(base, LEARNER, { kind: 'take' });
const BPM = 112;
const ms = 60000 / BPM;
/** The written left hand played as asked (`bend`: its first chord's lowest note a half step up), a right hand over it. */
const take = (bend = false, rhOnly = false): PlayedNote[] => {
  const lh = d.notes.filter((n) => n.hand === 'L').map((n, k) => ({ pitch: n.pitch + (bend && k === 0 ? 1 : 0), on: n.beat * ms, off: (n.beat + n.dur - 0.1) * ms, vel: 60 }));
  const rh = Array.from({ length: 64 }, (_, k) => ({ pitch: [72, 76, 79, 76][k % 4], on: (k / 2) * ms, off: (k / 2 + 0.4) * ms, vel: 70 }));
  return [...(rhOnly ? [] : lh), ...rh].sort((a, b) => a.on - b.on) as PlayedNote[];
};
const at = (day: number) => `2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`;
const entry = (day: number, rung: string) => ({ at: at(day), bpm: BPM, chord: true as const, rung });

describe('the short step names (one place)', () => {
  it('the mockup’s names; the long names stay as the brief reads them', () => {
    expect(lhStepName('V4', PIANO_LH)).toEqual({ en: 'rootless', he: 'בלי שורש' });
    expect(lhStepName('V5', PIANO_LH)).toEqual({ en: 'shells, 3rd on top', he: 'שלדים, טרצה למעלה' });
    expect(lhStepName('W1', PIANO_LH)).toEqual({ en: 'bass in 2', he: 'בס בשניים' });
    expect(rungOf(PIANO_LH, 'V5')!.name.en).toBe('shells with the 3rd on top');
    expect(rungOf(PIANO_LH, 'V4')!.name.en).toBe('rootless A/B');
  });
  it('a walking step and the written bass line name no rhythm beside them', () => {
    for (const v of ['W1', 'W2', 'bassline']) expect(lhStepRhythm({ v, r: 'R2' }, PIANO_LH)).toBeNull();
    expect(lhStepRhythm({ v: 'V5', r: 'R1' }, PIANO_LH)?.en).toBe('half notes');
  });
});

describe('the take: the lead sheet header names the left hand', () => {
  const sheet = (lang: 'en' | 'he') => renderToStaticMarkup(h(LiveLeadSheet, { src: txSourceOf(d), heard: null, beat: 4, lang, colours: false, onColours: () => {} }));
  it('step, "new" on the frontier, rhythm; "your line is written as you play" gives way', () => {
    const en = sheet('en');
    expect(en).toContain('data-lh-take="V5"');
    expect(en).toContain('shells, 3rd on top');
    expect(en).toContain('data-lh-frontier="1"');
    expect(en).toContain('half notes');
    expect(en).not.toContain('your line is written');
    expect(sheet('he')).toContain('<bdi>שלדים, טרצה למעלה</bdi>');
  });
  it('a take with no left hand keeps the written line', () => {
    const s = renderToStaticMarkup(h(LiveLeadSheet, { src: txSourceOf(generate({ family: 'k-istage', kind: 'is-stage', hands: 'R', option: STAGES.findIndex((x) => x.code === '1b'), key: 0, tempo: 80 } as DrillSpec)), heard: null, beat: -1, lang: 'en', colours: false, onColours: () => {} }));
    expect(s).toContain('your line is written');
    expect(s).not.toContain('data-lh-take');
  });
  it('the take screen names the left hand’s job beside the keyboard (owner 2026-12-22: why it was chosen is in the rules sheet)', () => {
    const take = (lang: 'en' | 'he') => renderToStaticMarkup(h(ImproTake, { drill: d, heard: null, beat: -1, lang, colours: false, onColours: () => {} }));
    expect(take('en')).toMatch(/data-impro-left="1"[\s\S]*Left hand: [^<]*half notes/);
    expect(take('he')).toMatch(/יד שמאל: /);
    expect(take('en')).not.toContain('data-lh-brief');
  });
});

describe('the result’s one left-hand row', () => {
  const result = (played: PlayedNote[], o: { wrote?: boolean; log?: ItemState['partLog']; countFrom?: number } = {}) => {
    const m = analyzeTake(d, BPM, played);
    return lhTakeResult(d, m, { wrote: o.wrote ?? !!m.parts?.chord, log: o.log ?? [entry(20, 'V5')], others: [], ...('countFrom' in o ? { countFrom: o.countFrom } : { countFrom: 100 }) });
  };
  it('counted: every chord as asked; the sessions of the step', () => {
    const r = result(take())!;
    expect(r.fit!.ok).toBe(r.fit!.of);
    expect(r.credit).toEqual({ state: 'counted', sessions: 1, of: 2 });
    expect(result(take(), { log: [entry(18, 'V5'), entry(20, 'V5')] })!.credit).toEqual({ state: 'counted', sessions: 2, of: 2 });
  });
  it('one chord off: not counted, all of them must fit', () => {
    const r = result(take(true))!;
    expect(r.fit!.ok).toBe(r.fit!.of - 1);
    expect(r.credit).toEqual({ state: 'fit', of: r.fit!.of });
  });
  it('a silent left hand: the same target, never "counted"', () => {
    const r = result(take(false, true))!;
    expect(r.credit).toEqual({ state: 'fit', of: r.fit!.of });
  });
  it('clean under the counting tempo: the tempo that counts; a warm-up says nothing of credit', () => {
    expect(result(take(), { wrote: false })!.credit).toEqual({ state: 'tempo', bpm: 100 });
    expect(result(take(), { wrote: false, countFrom: undefined })!.credit).toBeNull();
  });
  it('the microphone: not measured', () => {
    const mic = lhCompTake(base, LEARNER, { kind: 'take', mic: true });
    expect(lhTakeResult(mic, analyzeTake(mic, BPM, take(), undefined, { mic: true }), { wrote: false, log: [], others: [] })).toEqual({ credit: { state: 'mic' } });
  });
});

describe('the Drills row and its steps', () => {
  const logs = [[entry(18, 'V4'), entry(19, 'V4'), entry(20, 'V5')]];
  it('the current step is the one a take would serve; a higher step counts down within its part', () => {
    const s = lhStanding(logs, LEARNER, 4);
    expect(s.rungs[s.now].id).toBe('V5');
    const of = Object.fromEntries(s.rungs.map((r) => [r.id, r.sessions]));
    expect(of).toMatchObject({ V0: 0, V1: 0, V2: 2, V3: 2, V4: 2, V5: 1, W1: 0 });
  });
  const items = { x: { itemId: 'x', partLog: logs[0] } as unknown as ItemState };
  const row = (lang: 'en' | 'he', start?: { sheet?: boolean }) => renderToStaticMarkup(h(LhCompSteps, { items, learner: LEARNER, stageLevel: 4, lang, onPractise: () => {}, start }));
  it('the row: level, sessions, bar', () => {
    const s = row('en');
    expect(s).toContain('data-lh-comp-row="V5"');
    expect(s).toContain('Left hand in improvisation');
    expect(s).toContain('L5');
    expect(s).toContain('of <bdi dir="ltr">2</bdi> sessions');
    expect(s).toContain('width:50%');
  });
  it('no sessions yet: no "0 of 2"', () => {
    const s = renderToStaticMarkup(h(LhCompSteps, { items: {}, learner: LEARNER, stageLevel: 4, lang: 'en', onPractise: () => {} }));
    expect(s).not.toContain('sessions');
  });
});
