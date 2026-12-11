// SPEC-SCALE-SWITCHING §4.2 / §9 `vary` rows (P1): vyN advances by exactly 1 per take (applyTake with opts.vary, the
// stage branch's withStageVary) and only on items with a draw table; two successive takes draw different lines; vyN
// merges by max; TakeTrace v6 carries `vy` and a diagnosed v6 trace stays v6; a DiagTrace of a stage take carries `vy`;
// the gen() cache keys on `vary` and `sib` (vary 0 and absent are one line); readers of v4 / v5 traces work beside v6;
// switch-kind traces carry no fingering evidence; the comfort key round-trips with the option (`:pb4` then `:op<n>`).
import { describe, expect, it } from 'vitest';
import { catalog, drawVary, genSwitch, generate, hasDrawTable } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { applyTake, newItem, withStageVary } from '../src/engine/drills/ladder';
import { comfortKey, rawComfortKey, comfortOfId } from '../src/engine/drills/stages';
import { sessionTendency, takeTrace, vyOf, type TakeTrace } from '../src/engine/drills/tendency';
import { diagTraceOf, withDiagTrace } from '../src/storage/takeTraces';
import { mergeItem } from '../src/storage/drillMerge';
import { gen } from '../src/engine/diagnose/notes';
import { evidenceEligible } from '../src/engine/fingering/evidence';
import { specDrills } from '../src/engine/drills/plan';
import { drawTable } from '../src/engine/drills/switchLines';
import type { Drill, DrillSpec, FamilyId, PlayedNote } from '../src/engine/drills/types';

const FAM = 'k-switch' as FamilyId;
const sp = (kind: string, key: number, option?: number, more: Partial<DrillSpec> = {}): DrillSpec => ({ family: FAM, kind, key, option, hands: 'R', ...more });
const ITEMS: { kind: string; option?: number }[] = [
  { kind: 'sw-degree' },
  ...[0, 1, 2, 3].map((option) => ({ kind: 'sw-pair', option })),
  { kind: 'sw-updown', option: 0 },
  ...[0, 1, 2, 3].map((option) => ({ kind: 'sw-cycle', option })),
];
const perfect = (d: Drill, bpm = 100): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + 150, vel: 80 }));
const AT = '2026-11-29T10:00:00.000Z';

describe('vyN', () => {
  const d = genSwitch(sp('sw-pair', 0, 0));
  const m = analyzeTake(d, 100, perfect(d));

  it('applyTake advances vyN by exactly 1 with opts.vary, never without', () => {
    const s0 = newItem(d);
    const s1 = applyTake(s0, m, 100, AT, undefined, { vary: hasDrawTable(d.spec) }).state;
    expect(s1.vyN).toBe(1);
    expect(applyTake(s1, m, 100, AT, undefined, { vary: true }).state.vyN).toBe(2);
    // an item without a draw table never gets vyN
    const sc = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'major' });
    expect(hasDrawTable(sc.spec)).toBe(false);
    const ms = analyzeTake(sc, 80, perfect(sc, 80));
    expect(applyTake(newItem(sc), ms, 80, AT, undefined, { vary: hasDrawTable(sc.spec) }).state.vyN).toBeUndefined();
    expect('vyN' in applyTake(newItem(sc), ms, 80, AT).state).toBe(false);
  });

  it('a stage take (free / quarters, oneFree included) advances vyN by 1 on draw-table items only', () => {
    const s0 = newItem(d);
    expect(withStageVary(s0, d.spec).vyN).toBe(1);
    expect(withStageVary(withStageVary(s0, d.spec), d.spec).vyN).toBe(2);
    const sc = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'major' });
    const st = newItem(sc);
    expect(withStageVary(st, sc.spec)).toBe(st);
  });

  it('two successive takes draw different lines; a line returns only after N takes', () => {
    for (const it of ITEMS) {
      const s = sp(it.kind, 5, it.option);
      const N = drawTable(s)!.length;
      const draws = Array.from({ length: N }, (_, n) => drawVary(s, n)!);
      expect(new Set(draws).size, it.kind).toBe(N);
      for (let n = 0; n < 2 * N; n++) expect(drawVary(s, n), `${it.kind} ${n}`).not.toBe(drawVary(s, n + 1));
      expect(drawVary(s, N)).toBe(drawVary(s, 0));
    }
  });

  it('vyN merges by max (like takes)', () => {
    const a = { ...newItem(d), takes: 5, vyN: 7 };
    const b = { ...newItem(d), takes: 6, vyN: 4 };
    expect(mergeItem(a, b).vyN).toBe(7);
    expect(mergeItem(b, a).vyN).toBe(7);
    expect('vyN' in mergeItem(newItem(d), newItem(d))).toBe(false);
  });
});

