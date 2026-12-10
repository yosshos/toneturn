// SPEC-REPERTOIRE-READING P6, the judge (§2.8): ornament and edition variants, hand span (rr-variants), the rubato
// reached-tempo rule, continuity fields, velocity maps and dynamics by contrast, the music layer only where the score marks.
import { describe, expect, it } from 'vitest';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { Drill, DrillCalibration, NoteResult, PlayedNote, TakeMetrics } from '../src/engine/drills/types';
import { realise } from '../src/engine/ornaments';
import type { Piece, PieceNote } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { acceptWritten, HAND_SPAN_DEFAULT, ornamentOk } from '../src/engine/piece/accept';
import { judgeTake } from '../src/engine/piece/judge';
import { continuityOf } from '../src/engine/piece/continuity';
import { flexTiming, RIT_MAX } from '../src/engine/piece/rubato';
import { initPlan, recordRep, type Task } from '../src/engine/piece/coach';
import { MUSIC_LINES, musicLineIds, phraseEndWindows } from '../src/engine/piece/take';
import { mergeVelMap, usableVelMap, velPct, VEL_MAP_MIN } from '../src/engine/drills/velMap';
import { analyzePedal, type PedalEvent } from '../src/engine/drills/pedal';
import { flowTask, initFlow, meet } from '../src/engine/piece/stages';
import { pieceTake } from '../src/engine/piece/take';
import { PIANO } from '../src/engine/piece/instrument';

const CAL: DrillCalibration = { latencyMs: 0, velMin: 20, velMax: 110 };
const BPM = 60;

/** A 4/4 piece from bars of notes ([midi, start-in-bar, dur, hand]). */
function piece(bars: [number, number, number, 'R' | 'L'][][], extra: Partial<Piece> = {}): Piece {
  const notes: PieceNote[] = bars.flatMap((ns, b) => ns.map(([midi, s, dur, hand]) => ({ midi, start: b * 4 + s, dur, bar: b, hand })));
  return { title: 'T', bars: bars.map((_, b) => ({ number: String(b + 1), start: b * 4, beats: 4, sig: [4, 4] as [number, number] })), notes, fifths: 0, source: 'musicxml', ...extra };
}
/** Every written note on time (one press per pitch and beat), velocity 70, legato-ish lengths. */
function exact(d: Drill, bpm: number, skip: (i: number) => boolean = () => false): PlayedNote[] {
  const seen = new Set<string>();
  const out: PlayedNote[] = [];
  d.notes.forEach((n, i) => {
    if (skip(i)) return;
    const k = `${n.pitch}@${n.beat}`;
    if (seen.has(k)) return;
    seen.add(k);
    const on = expTimeMs(d, n.beat, bpm);
    out.push({ pitch: n.pitch, on, off: on + n.dur * (60000 / bpm) * 0.9, vel: 70 });
  });
  return out.sort((a, b) => a.on - b.on);
}

