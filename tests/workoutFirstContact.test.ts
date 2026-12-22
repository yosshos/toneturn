// Owner 2026-12-21 ("the daily workout had bugs twice"): the three things he met, each checked on the workout's own path
// (daPlan -> the matrix cells the App's block builder reads (projectionInput) -> planFamily -> the coach's first take, then
// takeModeOf, the one mode picker the take screen calls), not only on the generator:
//   1. an ear call opens with its key and every note of the item is in it (keyLeadIn, intervalPool);
//   2. a by-ear echo is answered free first and its first click is the engine's slow start (echoFree, hasRubato, firstTempo);
//   3. a finger-independence item ("Held notes: hold 1 and 3, fingers 2-4-5 move") is met on the staff, with its notes,
//      never as a bare name or from memory (takeModeOf is gated by playedFromNotation).
// Pass rules are untouched: this reads what is shown and at which tempo, never a verdict.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { cellKey } from '../src/engine/drills/keyMatrix';
import { newItem } from '../src/engine/drills/ladder';
import { planFamily } from '../src/engine/drills/todayPlan';
import { coachStart, coachTake } from '../src/engine/drills/coach';
import { isEchoCall, VOICED_EAR_KINDS } from '../src/engine/drills/echoFree';
import { hasRubato } from '../src/engine/drills/rubato';
import { modeHash, playedFromNotation, takeModeOf } from '../src/engine/drills/takeMode';
import { freshRoundDrills } from '../src/engine/progressView';
import { SLOW_START_BPM } from '../src/engine/tempo/start';
import type { Drill, ItemState } from '../src/engine/drills/types';
import type { PathView } from '../src/engine/path';
import type { Settings } from '../src/storage/progress';
import { daPlan } from '../src/ui/dailyPlan';
import { projectionInput } from '../src/ui/todayTech';

const DAY = '2026-12-22';
const NOW = Date.parse(`${DAY}T05:00:00Z`);
const mod = (n: number, m: number) => ((n % m) + m) % m;
const view: PathView = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {} as PathView['sections'], freeze: null };
const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
const fams = families('piano');
const settings = (report: string) => ({ courseStart: { keys: { report } }, drillStart: {}, styleFocus: { keys: { main: 'jazz', also: [] } } }) as unknown as Settings;

/** A learner who has played the by-ear family and the scales clean up to level 6 (the plan then reaches past the newcomer's cells). */
const closed = (): Record<string, ItemState> => {
  const items: Record<string, ItemState> = {};
  for (const f of fams.filter((x) => x.id === 'k-ear' || x.id === 'scales'))
    for (const l of f.levels.slice(0, 6))
      l.specs.forEach((_, k) => {
        for (const d of specDrills(l, k, 'fifths-up')) items[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: itemTargetBpm(d), last: '2026-12-10', passLog: ['2026-12-08', '2026-12-09', '2026-12-10'].map((at) => ({ at, bpm: itemTargetBpm(d) })) };
      });
  return items;
};
const LEARNERS: { id: string; report: string; items: () => Record<string, ItemState> }[] = [
  { id: 'new', report: 'new', items: () => ({}) },
  { id: 'bit', report: 'bit', items: () => ({}) },
  { id: 'well', report: 'well', items: () => ({}) },
  { id: 'played', report: 'well', items: closed },
];

/** The first take of one cell, as the workout's coach serves it. */
function firstTake(cell: Parameters<typeof planFamily>[0][number]['cell'], items: Record<string, ItemState>) {
  const fam = planFamily([{ cell, why: 'strengthen' }]);
  const t = coachTake(fam, coachStart(fam, items, 'fifths-up' as never, NOW), items, 'fifths-up' as never);
  return t;
}

/** An ear call's first chord is a tonic chord of its key (or of its source key for a transposition). */
// owner 2026-12-22: the key opens the call — the tonic chord, or the ii–V–I lead-in (generate.ts keyLeadIn)
function opensOnTonic(d: Drill): boolean {
  const at = (b: number) => (d.listen?.notes ?? []).filter((x) => x.beat === b).flatMap((x) => x.midi);
  const first = at(0);
  if (!first.length) return false;
  const lowest = mod(Math.min(...first), 12);
  const pcs = new Set(first.map((p) => mod(p, 12)));
  const iiVI = at(1).length > 2 && at(2).length > 2;
  const tonic = iiVI ? mod(Math.min(...at(2)), 12) : lowest;
  const key = d.spec.kind === 'transpose-k' ? tonic : mod(d.spec.key ?? 0, 12);
  if (iiVI) return tonic === key && lowest === mod(key + 2, 12) && mod(Math.min(...at(1)), 12) === mod(key + 7, 12);
  return tonic === key && [3, 4, 7].some((i) => pcs.has(mod(tonic + i, 12)));
}

