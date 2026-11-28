// SPEC-FINGERING F4: the structures in 12 keys, both hands, own fingering (G6) and their verification (G7).
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { subDrill } from '../src/engine/drills/stages';
import type { Drill, DrillSpec } from '../src/engine/drills/types';
import { crossingCell, crossings, gradeBlocks, gradePause, gradeRhythm, handLine, pauseAtCrossings, positionBlocks, positionRhythm, positions, rungClick, rungTwelfths } from '../src/engine/fingering/structures';

const scale = (key: number, octaves: 1 | 2 | 3 | 4, hands: 'R' | 'L' | 'RL', minor = false) => generate({ family: 'scales', kind: 'scale', key, hands, octaves, ...(minor ? { minor: true, scale: 'harmonic' } : {}) } as DrillSpec) as Drill;

describe('G6: structures in 12 keys', () => {
  for (const minor of [false, true])
    for (let key = 0; key < 12; key++)
      for (const oct of [1, 2, 3, 4] as const)
        it(`${minor ? 'minor' : 'major'} key ${key}, ${oct} oct: C lengthens exactly the notes before the crossings by whole twelfths; A matches the fingering`, () => {
          const d = scale(key, oct, 'RL', minor);
          for (const rung of [1, 2, 3] as const) {
            for (const h of ['R', 'L'] as const) {
              const line = handLine(d, h);
              const xs = crossings(line);
              expect(xs.length).toBeGreaterThan(0);
              const c = pauseAtCrossings(d, [h], rung);
              const p = rungTwelfths(rung, false);
              // every onset stays on the 1/12 grid
              for (const n of c.drill.notes) expect(Math.abs(n.beat * 12 - Math.round(n.beat * 12))).toBeLessThan(1e-6);
              // the lengthened notes are exactly the notes before the crossings (at those beats), by p twelfths
              const before = new Set(xs.map((k) => Math.round(line[k - 1].n.beat * 12)));
              expect(new Set(c.pauseAt.map((b) => Math.round(b * 12)))).toEqual(before);
              d.notes.forEach((n, i) => {
                const extra = Math.round((c.drill.notes[i].dur - n.dur) * 12);
                expect(extra).toBe(before.has(Math.round(n.beat * 12)) ? p : 0);
              });
            }
          }
          // A: each block is one hand position; the block count = positions; every block note carries its finger
          for (const h of ['R', 'L'] as const) {
            const segs = positions(handLine(d, h));
            const a = positionBlocks(d, h);
            expect(a.chords.length).toBe(segs.length);
            expect(a.drill.notes.every((n) => n.chordId !== undefined && n.hand === h)).toBe(true);
            expect(a.drill.itemId).toContain('~fg:A');
          }
        });

  it('own fingering moves both A and C; no crossing where the expected finger is missing', () => {
    const d = scale(2, 2, 'R');
    const line = handLine(d, 'R');
    const sug = crossings(line);
    // own numbers: every note finger 2 except the thumb-under moved one note later
    const own = d.notes.map((n) => n.finger ?? 0);
    const k = sug[0];
    own[line[k].i] = 2;
    own[line[k + 1].i] = 1;
    const ownX = crossings(handLine(d, 'R', own));
    expect(ownX).not.toEqual(sug);
    expect(pauseAtCrossings(d, ['R'], 2, own).pauseAt).not.toEqual(pauseAtCrossings(d, ['R'], 2).pauseAt);
    expect(positionBlocks(d, 'R', own).chords).not.toEqual(positionBlocks(d, 'R').chords);
    // marked own with no numbers: no crossings at all
    expect(crossings(handLine(d, 'R', d.notes.map(() => 0)))).toEqual([]);
  });

  it('Q9: a triplet-eighth item uses ⅔ and ⅓ beat (8 and 4 twelfths) with a triplet click; every shifted note lies on the triplet grid', () => {
    const t = subDrill(scale(0, 2, 'RL'), 3);
    for (const rung of [2, 3] as const) {
      const c = pauseAtCrossings(t, ['R', 'L'], rung);
      expect(c.twelfths).toBe(rung === 2 ? 8 : 4);
      expect(c.click).toBe(3);
      for (const n of c.drill.notes) expect(Math.round(n.beat * 12) % 4).toBe(0);
    }
    expect(pauseAtCrossings(t, ['R'], 1).twelfths).toBe(12);
    // sixteenths keep 6 and 3, with 8th / 16th clicks
    const s16 = subDrill(scale(0, 2, 'RL'), 4);
    expect(pauseAtCrossings(s16, ['R'], 2).twelfths).toBe(6);
    expect(pauseAtCrossings(s16, ['R'], 3).twelfths).toBe(3);
    expect(rungClick(2, false)).toBe(2);
    expect(rungClick(3, false)).toBe(4);
  });

  it('G: the crossing cell is 2 notes before to 2 after, 4 bursts with a one-beat rest', () => {
    const d = scale(2, 2, 'L');
    const k = crossings(handLine(d, 'L'))[0];
    const g = crossingCell(d, 'L', k)!;
    expect(g.cell.length).toBe(4);
    expect(g.drill.notes.length).toBe(16);
    const step = g.cell[1].n.beat - g.cell[0].n.beat;
    expect(g.drill.notes[4].beat).toBeCloseTo(4 * step + 1, 6);
  });
});

