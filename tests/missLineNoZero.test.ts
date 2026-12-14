// Owner rule "no discouraging zeros" (CLAUDE.md), extended to the shared miss line: after real practice a miss line
// never says "0 missing" / "0 wrong" and its aim is never "none" / "אפס". Every branch of the one diagnosis (missWhy),
// the grader's own counts line (analyze.ts), the graded miss lines (tempoRule missGradeLine) and the run lines built on
// them are swept in both languages. (Tempo orphan, owner 2026-12-14: the closing tempo of a Hebrew coach line stays with
// its word — see the second describe.)
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { countsLine, missWhy } from '../src/engine/diagnose/missWhy';
import { plainText } from '../src/ui/BidiText';
import { missLine } from '../src/engine/drills/coach';
import { RUN_LINES } from '../src/engine/drills/coachPhrases';
import { missGradeLine, type MissGrade } from '../src/engine/drills/tempoRule';
import type { Drill, PlayedNote, TakeMetrics } from '../src/engine/drills/types';
import { glueTempo, tempoMark } from '../src/engine/drills/isoLatin';

beforeEach(() => setGradeTier(3));

/** A 0 count ("0 missing", "0 wrong", "0 of 5") or the words for nothing as a target. */
const ZERO = /(^|[^\d.,־–-])0(?![\d.%])(\s|$)/;
const NONE = /\bnone\b|אפס|\bno notes\b/i;
const bad = (s: string): boolean => ZERO.test(s.replace(/[⁦-⁩​-‏]/g, '')) || NONE.test(s);

const T = (o: Partial<TakeMetrics>): TakeMetrics => ({ verdict: 'not', why: { en: '', he: '' }, ...o }) as TakeMetrics;

describe('countsLine: only the parts that are not zero', () => {
  it('wrong only, missing only, both, one each', () => {
    expect(countsLine(2, 0).en).toBe('2 wrong');
    expect(countsLine(0, 3).en).toBe('3 missing');
    expect(countsLine(2, 3).en).toBe('2 wrong, 3 missing');
    expect(countsLine(1, 1).he).toBe('צליל שגוי אחד, צליל חסר אחד');
    expect(countsLine(0, 3).he).toBe('3 חסרים');
  });
  it('never a zero, whatever the counts', () => {
    for (let w = 0; w < 4; w++)
      for (let m = 0; m < 4; m++) {
        const l = countsLine(w, m);
        expect(bad(l.en), `${w},${m} ${l.en}`).toBe(false);
        expect(bad(l.he), `${w},${m} ${l.he}`).toBe(false);
      }
  });
});

describe('missWhy: every branch, both languages', () => {
  const cases: [string, Partial<TakeMetrics>][] = [
    ['summary only, wrong only', { wrong: 2, missing: 0 }],
    ['summary only, missing only', { wrong: 0, missing: 3 }],
    ['summary only, both', { wrong: 2, missing: 3 }],
    ['counted, some right', { wrong: 1, missing: 1, perNote: new Array(8).fill({}) as never }],
    ['counted, none right', { wrong: 4, missing: 4, perNote: new Array(8).fill({}) as never }],
    ['counted, all wrong', { wrong: 8, missing: 0, perNote: new Array(8).fill({}) as never }],
    ['one stop', { hesitations: 1 }],
    ['stops', { hesitations: 3 }],
    ['timing', { timingSD: 40, sdLim: 25 }],
  ];
  for (const [name, o] of cases)
    it(name, () => {
      const m = T(o);
      const w = missWhy(m);
      for (const s of [w.en, w.he, w.got.en, w.got.he, w.aim?.en ?? '', w.aim?.he ?? '', missLine(m).en, missLine(m).he]) expect(bad(s), s).toBe(false);
      expect(w.aim, name).not.toBeNull();
    });
});

