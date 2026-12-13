// ONE piece coach for every instrument (owner 2026-12-02: "no double work"). The guard: the instrument adapters
// (piece/instrument.ts and the guitar files) import no coach logic, nothing re-implements the ladder / stages / judge,
// the piece screen takes every take through the one take path (piece/take.ts) — and the same take stream gives the
// same ladder decisions on piano (MIDI) and guitar (microphone, score-informed).

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';
import { libraryFor, LIBRARY_META } from '../src/content/classicalLibrary';
import { GUITAR_META } from '../src/content/guitarLibrary';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { Drill, PlayedNote, TakeMetrics } from '../src/engine/drills/types';
import type { GFrame } from '../src/engine/drills/guitarAnalyze';
import { noteAt, tuningById } from '../src/engine/fretboard';
import { metaErrors, rightsCheck, type LibraryMeta } from '../src/engine/library/schema';
import { initPlan } from '../src/engine/piece/coach';
import { guitarScoreNotes, onsetGroups } from '../src/engine/piece/guitarMic';
import { GUITAR, guitarParts, PIANO, PIECE_INSTRUMENTS, type PieceInstrument } from '../src/engine/piece/instrument';
import type { Piece } from '../src/engine/piece/score';
import { flowTask, initFlow, meet } from '../src/engine/piece/stages';
import { pieceTab } from '../src/engine/piece/tab';
import { pieceTake } from '../src/engine/piece/take';
import { chunkDrill } from '../src/engine/piece/toDrill';

const SRC = join(__dirname, '..', 'src');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((x) => (statSync(join(d, x)).isDirectory() ? walk(join(d, x)) : [join(d, x)]));
const ALL = walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f));
/** Each source file read once (the guard below searches every file for 12 names). */
const TEXT = new Map<string, string>();
const textOf = (f: string): string => {
  const hit = TEXT.get(f);
  if (hit !== undefined) return hit;
  const t = readFileSync(f, 'utf8');
  TEXT.set(f, t);
  return t;
};
const rel = (f: string) => f.slice(SRC.length + 1).replace(/\\/g, '/');

const piece = (): Piece => pdToPiece(pdPiece('minuet-g')!);
const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };

// ---------------------------------------------------------------- the guard: no second coach

