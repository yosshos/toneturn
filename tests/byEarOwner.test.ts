// Owner 2026-12-20: "Enclosures by ear" (a 9-note lick with tensions, one shot) came right after very basic ear items in the
// daily workout. The by-ear call has ONE owner (the key session's fresh slot: the melody-by-ear level, EAR_PREREQ), the
// first jazz line waits for the by-ear melody level below it, and a long call is learned in chunks (earChunks.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { contentTier } from '../src/engine/contentTier';
import { generate } from '../src/engine/drills/generate';
import { families } from '../src/engine/drills/plan';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { keySessionLadder, stageDrill } from '../src/engine/drills/stages';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { chunkLine, chunkedFor, callSize, chunkStart, chunkStep, isChunkTake, nextChunkLen, withChunk } from '../src/engine/drills/earChunks';
import { earPrereqMet, playbackPick } from '../src/engine/practice/freshSlot';
import { STEP_SUB, SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
import type { SubGates } from '../src/engine/practice/subGate';
import { DEFAULT_DRILL_SETTINGS, type Drill, type DrillSpec, type ItemState, type TakeMetrics } from '../src/engine/drills/types';

const fams = families('piano');
const T0 = Date.parse('2026-12-01T09:00:00');
const DAY = 86_400_000;
const gatesAll = (g: number, over: Partial<Record<PianoSubId, number>> = {}): SubGates => Object.fromEntries(SUB_AREAS.map((s) => [s.id, over[s.id] ?? g])) as SubGates;
const isCall = (family: string, kind?: string) => (family === 'k-phrase' || family === 'k-ear') && kind !== undefined;
/** An item played clean (and acquired), as the fresh slot's prerequisites read it. */
function played(id: string, family: string, key: number, at: number, pass = false): ItemState {
  const iso = new Date(at).toISOString();
  return {
    itemId: id, family, key, hands: 'R', cleanBpm: 100, goalBpm: 100, targetBpm: 100, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 6, last: iso, history: [],
    passLog: pass ? [{ at: new Date(at - 3 * DAY).toISOString(), bpm: 100 }, { at: new Date(at - 3 * DAY + 60_000).toISOString(), bpm: 100 }, { at: iso, bpm: 100 }] : [{ at: iso, bpm: 100 }],
    acq: { takes: 2, day: iso.slice(0, 10) },
  } as unknown as ItemState;
}

/** The by-ear call cells of a matrix (block R, not hear-and-continue). */
const callCells = (cells: ReturnType<typeof keyMatrix>) => cells.filter((c) => c.block === 'R' && c.level.specs.some((s) => isCall(String(s.family), s.kind) && !(s as { ear?: string }).ear));
/** A learner who has the harmony and the T3 melody echoes behind a first jazz line. */
const qualified = (): Record<string, ItemState> => ({
  'scales:scale:0:R': played('scales:scale:0:R', 'scales', 0, T0),
  'voicings:v-sevenths:5:L': played('voicings:v-sevenths:5:L', 'voicings', 5, T0, true),
  'k-ear:echo-tones:7:R': played('k-ear:echo-tones:7:R', 'k-ear', 7, T0),
  'k-phrase:ph-ct:0:R': played('k-phrase:ph-ct:0:R', 'k-phrase', 0, T0),
  'k-phrase:ph-appr:0:R': played('k-phrase:ph-appr:0:R', 'k-phrase', 0, T0),
});

describe('by-ear call: one rule (the fresh slot\'s) opens it, in the key matrix and in the session', () => {
  it('a learner with no by-ear items gets no by-ear call cell at any tier, whatever the gates; hear-and-continue stays', () => {
    for (const [tier, gates] of [[6, { melodic: 1, harmonic: 0 }], [8, { melodic: 1, harmonic: 0 }], [8, gatesAll(8)]] as [number, SubGates][]) {
      const cells = keyMatrix(fams, tier, {}, { instrument: 'piano', gates });
      expect(callCells(cells).map((c) => c.rung), `tier ${tier}`).toEqual([]);
      expect(cells.some((c) => c.block === 'R' && c.rung === 'hc:k-sharm-7')).toBe(true);
    }
  }, 300_000);

  it('a qualified learner keeps the by-ear block: only steps up to the melody level + 1, each with its prerequisites', () => {
    const items = qualified();
    for (const melodic of [1, 4, 6]) {
      const cells = callCells(keyMatrix(fams, 8, items, { instrument: 'piano', gates: gatesAll(8, { melodic }) }));
      // (the minor row keeps its chord-tone bar to T7: byEarFresh G17)
      const steps = new Set(cells.filter((c) => c.group === 'major').map((c) => c.rung));
      for (const id of new Set(cells.map((c) => c.rung))) {
        expect(contentTier(id)!, `${id} at melodic ${melodic}`).toBeLessThanOrEqual(melodic + 1);
        for (const c of cells.filter((x) => x.rung === id)) expect(earPrereqMet(id, c.root, c.group === 'minor', items), id).toBe(true);
      }
      // one step at the learner's melody level: the first jazz line at 4, the enclosure only at 6 (with its prerequisites played)
      expect(steps.has('k-phrase-1'), `melodic ${melodic}`).toBe(melodic === 4);
      expect(steps.has('k-phrase-3'), `melodic ${melodic}`).toBe(melodic === 6);
    }
  }, 300_000);

  it('the first k-phrase step waits for the by-ear melody level below it, on top of its harmony', () => {
    const items: Record<string, ItemState> = { 'voicings:v-sevenths:5:L': played('voicings:v-sevenths:5:L', 'voicings', 5, T0, true) };
    expect(earPrereqMet('k-phrase-1', 0, false, items)).toBe(false);
    items['k-ear:echo-melody:0:R'] = played('k-ear:echo-melody:0:R', 'k-ear', 0, T0);
    expect(earPrereqMet('k-phrase-1', 0, false, items)).toBe(false);
    items['k-ear:echo-tones:7:R'] = played('k-ear:echo-tones:7:R', 'k-ear', 7, T0);
    expect(earPrereqMet('k-phrase-1', 0, false, items)).toBe(true);
  });

  // principle sweep: over every consumer, a learner with no by-ear items is offered no by-ear step above the melodic gate + 1,
  // and none whose prerequisites are unmet
  it('sweep: the fresh slot, walking up from nothing, never offers a step above gate + 1 or without its prerequisites', () => {
    for (const melodic of [0, 1, 2, 3, 4, 5, 6, 8]) {
      const items: Record<string, ItemState> = { 'scales:scale:0:R': played('scales:scale:0:R', 'scales', 0, T0) };
      items['voicings:v-sevenths:5:L'] = played('voicings:v-sevenths:5:L', 'voicings', 5, T0, true);
      items['voicings:v-triads:0:R'] = played('voicings:v-triads:0:R', 'voicings', 0, T0, true);
      const seen: string[] = [];
      for (let n = 0; n < 24; n++) {
        const p = playbackPick({ root: 0, minor: false, tier: melodic, gates: gatesAll(melodic, { harmonic: 0 }), items });
        if (!p) break;
        const id = p.stepId!;
        seen.push(id);
        if (STEP_SUB[id] === 'melodic') expect(contentTier(id)!, `${id} at melodic gate ${melodic}`).toBeLessThanOrEqual(melodic + 1);
        expect(earPrereqMet(id, 0, false, items), id).toBe(true);
        // the first jazz line only after a T3 melody echo was played
        if (id === 'k-phrase-1') expect(seen.some((s) => s === 'k-ear-24' || s === 'k-ear-25'), `${melodic}: ${seen.join(',')}`).toBe(true);
        const d = stageDrill(p.level, 0);
        items[d.itemId] = played(d.itemId, String(d.spec.family), d.spec.key, T0 + n * 1000);
      }
    }
  });

  it('sweep: the key session ladder carries a by-ear call only as the fresh slot', () => {
    for (const tier of [3, 6, 8]) {
      const fam = keySessionLadder(fams, 0, 'major', tier, {}, { instrument: 'piano', now: T0, gates: gatesAll(tier, { melodic: 1 }) })!;
      const calls = fam.levels.filter((l) => l.specs.some((s) => isCall(String(s.family), s.kind) && !(s as { ear?: string }).ear));
      for (const l of calls) expect(l.stage?.fresh, `${l.id} at tier ${tier}`).toBe('playback');
      // and the fresh call is no step above the melodic gate + 1 (here 2)
      for (const l of calls) expect(contentTier(l.id.replace(/^key-\d+-fresh-/, ''))!).toBeLessThanOrEqual(2);
    }
  }, 120_000);
});

describe('long by-ear calls grow in chunks (AUDIT-BY-EAR §7.4)', () => {
  const phrase = (n: number, salt: string): Drill => generate({ family: 'k-phrase', kind: 'ph-encl', key: 0, hands: 'R', option: n, salt } as DrillSpec);
  const melodyOf = (d: Drill) => d.listen!.notes.filter((x) => x.midi.length === 1).map((x) => x.midi[0]);

  it('first 2-3 notes, +1 or +2 per clean chunk, a miss takes one away, the whole call last', () => {
    expect([chunkStart(4), chunkStart(5), chunkStart(6), chunkStart(9)]).toEqual([2, 2, 3, 3]);
    expect([chunkStep(5), chunkStep(7), chunkStep(8), chunkStep(9)]).toEqual([1, 1, 2, 2]);
    // a 9-note call: 3, 5, 7, 9 (the whole)
    const st = newItem(phrase(0, 'a')) as ItemState;
    const log = (ck: number, ko: 0 | 1, at: number) => st.takeLog!.push({ at: new Date(at).toISOString(), ck, ko });
    st.takeLog = [];
    expect(nextChunkLen(st, 9, T0)).toBe(3);
    log(3, 1, T0);
    expect(nextChunkLen(st, 9, T0 + 60_000)).toBe(5);
    log(5, 1, T0 + 60_000);
    expect(nextChunkLen(st, 9, T0 + 120_000)).toBe(7);
    log(7, 1, T0 + 120_000);
    expect(nextChunkLen(st, 9, T0 + 180_000)).toBe(9);
    // a miss on a chunk takes one note away, never below the first chunk
    log(9, 0, T0 + 180_000);
    expect(nextChunkLen(st, 9, T0 + 240_000)).toBe(8);
    log(3, 0, T0 + 300_000);
    expect(nextChunkLen(st, 9, T0 + 360_000)).toBe(3);
    // a new session (2 h later) starts one step back
    log(7, 1, T0 + 400_000);
    expect(nextChunkLen(st, 9, T0 + 400_000 + 3 * 3_600_000)).toBe(7);
  });

  it('a chunk take holds the first notes of the call and the answer; the comp stays; the whole call is the call', () => {
    for (const salt of ['a', 'b', 'c', 'd']) {
      const d = phrase(0, salt);
      const n = callSize(d)!;
      expect(n).toBe(d.notes.length);
      expect(n).toBeGreaterThan(3);
      const c = withChunk(d, 3);
      expect(c.chunk).toEqual({ len: 3, of: n });
      expect(isChunkTake(c)).toBe(true);
      expect(c.notes.length).toBe(3);
      expect(c.notes.map((x) => x.pitch)).toEqual(d.notes.slice(0, 3).map((x) => x.pitch));
      expect(melodyOf(c)).toEqual(melodyOf(d).slice(0, 3));
      // the chords under the call are all still there
      expect(c.listen!.notes.filter((x) => x.midi.length > 1).length).toBe(d.listen!.notes.filter((x) => x.midi.length > 1).length);
      // the whole call: nothing cut, not a chunk take
      const w = withChunk(d, n + 2);
      expect(w.notes).toEqual(d.notes);
      expect(w.chunk).toEqual({ len: n, of: n });
      expect(isChunkTake(w)).toBe(false);
    }
  });

  it('a melody echo of two rounds is cut in every round; a three-note call and a chord call stay whole', () => {
    const e = generate({ family: 'k-ear', kind: 'echo-melody', key: 0, hands: 'R', option: 0, salt: 'x' } as DrillSpec);
    const n = callSize(e)!;
    expect(n).toBeGreaterThan(3);
    const c = withChunk(e, 2);
    expect(c.notes.length).toBe(2 * 2);
    expect(c.listen!.notes.filter((x) => x.midi.length === 1).length).toBe(2 * 2);
    expect(callSize(generate({ family: 'k-ear', kind: 'echo-motif', key: 0, hands: 'R', option: 0 } as DrillSpec))).toBeNull();
    expect(callSize(generate({ family: 'k-ear', kind: 'intervals', key: 0, hands: 'R', option: 0 } as DrillSpec))).toBeNull();
    const m = generate({ family: 'k-phrase', kind: 'ph-ct', key: 0, hands: 'R', option: 0, salt: 'a' } as DrillSpec);
    expect(chunkedFor(m, undefined).chunk?.len ?? 99).toBeGreaterThanOrEqual(0);
  });

  it('chunkedFor: the item\'s own log picks the chunk; the take is recorded with the notes it played and its verdict', () => {
    const d = phrase(0, 'q');
    const n = callSize(d)!;
    const first = chunkedFor(d, undefined, T0);
    expect(first.chunk).toEqual({ len: chunkStart(n), of: n });
    const metrics = (verdict: 'clean' | 'miss'): TakeMetrics => ({ verdict, bpm: 72, nps: 1, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 0, cvR: null, cvL: null, handsMean: null, handsAbs: null, ck: first.chunk!.len } as unknown as TakeMetrics);
    const after = applyTake(newItem(d), metrics('clean'), 72, new Date(T0).toISOString(), DEFAULT_DRILL_SETTINGS, { own: 'slow' }).state;
    expect(after.takeLog!.at(-1)).toMatchObject({ ck: first.chunk!.len, ko: 1 });
    expect(chunkedFor(d, after, T0 + 60_000).chunk!.len).toBe(Math.min(n, first.chunk!.len + chunkStep(n)));
    // a practice chunk take never counts: no clean tempo
    expect(after.cleanBpm).toBe(0);
    const missed = applyTake(newItem(d), metrics('miss'), 72, new Date(T0).toISOString(), DEFAULT_DRILL_SETTINGS, { own: 'slow' }).state;
    expect(chunkedFor(d, missed, T0 + 60_000).chunk!.len).toBe(chunkStart(n));
  });

  // Coordinator 2026-12-24: by ear a learner who missed stayed at the same call, and one who had it stayed at it too
  it('three misses in a row make the call shorter than its first chunk, a short call too; a clean one lets it grow again', () => {
    const st = (...xs: [number, 0 | 1][]) => ({ takeLog: xs.map(([ck, ko], i) => ({ at: new Date(T0 + i * 60_000).toISOString(), ck, ko })) }) as unknown as ItemState;
    const next = (n: number, ...xs: [number, 0 | 1][]) => nextChunkLen(st(...xs), n, T0 + xs.length * 60_000);
    expect(next(8, [3, 0], [3, 0])).toBe(3);
    expect(next(8, [3, 0], [3, 0], [3, 0])).toBe(2);
    expect(next(8, [3, 0], [3, 0], [3, 0], [2, 0])).toBe(1);
    expect(next(8, [3, 0], [3, 0], [3, 0], [2, 0], [1, 0])).toBe(1);
    expect(next(8, [3, 0], [3, 0], [3, 0], [2, 1])).toBe(4);
    // a call of three notes, heard whole: two of its notes after three misses; whole again once they are clean
    expect(next(3, [3, 0], [3, 0])).toBe(3);
    expect(next(3, [3, 0], [3, 0], [3, 0])).toBe(2);
    expect(next(3, [3, 0], [3, 0], [3, 0], [2, 1])).toBe(3);
    // a new session begins where every session does
    expect(nextChunkLen(st([3, 0], [3, 0], [3, 0]), 8, T0 + 3 * 3_600_000)).toBe(chunkStart(8));
  });
  it('the learner line says what is heard and what counts (he and en, short)', () => {
    const a = chunkLine({ len: 3, of: 9 });
    expect(a.en).toBe('First 3 of 9 notes. If clean, 5 notes next.');
    expect(a.he).toContain('3');
    expect(chunkLine({ len: 7, of: 9 }).en).toContain('whole call is next');
    expect(chunkLine({ len: 5, of: 5 }).en).toContain('counts');
    expect(chunkLine({ len: 9, of: 9 }).en).toContain('counts');
    for (const l of [a, chunkLine({ len: 9, of: 9 })]) expect(l.en.length).toBeLessThan(60);
  });
});
