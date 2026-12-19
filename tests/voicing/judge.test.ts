import { describe, expect, it } from 'vitest';
import {
  ANTICIPATION_BEATS, CLUSTER_MS, LATE_BEATS, MIN_PCS, approachKind, assignSpan, contradictionsOf, demandLine, eventsOf, isApproachNote, judgeEvent,
  judgeSet, noteLine, spanDemand, vchord, vxLine, whyOf, type VSpan,
} from '../../src/engine/voicing';
import { freeCompCheck } from '../../src/engine/soloPiano';
import { rootless, type TChord } from '../../src/engine/voicing/build';
import { CATALOGUE } from '../../src/engine/diagnose/lines';

const maj7 = (r: number) => vchord(r, [0, 4, 7, 11]);
const m7 = (r: number) => vchord(r, [0, 3, 7, 10]);
const dom = (r: number) => vchord(r, [0, 4, 7, 10]);
const six = (r: number) => vchord(r, [0, 4, 7, 9]);

describe('T4 the time model', () => {
  it('onsets within CLUSTER_MS are one event; a slow roll is several, read together by the span', () => {
    expect(CLUSTER_MS).toBe(80);
    const ev = eventsOf([{ pitch: 64, on: 0 }, { pitch: 67, on: CLUSTER_MS - 5 }, { pitch: 71, on: CLUSTER_MS + 40 }, { pitch: 74, on: CLUSTER_MS + 60 }]);
    expect(ev.map((e) => e.pitches.length)).toEqual([2, 2]);
    // the rolled Cmaj7 rootless A: neither half alone, together complete
    expect(spanDemand(ev.map((e) => e.pitches), maj7(0)).ok).toBe(true);
  });
  const spans: VSpan[] = [{ chord: m7(2), start: 0, end: 4 }, { chord: dom(7), start: 4, end: 8 }, { chord: maj7(0), start: 8, end: 16 }];
  it('assignment: anticipation in the last 8th, a late change, the containing span on a tie', () => {
    const G7 = [59, 65, 68]; // B F A♭: the ♭9 is not Dm7's
    expect(assignSpan(4 - ANTICIPATION_BEATS, G7, spans)).toBe(1);
    expect(assignSpan(4 - ANTICIPATION_BEATS, [59, 65, 69], spans)).toBe(0); // B F A fits both: the containing span
    expect(assignSpan(4 + LATE_BEATS / 2, [60, 65, 69], spans)).toBe(0); // Dm7's C F A struck late
    expect(assignSpan(2, [62, 65], spans)).toBe(0);
  });
  it('approach chords: chromatic (D♭m7 → Cm7), diatonic planing (Em7 shape → Dm7), the next chord\'s dominant', () => {
    expect(approachKind([56, 61, 64, 68], [55, 60, 63, 67], m7(0))).toBe('chromatic');
    expect(approachKind([55, 59, 62, 66].map((p) => p - 0), [53, 57, 60, 64], m7(2), { tonic: 0, minor: false })).toBeNull(); // F♯ is outside C
    expect(approachKind([55, 59, 62, 64], [53, 57, 60, 62], m7(2), { tonic: 0, minor: false })).toBe('diatonic');
    expect(approachKind([59, 65, 69], [64, 67, 71], maj7(0))).toBe('dominant');
    expect(approachKind([59, 62, 65, 68], [60, 64, 67], maj7(0))).toBe('dominant'); // B°7 → C
  });
  it('a 4→3 suspension and an appoggiatura are approach notes; a later-struck avoid note stays wrong', () => {
    const C = maj7(0);
    expect(isApproachNote(65, 1, [{ beat: 1.5, pitches: [64], chord: C }], C)).toBe(true);
    expect(isApproachNote(65, 1, [{ beat: 3, pitches: [67], chord: C }], C)).toBe(false);
  });

  const LOOP: TChord[] = [{ root: 2, q: 'm7', beat: 0, beats: 4 }, { root: 7, q: '7', beat: 4, beats: 4 }, { root: 0, q: 'maj7', beat: 8, beats: 4 }, { root: 9, q: '7', beat: 12, beats: 4 }];
  const A = (c: TChord) => rootless(c, 'A');
  const B = (c: TChord) => rootless(c, 'B');
  const base = [{ beat: 0, pcs: A(LOOP[0]) }, { beat: 1.5, pcs: B(LOOP[0]) }, { beat: 4.5, pcs: A(LOOP[1]) }, { beat: 6, pcs: B(LOOP[1]) }, { beat: 9, pcs: A(LOOP[2]) }, { beat: 11, pcs: B(LOOP[2]) }, { beat: 14, pcs: A(LOOP[3]) }];
  it('free comping: re-voicing inside a span is right (A then B in one bar)', () => {
    const r = freeCompCheck(base, LOOP, 4);
    expect(r.wrongHits).toBe(0);
    expect(r.ok).toBe(true);
  });
  it('free comping: altered colour on a resolving dominant is right (Q2); an avoid note is wrong and named', () => {
    const alt = base.map((h) => (h.beat === 6 ? { beat: 6, pcs: [65, 68, 71, 75] } : h)); // G7: F A♭ B E♭ (♭9 ♭13)
    expect(freeCompCheck(alt, LOOP, 4).wrongHits).toBe(0);
    const avoid = base.map((h) => (h.beat === 11 ? { beat: 11, pcs: [64, 65, 71] } : h)); // F over Cmaj7
    const r = freeCompCheck(avoid, LOOP, 4);
    expect(r.wrongHits).toBe(1);
    expect(r.line?.case).toBe('vx-avoid');
  });
  it('free comping: one approach chord in the last beat counts; a second, or in a one-beat span, does not', () => {
    // a half step above Cmaj7's first voicing, on the "and" of 4 of bar 2 … resolving on beat 1 of bar 3
    const firstC = A(LOOP[2]);
    const hits = [...base.filter((h) => h.beat !== 9), { beat: 7.25, pcs: firstC.map((p) => p + 1) }, { beat: 8, pcs: firstC }].sort((a, b) => a.beat - b.beat);
    expect(freeCompCheck(hits, LOOP, 4).wrongHits).toBe(0);
    const short: TChord[] = [{ root: 2, q: 'm7', beat: 0, beats: 1 }, { root: 7, q: '7', beat: 1, beats: 3 }];
    const r = freeCompCheck([{ beat: 0, pcs: A(short[0]) }, { beat: 0.25, pcs: A(short[1]).map((p) => p + 1) }, { beat: 1, pcs: A(short[1]) }], short, 1);
    expect(r.wrongHits).toBeGreaterThan(0);
  });
  it('free comping: an approach chord with the chord not sounded first is refused', () => {
    const firstC = A(LOOP[2]);
    const hits = [{ beat: 0, pcs: A(LOOP[0]) }, { beat: 1.5, pcs: B(LOOP[0]) }, { beat: 7.25, pcs: firstC.map((p) => p + 1) }, { beat: 8, pcs: firstC }, { beat: 11, pcs: B(LOOP[2]) }, { beat: 14, pcs: A(LOOP[3]) }];
    expect(freeCompCheck(hits, LOOP, 4).wrongHits).toBeGreaterThan(0);
  });
});

