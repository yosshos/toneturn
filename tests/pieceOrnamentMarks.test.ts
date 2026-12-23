// Owner 2026-12-13 (ornaments: two marks). A piece is learned without its ornaments; a played ornament is detected and
// checked from the first take (played, clean, the beat not moved — any reasonable realisation); a learner who skipped
// them gets an add-ornaments step on the ornament bars once they are steady at tempo (untimed first, then timed and
// climbing; the one scheduler's visit, never evidence for the bars' tempo); fully learned is the first clean whole run at
// the target with every ornament clean, with both marks at once when the ornaments were there from the start.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { allOrnamentsClean, figureOk, gradeOrnaments, ornamentBars, ornLine, signsOf, type OrnGrade } from '../src/engine/piece/ornTake';
import { addLayer, initPlan, nextTask, layersOpen, promoteFull, promoteLearned, recordRep, recordSpotFree, startDay, type PlanState, type RepResult, type Task } from '../src/engine/piece/coach';
import { mergeStoredPiece } from '../src/engine/piece/pieceMerge';
import { coachLine, libraryProgress, pieceCele, whyLine, type StoredPiece } from '../src/ui/Pieces';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { Bps, BPS_TUNED, ORN_START } from '../src/engine/piece/bps';
import type { PlayedNote } from '../src/engine/drills/types';

const p = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));
const BAR = 3; // bar 4: LH D4 beat 1, LH G3 beat 3, RH B4 beat 3½ — three mordents (lower)

describe('figureOk: any reasonable realisation, on the side the sign asks for', () => {
  it('a trill from the upper note or the main note, any number of alternations', () => {
    expect(figureOk('trill', 72, [74, 72, 74, 72])).toBe(true);
    expect(figureOk('trill', 72, [72, 74, 72, 74, 72, 74, 72])).toBe(true);
    expect(figureOk('trill', 72, [73, 72])).toBe(true);
    expect(figureOk('trill', 72, [72, 71, 72])).toBe(false); // below: not a trill
    expect(figureOk('trill', 72, [74, 74, 72])).toBe(false); // a repeated note
  });
  it('mordent below, upper mordent above, both ending on the main note; a turn uses both', () => {
    expect(figureOk('mordent', 62, [62, 60, 62])).toBe(true);
    expect(figureOk('mordent', 62, [62, 64, 62])).toBe(false);
    expect(figureOk('prall', 62, [62, 64, 62])).toBe(true);
    expect(figureOk('prall', 62, [64, 62])).toBe(true);
    expect(figureOk('prall', 62, [62, 64])).toBe(false);
    expect(figureOk('turn', 62, [64, 62, 60, 62])).toBe(true);
    expect(figureOk('turn', 62, [64, 62, 64, 62])).toBe(false);
    expect(figureOk('mordent', 62, [62, 57, 62])).toBe(false); // not a step
  });
});

