import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { newItem } from '../src/engine/drills/ladder';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { analyzeFree, freeProgress, hasRubato, quartersDrill, rubatoStage, skipRubato, withStageTake } from '../src/engine/drills/rubato';
import { takeSpots } from '../src/engine/drills/takeSpots';
import { markOf as pieceMark } from '../src/engine/piece/scoreMarks';
import type { DrillSpec, NoteResult, PlayedNote } from '../src/engine/drills/types';

// Rubato first (owner 2026-11-14): a new item is played in free time (notes only), then in quarters at ♩60, then at tempo.
const scale = generate({ family: 'scales', kind: 'scale', key: 7, scale: 'major', hands: 'R', octaves: 1 } as DrillSpec);
const play = (pitches: number[], gap = 700): PlayedNote[] => pitches.map((p, i) => ({ pitch: p, on: i * gap, off: i * gap + 300, vel: 70 }));
const written = () => scale.notes.map((n) => n.pitch);

describe('rubato first', () => {
  it('a new scale item starts in free time, then quarters, then its own tempo', () => {
    expect(hasRubato(scale)).toBe(true);
    let st = newItem(scale);
    expect(rubatoStage(st, scale)).toBe('free');
    const clean = analyzeFree(scale, play(written()));
    st = withStageTake(st, 'free', clean);
    expect(rubatoStage(st, scale)).toBe('free');
    st = withStageTake(st, 'free', clean);
    expect(rubatoStage(st, scale)).toBe(notesPerBeat(scale) > 1.2 ? 'quarters' : null);
    st = withStageTake(st, 'quarters', { ...clean, verdict: 'clean' });
    expect(rubatoStage(st, scale)).toBeNull();
  });

  it('items played before keep their ladder; skipping goes straight to tempo', () => {
    expect(rubatoStage({ ...newItem(scale), takes: 5 }, scale)).toBeNull();
    expect(rubatoStage(skipRubato(newItem(scale)), scale)).toBeNull();
  });

  it('free-time grading ignores timing, counts wrong and missed notes', () => {
    const uneven = written().map((p, i) => ({ pitch: p, on: i * i * 97, off: null, vel: 64 }));
    expect(analyzeFree(scale, uneven).verdict).toBe('clean');
    const w = written();
    const oneWrong = [...w.slice(0, 3), w[3] + 1, ...w.slice(3)];
    const m1 = analyzeFree(scale, play(oneWrong));
    // SPEC-TAKE-VERDICT §1 (owner 2026-12-23): a key added is one error of the count, in free time too
    expect(m1.accuracy).toBeCloseTo(1 - 1 / scale.notes.length, 9);
    expect(m1.wrong).toBe(1);
    const missing = analyzeFree(scale, play(w.slice(0, Math.floor(w.length / 2))));
    expect(missing.verdict).toBe('not');
    expect(missing.missing).toBe(w.length - Math.floor(w.length / 2));
    expect(missing.timingSD).toBeNull();
  });

  // Coordinator 2026-12-24: a free take was handed the item's tempo, and its right notes were painted late or early against it
  it('a free take has no early or late mark, whatever tempo it is handed; its wrong notes are still marked', () => {
    const w = written();
    const slow = w.map((p, i) => ({ pitch: p, on: i * 1300 + (i % 3) * 210, off: i * 1300 + 900, vel: 70 }));
    const m = analyzeFree(scale, slow.map((p, i) => (i === 4 ? { ...p, pitch: p.pitch + 1 } : p)));
    expect(m.free).toBe(true);
    const kinds = takeSpots(scale, m, slow.map((p, i) => (i === 4 ? { ...p, pitch: p.pitch + 1 } : p)), 80).spots.map((x) => x.kind);
    expect(kinds).toEqual(['wrong']);
    for (const spec of [{ family: 'k-shells', kind: 'shell-251', key: 0, hands: 'RL' }, { family: 'g-scales', kind: 'g-scale', key: 0, hands: 'R', instrument: 'guitar' }] as unknown as DrillSpec[]) {
      let d;
      try { d = generate(spec); } catch { continue; }
      const p = d.notes.map((n) => ({ pitch: n.pitch, on: n.beat * 1900, off: n.beat * 1900 + 700, vel: 70 }));
      expect(takeSpots(d, analyzeFree(d, p), p, 90).spots, String(spec.family)).toEqual([]);
    }
  });
  it('a piece\'s untimed pass by microphone (a slow click): a right note off it is right, not early or late', () => {
    const nr = { exp: { pitch: 60, beat: 0, dur: 1, hand: 'R' }, played: { pitch: 60, on: 190, off: 400, vel: 70 }, dev: 190, ok: false } as unknown as NoteResult;
    expect([pieceMark(nr), pieceMark(nr, true)]).toEqual(['late', 'ok']);
  });
  it('held notes are the whole of an exercise: free time judges the hold too; a borrowing item is left to its timed take', () => {
    for (const kind of ['ind-hold', 'ind-voices'] as const) {
      const d = generate({ family: 'k-indep', kind, key: 0, hands: 'R', option: 0 } as DrillSpec);
      const at = (b: number) => b * 1400;
      const good = d.notes.map((n) => ({ pitch: n.pitch, on: at(n.beat), off: at(n.beat + n.dur) - 60, vel: 70 }));
      expect(analyzeFree(d, good).verdict, kind).toBe('clean');
      const m = analyzeFree(d, good.map((p, i) => (d.notes[i].hold ? { ...p, off: p.on + 500 } : p)));
      expect(m.verdict, kind).not.toBe('clean');
      expect(m.why.en, kind).toMatch(/^Held notes let go early/);
      // (a microphone does not hear the key go up)
      expect(analyzeFree(d, good.map((p) => ({ ...p, off: null }))).verdict).toBe('clean');
    }
    const bw = generate({ family: 'k-sharm', kind: 'bw-one', key: 0, hands: 'R', option: 0 } as DrillSpec);
    const short = bw.notes.map((n) => ({ pitch: n.pitch, on: n.beat * 1000, off: n.beat * 1000 + 300, vel: 70 }));
    expect(analyzeFree(bw, short).verdict).toBe('clean');
  });

  it('a restart in the middle costs only the repeated notes', () => {
    const w = written();
    const m = analyzeFree(scale, play([...w.slice(0, 4), ...w]));
    // (every written note found; the four keys played again are a restart: ONE error, owner 2026-12-23)
    expect(m.perNote.every((r) => r.ok)).toBe(true);
    expect(m.accuracy).toBeCloseTo(1 - 1 / scale.notes.length, 9);
    expect(m.errors!.list.map((e) => e.kind)).toEqual(['restart']);
    expect(m.wrong).toBe(4);
  });

  it('hands together: notes struck together are one onset', () => {
    const rl = generate({ family: 'scales', kind: 'scale', key: 0, scale: 'major', hands: 'RL', octaves: 1 } as DrillSpec);
    const byBeat = new Map<number, number[]>();
    rl.notes.forEach((n) => byBeat.set(n.beat, [...(byBeat.get(n.beat) ?? []), n.pitch]));
    const played: PlayedNote[] = [];
    [...byBeat.values()].forEach((ps, i) => ps.forEach((p, k) => played.push({ pitch: p, on: i * 800 + k * 30, off: null, vel: 64 })));
    expect(analyzeFree(rl, played).verdict).toBe('clean');
    // Hands 110 ms apart (two strikes): still one onset each.
    const loose: PlayedNote[] = [];
    [...byBeat.values()].forEach((ps, i) => ps.forEach((p, k) => loose.push({ pitch: p, on: i * 800 + k * 110, off: null, vel: 64 })));
    expect(analyzeFree(rl, loose).verdict).toBe('clean');
  });

  it('quarters: the same notes one per beat; the now-cue waits for the player', () => {
    const q = quartersDrill(scale);
    expect(q.notes.map((n) => n.pitch)).toEqual(written());
    expect(notesPerBeat(q)).toBeCloseTo(1, 5);
    expect(freeProgress(scale, play(written().slice(0, 3)))).toBe(scale.notes[3].beat);
    expect(freeProgress(scale, play(written()))).toBe(scale.beats);
  });
});
