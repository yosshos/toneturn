// SPEC-TEMPO-ARC Phase 2 (owner 2026-12-15, Q1–Q4: SHADOW first): every drill take's detail row carries `arc` — what the
// one tempo arc would choose beside what the app does — and nothing the app does changes. Read by the 2027-01-08 review
// from toneturn_take_details.d.arc (the background detail upload, cloud/calibUpload.ts).
import { describe, expect, it } from 'vitest';
import { arcDetail, drillDetailOf } from '../src/engine/takeDetail';
import { noteArcStart, type ArcShadow } from '../src/engine/tempo/arc';
import { stepCap, tempoStep } from '../src/engine/tempo/step';
import { warmBpm } from '../src/engine/tempo/warm';
import type { Drill, ExpNote, TakeMetrics } from '../src/engine/drills/types';

const scale8 = (n = 16): ExpNote[] => Array.from({ length: n }, (_, i) => ({ pitch: 60 + [0, 2, 4, 5, 7, 9, 11, 12][i % 8], beat: i / 2, dur: 0.5, hand: 'R' }));
const drill = (o: Partial<Drill> = {}): Drill =>
  ({ itemId: 'scales:c-major', title: 't', notes: scale8(), beats: 8, meter: 4, keySig: 'C', startBpm: 60, goal: { evenness: true, hands: false }, spec: { family: 'scales', kind: 'major', key: 0, octaves: 1, hands: 'R' }, ...o }) as unknown as Drill;
const metrics = (o: Partial<TakeMetrics> = {}): TakeMetrics =>
  ({ bpm: 100, nps: 100 / 30, accuracy: 1, wrong: 0, missing: 0, timingMean: 5, timingSD: 12, cvR: 0.03, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, kot: null, kdr: null, hesitations: 0, glitches: [], chordToneOnBeats: null, voiceLeading: null, perNote: [], verdict: 'clean', src: 'midi', ...o }) as TakeMetrics;
const arcOf = (d: Drill, m: TakeMetrics, bpm: number): ArcShadow => (drillDetailOf(d, m, [], { bpm, at: '2026-12-15T09:00:00Z' })!.d.arc as ArcShadow);