describe('T5 verdicts and lines', () => {
  it('each class: colour never wrong, avoid / outside / contradiction wrong', () => {
    const G = dom(7);
    const ctx = { next: m7(0) };
    const v = judgeEvent([59, 65, 68, 71], G, ctx);
    expect(v.wrong).toBe(0);
    expect(judgeEvent([60], G, ctx).notes[0].cls).toBe('avoid');
    expect(judgeEvent([66], G, ctx).notes[0].cls).toBe('outside');
    const c = judgeEvent([59, 65, 68, 69], G, ctx); // ♭9 with ♮9
    expect(c.notes.find((n) => n.pitch === 69)!.cls).toBe('contradiction');
  });
  it('contradiction with the written melody blames the comp note, never the melody', () => {
    const G = dom(7);
    expect(contradictionsOf([59, 65, 69], G, { melody: [68] })).toEqual([9]);
    expect(contradictionsOf([59, 65], G, { melody: [68, 69] })).toEqual([]);
    // the written voicing's own pcs are never blamed (written roles)
    expect(judgeSet([59, 65, 68, 69], { required: [11, 5, 8, 9], allowed: [11, 5, 8, 9], chord: { ...G } }).correct).toBe(true);
  });
  it('defining tones by quality (Q5): Cmaj7 as E–A–D complete; C7 with the 6 and no ♭7 missing; So What on Dm7 complete', () => {
    expect(spanDemand([[64, 69, 74]], maj7(0)).ok).toBe(true);
    const c7 = spanDemand([[64, 69, 74]], dom(0));
    expect(c7.ok).toBe(false);
    if (!c7.ok) expect(c7.missing).toEqual([10]);
    expect(spanDemand([[64, 69, 74, 79, 83]], m7(2)).ok).toBe(true);
    expect(spanDemand([[60, 67]], m7(9), { next: dom(2) }).ok).toBe(true); // Am7 as ii: C + G
    expect(spanDemand([[60, 66]], m7(9), { next: dom(2) }).ok).toBe(true); // the 6th (F♯, D7's 9th) with the ♭3
    expect(spanDemand([[64, 67]], m7(9), { next: dom(2) }).ok).toBe(false); // no ♭3
    expect(spanDemand([[64, 69]], six(0)).ok).toBe(true);
    expect(spanDemand([[65, 70]], vchord(7, [0, 5, 7, 10])).ok).toBe(false); // G7sus: C + F
    expect(spanDemand([[60, 65]], vchord(7, [0, 5, 7, 10])).ok).toBe(true);
    expect(spanDemand([[65, 69]], vchord(11, [0, 3, 6, 10])).ok).toBe(true); // Bø: ♭5 + ♭7
    expect(spanDemand([[62, 69]], vchord(11, [0, 3, 6, 10])).ok).toBe(false); // no ♭5
  });
  it('a single note is thin; the mic path reads pcs only (no type)', () => {
    expect(MIN_PCS).toBe(2);
    const d = spanDemand([[64]], maj7(0));
    expect(d).toMatchObject({ ok: false, kind: 'thin' });
    const mic = spanDemand([[64, 71]], maj7(0), { input: 'mic' });
    expect(mic).toEqual({ ok: true });
  });
  it('lines come from the one catalogue (vx-*), with a Why expander', () => {
    const C = maj7(0);
    const v = judgeEvent([59, 62, 65, 67], C);
    const p = noteLine(v.notes, C, 'Cmaj7', {}, 'rootless-B')!;
    expect(vxLine(p).en).toBe('Rootless B. F over Cmaj7 clashes with the 3rd.');
    expect(vxLine(p).he).toContain('מתנגש עם הטרצה');
    expect(vxLine(demandLine({ ok: false, kind: 'missing', missing: [3, 10] }, 3, 'Dm7')!).en).toBe('Bar 3, Dm7: no 3rd or 7th.');
    const why = whyOf([59, 62, 65, 67], v.notes, C, 'Cmaj7', {}, 'rootless-B');
    expect(why[0].en).toBe('Rootless B: 7, 9, 11, 5');
    expect(why[1].en).toMatch(/avoid note/);
    for (const c of ['vx-avoid', 'vx-outside', 'vx-contradiction', 'vx-missing', 'vx-thin', 'vx-type', 'vx-extra-hit']) expect(CATALOGUE.some((r) => r.case === c), c).toBe(true);
  });
});
