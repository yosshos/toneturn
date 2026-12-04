// SPEC-VOICE-2 §4.5.6 / §8 V2-ROW-1: the detail rows of the voice course's timed takes (VoiceTimed) — time: one row a
// take; song: a row per phrase and a summary; scat: a row per chorus — every row under DETAIL_MAX_CHARS, even at the
// largest sizes. Also the Voice-trainer row: signed octave, `on` against the grid, `db` / `h` after the old positions.
import { describe, expect, it } from 'vitest';
import { centsOctave, DETAIL_MAX_CHARS, keyPc, sungDetailOf } from '../src/engine/takeDetail';
import { noteDbHold, scatDetailRows, songDetailRows, timeDetailRows } from '../src/engine/voiceDetail';
import { DEFAULT_RANGE, type VocalItem } from '../src/engine/vocal';
import { songPlan, voiceSong, type SongGrade } from '../src/engine/voiceSongs';
import { vocalLevelByRef } from '../src/engine/voiceFamilies';
import { sessionEarItem } from '../src/engine/voiceEar';
import type { SungFrame } from '../src/engine/sing';

const common = { verdict: 'clean', acc: 0.8, m: { onset: 12.345, spread: 30 }, key: 7, agc: false, loop: null };
const size = (d: unknown) => JSON.stringify(d).length;

describe('V2-ROW-1: VoiceTimed rows', () => {
  it('time: one row a take, every onset with t = null and `on` against the grid', () => {
    const item = vocalLevelByRef(1101)!.items[0];
    const beat = 60 / item.time!.bpm;
    const onsets = item.time!.hits.map((h, k) => h * beat + (k % 2 ? 0.03 : -0.02));
    const rows = timeDetailRows(item, [...onsets, 99], null, common);
    expect(rows).toHaveLength(1);
    const r = rows[0];
    expect(r.d.form).toBe('time');
    const notes = r.d.notes as unknown[][];
    expect(notes).toHaveLength(Math.min(48, onsets.length + 1));
    expect(notes[0][0]).toBeNull();
    expect(notes[0][3]).toBe(-20);
    expect(notes[1][3]).toBe(30);
    expect(r.d.m).toEqual({ onset: 12.3, spread: 30 });
    expect(r.d.agc).toBe(false);
    expect(size(r.d)).toBeLessThan(DETAIL_MAX_CHARS);
    // the most onsets a take can have still fits
    const many = timeDetailRows(item, Array.from({ length: 400 }, (_, k) => k * 0.11), null, common);
    expect(many).toHaveLength(1);
    expect(size(many[0].d)).toBeLessThan(DETAIL_MAX_CHARS);
  });

  it('song: a row per phrase (`<id>#p<i>`) and one summary row, each under the cap', () => {
    const song = voiceSong('twinkle')!;
    const plan = songPlan(song, DEFAULT_RANGE);
    const item = { id: 'vf1303-1', level: 1303, kind: 'song', seconds: 30, reference: 'before', song: { id: 'twinkle', band: true, rhythm: true, need: 0.75 }, difficulty: 1100 } as VocalItem;
    const from = 0;
    const to = plan.bars - 1;
    const sel = plan.notes.filter((n) => n.bar >= from && n.bar <= to);
    const grade: SongGrade = {
      phrases: plan.phrases.map((ph) => ({ i: ph.i, pitch: 0.9, time: 0.8, breath: 1, score: 0.85, sung: ph.notes.length, notes: ph.notes.length })),
      score: 0.85,
      mean: 0.85,
      weakest: 0,
      feel: null,
      drift: null as unknown as SongGrade['drift'],
      chorusDb: null,
      notePitch: sel.map((_, k) => (k % 3 ? 0.9 : null)),
    };
    const rows = songDetailRows(item, grade, plan, from, to, common);
    expect(rows).toHaveLength(plan.phrases.length + 1);
    plan.phrases.forEach((ph, k) => expect(rows[k].id).toBe(`vf1303-1#p${ph.i}`));
    expect(rows[rows.length - 1].id).toBe('vf1303-1');
    // a phrase's written note count is `written`; `of` keeps its meaning (truncated from N notes) (review fix 4)
    for (const r of rows.slice(0, -1)) {
      expect(r.d.written).toBe(plan.phrases.find((p) => r.id.endsWith(`#p${p.i}`))!.notes.length);
      expect(r.d.of).toBeUndefined();
    }
    for (const r of rows) {
      expect(r.d.form).toBe('song');
      expect(size(r.d)).toBeLessThan(DETAIL_MAX_CHARS);
    }
  });

  it('scat: a row per chorus with the chord-tone counts of its mode', () => {
    const item = { id: 'vf1502-1', level: 1502, kind: 'scat', seconds: 30, reference: 'before', scat: { mode: 'guide', chart: 'Dm7 | G7 | Cmaj7 | Cmaj7', style: 'swing', bpm: 96, loops: 2 }, difficulty: 1400 } as VocalItem;
    const rows = scatDetailRows(item, [{ slots: ['ok', 'off', null, 'ok'] }, { slots: ['ok', 'ok', 'ok', 'ok'] }], common);
    expect(rows).toHaveLength(2);
    expect(rows[0].d).toMatchObject({ form: 'scat', mode: 'guide', chorus: 0, ok: 2, off: 1, none: 1 });
    expect(rows[1].id).toBe('vf1502-1#c1');
    const land = scatDetailRows({ ...item, scat: { ...item.scat!, mode: 'landing', loops: 1 } }, [{ report: { notes: 12, strongChordTones: 0.75, endsOnChordTone: true, rhythmicVariety: 2, rangeSemis: 9, chromaticApproaches: 0.2, score: 0.8, tips: [] } }], common);
    expect(land).toHaveLength(1);
    expect(land[0].id).toBe('vf1502-1');
    expect(land[0].d).toMatchObject({ noteCount: 12, strong: 0.75, ends: true });
    // `notes` stays the rows' note array (review fix 3): the chord-tone count has its own field
    for (const r of [...rows, ...land]) expect(Array.isArray(r.d.notes)).toBe(true);
    for (const r of [...rows, ...land]) expect(size(r.d)).toBeLessThan(DETAIL_MAX_CHARS);
  });
});

