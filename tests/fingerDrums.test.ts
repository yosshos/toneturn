// SPEC-FINGERING F9 (the part that can start now): the drum per-note log and trace, orchestration, the crosstalk-safe
// wrong pad, the drum evidence rows and the consent (G13's parts that do not need the drum flags).
import { describe, expect, it } from 'vitest';
import { generateDrums } from '../src/engine/drills/drums';
import type { Drill, DrillSpec, NoteResult, TakeMetrics } from '../src/engine/drills/types';
import { VOICE_NOTE } from '../src/engine/drumKit';
import { addDrumRows, drumRows, drumTrace, handSites, isBleed, isMixedSticking, orchAllowed, orchestrate, orchMap, stickingPeriod, wrongPadStrokes } from '../src/engine/fingering/drums';
import { evidenceEligible } from '../src/engine/fingering/evidence';
import { eligible } from '../src/engine/drills/tendency';

const para = () => generateDrums({ family: 'd-diddles', kind: '1:para', key: 0, hands: 'RL', option: 0, instrument: 'drums' } as DrillSpec) as Drill;
const take = (d: Drill): TakeMetrics => ({ verdict: 'clean', perNote: d.notes.map((n) => ({ exp: n, played: { pitch: n.pitch, on: n.beat * 250, off: null, vel: 80 }, dev: 3, ok: true }) as NoteResult) }) as unknown as TakeMetrics;

describe('drums: orchestration and the trace (§12.2, §12.3)', () => {
  it('a paradiddle is a mixed sticking; its sites are the first strokes after each change of hand; its period is 8', () => {
    const d = para();
    expect(isMixedSticking(d)).toBe(true);
    const hands = [...d.notes].sort((a, b) => a.beat - b.beat).map((n) => n.hand as 'R' | 'L');
    expect(stickingPeriod(hands)).toBe(8);
    expect(handSites(['R', 'L', 'R', 'R', 'L', 'R', 'L', 'L'])).toEqual([1, 2, 4, 5, 6]);
  });
  it('orchestrate maps each stroke\'s hand to its voice (R floor tom, L snare; the swap for left-handed setups)', () => {
    const d = para();
    const o = orchestrate(d, orchMap());
    o.notes.forEach((n, i) => expect(n.voice).toBe(d.notes[i].hand === 'L' ? 'snare' : 'tom3'));
    expect(o.notes.every((n) => n.pitch === VOICE_NOTE[n.voice!])).toBe(true);
    expect(o.itemId).toMatch(/~fg:O$/);
    expect(orchMap({ swap: true })).toEqual({ R: 'snare', L: 'tom3' });
    expect(orchMap({ floorTom: false }).R).toBe('tom1');
  });
  it('the drum trace: v4, the drum nl (x = h at sites, f = hand letters, o null), never pooled; vr O for orchestrated takes', () => {
    const d = para();
    const t = drumTrace(d, take(d), { at: '2026-11-28T10:00:00Z', src: 'midi', kind: 'normal', bpm: 60 })!;
    expect(t.v).toBe(4);
    expect(t.other).toBe(true);
    expect(t.nl!.f).toBe(t.nl!.h);
    expect(t.nl!.x).toMatch(/^[.h]+$/);
    expect(t.nl!.x[1]).toBe('h');
    expect(t.nl!.o.every((x) => x === null)).toBe(true);
    expect(t.vr).toBeUndefined();
    expect(eligible(t)).toBe(false);
    expect(evidenceEligible(t)).toBe(false);
    const o = drumTrace(orchestrate(d, orchMap()), take(orchestrate(d, orchMap())), { at: '2026-11-28T10:00:00Z', src: 'midi', kind: 'fingering', orchestrated: true, bpm: 60 })!;
    expect(o.vr).toBe('O');
    expect(o.cell).toBe(t.cell);
    expect(drumTrace(d, take(d), { at: 'x', src: 'mic', kind: 'normal', bpm: 60 })).toBeNull();
  });
});

describe('the crosstalk-safe wrong pad (§12.2; G13)', () => {
  const map = orchMap();
  const strokes = [{ t: 0, hand: 'R' as const }, { t: 250, hand: 'L' as const }];
  it('a substitution is a slip', () => {
    expect(wrongPadStrokes(strokes, [{ voice: 'tom3', on: 2, vel: 90 }, { voice: 'tom3', on: 252, vel: 90 }], map)).toEqual([1]);
  });
  it('a crosstalk hit with the expected pad also struck is not a slip; an extra is not a slip', () => {
    expect(wrongPadStrokes(strokes, [{ voice: 'tom3', on: 2, vel: 90 }, { voice: 'snare', on: 251, vel: 90 }, { voice: 'tom3', on: 252, vel: 15 }], map)).toEqual([]);
    expect(isBleed({ voice: 'snare', on: 2, vel: 10 }, [{ voice: 'tom3', on: 0, vel: 100 }, { voice: 'snare', on: 2, vel: 10 }])).toBe(true);
    // a bleed hit alone on the other pad (the expected one silent) is still not a slip
    expect(wrongPadStrokes([{ t: 0, hand: 'L' }], [{ voice: 'tom2', on: 0, vel: 100 }, { voice: 'tom3', on: 1, vel: 10 }], map)).toEqual([]);
  });
});

describe('the drum evidence stream and the consent (§12.3)', () => {
  it('orchestrated takes write rows per site (0 for a clean take, so rates exist); plain takes write none', () => {
    const d = orchestrate(para(), orchMap());
    const t = drumTrace(d, take(d), { at: '2026-11-28T10:00:00Z', src: 'midi', kind: 'fingering', orchestrated: true, bpm: 60 })!;
    const clean = drumRows(t, []);
    expect(clean.length).toBeGreaterThan(0);
    expect(clean.every((r) => r.wrongPad === 0)).toBe(true);
    const slipped = drumRows(t, [1, 9]);
    expect(slipped.find((r) => r.site === 1)!.wrongPad).toBe(2);
    const plain = drumTrace(para(), take(para()), { at: 'x', src: 'midi', kind: 'normal', bpm: 60 })!;
    expect(drumRows(plain, [1])).toEqual([]);
    const ev = addDrumRows({}, t.cell!, slipped);
    expect(Object.keys(ev).every((k) => k.startsWith(t.cell!))).toBe(true);
  });
  it('without consent no orchestrated take runs; "Suggest fingering work" off stops them', () => {
    expect(orchAllowed({})).toBe(false);
    expect(orchAllowed({ fingeringOrch: true })).toBe(true);
    expect(orchAllowed({ fingeringOrch: true, fingeringOffer: false })).toBe(false);
  });
});