describe('traces v6', () => {
  const d = genSwitch(sp('sw-pair', 0, 0, { vary: 9 }));
  const m = analyzeTake(d, 100, perfect(d));
  const wv = { cls: 'graded', id: 'key', dI: 0.4, D: 0.1, conf: 0.8 } as unknown as NonNullable<TakeTrace['wv']>;

  it('takeTrace writes v6 with vy on a draw-table item, v4 without elsewhere; no fingering evidence on switch kinds', () => {
    const t = takeTrace(d, m, { at: AT, src: 'midi', kind: 'normal', piano: true })!;
    expect(t.v).toBe(6);
    expect(t.vy).toBe(9);
    expect(t.fs).toBeUndefined();
    expect(t.xs).toBeUndefined();
    expect(evidenceEligible(t)).toBe(false);
    // the default line (vary absent) is vy 0
    const d0 = genSwitch(sp('sw-pair', 0, 0));
    expect(vyOf(d0.spec)).toBe(0);
    expect(takeTrace(d0, analyzeTake(d0, 100, perfect(d0)), { at: AT, src: 'midi', kind: 'normal', piano: true })!.vy).toBe(0);
    const sc = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'major' });
    const ts = takeTrace(sc, analyzeTake(sc, 80, perfect(sc, 80)), { at: AT, src: 'midi', kind: 'normal', piano: true })!;
    expect(ts.v).toBe(4);
    expect('vy' in ts).toBe(false);
  });

  it('withDiagTrace never lowers the version: v4 → 5, v6 stays 6', () => {
    const t6 = takeTrace(d, m, { at: AT, src: 'midi', kind: 'normal', piano: true })!;
    expect(withDiagTrace(t6, { wv }).v).toBe(6);
    expect(withDiagTrace(t6, { wv }).wv).toBe(wv);
    const t4 = { ...t6, v: 4 as const };
    delete (t4 as Partial<TakeTrace>).vy;
    expect(withDiagTrace(t4, { wv }).v).toBe(5);
    expect(withDiagTrace(t6, null)).toBe(t6);
  });

  it('a DiagTrace of a stage take carries vy (v6); without a drawn line it stays v5', () => {
    const r = diagTraceOf({ id: d.itemId, fam: d.spec.family, at: AT, src: 'midi', site: 'stage', vy: vyOf(d.spec) }, { wv });
    expect(r).toMatchObject({ v: 6, vy: 9, site: 'stage', wv });
    const r5 = diagTraceOf({ id: 'scales:scale:0:R:major', fam: 'scales', at: AT, src: 'midi', site: 'stage', vy: undefined }, { wv });
    expect(r5.v).toBe(5);
    expect('vy' in r5).toBe(false);
  });

  it('readers of v4 / v5 traces work beside v6', () => {
    const base = { id: 'scales:scale:0:R:major', fam: 'scales', at: AT, bpm: 80, ioi: 375, src: 'midi' as const, kind: 'normal' as const, verdict: 'clean' as const, lead: 0, drift: null, cell: 'c', fs: 'f', xs: { R: { g: {}, sd: 1, n: 1 } } as unknown as TakeTrace['xs'] };
    for (const v of [4, 5, 6] as const) expect(evidenceEligible({ ...base, v } as TakeTrace), `v${v}`).toBe(true);
    expect(evidenceEligible({ ...base, v: 3 } as TakeTrace)).toBe(false);
    const mixed = [{ ...base, v: 4 }, { ...base, v: 5, wv }, takeTrace(d, m, { at: AT, src: 'midi', kind: 'normal', piano: true })!] as TakeTrace[];
    expect(() => sessionTendency(mixed)).not.toThrow();
  });
});

