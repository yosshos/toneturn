// Per-take detail rows for the server (owner 2026-12-02): payload shapes (piece / sung / drill), size caps, the
// device queue, the batched upload, and the migration's own-rows table in the account deletion / export list.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { capDetail, centsOctave, DETAIL_MAX_CHARS, drillDetailOf, emitDetail, MAX_EXTRA, MAX_RELEASE, MAX_SUNG_NOTES, MAX_WRONG, pieceDetailOf, pitchDetail, releaseDetail, setDetailSink, sungDetailOf, sungNotes, type TakeDetail } from '../src/engine/takeDetail';
import { clearTraces, DETAIL_QUEUE_MAX, detailKey, pendingDetails, queueDetail, withQueued } from '../src/storage/takeTraces';
import { DETAIL_BATCH, detailCols, detailRow, resetDetailUpload, setDetailBackend, syncTakeDetails, TAKE_DETAIL_ALL_USERS, type DetailBackend } from '../src/cloud/calibUpload';
import { gradeSungSequence } from '../src/engine/memory';
import { sungRule } from '../src/engine/sungRule';
import { makeLesson } from '../src/engine/lesson';
import { LessonController } from '../src/game/controller';
import { FakeAudio, FakeMic, FakeTTS, ScriptedPitch, ScriptedTranscriber, immediateClock, sungSequence } from '../src/game/fakes';
import type { Drill, ExpNote, NoteResult, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const exp = (pitch: number, beat: number, dur = 1, o: Partial<ExpNote> = {}): ExpNote => ({ pitch, beat, dur, hand: 'R', ...o });
const pl = (pitch: number, on: number, off: number | null): PlayedNote => ({ pitch, on, off, vel: 64 });
const nr = (e: ExpNote, p: PlayedNote | null, ok = !!p && p.pitch === e.pitch): NoteResult => ({ exp: e, played: p, dev: 0, ok });
const metrics = (perNote: NoteResult[], o: Partial<TakeMetrics> = {}): TakeMetrics =>
  ({ bpm: 60, nps: 1, accuracy: 0.5, wrong: 0, missing: 0, timingMean: 12.34, timingSD: 30.06, cvR: null, cvL: null, handsMean: 4, handsAbs: 18.27, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, kot: null, kdr: null, hesitations: 0, glitches: [], chordToneOnBeats: null, voiceLeading: null, perNote, verdict: 'not', src: 'midi', why: { en: 'Wrong notes in bar 1', he: 'x' }, ...o }) as TakeMetrics;
const drill = (o: Partial<Drill> = {}): Drill => ({ itemId: 'scale-c', notes: [], beats: 4, goal: {}, spec: { family: 'scale' }, ...o }) as unknown as Drill;

describe('drill detail', () => {
  // 60 bpm: a beat is 1000 ms
  const notes = [exp(60, 0, 2, { hold: true }), exp(62, 2), exp(64, 3), exp(65, 4)];
  const m = metrics([nr(notes[0], pl(60, 0, 900)), nr(notes[1], pl(74, 2000, 2900)), nr(notes[2], pl(76, 3000, 3950)), nr(notes[3], null)], { extras: [{ pitch: 50, on: 100, beat: 0.1 }], octaveShift: 12 });

  it('names the early releases and by how much', () => {
    const r = releaseDetail(drill(), m, 60)!;
    // the hold (2 beats, 900 ms held) is judged; the wrong-pitch notes are not
    expect(r).toEqual({ n: 1, early: 1, need: 0.8, mean: 0.45, worst: [[0, 60, 900, 2000]] });
    expect(releaseDetail(drill({ goal: { holds: 0.4 } as Drill['goal'] }), m, 60)!.early).toBe(0);
    expect(releaseDetail(drill(), { ...m, src: 'mic' }, 60)).toBeNull();
  });

  it('lists wrong pitches played vs written, enough to tell an octave-off take', () => {
    const p = pitchDetail(m);
    expect(p.wp).toEqual([[2, 62, 74], [3, 64, 76]]);
    expect(p.octWrong).toBe(2);
    expect(p.ex).toEqual([[0.1, 50]]);
    expect(p.octShift).toBe(12);
  });

  it('a row: kind, item, tempo, accuracy, verdict, reason, timing; a piece chunk keeps none', () => {
    const t = drillDetailOf(drill({ notes }), m, [pl(60, 0, 900), pl(74, 2000, 2900)], { bpm: 60, course: 'keys', ctx: 'drill', at: '2026-12-02T10:00:00.000Z' })!;
    expect(t).toMatchObject({ k: 'drill', id: 'scale-c', at: '2026-12-02T10:00:00.000Z', verdict: 'not', tempo: 60, acc: 0.5 });
    expect(t.d).toMatchObject({ fam: 'scale', course: 'keys', ctx: 'drill', src: 'midi', why: 'Wrong notes in bar 1', mean: 12.3, sd: 30.1, hAbs: 18.3, dur: 2900, octWrong: 2 });
    expect((t.d.rel as { early: number }).early).toBe(1);
    expect(drillDetailOf(drill({ itemId: 'piece:p1:0-3' }), m, [], { bpm: 60 })).toBeNull();
  });

  it('bounds its lists', () => {
    const many = Array.from({ length: 80 }, (_, i) => exp(60, i, 2, { hold: true }));
    const mm = metrics(many.map((e, i) => nr(e, pl(i % 2 ? 72 : 60, i * 1000, i * 1000 + 100))), { extras: Array.from({ length: 50 }, (_, i) => ({ pitch: 40, on: i, beat: i })) });
    const p = pitchDetail(mm);
    expect(p.wp!.length).toBe(MAX_WRONG);
    expect(p.octWrong).toBe(40);
    expect(p.ex!.length).toBe(MAX_EXTRA);
    expect(releaseDetail(drill(), mm, 60)!.worst!.length).toBe(MAX_RELEASE);
  });
});

describe('piece detail', () => {
  it('carries the chunk, bars, stage, tempo, accuracy, spread, asynchrony, hands, verdict, reason, duration', () => {
    const notes = [exp(60, 0), exp(64, 1)];
    const m = metrics([nr(notes[0], pl(60, 0, 950)), nr(notes[1], pl(64, 1000, 1900))], { src: 'midi', bpm: 59.6 });
    const t = pieceDetailOf({ pieceId: 'pc1', libId: 'bach-minuet-g', chunk: 'c2', from: 4, to: 7, stage: 'build', task: 'chunk', hand: 'R', tempo: 60, target: 92, flexible: false, res: { acc: 0.93, timingOk: true, stopped: false, errorBar: 5 }, clean: false, why: 'Bar 6: a note was missing', at: '2026-12-02T10:00:00.000Z' }, m, [pl(60, 0, 950), pl(64, 1000, 1900)], drill());
    expect(t).toMatchObject({ k: 'piece', id: 'pc1', verdict: 'not', tempo: 60, acc: 0.93 });
    expect(t.d).toMatchObject({ lib: 'bach-minuet-g', chunk: 'c2', bars: [4, 7], stage: 'build', task: 'chunk', hands: 'R', target: 92, played: 59.6, timingOk: true, stopped: false, errorBar: 5, sd: 30.1, hAbs: 18.3, hMean: 4, why: 'Bar 6: a note was missing', dur: 1900 });
    expect(pieceDetailOf({ pieceId: 'pc1', chunk: null, from: 0, to: 0, stage: 'probe', tempo: 40, target: 92, flexible: true, res: { acc: 1, timingOk: true }, clean: true, why: null }, m, []).d).toMatchObject({ hands: 'both', flex: true, stopped: false, errorBar: null });
  });
});

describe('sung detail', () => {
  it('cents are folded, the octave kept apart', () => {
    expect(centsOctave(60.2, 60)).toEqual({ c: 20, o: 0 });
    expect(centsOctave(47.7, 60)).toEqual({ c: -30, o: -1 });
    expect(centsOctave(72.45, 60)).toEqual({ c: 45, o: 1 });
  });

  it('per note: target, cents, octave, onset against the grid, verdict; the rule', () => {
    const ns = sungNotes([60, 64, 67], [{ midi: 60.1, start: 1.02 }, null, { midi: 55.4, start: 2.5 }], ['ok', 'missed', 'ok'], { onsets: [0, 0.75, 1.5], zero: 1 });
    expect(ns).toEqual([
      { t: 60, c: 10, o: 0, on: 20, v: 'ok' },
      { t: 64, c: null, o: 0, on: null, v: 'missed' },
      { t: 67, c: 40, o: -1, on: 0, v: 'ok' },
    ]);
    const t = sungDetailOf({ id: 'q1', rule: 'ear', form: 'seq', passCents: 65, lesson: 'sing-degrees', verdict: 'clean', acc: 0.8333, notes: ns, tuning: 10, inTime: [2, 3], extra: 1, why: 'In time: 2/3', at: '2026-12-02T10:00:00.000Z' });
    expect(t).toMatchObject({ k: 'sung', id: 'q1', verdict: 'clean', acc: 0.833, tempo: null });
    expect(t.d).toEqual({ rule: 'ear', form: 'seq', pass: 65, lesson: 'sing-degrees', notes: [[60, 10, 0, 20, 'ok'], [64, null, 0, null, 'missed'], [67, 40, -1, 0, 'ok']], tuning: 10, inTime: [2, 3], extra: 1, why: 'In time: 2/3' });
    const long = sungDetailOf({ id: 'q2', rule: 'voice', form: 'vocal', verdict: 'not', acc: 0.2, notes: Array.from({ length: 70 }, () => ({ t: 60, c: 5, o: 0, on: 0, v: 'ok' })) });
    expect((long.d.notes as unknown[]).length).toBe(MAX_SUNG_NOTES);
    expect(long.d.of).toBe(70);
  });

  it('the sequence grader hands back the sung note of each target', () => {
    const ear = sungRule('ear');
    const g = gradeSungSequence(sungSequence([60.2, 64, 66.6]), [60, 64, 67], ear.passCents, { ownTuning: true, octaveFree: true });
    expect(g.sung!.length).toBe(3);
    expect(g.sung!.every((s) => s !== null)).toBe(true);
    expect(Math.round((g.sung![0]!.midi - 60) * 100)).toBe(20);
    expect(g.sung![1]!.start).toBeGreaterThan(g.sung![0]!.start);
  });

  it('a lesson take reaches the sink (not a simulated one)', async () => {
    const got: TakeDetail[] = [];
    setDetailSink((t) => got.push(t));
    try {
      const lesson = makeLesson('sing-home-five', 5);
      const pitch = new ScriptedPitch([40, -45, 0]);
      const c = new LessonController(lesson, { audio: new FakeAudio(), tts: new FakeTTS(), stt: new ScriptedTranscriber([]), mic: new FakeMic(), pitch, clock: immediateClock, simulated: false }, { inputLang: 'en', outputLang: 'en', naming: 'letter', course: 'ear' }, 'voice');
      pitch.target = () => {
        const q = c.getView().question;
        return q.kind === 'sing' ? q.targetMidi : 60;
      };
      await c.start();
      for (let i = 0; i < 2000 && c.getView().stage !== 'complete'; i++) await new Promise((r) => setTimeout(r, 0));
      expect(got.length).toBe(3);
      expect(got[0]).toMatchObject({ k: 'sung', verdict: 'clean' });
      expect(got[0].d).toMatchObject({ rule: 'ear', form: 'note', pass: 65, lesson: lesson.id });
      expect((got[0].d.notes as unknown[][])[0][1]).toBe(40);
    } finally {
      setDetailSink(null);
    }
    emitDetail({ k: 'sung', id: 'x', at: 'y', verdict: null, tempo: null, acc: null, d: {} }); // no sink: nothing, no throw
  });
});

describe('size caps', () => {
  it('a detail stays under the cap: the longest list is halved, else only the scalars', () => {
    const big: TakeDetail = { k: 'drill', id: 'x'.repeat(300), at: 'a', verdict: 'not', tempo: 1, acc: 0, d: { why: 'w', wp: Array.from({ length: 2000 }, (_, i) => [i, 60, 72]), rel: { n: 1, worst: Array.from({ length: 900 }, () => [1, 2, 3, 4]) } } };
    const c = capDetail(big);
    expect(JSON.stringify(c.d).length).toBeLessThanOrEqual(DETAIL_MAX_CHARS);
    expect(c.d.cut).toBe(true);
    expect(c.d.why).toBe('w');
    expect(c.id.length).toBe(200);
    const small = capDetail({ ...big, d: { why: 'w' } });
    expect(small.d).toEqual({ why: 'w' });
  });
});

describe('the device queue', () => {
  const row = (id: string, at: string): TakeDetail => ({ k: 'drill', id, at, verdict: 'clean', tempo: 80, acc: 1, d: {} });
  it('no repeat key, 180 days at most, the oldest drop past the cap (pure)', () => {
    let q: TakeDetail[] = [];
    q = withQueued(q, row('a', '2026-01-01T00:00:00.000Z'));
    q = withQueued(q, row('b', '2026-12-01T00:00:00.000Z'));
    expect(q.map((x) => x.id)).toEqual(['b']); // 'a' is older than 180 days
    q = withQueued(q, row('b', '2026-12-01T00:00:00.000Z'));
    expect(q.length).toBe(1);
    for (let i = 0; i < 5; i++) q = withQueued(q, row(`c${i}`, `2026-12-02T00:00:0${i}.000Z`), 3);
    expect(q.map((x) => x.id)).toEqual(['c2', 'c3', 'c4']);
    expect(DETAIL_QUEUE_MAX).toBeGreaterThanOrEqual(1000);
  });
});

describe('the upload', () => {
  const at = (i: number) => new Date(Date.UTC(2026, 11, 2, 0, 0, i)).toISOString();
  const fake = (allowed: boolean | null, fail = false) => {
    const calls: ReturnType<typeof detailRow>[][] = [];
    const b: DetailBackend = {
      allowed: async () => allowed,
      insert: async (rows) => {
        if (fail) throw new Error('offline');
        calls.push(rows);
      },
    };
    return { b, calls };
  };
  afterEach(async () => {
    setDetailBackend(null);
    resetDetailUpload();
    await clearTraces();
  });

  it('sends in batches and empties the queue', async () => {
    await clearTraces();
    for (let i = 0; i < DETAIL_BATCH + 5; i++) await queueDetail({ k: 'drill', id: 'scale-c', at: at(i), verdict: 'clean', tempo: 80, acc: 1, d: { why: null } });
    const f = fake(true);
    setDetailBackend(f.b);
    expect(await syncTakeDetails()).toBe(DETAIL_BATCH + 5);
    expect(f.calls.map((c) => c.length)).toEqual([DETAIL_BATCH, 5]);
    expect(Object.keys(f.calls[0][0]).sort()).toEqual([...detailCols()].sort());
    expect(f.calls[0][0]).toMatchObject({ kind: 'drill', item_id: 'scale-c', verdict: 'clean', tempo: 80, acc: 1 });
    expect(await pendingDetails()).toEqual([]);
  });

  it('offline: the rows stay queued for the next round', async () => {
    await clearTraces();
    await queueDetail({ k: 'piece', id: 'pc1', at: at(1), verdict: 'not', tempo: 60, acc: 0.9, d: {} });
    setDetailBackend(fake(true, true).b);
    expect(await syncTakeDetails()).toBe(0);
    expect((await pendingDetails()).map(detailKey)).toEqual([`piece|pc1|${at(1)}`]);
    setDetailBackend(fake(null).b); // signed out / cannot tell: kept
    await syncTakeDetails();
    expect((await pendingDetails()).length).toBe(1);
  });

  it('a player who sends none: the queue is dropped (only while the upload is for calibration accounts)', async () => {
    await clearTraces();
    await queueDetail({ k: 'sung', id: 'q1', at: at(2), verdict: 'clean', tempo: null, acc: 1, d: {} });
    setDetailBackend(fake(false).b);
    await syncTakeDetails();
    expect(await pendingDetails()).toEqual([]);
    expect(TAKE_DETAIL_ALL_USERS).toBe(false);
  });
});

describe('server side', () => {
  const sql = readFileSync('supabase/migrations/20270107000000_toneturn_take_details.sql', 'utf8').replace(/\r\n/g, '\n');
  it('own rows only (RLS), no update, bounded detail, 180-day retention', () => {
    expect(sql).toMatch(/alter table public\.toneturn_take_details enable row level security;/);
    expect(sql).toMatch(/grant select, insert, delete on public\.toneturn_take_details to authenticated;/);
    expect(sql).not.toMatch(/grant [^;]*update[^;]*toneturn_take_details/);
    for (const op of ['select', 'insert', 'delete']) expect(sql).toMatch(new RegExp(`for ${op} to authenticated (using|with check) \\(\\(select auth\\.uid\\(\\)\\) = user_id\\)`));
    expect(sql).toMatch(/pg_column_size\(d\) < 8192/);
    expect(sql).toMatch(/interval '180 days'/);
    expect(sql).toMatch(/user_id\s+uuid not null references auth\.users \(id\) on delete cascade/);
  });
  it('the client writes the table’s columns, keyed as the primary key', () => {
    expect(sql).toMatch(/primary key \(user_id, kind, item_id, at\)/);
    for (const c of detailCols()) expect(sql).toMatch(new RegExp(`\\n  ${c}\\s`));
    expect(readFileSync('src/cloud/calibUpload.ts', 'utf8')).toContain("onConflict: 'user_id,kind,item_id,at', ignoreDuplicates: true");
  });
  it('account deletion and export cover it', () => {
    expect(readFileSync('supabase/functions/toneturn-account/index.ts', 'utf8')).toMatch(/\{ table: 'toneturn_take_details', cols: \['user_id'\] \}/);
  });
});