describe('rr-variants: what a teacher accepts is never an error', () => {
  // bar 1: a trill on D5 for two beats (written out from the upper note), then two quarters; bar 2: four quarters
  const trill = realise('trill', 0, 2, 74, 76, 72);
  const p = piece(
    [
      [...trill.map((n): [number, number, number, 'R'] => [n.pitch, n.beat, n.dur, 'R']), [72, 2, 1, 'R'], [71, 3, 1, 'R']],
      [[60, 0, 1, 'R'], [64, 1, 1, 'R'], [67, 2, 1, 'R'], [72, 3, 1, 'R']],
    ],
    { ornaments: [{ beat: 0, dur: 2, hand: 'R', pitch: 74, kind: 'trill' }] },
  );
  const d = chunkDrill(p, 'x', 0, 1, BPM);
  const beatMs = 60000 / BPM;

  it('the ornament rule itself: alternation, either start, count within [½, 2] × written', () => {
    const w = [76, 74, 76, 74, 76, 74, 74];
    expect(ornamentOk('trill', 74, w, [74, 76, 74, 76, 74])).toBe(true);
    expect(ornamentOk('trill', 74, w, [76, 74, 76, 74, 76, 74, 76, 74, 76, 74])).toBe(true);
    expect(ornamentOk('trill', 74, w, [74, 76])).toBe(false); // too few (< ½)
    expect(ornamentOk('trill', 74, w, [74, 74, 76])).toBe(false); // not alternating
    expect(ornamentOk('trill', 74, w, [74, 77, 74, 77])).toBe(false); // another note
    expect(ornamentOk('mordent', 72, [72, 71, 72], [72, 71, 72, 71, 72])).toBe(true); // a double mordent
    expect(ornamentOk('turn', 72, [74, 72, 71, 72], [72, 74, 72, 71, 72])).toBe(true); // the turn from the main note
    expect(ornamentOk('turn', 72, [74, 72, 71, 72], [74, 72, 71])).toBe(false); // does not come back to the main note
  });

  it('an alternative trill (from the main note, its own count) scores clean', () => {
    // played: D E D E D E D E D in 16ths-ish over the two beats, then the rest as written
    const alt = Array.from({ length: 9 }, (_, k) => ({ pitch: k % 2 ? 76 : 74, on: k * (2 * beatMs) / 9, off: (k + 1) * (2 * beatMs) / 9 - 5, vel: 70 }));
    const rest = exact(d, BPM).filter((n) => n.on >= 2 * beatMs - 1);
    const m = analyzeTake(d, BPM, [...alt, ...rest].sort((a, b) => a.on - b.on), CAL);
    // the written-out notes leave the alternative's extra notes as slips (recovery.ts would count them)
    expect((m.extras ?? []).length).toBeGreaterThan(0);
    const acc = acceptWritten(p, 0, m, {});
    expect(acc.ornaments).toBe(1);
    expect(acc.m.accuracy).toBe(1);
    expect(acc.m.extras ?? []).toEqual([]);
    const after = judgeTake(p, 0, acc.m, BPM, BPM);
    expect(after.acc).toBe(1);
    expect(after.recovery?.slips ?? 0).toBe(0);
  });

  it('a trill with a wrong note in it is not accepted', () => {
    const bad = Array.from({ length: 8 }, (_, k) => ({ pitch: k % 2 ? 77 : 74, on: k * (2 * beatMs) / 8, off: (k + 1) * (2 * beatMs) / 8 - 5, vel: 70 }));
    const rest = exact(d, BPM).filter((n) => n.on >= 2 * beatMs - 1);
    const m = analyzeTake(d, BPM, [...bad, ...rest].sort((a, b) => a.on - b.on), CAL);
    const acc = acceptWritten(p, 0, m, {});
    expect(acc.ornaments).toBe(0);
    expect(acc.m.accuracy).toBeLessThan(1);
  });

  it('through the one take path (pieceTake): the alternative trill is a clean take, logged with its continuity', () => {
    const alt = Array.from({ length: 9 }, (_, k) => ({ pitch: k % 2 ? 76 : 74, on: k * (2 * beatMs) / 9, off: (k + 1) * (2 * beatMs) / 9 - 5, vel: 70 }));
    const played = [...alt, ...exact(d, BPM).filter((n) => n.on >= 2 * beatMs - 1)].sort((a, b) => a.on - b.on);
    const plan = initPlan(p, { target: BPM }, '2026-12-10');
    const flow = meet(initFlow(p, plan, 'strict'));
    const ft0 = flowTask(plan, flow, p);
    const task = { ...ft0.task!, from: 0, to: 1, tempo: BPM };
    const ft = { ...ft0, task, pre: undefined, memory: undefined };
    const m = { ...analyzeTake(d, BPM, played, CAL), src: 'midi' as const };
    const out = pieceTake({ p, plan, flow, ft, drill: d, m, played, cal: CAL, inst: PIANO, src: 'midi', bpm: BPM, flexible: false, lang: 'en', now: new Date('2026-12-10T10:00:00Z'), day: '2026-12-10' });
    expect(out.kind).toBe('rep');
    expect(out.res.acc).toBe(1);
    expect(out.m.extras ?? []).toEqual([]);
    const e = out.plan.log[out.plan.log.length - 1];
    expect(e.stops).toBe(0);
    expect(e.restarts).toBeUndefined();
  });

  it('an edition variant of a bar scores clean; a bar played otherwise does not', () => {
    const variants = [{ bar: 2, alt: [[60, 64, 67, 71]] }];
    const asVariant = exact(d, BPM).map((n) => (n.pitch === 72 && n.on >= 4 * beatMs ? { ...n, pitch: 71 } : n));
    const m = analyzeTake(d, BPM, asVariant, CAL);
    expect(m.accuracy).toBeLessThan(1);
    const acc = acceptWritten(p, 0, m, { variants });
    expect(acc.variants).toBe(1);
    expect(acc.m.accuracy).toBe(1);
    const other = exact(d, BPM).map((n) => (n.pitch === 72 && n.on >= 4 * beatMs ? { ...n, pitch: 70 } : n));
    const m2 = analyzeTake(d, BPM, other, CAL);
    expect(acceptWritten(p, 0, m2, { variants }).variants).toBe(0);
  });
});

