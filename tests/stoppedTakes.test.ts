// docs/SPEC-STOPPED-TAKES.md §1, §2, §4 (owner 2026-12-23): the pure rule. A stopped take is judged up to the last key played,
// kept with its mark, and counts for what the rules say and for nothing else.
import { describe, expect, it } from 'vitest';
import { analyzeTake } from '../src/engine/drills/analyze';
import { analyzeFree } from '../src/engine/drills/rubato';
import { eligible, TAKE_KIND, takeTrace } from '../src/engine/drills/tendency';
import { EVIDENCE_KINDS } from '../src/engine/fingering/evidence';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { takeWords } from '../src/engine/resultWords';
import { drillDetailOf, STOPPED, stoppedDetailOf } from '../src/engine/takeDetail';
import { liveTally, partOf, passageOf, playerStopped, stopMark, stopOutcome, STOPS_AS_ONE, STOPS_GAP_MS, stoppedPart, stopRecord, type StopKind, type StoppedPart, type StopWhy } from '../src/engine/stoppedTake';
import { COLD_GAP_MS } from '../src/engine/measureSession';
import { drillOf, lineNotes, perfect, STOP_BPM as BPM, wrongAt } from './stopFixtures';

const BEAT = 60000 / BPM;
const D = drillOf(lineNotes(40));
const upTo = (n: number): PlayedNote[] => perfect(D.notes).slice(0, n);
const part = (played: PlayedNote[], d: Drill = D) => stoppedPart({ drill: d, bpm: BPM, played, grade: (x) => analyzeTake(x, BPM, played) });
const out = (p: StoppedPart | null, kind: StopKind, why: StopWhy = 'pause', tally: Parameters<typeof stopOutcome>[0]['tally'] = null, now = 1e12) => stopOutcome({ kind, why, part: p, tally, now });

// Coordinator 2026-12-24: a player who simply stopped played on in silence to the end, and every note left was missing
describe('a player who stops without Pause', () => {
  const at = (beat: number) => beat * BEAT;
  const BAR = 4 * BEAT;
  it('after two bars of due notes let pass (never under 4 s) the take is over; before that it goes on', () => {
    const last = at(3.5); // the first bar played, eighths
    expect(playerStopped(D, BPM, last, at(4) + Math.max(4000, 2 * BAR) - 50)).toBe(false);
    expect(playerStopped(D, BPM, last, at(4) + Math.max(4000, 2 * BAR) + 50)).toBe(true);
    // a fast tempo: two bars pass in under two seconds, four seconds do not
    expect(playerStopped(D, 300, 3.5 * 200, 4 * 200 + 2 * 4 * 200 + 50)).toBe(false);
  });
  it('a player who plays on, however wrong, is not stopped; nor one who never began', () => {
    expect(playerStopped(D, BPM, at(11.5), at(12.4))).toBe(false);
    expect(playerStopped(D, BPM, null, at(16))).toBe(false);
  });
  it('a written rest is no silence of his, however long; nor are the bars after the last note', () => {
    const rest = drillOf([...lineNotes(8), ...lineNotes(8).map((n) => ({ ...n, beat: n.beat + 20 }))]);
    expect(playerStopped(rest, BPM, at(3.5), at(19.9))).toBe(false);
    expect(playerStopped(rest, BPM, at(3.5), at(20) + BAR)).toBe(false);
    expect(playerStopped(drillOf(lineNotes(8)), BPM, at(3.5), at(40))).toBe(false);
  });
  it('what no written note judges is left alone: an improvisation, free time', () => {
    expect(playerStopped({ ...D, goal: { ...D.goal, improv: { cards: ['inside'], spans: [] } } } as unknown as Drill, BPM, at(3.5), at(20))).toBe(false);
    expect(playerStopped({ ...D, untimed: true } as unknown as Drill, BPM, at(3.5), at(20))).toBe(false);
    expect(playerStopped(D, 0, at(3.5), at(20))).toBe(false);
  });
  it('its end is a stop like his own: what was played is judged, and nothing left is missing', () => {
    const p = part(upTo(8))!;
    expect([p.errors, p.of]).toEqual([0, 8]);
    expect(out(p, 'practice').effect).toBe('none');
    expect(out(part(wrongAt(upTo(8), 2))!, 'practice').effect).toBe('break');
  });
});

