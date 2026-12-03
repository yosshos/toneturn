import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { notesIn, parseMusicXml, type Piece } from '../src/engine/piece/score';
import { WaitJudge } from '../src/ui/WaitMode';
import { layoutPiece } from '../src/engine/piece/layout';
import { alongOff, analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { chunkDrill } from '../src/engine/piece/toDrill';

// Owner 2026-12-03 (Minuet in G, "Right hand alone, no tempo", both hands played): every left-hand key was taken for a
// wrong key, drawn in red on the treble staff beside the nearest right-hand note, and that note left hollow. With one
// hand practised the other hand is not judged at all: its keys are neither wrong nor drawn.
const minuet: Piece = parseMusicXml(readFileSync(new URL('../src/content/library/minuet-g-anh114.musicxml', import.meta.url), 'utf8'));
const FROM = 0;
const TO = 7;

/** Both hands in score order: every onset's keys, the practised hand's last so the group closes after the other hand. */
function play(j: WaitJudge, hand: 'R' | 'L', edit: (n: { midi: number; hand: string; start: number }, k: number) => number | null = (n) => n.midi) {
  const ns = notesIn(minuet, FROM, TO).sort((a, b) => a.start - b.start || (a.hand === hand ? 1 : 0) - (b.hand === hand ? 1 : 0));
  let t = 0;
  // a chord is held: its keys go down one by one, then all come up
  const byOnset = new Map<number, number[]>();
  ns.forEach((n, k) => {
    const m = edit(n, k);
    if (m === null) return;
    const key = Math.round(n.start * 48);
    byOnset.set(key, [...(byOnset.get(key) ?? []), m]);
  });
  for (const ms of byOnset.values()) {
    for (const m of ms) j.note(m, true, (t += 100));
    for (const m of ms) j.note(m, false, (t += 10));
  }
}

describe('wait mode, hands separate: the other hand is not judged', () => {
  it('the score has both hands in bars 1–8', () => {
    const ns = notesIn(minuet, FROM, TO);
    expect(ns.some((n) => n.hand === 'R')).toBe(true);
    expect(ns.some((n) => n.hand === 'L')).toBe(true);
  });

  for (const hand of ['R', 'L'] as const) {
    it(`${hand === 'R' ? 'right' : 'left'} hand alone, both hands played as written: no wrong keys, every note green`, () => {
      const j = new WaitJudge(minuet, FROM, TO, hand);
      play(j, hand);
      expect(j.wrongs).toBe(0);
      expect(j.playedAt.size).toBe(0);
      expect(j.i).toBe(j.groups.length);
      expect([...j.marks.values()].every((m) => m === 'ok')).toBe(true);
      expect(j.groups.flatMap((g) => g.refs).every((r) => j.marks.get(r) === 'ok')).toBe(true);
    });
  }

  it('right hand alone: a wrong left-hand key (a semitone off) is still not judged', () => {
    const j = new WaitJudge(minuet, FROM, TO, 'R');
    let bent = 0;
    play(j, 'R', (n) => (n.hand === 'L' && bent++ < 4 ? n.midi + 1 : n.midi));
    expect(bent).toBeGreaterThan(0);
    expect(j.wrongs).toBe(0);
    expect(j.playedAt.size).toBe(0);
  });

  it('right hand alone: the left hand a group ahead is still not judged', () => {
    const j = new WaitJudge(minuet, FROM, TO, 'R');
    const ns = notesIn(minuet, FROM, TO).sort((a, b) => a.start - b.start);
    const L = ns.filter((n) => n.hand === 'L');
    const R = ns.filter((n) => n.hand === 'R');
    let t = 0;
    // each left-hand note lands with the right-hand note before its own onset
    let li = 0;
    for (const r of R) {
      while (li < L.length && L[li].start <= r.start + 1.01) j.note(L[li++].midi, true, (t += 100));
      j.note(r.midi, true, (t += 100));
      j.note(r.midi, false, (t += 50));
    }
    expect(j.wrongs).toBe(0);
    expect(j.i).toBe(j.groups.length);
  });

  it('right hand alone: a wrong right-hand key still counts and is drawn', () => {
    const j = new WaitJudge(minuet, FROM, TO, 'R');
    let done = false;
    play(j, 'R', (n) => {
      if (n.hand === 'R' && !done && n.start > 0) {
        done = true;
        j.note(n.midi + 1, true, 1);
      }
      return n.midi;
    });
    expect(j.wrongs).toBe(1);
    expect(j.playedAt.size).toBe(1);
    expect([...j.marks.values()].filter((m) => m !== 'ok')).toHaveLength(1);
  });

  it('hands together: a left-hand key is needed, a wrong one counts', () => {
    const j = new WaitJudge(minuet, FROM, TO, undefined);
    play(j, 'R', (n, k) => (n.hand === 'L' && k === 1 ? n.midi + 1 : n.midi));
    expect(j.wrongs).toBeGreaterThan(0);
  });
});

// The same rule where a take is timed or heard by the microphone (no MIDI → no wait mode): the other hand's notes
// leave the take, so they are never extras and never paired with a written note.

describe('a one-hand take: the other hand playing along leaves the take', () => {
  const bpm = 60;
  const both = (bend = 0) =>
    notesIn(minuet, FROM, TO).map((n, k) => {
      const d = chunkDrill(minuet, 'm', FROM, TO, bpm);
      const on = expTimeMs(d, n.start, bpm);
      return { pitch: n.hand === 'L' && k % 5 === 0 ? n.midi + bend : n.midi, on, off: on + 300, vel: 70 };
    });
  for (const bend of [0, 1]) {
    it(`right hand alone, both hands played${bend ? ' (some left-hand keys a semitone off)' : ''}: no extras, all right`, () => {
      const d = chunkDrill(minuet, 'm', FROM, TO, bpm, { hand: 'R' });
      expect(d.along?.length).toBeGreaterThan(0);
      const played = both(bend);
      const kept = alongOff(d, bpm, played);
      expect(kept.length).toBe(d.notes.length);
      const m = analyzeTake(d, bpm, played);
      expect(m.extras ?? []).toHaveLength(0);
      expect(m.perNote.every((r) => r.ok)).toBe(true);
    });
  }
  it('hands together: nothing leaves the take', () => {
    const d = chunkDrill(minuet, 'm', FROM, TO, bpm);
    expect(d.along).toBeUndefined();
    expect(alongOff(d, bpm, both())).toHaveLength(d.notes.length);
  });
});


describe('the score: a second voice only where it sounds', () => {
  it('Minuet in G: the bass second voice of bar 1 draws no rests in the other bars', () => {
    const bars = layoutPiece(minuet);
    expect(bars[0].hands2?.L?.length).toBeGreaterThan(0);
    for (const b of bars.slice(1, 8)) {
      expect(b.hands2?.L).toBeUndefined();
      expect(b.hands2?.R).toBeUndefined();
    }
  });
});