describe('rr-variants: hand span (default a 9th)', () => {
  // the LH chord C2–G2–E3 spans 16 semitones (a 10th): beyond a 9th
  const p = piece([
    [[36, 0, 2, 'L'], [43, 0, 2, 'L'], [52, 0, 2, 'L'], [72, 0, 1, 'R'], [74, 1, 1, 'R'], [76, 2, 1, 'R'], [77, 3, 1, 'R']],
    [[36, 0, 2, 'L'], [43, 0, 2, 'L'], [48, 0, 2, 'L'], [72, 0, 1, 'R'], [71, 1, 1, 'R'], [72, 2, 1, 'R'], [74, 3, 1, 'R']],
  ]);
  const d = chunkDrill(p, 'x', 0, 1, BPM);
  it('the default is a 9th (owner Q10)', () => expect(HAND_SPAN_DEFAULT).toBe(14));
  it('a rolled chord beyond the span (≤ 150 ms) scores clean: its notes are one onset', () => {
    const played = exact(d, BPM).map((n) => (n.pitch === 43 && n.on < 100 ? { ...n, on: n.on + 60 } : n.pitch === 52 ? { ...n, on: n.on + 120 } : n));
    const m = analyzeTake(d, BPM, played, CAL);
    const acc = acceptWritten(p, 0, m, {});
    expect(acc.spans).toBe(1);
    const wide = acc.m.perNote.filter((r) => r.exp.hand === 'L' && r.exp.beat === 0 && r.dev !== null).map((r) => r.dev);
    expect(new Set(wide).size).toBe(1);
    // with a 10th the chord is inside the span: nothing to accept
    expect(acceptWritten(p, 0, m, { handSpan: 16 }).spans).toBe(0);
  });
  it('one inner note left out of a wide chord is accepted; an outer one is not', () => {
    const inner = analyzeTake(d, BPM, exact(d, BPM, (i) => d.notes[i].pitch === 43 && d.notes[i].beat === 0), CAL);
    expect(inner.accuracy).toBeLessThan(1);
    expect(acceptWritten(p, 0, inner, {}).m.accuracy).toBe(1);
    const outer = analyzeTake(d, BPM, exact(d, BPM, (i) => d.notes[i].pitch === 52), CAL);
    expect(acceptWritten(p, 0, outer, {}).m.accuracy).toBeLessThan(1);
    // the second chord (C2–G2–C3, an octave) is within the span: an omitted G2 stays a miss
    const narrow = analyzeTake(d, BPM, exact(d, BPM, (i) => d.notes[i].pitch === 43 && d.notes[i].beat === 4), CAL);
    expect(acceptWritten(p, 0, narrow, {}).m.accuracy).toBeLessThan(1);
  });
});