describe('the part up to the stop (§2)', () => {
  it('nothing played: nothing to keep', () => expect(part([])).toBeNull());
  it('a clean part has no error, whatever the player waited before pressing Pause', () => {
    const p = part(upTo(12))!;
    expect([p.errors, p.of, p.total]).toEqual([0, 12, 40]);
    expect(p.beat).toBeCloseTo(5.5);
    expect(p.m!.perNote).toHaveLength(12);
  });
  it('a wrong key is an error, the last one played too', () => {
    expect(part(wrongAt(upTo(12), 4))!.errors).toBe(1);
    const last = part(wrongAt(upTo(12), 11))!;
    expect([last.errors, last.of]).toEqual([1, 12]);
  });
  it('a note left out before the last key is an error; the notes after it are not', () => {
    const p = part(upTo(12).filter((_, i) => i !== 5))!;
    expect([p.errors, p.of]).toEqual([1, 12]);
    expect(p.m!.missing).toBe(1);
  });
  it('the next note played early is that note, and nothing past it is due', () => {
    const ps = upTo(12);
    ps[11] = { ...ps[11], on: ps[11].on - 60 };
    expect(part(ps)!.errors).toBe(0);
  });
  it('a last chord half struck is unfinished, not wrong; a wrong key in it is', () => {
    const chords = drillOf([0, 1, 2, 3].flatMap((b) => [60, 64, 67].map((pitch) => ({ beat: b, dur: 1, pitch, hand: 'R' as const, chordId: b }))));
    const ps = perfect(chords.notes);
    const half = part(ps.slice(0, 8), chords)!;
    expect([half.errors, half.of]).toEqual([0, 8]);
    expect(part([...ps.slice(0, 7), { ...ps[7], pitch: 65 }], chords)!.errors).toBe(1);
  });
  it('both hands: the other hand open at the last onset is not missing, before it it is', () => {
    const two = drillOf([...lineNotes(16), ...lineNotes(16).map((n) => ({ ...n, pitch: n.pitch - 24, hand: 'L' as const }))], { spec: { itemId: 'k-scale-1', family: 'k-scale', key: 0, hands: 'RL' } } as unknown as Partial<Drill>);
    const at = (n: number) => perfect(two.notes).filter((_, i) => two.notes[i].beat < n * 0.5);
    const last = at(8).filter((p) => !(p.pitch < 48 && p.on > 3.4 * BEAT));
    expect(part(last, two)!.errors).toBe(0);
    const before = at(8).filter((p) => !(p.pitch < 48 && Math.abs(p.on - 1 * BEAT) < 1));
    expect(part(before, two)!.errors).toBe(1);
  });
  it('free time: the part ends at the note waited for', () => {
    const free = (played: PlayedNote[]) => stoppedPart({ drill: D, bpm: 0, played, grade: (x) => analyzeFree(x, played) })!;
    expect(free(upTo(12)).errors).toBe(0);
    expect(free(wrongAt(upTo(12), 4)).errors).toBe(1);
    expect(free(wrongAt(upTo(12), 11)).errors).toBe(1);
    // a note skipped, a start over: one error each, whatever was played after it
    expect(free(upTo(12).filter((_, i) => i !== 5)).errors).toBe(1);
    const over = [...upTo(5), ...upTo(12).map((p) => ({ ...p, on: p.on + 6 * BEAT, off: p.off! + 6 * BEAT }))];
    expect(free(over).errors).toBe(1);
    expect(free(upTo(12)).m!.perNote).toHaveLength(12);
  });
  it('a line with no written notes, or a grader that fails, is kept and not judged', () => {
    const stage = drillOf(lineNotes(8), { goal: { stage: {} } } as unknown as Partial<Drill>);
    const p = part(upTo(4), stage)!;
    expect([p.m, p.errors, p.played.length]).toEqual([null, null, 4]);
    const broken = stoppedPart({ drill: D, bpm: BPM, played: upTo(4), grade: () => { throw new Error('x'); } })!;
    expect([broken.m, broken.played.length]).toEqual([null, 4]);
    for (const k of ['practice', 'test', 'free'] as const) expect(out(p, k).effect).toBe('none');
  });
  it('a module with limits of its own counts the part itself', () => {
    const p = stoppedPart({ drill: D, bpm: BPM, played: upTo(12), grade: (x) => analyzeTake(x, BPM, upTo(12)), judge: (m) => ({ ...m.errors!, n: 2, share: 1 - 2 / 12 }) })!;
    expect(p.errors).toBe(2);
    expect(p.m!.accuracy).toBeCloseTo(1 - 2 / 12);
  });
});

