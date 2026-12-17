// 0.97 leftovers, voice: improvising (v-impro) is a section of "Find my level" — one measured take per step — and the
// first steps (v-first 4–7) are ✓ once a harder step that asks the same is passed (level test and placement probe).
import { describe, expect, it } from 'vitest';
import { DEFAULT_RANGE } from '../src/engine/vocal';
import { firstStepsStart, verdictOf, voiceRungOf, withFirstSteps } from '../src/engine/voiceTestSteps';
import { testUnits } from '../src/engine/testUnits';
import { IMPRO_LEVELS } from '../src/engine/voiceAudit7';
import { gradeScat } from '../src/engine/voiceGrade';
import { synthLine } from '../src/engine/voiceTime';
import { probeStarts, VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { withLadderFacts } from '../src/engine/ladderFacts';

describe('v-impro in the voice level test (the one engine: testUnits voice)', () => {
  const steps = testUnits('voice', { voiceRange: DEFAULT_RANGE }).flatMap((u) => u.steps);
  const rung = (ref: number) => voiceRungOf(ref, DEFAULT_RANGE)!;
  it('every v-impro level is a probe step, each a scat take one take can grade', () => {
    const imp = steps.filter((x) => x.family === 'v-impro').map((x) => Number(x.id.slice(6)));
    expect(imp.length).toBe(VOICE_FAMILIES.find((f) => f.id === 'v-impro')!.refs.length);
    expect(imp.map((r) => rung(r).item.scat!.mode)).toEqual(['trade', 'landing', 'scale', 'scale']);
  });
  it('other jazz scat stays out (guide tones over a whole form)', () => {
    for (const x of steps.filter((y) => y.family === 'v-jazz1')) expect(rung(Number(x.id.slice(6))).item.kind).not.toBe('scat');
  });
  it('one take of the pentatonic step is judged: inside the scale on the beat is clean, outside it is not', () => {
    const r0 = rung(2313);
    const it0 = r0.item;
    const b = 60 / it0.scat!.bpm;
    const good = [0, 4, 7, 4, 9, 0, 4, 0, 9, 0, 9, 0, 7, 2, 7, 2, 0, 4, 7, 4, 9, 0, 4, 0, 9, 0, 7, 2, 0, 4, 7, 0];
    const bad = good.map((pc) => (pc === 0 ? 1 : pc === 4 ? 5 : pc === 7 ? 6 : pc === 9 ? 10 : 11));
    const line = (pcs: number[]) => synthLine(pcs.map((pc, k) => ({ midi: 60 + pc, start: k * b, dur: b * 0.85 })));
    expect(verdictOf(gradeScat(it0, line(good), 0).grade.score, r0.pass)).toBe('clean');
    expect(verdictOf(gradeScat(it0, line(bad), 0).grade.score, r0.pass)).not.toBe('clean');
    expect(IMPRO_LEVELS.find((l) => l.level === 2313)!.pass).toBe(r0.pass);
  });
});

describe('the first steps after the level test', () => {
  const first = VOICE_FAMILIES.find((f) => f.id === 'v-first')!;
  it('nothing passed: nothing proved', () => {
    expect(firstStepsStart({})).toBeNull();
    expect(withFirstSteps({})).toEqual({});
  });
  it('a passed pitch step proves holding, sliding and matching (1–4); the rhythm needs a time step', () => {
    expect(firstStepsStart({ 'v-pitch': 2 })).toBe(5);
    // (v-time 2 = only 2411, long notes on the click; 3 = 2412 too, a one-bar echo of quarters and halves (760), still
    // easier than the rhythm sung back (780); 4 = 2413 too — SPEC-VOICE-2 §4.7.2)
    expect(firstStepsStart({ 'v-pitch': 2, 'v-time': 2 })).toBe(5);
    expect(firstStepsStart({ 'v-pitch': 2, 'v-time': 3 })).toBe(5);
    expect(firstStepsStart({ 'v-pitch': 2, 'v-time': 4 })).toBe(7);
  });
  it('pitch, time and a song passed: every first step is ✓ (v-first 4–7 no longer stay to do)', () => {
    const s = withFirstSteps({ 'v-pitch': 3, 'v-time': 4, 'v-songs': 2 });
    expect(s['v-first']).toBe(first.refs.length + 1);
    const f = withLadderFacts({}, { families: ['v-first'], items: {}, order: 'fifths-up', start: s as never, vocalPassed: [], at: '2026-11-16T10:00:00Z' });
    for (const ref of first.refs) expect(f.placedBy?.[`vocal:${ref}`], `vocal:${ref}`).toBeDefined();
  });
  it('a higher saved start for v-first stays', () => {
    expect(withFirstSteps({ 'v-pitch': 2, 'v-first': 7 })['v-first']).toBe(7);
  });
});

describe('the placement probe', () => {
  it('a clear hold and echo: v-first 1–4; with the time item 1–6; with the song all seven', () => {
    expect(probeStarts({ hold: 0.9, echo: 0.9, time: 0.5, song: 0.5 })['v-first']).toBe(5);
    expect(probeStarts({ hold: 0.9, echo: 0.9, time: 0.9, song: 0.5 })['v-first']).toBe(7);
    expect(probeStarts({ hold: 0.9, echo: 0.9, time: 0.9, song: 0.9 })['v-first']).toBe(8);
    expect(probeStarts({ hold: 0.9, echo: 0.5, time: 0.9, song: 0.9 })['v-first']).toBeUndefined();
  });
});
