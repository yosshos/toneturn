// Owner 2026-12-05 ("the demo's moving squares are not in step with the playback; the sound is weird"): the preview's
// visual timeline is locked to its audio schedule. The same demoTimeline feeds the engine (demoEvents) and the visual
// (demoFrame): each key is lit from the moment its note is heard for exactly its sounding duration, the cursor stands on
// each written onset when it sounds, and playDrill hands the engine exactly those events (on the grand for piano items),
// drawing every frame from the audio clock (heardNow - the preview's time 0), never from a timer.
import { describe, expect, it, vi } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import { DEMO_LEGATO, demoEvents, demoFrame, demoOnGrand, demoPulse, demoTimeline } from '../src/engine/demoTimeline';
import { expTimeMs } from '../src/engine/drills/analyze';
import { readFileSync } from 'fs';

const gen = (s: Partial<DrillSpec>): Drill => generate({ key: 8, tempo: 60, ...s } as DrillSpec);
const DRILLS: [string, Drill][] = [
  ['A♭ scale, hands together, 2 octaves (eighths)', gen({ family: 'scales', kind: 'scale', hands: 'RL', octaves: 2 } as Partial<DrillSpec>)],
  ['A♭ broken thirds, right hand', gen({ family: 'k-sharm', kind: 'hl-3b', hands: 'R', octaves: 1 } as Partial<DrillSpec>)],
  ['swung eighths', { ...gen({ family: 'scales', kind: 'scale', hands: 'R', octaves: 1 } as Partial<DrillSpec>), spec: { ...gen({ family: 'scales', kind: 'scale', hands: 'R', octaves: 1 } as Partial<DrillSpec>).spec, swing: true } } as Drill],
];

describe('the preview timeline: the visual follows the audio schedule exactly', () => {
  for (const [name, d] of DRILLS)
    for (const bpm of [50, 160]) {
      it(`${name} at ♩${bpm}`, () => {
        expect(d.notes.length).toBeGreaterThan(4);
        const tl = demoTimeline(d, bpm);
        const ev = demoEvents(tl, true);
        // the engine gets exactly the timeline's notes (time, length, pitch), one event per written note
        expect(ev.map((e) => [e.midi, e.start, e.duration])).toEqual(tl.notes.map((n) => [n.midi, n.start, n.duration]));
        expect(ev.every((e) => e.inst === 'grand')).toBe(true);
        for (const n of tl.notes) {
          // heard where a take expects it (the grading clock), held for its written length × legato
          expect(n.start).toBeCloseTo(expTimeMs(d, n.beat, bpm) / 1000, 9);
          const len = (expTimeMs(d, n.beat + n.dur, bpm) - expTimeMs(d, n.beat, bpm)) / 1000;
          expect(n.duration).toBeCloseTo(Math.max(0.08, len * DEMO_LEGATO), 9);
          // lit from its first audible moment to its last, not a frame longer: the square's length = the note's sound
          const key = (pos: number) => demoFrame(d, tl, pos).sounding.includes(n);
          expect(key(n.start - 0.001)).toBe(false);
          expect(key(n.start + 0.001)).toBe(true);
          expect(key(n.start + n.duration - 0.001)).toBe(true);
          expect(key(n.start + n.duration + 0.001)).toBe(false);
          // the cursor stands on the written onset when it sounds
          expect(demoFrame(d, tl, n.start).beat).toBeCloseTo(n.beat, 6);
        }
        // the cursor never runs backwards
        let prev = -1;
        for (let p = 0; p < tl.length; p += 0.01) {
          const b = demoFrame(d, tl, p).beat;
          expect(b).toBeGreaterThanOrEqual(prev - 1e-9);
          prev = b;
        }
      });
    }
  it('piano items play on the grand; guitar items and items with their own sound keep theirs', () => {
    expect(demoOnGrand(DRILLS[0][1])).toBe(true);
    expect(demoOnGrand({ ...DRILLS[0][1], sound: 'tonewheel' } as Drill)).toBe(false);
    expect(demoOnGrand({ ...DRILLS[0][1], spec: { ...DRILLS[0][1].spec, family: 'g-scales' } } as unknown as Drill)).toBe(false);
    expect(demoOnGrand({ ...DRILLS[0][1], spec: { ...DRILLS[0][1].spec, family: 'b-scales' } } as unknown as Drill)).toBe(false);
  });
});

