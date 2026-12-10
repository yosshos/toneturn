// A teacher's own score, assigned as a section (owner 2026-12-07): the ref, cutting the section, the student's stored
// piece (fetched once, target from the assignment), the progress reports back to the teacher, the course of the
// assignment, and the dev mock's score RPCs.
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { initPlan } from '../src/engine/piece/coach';
import { isTeacherScoreRef, parseTeacherScoreRef, sectionLabel, sectionLine, sectionMoved, sectionOf, sectionProgress, sectionSubmission, teacherPieceId, teacherScoreRef } from '../src/engine/piece/teacherScore';
import { readScoreFile } from '../src/engine/piece/importFile';
import { courseOfAssign } from '../src/engine/assignCourse';
import { itemOfAssign } from '../src/engine/itemAssign';
import { dueReports, ensureTeacherPiece, REPORT_GAP_MS } from '../src/ui/teacherPieces';
import { getTeacherScore, putTeacherScore, setTeacherBackend } from '../src/cloud/teacher';
import type { StoredPiece } from '../src/storage/pieceStore';
import type { LearnerProfile } from '../src/engine/takes/profile';
import { planWithPrior } from '../src/engine/takes/piecePrior';
import { localDay } from '../src/storage/progress';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, cloneBps } from '../src/engine/piece/bps';
import { chalMemSet } from '../src/engine/challenge';

const minuet = parseMusicXml(readFileSync('src/content/library/minuet-g-anh114.musicxml', 'utf8'));
const SID = '3f2a9c1e-0000-4000-8000-00000000abcd';

describe('teacher score ref', () => {
  it('round-trips id, section, instrument, printed bars and title (colons and Hebrew included)', () => {
    const ref = teacherScoreRef({ id: SID, from: 8, to: 15, instrument: 'guitar', title: 'מינואט: G', label: '9–16' });
    expect(ref.length).toBeLessThan(2000);
    expect(isTeacherScoreRef(ref)).toBe(true);
    expect(parseTeacherScoreRef(ref)).toEqual({ id: SID, from: 8, to: 15, instrument: 'guitar', title: 'מינואט: G', label: '9–16' });
  });
  it('orders a reversed section and rejects other refs', () => {
    expect(parseTeacherScoreRef(teacherScoreRef({ id: SID, from: 7, to: 2, instrument: 'piano', title: 'x' }))).toMatchObject({ from: 2, to: 7 });
    for (const r of ['score:abc', 'rep:keys:x', 'lick:1', `tscore:${SID}:3-1:piano::x`, `tscore:${SID}:1-2:violin::x`, null]) expect(isTeacherScoreRef(r as string | null)).toBe(r === `tscore:${SID}:3-1:piano::x` ? true : false);
    expect(parseTeacherScoreRef(`tscore:${SID}:3-1:piano::x`)).toBeNull();
  });
  it('is not a library item (itemOfAssign) and belongs to the course that plays its instrument', () => {
    const a = { kind: 'piece', ref: teacherScoreRef({ id: SID, from: 0, to: 3, instrument: 'guitar', title: 'T' }), lessonId: 'piece' };
    expect(itemOfAssign(a)).toBeNull();
    expect(courseOfAssign(a)).toBe('guitar');
    expect(courseOfAssign({ ...a, ref: teacherScoreRef({ id: SID, from: 0, to: 3, instrument: 'piano', title: 'T' }) })).toBe('keys');
  });
});

