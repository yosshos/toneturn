// Owner 2026-12-13: the LilyPond → MusicXML converter dropped every ornament (the Applicatio's mordents). Library
// scores now carry the signs (<ornaments>), read as Piece.ornaments with `only` (the sign alone, the realisation not
// written out): drawn on the main note with a legend entry; the main note is required, the ornament played is
// accepted and never a wrong note, and left out it costs nothing.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { layoutPiece } from '../src/engine/piece/layout';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { acceptWritten } from '../src/engine/piece/accept';
import { judgeTake } from '../src/engine/piece/judge';
import { piecePerfKinds } from '../src/engine/perfMarks';
import { WaitJudge } from '../src/ui/WaitMode';
import type { PlayedNote } from '../src/engine/drills/types';

const p = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));
const BAR = 3; // bar 4
const t0 = p.bars[BAR].start;

describe('Applicatio bar 4 carries its three mordents', () => {
  it('LH D4 on beat 1, LH G3 on beat 3, RH B4 on beat 3½ (Mutopia / Bach-Gesellschaft)', () => {
    const inBar = (p.ornaments ?? []).filter((o) => o.beat >= t0 - 1e-6 && o.beat < t0 + 4 - 1e-6).map((o) => `${o.hand} ${o.beat - t0} ${o.pitch} ${o.kind}`);
    expect(inBar.sort()).toEqual(['L 0 62 mordent', 'L 2 55 mordent', 'R 2.5 71 mordent'].sort());
    for (const o of p.ornaments ?? []) expect(o.only).toBe(true);
  });
  it('the staff draws each sign on its main note (no note hidden) and the legend names it', () => {
    const lay = layoutPiece(p)[BAR];
    const all = [...lay.hands.R, ...lay.hands.L, ...(lay.hands2?.R ?? []), ...(lay.hands2?.L ?? [])];
    expect(all.filter((e) => e.orn === 'mordent').length).toBe(3);
    // every written note of the bar is still drawn (a sign alone hides nothing)
    const drawn = new Set(all.flatMap((e) => e.refs));
    p.notes.forEach((n, i) => n.bar === BAR && expect(drawn.has(i)).toBe(true));
    expect(piecePerfKinds(p, BAR, BAR)).toContain('mordent');
  });
});

describe('grading: the main note required, the ornament optional', () => {
  const d = chunkDrill(p, 'x', BAR, BAR, 85);
  const bpm = 60;
  const ms = (beat: number) => expTimeMs(d, beat, bpm);
  const written: PlayedNote[] = d.notes.map((n) => ({ pitch: n.pitch, on: ms(n.beat), off: ms(n.beat + n.dur) - 20, vel: 70 }));
  // each mordent played as written-out: main, the step below, main again (16ths at the start of the note)
  const withOrn: PlayedNote[] = [...written];
  for (const [beat, main, lower] of [[0, 62, 60], [2, 55, 54], [2.5, 71, 69]] as const) {
    withOrn.push({ pitch: lower, on: ms(beat + 0.25), off: ms(beat + 0.5) - 10, vel: 60 }, { pitch: main, on: ms(beat + 0.5), off: ms(beat + 0.75) - 10, vel: 60 });
  }
  withOrn.sort((a, b) => a.on - b.on);
  const grade = (pl: PlayedNote[]) => {
    const m = acceptWritten(p, BAR, analyzeTake(d, bpm, pl)).m;
    return { m, j: judgeTake(p, BAR, m, bpm, 85) };
  };
  it('a take without the ornaments is clean', () => {
    const { m, j } = grade(written);
    expect(m.accuracy).toBe(1);
    expect(m.wrong).toBe(0);
    expect(j.errorBar).toBeNull();
  });
  it('a take with the ornaments is clean too (their notes are never wrong)', () => {
    const raw = analyzeTake(d, bpm, withOrn);
    expect(raw.wrong).toBeGreaterThan(0); // the engine alone would count them
    const { m, j } = grade(withOrn);
    expect(m.accuracy).toBe(1);
    expect(m.wrong).toBe(0);
    expect(m.extras ?? []).toEqual([]);
    expect(j.errorBar).toBeNull();
  });
  it('the main note is still required: the ornament’s neighbour alone, without its main note, is not accepted', () => {
    const noMain = withOrn.filter((x) => !(x.pitch === 71 && x.on >= ms(2.5) - 1 && x.on < ms(3.5)));
    const { m } = grade(noMain);
    expect(m.accuracy).toBeLessThan(1);
  });
  it('wait mode: the ornament’s notes are neither wrong nor needed', () => {
    for (const orn of [false, true]) {
      const w = new WaitJudge(p, BAR, BAR, undefined, 50);
      let t = 0;
      for (const g of w.groups) {
        for (const m of g.midis) w.note(m, true, (t += 200));
        if (orn) for (const x of g.orns ?? []) for (const k of [x - (x === 55 ? 1 : 2), x]) (w.note(k, true, (t += 50)), w.note(k, false, (t += 10)));
        for (const m of g.midis) w.note(m, false, (t += 10));
      }
      expect(w.wrongs).toBe(0);
      expect(w.acc).toBe(1);
    }
  });
});

describe('a library piece stored before the signs gets them once', () => {
  it('same notes: the signs are added; changed notes or signs already there: left as stored', async () => {
    const { withLibraryOrnaments } = await import('../src/engine/ornaments');
    const old = { ...p, ornaments: undefined };
    expect(withLibraryOrnaments(old, p)?.ornaments?.length).toBe(p.ornaments?.length);
    expect(withLibraryOrnaments(p, p)).toBeNull();
    expect(withLibraryOrnaments({ ...old, notes: p.notes.slice(1) }, p)).toBeNull();
  });
});