describe('one coach: the adapters hold only instrument differences', () => {
  const COACH = /from '\.\/(coach|stages|judge|rubato|take|continue|excerpt)'|from '\.\.\/engine\/piece\/(coach|stages|judge|rubato|take)'/;
  const ADAPTER_FILES = ['engine/piece/instrument.ts', 'engine/piece/guitarMic.ts', 'engine/piece/tab.ts', 'ui/PieceTab.tsx'];

  it('the adapter files import no coach logic (only the take engine, the mic engines and the piece model)', () => {
    for (const f of ADAPTER_FILES) expect(read(f), f).not.toMatch(COACH);
  });

  it('every guitar file of the piece coach imports the adapter API only, never the coach', () => {
    const guitarPieceFiles = ALL.map(rel).filter((f) => /(^|\/)(piece\/.*guitar|.*guitar.*piece|.*piece.*guitar)/i.test(f));
    expect(guitarPieceFiles).toContain('engine/piece/guitarMic.ts');
    for (const f of guitarPieceFiles) expect(read(f), f).not.toMatch(COACH);
  });

  it('the ladder, the stages and the judge exist once (no second ladder / stages module)', () => {
    const ONE: Record<string, string> = {
      initPlan: 'engine/piece/coach.ts', recordRep: 'engine/piece/coach.ts', nextTask: 'engine/piece/coach.ts', startDay: 'engine/piece/coach.ts',
      recordFlowRep: 'engine/piece/stages.ts', recordPre: 'engine/piece/stages.ts', flowTask: 'engine/piece/stages.ts', recordMemory: 'engine/piece/stages.ts',
      judgeTake: 'engine/piece/judge.ts', timeTolerance: 'engine/piece/judge.ts', flexJudge: 'engine/piece/rubato.ts', pieceTake: 'engine/piece/take.ts',
    };
    for (const [fn, home] of Object.entries(ONE)) {
      const defs = ALL.filter((f) => new RegExp(`(function|const)\\s+${fn}\\b\\s*[(=<]`).test(textOf(f))).map(rel);
      expect(defs, fn).toEqual([home]);
    }
    // a piece "ladder" or "stages" module per instrument would be a fork
    expect(ALL.map(rel).filter((f) => /(guitar|piano).*(ladder|stages|coach)|(ladder|stages|coach).*(guitar|piano)/i.test(f) && f.startsWith('engine/piece/'))).toEqual([]);
  });

  it('the coach is instrument-blind: no instrument names in coach / stages / judge / rubato / take', () => {
    for (const f of ['coach', 'stages', 'judge', 'rubato', 'take']) expect(read(`engine/piece/${f}.ts`), f).not.toMatch(/'(guitar|piano)'/);
  });

  it('the piece screen takes every take through the one take path, the adapter decides the rest', () => {
    const ui = read('ui/Pieces.tsx');
    expect(ui).toMatch(/pieceTake\(/);
    for (const fn of ['judgeTake(', 'recordFlowRep(', 'recordMemory(', 'flexJudge(', 'scoreInformedNotes(', 'guitarScoreNotes(']) expect(ui, fn).not.toContain(fn);
    // no instrument branches in the screen beyond the adapter's own fields
    expect(ui).not.toMatch(/instrument === 'guitar'|isGuitarDrill/);
  });

  it('both adapters implement the same interface', () => {
    expect(Object.keys(PIECE_INSTRUMENTS).sort()).toEqual(['guitar', 'piano']);
    expect(Object.keys(GUITAR).sort()).toEqual(Object.keys(PIANO).sort());
    expect(GUITAR.beta).toBe(true);
    expect(PIANO.beta).toBe(false);
  });
});

// ---------------------------------------------------------------- the same take stream, both instruments

/** Microphone frames (10 ms) of a guitar playing the drill's notes exactly: a pluck per onset, YIN on the top note,
 *  the chroma of the sounding notes. */
function guitarFrames(drill: Drill, bpm: number, o: { skip?: Set<number>; wrong?: Map<number, number>; octaveSlip?: boolean; slur?: Set<number>; late?: number } = {}): GFrame[] {
  const groups = onsetGroups(drill, bpm);
  const end = (groups[groups.length - 1]?.t ?? 0) + 800;
  const frames: GFrame[] = [];
  for (let t = -300; t <= end; t += 10) {
    let gi = -1;
    for (let i = 0; i < groups.length; i++) if (!o.skip?.has(i) && groups[i].t + (o.late ?? 0) <= t) gi = i;
    if (gi < 0) {
      frames.push({ t, hz: null, conf: 0, rms: 0.002 });
      continue;
    }
    const g = groups[gi];
    const since = t - (g.t + (o.late ?? 0));
    const ps = o.wrong?.has(gi) ? [o.wrong.get(gi)!] : g.pitches;
    const top = Math.max(...ps) + (o.octaveSlip ? 12 : 0);
    const chroma = new Array<number>(12).fill(0);
    for (const p of ps) chroma[((p % 12) + 12) % 12] = 1;
    // a slurred note: no new pluck (the loudness keeps decaying from the previous one), only the pitch changes
    const pluck = o.slur?.has(gi) && gi > 0 ? since + (g.t - groups[gi - 1].t) : since;
    frames.push({ t, hz: 440 * 2 ** ((top - 69) / 12), conf: 0.95, rms: 0.003 + 0.08 * Math.exp(-pluck / 250), chroma });
  }
  return frames;
}

/** A MIDI take of the drill played exactly. */
const midiPlayed = (drill: Drill, bpm: number): PlayedNote[] => drill.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(drill, n.beat, bpm), off: expTimeMs(drill, n.beat + n.dur, bpm), vel: 70 }));