describe('sectionOf', () => {
  it('cuts bars, notes and their onsets; keeps the printed bar numbers', () => {
    const s = sectionOf(minuet, 8, 15);
    expect(s.bars).toHaveLength(8);
    expect(s.bars[0].start).toBe(0);
    expect(s.bars[0].number).toBe(minuet.bars[8].number);
    const want = minuet.notes.filter((n) => n.bar >= 8 && n.bar <= 15);
    expect(s.notes).toHaveLength(want.length);
    expect(s.notes.every((n) => n.bar >= 0 && n.bar < 8 && n.start >= 0)).toBe(true);
    expect(s.notes[0].start).toBeCloseTo(want[0].start - minuet.bars[8].start);
    expect(s.bars.every((b) => !b.rep)).toBe(true);
    expect(sectionLabel(minuet, 8, 15)).toBe(`${minuet.bars[8].number}–${minuet.bars[15].number}`);
  });
  it('the whole piece is the piece itself; out-of-range bars are clamped', () => {
    expect(sectionOf(minuet, 0, minuet.bars.length - 1)).toBe(minuet);
    expect(sectionOf(minuet, 5, 9999).bars).toHaveLength(minuet.bars.length - 5);
  });
});

describe('section progress', () => {
  const sec = sectionOf(minuet, 0, 7);
  it('counts bars at the target and the tempo the slowest bar holds', () => {
    const plan = initPlan(sec, { target: 100 }, '2026-12-08');
    const p0 = sectionProgress(plan, 8);
    expect(p0).toMatchObject({ clean: 0, of: 8, target: 100, done: false });
    plan.chunks.forEach((c, i) => (c.best = i === 0 ? 100 : 80));
    const p1 = sectionProgress(plan, 8);
    expect(p1.clean).toBe(plan.chunks[0].to - plan.chunks[0].from + 1);
    expect(p1.bpm).toBe(80);
    expect(sectionMoved({ clean: 0, bpm: 0, done: false }, p1)).toBe(true);
    expect(sectionMoved(p1, p1)).toBe(false);
    const sub = sectionSubmission(p1, { id: SID, from: 0, to: 7, instrument: 'piano', title: 'M' });
    expect(sub.score).toBeCloseTo(p1.clean / 8);
    expect(sectionLine(sub.metrics, 'en')).toBe(`${p1.clean}/8 bars at tempo · ♩ 80 of 100`);
    expect(sectionLine(sub.metrics, 'he')).toContain('תיבות בטמפו');
    expect(sectionLine({ score: 1 }, 'en')).toBeNull();
    expect(sectionProgress({ ...plan, done: true }, 8)).toMatchObject({ clean: 8, bpm: 100, done: true });
  });
});