describe('gradeOrnaments: skipped, clean, rough — from the first take', () => {
  const d = chunkDrill(p, 'x', BAR, BAR, 85);
  const bpm = 60;
  const ms = (beat: number) => expTimeMs(d, beat, bpm);
  const written: PlayedNote[] = d.notes.map((n) => ({ pitch: n.pitch, on: ms(n.beat), off: ms(n.beat + n.dur) - 20, vel: 70 }));
  const MORD = [[0, 62, 60], [2, 55, 54], [2.5, 71, 69]] as const;
  const withFig = (fig: (beat: number, main: number, lower: number) => PlayedNote[]) => [...written, ...MORD.flatMap(([b, m, l]) => fig(b, m, l))].sort((a, b) => a.on - b.on);
  const grade = (pl: PlayedNote[], tempo: number | null = bpm) => gradeOrnaments(p, BAR, analyzeTake(d, bpm, pl), tempo);
  it('the main notes alone: every sign skipped, and that is no miss', () => {
    const g = grade(written);
    expect(g.map((x) => x.mark)).toEqual(['skip', 'skip', 'skip']);
    expect(allOrnamentsClean(g)).toBe(false);
    expect(ornLine(g, (b) => `Bar ${b + 1}`, 'en')).toBeNull();
  });
  it('each mordent played main – lower – main in 16ths: clean', () => {
    const g = grade(withFig((b, m, l) => [{ pitch: l, on: ms(b + 0.25), off: ms(b + 0.5) - 10, vel: 60 }, { pitch: m, on: ms(b + 0.5), off: ms(b + 0.75) - 10, vel: 60 }]));
    expect(g.map((x) => x.mark)).toEqual(['clean', 'clean', 'clean']);
    expect(allOrnamentsClean(g)).toBe(true);
  });
  it('the step above for a mordent sign: rough (the notes), and the line names it', () => {
    const g = grade(withFig((b, m) => [{ pitch: m + 2, on: ms(b + 0.25), off: ms(b + 0.5) - 10, vel: 60 }, { pitch: m, on: ms(b + 0.5), off: ms(b + 0.75) - 10, vel: 60 }]));
    expect(g.every((x) => x.mark === 'rough' && x.why === 'notes')).toBe(true);
    expect(ornLine(g, (b) => `Bar ${b + 1}`, 'en')).toBe('Bar 4: the mordent was not clean.');
    expect(ornLine(g, (b) => `תיבה ${b + 1}`, 'he')).toBe('תיבה 4: המורדנט לא נקי.');
  });
  it('the ornament that pushes the next note late moved the beat (timed); untimed takes are not checked for the beat', () => {
    // the LH mordent on beat 1 played slowly, and the LH note after it (beat 2) a 16th and more late
    const pl = written.map((n) => (n.pitch === d.notes.find((x) => x.beat === 1 && x.hand === 'L')?.pitch && Math.abs(n.on - ms(1)) < 5 ? { ...n, on: n.on + 400, off: (n.off ?? n.on) + 400 } : n));
    pl.push({ pitch: 60, on: ms(0.4), off: ms(0.7), vel: 60 }, { pitch: 62, on: ms(0.8), off: ms(1.3), vel: 60 });
    pl.sort((a, b) => a.on - b.on);
    const g = grade(pl);
    expect(g[0]).toMatchObject({ mark: 'rough', why: 'beat' });
    expect(grade(pl, null)[0].mark).toBe('clean');
  });
  it('ornamentBars / signsOf: the bars holding a sign, in order', () => {
    expect(ornamentBars(p)).toContain(BAR);
    expect(signsOf(p).every((o) => o.only)).toBe(true);
  });
});

// ---- the coach: a small simulation through the app's entry points (initPlan → adoptBalanced → startDay → nextTask →
// recordRep / recordSpotFree), every take clean on the notes; ornaments played per the learner
// (target 96, was 72: since a clean take never comes back slower (owner 2026-12-23) the always-clean learner has the 16 bars
// learned at 72 within 15 takes, before any bar is steady long enough for the step; what is asserted is unchanged)
const target = 96;
const day = (i: number) => `2026-12-${String(10 + i).padStart(2, '0')}`;
/** Every take clean on its notes; `orn`: how the learner plays the signs in the take's bars — never, always, or only
 *  when the add-ornaments step asks for them ('step'). */
type OrnWay = 'never' | 'always' | 'step';
function take(t: Task, orn: OrnWay): RepResult {
  const barNotes: Record<number, number> = {};
  for (let b = t.from; b <= t.to; b++) barNotes[b] = 8;
  const gs: OrnGrade[] = signsOf(p).filter((o) => o.bar >= t.from && o.bar <= t.to).map((o) => ({ key: o.key, bar: o.bar, kind: o.kind, mark: orn === 'always' || (orn === 'step' && t.bps?.orn) ? 'clean' : 'skip' }));
  return { acc: 1, timingOk: true, barErrors: {}, barNotes, ...(gs.length ? { orn: gs } : {}) };
}
function practise(orn: OrnWay, sessions: number, plan0?: PlanState) {
  let plan = plan0 ?? adoptBalanced(initPlan(p, { target }, day(0)), p, 'piece:t');
  let clock = Date.parse('2026-12-10T08:00:00Z');
  const seen: { task: Task; ev: string[] }[] = [];
  for (let si = 0; si < sessions; si++) {
    clock += 26 * 3600_000;
    plan = startDay(plan, day(si), { now: new Date(clock) });
    for (let k = 0; k < 140; k++) {
      const t = nextTask(plan);
      if (!t) break;
      clock += 30_000;
      const r = take(t, orn);
      if (t.spot === 'free') {
        const out = recordSpotFree(plan, { acc: 1, ...(r.orn ? { orn: r.orn } : {}) });
        plan = out.state;
        seen.push({ task: t, ev: out.events.map((e) => e.k) });
      } else {
        const out = recordRep(plan, t, r, new Date(clock));
        plan = out.state;
        seen.push({ task: t, ev: out.events.map((e) => e.k) });
      }
      if (plan.done && !plan.bps?.orn?.only) break;
    }
    if (plan.done && !plan.bps?.orn?.only) break;
  }
  return { plan, seen };
}

