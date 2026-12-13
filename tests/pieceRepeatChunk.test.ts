// Owner 2026-12-04 (Minuet in G, MIDI): "after about bar 16 the coach suddenly sent me back to the first 4 bars, no
// tempo". The repeat is played out in performance order: bars 17–20 are bars 1–4 again, a chunk of their own with no
// flow yet — so it started over at the untimed stages. A repeat of music already past its untimed stages goes straight
// to the ladder; it is named as the repeat.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan, planSeed, type LegacyPlanFields, type PlanState } from '../src/engine/piece/coach';
import { adoptBalanced } from '../src/engine/piece/balanced';
import { writtenBar } from '../src/engine/piece/bps';
import { flowTask, initFlow, preStageOf, repeatOf, sameMusic, seedRepeatTempo, type FlowState } from '../src/engine/piece/stages';

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');
const minuet = parseMusicXml(src('src/content/library/minuet-g-anh114.musicxml'));

describe('a repeat is not new material', () => {
  const plan0 = initPlan(minuet, { target: 100 }, '2026-12-04');
  const reps = plan0.order.map((id) => ({ id, first: repeatOf(plan0, minuet, id) })).filter((x) => x.first);
  it('the Minuet’s played-out repeat has chunks that repeat earlier ones, bar for bar', () => {
    expect(reps.length).toBeGreaterThan(0);
    for (const r of reps) {
      const c = plan0.chunks.find((x) => x.id === r.id)!;
      expect(minuet.bars[c.from].number).toBe(minuet.bars[r.first!.from].number);
    }
    // the first time through is no repeat
    expect(repeatOf(plan0, minuet, plan0.order[0])).toBeNull();
  });

  it('reaching the repeat after the first time is learned: the ladder, not the untimed stages again', () => {
    const r = reps[0];
    const first = r.first!;
    // a plan stored with everything before the repeat learned (the classic shape), read onto the one loop
    // (SPEC-PRACTICE-LOOP P5): the repeat is the same material as its first time (one estimate, §5), so it is open with it
    const seed = planSeed(minuet, { target: 100 }, '2026-12-04');
    const rc = seed.chunks.find((x) => x.id === r.id)!;
    const stored = { ...seed, chunks: seed.chunks.map((c) => (c.id === first.id ? { ...c, status: 'done', best: 100, tempo: 100 } : c.id === r.id ? { ...c, status: 'open', best: 0, tempo: 60 } : c.from < rc.from ? { ...c, status: 'done', best: 100 } : c)) } as PlanState & LegacyPlanFields;
    const plan = adoptBalanced(stored, minuet);
    expect(plan.chunks.find((c) => c.id === r.id)!.status).not.toBe('locked');
    for (let b = rc.from; b <= rc.to; b++) expect(writtenBar(plan.bps, b)).toBe(writtenBar(plan.bps, first.from + (b - rc.from)));
    const flow: FlowState = { ...initFlow(minuet, plan, 'strict', true), chunks: { [first.id]: { probe: 0.97, hands: false, R: 0, L: 0, rubato: 1 } } };
    expect(preStageOf(plan, flow, minuet, r.id)).toBeNull();
    // the loop's next take is no untimed stage of the repeat: it climbs (the ladder)
    const ft = flowTask(plan, flow, minuet);
    // (owner 2026-12-13, Melody in F: the scheduler may open the next unit here — new material, still "locked" on the
    // plan — and that one does go untimed first; the repeat itself never does)
    if (ft.pre) expect(ft.task!.to < rc.from || ft.task!.from > rc.to).toBe(true);
    else expect(['ladder', 'joins', 'runs']).toContain(ft.stage);
    // the repeat's own task: no untimed stage
    expect(preStageOf(plan, flow, minuet, r.id)).toBeNull();
  });

  it('"start from the end": a repeat met before its (locked) first time goes through the untimed stages (review B1)', () => {
    const plan = initPlan(minuet, { target: 100, backward: true }, '2026-12-04');
    const first = plan.order[0];
    expect(repeatOf(plan, minuet, first)?.status).toBe('locked');
    const flow = initFlow(minuet, plan, 'strict', true);
    expect(preStageOf(plan, flow, minuet, first)).toBe('probe');
    expect(flowTask(plan, flow, minuet).stage).toBe('probe');
    // every repeat opened while its first time is still locked
    for (const id of plan.order.filter((x) => repeatOf(plan, minuet, x))) {
      const pl: PlanState = { ...plan, chunks: plan.chunks.map((c) => (c.id === id ? { ...c, status: 'open' } : c.status === 'open' ? { ...c, status: 'locked' } : c)) };
      expect(preStageOf(pl, initFlow(minuet, pl, 'strict', true), minuet, id), id).toBe('probe');
    }
  });

  it('"start from the end", the mirror: the earlier copy opens after the later copy is learned — the ladder (review 2 S2)', () => {
    const plan0b = initPlan(minuet, { target: 100, backward: true }, '2026-12-04');
    const pairs = plan0b.order.map((id) => ({ id, first: repeatOf(plan0b, minuet, id) })).filter((x) => x.first);
    expect(pairs.length).toBeGreaterThan(0);
    for (const r of pairs) {
      const plan: PlanState = { ...plan0b, chunks: plan0b.chunks.map((c) => (c.id === r.id ? { ...c, status: 'done', best: 100 } : c.id === r.first!.id ? { ...c, status: 'open' } : c.status === 'open' ? { ...c, status: 'locked' } : c)) };
      expect(preStageOf(plan, initFlow(minuet, plan, 'strict', true), minuet, r.first!.id), `${r.first!.id} after ${r.id}`).toBeNull();
    }
    // a later copy still open and itself past its untimed stages counts too
    const r = pairs[0];
    const plan: PlanState = { ...plan0b, chunks: plan0b.chunks.map((c) => (c.id === r.id || c.id === r.first!.id ? { ...c, status: 'open', best: 0 } : c)) };
    const fl = initFlow(minuet, plan, 'strict', true);
    expect(preStageOf(plan, fl, minuet, r.first!.id)).toBe('probe'); // both copies new: no endless back-and-forth
    const past: FlowState = { ...fl, chunks: { [r.id]: { probe: 0.97, hands: false, R: 0, L: 0, rubato: 1 } } };
    expect(preStageOf(plan, past, minuet, r.first!.id)).toBeNull();
  });

  it('many open copies of the same music: linear, no back-and-forth (review 3 N2)', () => {
    // 40 identical bars: 10 copies of one chunk, all open, none learned
    const notes = ['C', 'D', 'E', 'F'].map((s) => `<note><pitch><step>${s}</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note>`).join('');
    const attrs = '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>';
    const bars = Array.from({ length: 40 }, (_, i) => `<measure number="${i + 1}">${i === 0 ? attrs : ''}${notes}</measure>`).join('');
    const p = parseMusicXml(`<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>P</part-name></score-part></part-list><part id="P1">${bars}</part></score-partwise>`);
    const pl0 = initPlan(p, { target: 100 }, '2026-12-04');
    const plan: PlanState = { ...pl0, chunks: pl0.chunks.map((c) => ({ ...c, status: 'open' })) };
    const id = pl0.order[0];
    expect(sameMusic(plan, p, id).length).toBeGreaterThanOrEqual(8);
    const fl = initFlow(p, plan, 'strict', true);
    const t0 = performance.now();
    expect(preStageOf(plan, fl, p, id)).toBe('probe');
    expect(performance.now() - t0).toBeLessThan(200);
    // one copy past its own untimed stages: every other copy skips them
    const other = sameMusic(plan, p, id).at(-1)!;
    expect(preStageOf(plan, { ...fl, chunks: { [other.id]: { probe: 0.97, hands: false, R: 0, L: 0, rubato: 1 } } }, p, id)).toBeNull();
  });

  it('a repeat on the ladder starts at the tempo its learned copy reached, clamped to the target (owner, round-1 N5)', () => {
    const r = reps[0];
    const first = r.first!;
    const mk = (best: number, own: Partial<PlanState['chunks'][number]> = {}, target = 100): PlanState => ({
      ...plan0,
      target,
      chunks: plan0.chunks.map((c) => (c.id === first.id ? { ...c, status: 'done', best, tempo: Math.max(best, c.tempo) } : c.id === r.id ? { ...c, status: 'open', best: 0, tempo: 60, ...own } : c)),
    });
    const tempoOf = (pl: PlanState) => seedRepeatTempo(pl, minuet).chunks.find((c) => c.id === r.id)!.tempo;
    expect(tempoOf(mk(88))).toBe(88);
    expect(tempoOf(mk(120))).toBe(100); // clamped to the target
    // on the loop (SPEC-PRACTICE-LOOP §5): the repeat and its learned copy are one material with one estimate, so the
    // working tempo the screens show for the repeat is its copy's, take for take
    const loop = adoptBalanced({ ...mk(88), bps: undefined } as PlanState, minuet);
    expect(loop.chunks.find((c) => c.id === r.id)!.tempo).toBe(loop.chunks.find((c) => c.id === first.id)!.tempo);
    // the learned copy has no clean tempo yet: today's rule (unchanged)
    const none = mk(0);
    expect(seedRepeatTempo(none, minuet)).toBe(none);
    // the copy learned later (either direction): the earlier copy is raised too
    const back: PlanState = { ...plan0, chunks: plan0.chunks.map((c) => (c.id === r.id ? { ...c, status: 'done', best: 80 } : c.id === first.id ? { ...c, status: 'open', best: 0, tempo: 55 } : c)) };
    expect(seedRepeatTempo(back, minuet).chunks.find((c) => c.id === first.id)!.tempo).toBe(80);
    // a repeat already working its own ladder (a timed take of its own) keeps its tempo: no raise after a slow-down
    const worked: PlanState = { ...mk(88), log: [{ at: '2026-12-04T10:00:00Z', chunk: r.id, tempo: 60, acc: 0.8, clean: false, bar: null }] };
    expect(tempoOf(worked)).toBe(60);
    // never lowered
    expect(tempoOf(mk(50))).toBe(60);
  });

  it('a new section (not a repeat) still starts with the read-through', () => {
    const fresh = plan0.order.find((id) => id !== plan0.order[0] && !repeatOf(plan0, minuet, id))!;
    const plan: PlanState = { ...plan0, chunks: plan0.chunks.map((c) => (c.id === fresh ? { ...c, status: 'open' } : c)) };
    expect(preStageOf(plan, initFlow(minuet, plan, 'strict', true), minuet, fresh)).toBe('probe');
  });
});
