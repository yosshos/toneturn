// Owner 2026-12-13: G♭ double thirds in Drills — after the take only the LOWER note of each third was marked; the upper
// heads stayed plain black (no hit, no missed, no wrong). Applicatio bar 4 in wait mode: a chord's heads painted in one
// note's colour, a held head painted with the note that starts beside it. Every notehead of a graded take must end up
// with exactly one state — its own note's — on the one shared staff (ScoreView for drills / reading / licks (staff part 4: TakeStaff), ScoreView
// for pieces), live during the take and in the review alike.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { shownResult, takeSpots } from '../src/engine/drills/takeSpots';
import { liveGrade } from '../src/engine/drills/liveGrade';
import { markWin, marksPerHead, type NoteMark } from '../src/engine/noteMarks';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { takeMarks } from '../src/ui/TakeStaff';
import { headRefs, heldOrigin, paintMark } from '../src/engine/piece/scoreMarks';
import { parseMusicXml } from '../src/engine/piece/score';
import { layoutPiece } from '../src/engine/piece/layout';
import { WaitJudge } from '../src/ui/WaitMode';
import type { Drill, NoteResult, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const STATES = new Set<NoteMark>(['ok', 'early', 'late', 'wrong', 'missed']);
const specOf = (kind: string) => {
  for (const f of catalog()) for (const l of f.levels) for (const s of l.specs) if (s.kind === kind) return s;
  throw new Error(kind);
};

/** Each drawn head's state after a take, built exactly as the shared staff builds it (staff part 4: the drill is a piece,
 *  one piece note a drill note; TakeStaff.takeMarks marks each by its own result, ScoreView paints each head by its note). */
function headStates(d: Drill, perNote: readonly NoteResult[], win: number, hand: 'R' | 'L' = 'R'): { pitch: number; beat: number; h: { mark?: NoteMark; ghost: number | null } }[] {
  const dp = drillPiece(d);
  const { marks, played } = takeMarks(d, dp, perNote, win);
  return d.notes.flatMap((n, i) => (n.hand !== hand ? [] : [{ pitch: n.pitch, beat: n.beat, h: { mark: marks.get(dp.noteOf[i]), ghost: played.get(dp.noteOf[i])?.[0] ?? null } }]));
}
const perfect = (d: Drill, bpm: number): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + 200, vel: 70 }));
function graded(d: Drill, bpm: number, played: PlayedNote[]): TakeMetrics {
  const m = analyzeTake(d, bpm, played);
  return shownResult(m, takeSpots(d, m, played, bpm));
}