describe('the student side', () => {
  const ref = teacherScoreRef({ id: SID, from: 8, to: 15, instrument: 'piano', title: 'Minuet', label: '9–16' });
  const a = { id: 'as1', ref, targetBpm: 96, note: null, className: 'Studio' };
  const mem = () => {
    let ps: StoredPiece[] = [];
    let fetched = 0;
    return {
      io: {
        load: async () => ps,
        save: async (next: StoredPiece[]) => {
          const ids = new Set(next.map((x) => x.id));
          ps = [...next, ...ps.filter((x) => !ids.has(x.id))];
        },
        fetch: async (id: string) => (fetched++, id === SID ? { id, title: 'Minuet in G', instrument: 'piano' as const, bars: minuet.bars.length, score: minuet } : null),
      },
      all: () => ps,
      fetched: () => fetched,
    };
  };
  it('fetches the score once, cuts the section and opens it at the teacher target', async () => {
    const m = mem();
    const id = await ensureTeacherPiece(a, m.io);
    expect(id).toBe(teacherPieceId('as1'));
    const sp = m.all()[0];
    expect(sp.piece.bars).toHaveLength(8);
    expect(sp.piece.title).toBe('Minuet');
    expect(sp.plan.target).toBe(96);
    expect(sp.assigned).toEqual({ id: 'as1', scoreId: SID, from: 8, to: 15, className: 'Studio' });
    expect(await ensureTeacherPiece(a, m.io)).toBe(id);
    expect(m.fetched()).toBe(1);
    // the teacher raised the target after sending
    await ensureTeacherPiece({ ...a, targetBpm: 104 }, m.io);
    expect(m.all()[0].plan.target).toBe(104);
  });
  // SPEC-PRACTICE-LOOP §3.6.8 (Q12): the teacher's challenge switch, on by default, end to end
  it('a teacher who switches challenges off: the ref carries it, the piece keeps it, the scheduler gives none', async () => {
    const off = teacherScoreRef({ id: SID, from: 0, to: 15, instrument: 'piano', title: 'Minuet', noChal: true });
    expect(parseTeacherScoreRef(off)).toMatchObject({ from: 0, to: 15, instrument: 'piano', title: 'Minuet', noChal: true });
    expect(parseTeacherScoreRef(ref)!.noChal).toBeUndefined();
    const m = mem();
    await ensureTeacherPiece({ ...a, ref: off }, m.io);
    expect(m.all()[0].plan.noChal).toBe(true);
    const plan = adoptBalanced(m.all()[0].plan, m.all()[0].piece, 'x');
    expect(plan.bps!.noChal).toBe(true);
    // a clean learner over three long sessions: challenges with the switch on, none with it off
    const count = (noChal: boolean) => {
      chalMemSet(null);
      const st = cloneBps(adoptBalanced({ ...plan, noChal }, m.all()[0].piece, 'x').bps!);
      const eng = Bps.of(st, BPS_TUNED);
      let n = 0;
      for (let d = 0; d < 3; d++) {
        eng.startSession(st.day + (d ? 1 : 0), 30 * 60);
        let el = 0;
        while (el < 30 * 60) {
          const t = eng.next(30 * 60 - el);
          if (t.chal) n++;
          eng.record(t, { barErrors: {}, barNotes: {}, acc: 1, clean: true, dur: 20 });
          el += 20;
        }
        eng.endSession();
      }
      return n;
    };
    expect(count(false)).toBeGreaterThan(0);
    expect(count(true)).toBe(0);
    // the teacher turns them on again after sending: the stored piece follows
    await ensureTeacherPiece(a, m.io);
    expect(m.all()[0].plan.noChal).toBe(false);
  });
  it('the start tempo comes from the learner profile prior, as a library or own piece (review 2026-12-10)', async () => {
    const m = mem();
    const courses = [] as string[];
    const prof = {
      areas: {},
      courses: { keys: { course: 'keys', readingLevel: 5, techNps: { best: 7, recent: 6.5, estimated: false }, techBand: { best: null, recent: null }, pieces: [{ itemId: 'own:old', target: 100, level: null, npb: 2, reached: 0.95, sessions: 4, lastSeen: '2026-12-01T08:00:00Z' }], sessions: 4, lastSeen: '' } },
    } as unknown as LearnerProfile;
    await ensureTeacherPiece(a, { ...m.io, profile: async (c) => (courses.push(c), prof) });
    const sp = m.all()[0];
    expect(courses).toEqual(['keys']);
    expect(sp.plan.prior).toBeTruthy();
    expect(sp.plan.target).toBe(96);
    // the same plan the shared helper builds (Pieces.tsx's route), not the coach's bare default
    const same = planWithPrior(sp.piece, { target: 96 }, localDay(new Date()), prof, 'keys', `own:${sp.id}`);
    expect(sp.plan.prior).toEqual(same.prior);
    expect(sp.plan.chunks.map((c) => c.tempo)).toEqual(same.chunks.map((c) => c.tempo));
    const bare = initPlan(sp.piece, { target: 96 }, localDay(new Date()));
    expect(sp.plan.chunks.map((c) => c.tempo)).not.toEqual(bare.chunks.map((c) => c.tempo));
    // no profile (offline, signed out): the coach's default, nothing breaks
    const m2 = mem();
    await ensureTeacherPiece(a, { ...m2.io, profile: async () => null });
    expect(m2.all()[0].plan.prior).toBeUndefined();
  });
  it('no score (archived, not mine, offline): null, nothing stored', async () => {
    const m = mem();
    expect(await ensureTeacherPiece({ ...a, id: 'as2', ref: teacherScoreRef({ id: 'gone', from: 0, to: 1, instrument: 'piano', title: 'x' }) }, m.io)).toBeNull();
    expect(await ensureTeacherPiece({ ...a, ref: 'free text' }, m.io)).toBeNull();
    expect(m.all()).toHaveLength(0);
  });
  it('reports only after practice, when it moved, at most every two hours (learned always)', async () => {
    const m = mem();
    await ensureTeacherPiece(a, m.io);
    const sp = m.all()[0];
    const now = Date.parse('2026-12-08T18:00:00Z');
    expect(dueReports([a], [sp], {}, now)).toHaveLength(0); // opened, not practised
    const practised: StoredPiece = { ...sp, minutes: { '2026-12-08': 12 }, plan: { ...sp.plan, log: [{ at: '2026-12-08T17:50:00Z' } as never], chunks: sp.plan.chunks.map((c) => ({ ...c, best: 80 })) } };
    const r = dueReports([a], [practised], {}, now);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ id: 'as1', minutes: 12, metrics: { section: 1, of: 8, bpm: 80, target: 96, from: 8, to: 15 } });
    const sent = { as1: { at: now, clean: r[0].p.clean, bpm: 80, done: false, minutes: 12 } };
    const faster: StoredPiece = { ...practised, minutes: { '2026-12-08': 20 }, plan: { ...practised.plan, chunks: practised.plan.chunks.map((c) => ({ ...c, best: 88 })) } };
    expect(dueReports([a], [faster], sent, now + 60_000)).toHaveLength(0);
    expect(dueReports([a], [faster], sent, now + REPORT_GAP_MS + 1)[0]).toMatchObject({ minutes: 8, metrics: { bpm: 88 } });
    expect(dueReports([a], [{ ...faster, plan: { ...faster.plan, done: true } }], sent, now + 60_000)[0].score).toBe(1);
    expect(dueReports([a], [practised], sent, now + REPORT_GAP_MS + 1)).toHaveLength(0); // nothing new
  });
});