describe('the arc shadow on the detail row (Q1: today\'s steps stay; the arc is logged beside them)', () => {
  it('a clean plain 8th-note take: today\'s next tempo is the one tempoStep; the arc\'s share adds only the slow term', () => {
    const d = drill();
    const m = metrics();
    const a = arcOf(d, m, 100);
    expect(a.v).toBe(1);
    expect(a).toMatchObject({ npb: 2, nb: 2, k: 1, ks: 'feat', g: 0.5, nu0: 2, h: 1, hs: 1, br: 'fast' });
    const today = (tempoStep(m, { nps: 100 / 30, drill: d }).nps * 60) / 2;
    expect(a.next.today).toBeCloseTo(today, 1);
    expect(a.next.share[0]).toBeCloseTo(stepCap(100 / 30), 3);
    // on plain 8ths at ♩100 the slow term is tiny: the arc's step is within a hair of today's
    expect(Math.abs(a.next.arc - a.next.today)).toBeLessThan(0.5);
    expect(a.warm[0]).toBe(warmBpm(100));
    expect(a.D).toBeGreaterThan(a.Ds);
    expect(a.mU).toBeGreaterThan(0);
  });
  it('a miss: both rules drop, never rise (the tempoRule invariant)', () => {
    const m = metrics({ verdict: 'not', accuracy: 0.6, wrong: 6 });
    const a = arcOf(drill(), m, 100);
    expect(a.next.today).toBeLessThanOrEqual(100);
    expect(a.next.arc).toBeLessThanOrEqual(100);
  });
  it('an arpeggio reads κ from the tagged factor; the arc steps smaller than today at the same ♩', () => {
    const arp: ExpNote[] = Array.from({ length: 16 }, (_, i) => ({ pitch: 60 + [0, 4, 7, 12][i % 4], beat: i / 4, dur: 0.25, hand: 'R' }));
    const d = drill({ itemId: 'arpeggios:c', notes: arp, beats: 4, spec: { family: 'arpeggios', kind: 'arp-maj', key: 0, octaves: 1, hands: 'R' } as unknown as Drill['spec'] });
    const a = arcOf(d, metrics({ bpm: 80, nps: 80 / 15 }), 80);
    expect(a.ks).toBe('arp');
    expect(a.k).toBeCloseTo(1 / 0.78, 3);
    expect(a.next.share[1]).toBeLessThan(a.next.share[0]);
  });
  it('Q2: a slow take is graded by seconds between events — "♩60" on 8ths is no slow take', () => {
    const slow8 = drill({ itemId: 'scales:c-major:x-slow-60', goal: { evenness: true, hands: false, expr: [{ axis: 'slow', value: '60' }] } as unknown as Drill['goal'] });
    expect(arcOf(slow8, metrics({ bpm: 60, nps: 2 }), 60).slow).toEqual({ today: 3, arc: null });
    const q: ExpNote[] = Array.from({ length: 8 }, (_, i) => ({ pitch: 60 + [0, 2, 4, 5, 7, 9, 11, 12][i], beat: i, dur: 1, hand: 'R' }));
    const slowQ = drill({ itemId: 'scales:c-major:x-slow-60', notes: q, beats: 8 });
    expect(arcOf(slowQ, metrics({ bpm: 60, nps: 1 }), 60).slow).toEqual({ today: 3, arc: 3 });
    expect(arcOf(drill(), metrics(), 100).slow).toBeUndefined();
  });
  it('Q3: a swing take logs today\'s band and the arc\'s (light: ♩260 today, ♩200 by the 0.12 s short note)', () => {
    const sw = drill({ goal: { evenness: true, hands: false, expr: [{ axis: 'swing', value: 'light' }] } as unknown as Drill['goal'] });
    const a = arcOf(sw, metrics({ bpm: 220, nps: 220 / 30 }), 220);
    expect(a.swing).toEqual({ v: 'light', today: [60, 260], arc: [null, 200], inT: true, inA: false });
  });
  it('Q4: the combination start the coach noted reaches its first take\'s row once', () => {
    const d = drill({ itemId: 'scales:c-major:x-accent-beat-1' });
    noteArcStart(d.itemId, { today: 36, arc: 0, exp: 44.8, bs: 75.4 });
    expect(arcOf(d, metrics({ bpm: 36, nps: 1.2 }), 36).start).toEqual({ today: 36, arc: 0, exp: 44.8, bs: 75.4 });
    expect(arcOf(d, metrics({ bpm: 36, nps: 1.2 }), 36).start).toBeUndefined();
  });
  it('nothing without a tempo (an untimed take) and nothing on eighth-pulse meters', () => {
    expect(arcDetail(drill(), metrics(), 0)).toEqual({});
    expect(arcDetail(drill({ pulse: 8 }), metrics(), 100)).toEqual({});
  });
  it('the row stays inside the detail size cap with the arc on it', () => {
    const t = drillDetailOf(drill({ goal: { evenness: true, hands: false, expr: [{ axis: 'swing', value: 'heavy' }] } as unknown as Drill['goal'] }), metrics(), [], { bpm: 100 })!;
    expect(JSON.stringify(t.d).length).toBeLessThan(4000);
    expect(t.d.arc).toBeTruthy();
  });
});

describe('no behaviour change (Q1): the step with no share function is today\'s step', () => {
  it('tempoStep with cap absent = stepCap; the arc\'s cap is only ever passed by the shadow', async () => {
    const m = metrics();
    for (const nps of [1, 2, 3.3, 5, 8]) expect(tempoStep(m, { nps }).nps).toBe(tempoStep(m, { nps, cap: stepCap }).nps);
    const { readFileSync, readdirSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []));
    // the arc's share (arcShare, via arcShadowOf) is read only by the shadow: no live tempo caller (tempoArc.ts and the rule's stepCap aside)
    const callers = files(join(__dirname, '../src')).filter((f) => !/[\\/]engine[\\/]tempo[\\/]/.test(f) && /\barcShare\b|\barcShadowOf\b/.test(readFileSync(f, 'utf8')));
    expect(callers.map((f) => f.replace(/\\/g, '/').replace(/.*\/src\//, ''))).toEqual(['engine/takeDetail.ts']);
  });
});