describe('what it counts as (§1)', () => {
  const bad = part(wrongAt(upTo(12), 4));
  const good = part(upTo(12));
  it('rule 2: no error before the stop: nothing, in every place, and the count is untouched', () => {
    const t = { n: 2, err: 2, of: 20, at: 1e12 - 1000 };
    for (const k of ['practice', 'test', 'free'] as const) expect(out(good, k, 'pause', t)).toEqual({ effect: 'none', tally: t });
  });
  it('rules 3 and 4: practice: twice a broken run, the third is one take that was not clean; then the count starts again', () => {
    const a = out(bad, 'practice');
    expect([a.effect, a.tally?.n]).toEqual(['break', 1]);
    const b = out(bad, 'practice', 'stop', a.tally);
    expect([b.effect, b.tally?.n]).toEqual(['break', 2]);
    const c = out(bad, 'practice', 'pause', b.tally);
    expect([c.effect, c.tally]).toEqual(['take', null]);
    expect(STOPS_AS_ONE).toBe(3);
    expect(c.m).toMatchObject({ verdict: 'not', stopped: { n: 3 } });
    expect(c.m!.accuracy).toBeCloseTo(1 - 3 / 36);
    expect(c.m!.errors).toMatchObject({ n: 3, of: 36 });
  });
  it('a small slip in a long part is not clean either: the player stopped', () => {
    const p = part(wrongAt(upTo(39), 4))!;
    expect(p.m!.accuracy).toBeGreaterThan(0.95);
    let t = null as ReturnType<typeof out>['tally'];
    let r = out(p, 'practice');
    for (let i = 1; i < STOPS_AS_ONE; i++) (t = r.tally), (r = out(p, 'practice', 'pause', t));
    expect(r.m!.verdict).toBe('not');
  });
  it('rule 4: the count lives for a session gap, the app\'s one number', () => {
    expect(STOPS_GAP_MS).toBe(COLD_GAP_MS);
    const t = { n: 2, err: 2, of: 20, at: 1e12 };
    expect(liveTally(t, 1e12 + STOPS_GAP_MS - 1)).toBe(t);
    expect(out(bad, 'practice', 'pause', t, 1e12 + STOPS_GAP_MS).tally?.n).toBe(1);
  });
  it('rule 5: in a check it is a try at once, by any way out', () => {
    for (const why of ['pause', 'stop', 'leave'] as const) expect(out(bad, 'test', why)).toMatchObject({ effect: 'take', tally: null, m: { verdict: 'not', stopped: { n: 1 } } });
  });
  it('leaving and the theory sheet change nothing in practice; a lost keyboard nothing anywhere; `free` nothing at all', () => {
    for (const why of ['leave', 'about'] as const) expect(out(bad, 'practice', why)).toEqual({ effect: 'none', tally: null });
    for (const k of ['practice', 'test', 'free'] as const) expect(out(bad, k, 'lost').effect).toBe('none');
    for (const why of ['pause', 'stop', 'leave'] as const) expect(out(bad, 'free', why).effect).toBe('none');
    expect(out(null, 'test').effect).toBe('none');
  });
  it('a take made of stops credits nothing of what a part cannot prove', () => {
    const p = { ...bad!, m: { ...bad!.m!, axes: [{}], parts: { bass: true }, both: {}, stage: {} } } as unknown as StoppedPart;
    const m = out(p, 'test').m!;
    for (const k of ['axes', 'parts', 'both', 'stage'] as const) expect(m[k], k).toBeUndefined();
  });
  it('the passage: the item and what it shows; a loop on it, or a fresh passage, is another one', () => {
    expect(passageOf(D)).toBe(passageOf({ ...D }));
    expect(passageOf(drillOf(lineNotes(8)))).not.toBe(passageOf(D));
    expect(passageOf({ ...D, spec: { ...D.spec, salt: 'a' } })).not.toBe(passageOf({ ...D, spec: { ...D.spec, salt: 'b' } }));
  });
  it('reading at sight never shows a passage twice: its stops are counted on the exercise at its tempo', () => {
    const a = { ...D, spec: { ...D.spec, salt: 'a' } };
    const b = { ...drillOf(lineNotes(20)), spec: { ...D.spec, salt: 'b' } };
    expect(passageOf(a, 60)).toBe(passageOf(b, 60));
    expect(passageOf(a, 60)).not.toBe(passageOf(a, 63));
  });
  it('a note, or a whole chord, at the wrong moment is an error as the one count has it; mere unsteadiness is not', () => {
    const late = upTo(12).map((p, i) => (i === 5 ? { ...p, on: p.on + 0.4 * BEAT, off: p.off! + 0.4 * BEAT } : p));
    const l = part(late)!;
    expect([l.errors, l.m!.errors!.list[0].kind]).toEqual([1, 'time']);
    expect(out(l, 'practice').effect).toBe('break');
    const chords = drillOf([0, 1, 2, 3, 4, 5].flatMap((b) => [60, 64, 67].map((pitch) => ({ beat: b, dur: 1, pitch, hand: 'R' as const, chordId: b }))));
    const moved = perfect(chords.notes).map((p, i) => (i >= 6 && i < 9 ? { ...p, on: p.on + 0.4 * BEAT, off: p.off! + 0.4 * BEAT } : p));
    expect(part(moved, chords)!.errors).toBe(1);
    const loose = upTo(12).map((p, i) => ({ ...p, on: p.on + (i % 2 ? 45 : -45) }));
    expect([part(loose)!.errors, out(part(loose), 'practice').effect]).toEqual([0, 'none']);
  });
  it('the notes the take is judged on: the part for a stopped one, the drill for any other', () => {
    const m = out(bad, 'test').m!;
    expect(partOf(D, m).notes).toHaveLength(12);
    expect(partOf(D, bad!.m!)).toBe(D);
  });
  it('the line says what happened, in both languages, short and with no zero', () => {
    const one = missWhy(out(bad, 'test').m!);
    expect(one.en).toMatch(/^Stopped try: /);
    let r = out(bad, 'practice');
    for (let i = 1; i < STOPS_AS_ONE; i++) r = out(bad, 'practice', 'pause', r.tally);
    const three = missWhy(r.m!);
    expect(three.en).toMatch(/^3 stopped tries count as one take: /);
    expect(three.he).toMatch(/^3 ניסיונות שנעצרו נספרים כטייק אחד: /);
    for (const s of [one.en, one.he, three.en, three.he]) expect(s).not.toMatch(/\b0\b/);
    // the result strip: the same line, never rewritten into the count; the count under it is of all three
    const w = takeWords(r.m!);
    expect(w).toMatchObject({ verdict: 'not', line: { en: three.en, he: three.he }, count: { en: '3 errors in 36 notes' } });
  });
});

