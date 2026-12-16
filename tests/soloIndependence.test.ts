// SPEC-SOLO-PIANO v0.4 §5.2–§5.5 and tests SP4, SP6, SP11, SP12 (the grader part): the one two-role independence check
// (I1–I4), in shadow; the Solo source by who chose the notes; the `solo:` record a take would write; the §5.5 lines.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { independenceOf, roleTakeOf, soloLine, soloShadowOf, barsText, type RoleTake } from '../src/engine/drills/independence';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { catalog, generate } from '../src/engine/drills/generate';
import { genRbr, rbSalt } from '../src/engine/drills/rbrDrills';
import { RBR_BY_ID, solveRule } from '../src/engine/reharmRules';
import { isWrittenPiece, soloReadingOf, soloRecordsOf, soloShadowRecord, soloSourceOf } from '../src/engine/soloEvidence';
import { subOf } from '../src/engine/subAreas';
import { FSI, PDI } from '../src/engine/drills/isoLatin';
import type { Drill, NoteResult, PlayedNote } from '../src/engine/drills/types';

const BEAT = 500;
/** 8 bars of 4/4: the LH on every beat, the RH on the beats given (eighths when `eighths`), each onset played at `jit`. */
function take(o: { rhBeats: (b: number) => boolean; lhOn?: (beat: number) => number | null; rhOn?: (beat: number) => number; bars?: number }): RoleTake {
  const beats = 4 * (o.bars ?? 8);
  const lh = Array.from({ length: beats }, (_, b) => ({ beat: b, t: b * BEAT, on: o.lhOn ? o.lhOn(b) : b * BEAT }));
  const rh = Array.from({ length: beats * 2 }, (_, k) => k / 2)
    .filter((b) => o.rhBeats(b))
    .map((b) => ({ beat: b, on: o.rhOn ? o.rhOn(b) : b * BEAT, ...(Number.isInteger(b) ? { shared: true as const } : {}) }));
  return { meter: 4, beats, beatMs: BEAT, lh, rh, handsAbs: 5, cvL: 0.02, sdLim: 20, handsLim: 25 };
}
const lim = { sdLim: 20, handsLim: 25 };
/** A small deterministic jitter in ±a ms. */
const jit = (b: number, a: number) => Math.round(Math.sin(b * 12.9898) * 43758.5453 % 1 * a);
const noIsolateHoldsAList = (he: string) => {
  for (const m of he.matchAll(new RegExp(`${FSI}([^${PDI}]*)${PDI}`, 'g'))) expect(m[1], he).not.toMatch(/,| ו/);
};