describe('every notehead of a chord gets its own mark', () => {
  const thirds = generate({ ...specOf('hl-3t'), key: 6 } as never); // G♭ double thirds
  const bpm = 60;

  it('the grader judges BOTH notes of each third (not one per onset)', () => {
    const m = analyzeTake(thirds, bpm, perfect(thirds, bpm));
    expect(m.perNote.length).toBe(thirds.notes.length);
    expect(m.perNote.every((r) => r.ok)).toBe(true);
    // the upper note left out is a miss of its own
    const top = thirds.notes.filter((n) => n.hand === 'R').reduce((a, n) => (n.beat === 0 && n.pitch > a.pitch ? n : a), thirds.notes[0]);
    const m2 = analyzeTake(thirds, bpm, perfect(thirds, bpm).filter((p) => !(p.pitch === top.pitch && p.on === expTimeMs(thirds, 0, bpm))));
    expect(m2.perNote.find((r) => r.exp === top)?.played).toBeNull();
  });

  it('G♭ thirds played right: both heads of every third are marked right', () => {
    const m = graded(thirds, bpm, perfect(thirds, bpm));
    const hs = headStates(thirds, m.perNote, markWin(m));
    expect(hs.length).toBe(thirds.notes.filter((n) => n.hand === 'R').length);
    for (const s of hs) expect(s.h.mark, `${s.pitch} @${s.beat}`).toBe('ok');
  });

  it('live, during the take: each head is marked as its own note settles — the upper ones too', () => {
    const played = perfect(thirds, bpm);
    const lt = liveGrade(thirds, analyzeTake(thirds, bpm, played), bpm, expTimeMs(thirds, 99, bpm));
    expect(lt.perNote.length).toBe(thirds.notes.length);
    const hs = headStates(thirds, lt.perNote, lt.win);
    for (const s of hs) expect(STATES.has(s.h.mark), `${s.pitch} @${s.beat} has a state`).toBe(true);
    expect(hs.every((s) => s.h.mark === 'ok')).toBe(true);
  });

  it('a three-note chord with one wrong note: the wrong head is marked wrong (with the note played), the others right', () => {
    const d = generate({ ...specOf('kp-block'), key: 6 } as never);
    const first = d.notes.find((n) => n.hand === 'R')!;
    const chord = d.notes.filter((n) => n.hand === 'R' && n.chordId === first.chordId);
    expect(chord.length).toBeGreaterThanOrEqual(3);
    const mid = [...chord].sort((a, b) => a.pitch - b.pitch)[1];
    const played = perfect(d, bpm).map((p) => (p.pitch === mid.pitch && p.on === expTimeMs(d, mid.beat, bpm) ? { ...p, pitch: mid.pitch + 1 } : p));
    const m = graded(d, bpm, played);
    const hs = headStates(d, m.perNote, markWin(m), mid.hand).filter((s) => s.beat === mid.beat);
    expect(hs.length).toBe(chord.length);
    for (const s of hs) {
      if (s.pitch === mid.pitch) {
        expect(s.h.mark).toBe('wrong');
        expect(s.h.ghost).toBe(mid.pitch + 1);
      } else expect(s.h.mark).toBe('ok');
    }
  });

  it('a chord with one note missing: that head is hollow (missed), the rest right — no head left unmarked', () => {
    const d = generate({ ...specOf('kp-block'), key: 6 } as never);
    const first = d.notes.find((n) => n.hand === 'R')!;
    const chord = d.notes.filter((n) => n.hand === 'R' && n.chordId === first.chordId);
    const top = [...chord].sort((a, b) => b.pitch - a.pitch)[0];
    const played = perfect(d, bpm).filter((p) => !(p.pitch === top.pitch && p.on === expTimeMs(d, top.beat, bpm)));
    const m = graded(d, bpm, played);
    const all = headStates(d, m.perNote, markWin(m), top.hand);
    for (const s of all) expect(STATES.has(s.h.mark), `${s.pitch} @${s.beat} has a state`).toBe(true);
    const here = all.filter((s) => s.beat === top.beat);
    expect(here.find((s) => s.pitch === top.pitch)?.h.mark).toBe('missed');
    expect(here.filter((s) => s.pitch !== top.pitch).every((s) => s.h.mark === 'ok')).toBe(true);
  });

  for (const kind of ['gs-grace', 'org-slide']) {
    it(`${kind}: a graced note over a chord — every head of the group takes its own note (was: one head marked)`, () => {
      const d = generate({ ...specOf(kind), key: 6 } as never);
      const m = graded(d, bpm, perfect(d, bpm));
      const dp = drillPiece(d);
      // every note of a group is a piece note of its own (one head each), at its own pitch
      expect(new Set(dp.noteOf).size).toBe(d.notes.length);
      d.notes.forEach((n, i) => expect(dp.piece.notes[dp.noteOf[i]].midi, `${n.hand} @${n.beat}`).toBe(n.pitch));
      for (const hand of ['R', 'L'] as const) {
        if (!d.notes.some((n) => n.hand === hand)) continue;
        for (const s of headStates(d, m.perNote, markWin(m), hand)) expect(STATES.has(s.h.mark), `${hand} ${s.pitch} @${s.beat}`).toBe(true);
      }
    });
  }

  it('a head with no per-head result still gets the item mark (never only the lowest head)', () => {
    const hs = marksPerHead(3, { mark: 'ok', dev: null });
    expect(hs.map((h) => h.mark)).toEqual(['ok', 'ok', 'ok']);
    // a wrong item: its ghost goes on one head only
    expect(marksPerHead(2, { mark: 'wrong', dev: null, ghost: 61 }).map((h) => h.ghost)).toEqual([61, null]);
  });
});