describe('playDrill: the events it schedules and the frames it draws read the audio clock', () => {
  it('schedules demoEvents on the grand after the grand is ready, and draws each frame from heardNow() - t0', async () => {
    const d = DRILLS[0][1];
    const bpm = 160;
    const tl = demoTimeline(d, bpm);
    let heard = 100; // the audio clock (s): moved by the test, never by a timer
    const calls: { ev: unknown[]; t0: number }[] = [];
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => (frames.push(f), frames.length));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.stubGlobal('window', globalThis);
    let finish: () => void = () => {};
    vi.doMock('../src/ui/services', () => ({
      piano: {
        unlock: async () => {},
        previewReady: async () => true,
        previewHold: () => () => {},
        latencies: { output: 0.048, base: 0.01 },
        heardNow: () => heard,
        play: (ev: unknown[], _len: number, _sig: AbortSignal, onStart: (p: number, t0: number) => void) => {
          calls.push({ ev, t0: 100.06 });
          onStart(0, 100.06);
          return new Promise<void>((r) => (finish = r));
        },
      },
    }));
    vi.doMock('../src/ui/icons', () => ({ Icon: () => null }));
    const { playDrill } = await import('../src/ui/HearDrill');
    const beats: number[] = [];
    const sounding: (readonly { midi: number }[] | null)[] = [];
    const p = playDrill(d, bpm, new AbortController().signal, (b) => beats.push(b), (s) => sounding.push(s));
    for (let k = 0; k < 20 && !calls.length; k++) await Promise.resolve();
    expect(calls).toHaveLength(1);
    expect(calls[0].ev).toEqual(demoEvents(tl, true));
    // a frame at each onset (+2 ms): the cursor is on the note and exactly the notes heard then are lit
    for (const n of tl.notes) {
      heard = 100.06 + n.start + 0.002;
      frames.shift()?.(0);
      expect(beats[beats.length - 1]).toBeCloseTo(demoFrame(d, tl, n.start + 0.002).beat, 6);
      const lit = sounding[sounding.length - 1]!.map((x) => x.midi).sort();
      expect(lit).toEqual(demoFrame(d, tl, n.start + 0.002).sounding.map((x) => x.midi).sort());
    }
    finish();
    await p;
    expect(beats[beats.length - 1]).toBe(-1);
    expect(sounding[sounding.length - 1]).toBe(null);
    vi.unstubAllGlobals();
    vi.doUnmock('../src/ui/services');
  });
  it('HearDrill never times the visual with setTimeout or a start-time estimate', () => {
    const src = readFileSync('src/ui/HearDrill.tsx', 'utf8');
    expect(src).toContain('piano.heardNow(');
    // (the one frame of display lead is added to the audio clock's moment, not to a start-time estimate)
    expect(src).toContain('piano.heardNow(perf + ahead)');
    expect(src).not.toMatch(/setTimeout|cursorBeatAt\(d, b, now|\(heard\) => \(t0 = heard\)/);
  });
  it('review fixes: Stop works during the grand wait, the grand is unpinned after, the clock never runs ahead of frozen audio, real takes keep the read-ahead scroll', () => {
    const hear = readFileSync('src/ui/HearDrill.tsx', 'utf8');
    expect(hear).toContain('piano.previewReady(4000, signal)');
    expect(hear).toContain('const release = piano.previewHold();');
    expect(hear.match(/release\(\);/g)?.length).toBe(2);
    expect(hear).not.toContain('previewDone');
    const eng = readFileSync('src/audio/piano.ts', 'utf8');
    expect(eng).toMatch(/signal\?\.addEventListener\('abort', onAbort/);
    expect(eng).toMatch(/ctx\.state === 'running' && ts && /);
    expect(eng).toMatch(/return Math\.min\(ctx\.currentTime, ts\.contextTime \+/);
    // staff part 4: the shared staff (ScoreView) moves its box only when the cursor enters the next system — a preview's
    // system never slides out while its last notes sound; the next system is already in view under it (two in the box)
    const sv = readFileSync('src/ui/ScoreView.tsx', 'utf8');
    expect(sv).toMatch(/if \(!wrap\.current \|\| !geo \|\| c\.sys === sysRef\.current\) return;/); // (`geo`: since 2026-12-23 the box also stays while the rest of the part is in view)
    expect(readFileSync('src/ui/DrillTake.tsx', 'utf8')).not.toMatch(/box\.scrollTop = /);
  });
  it('two overlapping previews: the first cleanup never unpins the second preview grand layers', async () => {
    vi.resetModules();
    vi.doUnmock('../src/ui/services');
    const { PianoEngine } = await import('../src/audio/piano');
    const e = new PianoEngine() as unknown as { previewHold: () => () => void; previewHeld: boolean; pinned: (id: string) => boolean };
    expect(e.pinned('grand-v08')).toBe(false);
    const first = e.previewHold(); // Listen
    const second = e.previewHold(); // Listen again (or the coach's demo) before the first one's finally ran
    first(); // the first preview's finally
    expect(e.previewHeld).toBe(true);
    expect(e.pinned('grand-v08')).toBe(true); // the second preview keeps its layers: no synth fallback
    first(); // (a release is idempotent: a second call never takes another preview's hold)
    expect(e.pinned('grand-v08')).toBe(true);
    second();
    expect(e.previewHeld).toBe(false);
    expect(e.pinned('grand-v08')).toBe(false); // after the last preview, back under the memory budget
  });
  it('previewReady gives up at once when the preview is stopped', async () => {
    vi.resetModules();
    vi.doUnmock('../src/ui/services');
    const { PianoEngine } = (await import('../src/audio/piano')) as unknown as { PianoEngine?: new () => { previewReady: (ms: number, s?: AbortSignal) => Promise<boolean> } };
    if (!PianoEngine) return; // (engine not exported as a class: the source check above covers it)
    const e = new PianoEngine() as unknown as { previewReady: (ms: number, s?: AbortSignal) => Promise<boolean>; sets: () => Promise<never> };
    e.sets = () => new Promise<never>(() => {}); // the manifest never arrives
    const ac = new AbortController();
    const t = Date.now();
    const p = e.previewReady(4000, ac.signal);
    ac.abort();
    expect(await p).toBe(false);
    expect(Date.now() - t).toBeLessThan(1000);
  });
});

// L-106 (owner: "rhythm exercises still sound like a piano instead of a drum"): a rhythm item's preview carries the beat
// on the kit — a kick on each bar's downbeat, a hi-hat on every beat, where a take expects the beat; other items none.
describe('the preview of a rhythm item plays the pulse on drums', () => {
  it('k-rhythm: kick on downbeats, hi-hat on every beat, at the expected times', () => {
    const d = gen({ family: 'k-rhythm', kind: 'kr-sub', hands: 'RL', option: 0, key: 0 } as Partial<DrillSpec>);
    const tl = demoTimeline(d, 66);
    const ev = demoPulse(d, tl);
    const hats = ev.filter((e) => e.perc === 'hat');
    const kicks = ev.filter((e) => e.perc === 'kick');
    expect(hats.length).toBe(Math.ceil(d.beats - 1e-6));
    expect(kicks.length).toBe(Math.ceil(Math.ceil(d.beats - 1e-6) / d.meter));
    hats.forEach((h, b) => expect(h.start).toBeCloseTo(expTimeMs(d, b, tl.bpm) / 1000, 6));
  });
  it('a scale has no drum pulse', () => {
    const d = DRILLS[0][1];
    expect(demoPulse(d, demoTimeline(d, 80))).toEqual([]);
  });
});