describe('the two marks in the coach', () => {
  it('the scheduler knows the ornament bars (adopted from the piece)', () => {
    const plan = adoptBalanced(initPlan(p, { target }, day(0)), p, 'piece:t');
    expect(plan.bps?.orn?.bars).toEqual(ornamentBars(p));
    expect(layersOpen(plan)).toBe(true);
  });
  it('a learner who never plays the ornaments still reaches "learned" — and not "fully learned"', () => {
    const { plan, seen } = practise('never', 10);
    expect(plan.done).toBe(true);
    expect(plan.full).toBeUndefined();
    expect(seen.some((x) => x.ev.includes('pieceDone'))).toBe(true);
    expect(seen.some((x) => x.ev.includes('pieceFull'))).toBe(false);
  });
  it('the add-ornaments step opens on steady bars: announced, ornament bars only, untimed first, then timed from a slower start', () => {
    const { seen } = practise('step', 10);
    const at = seen.findIndex((x) => x.ev.includes('ornStep'));
    expect(at).toBeGreaterThanOrEqual(0);
    const first = seen[at + 1].task;
    expect(first.bps?.orn).toBe(true);
    expect(first.spot).toBe('free');
    const bars = new Set(ornamentBars(p));
    for (let b = first.from; b <= first.to; b++) expect(bars.has(b)).toBe(true);
    const timed = seen.slice(at + 1).find((x) => x.task.bps?.orn && x.task.spot !== 'free')?.task;
    expect(timed).toBeTruthy();
    expect(timed!.tempo).toBeLessThan(target);
    expect(timed!.tempo).toBeGreaterThanOrEqual(Math.min(target, Math.round(ORN_START * target * 0.9)) - 2);
  });
  it('left out in the step: the visit ends at once and the same bars wait (no nagging); the step never moves the bars\' estimates', () => {
    const { seen } = practise('never', 10);
    const steps = seen.map((x, i) => ({ x, i })).filter(({ x }) => x.task.bps?.orn);
    expect(steps.length).toBeGreaterThan(0);
    // each step take is followed by something else (never the same ornament bars again at once)
    for (const { x, i } of steps) {
      const nx = seen[i + 1]?.task;
      if (nx) expect(!!nx.bps?.orn && nx.from === x.task.from && nx.to === x.task.to).toBe(false);
    }
  });
  it('a learner who adds them in the step: the step climbs to the bars\' steady tempo, then no more step there', () => {
    const { plan, seen } = practise('step', 10);
    const timed = seen.filter((x) => x.task.bps?.orn && x.task.spot !== 'free').map((x) => x.task.tempo);
    expect(timed.length).toBeGreaterThan(1);
    expect(Math.max(...timed)).toBeGreaterThan(Math.min(...timed));
    expect(plan.done).toBe(true);
  });
  it('ornaments played from the start: no step, and the learning run gives both marks at once', () => {
    const { plan, seen } = practise('always', 10);
    expect(plan.done).toBe(true);
    expect(plan.full).toBeTruthy();
    expect(seen.some((x) => x.task.bps?.orn)).toBe(false);
    const both = seen.find((x) => x.ev.includes('pieceFull'));
    expect(both?.ev).toContain('pieceDone');
  });
  it('a learned piece adds its ornaments later: the step on each ornament span, then the whole run with them = fully learned', () => {
    const learned = practise('never', 10).plan;
    expect(learned.done && !learned.full).toBe(true);
    // nothing to play on a learned piece until the learner asks (no review: not kept in the repertoire)
    expect(nextTask(learned)).toBeNull();
    const go = addLayer(learned, 'orn');
    expect(go.bps?.orn?.only).toBe(true);
    const t = nextTask(go)!;
    expect(t.bps?.orn).toBe(true);
    const { plan, seen } = practise('always', 6, go);
    expect(plan.full).toBeTruthy();
    expect(plan.bps?.orn?.only).toBeUndefined();
    const ev = seen.find((x) => x.ev.includes('pieceFull'))!;
    expect(ev.task.from).toBe(0);
    expect(ev.task.to).toBe(p.bars.length - 1);
    expect(ev.task.tempo).toBeGreaterThanOrEqual(target);
    // every span's ornaments were added at the bars' steady tempo
    expect(Bps.of(plan.bps!, BPS_TUNED).ornAllAdded()).toBe(true);
  });
});