type Mode = 'midi' | 'mic';
/** Plays `n` takes through the one take path, each take clean except those in `bad` (a missed note in bar 1). */
function stream(inst: PieceInstrument, mode: Mode, n: number, bad: Set<number> = new Set(), noChal = false) {
  const p = inst.prepare(piece());
  let plan = initPlan(p, { target: 104 }, '2026-12-02');
  if (noChal) plan = { ...plan, noChal: true, bps: { ...plan.bps!, noChal: true } };
  let flow = meet(initFlow(p, plan, 'strict'));
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const ft = flowTask(plan, flow, p);
    const task = ft.task;
    if (!task) break;
    const bpm = ft.pre ? Math.max(30, Math.round(plan.target * 0.4)) : task.tempo;
    const hand = ft.pre === 'hands-R' ? 'R' : ft.pre === 'hands-L' ? 'L' : undefined;
    const drill = inst.drill(chunkDrill(p, 'x', task.from, task.to, bpm, hand ? { hand } : {}));
    let m: TakeMetrics;
    let played: PlayedNote[];
    let frames: GFrame[] | undefined;
    const miss = bad.has(i) ? new Set([0, 1, 2]) : undefined;
    if (mode === 'midi') {
      // the same missed notes the microphone take misses: every note of the first three onsets (SPEC-PRACTICE-LOOP P5 —
      // the loop sizes its reaction on how much of the passage was wrong, so "the same take" means the same notes)
      const onsets = [...new Set(drill.notes.map((x) => Math.round(x.beat * 48)))].sort((a, b) => a - b);
      played = midiPlayed(drill, bpm).filter((_, k) => !miss?.has(onsets.indexOf(Math.round(drill.notes[k].beat * 48))));
      m = { ...analyzeTake(drill, bpm, played, CAL), src: 'midi' };
    } else {
      frames = guitarFrames(drill, bpm, { skip: miss });
      played = [];
      // what the take engine itself reported (its generic guitar onsets) is replaced by the adapter's score reading
      m = { ...analyzeTake(drill, bpm, [], CAL, { mic: true }), src: 'mic' };
    }
    const r = pieceTake({ p, plan, flow, ft, drill, m, played, frames, cal: CAL, inst, src: mode, bpm, flexible: false, lang: 'en', now: new Date(Date.UTC(2026, 11, 2, 10, i)), day: '2026-12-02' });
    out.push(`${ft.stage}/${ft.pre ?? task.kind}/${task.from}-${task.to}@${task.tempo}:${r.clean ? 'clean' : 'miss'}:${r.events.map((e) => e.k).join(',')}`);
    plan = r.plan;
    flow = r.flow;
  }
  return out;
}

describe('the same judged takes give the same coach decisions on piano and guitar', () => {
  it('identical metrics (MIDI on both) → identical ladder decisions, take for take', () => {
    const bad = new Set([3, 7, 8]);
    // (SPEC-PRACTICE-LOOP P5: every plan is on the loop, whose challenge take is sized on the instrument's own speed scale
    //  — owner, per-instrument speed scales. With challenges off the decisions are identical take for take; with them on,
    //  the same takes, passages, verdicts and events, only the challenge's tempo follows the instrument.)
    expect(stream(GUITAR, 'midi', 30, bad, true)).toEqual(stream(PIANO, 'midi', 30, bad, true));
    const shape = (xs: string[]) => xs.map((x) => x.replace(/@\d+/, ''));
    expect(shape(stream(GUITAR, 'midi', 30, bad))).toEqual(shape(stream(PIANO, 'midi', 30, bad)));
  });

  it('a guitar heard by the microphone (score-informed) decides like a piano on MIDI', () => {
    const bad = new Set([4, 9]);
    const piano = stream(PIANO, 'midi', 24, bad);
    const guitar = stream(GUITAR, 'mic', 24, bad);
    expect(guitar).toEqual(piano);
    // the stream really went through the stages and up the ladder
    expect(piano.some((x) => x.startsWith('probe/'))).toBe(true);
    expect(piano.some((x) => x.includes('stepUp'))).toBe(true);
    expect(piano.some((x) => x.includes(':miss:'))).toBe(true);
  });
});

// ---------------------------------------------------------------- the guitar's microphone grading

