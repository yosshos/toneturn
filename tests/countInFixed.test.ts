// Owner 2026-12-18 (piece coach, Hanon Virtuoso Pianist No. 6, 2/4, sixteenths, started at ♩40): "the count-in varied between
// takes, sometimes 1 bar, sometimes 2", and "at ♩40 with sixteenths it is very hard to hold the inner clock from a
// quarter-note count-in / click". Cause: the count-in length depended on the TEMPO (two bars when the beat was slower than
// 1 s, else one), so a coach that climbed or dropped its tempo across ♩60 changed the count-in between takes.
//
//   1. the count-in is whole bars, at least 4 counted beats, a function of the METER only: identical on every take of an
//      item and on every retake after a miss (4/4 one bar, 3/4 and 2/4 two bars, 6/8 two bars of its two beats, 12/8 one);
//      a pickup keeps the same bars and adds the bar's beats before the pickup;
//   2. a counted beat slower than SUBDIVIDE_BEAT_S (♩ under 60) also sounds its eighths, softly, in the count-in and in the
//      take's click — except in an item whose purpose is the inner clock (a sparse click, the slow / click axis).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { MAELZEL } from '../src/engine/tempo/step';
import { SUBDIVIDE_BEAT_S, clickPlan, countInBarsFor, countInBeats, countInEvents, innerClockItem, subdivide, subdivisionOf, takeClickEvents, withBarPlan } from '../src/engine/drills/timeline';
import { chartBacking, parseChart } from '../src/engine/charts';
import { rhythmTimeline } from '../src/engine/memory';
import type { Drill } from '../src/engine/drills/types';

// Hanon moved to Drills (no library score): a 2/4 sixteenths étude stands in, the case the owner reported.
const hanon = parseMusicXml(readFileSync('src/content/library/czerny-599-40.musicxml', 'utf8'));
const mk = (meter: number, o: Partial<Drill> = {}): Drill =>
  ({ itemId: 't', meter, beats: meter * 4, notes: [{ pitch: 60, beat: 0, dur: 1, hand: 'R' }], spec: { family: 'scales', kind: 'scale', hands: 'R', key: 0 }, ...o }) as unknown as Drill;

describe('the count-in is the same on every take (owner 2026-12-18)', () => {
  it('Hanon No. 6 (2/4): two bars at every tempo of the ladder and on every retake, every passage', () => {
    // the take screen: chunkDrill → clickPlan(drill, bpm). Tempi: the metronome marks from ♩40 up (a climb) and back down (a miss).
    const climb = [...MAELZEL.filter((m) => m >= 40 && m <= 132)];
    const tempi = [...climb, ...[...climb].reverse(), 40, 44, 40, 58, 61, 40];
    for (const [from, to] of [[0, 4], [0, 8], [4, 8], [8, 12], [2, 3]] as const) {
      const d = chunkDrill(hanon, 'lib:czerny-599-40', from, to, 40);
      expect(d.meter).toBe(2);
      const seen = new Set<string>();
      for (const bpm of tempi) {
        const p = clickPlan(d, bpm);
        seen.add(`${p.bars}/${p.countIn}`);
        expect(p.responseAt).toBeCloseTo((p.countIn * 60) / bpm, 9);
      }
      expect([...seen], `bars ${from}–${to}`).toEqual(['2/4']); // 2 bars of 2/4 = 4 beats, never 1 bar of 2 beats
    }
  });

  it('by meter: 4/4 one bar, 3/4 and 2/4 two bars, 6/8 two bars (its two dotted beats), 12/8 one; tempo never changes it', () => {
    // [meter, whole bars, count-in length in drill beats (an eighth pulse here: 4/4 is 8 beats a bar)]
    const cases: [string, number, number][] = [
      ['4/4', 1, 8],
      ['3/4', 2, 12],
      ['2/4', 2, 8],
      ['6/8', 2, 12],
      ['12/8', 1, 12],
      ['9/8', 2, 18],
      ['5/4', 1, 10],
      ['7/8 2+2+3', 2, 14],
    ];
    for (const [sig, bars, beats] of cases) {
      const d = withBarPlan(mk(4, { pulse: 8, beats: 16 }), [[sig, 2]]);
      for (const bpm of [36, 40, 59, 60, 61, 90, 140, 220]) {
        const p = clickPlan(d, bpm);
        expect(p.bars, `${sig} ♩${bpm}`).toBe(bars);
        expect(p.countIn, `${sig} ♩${bpm}`).toBe(beats);
      }
    }
    expect([4, 3, 2, 1, 5, 6].map((n) => countInBarsFor(n))).toEqual([1, 2, 2, 4, 1, 1]);
    expect([4, 3, 2].map((n) => countInBeats(n))).toEqual([4, 6, 4]);
  });

  it('a pickup: the same bars, then the bar’s beats before the pickup, at every tempo', () => {
    const d = mk(3, {
      beats: 7,
      notes: [{ pitch: 67, beat: 0, dur: 1, hand: 'R' }, { pitch: 72, beat: 1, dur: 3, hand: 'R' }],
      meters: [{ bar: 0, meter: { num: 1, den: 4, pickup: true } }, { bar: 1, meter: { num: 3, den: 4 } }],
    } as Partial<Drill>);
    const seen = new Set<number>();
    for (const bpm of [40, 59, 61, 100, 160]) seen.add(clickPlan(d, bpm).countIn);
    expect([...seen]).toEqual([3 + 3 + 2]); // 3/4: two bars, then the two beats before the one-beat pickup
  });

  it('the other count-ins (games, backings, rhythm reading, voice) never read the tempo either', () => {
    for (const bpm of [40, 59, 61, 120]) {
      expect(chartBacking(parseChart('C | F | G | C'), 'swing', bpm, 1).startBeat).toBe(4);
      expect(chartBacking(parseChart('C | F | G | C', 3), 'waltz', bpm, 1, 3).startBeat).toBe(6);
      const tl = rhythmTimeline({ bpm, beats: 4, onsets: [0, 1, 2, 3] } as unknown as Parameters<typeof rhythmTimeline>[0]);
      expect(Math.round((tl.responseAt * bpm) / 60)).toBe(2 * 4 + 4);
    }
  });
});