describe('the server calls (stubbed)', () => {
  afterEach(() => setTeacherBackend(null));
  it('put sends the converted piece for a class; get reads it back', async () => {
    const calls: [string, Record<string, unknown>][] = [];
    const db = new Map<string, unknown>();
    setTeacherBackend(async (fn, args) => {
      calls.push([fn, args]);
      if (fn === 'toneturn_teacher_score_put') return db.set(SID, { id: SID, title: args.p_title, instrument: args.p_instrument, bars: (args.p_score as Piece).bars.length, score: args.p_score }), SID;
      if (fn === 'toneturn_teacher_score_get') return db.get(String(args.p_id)) ?? null;
      throw new Error(fn);
    });
    expect(await putTeacherScore('class-1', 'Minuet in G', 'piano', minuet)).toBe(SID);
    expect(calls[0][1]).toMatchObject({ p_class: 'class-1', p_title: 'Minuet in G', p_instrument: 'piano' });
    expect((await getTeacherScore(SID))?.score.bars).toHaveLength(minuet.bars.length);
    expect(await getTeacherScore('other')).toBeNull();
  });
});

describe('readScoreFile', () => {
  it('reads MusicXML, refuses PDF and empty scores', async () => {
    const xml = readFileSync('src/content/library/minuet-g-anh114.musicxml');
    const p = await readScoreFile('minuet.musicxml', new Uint8Array(xml));
    expect(p.bars.length).toBe(minuet.bars.length);
    await expect(readScoreFile('scan.pdf', new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]))).rejects.toThrow('PDF');
    await expect(readScoreFile('empty.musicxml', new TextEncoder().encode('<score-partwise><part-list/><part id="P1"/></score-partwise>'))).rejects.toThrow();
  });
});
