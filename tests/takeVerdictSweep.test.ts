// SPEC-TAKE-VERDICT v1.0 (owner 2026-12-23): one error count and one clean bar for every module.
// The sweep of §6.1: the same take with the same faults, graded by every module, at 12, 20, 57, 114 and 232 notes. The
// accuracy (1 - errors / written notes) and the verdict (95 % clean, 90 % almost) are the same everywhere; the ONLY
// differences are the ones named in EXCEPTIONS below, each with its reason (the spec's §5, and what an input cannot hear).
import { describe, expect, it } from 'vitest';
import { analyzeTake, sightVerdict } from '../src/engine/drills/analyze';
import { analyzeFree } from '../src/engine/drills/rubato';
import type { Drill, ExpNote, PlayedNote, TakeMetrics } from '../src/engine/drills/types';
import { repVerdict } from '../src/engine/piece/coach';
import { PIANO } from '../src/engine/piece/instrument';
import { initPlan } from '../src/engine/piece/coach';
import { flowTask, initFlow } from '../src/engine/piece/stages';
import { pieceTake } from '../src/engine/piece/take';
import type { Piece } from '../src/engine/piece/score';
import { comparePhrase, heardOfPlayed } from '../src/engine/transcribe';
import { phraseOfDrill } from '../src/engine/drills/phraseGrade';

const BPM = 80;
const BEAT = 60000 / BPM;
export const LENGTHS = [12, 20, 57, 114, 232];

// ---------------------------------------------------------------- the take

/** A single line of even eighths up and down two octaves of C major. */
const SCALE = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
export const lineNotes = (n: number): ExpNote[] => Array.from({ length: n }, (_, i) => {
  const span = 2 * (SCALE.length - 1);
  const k = i % span;
  return { beat: i * 0.5, dur: 0.5, pitch: SCALE[k < SCALE.length ? k : span - k], hand: 'R' as const };
});
export const drillOf = (notes: ExpNote[], over: Partial<Drill> = {}): Drill => ({
  itemId: 'k-scale-1', title: { en: 't', he: 't' }, tip: { en: '', he: '' }, startBpm: BPM, targetBpm: BPM, bpm: BPM,
  spec: { itemId: 'k-scale-1', family: 'k-scale', key: 0, hands: 'R' }, notes, beats: Math.ceil(Math.max(...notes.map((n) => n.beat + n.dur))), meter: 4, goal: { hands: false, evenness: true }, ...over,
} as unknown as Drill);
export const perfect = (ns: readonly ExpNote[]): PlayedNote[] => ns.map((n) => ({ pitch: n.pitch, on: n.beat * BEAT, off: n.beat * BEAT + n.dur * BEAT * 0.95, vel: 70 }));

export type Fault = 'left out' | 'another key' | 'added' | 'soft brush' | '0.4 beat late' | '0.6 beat late' | 'corrected at once';
export const FAULTS: Fault[] = ['left out', 'another key', 'added', 'soft brush', '0.4 beat late', '0.6 beat late', 'corrected at once'];
const ERRORS: Record<Fault, number> = { 'left out': 1, 'another key': 1, added: 1, 'soft brush': 0, '0.4 beat late': 1, '0.6 beat late': 1, 'corrected at once': 1 };

/** The take with `times` faults of one kind, spread over the line (never its ends). */
export function faulty(ns: readonly ExpNote[], fault: Fault, times = 1): PlayedNote[] {
  const at = new Set(Array.from({ length: times }, (_, k) => Math.floor(((k + 1) * ns.length) / (times + 1))));
  return perfect(ns).flatMap((p, i): PlayedNote[] => {
    if (!at.has(i)) return [p];
    const late = (b: number): PlayedNote => ({ ...p, on: p.on + b * BEAT, off: p.off! + b * BEAT });
    switch (fault) {
      case 'left out': return [];
      case 'another key': return [{ ...p, pitch: p.pitch + 1 }];
      case 'added': return [p, { ...p, pitch: p.pitch + 6, on: p.on + 40, off: p.on + 200 }];
      case 'soft brush': return [p, { ...p, pitch: p.pitch + 1, vel: 12, off: p.on + 60 }];
      case '0.4 beat late': return [late(0.4)];
      case '0.6 beat late': return [late(0.6)];
      case 'corrected at once': return [{ ...p, pitch: p.pitch + 1, off: p.on + 100 }, { ...p, on: p.on + 120 }];
    }
  });
}

// ---------------------------------------------------------------- the modules