describe('§2.8 rubato: the reached tempo is the median local tempo; a ritardando into a phrase end is shaping', () => {
  // 20 beats at ♩100, the last bar (beats 16–20) slowing down to −25 %
  const steady = (n: number, bpm: number) => Array.from({ length: n }, (_, k) => ({ beat: k, t: k * (60000 / bpm) }));
  const withRit = (slow: number) => {
    const g = steady(17, 100);
    let t = g[16].t;
    for (let b = 17; b <= 20; b++) {
      const f = 1 - (slow * (b - 16)) / 4;
      t += 60000 / (100 * f);
      g.push({ beat: b, t });
    }
    return g;
  };
  it('the reached tempo stays at the steady tempo through a ritardando', () => {
    const r = flexTiming(withRit(0.25), 100, { phraseEnds: [[16, 20]] });
    expect(Math.abs(r.reachedBpm - 100)).toBeLessThanOrEqual(3);
    expect(r.meanBpm).toBeLessThan(r.reachedBpm);
    expect(r.tempoOk).toBe(true);
  });
  it('a ritardando into the phrase end does not count as unevenness; the same slowing mid-phrase does', () => {
    const atEnd = flexTiming(withRit(0.25), 100, { phraseEnds: [[16, 20]] });
    const noEnd = flexTiming(withRit(0.25), 100, {});
    expect(atEnd.jitter).toBeLessThanOrEqual(noEnd.jitter);
    expect(atEnd.ok).toBe(true);
  });
  it('the allowance is −30 % at most', () => expect(RIT_MAX).toBe(0.3));
  it('the phrase-end windows are the closing bars of slurs and of sections, in the take’s beats', () => {
    const p = piece([[[60, 0, 4, 'R']], [[62, 0, 4, 'R']], [[64, 0, 4, 'R']], [[65, 0, 4, 'R']]]);
    p.bars[2].boundary = true;
    expect(phraseEndWindows(p, { phraseEnds: [3] }, 0, 3)).toEqual([[4, 8], [12, 16]]);
    expect(phraseEndWindows(p, { phraseEnds: [3] }, 2, 3)).toEqual([[4, 8]]);
  });
});

describe('§2.5.1 / §2.8 continuity: stops, restarts, recovery — stored per take', () => {
  const nr = (beat: number, pitch: number, on: number | null, ok = true): NoteResult => ({ exp: { pitch, beat, dur: 1, hand: 'R' }, played: on === null ? null : { pitch, on, off: on + 400, vel: 70 }, dev: on === null ? null : on - beat * 500, ok });
  const M = (perNote: NoteResult[], extras: TakeMetrics['extras'] = []) => ({ perNote, extras });
  it('a silence of more than a beat where the score has none is a stop; a written rest is not', () => {
    // quarters at ♩120 (500 ms): beats 0–3, then beat 4 played 1.6 s after beat 3
    const m = M([nr(0, 60, 0), nr(1, 62, 500), nr(2, 64, 1000), nr(3, 65, 1500), nr(4, 67, 3100)]);
    expect(continuityOf(m, 120).stops).toBe(1);
    // a written half-note rest (beats 1–2 silent in the score) played as written
    const rest = M([nr(0, 60, 0), nr(3, 62, 1500), nr(4, 64, 2000)]);
    expect(continuityOf(rest, 120).stops).toBe(0);
    // a wrong note inside the gap: not silence
    const wrong = M([nr(0, 60, 0), nr(1, 62, 1700)], [{ pitch: 61, on: 800, beat: 1.6 }]);
    expect(continuityOf(wrong, 120).stops).toBe(0);
  });
  it('going back and replaying written notes is a restart', () => {
    const m = M(
      [nr(0, 60, 0), nr(1, 62, 500), nr(2, 64, 1000), nr(3, 65, 1500), nr(4, 67, 3600), nr(5, 69, 4100)],
      [{ pitch: 60, on: 2000, beat: 4 }, { pitch: 62, on: 2500, beat: 5 }, { pitch: 64, on: 3000, beat: 6 }],
    );
    expect(continuityOf(m, 120).restarts).toBe(1);
    expect(continuityOf(M([nr(0, 60, 0), nr(1, 62, 500), nr(2, 64, 1000)]), 120).restarts).toBe(0);
  });
  it('recorded on the take: stops, restarts, the recovery beats; a flexible run’s u from its reached tempo', () => {
    const p = piece([[[60, 0, 1, 'R'], [62, 1, 1, 'R'], [64, 2, 1, 'R'], [65, 3, 1, 'R']], [[67, 0, 4, 'R']]]);
    const plan = initPlan(p, { target: 100 }, '2026-12-10');
    const task: Task = { chunk: plan.chunks[0].id, kind: 'chunk', from: 0, to: 1, tempo: 90 };
    const r = recordRep(plan, task, { acc: 1, timingOk: true, continuity: { stops: 0, restarts: 1, rec: 1.5 }, reachedBpm: 84 }, new Date('2026-12-10T10:00:00Z'));
    const e = r.state.log[r.state.log.length - 1];
    expect(e.stops).toBe(0);
    expect(e.restarts).toBe(1);
    expect(e.rec).toBe(1.5);
    expect(e.u).toBe(0.84);
    // never above the task's tempo
    const r2 = recordRep(plan, task, { acc: 1, timingOk: true, reachedBpm: 120 }, new Date('2026-12-10T10:01:00Z'));
    expect(r2.state.log[r2.state.log.length - 1].u).toBe(0.9);
  });
});

