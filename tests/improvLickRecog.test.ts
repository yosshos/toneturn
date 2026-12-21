// SPEC-IMPROV-FOLD §14.6 (owner 2026-12-20): automatic lick recognition — a take that plays a phrase the learner keeps in
// Encore or Vocabulary (their own phrase, or a line lick) counts it for "a lick every N bars". The match is lickDetect's:
// transposition-free (the intervals and the rhythm, any key), exact = from its first note ≥ 80 % of the notes on the same
// intervals in their places, varied = ≥ 60 % in order (≥ 3 notes), each matched note within 0.75 beat of its place and the
// mean onset deviation from the fitted placement ≤ 0.2 beat (LICK_TIMING_TOL), over the lick's own chords. Before this, the take kept only library ids: an own phrase never counted.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { LICKS, type Lick } from '../src/engine/licks';
import { LICK_TIMING_TOL } from '../src/engine/lickDetect';
import { RULE_CARDS, type CardCtx } from '../src/engine/ruleCards';
import { lickPoolIds } from '../src/engine/vocab';

type CSpan = CardCtx['spans'][number];
const base = LICKS.find((l) => l.id === 'dom-arp9')!; // V7 → I, 8 beats
// the learner's own Encore phrase: saved in C (the shape of dom-arp9 over G7 → C)
const own: Lick = { ...base, id: 'enc-own-test', own: true, name: { en: 'My phrase', he: 'הפראזה שלי' } };
// 16 bars of V–I in F: the phrase played up a 4th
const T = 5;
const spans: CSpan[] = Array.from({ length: 8 }, (_, i) => [
  { root: (7 + T) % 12, iv: [0, 4, 7, 10], at: i * 8, beats: 4 },
  { root: T, iv: [0, 4, 7, 11], at: i * 8 + 4, beats: 4 },
]).flat();
const play = (start: number, f: (p: number, k: number) => number = (p) => p, late: (k: number) => number = () => 0) =>
  own.notes.map(([p, b, d], k) => ({ midi: 60 + T + f(p, k), beat: start + b + late(k), dur: d }));
const filler = (start: number) => [0, 1, 2, 3].map((k) => ({ midi: 69 + (k % 2) * 3, beat: start + k, dur: 0.9 }));
const ctx = (notes: { midi: number; beat: number; dur: number }[], ids: string[]): CardCtx => ({ notes, spans, meter: 4, bpm: 120, opt: { lickIds: ids } });
const ids = lickPoolIds({}, { own: [own], mine: [own.id] } as never);

describe('§14.6 an Encore phrase is recognised in a take', () => {
  it('the pool ids carry the own phrase', () => {
    expect(ids).toContain(own.id);
  });
  it('positive: the own phrase, transposed up a 4th, in bars 1, 5 and 9 → 3 of 4 windows', () => {
    const c = RULE_CARDS['lick-every-4'].check(ctx([...play(0), ...play(16), ...play(32), ...filler(48)], ids));
    expect(c).toMatchObject({ ok: 3, total: 4 });
  });
  it('near miss: the same notes, every other note half a beat late (mean deviation 0.25 > the tolerance) → not counted', () => {
    const late = (k: number) => (k % 2 ? 0.5 : 0);
    expect(0.25).toBeGreaterThan(LICK_TIMING_TOL);
    const c = RULE_CARDS['lick-every-4'].check(ctx([...play(0, undefined, late), ...filler(16)], ids));
    expect(c.ok).toBe(0);
  });
  it('near miss: the rhythm kept, most intervals moved a semitone → not counted', () => {
    const c = RULE_CARDS['lick-every-4'].check(ctx([...play(0, (p, k) => (k % 2 ? p + 1 : p)), ...filler(16)], ids));
    expect(c.ok).toBe(0);
  });
  it('without the own phrase in the pool it is not counted (only what the learner keeps counts)', () => {
    const c = RULE_CARDS['lick-every-4'].check(ctx([...play(0), ...filler(16)], ['maj-arp']));
    expect(c.ok).toBe(0);
  });
});