describe('the subdivision of a slow beat (owner 2026-12-18)', () => {
  const hz = (d: Drill, bpm: number, o: { drums?: boolean } = {}) => clickPlan(d, bpm, o);

  it('the threshold is one named constant: a beat longer than 1 s (♩ under 60) splits, ♩60 and faster do not', () => {
    expect(SUBDIVIDE_BEAT_S).toBe(1);
    const d = mk(4);
    expect(hz(d, 60).sub).toEqual([]);
    expect(hz(d, 61).sub).toEqual([]);
    expect(hz(d, 120).sub).toEqual([]);
    expect(hz(d, 59.9).sub.length).toBeGreaterThan(0);
  });

  it('♩40 in 4/4: a soft click halfway between every beat of the count-in and of the take', () => {
    const d = mk(4, { beats: 8 });
    const p = hz(d, 40);
    expect(p.countIn).toBe(4);
    const beat = 1.5;
    // 4 count-in beats + 8 take beats + the trailing click: every gap between audible clicks, the last count-in beat to the take included
    const audible = p.clicks.filter((c) => !c.silent).map((c) => c.t);
    const want = audible.slice(0, -1).map((t) => t + beat / 2);
    expect(p.sub).toEqual(want.filter((t) => t < audible[audible.length - 1]));
    expect(p.sub[0]).toBeCloseTo(0.75, 9);
    expect(p.sub).toContain(4 * beat - beat / 2); // the half beat before the take's first note
    // every sub click sits at the middle of two beat clicks
    for (const t of p.sub) expect(Math.abs(((t / beat) % 1) - 0.5)).toBeLessThan(1e-9);
  });

  it('Hanon No. 6 at ♩40: two bars of 2/4, each quarter split in two', () => {
    const d = chunkDrill(hanon, 'lib:czerny-599-40', 0, 4, 40);
    const p = clickPlan(d, 40);
    expect(p.countIn).toBe(4);
    expect(p.sub.filter((t) => t < p.responseAt)).toEqual([0.75, 2.25, 3.75, 5.25]);
    expect(clickPlan(d, 64).sub).toEqual([]);
  });

  it('a compound beat (6/8) splits in thirds, a pickup keeps the grid', () => {
    const d = withBarPlan(mk(4, { pulse: 8, beats: 12 }), [['6/8', 2]]);
    const p = hz(d, 45); // eighths at ♩45: a dotted-quarter beat of 4 s... the beat is the group of three eighths
    const first = p.clicks.filter((c) => !c.silent).slice(0, 2).map((c) => c.t);
    const gap = first[1] - first[0];
    expect(gap).toBeCloseTo((3 * 60) / 45, 9);
    const inside = p.sub.filter((t) => t > first[0] && t < first[1]);
    expect(inside.length).toBe(2);
    expect(inside[0] - first[0]).toBeCloseTo(gap / 3, 9);
    expect(inside[1] - first[0]).toBeCloseTo((2 * gap) / 3, 9);
  });

  it('with the band playing the take’s click stops, so only the count-in is split', () => {
    const d = mk(4, { beats: 8 });
    const p = hz(d, 40, { drums: true });
    expect(p.sub.length).toBe(4);
    expect(Math.max(...p.sub)).toBeLessThan(p.responseAt);
  });

  it('inner-clock items keep their click untouched: a sparse click, the slow axis, the click axis', () => {
    for (const click of ['24', '13', 'one', 'gap', 'fade', 'and'] as const) {
      const d = mk(4, { beats: 16, click, ...(click === 'gap' ? { gap: [1, 1] as [number, number] } : {}) });
      expect(innerClockItem(d), click).toBe(true);
      expect(hz(d, 40).sub, click).toEqual([]);
    }
    const slow = mk(4, { goal: { evenness: false, hands: false, expr: [{ axis: 'slow', value: '40' }] } as never });
    expect(innerClockItem(slow)).toBe(true);
    expect(hz(slow, 40).sub).toEqual([]);
    expect(innerClockItem(mk(4))).toBe(false);
    // a 'gap' click without a gap is the full click
    expect(innerClockItem(mk(4, { click: 'gap' }))).toBe(false);
  });

  it('the one rule for every timeline (piano.playTimeline): a flagged slow count-in splits; fast, unflagged and opted-out ones do not', () => {
    const slowCount = Array.from({ length: 4 }, (_, k) => ({ t: k * 1.5, accent: k === 0, count: true }));
    const take = Array.from({ length: 4 }, (_, k) => ({ t: 6 + k * 1.5, accent: k === 0 }));
    const tl = { clicks: [...slowCount, ...take], responseAt: 6 };
    expect(subdivisionOf(tl)).toEqual([0.75, 2.25, 3.75, 5.25, 6.75, 8.25, 9.75]);
    // an unflagged timeline is not a take (calibration, a metronome tool): nothing is added
    expect(subdivisionOf({ clicks: [...slowCount, ...take].map(({ t, accent }) => ({ t, accent })), responseAt: 6 })).toEqual([]);
    expect(subdivisionOf({ ...tl, subdivide: false })).toEqual([]);
    expect(subdivisionOf({ ...tl, sub: [1] })).toEqual([1]);
    const fast = Array.from({ length: 4 }, (_, k) => ({ t: k * 0.5, accent: k === 0, count: true }));
    expect(subdivisionOf({ clicks: fast, responseAt: 2 })).toEqual([]);
    // a sparse pattern's gaps of two beats are not beats; a silent click is not heard, so nothing is added around it
    const sparse = [...slowCount, { t: 6, accent: true }, { t: 9, accent: false }, { t: 12, accent: true }];
    expect(subdivisionOf({ clicks: sparse, responseAt: 6 })).toEqual([0.75, 2.25, 3.75, 5.25]);
    const withSilent = [...slowCount, { t: 6, accent: true }, { t: 7.5, accent: false, silent: true }, { t: 9, accent: false }];
    expect(subdivisionOf({ clicks: withSilent, responseAt: 6 })).toEqual([0.75, 2.25, 3.75, 5.25]);
  });

  it('subdivide and the count-in events: halves, thirds, only when slow', () => {
    expect(subdivide([{ t: 0 }, { t: 1.5 }], 3)).toEqual([0.75, 2.25]);
    expect(subdivide([{ t: 0, units: 3 }], 4.5).map((x) => +x.toFixed(9))).toEqual([1.5, 3]);
    expect(subdivide([{ t: 0 }, { t: 0.5 }], 1)).toEqual([]);
    const slow = countInEvents(4, 1.5, 4);
    expect(slow.filter((e) => e.perc !== 'sub').map((e) => e.start)).toEqual([0, 1.5, 3, 4.5]);
    expect(slow.filter((e) => e.perc === 'sub').map((e) => e.start)).toEqual([0.75, 2.25, 3.75, 5.25]);
    expect(countInEvents(4, 0.5, 4).every((e) => e.perc !== 'sub')).toBe(true);
    // the improv screens' take click: a click per beat, a soft half beat between them when slow (none after the last)
    const tk = takeClickEvents(4, 3, 1.5, 4);
    expect(tk.filter((e) => e.perc !== 'sub').map((e) => e.start)).toEqual([6, 7.5, 9]);
    expect(tk.filter((e) => e.perc === 'sub').map((e) => e.start)).toEqual([6.75, 8.25]);
    expect(takeClickEvents(4, 3, 0.5, 4).every((e) => e.perc !== 'sub')).toBe(true);
    // the chart backings use it: ♩40 swing count-in has its half beats, ♩120 does not
    expect(chartBacking(parseChart('C | F'), 'swing', 40, 1).events.filter((e) => e.perc === 'sub').length).toBe(4);
    expect(chartBacking(parseChart('C | F'), 'swing', 120, 1).events.filter((e) => e.perc === 'sub').length).toBe(0);
  });
});

describe('source guards: one engine', () => {
  const src = (f: string) => readFileSync(f, 'utf8');
  it('the sink reads the one rule, the take hands over its plan, and the tempo rule is gone', () => {
    expect(src('src/audio/piano.ts')).toMatch(/subdivisionOf\(tl\)/);
    expect(src('src/ui/DrillTake.tsx')).toMatch(/sub: plan\.sub/);
    expect(src('src/engine/drills/timeline.ts')).not.toMatch(/SLOW_BEAT_S|countInAt|beatS > SLOW/);
  });
});