describe('the shared staff draws a mark on every head', () => {
  const src = (p: string) => readFileSync(p, 'utf8');
  it('ScoreView paints each head by its own notes (headRefs per head, paintMark per head); TakeStaff marks each note by its own result', () => {
    const sv = src('src/ui/ScoreView.tsx');
    expect(sv).toMatch(/const per = headRefs\(ev\.midis, refs, piece\.notes/);
    expect(sv).toMatch(/paintMark\(own\.split/);
    expect(src('src/ui/TakeStaff.tsx')).toMatch(/const mk = markOf\(r, win\);\s+if \(mk\) marks\.set\(pi, mk\);/);
  });
});

describe('Applicatio bar 4 in wait mode: every head painted with its own note', () => {
  const p = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));
  const BAR = 3;
  it('a wait pass played right: EVERY head in bar 4 is painted ok — chords head by head, held heads with the note they hold', () => {
    const j = new WaitJudge(p, BAR, BAR, undefined);
    let t = 0;
    for (const g of j.groups) {
      for (const m of g.midis) j.note(m, true, (t += 50));
      for (const m of g.midis) j.note(m, false, (t += 5));
    }
    const lay = layoutPiece(p)[BAR];
    const s0 = p.bars[BAR].start;
    const voices: ['R' | 'L', typeof lay.hands.R][] = [['R', lay.hands.R], ['R', lay.hands2?.R ?? []], ['L', lay.hands.L], ['L', lay.hands2?.L ?? []]];
    let heads = 0;
    let held = 0;
    for (const [hand, evs] of voices)
      for (const e of evs) {
        if (!e.midis.length) continue;
        const per = headRefs(e.midis, e.refs, p.notes, (m) => heldOrigin(p.notes, hand, s0 + e.at, m));
        const each = per ?? e.midis.map(() => e.refs);
        e.midis.forEach((m, k) => {
          heads++;
          if (!e.refs.some((r) => p.notes[r].midi === m)) held++;
          expect(paintMark(each[k], j.marks), `head ${m} @${e.at} (${hand})`).toBe('ok');
        });
      }
    expect(heads).toBeGreaterThan(8);
    expect(held, 'bar 4 has heads held on under the moving voices').toBeGreaterThan(0);
  });
  it('a wrong key in a chord: only its head is pink; the right head beside it stays green', () => {
    const j = new WaitJudge(p, BAR, BAR, undefined);
    const lay = layoutPiece(p)[BAR];
    const evs = [...lay.hands.R, ...(lay.hands2?.R ?? [])].filter((e) => e.midis.length);
    const target = evs.find((e) => headRefs(e.midis, e.refs, p.notes)?.filter((r) => r.length).length === 2);
    expect(target, 'a two-note chord starting together in bar 4').toBeDefined();
    let t = 0;
    for (const g of j.groups) {
      const isT = g.refs.some((r) => target!.refs.includes(r));
      if (isT) j.note(Math.max(...g.midis) + 1, true, (t += 50)); // a wrong key next to the top note
      for (const m of g.midis) j.note(m, true, (t += 50));
      for (const m of g.midis) j.note(m, false, (t += 5));
    }
    const per = headRefs(target!.midis, target!.refs, p.notes)!;
    const marks = per.map((r) => (r.length ? paintMark(r, j.marks) : undefined)).filter(Boolean);
    expect(marks).toContain('ok');
    expect(marks.some((m) => m === 'wrong' || m === 'missed')).toBe(true);
  });
  it('headRefs: held heads take no ref, an ornament (refs off the heads) paints the whole note', () => {
    const notes = [{ midi: 66 }, { midi: 69 }, { midi: 72 }];
    expect(headRefs([66, 69], [1], notes)).toEqual([[], [1]]);
    expect(headRefs([66, 69], [1], notes, (m) => (m === 66 ? 0 : undefined))).toEqual([[0], [1]]);
    // a tied-on note alone takes the note it continues
    expect(headRefs([66], [], notes, () => 0)).toEqual([[0]]);
    expect(headRefs([69, 72], [1, 2], notes)).toEqual([[1], [2]]);
    expect(headRefs([69], [1], notes)).toBeNull();
    expect(headRefs([69, 74], [0, 2], notes)).toBeNull();
  });
});