describe('the grader: a faulty take of every kind has no zero in its line', () => {
  type O = { off?: (c: number, n: number) => number; shift?: (i: number) => number; drop?: (i: number) => boolean; vel?: (i: number) => number; len?: number };
  const play = (d: Drill, bpm: number, o: O): PlayedNote[] => {
    const cols = [...new Set(d.notes.map((n) => n.beat))].sort((x, y) => x - y);
    return d.notes.flatMap((n, i) => {
      if (o.drop?.(i)) return [];
      const on = expTimeMs(d, n.beat, bpm) + (o.off?.(cols.indexOf(n.beat), cols.length) ?? 0);
      return [{ pitch: n.pitch + (o.shift?.(i) ?? 0), on, off: on + ((n.dur * 60000) / bpm) * (o.len ?? 1) - 20, vel: o.vel?.(i) ?? 50 }];
    });
  };
  const PLAYERS: O[] = [
    { shift: (i) => (i === 1 ? 1 : 0) },
    { drop: (i) => i === 1 },
    { shift: (i) => (i === 1 ? 1 : 0), drop: (i) => i === 3 },
    { drop: (i) => i % 3 === 1 },
    { shift: () => 12 },
    { off: (c) => [45, -45, 25, -25, 0][c % 5] },
    { off: (c, n) => -Math.round((c / Math.max(1, n - 1)) * 260) },
    { off: (c, n) => (c > n / 2 ? 2400 : 0) },
    { vel: (i) => (i % 5 === 0 ? 66 : 50) },
    { vel: () => 104 },
    { vel: () => 60 },
    { len: 0.3 },
    { len: 1.6 },
  ];
  it('wrong only, missing only, both: why, aim and missLine', () => {
    const out: string[] = [];
    let graded = 0;
    for (const f of catalog()) {
      const spec = f.levels[0]?.specs[0];
      if (!spec) continue;
      let d: Drill;
      try {
        d = generate({ ...spec, key: (spec as { key?: number }).key ?? 0 } as never);
      } catch {
        continue;
      }
      if (!d?.notes?.length || d.sung || d.write || d.listen) continue;
      const bpm = d.startBpm || 60;
      for (const o of PLAYERS) {
        const p = play(d, bpm, o);
        let m: TakeMetrics;
        try {
          m = analyzeTake(d, bpm, p);
        } catch {
          continue;
        }
        if (m.verdict === 'clean') continue;
        graded++;
        const w = missWhy(m);
        for (const s of [m.why.en, m.why.he, m.whyAim?.en ?? '', m.whyAim?.he ?? '', w.en, w.he]) if (bad(s)) out.push(`${d.itemId}: "${s}"`);
      }
    }
    expect(graded).toBeGreaterThan(100);
    expect([...new Set(out.map((s) => s.replace(/^[^"]*/, "")))].slice(0, 40)).toEqual([]);
  });
});

describe('graded miss lines and the run lines built on them', () => {
  const grades: MissGrade[] = [
    { grade: 'one', base: 'one', why: 'size', right: 0.9, free: 0 },
    { grade: 'hold', base: 'hold', why: 'almost', right: 0.95, free: 1 },
    { grade: 'reset', base: 'two', why: 'repeat', right: 0.5, free: 0, anchor: 'clean' },
    { grade: 'reset', base: 'two', why: 'repeat', right: 0.5, free: 0, anchor: 'start' },
    { grade: 'reset', base: 'two', why: 'repeat', right: 0.5, free: 0 },
    { grade: 'one', base: 'one', why: 'spot', right: 0.9, free: 0, spot: 0 },
    { grade: 'one', base: 'one', why: 'rest', right: 0.9, free: 0, rest: true },
  ] as MissGrade[];
  it('no zero, no "none", with and without a tempo', () => {
    for (const g of grades)
      for (const bpm of [undefined, 72]) {
        const l = missGradeLine(g, bpm);
        if (!l) continue;
        // "Bar 1" is a bar number, not a count: the first bar reads "Bar 1", never "Bar 0"
        expect(bad(l.en), l.en).toBe(false);
        expect(bad(l.he), l.he).toBe(false);
        const ml = missLine(T({ wrong: 1, missing: 0 }));
        const run = RUN_LINES.graded(ml, l);
        expect(bad(run.en), run.en).toBe(false);
        expect(bad(run.he), run.he).toBe(false);
      }
  });
  it('the run lines over a counts line', () => {
    for (const [w, m] of [[2, 0], [0, 3], [1, 2]] as const) {
      const ml = countsLine(w, m);
      for (const l of [RUN_LINES.again(ml), RUN_LINES.almostAgain(ml), RUN_LINES.littleSlower(ml), RUN_LINES.slower(ml), RUN_LINES.noRush(ml)]) {
        expect(bad(l.en), l.en).toBe(false);
        expect(bad(l.he), l.he).toBe(false);
      }
    }
  });
});

describe('Hebrew tempo orphan (owner 2026-12-14): glueTempo keeps every tempo with the word before it', () => {
  it('idempotent, and the plain text strips the joiner', () => {
    const raw = 'חוזרים לטמפו, ⁦♩ = 92⁩';
    const g = glueTempo(raw);
    expect(g).toBe('חוזרים לטמפו, \u2060\u2066♩\u00A0=\u00A092\u2069');
    expect(glueTempo(g)).toBe(g);
    expect(plainText(g)).toBe('חוזרים לטמפו, ♩\u00A0=\u00A092');
  });
});

describe('the graded miss lines, glued for display', () => {
  it('no plain space before the tempo isolate; the engine string itself is unchanged', () => {
    for (const anchor of ['clean', 'start', undefined] as const) {
      const l = missGradeLine({ grade: 'reset', anchor } as MissGrade, 72)!;
      expect(l.he).toContain(tempoMark(72, 'he'));
      const g = glueTempo(l.he);
      expect(g).toMatch(/\u2060\u2066♩72\u2069/);
      expect(g).not.toMatch(/ \u2066♩/);
      expect(plainText(g)).toBe(plainText(l.he));
    }
  });
  it('a spaced tempo ("♩ = 92") stays whole', () => {
    expect(glueTempo(`נקי ב־${tempoMark(92, 'he', ' = ')}`)).not.toMatch(/♩ = 92/);
  });
  it('English lines are not touched', () => {
    expect(glueTempo('Back to your last clean tempo, ♩72')).toBe('Back to your last clean tempo, ♩72');
  });
});