describe('the gen() cache keys on vary and sib', () => {
  it('vary 0 and absent are one line; another vary and the siblings are others', () => {
    const s = sp('sw-pair', 2, 0);
    const a = gen(s)!;
    const z = gen({ ...s, vary: 0 })!;
    expect(a).not.toBeNull();
    expect(z.notes.map((n) => n.pitch)).toEqual(a.notes.map((n) => n.pitch));
    const v = 5;
    const own = gen({ ...s, vary: v })!;
    expect(own.notes.map((n) => n.pitch)).toEqual(genSwitch({ ...s, vary: v }).notes.map((n) => n.pitch));
    expect(own.notes.map((n) => n.pitch)).not.toEqual(a.notes.map((n) => n.pitch));
    const lines = (['stayA', 'stayB', 'restart'] as const).map((sib) => gen({ ...s, vary: v, sib })!.notes.map((n) => n.pitch).join(','));
    const all = new Set([own.notes.map((n) => n.pitch).join(','), ...lines]);
    expect(all.size).toBe(4);
  });
});

describe('comfort keys with the option (§4.2)', () => {
  it('comfortKey(d) === comfortOfId(d.itemId) for every switch item, `:pb4` then `:op<n>`', () => {
    for (const it of ITEMS)
      for (const hands of ['R', 'L', 'RL'] as const)
        // SW6 (16ths, perBeat 4) exists only on the cycle and pair kinds (P4); the others throw by design
        for (const perBeat of it.kind === 'sw-cycle' || it.kind === 'sw-pair' ? [undefined, 4] : [undefined])
          for (let key = 0; key < 12; key++) {
            const d = genSwitch(sp(it.kind, key, it.option, { hands, perBeat }));
            const k = rawComfortKey(d);
            expect(comfortOfId(d.itemId), d.itemId).toBe(comfortKey(d));
            expect(k).toMatch(new RegExp(`:op${it.option ?? 0}$`));
            if (perBeat === 4) expect(k).toMatch(/:pb4:op\d+$/);
          }
    // the options climb apart: a 5th pair and a tritone pair, the 2-bar and the 1-bar cycle
    expect(comfortKey(genSwitch(sp('sw-pair', 0, 0)))).not.toBe(comfortKey(genSwitch(sp('sw-pair', 0, 3))));
    expect(comfortKey(genSwitch(sp('sw-cycle', 0, 0)))).not.toBe(comfortKey(genSwitch(sp('sw-cycle', 0, 2))));
    expect(rawComfortKey(genSwitch(sp('sw-degree', 0)))).toBe('k-switch:sw-degree:R:op0');
    // SPEC-PRACTICE-LOOP P7: the degree switch plays the scale note for note, so it reads the scale's one record
    expect(comfortKey(genSwitch(sp('sw-degree', 0)))).toBe('scales:scale:R');
  });

  it('h16-chains items round-trip too (op0 when the spec has no option); other families keep their key', () => {
    let n = 0;
    for (const f of catalog())
      f.levels.forEach((l) =>
        l.specs.forEach((s, k) => {
          if (s.kind !== 'h16-chains' && s.kind !== 'h24-m6chain') return;
          for (const d of specDrills(l, k, 'fifths-up')) {
            expect(comfortOfId(d.itemId), d.itemId).toBe(comfortKey(d));
            expect(comfortKey(d)).toMatch(new RegExp(`:op${d.spec.option ?? 0}$`));
            n++;
          }
        }),
      );
    expect(n).toBeGreaterThan(0);
    const sc = generate({ family: 'scales', kind: 'scale', key: 0, hands: 'R', scale: 'major', perBeat: 4 });
    expect(comfortKey(sc)).toBe('scales:scale:R:pb4');
    expect(comfortOfId(sc.itemId)).toBe('scales:scale:R:pb4');
  });
});