describe('the marks kept and said', () => {
  it('the log is the source of truth: a copy without the mark gets it back from its run (with its one-time celebration)', () => {
    const { plan } = practise('always', 10);
    const { full: _f, ...bare } = plan;
    const back = promoteFull(bare as PlanState);
    expect(back.state.full).toEqual(plan.full);
    expect(back.events.map((e) => e.k)).toEqual(['pieceFull']);
    // learned too, from the same run: both marks at once
    const both = promoteLearned({ ...(bare as PlanState), done: false });
    expect(both.events.map((e) => e.k)).toEqual(['pieceFull', 'pieceDone']);
    expect(both.events[0]).toMatchObject({ both: true });
    // nothing again once marked
    expect(promoteFull(plan).events).toEqual([]);
  });
  it('a merge of two copies never loses "fully learned" (the earlier mark)', () => {
    const marked = practise('always', 10).plan;
    const plain = practise('never', 10).plan;
    const sp = (plan: PlanState) => ({ id: 'x', piece: p, plan, addedAt: '2026-12-10T00:00:00Z', minutes: {} }) as unknown as StoredPiece;
    const m = mergeStoredPiece(sp(plain), sp(marked));
    expect(m.plan.full).toEqual(marked.full);
    expect(mergeStoredPiece(sp(marked), sp(plain)).plan.full).toEqual(marked.full);
  });
  it('the celebration: fully learned has its own title and line; both marks at once say so (he + en)', () => {
    const c = pieceCele([{ k: 'pieceFull', tempo: 72, target: 72, both: true }, { k: 'pieceDone', tempo: 72, target: 72 }], 'en')!;
    expect(c).toMatchObject({ k: 'full', both: true, title: 'Fully learned' });
    expect(c.line).toBe('The whole piece clean at the ♩72 target, every ornament in. Learned, and fully learned.');
    const h = pieceCele([{ k: 'pieceFull', tempo: 72, target: 72 }], 'he')!;
    expect(h.title).toBe('היצירה נלמדה במלואה');
    expect(h.line).toContain('עם כל הקישוטים');
    expect(pieceCele([{ k: 'pieceDone', tempo: 72, target: 72 }], 'en')!.k).toBe('learned');
  });
  it('the step announced in one line with its bars; its takes say why (he + en); the library row knows the mark', () => {
    const { seen, plan } = practise('step', 10);
    const at = seen.findIndex((x) => x.ev.includes('ornStep'));
    const t = seen[at + 1].task;
    const en = coachLine([{ k: 'ornStep', from: t.from, to: t.to }], 'en', p, plan)!;
    expect(en).toMatch(/^Adding the ornaments: bars? \d+(–\d+)?\. Without the click first\.$/);
    expect(coachLine([{ k: 'ornStep', from: t.from, to: t.to }], 'he', p, plan)).toContain('מוסיפים את הקישוטים');
    expect(whyLine(t, p, 'en')).toMatch(/with the ornaments, without the click first\.$/);
    expect(whyLine(t, p, 'he')).toContain('עם הקישוטים');
    const full = practise('always', 10).plan;
    const lp = libraryProgress([{ id: 'a', libId: 'L', piece: p, plan: full, addedAt: '', minutes: {} } as unknown as StoredPiece]);
    expect(lp.get('L')).toMatchObject({ done: true, full: true });
  });
});