describe('guitar by microphone, guided by the score', () => {
  const p = GUITAR.prepare(piece());
  const bpm = 72;
  const drill = GUITAR.drill(chunkDrill(p, 'g', 0, 3, bpm));
  const judge = (frames: GFrame[]) => analyzeTake(drill, bpm, guitarScoreNotes(drill, bpm, frames), CAL, { mic: true });

  it('every written note, in time → all notes found, timing inside the frame grid', () => {
    const m = judge(guitarFrames(drill, bpm));
    expect(m.accuracy).toBe(1);
    expect(m.timingSD ?? 0).toBeLessThan(10);
  });

  it('an onset not played → its notes missed (two-voice onsets: both)', () => {
    const groups = onsetGroups(drill, bpm);
    const two = groups.findIndex((g) => g.pitches.length === 2);
    expect(two).toBeGreaterThanOrEqual(0);
    const m = judge(guitarFrames(drill, bpm, { skip: new Set([two]) }));
    expect(m.missing).toBe(2);
    expect(m.accuracy).toBeLessThan(1);
  });

  it('a wrong fret on a single note is reported as the pitch played', () => {
    const groups = onsetGroups(drill, bpm);
    const one = groups.findIndex((g, i) => i > 0 && g.pitches.length === 1);
    const m = judge(guitarFrames(drill, bpm, { wrong: new Map([[one, groups[one].pitches[0] + 1]]) }));
    expect(m.perNote.filter((r) => !r.ok).length).toBe(1);
    expect((m.extras ?? []).some((e) => e.pitch === groups[one].pitches[0] + 1)).toBe(true);
  });

  it("YIN's octave slip on a low string is not the player's error", () => {
    expect(judge(guitarFrames(drill, bpm, { octaveSlip: true })).accuracy).toBe(1);
  });

  it('a slurred note (no new pluck) is found by its pitch arriving', () => {
    const groups = onsetGroups(drill, bpm);
    const singles = groups.map((g, i) => (i > 0 && g.pitches.length === 1 && groups[i - 1].pitches.every((x) => x !== g.pitches[0]) ? i : -1)).filter((i) => i > 0);
    const m = judge(guitarFrames(drill, bpm, { slur: new Set([singles[0]]) }));
    expect(m.accuracy).toBe(1);
  });

  it('a late take is late (the time comes from the attack, not the written grid)', () => {
    // 40 ms late: inside the search window even for the written-out turn (16th triplets at ♩ = 72)
    // 2026-12-13 (cce7ec9bd, owner's G♭ session): a take late by the same amount from its first note is a steady offset
    // (a sound delay), graded with it removed and carried as `steadyOffset`; the raw lateness is timingMean + its ms.
    const m = judge(guitarFrames(drill, bpm, { late: 40 }));
    expect(m.accuracy).toBe(1);
    expect(m.steadyOffset?.ms ?? 0).toBeGreaterThan(25);
    expect((m.timingMean ?? 0) + (m.steadyOffset?.ms ?? 0)).toBeGreaterThan(25);
  });

  it('the adapter keeps a MIDI guitar take as played, and the input / "not measured" flags of a mic take', () => {
    const m = { ...analyzeTake(drill, bpm, midiPlayed(drill, bpm), CAL), src: 'midi' as const };
    expect(GUITAR.grade(drill, bpm, m, [], undefined, CAL).m).toBe(m);
    const mic = { ...analyzeTake(drill, bpm, [], CAL, { mic: true }), src: 'mic' as const, latUncal: true };
    const g = GUITAR.grade(drill, bpm, mic, [], guitarFrames(drill, bpm), CAL).m;
    expect(g.accuracy).toBe(1);
    expect(g.src).toBe('mic');
    expect(g.latUncal).toBe(true);
  });

  it('the music layer never blocks a guitar take; on piano it is graded on MIDI only', () => {
    expect(GUITAR.musicGraded('mic')).toBe(false);
    expect(GUITAR.musicGraded('midi')).toBe(false);
    expect(PIANO.musicGraded('midi')).toBe(true);
    expect(PIANO.musicGraded('mic')).toBe(false);
  });
});

// ---------------------------------------------------------------- notation and metadata