describe('review fixes 5 and 6: row version and each item its own window', () => {
  it('Voice rows carry rv 2 (`on` against the grid, signed `o`); Ear rows do not', () => {
    const item = vocalLevelByRef(1101)!.items[0];
    expect(timeDetailRows(item, [0, 1], null, common)[0].d.rv).toBe(2);
    expect(sungDetailOf({ id: 'x', rule: 'voice', form: 'vocal', verdict: 'clean', acc: 1, notes: [] }).d.rv).toBe(2);
    expect(sungDetailOf({ id: 'x', rule: 'ear', form: 'seq', verdict: 'clean', acc: 1, notes: [] }).d.rv).toBeUndefined();
    expect(sungDetailOf({ id: 'x', rule: 'voice', form: 'time', verdict: 'clean', acc: 1, notes: [], focus: 'late-entry' }).d.focus).toBe('late-entry');
  });
  it('an onset is matched with the window its item is graded with (old items: their own, not the ST one)', () => {
    const items = [1101, 1102, 1103, 1104, 1105, 1106, 1107, 1108, 1109, 1110, 1111, 1112, 1113].flatMap((r) => vocalLevelByRef(r)!.items);
    const it0 = items.find((it) => { const b = 60 / it.time!.bpm; return Math.min(0.25, b * 0.4) > Math.max(0.12, b / 3) + 0.02; })!;
    expect(it0).toBeDefined();
    const beat = 60 / it0.time!.bpm;
    const off = Math.min(0.25, beat * 0.4) - 0.01; // inside the item's own window, outside ST's
    const r = timeDetailRows(it0, [it0.time!.hits[0] * beat + off], null, common)[0];
    expect((r.d.notes as unknown[][])[0][4]).toBe('ok');
  });
});