describe('kept, and never read as a take (rule 1, §5)', () => {
  const played = wrongAt(upTo(24), 4);
  const p = part(played)!;
  const at = '2026-12-23T10:00:00.000Z';
  const rec = stopRecord(p, { drill: { ...D, spec: D.spec }, why: 'pause', kind: 'practice', effect: 'break', at, bpm: BPM, src: 'midi' });
  it('the record holds the notes, the place and the errors by kind', () => {
    expect(rec).toMatchObject({ id: D.itemId, why: 'pause', kind: 'practice', effect: 'break', of: 24, total: 40, err: 1, beat: 11.5 });
    expect(rec.notes).toHaveLength(24);
    expect(rec.notes[0]).toEqual([0, played[0].pitch, 70, Math.round(0.475 * BEAT)]);
    expect(rec.e[0][0]).toBe('replaced');
  });
  it('the detail row: verdict `stopped`, no accuracy of its own, the notes in it; a full take\'s row is never that', () => {
    const d = stoppedDetailOf(rec, p.m);
    expect([d.k, d.verdict, d.acc, d.at]).toEqual(['drill', STOPPED, null, at]);
    expect(d.d.st).toMatchObject({ why: 'pause', of: 24, total: 40, err: 1, eff: 'break' });
    expect(d.d.pl).toHaveLength(24);
    expect(JSON.stringify(d.d).length).toBeLessThan(8000);
    expect(drillDetailOf(D, analyzeTake(D, BPM, perfect(D.notes)), perfect(D.notes), { bpm: BPM })!.verdict).toBe('clean');
  });
  it('a piece passage goes under its piece', () => {
    const d = stoppedDetailOf({ ...rec, id: 'piece:lib:minuet-1:4-7:R' }, p.m);
    expect([d.k, d.id, d.d.bars, d.d.hands]).toEqual(['piece', 'lib:minuet-1', [4, 7], 'R']);
  });
  it('a trace of its own kind, which no pool, no evidence and no pass reads', () => {
    expect(TAKE_KIND.stopped).toEqual({ history: false, staircase: false, passes: false, tendencies: false });
    expect(EVIDENCE_KINDS).not.toContain('stopped');
    const clean = part(upTo(24))!;
    const t = takeTrace(clean.drill, clean.m!, { at, src: 'midi', kind: 'stopped', piano: true, st: stopMark(clean, 'stop') })!;
    expect(t.st).toEqual({ why: 'stop', beat: 11.5, of: 24, total: 40, err: 0 });
    expect(t.verdict).not.toBe('clean');
    expect(eligible(t)).toBe(false);
  });
});