describe('G7: verification', () => {
  const d = scale(2, 1, 'R');
  it('A fails a roll > 40 ms and an extra note; passes a clean grouping', () => {
    const { chords } = positionBlocks(d, 'R');
    const clean = chords.flatMap((c, k) => c.map((p, j) => ({ pitch: p, on: k * 1000 + j * 10 })));
    expect(gradeBlocks(chords, clean).ok).toBe(true);
    const rolled = chords.flatMap((c, k) => c.map((p, j) => ({ pitch: p, on: k * 1000 + (k === 1 ? j * 30 : 0) })));
    expect(gradeBlocks(chords, rolled).fails).toEqual([{ k: 1, why: 'roll' }]);
    const extra = [...clean, { pitch: chords[0][0] + 1, on: 5 }];
    expect(gradeBlocks(chords, extra).fails[0]).toMatchObject({ k: 0, why: 'extra' });
  });
  it('B passes the correct long-note set and names a misplaced one', () => {
    const { line, long } = positionRhythm(d, 'R');
    const on = (shift: Set<number>) => {
      let t = 0;
      return line.map((_, k) => {
        const x = t;
        t += shift.has(k) ? 500 : 250;
        return x;
      });
    };
    expect(gradeRhythm(long, on(new Set(long))).match).toBe(true);
    const wrong = new Set(long.map((k) => k - 1));
    const g = gradeRhythm(long, on(wrong));
    expect(g.match).toBe(false);
    expect(g.missing).toEqual(long);
    expect(g.extra).toEqual(long.map((k) => k - 1));
  });
  it('C detects a pause one note early, and grades segments without cumulative offset', () => {
    const line = handLine(d, 'R');
    const beats = line.map((x) => x.n.beat);
    const after = crossings(line).map((k) => k - 1);
    const mpb = 500;
    const p = 250;
    const play = (pauses: number[], drift = 0) => {
      let add = 0;
      return beats.map((b, k) => {
        const t = b * mpb + add + drift * k;
        if (pauses.includes(k)) add += p;
        return t;
      });
    };
    const ok = gradePause({ beats, pauseAfter: after, onsets: play(after), msPerBeat: mpb, pMs: p, sdl: 8 });
    expect(ok).toMatchObject({ pauseOk: true, verifiable: true, placed: true });
    expect(ok.evenSd).toBeLessThan(1);
    const early = gradePause({ beats, pauseAfter: after, onsets: play(after.map((k) => k - 1)), msPerBeat: mpb, pMs: p, sdl: 8 });
    expect(early.placed).toBe(false);
    expect(early.early).toEqual(after.map((k) => k - 1));
    // a whole segment shifted late is not a cumulative error: the next segment's own offset absorbs it
    const shifted = play(after).map((t, k) => (k > after[0] ? t + 40 : t));
    const g = gradePause({ beats, pauseAfter: after, onsets: shifted, msPerBeat: mpb, pMs: p, sdl: 8 });
    expect(g.evenSd).toBeLessThan(1);
    // the floor: 0.5 p below 3 × sdl is not verifiable (the take keeps its rung)
    expect(gradePause({ beats, pauseAfter: after, onsets: play(after), msPerBeat: mpb, pMs: 50, sdl: 12 }).verifiable).toBe(false);
    expect(gradePause({ beats, pauseAfter: after, onsets: play(after), msPerBeat: mpb, pMs: 100, mic: true }).verifiable).toBe(false);
  });
});