describe('guitar notation and parts', () => {
  it('voice 2 is the bass part, voice 1 the melody; a piece on two staves keeps its hands', () => {
    const one: Piece = { title: 't', bars: [{ number: '1', start: 0, beats: 4, sig: [4, 4] }], fifths: 0, source: 'musicxml', notes: [
      { midi: 64, start: 0, dur: 1, bar: 0, hand: 'R', voice: 1 },
      { midi: 45, start: 0, dur: 2, bar: 0, hand: 'R', voice: 2 },
    ] };
    expect(guitarParts(one).notes.map((n) => n.hand)).toEqual(['R', 'L']);
    expect(guitarParts(piece()).notes).toEqual(piece().notes);
    // a MIDI line: the lowest note of a two-note onset is the bass
    const flat: Piece = { ...one, source: 'midi', notes: one.notes.map(({ voice: _v, ...n }) => n) };
    expect(guitarParts(flat).notes.map((n) => n.hand)).toEqual(['R', 'L']);
    // one staff: the parser's middle-C split is redone from the voices (a melody note below C4 stays in the melody)
    const split: Piece = { ...one, oneStaff: true, notes: [
      { midi: 57, start: 0, dur: 1, bar: 0, hand: 'L', voice: 1 },
      { midi: 45, start: 0, dur: 2, bar: 0, hand: 'L', voice: 2 },
      { midi: 64, start: 1, dur: 1, bar: 0, hand: 'R', voice: 1 },
    ] };
    const parts = guitarParts(split);
    expect(parts.notes.map((n) => n.hand)).toEqual(['R', 'L', 'R']);
    expect(parts.oneStaff).toBeUndefined();
    expect(guitarParts(parts)).toBe(parts);
  });

  it('the score is drawn on one treble staff an octave above the sound, note for note (marks keep their index)', () => {
    const p = piece();
    const v = GUITAR.view(p);
    expect(v.notes.length).toBe(p.notes.length);
    v.notes.forEach((n, i) => {
      expect(n.midi).toBe(p.notes[i].midi + 12);
      expect(n.hand).toBe('R');
      expect(n.voice).toBe(p.notes[i].hand === 'L' ? 2 : 1);
    });
    expect(GUITAR.notation).toEqual({ written: 12, octaveClef: true, tab: true });
    expect(PIANO.view(p)).toBe(p);
  });

  it('the tab places every note where it sounds, on six strings, in reach', () => {
    const p = piece();
    const tu = tuningById('standard');
    const bars = pieceTab(p, 0, 3);
    const cols = bars.flatMap((b) => b.cols);
    expect(cols.length).toBeGreaterThan(8);
    for (const c of cols)
      for (const x of c.pos)
        if (x.fret !== 'x') {
          expect(x.str).toBeGreaterThanOrEqual(1);
          expect(x.str).toBeLessThanOrEqual(6);
          expect(x.fret).toBeLessThanOrEqual(19);
        }
    const playable = p.notes.filter((n) => n.bar <= 3 && n.midi >= 40);
    const placed = cols.flatMap((c) => c.pos.filter((x) => x.fret !== 'x').map((x) => noteAt(tu, x.str, x.fret as number)));
    for (const n of playable) expect(placed).toContain(n.midi);
  });
});

describe('the guitar library: same rights rule (the pieces themselves: tests/guitarLibrary.test.ts)', () => {
  it('lists exactly the guitar records that pass the rights rule and the schema, and none is dropped', () => {
    expect(libraryFor('guitar').length).toBeGreaterThan(0);
    expect(libraryFor('guitar').length).toBe(GUITAR_META.length);
    expect(libraryFor('guitar')).toEqual(GUITAR_META.filter((m) => rightsCheck(m).ok && metaErrors(m).length === 0));
    expect(libraryFor('piano').length).toBeGreaterThan(0);
    expect(libraryFor('piano').every((x) => x.instrument === 'piano')).toBe(true);
    for (const m of LIBRARY_META.filter((x) => x.instrument === 'guitar')) expect(rightsCheck(m).errors, m.id).toEqual([]);
  });

  it('a guitar étude needs no keys technique family; the rights rule still bites (US law: a 1931 publication, a share-alike licence)', () => {
    const base: LibraryMeta = { id: 'carcassi-60-01', type: 'etude', instrument: 'guitar', composer: { en: 'Matteo Carcassi', he: 'מתאו קרקאסי' }, composerKey: 'Carcassi', title: { en: 'Study No. 1', he: 'אטיוד מס׳ 1' }, catalogue: 'Op. 60 No. 1', level: 3, published: 1851, publishedBasis: 'test', composerDied: 1853, sourceUrl: 'https://www.mutopiaproject.org/x.ly', sourceEdition: 'test', licence: 'Public Domain', technique: ['scales', 'slurs'], essential: true, qa: 'unchecked', timing: 'strict', period: 'romantic', style: 'classical', notes: { kind: 'score', file: 'x.musicxml' } };
    expect(metaErrors(base)).toEqual([]);
    expect(rightsCheck({ ...base, composerDied: 1959, published: 1929 }, 2026).ok).toBe(true); // Villa-Lobos, published 1929: free in the US (owner 2026-12-09)
    expect(rightsCheck({ ...base, composerDied: 1959, published: 1931 }, 2026).ok).toBe(false);
    expect(rightsCheck({ ...base, licence: 'Creative Commons Attribution-ShareAlike 3.0' }).ok).toBe(false);
  });
});