type Graded = { acc: number; verdict: TakeMetrics['verdict'] };
const of = (m: Pick<TakeMetrics, 'accuracy' | 'verdict'>): Graded => ({ acc: m.accuracy, verdict: m.verdict });
const asPiece = (ns: readonly ExpNote[]): Piece => {
  const beats = Math.max(4, Math.ceil(Math.max(...ns.map((n) => n.beat + n.dur)) / 4) * 4);
  return { title: 't', composer: '', fifths: 0, minor: false, meter: 4, bpm: BPM, bars: Array.from({ length: beats / 4 }, (_, i) => ({ number: i + 1, start: i * 4, beats: 4 })), notes: ns.map((n) => ({ midi: n.pitch, start: n.beat, dur: n.dur, hand: n.hand })) } as unknown as Piece;
};
const piece = (flexible: boolean) => (ns: ExpNote[], played: PlayedNote[]): Graded => {
  const p = asPiece(ns);
  const plan = initPlan(p, { target: BPM }, '2026-12-23');
  const drill = drillOf(ns, { itemId: 'piece:t' });
  const flow = initFlow(p, plan, flexible ? 'flexible' : 'strict');
  const task = { ...flowTask(plan, flow, p), pre: undefined, memory: undefined, task: { chunk: plan.chunks[0].id, kind: 'chunk', from: 0, to: p.bars.length - 1, tempo: BPM } } as unknown as Parameters<typeof pieceTake>[0]['ft'];
  const cal = { latencyMs: 0, velMin: 20, velMax: 110 };
  const out = pieceTake({ p, plan, flow, ft: task, drill, m: { ...analyzeTake(drill, BPM, played, cal), src: 'midi' }, played, cal, inst: PIANO, src: 'midi', bpm: BPM, flexible, lang: 'en', now: new Date('2026-12-23T10:00:00Z'), day: '2026-12-23' });
  return { acc: out.res.acc, verdict: repVerdict(out.res) };
};
const spec = (family: string, over: Record<string, unknown> = {}) => ({ itemId: `${family}-1`, spec: { itemId: `${family}-1`, family, key: 0, hands: 'R', ...over } }) as unknown as Partial<Drill>;

export const MODULES: Record<string, (ns: ExpNote[], played: PlayedNote[]) => Graded> = {
  // the shared grader as each family of steps reaches it (the key session, by topic, the workout, a level test and a round
  // all read this one TakeMetrics.verdict: the guard below)
  'a scale (drills, By key, workout, level test, round)': (ns, pl) => of(analyzeTake(drillOf(ns), BPM, pl)),
  'a lick (Licks, Encore)': (ns, pl) => of(analyzeTake(drillOf(ns, { ...spec('k-lick'), goal: { hands: false, evenness: false } }), BPM, pl)),
  'a Barry Harris line': (ns, pl) => of(analyzeTake(drillOf(ns.map((n) => ({ ...n, chordTone: true })), { ...spec('harris'), goal: { hands: false, evenness: false, chordTonesOnBeats: true } }), BPM, pl)),
  'by ear (an echo)': (ns, pl) => of(analyzeTake(drillOf(ns, spec('k-ear')), BPM, pl)),
  'by ear (a phrase)': (ns, pl) => { const d = drillOf(ns, { ...spec('k-phrase'), phrase: { at: 0 } as Drill['phrase'] }); return of(analyzeTake(d, BPM, pl)); },
  'by ear (the transcription coach)': (ns, pl) => { const r = comparePhrase(phraseOfDrill(drillOf(ns), BPM), heardOfPlayed(pl), BPM); return { acc: r.errors.share, verdict: r.verdict }; },
  'free time (the untimed stage)': (ns, pl) => of(analyzeFree(drillOf(ns), pl)),
  'a piece, strict time': piece(false),
  'a piece, free time': piece(true),
  'reading at sight': (ns, pl) => { const m = analyzeTake(drillOf(ns, spec('k-read')), BPM, pl); return { acc: m.accuracy, verdict: sightVerdict(m) }; },
};

/** §5 and the inputs: every difference between modules, with its reason. Nothing else may differ. */
const EXCEPTIONS: { module: string; why: string; clean?: number; almost?: number; free?: Fault[] }[] = [
  { module: 'reading at sight', clean: 0.85, almost: 0.7, why: 'SPEC §5: the notes are seen for the first time and going on matters more (owner)' },
  { module: 'free time (the untimed stage)', free: ['0.4 beat late'], why: 'no clock: a note can only be out of order, never late' },
];

const ruleOf = (module: string) => ({ clean: 0.95, almost: 0.9, free: [] as Fault[], ...EXCEPTIONS.find((e) => e.module === module) });
export const expected = (module: string, n: number, errors: number): Graded => {
  const r = ruleOf(module);
  const acc = 1 - errors / n;
  const v = acc >= r.clean - 1e-9 ? 'clean' : acc >= r.almost - 1e-9 ? 'almost' : 'not';
  // owner 2026-12-23: ONE error in fewer than 20 written notes is almost, never not (the bar of every take; reading at sight keeps its own)
  return { acc, verdict: v === 'not' && errors === 1 && n < 20 && r.clean === 0.95 ? 'almost' : v };
};