describe('§2.8 device noise: velocity maps, dynamics by contrast', () => {
  it('a map is 100 percentile points over the newest notes; a velocity reads as its percentile', () => {
    const vs = Array.from({ length: 1000 }, (_, k) => 30 + (k % 61));
    const map = mergeVelMap(null, vs)!;
    expect(map.p.length).toBe(100);
    expect(map.n).toBe(1000);
    expect(Math.abs(velPct(map.p, 60) - 50)).toBeLessThan(3);
    expect(velPct(map.p, 10)).toBe(0);
    expect(velPct(map.p, 120)).toBe(100);
    expect(usableVelMap(mergeVelMap(null, vs.slice(0, VEL_MAP_MIN - 1)))).toBeNull();
    // the newest notes weigh: 2 000 loud notes after it move the median up
    const later = mergeVelMap(map, Array.from({ length: 2000 }, () => 100))!;
    expect(later.n).toBe(2000);
    expect(velPct(later.p, 99)).toBeLessThan(10);
  });
  it('a p after an f judged by contrast on each keyboard’s own scale', () => {
    // bar 1 f, bar 2 p, four quarters each
    const p = piece([
      [[72, 0, 1, 'R'], [74, 1, 1, 'R'], [76, 2, 1, 'R'], [77, 3, 1, 'R']],
      [[76, 0, 1, 'R'], [74, 1, 1, 'R'], [72, 2, 1, 'R'], [71, 3, 1, 'R']],
    ]);
    p.notes.forEach((n) => (n.dyn = n.bar === 0 ? 'f' : 'p'));
    const d = chunkDrill(p, 'x', 0, 1, BPM);
    // a heavy keyboard: everything lands between 28 and 40; the player's f is 38, the p 31
    const played = exact(d, BPM).map((n, i) => ({ ...n, vel: i < 4 ? 38 : 31 }));
    const zones = (m: TakeMetrics) => m.touch?.lines.find((l) => l.id === 'zones');
    const raw = analyzeTake(d, BPM, played, CAL);
    expect(zones(raw)?.ok).toBe(false); // 7 raw units: under the step on the generic scale
    const heavy = mergeVelMap(null, Array.from({ length: 1000 }, (_, k) => 28 + (k % 13)))!;
    const norm = analyzeTake(d, BPM, played, CAL, { velMap: heavy.p });
    expect(zones(norm)?.ok).toBe(true); // a clear step on this keyboard's own scale
    // never an absolute band: a p played "too loud" on the generic scale but clearly softer than the f is fine
    const loud = analyzeTake(d, BPM, exact(d, BPM).map((n, i) => ({ ...n, vel: i < 4 ? 110 : 80 })), CAL);
    expect(zones(loud)?.ok).toBe(true);
  });
  it('a piece’s written pedal is judged within ½ beat of the mark (never tighter than the drill windows)', () => {
    // ♩40 (1.5 s a beat): the change at beat 2 (3 s), the pedal lifted 200 ms after it and down again 650 ms after it
    const ev = [{ at: 100, down: true }, { at: 3200, down: false }, { at: 3650, down: true }] as PedalEvent[];
    expect(analyzePedal({ style: 'legato', changes: [0, 2] }, ev, 40).ok).toBe(1); // the drill window: late
    expect(analyzePedal({ style: 'legato', changes: [0, 2], tolBeat: 0.5 }, ev, 40).ok).toBe(2);
    const p = piece([[[60, 0, 4, 'R']], [[62, 0, 4, 'R']]], { pedal: [{ start: 0, end: 4 }, { start: 4, end: 8 }] });
    expect(chunkDrill(p, 'x', 0, 1, 60).goal.pedal?.tolBeat).toBe(0.5);
  });
  it('the music layer is only what the score marks; the melody over the accompaniment only where tagged voicing', () => {
    expect(MUSIC_LINES).toEqual(['zones', 'hair', 'subito', 'accents', 'stac', 'slur', 'pedal']);
    expect(musicLineIds(false)).not.toContain('melody');
    expect(musicLineIds(false)).not.toContain('roll');
    expect(musicLineIds(true)).toContain('melody');
  });
});