describe('§4.5.6 Voice-trainer row fields', () => {
  it('`o` is signed (an octave below is −1), and `db` / `h` sit after the five old positions', () => {
    expect(centsOctave(48.1, 60).o).toBe(-1);
    expect(centsOctave(72, 60).o).toBe(1);
    const r = sungDetailOf({ id: 'x', rule: 'voice', form: 'vocal', verdict: 'clean', acc: 1, notes: [{ t: 60, c: 5, o: -1, on: 40, v: 'ok', db: -2.04, h: 0.876 }] });
    expect((r.d.notes as unknown[][])[0]).toEqual([60, 5, -1, 40, 'ok', -2, 0.88]);
    // rows without them keep the five positions
    const old = sungDetailOf({ id: 'x', rule: 'voice', form: 'vocal', verdict: 'clean', acc: 1, notes: [{ t: 60, c: 5, o: 0, on: null, v: 'ok' }] });
    expect((old.d.notes as unknown[][])[0]).toHaveLength(5);
  });

  it('noteDbHold: the level against the take median and the held share; blanked frames are unknown', () => {
    const frames: SungFrame[] = [];
    for (let t = 0; t < 2; t += 0.02) frames.push({ t, hz: t < 1 ? 262 : t < 1.5 ? 294 : null, confidence: t < 1.5 ? 0.95 : 0, rms: t < 1 ? 0.1 : 0.05 });
    frames[10] = { ...frames[10], hz: null, confidence: 0, blanked: true };
    const [a, b, c] = noteDbHold(frames, [[0, 1], [1, 2], null]);
    expect(a.h).toBe(1); // the blanked frame neither voiced nor a gap
    expect(b.h).toBeCloseTo(0.5, 1);
    expect(a.db!).toBeGreaterThan(b.db!);
    expect(c).toEqual({ db: null, h: null });
  });
});

describe('review round 2: an attack under a click blank has no timing in the row', () => {
  it('a hidden onset is counted (`ok`) with `on` null, and the row says how many were timed', () => {
    const item = vocalLevelByRef(2416)!.items[0];
    const beat = 60 / item.time!.bpm;
    const on = item.time!.hits.slice(0, 4).map((h) => h * beat + 0.01);
    const rows = timeDetailRows(item, on, { n: 4, timed: 2, expected: 16, offsets: [], meanMs: 10, sdMs: 0, absMs: 10, extra: 0 }, common, [false, true, false, true]);
    const notes = rows[0].d.notes as unknown[][];
    expect(notes.map((x) => x[3])).toEqual([10, null, 10, null]);
    expect(notes.map((x) => x[4])).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(rows[0].d.timed).toBe(2);
  });
});

describe('review round 2: the take seed in the rows (§4.5.6)', () => {
  it('a drawn copy carries its seed, and the seed draws the same copy again; an undrawn item has none', () => {
    for (const ref of [2412, 2421, 2422, 2423, 1901]) {
      const it0 = vocalLevelByRef(ref)!.items[0];
      const a = sessionEarItem(it0, 987654321);
      expect(a.seed, String(ref)).toBe(987654321);
      expect(sessionEarItem(it0, a.seed!)).toEqual(a);
    }
    const plain = vocalLevelByRef(1101)!.items[0];
    expect(sessionEarItem(plain, 5).seed).toBeUndefined();
  });
  it('the rows write it: a time row and a vocal row', () => {
    const it2412 = sessionEarItem(vocalLevelByRef(2412)!.items[0], 42);
    expect(timeDetailRows(it2412, [4, 5], null, { ...common, seed: it2412.seed })[0].d.seed).toBe(42);
    expect(sungDetailOf({ id: 'x', rule: 'voice', form: 'vocal', verdict: 'clean', acc: 1, notes: [], seed: 7 }).d.seed).toBe(7);
  });
});

describe('review round 2 nits: reserved keys win, one meaning of `key`', () => {
  it('a form field in `more` never overrides a reserved key', () => {
    const r = sungDetailOf({ id: 'x', rule: 'voice', form: 'time', verdict: 'clean', acc: 1, notes: [], seed: 3, more: { rv: 9, form: 'song', notes: 'no', seed: 1, hits: 4 } });
    expect(r.d).toMatchObject({ rv: 2, form: 'time', seed: 3, hits: 4 });
    expect(Array.isArray(r.d.notes)).toBe(true);
  });
  it('`key` is the tonic pitch class in every row kind', () => {
    expect(keyPc(60)).toBe(0);
    expect(keyPc(67)).toBe(7);
    expect(keyPc(-1)).toBe(11);
    expect(keyPc(7)).toBe(7);
  });
});