describe('SPEC-SOLO-PIANO §5.2: the independence check I1–I4', () => {
  it('a steady LH under an RH line is independent in every bar; the clean line names the bars', () => {
    const ind = independenceOf(take({ rhBeats: (b) => b < 16 }));
    const sh = soloShadowOf(ind, 'drill', lim);
    expect(ind.bars).toBe(8);
    expect(ind.i1.dropped).toBe(0);
    expect(ind.i3.count).toBe(0);
    expect(ind.i4.pulled).toBe(0);
    expect(sh.clean).toBe(true);
    const l = soloLine(ind, sh)!;
    expect(l.id).toBe('clean');
    expect(l.en).toBe('Both hands independent in 8 of 8 bars.');
    // shadow: a trial line never claims credit; after the review the same line can (§5.5)
    expect(l.en).not.toMatch(/Counts for/);
    const counted = soloLine(ind, sh, { counts: true })!;
    expect(counted.en).toMatch(/Counts for Solo piano\.$/);
    expect(counted.he).toContain(`${FSI}Solo piano${PDI}`);
  });

  it('I1: LH onsets dropped under the RH, by bar; a drill allows none, a 32-bar run one', () => {
    const drop = new Set([16, 24]); // bars 5 and 7, beat 1
    const ind = independenceOf(take({ rhBeats: () => true, lhOn: (b) => (drop.has(b) ? null : b * BEAT) }));
    expect(ind.i1).toEqual({ dropped: 2, of: 32, bars: [5, 7] });
    const sh = soloShadowOf(ind, 'drill', lim);
    expect(sh.i1).toBe(false);
    const l = soloLine(ind, sh)!;
    expect(l.id).toBe('i1');
    expect(l.en).toBe('The left hand stopped under the right hand in bars 5 and 7 (aim: no gaps). Slow down and keep the bass going.');
    expect(l.he).toContain(`בתיבות ${FSI}5${PDI} ו־${FSI}7${PDI}`);
    noIsolateHoldsAList(l.he);
    // a dropped onset where the RH rests is not I1 (the RH-quiet window)
    const quiet = independenceOf(take({ rhBeats: (b) => b < 16, lhOn: (b) => (b === 20 ? null : b * BEAT) }));
    expect(quiet.i1.dropped).toBe(0);
    // a whole run of 32 bars allows one
    const run = independenceOf(take({ bars: 32, rhBeats: () => true, lhOn: (b) => (b === 40 ? null : b * BEAT) }));
    expect(soloShadowOf(run, 'run', lim).i1).toBe(true);
    expect(soloShadowOf(run, 'drill', lim).i1).toBe(false);
  });

  it('I2: the LH spread under the RH against its spread when the RH rests (the per-hand split of the pooled SD)', () => {
    const ind = independenceOf(take({ rhBeats: (b) => b < 16, lhOn: (b) => b * BEAT + (b < 16 ? jit(b, 90) : jit(b, 16)) }));
    expect(ind.i2.loaded!).toBeGreaterThan(ind.i2.quiet! * 1.5);
    const sh = soloShadowOf(ind, 'drill', lim);
    expect(sh.i2).toBe(false);
    const l = soloLine(ind, sh)!;
    expect(l.id).toBe('i2');
    expect(l.en).toMatch(/^The left hand wavers when the right hand moves: ±\d+ ms against ±\d+ when it rests \(aim ±\d+\)\./);
    expect(l.he).toMatch(/מ״ש לעומת/);
    // within the item's own SD limit it never fails, whatever the ratio
    const fine = independenceOf(take({ rhBeats: (b) => b < 16, lhOn: (b) => b * BEAT + (b < 16 ? jit(b, 20) : jit(b, 2)) }));
    expect(soloShadowOf(fine, 'drill', lim).i2).toBe(true);
  });

  it('I3: an LH gap that lands on an RH onset (the LH waited for the RH)', () => {
    // the LH onset of beat 9 comes 400 ms late, the onsets after it keep the grid: one long IOI landing on an RH onset
    const ind = independenceOf(take({ rhBeats: () => true, lhOn: (b) => b * BEAT + (b === 9 ? 400 : 0) }));
    expect(ind.i3.count).toBe(1);
    expect(ind.i3.bars).toEqual([3]);
    const sh = soloShadowOf(ind, 'drill', lim);
    expect(sh.i3).toBe(false);
    const l = soloLine(ind, sh)!;
    expect(l.id).toBe('i3');
    expect(l.en).toMatch(/in bar 3 \(aim: no waits\)/);
    expect(l.he).toContain(`בתיבה ${FSI}3${PDI}`);
  });

  it('I4: an RH syncopation drags the LH onto its off-beat (non-shared onsets)', () => {
    // the RH plays only on the "and" of 2 in bar 3 (beat 9.5); the LH's beat-10 onset is played on it, 250 ms early
    const ind = independenceOf(take({ rhBeats: (b) => b === 9.5 || b < 8, lhOn: (b) => (b === 10 ? 9.5 * BEAT : b * BEAT) }));
    expect(ind.i4.pulled).toBe(1);
    expect(ind.i4.bars).toEqual([3]);
    const l = soloLine(ind, soloShadowOf(ind, 'drill', lim))!;
    expect(l.id).toBe('i4');
    expect(l.en).toBe("Bar 3: the left hand moved onto the right hand's off-beat (aim: on the beat).");
    expect(l.he).toBe(`תיבה ${FSI}3${PDI}: יד שמאל עברה לאוף־ביט של יד ימין (יעד: על הפעמה).`);
    // the hands apart at shared onsets (built handsAbs) beyond the item's window: an I4 line with the measure and the aim
    const apart = independenceOf({ ...take({ rhBeats: () => true }), handsAbs: 60 });
    const la = soloLine(apart, soloShadowOf(apart, 'drill', lim))!;
    expect(la.id).toBe('i4');
    expect(la.en).toMatch(/60 ms apart \(aim 25\)/);
  });

  it('every miss line names the measure, the aim and the fix (never a bare not-yet); long bar lists are counted, not listed', () => {
    expect(barsText([2, 5, 7, 9]).en).toBe('4 bars, from bar 2');
    expect(barsText([2, 5, 7]).en).toBe('bars 2, 5 and 7');
    noIsolateHoldsAList(barsText([2, 5, 7]).he);
    noIsolateHoldsAList(barsText([2, 5, 7, 9]).he);
  });
});

