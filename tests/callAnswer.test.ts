// A by-ear answer played in time counts (found 2026-12-24 in a played run: four notes on the beat after the call, "No input arrived").
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { analyzeGuitarTake, detectOnsets, heardByMic, onsetOptsFor, type GFrame } from '../src/engine/drills/guitarAnalyze';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { isAnswer } from '../src/engine/drills/callAnswer';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

const drills = (): Drill[] => {
  const out: Drill[] = [];
  const seen = new Set<string>();
  for (const f of catalog()) {
    if (f.id !== 'k-ear' && f.id !== 'k-phrase') continue;
    for (const l of f.levels) for (const s of l.specs) {
      const d = generate({ ...s, key: 0, tempo: s.tempo ?? 60 } as never) as Drill;
      if (!d?.listen?.windows.length || !d.notes.length || seen.has(d.itemId)) continue;
      seen.add(d.itemId);
      out.push(d);
    }
  }
  return out;
};
const all = drills();
const atEnd = (d: Drill) => d.notes.filter((n) => d.listen!.windows.some(([, b]) => Math.abs(n.beat - b) < 1e-6));

describe('the answer to a call', () => {
  it('there are by-ear items whose answer begins where the call ends', () => {
    expect(all.length).toBeGreaterThan(5);
    expect(all.filter((d) => atEnd(d).length).length).toBeGreaterThan(3);
  });
  for (const off of [-60, -15, 0, 15, 60, 119])
    it(`every written note played ${off} ms from its time is the player's (MIDI)`, () => {
      for (const d of all) for (const bpm of [60, 92]) {
        const ms = (b: number) => (b * 60_000) / bpm;
        const lost = d.notes.filter((n) => !isAnswer(d, ms, { on: ms(n.beat) + off, pitch: n.pitch }, false));
        expect(lost.map((n) => n.beat), `${d.itemId} at ${bpm}`).toEqual([]);
      }
    });
  it('a wrong note on time is kept too (it is an error, not silence)', () => {
    for (const d of all) for (const n of atEnd(d)) expect(isAnswer(d, (b) => b * 1000, { on: n.beat * 1000, pitch: n.pitch + 1 }, false), d.itemId).toBe(true);
  });
  it('an improvised answer (nothing written) counts from the end of the call', () => {
    const d = { notes: [], listen: { notes: [], windows: [[0, 8]] as [number, number][], ask: { en: '', he: '' } } };
    expect(isAnswer(d, (b) => b * 1000, { on: 8010, pitch: 60 }, false)).toBe(true);
    expect(isAnswer(d, (b) => b * 1000, { on: 7000, pitch: 60 }, false)).toBe(false);
  });
  it('what is played during the call is not an answer', () => {
    for (const d of all) for (const [a, b] of d.listen!.windows) if (b - a >= 1) expect(isAnswer(d, (x) => x * 1000, { on: ((a + b) / 2) * 1000, pitch: 60 }, false), d.itemId).toBe(false);
  });
  it('by microphone the ring of the call is not an answer, the written note is', () => {
    for (const d of all) for (const n of atEnd(d)) {
      expect(isAnswer(d, (b) => b * 1000, { on: n.beat * 1000 + 30, pitch: n.pitch }, true), d.itemId).toBe(true);
      const other = [1, 2, 3, 4, 5, 6].map((k) => n.pitch + k).find((x) => !d.notes.some((m) => m.pitch === x))!;
      expect(isAnswer(d, (b) => b * 1000, { on: n.beat * 1000 + 30, pitch: other }, true), d.itemId).toBe(false);
    }
  });
  it('one note in the key, answered on the beat: all of it is heard and the take is clean', () => {
    const d = all.find((x) => x.itemId.startsWith('k-ear:echo-note'))!;
    const ms = (b: number) => b * 1000;
    const played: PlayedNote[] = d.notes.map((n) => ({ pitch: n.pitch, on: ms(n.beat) + 12, off: ms(n.beat) + 700, vel: 70 }));
    const heard = played.filter((p) => isAnswer(d, ms, p, false));
    expect(heard).toHaveLength(d.notes.length);
    expect(analyzeTake(d, 60, heard).accuracy).toBe(1);
  });
});

