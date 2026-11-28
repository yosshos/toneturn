// SPEC-FINGERING F3 shadow mode, the live step (§16.2, §8.1): flags logged without offering, a neutral question only at
// the top straight take in a unit's band, at most once per cell per day; controls drawn once a day (G23).
import { describe, expect, it } from 'vitest';
import type { TakeTrace } from '../src/engine/drills/tendency';
import type { EvidenceStore, EvRow } from '../src/engine/fingering/evidence';
import { npsOf } from '../src/engine/fingering/marks';
import { shadowStep } from '../src/engine/fingering/shadowRun';
import { ALL_FIXED, LINE } from '../src/engine/fingering/copy';

const PER = 2;
const cell = 'scales:scale:2:o2';
const jit = (i: number) => ((i * 37) % 15) - 7;
const row = (bpm: number, R: number, k: number): EvRow => ({ at: new Date(Date.parse('2026-11-25T10:00:00Z') + k * 3_600_000).toISOString(), nps: npsOf(bpm, PER), R, n: 1, brk: 0, sites: [[6, R]], maxAbs: Math.abs(R), sdl: 8, verdict: 'clean', fs: 'f', item: 'scales:scale:2:RL:o2' });
const tempi = [80, 84, 88, 92, 96, 96, 92, 88, 84, 96, 100, 104, 108, 112, 116, 120, 100, 104, 108, 112, 116, 120];
const store: EvidenceStore = { [cell]: { Lud: tempi.map((b, i) => row(b, (b < 100 ? -12 : 19) + jit(i), i)) } };
const trace = (bpm: number, o: Partial<TakeTrace> = {}): TakeTrace => ({ v: 4, id: 'scales:scale:2:RL:o2', fam: 'scales', at: '2026-11-28T10:00:00Z', bpm, ioi: 60000 / bpm / PER, src: 'midi', kind: 'normal', verdict: 'clean', lead: 0, drift: null, cell, fs: 'f', xs: { L: { sdl: 8, g: { Lud: [10, 1, 0, 10, [[6, 10]]] } } }, ...o });
const step = (t: TakeTrace, o: { top?: number; asked?: boolean } = {}) => shadowStep({ trace: t, store, state: { units: [] }, per: PER, day: '2026-11-28', topToday: o.top ?? 0, askedToday: !!o.asked, rnd: () => 0.99 });

describe('the shadow step', () => {
  it('logs the T1 flag on the trace and asks at an in-band top take', () => {
    const s = step(trace(108));
    expect(s.fired).toMatchObject({ src: 'T1', group: 'Lud' });
    expect(s.state.units.filter((u) => u.kind === 'flag')).toHaveLength(1);
    expect(s.ask).toHaveLength(1);
  });
  it('never asks out of band, below the day\'s top, twice a day, on a cold, failed, mic, thinned or fingering take', () => {
    expect(step(trace(84)).ask).toHaveLength(0);
    expect(step(trace(108), { top: npsOf(112, PER) }).ask).toHaveLength(0);
    expect(step(trace(108), { asked: true }).ask).toHaveLength(0);
    expect(step(trace(108, { cd: true })).ask).toHaveLength(0);
    expect(step(trace(108, { verdict: 'almost' })).ask).toHaveLength(0);
    expect(step(trace(108, { src: 'mic' })).ask).toHaveLength(0);
    expect(step(trace(108, { click: '24' })).ask).toHaveLength(0);
    expect(step(trace(108, { kind: 'fingering', vr: 'C' })).ask).toHaveLength(0);
  });
  it('the shadow question names no place, the same words on flagged and control cells', () => {
    expect(LINE.shadow.en).toBe('Fingering OK?');
    expect(LINE.prompt.en.startsWith(LINE.shadow.en)).toBe(true);
    expect(LINE.shadow.en).not.toMatch(/[A-G][♯♭]?\b.*:|down|up/i);
    expect(ALL_FIXED.every((l) => l.en.trim() && l.he.trim())).toBe(true);
  });
  it('a control is drawn for a cell without a flag once a day (rnd < 1/3)', () => {
    const other: EvidenceStore = { ...store, 'scales:scale:0:o2': { Lud: Array.from({ length: 8 }, (_, i) => row(100 + i * 4, 0 + jit(i), i)) } };
    const s = shadowStep({ trace: trace(108), store: other, state: { units: [] }, per: PER, day: '2026-11-28', topToday: 0, askedToday: false, rnd: () => 0.1 });
    expect(s.state.units.filter((u) => u.kind === 'control').map((u) => u.cell)).toEqual(['scales:scale:0:o2']);
    expect(s.state.drawDay).toBe('2026-11-28');
  });
});