// ───────────────────────────── the shared analysis path ─────────────────────────────

const LEVELS = catalog().flatMap((f) => f.levels);
const stepDrill = (id: string): Drill => {
  const lv = LEVELS.find((l) => l.id === id)!;
  return generate({ ...(lv.specs[0] as object), key: 0 } as never);
};
const playAll = (d: Drill, bpm: number, skip: (n: Drill['notes'][number]) => boolean = () => false): PlayedNote[] =>
  d.notes.filter((n) => !skip(n)).map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + 200, vel: n.accent ? 105 : 70 }));

describe('SPEC-SOLO-PIANO §5.1 / §5.4: the one grader runs in the shared path', () => {
  it('a Solo drill step (v0.6: Bass, melody over bass notes) carries I1–I4; it is its own item (no solo: record); the verdict never reads it', () => {
    const d = stepDrill('k-tex-1');
    expect(subOf('k-tex-1')).toBe('bass');
    expect(d.notes.some((n) => n.hand === 'L') && d.notes.some((n) => n.hand === 'R')).toBe(true);
    const bpm = 80;
    const m = analyzeTake(d, bpm, playAll(d, bpm));
    expect(m.verdict).toBe('clean');
    expect(m.indep).toBeDefined();
    expect(m.indep!.i1.dropped).toBe(0);
    const r = soloReadingOf(d, m)!;
    expect(r.src).toMatchObject({ via: 'step', id: 'k-tex-1', kind: 'drill', records: [] });
    expect(r.sh.clean).toBe(true);
    expect(soloRecordsOf(r.src, m)).toEqual([]);
    const rec = soloShadowRecord(r, d.itemId, m, 'now');
    expect(rec.ok.clean).toBe(true);
    expect(rec.would).toEqual([]);
  });

  it('SP6: a written piece run, any texture, is never a Solo source and runs no Solo check', () => {
    const d = stepDrill('k-tex-1');
    const piece: Drill = { ...d, itemId: 'piece:lib:clementi-36-1' };
    expect(isWrittenPiece(piece)).toBe(true);
    const m = analyzeTake(piece, 80, playAll(piece, 80));
    expect(m.indep).toBeUndefined();
    expect(soloSourceOf(piece)).toBeNull();
    // even when a caller names a Solo Role: a written PD jazz arrangement is a piece (§1.4), never a solo: record
    expect(soloSourceOf(piece, { role: { tuneId: 'pd-head', tier: 5, record: 'solo:lhharmony:pd-head:5' } })).toBeNull();
    expect(soloRecordsOf(soloSourceOf(piece), { verdict: 'clean' })).toEqual([]);
  });

  it('SP11 (v0.6): a harmonize take is its own Harmonize item (Solo piano): no solo: record, the check runs; its LH writes also-records', () => {
    const d = genRbr({ family: 'k-rbr', kind: 'rb-I-V', key: 0, hands: 'RL', salt: rbSalt(4, undefined, 'k') });
    const rule = RBR_BY_ID.get('rb-I-V')!;
    const g = d.goal.rbr!;
    const bpm = 60;
    const timed = (vs: number[][], late = 0): PlayedNote[] => vs.flatMap((v, i) => v.map((p) => ({ pitch: p, on: g.at[i] * 1000 + late, off: g.at[i] * 1000 + 900, vel: 80 }) as PlayedNote));
    const good = solveRule(rule, g.ctx)!;
    const m = analyzeTake(d, bpm, timed(good));
    expect(m.verdict).toBe('clean');
    expect(m.indep).toBeDefined();
    const src = soloSourceOf(d)!;
    expect(src).toMatchObject({ via: 'harmonize', id: 'rb-I-V', tier: rule.level, kind: 'run' });
    expect(subOf('k-rbr-1')).toBe('reharm');
    expect(soloRecordsOf(src, m)).toEqual([]);
    // not clean as material: nothing either
    const tonic = timed(g.ctx.slots.map(() => [48, 52, 55]));
    const bad = analyzeTake(d, bpm, tonic);
    expect(bad.verdict).not.toBe('clean');
    expect(soloRecordsOf(src, bad)).toEqual([]);
  });

  it('SP4: a harmonize take never moves Solo by its chord choice, and never moves Harmony by I1–I4', () => {
    const d = genRbr({ family: 'k-rbr', kind: 'rb-I-V', key: 0, hands: 'RL', salt: rbSalt(4, undefined, 'k') });
    const g = d.goal.rbr!;
    const rule = RBR_BY_ID.get('rb-I-V')!;
    const timed = (vs: number[][]): PlayedNote[] => vs.flatMap((v, i) => v.map((p) => ({ pitch: p, on: g.at[i] * 1000, off: g.at[i] * 1000 + 900, vel: 80 }) as PlayedNote));
    const a = analyzeTake(d, 60, timed(solveRule(rule, g.ctx)!));
    const b = analyzeTake(d, 60, timed(g.ctx.slots.map(() => [48, 52, 55])));
    // the same onsets, other chords: the same I1–I4 (the check never reads a pitch)
    expect(a.indep).toBeDefined();
    expect(b.indep).toBeDefined();
    expect(b.verdict).not.toBe(a.verdict);
    expect({ ...b.indep, i2: null }).toEqual({ ...a.indep, i2: null });
    // the roles from the notes: pitches changed, the reading unchanged
    const per: NoteResult[] = [0, 1, 2, 3].flatMap((b2) => [
      { exp: { pitch: 48, beat: b2, hand: 'L' }, played: { pitch: 48, on: b2 * BEAT, off: null, vel: 70 }, dev: 0, ok: true },
      { exp: { pitch: 72, beat: b2, hand: 'R' }, played: { pitch: 72, on: b2 * BEAT + 5, off: null, vel: 70 }, dev: 5, ok: true },
    ]) as NoteResult[];
    const o = { meter: 4, beats: 4, beatMs: BEAT, handsAbs: 5, cvL: null, sdLim: 20, handsLim: 25 };
    const shifted = per.map((r) => ({ ...r, exp: { ...r.exp, pitch: r.exp.pitch + 3 }, played: { ...r.played!, pitch: r.played!.pitch + 3 } }));
    expect(independenceOf(roleTakeOf(shifted, o)!)).toEqual(independenceOf(roleTakeOf(per, o)!));
    // no verdict in the grader reads the independence check (it is computed after the verdict and only spread out)
    for (const f of ['src/engine/drills/analyze.ts', 'src/engine/drills/rbrDrills.ts']) {
      const src = readFileSync(f, 'utf8');
      const uses = [...src.matchAll(/(?<![-\w])indep\b/g)].map((x) => x.index!);
      const decl = src.indexOf('const indep = soloIndependence');
      const spread = src.indexOf('...(indep ? { indep } : {})');
      expect(decl, f).toBeGreaterThan(0);
      // each use is the declaration or the result's spread: nothing between reads it
      for (const at of uses) expect(at === decl + 6 || (at > spread && at < spread + 30), f).toBe(true);
    }
  });

  it('SP12 (STANDARDS v1.4 §13.5): a Solo-piano Role take is filed by the Role engine and never writes a Comping record; no source credits two areas', () => {
    const d = stepDrill('k-tex-1');
    const head: Drill = { ...d, itemId: 'k-head:x' };
    const src = soloSourceOf(head, { role: { tuneId: 'pd-st-louis-blues', tier: 5, record: 'solo:lhharmony:pd-st-louis-blues:5' } })!;
    expect(src).toMatchObject({ via: 'role', tier: 5, records: ['solo:lhharmony:pd-st-louis-blues:5'] });
    expect(soloRecordsOf(src, { verdict: 'clean' })).toEqual(['solo:lhharmony:pd-st-louis-blues:5']);
    expect(src.records[0].split(':')[1]).not.toBe('comping');
    // the withdrawn v0.4 lead-sheet source (it credited Repertoire too) is gone: no source carries a Repertoire flag
    for (const s of [src, soloSourceOf(d), soloSourceOf(genRbr({ family: 'k-rbr', kind: 'rb-I-V', key: 0, hands: 'RL', salt: rbSalt(4, undefined, 'k') }))]) expect(s).not.toHaveProperty('alsoRepertoire');
  });

  it('a take with one role only (an LH-alone pattern) runs no Solo check', () => {
    const lv = LEVELS.find((l) => l.id === 'k-lh-1')!;
    const d = generate({ ...(lv.specs[0] as object), key: 0 } as never);
    if (d.notes.some((n) => n.hand === 'R')) return; // (the step's plan names both hands: not an LH-alone take)
    const m = analyzeTake(d, 80, playAll(d, 80));
    expect(m.indep).toBeUndefined();
  });
});