describe('the daily workout: every first take of a plan cell', () => {
  for (const L of LEARNERS) {
    it(`${L.id}: no bare name or memory take of an item never played from notation; an ear call opens on its key; a new echo starts free`, () => {
      const items = L.items();
      const s = settings(L.report);
      const bad: string[] = [];
      let n = 0;
      let indep = 0;
      for (const T of [20, 60, 120]) {
        const p = daPlan({ s, ds, items, course: 'keys', day: DAY, T, reviewsDue: 0, view, midi: true, input: true, cover: {} })!;
        expect(p, `${L.id} T${T}`).toBeTruthy();
        const by = new Map(projectionInput(s, ds, items, {})!.cells.map((c) => [cellKey(c), c]));
        for (const b of p.blocks)
          for (const k of ('cells' in b.target ? b.target.cells : undefined) ?? []) {
            const c = by.get(k);
            if (!c) continue;
            const t = firstTake(c, items);
            const d = t.drill;
            n++;
            const where = `${L.id} T${T} ${b.id} ${k} ${d.spec.kind}`;
            const mode = takeModeOf(d, { items, bpm: t.bpm ?? null, hash: modeHash(`w|${d.itemId}`), strongestOnly: true });
            if ((mode === 'memory' || (mode === 'symbol' && !d.chart?.length)) && !playedFromNotation(d, items)) bad.push(`${where}: ${mode} before any clean take from the notation`);
            if (mode === 'staff' && !d.listen && d.notes.length === 0) bad.push(`${where}: a staff take with no notes`);
            if (d.spec.kind === 'ind-hold' || d.spec.kind === 'ind-dyn') {
              indep++;
              if (mode !== 'staff') bad.push(`${where}: a finger-independence item met as ${mode}`);
            }
            if (d.listen && /^k-(ear|phrase)$/.test(String(d.spec.family))) {
              if (!opensOnTonic(d)) bad.push(`${where}: an ear call that does not open on its key`);
              if (isEchoCall(d) && !items[d.itemId]) {
                if (!hasRubato(d) || t.stage !== 'free') bad.push(`${where}: a new echo starts on the click (stage ${t.stage})`);
                if ((t.bpm ?? 0) > SLOW_START_BPM) bad.push(`${where}: a new echo opens at ${t.bpm}`);
              }
            }
          }
      }
      expect(n, 'cells were walked').toBeGreaterThan(5);
      if (L.id === 'new') expect(indep, 'the newcomer meets the held-notes item').toBeGreaterThan(0);
      expect(bad).toEqual([]);
    }, 300_000);
  }
});

describe('finger independence in the workout: every k-indep cell of a newcomer opens on the staff, with its notes', () => {
  it('Held notes (hold 1 and 3, fingers 2-4-5 move), either hand, any key: the staff, the notes drawn, not a name', () => {
    const items: Record<string, ItemState> = {};
    const s = settings('well');
    const cells = projectionInput(s, ds, items, {})!.cells.filter((c) => /^k-indep-/.test(c.rung.replace(/^[^:]*:/, '')));
    expect(cells.length).toBeGreaterThan(6);
    let held = 0;
    for (const c of cells) {
      const t = firstTake(c, items);
      const d = t.drill;
      const mode = takeModeOf(d, { items, bpm: t.bpm ?? null, hash: modeHash(`i|${d.itemId}`), strongestOnly: false });
      expect(mode, `${cellKey(c)} ${d.itemId}`).toBe('staff');
      expect(d.notes.length, d.itemId).toBeGreaterThan(0);
      if (d.spec.kind === 'ind-hold') held++;
    }
    expect(held).toBeGreaterThan(0);
  });
});

describe('by ear in the workout: the coach and the round open with the key, and the echo starts free then slow', () => {
  it('every k-ear level through the coach (the one the workout walks): echoes free at the slow start, every call on its key', () => {
    const kEar = fams.find((f) => f.id === 'k-ear')!;
    const bad: string[] = [];
    let echoes = 0;
    for (const lv of kEar.levels) {
      const fam = { ...kEar, levels: [lv] };
      const t = coachTake(fam, coachStart(fam, {}, 'fifths-up' as never, NOW), {}, 'fifths-up' as never);
      const d = t.drill;
      if (d.listen && !opensOnTonic(d)) bad.push(`${lv.id}: does not open on its key`);
      if (isEchoCall(d)) {
        echoes++;
        if (t.stage !== 'free') bad.push(`${lv.id}: a new echo is on the click at once (${t.bpm})`);
        if ((t.bpm ?? 0) > SLOW_START_BPM) bad.push(`${lv.id}: opens at ${t.bpm}`);
      } else if (d.listen && !VOICED_EAR_KINDS.includes(d.spec.kind)) {
        // every ear item answered by playing is free first, except the voiced answers (chords, harmonise, two-part, progressions)
        bad.push(`${lv.id}: ${d.spec.kind} is neither a free-first echo nor a listed voiced kind`);
      }
    }
    expect(echoes).toBeGreaterThan(6);
    expect(bad).toEqual([]);
  });
  it('the by-ear promotion round the workout opens a session with: every call opens on its key, at every tier', () => {
    const bad: string[] = [];
    let n = 0;
    for (const tier of [0, 1, 2, 3, 4, 5, 6, 7, 8])
      for (const day of [DAY, '2026-12-23', '2026-12-24'])
        for (const pcs of [[8, 0], [3, 10, 5], [2, 9, 4]])
          for (const d of freshRoundDrills('keys', 'byear', tier, pcs.map((pc) => ({ pc, minor: false })), day)) {
            n++;
            // a jazz phrase (tier 5+) is a line heard over its chords (the harmony names the key, a ii-V opens off the tonic); every other call opens on the tonic
            if (!d.listen || !(d.phrase ? (d.chords?.length ?? 0) > 0 : opensOnTonic(d))) bad.push(`tier ${tier} ${d.itemId}`);
          }
    expect(n).toBeGreaterThan(100);
    expect(bad).toEqual([]);
  });
});