// Coordinator 2026-12-24: a bass by microphone still lost the notes of the first 120 ms after the call (every b-ear answer starts there).
describe('the answer to a call on a guitar or a bass, by microphone', () => {
  const BASS: Drill[] = [];
  const seen = new Set<string>();
  const slow: Drill[] = [];
  for (const f of guitarCatalog().filter((x) => x.instruments.includes('bass'))) for (const l of f.levels) for (const s of l.specs) {
    const d = generate({ ...s, key: 0 } as never) as Drill;
    if (!d?.listen?.windows.length || !atEnd(d).length || seen.has(d.itemId)) continue;
    seen.add(d.itemId);
    BASS.push(d);
    if (['b-ear-1', 'b-ear-3', 'b-ear-4', 'b-ear-6'].includes(l.id)) slow.push(d);
  }
  const msOf = (d: Drill) => (b: number) => expTimeMs(d, b, d.startBpm);
  const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
  /** What the microphone hears: the call through the speaker, its last sound ringing on past its end, and the strings `off` ms from their time. */
  const sound = (d: Drill, off: number, played: { beat: number; pitch: number }[]): GFrame[] => {
    const ms = msOf(d);
    const src = [...d.listen!.notes.filter((n) => !n.perc).map((n) => ({ at: ms(n.beat) + 20, pitch: n.midi[0], ring: 900 })), ...played.map((n) => ({ at: ms(n.beat) + off, pitch: n.pitch, ring: 500 }))].sort((a, b) => a.at - b.at);
    const out: GFrame[] = [];
    let k = -1;
    for (let t = Math.min(0, src[0].at) - 100; t < ms(d.beats) + 300; t += 10) {
      while (k + 1 < src.length && src[k + 1].at <= t) k++;
      const s = src[k];
      const rms = s ? 0.3 * Math.exp(-(t - s.at) / s.ring) : 0;
      out.push({ t, rms: Math.max(0.0005, rms), hz: s && rms > 0.02 ? hz(s.pitch) : null, conf: 0.95 });
    }
    return out;
  };

  it('there are bass items whose answer begins where the call ends', () => expect(BASS.length).toBeGreaterThan(15));
  for (const off of [-30, 0, 60, 119])
    it(`every written note played ${off} ms from its time is the player's`, () => {
      for (const d of BASS) {
        const ms = msOf(d);
        expect(d.notes.filter((n) => !isAnswer(d, ms, { on: ms(n.beat) + off, pitch: n.pitch }, 'strings')).map((n) => n.beat), d.itemId).toEqual([]);
      }
    });
  it('the pitch the call left ringing is not an answer where another note is written; a wrong or an unread attack is one', () => {
    let rings = 0;
    for (const d of BASS) for (const [a, b] of d.listen!.windows) {
      const ms = msOf(d);
      const left = d.listen!.notes.filter((n) => !n.perc && n.beat >= a && n.beat < b && n.beat + n.dur > b - 1).flatMap((n) => n.midi);
      const near = d.notes.filter((n) => n.beat >= b - 1e-6 && ms(n.beat) <= ms(b) + 500).map((n) => n.pitch % 12);
      for (const m of left) if (!near.includes(m % 12)) {
        rings++;
        expect(isAnswer(d, ms, { on: ms(b) + 40, pitch: m }, 'strings'), d.itemId).toBe(false);
      }
      const other = Array.from({ length: 12 }, (_, i) => 36 + i).find((m) => ![...left, ...near].some((x) => x % 12 === m % 12))!;
      expect(isAnswer(d, ms, { on: ms(b) + 40, pitch: other }, 'strings'), d.itemId).toBe(true);
      expect(isAnswer(d, ms, { on: ms(b) + 40, pitch: -1 }, 'strings'), d.itemId).toBe(true);
    }
    expect(rings).toBeGreaterThan(3);
  });
  it('heard through the microphone: nothing of the call, all of the answer, wherever in the first 120 ms it starts', () => {
    expect(slow.length).toBeGreaterThan(2);
    for (const d of slow) for (const off of [0, 50, 100]) {
      const ms = msOf(d);
      const silent = heardByMic(d, ms, sound(d, 0, []));
      expect(silent.played, `${d.itemId}: the call alone`).toEqual([]);
      const { played } = heardByMic(d, ms, sound(d, off, d.notes));
      expect(played.map((p) => p.pitch), `${d.itemId} at ${off} ms`).toEqual(d.notes.map((n) => n.pitch));
      if (off === 0) expect(analyzeGuitarTake(d, d.startBpm, played).accuracy, d.itemId).toBe(1);
    }
  });
  it('a sound cut at the call’s end starts with a false attack: the whole sound is read', () => {
    const d = slow[0];
    const ms = msOf(d);
    const [, end] = d.listen!.windows[0];
    const all = sound(d, 0, []);
    expect(detectOnsets(all.filter((f) => f.t >= ms(end) && f.t < ms(end) + 300), onsetOptsFor(d)).length).toBeGreaterThan(0);
    expect(heardByMic(d, ms, all).played).toEqual([]);
  });
});