describe('SPEC-TAKE-VERDICT §6.1: one table of faults, every module, five lengths', () => {
  for (const [name, grade] of Object.entries(MODULES)) {
    it(`${name}: every fault counts the same and the bar is the same`, () => {
      const bad: string[] = [];
      const check = (n: number, label: string, errors: number, played: PlayedNote[]) => {
        const g = grade(lineNotes(n), played);
        const w = expected(name, n, errors);
        if (Math.abs(g.acc - w.acc) > 0.002 || g.verdict !== w.verdict) bad.push(`${n} notes, ${label}: ${(g.acc * 100).toFixed(1)} % ${g.verdict}, the rule says ${(w.acc * 100).toFixed(1)} % ${w.verdict}`);
      };
      for (const n of LENGTHS) {
        check(n, 'no fault', 0, perfect(lineNotes(n)));
        for (const f of FAULTS) for (const k of [1, 2, 3]) check(n, `${k} x ${f}`, ruleOf(name).free!.includes(f) ? 0 : ERRORS[f] * k, faulty(lineNotes(n), f, k));
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });
  }

  it('every exception is one of the spec (§5) and names a module of the table', () => {
    for (const e of EXCEPTIONS) expect(Object.keys(MODULES), e.module).toContain(e.module);
    expect(EXCEPTIONS.filter((e) => e.clean !== undefined).map((e) => e.module)).toEqual(['reading at sight']);
  });
});

describe('§6.1 the chord case: chords are counted note by note', () => {
  /** `k` four-note chords, one a bar half; C E G B moving by step. */
  const chords = (k: number): Drill => {
    const notes: ExpNote[] = [];
    const chordSets: NonNullable<Drill['goal']['chordSets']> = [];
    for (let c = 0; c < k; c++) {
      const up = [0, 2, 4, 5, 7, 5, 4, 2][c % 8];
      const ps = [48, 52, 55, 59].map((p) => p + up);
      ps.forEach((p) => notes.push({ beat: c * 2, dur: 2, pitch: p, hand: 'R', chordId: c }));
      chordSets.push({ chordId: c, required: ps.map((p) => p % 12), allowed: ps.map((p) => p % 12) });
    }
    return drillOf(notes, { ...spec('k-voic'), goal: { hands: false, evenness: false, chordSets } });
  };
  it('one wrong key in one chord is one error, a chord left out is its notes', () => {
    for (const k of [3, 5, 10]) {
      const d = chords(k);
      const n = d.notes.length;
      const pl = perfect(d.notes);
      const at = 4;
      const wrong = pl.map((p, i) => (i === at + 1 ? { ...p, pitch: p.pitch + 1 } : p));
      const m = analyzeTake(d, BPM, wrong);
      expect([k, m.accuracy.toFixed(4), m.verdict]).toEqual([k, (1 - 1 / n).toFixed(4), expected('', n, 1).verdict]);
      const less = analyzeTake(d, BPM, pl.filter((_, i) => i !== at + 1));
      expect([k, less.accuracy.toFixed(4)]).toEqual([k, (1 - 1 / n).toFixed(4)]);
      const whole = analyzeTake(d, BPM, pl.filter((_, i) => i < at || i >= at + 4));
      expect([k, whole.accuracy.toFixed(4)]).toEqual([k, (1 - 4 / n).toFixed(4)]);
    }
  });
  it('the same chords as written notes (a piece) count the same', () => {
    const d = chords(10);
    const wrong = perfect(d.notes).map((p, i) => (i === 5 ? { ...p, pitch: p.pitch + 1 } : p));
    const g = piece(false)(d.notes, wrong);
    expect([g.acc.toFixed(4), g.verdict]).toEqual([(1 - 1 / 40).toFixed(4), 'clean']);
  });
});

describe('§1 pairing: a free key stands for a missed note of its own hand only', () => {
  it('a left-hand note left out and a key added in the right hand are two errors', () => {
    const rh = lineNotes(28).map((n) => ({ ...n, pitch: n.pitch + 24 }));
    const lh: ExpNote[] = Array.from({ length: 7 }, (_, i) => ({ beat: i * 2, dur: 2, pitch: 36 + (i % 3), hand: 'L' as const }));
    const ns = [...rh, ...lh].sort((a, b) => a.beat - b.beat);
    const d = drillOf(ns, { goal: { hands: false, evenness: false } });
    const gone = ns.findIndex((n) => n.hand === 'L' && n.beat === 6);
    const pl = perfect(ns).filter((_, i) => i !== gone);
    expect(analyzeTake(d, BPM, [...pl, { pitch: 95, on: 6 * BEAT, off: 6 * BEAT + 100, vel: 70 }]).accuracy).toBeCloseTo(1 - 2 / ns.length, 6);
    expect(analyzeTake(d, BPM, [...pl, { pitch: 40, on: 6 * BEAT, off: 6 * BEAT + 100, vel: 70 }]).accuracy).toBeCloseTo(1 - 1 / ns.length, 6);
  });
});
